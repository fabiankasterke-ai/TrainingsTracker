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
verts, faces, uvs = [], [], []
group = None
for line in open(os.path.join(DATA, "3dobjs/base.obj")):
    if line.startswith("v "):
        verts.append([float(x) for x in line.split()[1:4]])
    elif line.startswith("vt "):
        uvs.append([float(x) for x in line.split()[1:3]])
    elif line.startswith("g "):
        group = line.split()[1]
    elif line.startswith("f "):
        parts = [p.split("/") for p in line.split()[1:]]
        idx = [int(p[0]) - 1 for p in parts]
        tidx = [int(p[1]) - 1 if len(p) > 1 and p[1] else -1 for p in parts]
        faces.append((group, idx, tidx))
UV = np.array(uvs, dtype=np.float64)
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
tri_uv = []
for g, idx, tidx in faces:
    if g not in keep_groups:
        continue
    for k in range(1, len(idx) - 1):
        tris.append((idx[0], idx[k], idx[k + 1]))
        tri_uv.append((tidx[0], tidx[k], tidx[k + 1]))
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

# ---------------------------------------------------------------- Muskelfasern & Definition
nV = len(used)
nbrs = [set() for _ in range(nV)]
for a_, b_, c_ in T:
    nbrs[a_].update((b_, c_)); nbrs[b_].update((a_, c_)); nbrs[c_].update((a_, b_))

def unit(v):
    l = np.linalg.norm(v)
    return v / l if l > 1e-9 else v * 0

seg = {}
for s_ in ("L", "R"):
    seg[("arm", s_)] = unit(J(f"lowerarm01.{s_}") - J(f"upperarm01.{s_}"))
    seg[("fore", s_)] = unit(J(f"wrist.{s_}") - J(f"lowerarm01.{s_}"))
    seg[("thigh", s_)] = unit(J(f"lowerleg01.{s_}") - J(f"upperleg01.{s_}"))
    seg[("shin", s_)] = unit(J(f"foot.{s_}") - J(f"lowerleg01.{s_}"))

FIB = np.zeros((nV, 3))
for i in range(nV):
    m = MUSCLES[M[i]]
    if m == "none":
        continue
    p_ = P[i]
    sd = 1 if p_[0] >= 0 else -1
    S_ = "L" if sd > 0 else "R"
    armH = J(f"upperarm01.{S_}")
    tv = (p_[1] - pelvis_y) / (shoulder_y - pelvis_y)
    if m in ("biceps", "triceps", "deltsFront", "deltsSide", "deltsRear"):
        f = seg[("arm", S_)]
        if m.startswith("delts") and dom_orig[i] and not dom_orig[i].startswith("upperarm"):
            f = unit(p_ - (armH + np.array([0, 0.06, 0])))
    elif m == "forearms":
        f = seg[("fore", S_)]
    elif m in ("quads", "hamstrings", "adductors", "abductors"):
        f = seg[("thigh", S_)]
    elif m == "calves":
        f = seg[("shin", S_)]
    elif m in ("chest", "lats"):
        f = armH - p_
    elif m in ("abs", "lowerBack"):
        f = np.array([0.0, 1.0, 0.0])
    elif m == "obliques":
        f = np.array([sd * 0.6, 0.8, 0.0])
    elif m == "traps":
        f = np.array([sd * 1.0, 0.45 if tv > 0.95 else (-0.6 if tv < 0.82 else 0.0), 0.0])
    elif m == "upperBack":
        f = np.array([sd * 1.0, -0.7, 0.0])
    elif m == "glutes":
        f = np.array([sd * 0.7, -0.7, 0.0])
    else:
        f = np.array([0.0, 1.0, 0.0])
    f = f - N[i] * np.dot(f, N[i])
    FIB[i] = unit(f)
# Fasern glätten (keine harten Richtungswechsel)
for _ in range(2):
    F2 = FIB.copy()
    for i in range(nV):
        if not FIB[i].any():
            continue
        acc_ = FIB[i] * 2
        for j in nbrs[i]:
            if FIB[j].any():
                acc_ = acc_ + (FIB[j] if np.dot(FIB[j], FIB[i]) >= 0 else -FIB[j])
        acc_ = acc_ - N[i] * np.dot(acc_, N[i])
        F2[i] = unit(acc_)
    FIB = F2

