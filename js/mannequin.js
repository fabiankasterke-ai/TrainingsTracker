// ============================================================================
// 3D-Übungsanimation: realistischer menschlicher Körper (MakeHuman, CC0) mit
// Skelett, Zielmuskeln farbig hervorgehoben.
// Wird komplett im Browser berechnet (Three.js, lokal unter vendor/ abgelegt)
// → keine Videodateien, kein Speicherverbrauch in Supabase, funktioniert offline.
//
// Eine Animation besteht aus zwei Posen (A = Start, B = Endposition), zwischen
// denen weich hin- und herinterpoliert wird. Posen-Werte sind Gelenkwinkel in Grad:
//   tilt    – ganzer Körper um die Querachse (−90 = Rückenlage, +90 = Bauchlage)
//   lean    – Oberkörper gegenüber Hüfte nach vorne (+) / hinten (−)
//   hip     – Hüftbeugung (Oberschenkel nach vorne)      hipAbd – Bein seitlich abspreizen
//   knee    – Kniebeugung                                 heel   – Ferse heben (Wadenheben)
//   shAbd   – Arm seitlich heben    shFlex – Arm nach vorne heben (− = nach hinten)
//   shTwist – Oberarm-Rotation      elbow  – Ellbogenbeugung
//   dy      – Körper nach oben/unten verschieben (nur ohne Bodenkontakt)
// Jeder Wert kann mit _l / _r nur für die linke/rechte Seite gesetzt werden.
// ============================================================================

const COLORS = {
  bg: 0x0e0e10, skin: 0xb2b5bb, body: 0xb2b5bb, primary: 0xf2c14e, secondary: 0x9c7d2a,
  steel: 0x6b7078, plate: 0x2b2d31, floor: 0x18191c, pad: 0x2c2d31,
};

export const MUSCLE_LABELS = {
  deltsFront: "Vordere Schulter", deltsSide: "Seitliche Schulter", deltsRear: "Hintere Schulter",
  traps: "Nacken (Trapez)", chest: "Brust", abs: "Gerader Bauch", obliques: "Seitliche Bauchmuskeln",
  lats: "Latissimus", upperBack: "Oberer Rücken", lowerBack: "Unterer Rücken",
  biceps: "Bizeps", triceps: "Trizeps", forearms: "Unterarme",
  glutes: "Po", abductors: "Abduktoren (Hüfte außen)", adductors: "Adduktoren (Innenschenkel)",
  quads: "Oberschenkel vorne", hamstrings: "Beinbeuger", calves: "Waden",
};

const DEFAULT_POSE = { tilt: 0, lean: 0, hip: 3, hipAbd: 4, knee: 4, heel: 0, shAbd: 6, shFlex: 0, shTwist: 0, elbow: 8, dy: 0 };

let threePromise = null;
export function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!threePromise) {
    threePromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "vendor/three.min.js";
      s.onload = () => resolve(window.THREE);
      s.onerror = () => { threePromise = null; reject(new Error("3D-Bibliothek konnte nicht geladen werden")); };
      document.head.appendChild(s);
    });
  }
  return threePromise;
}

// Körpermodell (models/human.json + .bin) einmalig laden und zwischenspeichern
let humanPromise = null;
export function loadHuman() {
  if (!humanPromise) {
    humanPromise = (async () => {
      const [meta, buf] = await Promise.all([
        fetch("models/human.json").then((r) => r.json()),
        fetch("models/human.bin").then((r) => r.arrayBuffer()),
      ]);
      const n = meta.vertexCount;
      const o = meta.offsets;
      const IndexArr = meta.indexType === "uint16" ? Uint16Array : Uint32Array;
      const index = new IndexArr(buf, o.index, meta.triangleCount * 3);
      // Nachbarschaft der Punkte (für weiche Muskel-Übergänge)
      const sets = Array.from({ length: n }, () => new Set());
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i], b = index[i + 1], c = index[i + 2];
        sets[a].add(b); sets[a].add(c); sets[b].add(a); sets[b].add(c); sets[c].add(a); sets[c].add(b);
      }
      const adjStart = new Uint32Array(n + 1);
      let total = 0;
      for (let i = 0; i < n; i++) { adjStart[i] = total; total += sets[i].size; }
      adjStart[n] = total;
      const adj = new Uint32Array(total);
      for (let i = 0, k = 0; i < n; i++) for (const j of sets[i]) adj[k++] = j;
      return {
        meta,
        position: new Float32Array(buf, o.position, n * 3),
        index,
        skinIndex: new Uint8Array(buf, o.skinIndex, n * 4),
        skinWeight: new Float32Array(buf, o.skinWeight, n * 4),
        muscle: new Uint8Array(buf, o.muscle, n),
        fiber: o.fiber !== undefined ? new Int8Array(buf, o.fiber, n * 4) : new Int8Array(n * 4),
        normal: o.normal !== undefined ? new Int8Array(buf, o.normal, n * 3) : null,
        uv: o.uv !== undefined ? new Float32Array(buf, o.uv, n * 2) : null,
        fiberImage: meta.fiberTexture
          ? await new Promise((res) => {
              const img = new Image();
              img.onload = () => res(img);
              img.onerror = () => res(null);
              img.src = "models/" + meta.fiberTexture;
            })
          : null,
        adj,
        adjStart,
      };
    })().catch((e) => {
      humanPromise = null;
      throw e;
    });
  }
  return humanPromise;
}

const rad = (d) => (d * Math.PI) / 180;

function poseValue(p, key, side) {
  const v = p[`${key}_${side > 0 ? "l" : "r"}`];
  return v !== undefined ? v : p[key];
}

function lerpPose(a, b, t) {
  const keys = new Set([...Object.keys(DEFAULT_POSE), ...Object.keys(a), ...Object.keys(b)]);
  const out = {};
  for (const k of keys) {
    const base = DEFAULT_POSE[k.replace(/_[lr]$/, "")] ?? 0;
    const fallbackA = a[k.replace(/_[lr]$/, "")] ?? base;
    const fallbackB = b[k.replace(/_[lr]$/, "")] ?? base;
    const va = a[k] ?? fallbackA;
    const vb = b[k] ?? fallbackB;
    out[k] = va + (vb - va) * t;
  }
  return out;
}

