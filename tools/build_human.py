#!/usr/bin/env python3
"""
Erzeugt models/human.json + models/human.bin für die 3D-Übungsanimationen.

Quelle: MakeHuman-Grundkörper, Skelett und Gewichte (alle CC0,
https://github.com/makehumancommunity/makehuman). Daraus wird ein athletischer,
muskulöser Männerkörper geformt, das Skelett auf die Gelenke der App reduziert
und jedem Hautpunkt eine Muskelgruppe zugeordnet (für die Gold-Hervorhebung).

Aufruf:  python3 tools/build_human.py <pfad-zu-makehuman/data> <ausgabe-ordner>
"""
import json, sys, math, os, re
import numpy as np

DATA, OUT = sys.argv[1], sys.argv[2]

# ---------------------------------------------------------------- Mesh laden
verts, faces = [], []
group = None
for line in open(os.path.join(DATA, "3dobjs/base.obj")):
    if line.startswith("v "):
        verts.append([float(x) for x in line.split()[1:4]])
    elif line.startswith("g "):
        group = line.split()[1]
    elif line.startswith("f "):
        idx = [int(p.split("/")[0]) - 1 for p in line.split()[1:]]
        faces.append((group, idx))
V = np.array(verts, dtype=np.float64)

# ---------------------------------------------------------------- Körperform (Makro-Targets)
def load_target(name, w):
    path = name if "/" in name else "macrodetails/" + name
    for line in open(os.path.join(DATA, "targets", path)):
        if line.startswith("#") or not line.strip():
            continue
        p = line.split()
        V[int(p[0])] += w * np.array([float(p[1]), float(p[2]), float(p[3])])

# maximal muskulös, wenig bis mittleres Körperfett (athletisch, definiert)
for name, w in [
    ("universal-male-young-maxmuscle-minweight.target", 0.5),
    ("universal-male-young-maxmuscle-averageweight.target", 0.5),
]:
    load_target(name, w)
for race in ("caucasian", "african", "asian"):
    load_target(f"{race}-male-young.target", 1 / 3)

# Zusätzliche Muskelmasse (regionale MakeHuman-Targets): Brust, Lat, V-Form,
# Schultern, Arme, Beine, Nacken → deutlich muskulöser, aber noch natürlich
REGIONAL = [
    ("torso/torso-muscle-pectoral-incr.target", 0.85),
    ("torso/torso-muscle-dorsi-incr.target", 0.8),
    ("torso/torso-vshape-incr.target", 0.55),
    ("neck/neck-scale-horiz-incr.target", 0.35),
    ("neck/neck-scale-depth-incr.target", 0.25),
]
for side in ("l", "r"):
    REGIONAL += [
        (f"armslegs/{side}-upperarm-muscle-incr.target", 0.85),
        (f"armslegs/{side}-upperarm-shoulder-muscle-incr.target", 0.8),
        (f"armslegs/{side}-lowerarm-muscle-incr.target", 0.6),
        (f"armslegs/{side}-upperleg-muscle-incr.target", 0.75),
        (f"armslegs/{side}-lowerleg-muscle-incr.target", 0.7),
    ]
for name, w in REGIONAL:
    load_target(name, w)

V *= 0.1  # MakeHuman-Einheit = Dezimeter → Meter

# ---------------------------------------------------------------- Skelett
sk = json.load(open(os.path.join(DATA, "rigs/default.mhskel")))
joints = {k: V[v].mean(axis=0) for k, v in sk["joints"].items()}
def head(b): return joints[sk["bones"][b]["head"]]
def tail(b): return joints[sk["bones"][b]["tail"]]