# Furchen: Grenzen zwischen Muskeln + Sixpack (Linea alba, Zwischensehnen)
groove = np.zeros(nV)
for i in range(nV):
    mi = M[i]
    if mi != 0 and any(M[j] != mi and M[j] != 0 for j in nbrs[i]):
        groove[i] = 1.0
    if MUSCLES[mi] == "abs":
        tv = (P[i][1] - pelvis_y) / (shoulder_y - pelvis_y)
        if abs(P[i][0]) < 0.007:
            groove[i] = max(groove[i], 1.0)
        for lv in (0.36, 0.5, 0.63):
            if abs(tv - lv) < 0.014 and abs(P[i][0]) < 0.075:
                groove[i] = max(groove[i], 0.85)
for _ in range(2):
    g2 = groove.copy()
    for i in range(nV):
        g2[i] = (groove[i] * 2 + sum(groove[j] for j in nbrs[i])) / (2 + len(nbrs[i]))
    groove = g2
# leichte Vertiefung entlang der Furchen (echte Geometrie)
P = P - N * (groove * 0.0028)[:, None]
# Kavitäten (konkave Stellen dunkler)
curv = np.zeros(nV)
for i in range(nV):
    if nbrs[i]:
        d = np.mean([np.dot(P[j] - P[i], N[i]) for j in nbrs[i]])
        e = np.mean([np.linalg.norm(P[j] - P[i]) for j in nbrs[i]]) + 1e-6
        curv[i] = d / e
AO = np.clip(curv * 2.2, 0, 1) * 0.6 + np.clip(groove * 1.1, 0, 1) * 0.55
AO = np.clip(AO, 0, 1)
FIBQ = np.zeros((nV, 4), dtype=np.int8)
FIBQ[:, :3] = np.round(FIB * 127).astype(np.int8)
FIBQ[:, 3] = np.round(AO * 127).astype(np.int8)

# ---------------------------------------------------------------- Normalen nach Verschiebung neu
N = np.zeros_like(P)
for a_, b_, c_ in T:
    n_ = np.cross(P[b_] - P[a_], P[c_] - P[a_])
    N[a_] += n_; N[b_] += n_; N[c_] += n_
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9

# ---------------------------------------------------------------- UV-Nähte auftrennen (Punkt + UV = eigener Vertex)
pair_index = {}
OUT_ORIG, OUT_UV, T2 = [], [], []
for (a_, b_, c_), (ta, tb, tc) in zip(T, tri_uv):
    tri = []
    for vi, ti in ((a_, ta, ), (b_, tb), (c_, tc)):
        key = (vi, ti)
        if key not in pair_index:
            pair_index[key] = len(OUT_ORIG)
            OUT_ORIG.append(vi)
            OUT_UV.append(UV[ti] if ti >= 0 else (0.0, 0.0))
        tri.append(pair_index[key])
    T2.append(tri)
OUT_ORIG = np.array(OUT_ORIG)
OUT_UV = np.array(OUT_UV, dtype=np.float32)
T2 = np.array(T2, dtype=np.uint32)

# ---------------------------------------------------------------- Fasertextur (Line Integral Convolution)
os.makedirs(OUT, exist_ok=True)
from scipy import ndimage
from PIL import Image as PILImage
TEX = 1024
dirU = np.zeros((TEX, TEX)); dirV = np.zeros((TEX, TEX)); mask = np.zeros((TEX, TEX))
for t_, (a_, b_, c_) in enumerate(T2):
    oa, ob, oc = OUT_ORIG[a_], OUT_ORIG[b_], OUT_ORIG[c_]
    f = FIB[oa] + FIB[ob] + FIB[oc]
    if np.linalg.norm(f) < 0.5:
        continue
    uv = OUT_UV[[a_, b_, c_]].astype(np.float64)
    E1, E2 = P[ob] - P[oa], P[oc] - P[oa]
    G = np.array([[E1 @ E1, E1 @ E2], [E1 @ E2, E2 @ E2]])
    try:
        ab = np.linalg.solve(G, np.array([f @ E1, f @ E2]))
    except np.linalg.LinAlgError:
        continue
    d = ab[0] * (uv[1] - uv[0]) + ab[1] * (uv[2] - uv[0])
    nd = np.linalg.norm(d)
    if nd < 1e-9:
        continue
    d /= nd
    px = uv[:, 0] * TEX; py = (1 - uv[:, 1]) * TEX
    x0, x1 = int(max(0, np.floor(px.min()))), int(min(TEX - 1, np.ceil(px.max())))
    y0, y1 = int(max(0, np.floor(py.min()))), int(min(TEX - 1, np.ceil(py.max())))
    if x1 < x0 or y1 < y0:
        continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    den = (py[1] - py[2]) * (px[0] - px[2]) + (px[2] - px[1]) * (py[0] - py[2])
    if abs(den) < 1e-12:
        continue
    l1 = ((py[1] - py[2]) * (xs - px[2]) + (px[2] - px[1]) * (ys - py[2])) / den
    l2 = ((py[2] - py[0]) * (xs - px[2]) + (px[0] - px[2]) * (ys - py[2])) / den
    l3 = 1 - l1 - l2
    inside = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
    yy, xx = (ys[inside] - 0.5).astype(int), (xs[inside] - 0.5).astype(int)
    dirU[yy, xx] = d[0]; dirV[yy, xx] = -d[1]  # Bildzeilen laufen nach unten
    mask[yy, xx] = 1.0