// --------------------------------------------------------------------------
// Viewer erzeugen. `container` = DOM-Element (bekommt das Canvas),
// `exercise` = Eintrag aus js/exercise-library.js. Gibt { destroy, setView,
// togglePlay, setSpeed } zurück.
// --------------------------------------------------------------------------
export async function createExerciseViewer(container, exercise) {
  const THREE = await loadThree();
  const anim = exercise.anim;

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.bg);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(0xdfe4ee, 0x1a1a1f, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(2.5, 4, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.8, bottom: -1.2, near: 0.5, far: 12 });
  scene.add(key);
  const back = new THREE.DirectionalLight(0xdfe4ee, 0.45);
  back.position.set(-1.5, 3, -4);
  scene.add(back);
  const rim = new THREE.DirectionalLight(0xc9a227, 0.35);
  rim.position.set(-3, 2.5, -3);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.8, 64), new THREE.MeshStandardMaterial({ color: COLORS.floor, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.78, 1.8, 64), new THREE.MeshBasicMaterial({ color: 0x3a3320 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;
  scene.add(ring);

  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.05 }, o || {}));
  const bodyMat = M(COLORS.body);
  const sphereGeo = new THREE.SphereGeometry(1, 24, 16);
  const limb = (len, r1, r2) => {
    const g = new THREE.CylinderGeometry(r1, r2, len, 20);
    g.translate(0, -len / 2, 0);
    return new THREE.Mesh(g, bodyMat);
  };
  const ball = (r, p) => {
    const m = new THREE.Mesh(sphereGeo, bodyMat);
    m.scale.setScalar(r);
    if (p) m.position.set(...p);
    return m;
  };
  const G = (parent, p) => {
    const g = new THREE.Group();
    if (p) g.position.set(...p);
    parent.add(g);
    return g;
  };
  // ---------- Figur: realistischer Körper (MakeHuman, CC0) mit Skelett ----------
  const H = await loadHuman();
  const nV = H.meta.vertexCount;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(H.position, 3));
  geo.setIndex(new THREE.BufferAttribute(H.index, 1));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(H.skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(H.skinWeight, 4));
  if (H.normal) geo.setAttribute("normal", new THREE.BufferAttribute(H.normal, 3, true));
  else geo.computeVertexNormals();
  if (H.uv) geo.setAttribute("uv", new THREE.BufferAttribute(H.uv, 2));
  // Faserrichtung (xyz) + Vertiefung/Schatten (w) je Hautpunkt
  geo.setAttribute("fib", new THREE.BufferAttribute(H.fiber, 4, false));
  const hlArr = new Float32Array(nV * 2);
  geo.setAttribute("hl", new THREE.BufferAttribute(hlArr, 2));

  const boneBy = {};
  const boneList = [];
  const metaBy = {};
  H.meta.bones.forEach((b) => (metaBy[b.name] = b));
  for (const b of H.meta.bones) {
    const bone = new THREE.Bone();
    bone.name = b.name;
    const ph = b.parent ? metaBy[b.parent].head : [0, 0, 0];
    bone.position.set(b.head[0] - ph[0], b.head[1] - ph[1], b.head[2] - ph[2]);
    if (b.parent) boneBy[b.parent].add(bone);
    boneBy[b.name] = bone;
    boneList.push(bone);
  }
  const pulseU = { value: 0 };
  const skinMat = new THREE.MeshStandardMaterial({ color: COLORS.skin, roughness: 0.58, metalness: 0.02, skinning: true });
  // Muskelfasern als feines Relief (Textur aus tools/build_human.py)
  let fiberTex = null;
  if (H.fiberImage && H.uv) {
    fiberTex = new THREE.Texture(H.fiberImage);
    fiberTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    fiberTex.needsUpdate = true;
    skinMat.bumpMap = fiberTex;
    skinMat.bumpScale = 0.003;
  }
  skinMat.onBeforeCompile = (sh) => {
    sh.uniforms.uPulse = pulseU;
    sh.uniforms.uPrim = { value: new THREE.Color(COLORS.primary) };
    sh.uniforms.uSec = { value: new THREE.Color(COLORS.secondary) };
    // Muskelfasern: Streifen quer zur Faserrichtung → Normale leicht moduliert
    sh.vertexShader =
      "attribute vec2 hl;\nattribute vec4 fib;\nvarying vec2 vHl;\nvarying vec3 vFib;\nvarying float vFibW;\nvarying float vAo;\nvarying float vStri;\nvarying float vAlong;\n" +
      sh.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vHl = hl;")
        .replace(
          "#include <skinnormal_vertex>",
          `#include <skinnormal_vertex>
  vec3 fRest = fib.xyz / 127.0;
  vFibW = length(fRest);
  vAo = max(fib.w, 0.0) / 127.0;
  vec3 fObj = fRest;
  #ifdef USE_SKINNING
    fObj = (skinMatrix * vec4(fRest, 0.0)).xyz;
  #endif
  vFib = normalMatrix * fObj;
`
        );
    sh.fragmentShader =
      "uniform float uPulse;\nuniform vec3 uPrim;\nuniform vec3 uSec;\nvarying vec2 vHl;\nvarying vec3 vFib;\nvarying float vFibW;\nvarying float vAo;\nvarying float vStri;\nvarying float vAlong;\n" +
      sh.fragmentShader
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n  diffuseColor.rgb *= 1.0 - vAo * 0.42;\n  diffuseColor.rgb = mix(diffuseColor.rgb, uSec, clamp(vHl.y, 0.0, 1.0) * 0.85);\n  diffuseColor.rgb = mix(diffuseColor.rgb, uPrim, clamp(vHl.x, 0.0, 1.0) * 0.95);"
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n  totalEmissiveRadiance += uPrim * clamp(vHl.x, 0.0, 1.0) * (0.16 + 0.16 * uPulse) + uSec * clamp(vHl.y, 0.0, 1.0) * 0.06;"
        );
  };
  skinMat.customProgramCacheKey = () => "human-highlight-fibers";
  const body = new THREE.SkinnedMesh(geo, skinMat);
  body.frustumCulled = false;
  const root = boneBy.root;
  body.add(root);
  scene.add(body);
  body.updateMatrixWorld(true);
  body.bind(new THREE.Skeleton(boneList));

  // Ausrichtung: Ruhe-Haltung (A-Pose) → Arme hängen / Beine stehen senkrecht
  const DOWN = new THREE.Vector3(0, -1, 0);
  const Nq = {};
  const NqInv = {};
  for (const b of H.meta.bones) {
    if (!b.dir) continue;
    Nq[b.name] = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...b.dir), DOWN);
    NqInv[b.name] = Nq[b.name].clone().invert();
  }
  const marker = (parentName, p) => {
    const o = new THREE.Object3D();
    o.position.set(...p);
    boneBy[parentName].add(o);
    return o;
  };
  const shoulderY = metaBy.arm_l.head[1];
  const spine = boneBy.spineB;
  const spineTop = marker("spineC", [0, shoulderY - metaBy.spineC.head[1], -0.02]);
  const headTop = marker("spineC", [0, H.meta.height - metaBy.spineC.head[1], 0]);
  const arms = {};
  const legs = {};
  [1, -1].forEach((s) => {
    const S = s > 0 ? "l" : "r";
    const hm = metaBy[`hand_${S}`];
    // Griffpunkt: bei Drückübungen liegt die Stange im Handballen direkt über dem
    // Unterarm (Handgelenk gestapelt), sonst mittig in der geschlossenen Hand
    const hand = marker(`hand_${S}`, anim.ik ? hm.grip.map((v) => v * 0.5) : hm.grip);
    // Griff-Ausrichtung: Hantelgriff liegt quer in der Hand (entlang der Fingerknöchel)
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...hm.knuckleDir));
    arms[s] = {
      clav: boneBy[`clav_${S}`], arm: boneBy[`arm_${S}`], fore: boneBy[`fore_${S}`], handBone: boneBy[`hand_${S}`],
      fingA: boneBy[`fingA_${S}`], fingB: boneBy[`fingB_${S}`], curlAxis: new THREE.Vector3(...metaBy[`fingA_${S}`].curlAxis), hand, S,
      fore2: boneBy[`fore2_${S}`], foreAxis: new THREE.Vector3(...metaBy[`fore_${S}`].dir), palmRest: new THREE.Vector3(...hm.palm), twist: 0,
    };
    legs[s] = { hip: boneBy[`thigh_${S}`], knee: boneBy[`shin_${S}`], ankle: boneBy[`foot_${S}`], S };
  });

  // Muskel-Hervorhebung je Übung (weiche Übergänge über Nachbarpunkte)
  (function computeHighlight() {
    const names = H.meta.muscles;
    const prim = new Float32Array(nV);
    const sec = new Float32Array(nV);
    const pSet = new Set(exercise.primary || []);
    const sSet = new Set(exercise.secondary || []);
    for (let i = 0; i < nV; i++) {
      const m = names[H.muscle[i]];
      if (pSet.has(m)) prim[i] = 1;
      else if (sSet.has(m)) sec[i] = 1;
    }
    const smoothArr = (a) => {
      for (let it = 0; it < 3; it++) {
        const out = new Float32Array(nV);
        for (let i = 0; i < nV; i++) {
          let sum = a[i] * 2;
          let cnt = 2;
          for (let k = H.adjStart[i]; k < H.adjStart[i + 1]; k++) {
            sum += a[H.adj[k]];
            cnt++;
          }
          out[i] = sum / cnt;
        }
        a.set(out);
      }
    };
    smoothArr(prim);
    smoothArr(sec);
    for (let i = 0; i < nV; i++) {
      const p = Math.min(1, prim[i] * 1.6);
      hlArr[i * 2] = p;
      hlArr[i * 2 + 1] = Math.min(1, sec[i] * 1.6) * (1 - p);
    }
    geo.attributes.hl.needsUpdate = true;
  })();

  // ---------- Geräte ----------
  const steel = M(COLORS.steel, { metalness: 0.6, roughness: 0.35 });
  const plateMat = M(COLORS.plate, { roughness: 0.7 });
  const padMat = M(COLORS.pad, { roughness: 0.8 });
  const cylX = (r, len, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), mat);
    m.rotation.z = Math.PI / 2;
    return m;
  };
  const hands = anim.props?.hands || null;
  if (hands === "db" || hands === "dbN") {
    [1, -1].forEach((s) => {
      if (anim.oneArm && s === -1) return;
      const g = new THREE.Group();
      g.add(cylX(0.014, 0.16, steel));
      [-1, 1].forEach((k) => {
        const p = cylX(0.05, 0.045, plateMat);
        p.position.x = k * 0.095;
        g.add(p);
      });
      g.position.y = -0.01;
      arms[s].hand.add(g);
    });
  }
  if (hands === "handle") {
    [1, -1].forEach((s) => {
      if (anim.oneArm && s === -1) return;
      const g = cylX(0.016, 0.13, steel);
      g.position.y = -0.01;
      arms[s].hand.add(g);
    });
  }
  // Eine Kurzhantel, mit beiden Händen gehalten (Goblet Squat, Überzüge, Trizeps Überkopf):
  // Handflächen liegen unter der oberen Scheibe, die Hantel hängt senkrecht nach unten.
  let db1 = null;
  if (hands === "db1") {
    db1 = new THREE.Group();
    db1.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 20), steel));
    [-1, 1].forEach((k) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 24), plateMat);
      p.position.y = k * 0.115;
      db1.add(p);
    });
    scene.add(db1);
  }
  // Kettlebell (beidhändig am Griff) und Medizin-/Wall-Ball zwischen den Händen
  let kb = null, medBall = null, rope2 = null, bag = null;
  if (hands === "kb") {
    kb = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), plateMat);
    bell.position.y = -0.13;
    kb.add(bell);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 10, 24, Math.PI), steel);
    handle.rotation.z = Math.PI;
    handle.position.y = -0.02;
    kb.add(handle);
    scene.add(kb);
  }
  if (hands === "bag") {
    // Sandsack quer über den Schultern, liegt zwischen den Händen
    bag = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 20), M(0x4a4636, { roughness: 0.95 }));
    scene.add(bag);
  }
  if (hands === "ball") {
    medBall = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), M(0x3a3a3f, { roughness: 0.85 }));
    scene.add(medBall);
  }
  if (anim.props?.ropeTo) {
    rope2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 10), M(0xb8a36a, { roughness: 0.9 }));
    scene.add(rope2);
  }
  // frei platzierte Geräteteile: [x, y, z, Breite, Höhe, Tiefe, Material] (Mitte, Weltkoordinaten)
  (anim.props?.boxes || []).forEach(([x, y, z, w, h, d, mat]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat === "steel" ? steel : mat === "plate" ? plateMat : padMat);
    m.position.set(x, y, z);
    scene.add(m);
  });
  let bar = null;
  if (hands === "bar" || hands === "sz" || hands === "rope" || hands === "cablebar") {
    bar = new THREE.Group();
    const len = hands === "bar" ? 1.5 : hands === "sz" ? 1.2 : hands === "cablebar" ? 1.0 : 0.3;
    bar.add(cylX(hands === "rope" ? 0.018 : 0.014, len, hands === "rope" ? plateMat : steel));
    if (hands === "bar" || hands === "sz") {
      const plateR = hands === "bar" ? 0.2 : 0.11;
      [-1, 1].forEach((k) => {
        const p = cylX(plateR, 0.05, plateMat);
        p.position.x = k * (len / 2 - 0.12);
        bar.add(p);
        const c = cylX(0.025, 0.03, steel);
        c.position.x = k * (len / 2 - 0.07);
        bar.add(c);
      });
    }
    scene.add(bar);
  }

  // ---------- Pose anwenden ----------
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const AX = new THREE.Vector3(1, 0, 0);
  const AY = new THREE.Vector3(0, 1, 0);
  const AZ = new THREE.Vector3(0, 0, 1);
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const qc = new THREE.Quaternion();
  const rootPos = anim.root || [0, 1, 0];
  const gripping = !!(anim.props?.hands || anim.anchor === "hands");
  const ankleH = H.meta.ankleHeight;
  function setQ(bone, ...parts) {
    bone.quaternion.identity();
    for (const p of parts) bone.quaternion.multiply(p);
  }
  const rot = (q, axis, deg) => q.setFromAxisAngle(axis, rad(deg));
  // ---------- Drückübungen: Arme aus der Hantelposition berechnen ----------
  // Unten: Unterarm steht in Druckrichtung (frei: senkrecht) direkt unter dem Griff,
  // Griff liegt am Aufsetzpunkt (Brust) bzw. an der vorgegebenen Stelle.
  // Oben: Arm fast gestreckt, Griff über der Schulter (oder in Griffhöhe bei Maschinen).
  // Dazwischen geradlinige Hantelbahn; die Ellbogen bleiben in ihrer Ebene (2-Gelenk-IK).
  let ikState = null;
  const PALM = { fwd: [0, 0, 1], back: [0, 0, -1], up: [0, 1, 0], down: [0, -1, 0], in: [-1, 0, 0], out: [1, 0, 0] };
  function solvePalm(s) {
    // Unterarm-Drehung, damit die Handfläche in die gewünschte Richtung zeigt (fore2 muss 0 sein)
    const a = arms[s];
    const qw = new THREE.Quaternion();
    const rootQ = root.getWorldQuaternion(new THREE.Quaternion());
    const key = (s > 0 ? anim.palmL : anim.palmR) || anim.palm || "in";
    const base = PALM[key] || PALM.in;
    const d = new THREE.Vector3(key === "in" || key === "out" ? base[0] * s : base[0], base[1], base[2]).applyQuaternion(rootQ);
    const axis = a.foreAxis.clone().applyQuaternion(a.fore.getWorldQuaternion(qw)).normalize();
    const pl = a.palmRest.clone().applyQuaternion(a.handBone.getWorldQuaternion(qw));
    pl.sub(axis.clone().multiplyScalar(pl.dot(axis)));
    d.sub(axis.clone().multiplyScalar(d.dot(axis)));
    if (pl.length() > 0.2 && d.length() > 0.2) {
      pl.normalize();
      d.normalize();
      return Math.atan2(axis.dot(new THREE.Vector3().crossVectors(pl, d)), pl.dot(d));
    }
    return a.twist || 0;
  }
  // Oberarm/Unterarm so drehen, dass Ellbogen bei E und Griff bei H liegt (Weltkoordinaten)
  function aimArm(s, S, E, H) {
    const a = arms[s];
    const pq = a.arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    const u = E.clone().sub(S).normalize().applyQuaternion(pq);
    const d = H.clone().sub(E).normalize().applyQuaternion(pq);
    const yC = u.clone().negate();
    let zC = d.clone().sub(u.clone().multiplyScalar(d.dot(u)));
    if (zC.lengthSq() < 1e-6) zC = new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(pq);
    zC.sub(yC.clone().multiplyScalar(zC.dot(yC))).normalize();
    const xC = new THREE.Vector3().crossVectors(yC, zC).normalize();
    const m = new THREE.Matrix4().makeBasis(xC, yC, zC);
    const Q = new THREE.Quaternion().setFromRotationMatrix(m);
    const S_ = a.S;
    a.arm.quaternion.copy(Q).multiply(Nq[`arm_${S_}`]);
    const e = Math.acos(Math.max(-1, Math.min(1, u.dot(d))));
    setQ(a.fore, NqInv[`arm_${S_}`], new THREE.Quaternion().setFromAxisAngle(AX, -e), Nq[`fore_${S_}`]);
  }
  function setupPressIK() {
    const ik = anim.ik;
    body.updateMatrixWorld(true);
    const rq = root.getWorldQuaternion(new THREE.Quaternion());
    const L = new THREE.Vector3(1, 0, 0).applyQuaternion(rq); // seitlich (links = +)
    const rootFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rq);
    const rootDown = new THREE.Vector3(0, -1, 0).applyQuaternion(rq);
    const up = new THREE.Vector3(0, 1, 0);
    // Druckrichtung
    let P;
    if (ik.dir === "fwd") P = rootFwd.clone();
    else if (Array.isArray(ik.dir)) P = rootFwd.clone().multiplyScalar(ik.dir[0]).addScaledVector(up, ik.dir[1]);
    else P = up.clone();
    P.sub(L.clone().multiplyScalar(P.dot(L))).normalize();
    const F = new THREE.Vector3().crossVectors(L, P).normalize();
    const pref = ik.elbows === "fwd" ? rootFwd : rootDown;
    const Sh = {}, out = { sides: {} };
    [1, -1].forEach((k) => (Sh[k] = arms[k].arm.getWorldPosition(new THREE.Vector3())));
    const mid = Sh[1].clone().add(Sh[-1]).multiplyScalar(0.5);
    const Lu = Sh[1].distanceTo(arms[1].fore.getWorldPosition(new THREE.Vector3()));
    const Lf = arms[1].fore.getWorldPosition(new THREE.Vector3()).distanceTo(arms[1].hand.getWorldPosition(new THREE.Vector3()));
    const [gB, gT] = Array.isArray(ik.grip) ? ik.grip : [ik.grip, ik.grip];
    const toLocal = (v) => root.worldToLocal(v.clone());
    function toLocalDir(v) {
      return v.clone().applyQuaternion(rq.clone().invert());
    }
    // Griff bei Höhe p (entlang P) mit Unterarm entlang P: Lage entlang F lösen
    const solveAt = (k, x, p) => {
      const w = mid.clone().addScaledVector(L, x).addScaledVector(P, p).addScaledVector(P, -Lf).sub(Sh[k]);
      const b = w.dot(F), disc = b * b - w.lengthSq() + Lu * Lu;
      if (disc < 0) return null;
      const r = Math.sqrt(disc);
      const cands = [-b + r, -b - r].map((f) => {
        const E = Sh[k].clone().add(w).addScaledVector(F, f);
        return { f, E, H: E.clone().addScaledVector(P, Lf) };
      });
      cands.sort((c1, c2) => c2.E.clone().sub(Sh[k]).dot(pref) - c1.E.clone().sub(Sh[k]).dot(pref));
      return cands[0];
    };
    const autoGrip = gB === "auto";
    [1, -1].forEach((k) => {
      let best = null;
      const xs = autoGrip ? Array.from({ length: 131 }, (_, i) => k * (0.12 + i * 0.002)) : [(k * gB) / 2];
      for (const x of xs) {
        for (let p = -0.7; p <= 0.9; p += 0.003) {
          const c = solveAt(k, x, p);
          if (!c) continue;
          const rel = c.H.clone().sub(mid);
          let err = 0;
          if (ik.bottom.touch !== undefined) err += Math.abs(rel.dot(rootFwd) - ik.bottom.touch);
          if (ik.bottom.f !== undefined) err += Math.abs(rel.dot(F) - ik.bottom.f);
          if (ik.bottom.at !== undefined) err += Math.abs(rel.dot(rootDown) - ik.bottom.at);
          if (ik.bottom.ph !== undefined) err += Math.abs(rel.dot(P) - ik.bottom.ph);
          if (!best || err < best.err) best = { ...c, err, x };
        }
      }
      // Oben: fast gestreckter Arm, Griff über der Schulter bzw. in gleicher Höhe (Maschine)
      const R = Lu + Lf - (ik.margin ?? 0.012);
      const xt = gT === "auto" || gT === undefined ? best.x : (k * gT) / 2;
      const base = mid.clone().addScaledVector(L, xt);
      const fT = ik.top === "keep" ? best.H.clone().sub(mid).dot(F) : Sh[k].clone().sub(mid).dot(F) + (ik.topF || 0) * Math.sign(F.dot(pref) || 1);
      base.addScaledVector(F, fT);
      const w = base.clone().sub(Sh[k]);
      const b = w.dot(P), disc = Math.max(0, b * b - w.lengthSq() + R * R);
      const Ht = base.clone().addScaledVector(P, -b + Math.sqrt(disc));
      out.sides[k] = { Hb: toLocal(best.H), Eb: toLocal(best.E), Ht: toLocal(Ht) };
    });
    out.Lu = Lu;
    out.Lf = Lf;
    out.P = toLocalDir(P);
    return out;
  }
  function applyPressIK(t) {
    const tt = Math.max(0, Math.min(1, t));
    [1, -1].forEach((k) => {
      const sd = ikState.sides[k];
      const S = arms[k].arm.getWorldPosition(new THREE.Vector3());
      let H = root.localToWorld(sd.Hb.clone().lerp(sd.Ht, tt));
      const Eb = root.localToWorld(sd.Eb.clone());
      // optional: Bahn ein Stück zur Linie mit senkrechtem Unterarm hin biegen
      const follow = (anim.ik.follow || 0) * (1 - tt);
      if (follow > 0) {
        const rqw = root.getWorldQuaternion(new THREE.Quaternion());
        const Pw = ikState.P.clone().applyQuaternion(rqw);
        const Lw = new THREE.Vector3(1, 0, 0).applyQuaternion(rqw);
        const Fw = new THREE.Vector3().crossVectors(Lw, Pw).normalize();
        const prefW = (anim.ik.elbows === "fwd" ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, -1, 0)).applyQuaternion(rqw);
        const { Lu, Lf } = ikState;
        const w = H.clone().addScaledVector(Pw, -Lf).sub(S);
        const fNow = 0;
        const b = w.dot(Fw), disc = b * b - w.lengthSq() + Lu * Lu;
        if (disc >= 0) {
          const r = Math.sqrt(disc);
          const fs = [-b + r, -b - r].map((f) => ({ f, sc: w.clone().addScaledVector(Fw, f).dot(prefW) }));
          fs.sort((x1, x2) => x2.sc - x1.sc);
          H = H.addScaledVector(Fw, fs[0].f * follow + fNow);
        }
      }
      // 2-Gelenk-IK, Ellbogen in Richtung der Startstellung
      const { Lu, Lf } = ikState;
      const SH = H.clone().sub(S);
      const D = Math.min(SH.length(), Lu + Lf - 1e-4);
      const uu = SH.normalize();
      const aa = (Lu * Lu - Lf * Lf + D * D) / (2 * D);
      const hh = Math.sqrt(Math.max(0, Lu * Lu - aa * aa));
      // Ellbogen so legen, dass der Unterarm möglichst genau in Druckrichtung steht
      // (bei freien Gewichten: senkrecht unter dem Griff); Startstellung als Rückfall
      const Pw = ikState.P.clone().applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())).negate();
      let pole = Pw.sub(uu.clone().multiplyScalar(Pw.dot(uu)));
      if (pole.lengthSq() < 1e-6) pole = Eb.clone().sub(S).sub(uu.clone().multiplyScalar(Eb.clone().sub(S).dot(uu)));
      pole.normalize();
      const E = S.clone().addScaledVector(uu, aa).addScaledVector(pole, hh);
      const Hc = S.clone().addScaledVector(uu, D);
      aimArm(k, S, E, Hc);
      arms[k].fore2.quaternion.identity();
    });
    body.updateMatrixWorld(true);
    [1, -1].forEach((k) => {
      arms[k].twist = solvePalm(k);
      arms[k].fore2.quaternion.setFromAxisAngle(arms[k].foreAxis, arms[k].twist);
    });
    body.updateMatrixWorld(true);
  }
  const movingPads = []; // Schlitten/Fußplatten, die sich mit dem Körper bewegen
  // Fester Griff: Bei Stangen (Lang-/SZ-Hantel, Kabelstange, Klimmzugstange) und einer
  // beidhändig gehaltenen Kurzhantel bleibt der Abstand der Hände konstant – die Hände
  // rutschen nicht über die Stange. Wird nach der Startpose gemessen.
  const FIXED = ["bar", "sz", "cablebar"];
  const wantsFixedGrip = !anim.ik && !anim.oneArm && (!!anim.grip || FIXED.includes(anim.props?.hands) || anim.barType === "pullup");
  let gripWidth = null;
  const gq = new THREE.Quaternion(), gq2 = new THREE.Quaternion();
  const gS = [new THREE.Vector3(), new THREE.Vector3()], gH = new THREE.Vector3(), gLat = new THREE.Vector3(), gTmp = new THREE.Vector3(), gFwd = new THREE.Vector3();
  function holdGrip() {
    root.getWorldQuaternion(gq);
    gLat.set(1, 0, 0).applyQuaternion(gq); // seitliche Körperachse
    arms[1].arm.getWorldPosition(gS[0]);
    arms[-1].arm.getWorldPosition(gS[1]);
    const mid = gS[0].clone().add(gS[1]).multiplyScalar(0.5);
    [1, -1].forEach((s, i) => {
      const a = arms[s];
      for (let it = 0; it < 2; it++) {
        body.updateMatrixWorld(true);
        a.arm.getWorldPosition(gS[i]);
        a.hand.getWorldPosition(gH);
        const v = gH.clone().sub(gS[i]);
        // Hand soll seitlich bei ±halber Griffbreite liegen (um die Körpermitte)
        const tx = (s * gripWidth) / 2 - gTmp.copy(gS[i]).sub(mid).dot(gLat);
        // Bevorzugt um die Vorwärtsachse des Körpers drehen: Abstand der Hand vor dem
        // Körper (z. B. Stange über der Brust) bleibt so erhalten, der Bewegungsweg stimmt.
        // Reicht das nicht (Arm zeigt fast nach vorn), um die Achse quer zu Arm und Seite.
        let th = null, axis = null;
        for (const ax of [gFwd.set(0, 0, 1).applyQuaternion(gq), new THREE.Vector3().crossVectors(v, gLat)]) {
          if (ax.lengthSq() < 1e-8) continue;
          ax.normalize();
          const vpar = ax.clone().multiplyScalar(v.dot(ax));
          const vperp = v.clone().sub(vpar);
          const A = vperp.dot(gLat), Bv = new THREE.Vector3().crossVectors(ax, vperp).dot(gLat);
          const R = Math.hypot(A, Bv);
          const need = tx - vpar.dot(gLat);
          if (R < 1e-6 || Math.abs(need) > R * 0.97) continue;
          const base = Math.atan2(Bv, A), ac = Math.acos(need / R);
          const norm = (t) => Math.atan2(Math.sin(t), Math.cos(t));
          const t1 = norm(base + ac), t2 = norm(base - ac);
          th = Math.abs(t1) < Math.abs(t2) ? t1 : t2;
          axis = ax.clone();
          break;
        }
        if (th === null || Math.abs(th) < 1e-4) break;
        // Drehachse ins Elternsystem des Oberarms umrechnen und vorn anmultiplizieren
        a.arm.parent.getWorldQuaternion(gq2);
        axis.applyQuaternion(gq2.invert());
        gq2.setFromAxisAngle(axis, th);
        a.arm.quaternion.premultiply(gq2);
      }
    });
  }
  function applyPose(p) {
    rot(root.quaternion, AX, p.tilt);
    rot(boneBy.spineA.quaternion, AX, p.lean * 0.4);
    rot(boneBy.spineB.quaternion, AX, p.lean * 0.35);
    rot(boneBy.spineC.quaternion, AX, p.lean * 0.25);
    [1, -1].forEach((s) => {
      const a = arms[s];
      const S = a.S;
      const abd = poseValue(p, "shAbd", s);
      const flex = poseValue(p, "shFlex", s);
      // Schultergürtel hebt sich bei weiten Armbewegungen mit (wie beim Menschen)
      const clavA = 0.2 * Math.max(0, abd - 30);
      const clavF = 0.1 * Math.max(0, flex - 70);
      setQ(a.clav, new THREE.Quaternion().setFromAxisAngle(AZ, s * rad(clavA)), new THREE.Quaternion().setFromAxisAngle(AX, -rad(clavF)));
      setQ(
        a.arm,
        new THREE.Quaternion().setFromAxisAngle(AZ, s * rad(abd - clavA)),
        new THREE.Quaternion().setFromAxisAngle(AX, -rad(flex - clavF)),
        new THREE.Quaternion().setFromAxisAngle(AY, s * rad(poseValue(p, "shTwist", s))),
        Nq[`arm_${S}`]
      );
      setQ(a.fore, NqInv[`arm_${S}`], rot(qa, AX, -poseValue(p, "elbow", s)), Nq[`fore_${S}`]);
      // Unterarm-Drehung (Ober-/Untergriff), einmalig aus der Startpose bestimmt
      a.fore2.quaternion.setFromAxisAngle(a.foreAxis, a.twist || 0);
      setQ(a.handBone, NqInv[`fore_${S}`], Nq[`hand_${S}`]);
      // Finger: greifen, wenn die Hand etwas hält, sonst locker gebeugt
      const grips = gripping && !(anim.oneArm && s === -1);
      a.fingA.quaternion.setFromAxisAngle(a.curlAxis, rad(grips ? (anim.ik ? 78 : 62) : 14));
      a.fingB.quaternion.setFromAxisAngle(a.curlAxis, rad(grips ? (anim.ik ? 88 : 78) : 18));
      const l = legs[s];
      const hip = poseValue(p, "hip", s);
      const knee = poseValue(p, "knee", s);
      setQ(l.hip, rot(qa, AX, -hip), rot(qb, AZ, s * poseValue(p, "hipAbd", s)), Nq[`thigh_${S}`]);
      setQ(l.knee, NqInv[`thigh_${S}`], rot(qc, AX, knee), Nq[`shin_${S}`]);
      const ankle = (anim.flatFeet === false ? -6 : -(p.tilt - hip + knee)) + poseValue(p, "heel", s);
      setQ(l.ankle, NqInv[`shin_${S}`], rot(qa, AX, ankle));
    });
    if (gripWidth !== null) holdGrip();
    root.position.set(rootPos[0], rootPos[1] + (p.dy || 0), rootPos[2]);
    body.updateMatrixWorld(true);

    if (anim.anchor === "feet") {
      legs[1].ankle.getWorldPosition(v1);
      legs[-1].ankle.getWorldPosition(v2);
      const heel = Math.max(poseValue(p, "heel", 1), poseValue(p, "heel", -1));
      const targetY = ankleH + 0.16 * Math.sin(rad(heel));
      root.position.y += targetY - Math.min(v1.y, v2.y);
      root.position.z += (anim.anchorZ ?? 0.02) - (v1.z + v2.z) / 2;
      body.updateMatrixWorld(true);
    } else if (anim.anchor === "feetZ") {
      // Sitz fährt (Rudergerät): Höhe fest, Füße bleiben an derselben Stelle
      legs[1].ankle.getWorldPosition(v1);
      legs[-1].ankle.getWorldPosition(v2);
      root.position.z += (anim.anchorZ ?? 0.02) - (v1.z + v2.z) / 2;
      body.updateMatrixWorld(true);
    } else if (anim.anchor === "hands") {
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      const [ty, tz] = anim.anchorPos || [1.0, 0.3];
      root.position.y += ty - (v1.y + v2.y) / 2;
      root.position.z += tz - (v1.z + v2.z) / 2;
      body.updateMatrixWorld(true);
    }

    if (ikState) applyPressIK(p._t ?? 0);
    for (const mp of movingPads) mp();
    if (kb || medBall || rope2 || bag) {
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      const mid = v1.clone().add(v2).multiplyScalar(0.5);
      if (kb) kb.position.copy(mid);
      if (medBall) {
        // Ball liegt vor den Handflächen: etwas vor der Handmitte (Richtung Körper-vorn)
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
        medBall.position.copy(mid).addScaledVector(fwd, 0.06);
      }
      if (bag) {
        const dir = v1.clone().sub(v2);
        bag.scale.set(1, dir.length() + 0.12, 1);
        bag.position.copy(mid);
        bag.quaternion.setFromUnitVectors(AY, dir.normalize());
      }
      if (rope2) {
        const to = new THREE.Vector3(...anim.props.ropeTo);
        const dir = to.clone().sub(mid);
        rope2.scale.set(1, dir.length(), 1);
        rope2.position.copy(mid).addScaledVector(dir, 0.5);
        rope2.quaternion.setFromUnitVectors(AY, dir.normalize());
      }
    }
    if (db1) {
      // Handflächen umfassen die obere Scheibe, die Hantel hängt senkrecht darunter
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      db1.position.addVectors(v1, v2).multiplyScalar(0.5);
      db1.position.y -= 0.075;
    }
    if (bar) {
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      bar.position.addVectors(v1, v2).multiplyScalar(0.5);
      bar.position.y -= 0.01;
    }
  }

  // ---------- Polster/Bank (einmalig aus Pose A berechnet) ----------
  const A = Object.assign({}, anim.both || {}, anim.A);
  const B = Object.assign({}, anim.both || {}, anim.B);
  if (anim.ik) {
    A._t = 0; // Bewegungsphase für die Drück-IK
    B._t = 1;
  }
  applyPose(lerpPose(A, B, 0));
  // Handflächen in die gewünschte Richtung drehen (Griffart), bezogen aufs Becken
  {
    const PALM = { fwd: [0, 0, 1], back: [0, 0, -1], up: [0, 1, 0], down: [0, -1, 0], in: [-1, 0, 0], out: [1, 0, 0] };
    const qw = new THREE.Quaternion();
    const rootQ = root.getWorldQuaternion(new THREE.Quaternion());
    [1, -1].forEach((s) => {
      const a = arms[s];
      const key = (s > 0 ? anim.palmL : anim.palmR) || anim.palm || "in";
      const base = PALM[key] || PALM.in;
      const d = new THREE.Vector3(key === "in" || key === "out" ? base[0] * s : base[0], base[1], base[2]).applyQuaternion(rootQ);
      const axis = a.foreAxis.clone().applyQuaternion(a.fore.getWorldQuaternion(qw)).normalize();
      const pl = a.palmRest.clone().applyQuaternion(a.handBone.getWorldQuaternion(qw));
      pl.sub(axis.clone().multiplyScalar(pl.dot(axis)));
      d.sub(axis.clone().multiplyScalar(d.dot(axis)));
      if (pl.length() > 0.2 && d.length() > 0.2) {
        pl.normalize();
        d.normalize();
        a.twist = Math.atan2(axis.dot(new THREE.Vector3().crossVectors(pl, d)), pl.dot(d));
      }
    });
    applyPose(lerpPose(A, B, 0));
    if (anim.ik) {
      ikState = setupPressIK();
      applyPose(lerpPose(A, B, 0));
    }
    if (wantsFixedGrip) {
      // Griffbreite aus der Startpose übernehmen (Abstand entlang der Körperquerachse)
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      const lat = new THREE.Vector3(1, 0, 0).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
      const measured = v1.sub(v2).dot(lat);
      // feste Griffbreite der Übung (Abstand der Handmitten), sonst aus der Startpose
      gripWidth = anim.grip ? Math.sign(measured || 1) * anim.grip : measured;
      applyPose(lerpPose(A, B, 0));
    }
  }
  const padObjs = [];
  function pad(fromObj, toObj, normalRef, normalLocal, offset, width, thick, extra = 0.08, moving = false) {
    if (moving) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), padMat);
      scene.add(m);
      padObjs.push(m);
      const pA = new THREE.Vector3(), pB = new THREE.Vector3();
      const place = () => {
        fromObj.getWorldPosition(pA);
        toObj.getWorldPosition(pB);
        const yAxis = pB.clone().sub(pA);
        const len = yAxis.length() + extra * 2;
        yAxis.normalize();
        const n = new THREE.Vector3(...normalLocal).transformDirection(normalRef.matrixWorld);
        n.sub(yAxis.clone().multiplyScalar(n.dot(yAxis))).normalize();
        const xAxis = new THREE.Vector3().crossVectors(yAxis, n);
        m.matrix.makeBasis(xAxis, yAxis, n);
        m.quaternion.setFromRotationMatrix(m.matrix);
        m.scale.set(width, len, thick);
        m.position.copy(pA).add(pB).multiplyScalar(0.5).add(n.clone().multiplyScalar(offset + thick / 2));
      };
      movingPads.push(place);
      place();
      return;
    }
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    if (fromObj.isVector3) pA.copy(fromObj); else fromObj.getWorldPosition(pA);
    if (toObj.isVector3) pB.copy(toObj); else toObj.getWorldPosition(pB);
    const yAxis = pB.clone().sub(pA);
    const len = yAxis.length() + extra * 2;
    yAxis.normalize();
    const n = normalRef ? new THREE.Vector3(...normalLocal).transformDirection(normalRef.matrixWorld) : new THREE.Vector3(...normalLocal);
    n.sub(yAxis.clone().multiplyScalar(n.dot(yAxis))).normalize();
    const xAxis = new THREE.Vector3().crossVectors(yAxis, n);
    const m = new THREE.Mesh(new THREE.BoxGeometry(width, len, thick), padMat);
    m.matrix.makeBasis(xAxis, yAxis, n);
    m.quaternion.setFromRotationMatrix(m.matrix);
    m.position.copy(pA).add(pB).multiplyScalar(0.5).add(n.clone().multiplyScalar(offset + thick / 2));
    scene.add(m);
    padObjs.push(m);
    // Standfuß bis zum Boden
    const bottom = m.position.y - 0.05;
    if (bottom > 0.12) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, bottom, 0.06), steel);
      post.position.set(m.position.x, bottom / 2, m.position.z);
      scene.add(post);
      padObjs.push(post);
    }
  }
  for (const b of anim.props?.base || []) {
    if (b === "sled") pad(root, spineTop, spine, [0, 0, -1], 0.07, 0.42, 0.07, 0.14, true);
    if (b === "footPlate") pad(legs[1].ankle, legs[-1].ankle, legs[1].ankle, [0, -1, 0], 0.06, 0.42, 0.04, 0.12, true);
    if (b === "back") pad(root, spineTop, spine, [0, 0, -1], 0.07, 0.36, 0.07);
    if (b === "front") pad(root, spineTop, spine, [0, 0, 1], 0.07, 0.36, 0.07);
    if (b === "seat") pad(root, legs[1].knee, legs[1].hip, [0, 0, -1], 0.06, 0.4, 0.07, 0.02);
    if (b === "thighFront") pad(root, legs[1].knee, legs[1].hip, [0, 0, 1], 0.06, 0.36, 0.07, 0.02);
    if (b === "seatLow") {
      const seatBox = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), padMat);
      seatBox.position.set(0, root.position.y - 0.11, root.position.z);
      scene.add(seatBox);
      padObjs.push(seatBox);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, Math.max(0.05, root.position.y - 0.15), 0.06), steel);
      post.position.set(0, (root.position.y - 0.15) / 2, root.position.z);
      scene.add(post);
      padObjs.push(post);
    }
    if (b === "armPad") {
      // Armpolster (Scott-/Bizepsmaschine) unter beiden Oberarmen
      const sh = new THREE.Vector3(), el = new THREE.Vector3();
      [1, -1].forEach((k) => {
        sh.add(arms[k].arm.getWorldPosition(v1).multiplyScalar(0.5));
        el.add(arms[k].fore.getWorldPosition(v1).multiplyScalar(0.5));
      });
      pad(sh.clone().lerp(el, 0.25), el, null, [0, -1, 0], 0.05, 0.5, 0.06, 0.06);
    }
    if (b === "sideBench") {
      // Flachbank unter rechtem Knie und rechter Hand (einarmiges Rudern, Kickbacks)
      const kn = legs[-1].knee.getWorldPosition(new THREE.Vector3());
      const hd = arms[-1].hand.getWorldPosition(new THREE.Vector3());
      const an = legs[-1].ankle.getWorldPosition(new THREE.Vector3());
      const top = Math.max(0.2, Math.min(kn.y - 0.06, an.y - 0.05, hd.y - 0.03));
      const z0 = Math.min(kn.z, hd.z, an.z) - 0.12, z1 = Math.max(kn.z, hd.z, an.z) + 0.12;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, z1 - z0), padMat);
      bench.position.set((kn.x + hd.x) / 2, top - 0.035, (z0 + z1) / 2);
      scene.add(bench);
      padObjs.push(bench);
      [z0 + 0.08, z1 - 0.08].forEach((z) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, top - 0.07, 0.06), steel);
        post.position.set(bench.position.x, (top - 0.07) / 2, z);
        scene.add(post);
        padObjs.push(post);
      });
    }
    if (b === "shoulderBench") {
      // Bank unter dem oberen Rücken (Hip Thrust) – Position aus der Endpose
      applyPose(lerpPose(A, B, 1));
      spineTop.getWorldPosition(v1);
      root.getWorldPosition(v2);
      const top = Math.min(v1.y, v2.y + 0.3) - 0.1;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.5, top, 0.36), padMat);
      bench.position.set(0, top / 2, v1.z - 0.05);
      scene.add(bench);
      padObjs.push(bench);
      applyPose(lerpPose(A, B, 0));
    }
    if (b === "bars") {
      // Dip-Barren / Klimmzugstange auf Höhe der Hände
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      if (anim.anchor === "hands" && anim.barType === "pullup") {
        const p = cylX(0.018, 1.3, steel);
        p.position.set(0, (v1.y + v2.y) / 2 + 0.01, (v1.z + v2.z) / 2);
        scene.add(p);
        padObjs.push(p);
      } else {
        [v1, v2].forEach((v) => {
          const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 16), steel);
          r.rotation.x = Math.PI / 2;
          r.position.set(v.x, v.y - 0.02, v.z + 0.05);
          scene.add(r);
          padObjs.push(r);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, v.y, 0.04), steel);
          post.position.set(v.x, v.y / 2, v.z + 0.3);
          scene.add(post);
          padObjs.push(post);
        });
      }
    }
  }

  scene.traverse((o) => {
    if (o.isMesh && o !== floor && o !== ring) o.castShadow = true;
  });

  // ---------- Kamera auf Bewegungsbereich ausrichten ----------
  const box = new THREE.Box3();
  [0, 0.5, 1].forEach((t) => {
    applyPose(lerpPose(A, B, t));
    body.updateMatrixWorld(true);
    [headTop, ...boneList, arms[1].hand, arms[-1].hand].forEach((o) => box.expandByPoint(o.getWorldPosition(v1)));
  });
  padObjs.forEach((o) => box.expandByObject(o));
  box.expandByScalar(0.12);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.y, Math.max(size.x, size.z) * 0.85, 1.2);
  const target = new THREE.Vector3(0, Math.max(0.5, center.y), center.z);
  const dist = span * 1.75 + 0.6;

  // Pulsieren der Zielmuskeln
  function paint(pulse) {
    pulseU.value = pulse;
  }

  // ---------- Interaktion ----------
  let yaw = anim.yaw ?? 0.9;
  let yawTarget = yaw;
  let pitch = anim.pitch ?? 0.18;
  let drag = null;
  let zoom = 1;
  const pointers = new Map();
  let pinchStart = null;
  const el = renderer.domElement;
  el.style.touchAction = "none";
  const onDown = (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      pinchStart = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y), zoom };
      drag = null;
      return;
    }
    drag = { x: e.clientX, y: e.clientY };
    el.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchStart && pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      zoom = Math.max(0.35, Math.min(1.4, pinchStart.zoom * (pinchStart.d / Math.max(20, d))));
      return;
    }
    if (!drag) return;
    yaw -= (e.clientX - drag.x) * 0.01;
    pitch = Math.max(-0.1, Math.min(1.2, pitch + (e.clientY - drag.y) * 0.006));
    yawTarget = yaw;
    drag = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    drag = null;
  };
  const onWheel = (e) => {
    e.preventDefault();
    zoom = Math.max(0.35, Math.min(1.4, zoom * (e.deltaY > 0 ? 1.1 : 0.9)));
  };
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);

  function resize() {
    const w = container.clientWidth || 300;
    const h = container.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  resize();

  let playing = true;
  let speed = 1;
  let clock = 0;
  let last = performance.now();
  let raf = 0;
  // Realistisches Tempo: Kraftphase zügig, kurz halten, langsam ablassen
  const dur = (anim.dur || 2.8) * 1.25;
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  const segs = anim.eccFirst ? [0.46, 0.08, 0.36, 0.1] : [0.36, 0.1, 0.46, 0.08];
  function tempo(ph) {
    // Ausdauer/Zyklisch (Laufen, Rudern, Rad …): gleichmäßig hin und her
    if (anim.cyclic) return 0.5 - 0.5 * Math.cos(2 * Math.PI * ph);
    const [a, h1, b] = segs;
    if (ph < a) return ease(ph / a);
    if (ph < a + h1) return 1;
    if (ph < a + h1 + b) return 1 - ease((ph - a - h1) / b);
    return 0;
  }
  let fixedT = null; // nur für Tests: feste Zwischenphase
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) clock += dt * speed;
    const t = fixedT ?? tempo((clock % dur) / dur);
    applyPose(lerpPose(A, B, t));
    paint(0.5 + 0.5 * Math.sin(now / 260));
    if (!drag) yaw += (yawTarget - yaw) * 0.08;
    const aspectFix = camera.aspect < 0.75 ? 0.75 / camera.aspect : 1;
    const d = dist * aspectFix * zoom;
    camera.position.set(
      target.x + d * Math.sin(yaw) * Math.cos(pitch),
      target.y + d * Math.sin(pitch),
      target.z + d * Math.cos(yaw) * Math.cos(pitch)
    );
    camera.lookAt(target);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    setView(which) {
      const base = anim.yaw ?? 0.9;
      yawTarget = which === "front" ? 0.25 : which === "side" ? 1.45 : which === "back" ? Math.PI - 0.15 : base;
    },
    togglePlay() {
      playing = !playing;
      return playing;
    },
    // Für Tests: Welt-Positionen von Fußgelenken und Händen in Phase t
    joints(t) {
      applyPose(lerpPose(A, B, t));
      const r = {};
      for (const s of [1, -1]) {
        const n = s > 0 ? "l" : "r";
        r["ankle_" + n] = legs[s].ankle.getWorldPosition(new THREE.Vector3()).toArray().map((x) => +x.toFixed(3));
        r["hand_" + n] = arms[s].hand.getWorldPosition(new THREE.Vector3()).toArray().map((x) => +x.toFixed(3));
      }
      r.root = root.position.toArray().map((x) => +x.toFixed(3));
      return r;
    },
    // Für Tests: Handabstand (m) in Bewegungsphase t (0 = Start, 1 = Ende)
    handGap(t) {
      applyPose(lerpPose(A, B, t));
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      return v1.distanceTo(v2);
    },
    // Für Tests: Winkel Unterarm zur Senkrechten (Grad, je Seite) und Ellbogenwinkel in Phase t
    forearm(t) {
      applyPose(lerpPose(A, B, t));
      return [1, -1].map((k) => {
        const e = arms[k].fore.getWorldPosition(new THREE.Vector3());
        const h = arms[k].hand.getWorldPosition(new THREE.Vector3());
        const sh = arms[k].arm.getWorldPosition(new THREE.Vector3());
        const d = h.clone().sub(e).normalize();
        const u = e.clone().sub(sh).normalize();
        const rq = root.getWorldQuaternion(new THREE.Quaternion());
        const P = ikState ? ikState.P.clone().applyQuaternion(rq) : new THREE.Vector3(0, 1, 0);
        const L = new THREE.Vector3(1, 0, 0).applyQuaternion(rq);
        const Fv = new THREE.Vector3().crossVectors(L, P).normalize();
        const deg = (x) => Math.round((x * 180) / Math.PI);
        return { shY: +sh.y.toFixed(3), tilt: deg(Math.acos(Math.min(1, Math.abs(d.dot(P))))), side: deg(Math.atan2(d.dot(Fv), d.dot(P))), front: deg(Math.atan2(d.dot(L) * k, d.dot(P))), elbow: 180 - deg(Math.acos(Math.max(-1, Math.min(1, u.dot(d))))) };
      });
    },
    // Für Tests: Abstand der Griffmitte vor dem Oberkörper (m, entlang Körper-Vorwärtsachse ab Schulterhöhe)
    barFront(t) {
      applyPose(lerpPose(A, B, t));
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      const m = v1.add(v2).multiplyScalar(0.5);
      spineTop.getWorldPosition(v2);
      const rq = root.getWorldQuaternion(new THREE.Quaternion());
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rq);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(rq);
      const d = m.sub(v2);
      return [d.dot(fwd), d.dot(up)];
    },
    // Für Tests/Standbilder: feste Bewegungsphase (0 = Start, 0.5 = Endposition)
    poseAt(t) {
      playing = false;
      fixedT = t;
    },
    seek(phase) {
      playing = false;
      // 0 = Startpose, 0.5 = Endpose (unabhängig vom Tempo-Profil)
      clock = (phase >= 0.5 ? segs[0] + segs[1] / 2 : 0) * dur;
    },
    setZoom(z) {
      zoom = Math.max(0.35, Math.min(1.4, z));
    },
    toggleSpeed() {
      speed = speed === 1 ? 0.5 : 1;
      return speed;
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      skinMat.dispose();
      fiberTex?.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      el.remove();
    },
  };
}