# Reduziertes App-Skelett: name -> (MakeHuman-Bone für Kopf/Ende, Parent)
APP = {
    "root":   ("root", None),
    "spineA": ("spine05", "root"),
    "spineB": ("spine03", "spineA"),
    "spineC": ("spine01", "spineB"),
}
for s, S in (("L", "l"), ("R", "r")):
    APP[f"clav_{S}"] = (f"clavicle.{s}", "spineC")
    APP[f"arm_{S}"] = (f"upperarm01.{s}", f"clav_{S}")
    APP[f"fore_{S}"] = (f"lowerarm01.{s}", f"arm_{S}")
    APP[f"fore2_{S}"] = (f"lowerarm02.{s}", f"fore_{S}")
    APP[f"hand_{S}"] = (f"wrist.{s}", f"fore2_{S}")
    APP[f"fingA_{S}"] = (f"finger3-1.{s}", f"hand_{S}")
    APP[f"fingB_{S}"] = (f"finger3-2.{s}", f"fingA_{S}")
    APP[f"thigh_{S}"] = (f"upperleg01.{s}", "root")
    APP[f"shin_{S}"] = (f"lowerleg01.{s}", f"thigh_{S}")
    APP[f"foot_{S}"] = (f"foot.{s}", f"shin_{S}")

def map_bone(b):
    """Ordnet jeden der 163 MakeHuman-Bones einem App-Bone zu."""
    side = "l" if b.endswith(".L") else "r" if b.endswith(".R") else None
    if b in ("root",) or b.startswith("pelvis"):
        return "root"
    if b in ("spine05", "spine04"):
        return "spineA"
    if b in ("spine03", "spine02") or b.startswith("breast"):
        return "spineB"
    if side and (b.startswith("clavicle") or b.startswith("shoulder01")):
        return f"clav_{side}"
    if side and b.startswith("upperarm"):
        return f"arm_{side}"
    if side and b.startswith("lowerarm01"):
        return f"fore_{side}"
    if side and b.startswith("lowerarm02"):
        return f"fore2_{side}"
    if side and re.match(r"finger[2-5]-1", b):
        return f"fingA_{side}"
    if side and re.match(r"finger[2-5]-[23]", b):
        return f"fingB_{side}"
    if side and (b.startswith("wrist") or b.startswith("metacarpal") or b.startswith("finger")):
        return f"hand_{side}"
    if side and b.startswith("upperleg"):
        return f"thigh_{side}"
    if side and b.startswith("lowerleg"):
        return f"shin_{side}"
    if side and (b.startswith("foot") or b.startswith("toe")):
        return f"foot_{side}"
    return "spineC"  # Brustwirbel, Hals, Kopf, Gesicht

names = list(APP.keys())
bidx = {n: i for i, n in enumerate(names)}

# ---------------------------------------------------------------- Körper-Geometrie auswählen
keep_groups = {"body", "helper-l-eye", "helper-r-eye"}
tris = []
for g, idx in faces:
    if g not in keep_groups:
        continue
    for k in range(1, len(idx) - 1):
        tris.append((idx[0], idx[k], idx[k + 1]))
used = sorted({i for t in tris for i in t})
remap = {o: n for n, o in enumerate(used)}
P = V[used]
T = np.array([[remap[a], remap[b], remap[c]] for a, b, c in tris], dtype=np.uint32)

# Boden: Fußsohlen auf y = 0, Körper mittig
P[:, 1] -= P[:, 1].min()
cx, cz = P[:, 0].mean(), 0.0
P[:, 0] -= cx
for k in joints:
    joints[k] = joints[k] - np.array([cx, V[used][:, 1].min(), 0])

# ---------------------------------------------------------------- Gewichte
W = json.load(open(os.path.join(DATA, "rigs/default_weights.mhw")))["weights"]
acc = [dict() for _ in used]
for b, lst in W.items():
    ab = map_bone(b)
    for vi, w in lst:
        if vi in remap:
            d = acc[remap[vi]]
            d[ab] = d.get(ab, 0) + w
# Dominanter Original-Bone je Vertex (für Muskel-Zuordnung)
dom_orig = [None] * len(used)
best = [0.0] * len(used)
for b, lst in W.items():
    for vi, w in lst:
        if vi in remap and w > best[remap[vi]]:
            best[remap[vi]] = w
            dom_orig[remap[vi]] = b