mask0 = mask.copy()
# Richtungen über die Ränder hinaus ausdehnen (keine Nahtkanten)
for _ in range(4):
    grown = ndimage.grey_dilation(mask, size=3)
    fill = (grown > 0) & (mask == 0)
    for arr in (dirU, dirV):
        s_ = ndimage.uniform_filter(arr * mask, 3) / np.maximum(ndimage.uniform_filter(mask, 3), 1e-6)
        arr[fill] = s_[fill]
    mask = np.maximum(mask, fill * 0.999)
# Richtungsfeld glätten (keine Dreiecks-Knicke)
dirU = ndimage.gaussian_filter(dirU, 2.5); dirV = ndimage.gaussian_filter(dirV, 2.5)
ln = np.sqrt(dirU ** 2 + dirV ** 2) + 1e-9
dirU /= ln; dirV /= ln
rng = np.random.default_rng(7)
def lic(noise, steps, h):
    acc = np.zeros((TEX, TEX)); cnt = 0
    yy, xx = np.mgrid[0:TEX, 0:TEX].astype(np.float64)
    for k in range(-steps, steps + 1):
        x = np.clip(xx + k * h * dirU, 0, TEX - 1)
        y = np.clip(yy + k * h * dirV, 0, TEX - 1)
        acc += ndimage.map_coordinates(noise, [y, x], order=1, mode="nearest")
        cnt += 1
    return acc / cnt
fine = ndimage.gaussian_filter(rng.random((TEX, TEX)), 0.6)
coarse = ndimage.gaussian_filter(rng.random((TEX, TEX)), 2.2)
L1 = lic(fine, 14, 1.0)
L2 = lic(coarse, 10, 2.0)
def norm(x):
    m_ = mask > 0.5
    return (x - x[m_].mean()) / (x[m_].std() + 1e-9)
H_ = 0.6 * norm(L1) + 0.4 * norm(L2)
# An Inselrändern/Nähte weich auf neutral auslaufen lassen (keine Kanten)
fade = np.clip((ndimage.distance_transform_edt(mask0 > 0.5) - 1.5) / 9.0, 0, 1)
fade = fade * fade * (3 - 2 * fade)
img = np.clip(0.5 + 0.2 * H_ * fade, 0, 1)
img[mask == 0] = 0.5
PILImage.fromarray((img * 255).astype(np.uint8), "L").save(os.path.join(OUT, "fibers.jpg"), quality=86)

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
pos = P[OUT_ORIG].astype(np.float32)
NRM = np.round(N[OUT_ORIG] * 127).astype(np.int8)
SI, SW, M, FIBQ = SI[OUT_ORIG], SW[OUT_ORIG], M[OUT_ORIG], FIBQ[OUT_ORIG]
T = T2
used = OUT_ORIG
blobs = [pos.tobytes(), T.astype(np.uint16 if len(used) < 65536 else np.uint32).tobytes(), SI.tobytes(), SW.tobytes(), M.tobytes(), FIBQ.tobytes(), NRM.tobytes(), OUT_UV.tobytes()]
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
    "offsets": {"position": offsets[0], "index": offsets[1], "skinIndex": offsets[2], "skinWeight": offsets[3], "muscle": offsets[4], "fiber": offsets[5], "normal": offsets[6], "uv": offsets[7]},
    "fiberTexture": "fibers.jpg",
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
