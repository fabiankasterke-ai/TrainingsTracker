// ============================================================================
// 3D-Übungsanimation: anonymes Männchen, Zielmuskeln farbig hervorgehoben.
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
  bg: 0x0e0e10, body: 0x8d929b, muscle: 0xa4a9b1, primary: 0xf2c14e, secondary: 0x9c7d2a,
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
  const muscleMats = {};
  const muscle = (parent, name, p, s) => {
    if (!muscleMats[name]) muscleMats[name] = M(COLORS.muscle, { roughness: 0.45 });
    const m = new THREE.Mesh(sphereGeo, muscleMats[name]);
    m.position.set(...p);
    m.scale.set(...s);
    parent.add(m);
    return m;
  };

  // ---------- Figur ----------
  const root = G(scene);
  const pelvis = ball(1);
  pelvis.scale.set(0.16, 0.1, 0.11);
  root.add(pelvis);
  const spine = G(root, [0, 0.02, 0]);
  const torsoGeo = new THREE.CylinderGeometry(0.175, 0.135, 0.44, 24);
  torsoGeo.translate(0, 0.3, 0);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.scale.z = 0.62;
  spine.add(torso);
  const waist = ball(1, [0, 0.1, 0]);
  waist.scale.set(0.14, 0.09, 0.095);
  spine.add(waist);
  const neck = limb(0.09, 0.048, 0.05);
  neck.position.y = 0.6;
  spine.add(neck);
  const head = ball(1, [0, 0.7, 0.01]);
  head.scale.set(0.088, 0.108, 0.098);
  spine.add(head);
  const spineTop = G(spine, [0, 0.52, 0]);

  [1, -1].forEach((s) => muscle(spine, "chest", [s * 0.075, 0.42, 0.075], [0.085, 0.065, 0.04]));
  muscle(spine, "abs", [0, 0.23, 0.07], [0.07, 0.12, 0.03]);
  muscle(root, "abs", [0, -0.01, 0.085], [0.06, 0.05, 0.025]);
  [1, -1].forEach((s) => muscle(spine, "obliques", [s * 0.115, 0.2, 0.035], [0.04, 0.09, 0.045]));
  muscle(spine, "traps", [0, 0.52, -0.045], [0.13, 0.05, 0.05]);
  muscle(spine, "upperBack", [0, 0.4, -0.08], [0.085, 0.08, 0.03]);
  [1, -1].forEach((s) => muscle(spine, "lats", [s * 0.11, 0.3, -0.06], [0.05, 0.13, 0.045]));
  muscle(spine, "lowerBack", [0, 0.16, -0.07], [0.07, 0.07, 0.03]);

  const arms = {};
  const legs = {};
  [1, -1].forEach((s) => {
    const abd = G(spine, [s * 0.205, 0.49, 0]);
    const flex = G(abd);
    const tw = G(flex);
    tw.add(ball(0.05));
    tw.add(limb(0.29, 0.047, 0.04));
    const elbow = G(tw, [0, -0.29, 0]);
    elbow.add(ball(0.04));
    elbow.add(limb(0.26, 0.038, 0.03));
    const hand = G(elbow, [0, -0.27, 0]);
    const h = ball(1);
    h.scale.set(0.035, 0.045, 0.03);
    hand.add(h);
    muscle(tw, "deltsSide", [s * 0.03, -0.03, 0], [0.04, 0.07, 0.05]);
    muscle(tw, "deltsFront", [s * 0.008, -0.03, 0.033], [0.045, 0.07, 0.035]);
    muscle(tw, "deltsRear", [s * 0.008, -0.03, -0.033], [0.045, 0.07, 0.035]);
    muscle(tw, "biceps", [0, -0.14, 0.026], [0.036, 0.088, 0.032]);
    muscle(tw, "triceps", [0, -0.14, -0.028], [0.038, 0.095, 0.034]);
    muscle(elbow, "forearms", [0, -0.08, 0.004], [0.042, 0.085, 0.04]);
    arms[s] = { abd, flex, tw, elbow, hand };

    const hip = G(root, [s * 0.088, -0.035, 0]);
    hip.add(limb(0.45, 0.075, 0.05));
    const knee = G(hip, [0, -0.45, 0]);
    knee.add(ball(0.05));
    knee.add(limb(0.42, 0.052, 0.035));
    const ankle = G(knee, [0, -0.42, 0]);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.06, 0.23), bodyMat);
    foot.position.set(0, -0.04, 0.06);
    ankle.add(foot);
    muscle(hip, "quads", [0, -0.2, 0.035], [0.066, 0.17, 0.05]);
    muscle(hip, "hamstrings", [0, -0.22, -0.035], [0.06, 0.16, 0.048]);
    muscle(hip, "adductors", [-s * 0.035, -0.12, 0.005], [0.035, 0.1, 0.045]);
    muscle(knee, "calves", [0, -0.13, -0.03], [0.048, 0.1, 0.042]);
    muscle(root, "glutes", [s * 0.07, -0.045, -0.072], [0.075, 0.08, 0.055]);
    muscle(root, "abductors", [s * 0.135, 0.005, -0.01], [0.04, 0.06, 0.06]);
    legs[s] = { hip, knee, ankle };
  });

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
      if (hands === "dbN") g.rotation.y = Math.PI / 2;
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
  const rootPos = anim.root || [0, 1, 0];
  function applyPose(p) {
    root.rotation.x = rad(p.tilt);
    spine.rotation.x = rad(p.lean);
    [1, -1].forEach((s) => {
      const a = arms[s];
      a.abd.rotation.z = s * rad(poseValue(p, "shAbd", s));
      a.flex.rotation.x = -rad(poseValue(p, "shFlex", s));
      a.tw.rotation.y = s * rad(poseValue(p, "shTwist", s));
      a.elbow.rotation.x = -rad(poseValue(p, "elbow", s));
      const l = legs[s];
      l.hip.rotation.z = s * rad(poseValue(p, "hipAbd", s));
      l.hip.rotation.x = -rad(poseValue(p, "hip", s));
      l.knee.rotation.x = rad(poseValue(p, "knee", s));
      const flat = -(root.rotation.x + l.hip.rotation.x + l.knee.rotation.x);
      l.ankle.rotation.x = (anim.flatFeet === false ? rad(-6) : flat) + rad(poseValue(p, "heel", s));
    });
    root.position.set(rootPos[0], rootPos[1] + (p.dy || 0), rootPos[2]);
    root.updateMatrixWorld(true);

    if (anim.anchor === "feet") {
      legs[1].ankle.getWorldPosition(v1);
      legs[-1].ankle.getWorldPosition(v2);
      const heel = Math.max(poseValue(p, "heel", 1), poseValue(p, "heel", -1));
      const targetY = 0.088 + 0.16 * Math.sin(rad(heel));
      root.position.y += targetY - Math.min(v1.y, v2.y);
      root.position.z += (anim.anchorZ ?? 0.02) - (v1.z + v2.z) / 2;
      root.updateMatrixWorld(true);
    } else if (anim.anchor === "hands") {
      arms[1].hand.getWorldPosition(v1);
      arms[-1].hand.getWorldPosition(v2);
      const [ty, tz] = anim.anchorPos || [1.0, 0.3];
      root.position.y += ty - (v1.y + v2.y) / 2;
      root.position.z += tz - (v1.z + v2.z) / 2;
      root.updateMatrixWorld(true);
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
  applyPose(lerpPose(A, B, 0));
  const padObjs = [];
  function pad(fromObj, toObj, normalRef, normalLocal, offset, width, thick, extra = 0.08) {
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    fromObj.getWorldPosition(pA);
    toObj.getWorldPosition(pB);
    const yAxis = pB.clone().sub(pA);
    const len = yAxis.length() + extra * 2;
    yAxis.normalize();
    const n = new THREE.Vector3(...normalLocal).transformDirection(normalRef.matrixWorld);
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
    box.expandByObject(root);
  });
  padObjs.forEach((o) => box.expandByObject(o));
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.y, Math.max(size.x, size.z) * 0.85, 1.2);
  const target = new THREE.Vector3(0, Math.max(0.5, center.y), center.z);
  const dist = span * 1.75 + 0.6;

  // ---------- Muskeln einfärben ----------
  const primary = new Set(exercise.primary || []);
  const secondary = new Set(exercise.secondary || []);
  function paint(pulse) {
    for (const k in muscleMats) {
      const m = muscleMats[k];
      if (primary.has(k)) {
        m.color.setHex(COLORS.primary);
        m.emissive.setHex(COLORS.primary);
        m.emissiveIntensity = 0.22 + 0.18 * pulse;
      } else if (secondary.has(k)) {
        m.color.setHex(COLORS.secondary);
        m.emissive.setHex(COLORS.secondary);
        m.emissiveIntensity = 0.12;
      } else {
        m.color.setHex(COLORS.muscle);
        m.emissive.setHex(0);
        m.emissiveIntensity = 0;
      }
    }
  }

  // ---------- Interaktion ----------
  let yaw = anim.yaw ?? 0.9;
  let yawTarget = yaw;
  let pitch = anim.pitch ?? 0.18;
  let drag = null;
  const el = renderer.domElement;
  el.style.touchAction = "none";
  const onDown = (e) => {
    drag = { x: e.clientX, y: e.clientY };
    el.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag) return;
    yaw -= (e.clientX - drag.x) * 0.01;
    pitch = Math.max(-0.1, Math.min(1.2, pitch + (e.clientY - drag.y) * 0.006));
    yawTarget = yaw;
    drag = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => (drag = null);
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
  const dur = anim.dur || 2.8;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) clock += dt * speed;
    const ph = (clock % dur) / dur;
    const t = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI);
    applyPose(lerpPose(A, B, t));
    paint(0.5 + 0.5 * Math.sin(now / 260));
    if (!drag) yaw += (yawTarget - yaw) * 0.08;
    const aspectFix = camera.aspect < 0.75 ? 0.75 / camera.aspect : 1;
    const d = dist * aspectFix;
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
    // Für Tests/Standbilder: feste Bewegungsphase (0 = Start, 0.5 = Endposition)
    seek(phase) {
      playing = false;
      clock = phase * dur;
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
      Object.values(muscleMats).forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss?.();
      el.remove();
    },
  };
}