SI = np.zeros((len(used), 4), dtype=np.uint8)
SW = np.zeros((len(used), 4), dtype=np.float32)
for i, d in enumerate(acc):
    items = sorted(d.items(), key=lambda kv: -kv[1])[:4] or [("spineC", 1.0)]
    tot = sum(w for _, w in items)
    for k, (b, w) in enumerate(items):
        SI[i, k] = bidx[b]
        SW[i, k] = w / tot

# ---------------------------------------------------------------- Normalen (für Muskel-Regeln)
N = np.zeros_like(P)
for a, b, c in T:
    n = np.cross(P[b] - P[a], P[c] - P[a])
    N[a] += n; N[b] += n; N[c] += n
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9

# ---------------------------------------------------------------- Muskelgruppen
MUSCLES = ["none", "chest", "abs", "obliques", "lats", "traps", "upperBack", "lowerBack",
           "deltsFront", "deltsSide", "deltsRear", "biceps", "triceps", "forearms",
           "glutes", "abductors", "adductors", "quads", "hamstrings", "calves"]
mid = {m: i for i, m in enumerate(MUSCLES)}

def J(b, end="head"):
    j = joints[sk["bones"][b][end]]
    return j

pelvis_y = J("upperleg01.L")[1]
shoulder_y = J("upperarm01.L")[1]
neck_y = J("neck01")[1]
M = np.zeros(len(used), dtype=np.uint8)

def along(p, b):
    h, t = J(b), J(b, "tail")
    d = t - h
    return float(np.dot(p - h, d) / np.dot(d, d))

for i in range(len(used)):
    p, n, b = P[i], N[i], dom_orig[i] or "spine01"
    x, y, z = p
    side = 1 if x >= 0 else -1
    ax = abs(x)
    theta = math.degrees(math.atan2(n[0] * side, n[2]))  # 0 = vorne, 90 = außen, 180 = hinten
    ath = abs(theta)
    torso_v = (y - pelvis_y) / (shoulder_y - pelvis_y)
    m = "none"
    if b.startswith("shoulder01") and (torso_v > 0.75):
        h = J(f"upperarm01.{'L' if side > 0 else 'R'}")
        if ax > h[0] * side * 0.72 or y < h[1] + 0.02:
            m = "deltsFront" if n[2] > 0.4 else "deltsRear" if n[2] < -0.4 else ("deltsSide" if n[0] * side > 0.25 or n[1] > 0.5 else "traps")
        else:
            m = "traps" if n[2] < 0 or n[1] > 0.6 else "chest"
    elif re.match(r"(spine|breast|clavicle|shoulder01|neck|pelvis|root)", b):
        if b.startswith("neck"):
            m = "traps" if n[2] < -0.2 and ax > 0.015 else "none"
        elif torso_v > 1.02:
            if ax > 0.13 and n[1] < 0.75:
                m = "deltsFront" if n[2] > 0.35 else "deltsRear" if n[2] < -0.35 else "deltsSide"
            else:
                m = "traps" if (ath > 75 or n[1] > 0.55) else "none"
        elif ath < 70 and 0.7 <= torso_v <= 1.02 and ax > 0.012:
            m = "chest"
        elif ath < 38 and 0.12 <= torso_v < 0.72 and ax < 0.085:
            m = "abs"
        elif ath < 118 and 0.1 <= torso_v < 0.7:
            m = "obliques"
        elif ath >= 118 and torso_v >= 0.8 and ax < 0.11:
            m = "traps"
        elif ath >= 135 and 0.58 <= torso_v < 0.8 and ax < 0.1:
            m = "upperBack"
        elif ath >= 95 and 0.32 <= torso_v < 0.88 and ax > 0.035 + 0.075 * (torso_v - 0.32) / 0.56:
            m = "lats"
        elif ath >= 120 and 0.05 <= torso_v < 0.55 and ax < 0.08:
            m = "lowerBack"
        elif ath >= 110 and torso_v < 0.12:
            m = "glutes"
        elif ath >= 70 and ath < 110 and torso_v < 0.1:
            m = "abductors"
    elif re.match(r"(upperarm)", b):
        t = along(p, f"upperarm01.{'L' if side > 0 else 'R'}")
        # Oberarm-Teilung über Normalen relativ zur Armachse
        h, e = J(f"upperarm01.{'L' if side > 0 else 'R'}"), J(f"lowerarm01.{'L' if side > 0 else 'R'}")
        ax_dir = (e - h) / np.linalg.norm(e - h)
        nn = n - ax_dir * np.dot(n, ax_dir)
        nn /= np.linalg.norm(nn) + 1e-9
        # Winkel um die Armachse: 0° = außen, +90° = vorne, −90° = hinten
        out = np.cross(ax_dir, np.array([0.0, 0.0, 1.0])) * -side
        out /= np.linalg.norm(out) + 1e-9
        phi = math.degrees(math.atan2(float(np.dot(nn, [0, 0, 1])), float(np.dot(nn, out))))
        if t < 0.42:
            if abs(phi) <= 45:
                m = "deltsSide"
            elif 45 < phi <= 150:
                m = "deltsFront"
            elif -150 <= phi < -45:
                m = "deltsRear"
            else:
                m = "none"
        else:
            m = "biceps" if nn[2] > 0.05 else "triceps"
    elif b.startswith("lowerarm"):
        m = "forearms"
    elif b.startswith("upperleg"):
        S = "L" if side > 0 else "R"
        t = along(p, f"upperleg01.{S}") if False else (J(f"upperleg01.{S}")[1] - y) / (J(f"upperleg01.{S}")[1] - J(f"lowerleg01.{S}")[1])
        inward = -n[0] * side
        if t < 0.18 and n[2] < -0.15:
            m = "glutes"
        elif t < 0.34 and n[0] * side > 0.4:
            m = "abductors"
        elif inward > 0.5 and t < 0.75:
            m = "adductors"
        elif n[2] < -0.1:
            m = "hamstrings"
        elif t < 0.96:
            m = "quads"
    elif b.startswith("lowerleg"):
        S = "L" if side > 0 else "R"
        kn, an = J(f"lowerleg01.{S}")[1], J(f"foot.{S}")[1]
        t = (kn - y) / (kn - an)
        if n[2] < -0.05 and t < 0.75:
            m = "calves"
    M[i] = mid[m]

# ---------------------------------------------------------------- Bones exportieren
bones = []
for n_ in names:
    src, parent = APP[n_]
    h = joints[sk["bones"][src]["head"]]
    if n_ == "root":
        h = (J("upperleg01.L") + J("upperleg01.R")) / 2  # Hüftgelenkmitte
        h = h.copy()
    if n_.startswith("fingA_") or n_.startswith("fingB_"):
        s_ = "L" if n_.endswith("_l") else "R"
        seg = 1 if n_.startswith("fingA") else 2
        h = np.mean([J(f"finger{k}-{seg}.{s_}") for k in (2, 3, 4, 5)], axis=0)
    bones.append({"name": n_, "parent": parent, "head": [round(float(c), 5) for c in h]})
# Segment-Richtungen (für die Ausrichtung "Arm hängt / Bein steht")
dirs = {}
for s, S in (("L", "l"), ("R", "r")):
    dirs[f"arm_{S}"] = J(f"lowerarm01.{s}") - J(f"upperarm01.{s}")
    dirs[f"fore_{S}"] = J(f"wrist.{s}") - J(f"lowerarm01.{s}")
    dirs[f"hand_{S}"] = J(f"wrist.{s}", "tail") - J(f"wrist.{s}")
    dirs[f"thigh_{S}"] = J(f"lowerleg01.{s}") - J(f"upperleg01.{s}")
    dirs[f"shin_{S}"] = J(f"foot.{s}") - J(f"lowerleg01.{s}")
# Greifen: Beugeachse der Finger + Griffpunkt in der Handfläche
grip = {}
for s, S in (("L", "l"), ("R", "r")):
    d1 = J(f"finger3-1.{s}", "tail") - J(f"finger3-1.{s}"); d1 /= np.linalg.norm(d1)
    d3 = J(f"finger3-3.{s}", "tail") - J(f"finger3-3.{s}"); d3 /= np.linalg.norm(d3)
    bend = d3 - d1
    palm = bend - d1 * np.dot(bend, d1); palm /= np.linalg.norm(palm)
    axis = np.cross(d1, palm); axis /= np.linalg.norm(axis)
    knA = np.mean([J(f"finger{k}-1.{s}") for k in (2, 3, 4, 5)], axis=0)
    kdir = J(f"finger5-1.{s}") - J(f"finger2-1.{s}"); kdir /= np.linalg.norm(kdir)
    grip[S] = {"axis": axis, "point": knA + palm * 0.028 - J(f"wrist.{s}") + d1 * 0.01, "knuckleDir": kdir, "palm": palm}
for b in bones:
    for S in ("l", "r"):
        if b["name"] in (f"fingA_{S}", f"fingB_{S}"):
            b["curlAxis"] = [round(float(c), 5) for c in grip[S]["axis"]]
        if b["name"] == f"hand_{S}":
            b["grip"] = [float(c) for c in grip[S]["point"]]
            b["knuckleDir"] = [round(float(c), 5) for c in grip[S]["knuckleDir"]]
            b["palm"] = [round(float(c), 5) for c in grip[S]["palm"]]
for b in bones:
    if b["name"] in dirs:
        d = dirs[b["name"]]
        b["dir"] = [round(float(c), 5) for c in d / np.linalg.norm(d)]

# auf 1,80 m skalieren
SCALE = 1.80 / float(P[:, 1].max())
P *= SCALE
for bb in bones:
    bb["head"] = [round(c * SCALE, 5) for c in bb["head"]]
    if "grip" in bb:
        bb["grip"] = [round(c * SCALE, 5) for c in bb["grip"]]
ANKLE = float(J("foot.L")[1]) * SCALE

os.makedirs(OUT, exist_ok=True)
pos = P.astype(np.float32)
blobs = [pos.tobytes(), T.astype(np.uint16 if len(used) < 65536 else np.uint32).tobytes(), SI.tobytes(), SW.tobytes(), M.tobytes()]
offsets, o = [], 0
for bl in blobs:
    offsets.append(o)
    o += len(bl)
    pad = (4 - o % 4) % 4
    o += pad
with open(os.path.join(OUT, "human.bin"), "wb") as f:
    for bl in blobs:
        f.write(bl)
        f.write(b"\0" * ((4 - len(bl) % 4) % 4))
meta = {
    "license": "Körpermodell: MakeHuman Grundkörper, Skelett und Gewichte – CC0 1.0 (makehumancommunity.org)",
    "vertexCount": len(used), "triangleCount": len(T), "indexType": "uint16" if len(used) < 65536 else "uint32",
    "offsets": {"position": offsets[0], "index": offsets[1], "skinIndex": offsets[2], "skinWeight": offsets[3], "muscle": offsets[4]},
    "muscles": MUSCLES, "bones": bones,
    "ankleHeight": round(ANKLE, 4),
    "height": round(float(P[:, 1].max()), 4),
}
json.dump(meta, open(os.path.join(OUT, "human.json"), "w"), ensure_ascii=False, separators=(",", ":"))
counts = {m: int((M == i).sum()) for m, i in mid.items()}
print("verts", len(used), "tris", len(T), "height", meta["height"], "ankle", meta["ankleHeight"])
print("bin KB", os.path.getsize(os.path.join(OUT, "human.bin")) // 1024)
print(counts)
for b in bones: print(b)
