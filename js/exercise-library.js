// ============================================================================
// Übungsbibliothek – für alle Nutzer:innen gleich, liegt als Datei in der App
// (kein Supabase-Speicher nötig, funktioniert offline).
//
// Jeder Eintrag:
//   id, name, group (Muskelgruppe für Filter), equipment, aliases (andere
//   Schreibweisen → damit bestehende Übungen in Plänen automatisch erkannt
//   werden), primary/secondary (Muskeln für die Einfärbung, siehe
//   MUSCLE_LABELS in mannequin.js), cues (Ausführungshinweise),
//   defaults (Vorschlag für Sätze/Wdh./Pause), anim (Bewegung, siehe mannequin.js).
//
// Neue Übung ergänzen: Eintrag unten anhängen – meist reicht es, eine der
// Bewegungs-Vorlagen (T.xxx) wiederzuverwenden.
// ============================================================================

// ---------------------------------------------------------------------------
// Bewegungs-Vorlagen
// ---------------------------------------------------------------------------
const SEAT = [0, 0.56, 0];
const stand = (A, B, o = {}) => ({ anchor: "feet", A, B, ...o });
const seated = (A, B, o = {}) => ({ root: SEAT, A, B, ...o, both: { hip: 88, knee: 88, ...(o.both || {}) } });
const supine = (A, B, o = {}) => ({ root: [0, 0.58, 0.1], A, B, yaw: 1.2, pitch: 0.35, ...o, both: { tilt: -90, hip: 4, knee: 95, ...(o.both || {}) }, props: { base: ["back"], ...(o.props || {}) } });
const incline = (A, B, o = {}) => ({ root: SEAT, A, B, yaw: 1.15, ...o, both: { tilt: -48, hip: 40, knee: 92, ...(o.both || {}) }, props: { base: ["back", "seat"], ...(o.props || {}) } });
// Hüftbeuge mit geradem Rücken: der ganze Oberkörper kippt aus der Hüfte (tilt),
// die Beine bleiben fast senkrecht, Knie leicht gebeugt. Arme hängen senkrecht: shFlex = tilt.
const hinge = (t, knee = 18) => ({ tilt: t, hip: t + Math.round(knee * 0.6), knee });

// Druckbewegung vom Körper weg (Bankdrücken, Brustpresse – im Körper-Koordinatensystem)
// Unten: Ellbogen ca. 60–70° abgespreizt und leicht hinter der Körperebene, Stange/Griffe an der Brust
const PRESS_A = { shAbd: 62, shFlex: -31, elbow: 86 };
const PRESS_B = { shAbd: 14, shFlex: 84, elbow: 6 };
// Fliegende Bewegung (Butterfly)
const FLY_OPEN = { shAbd: 85, shFlex: 0, elbow: 18 };
const FLY_CLOSED = { shAbd: 85, shFlex: 82, elbow: 18 };
// Überkopfdrücken
const OHP_A = { shAbd: 84, shTwist: 90, elbow: 100 };
const OHP_B = { shAbd: 165, shTwist: 90, elbow: 10 };
// Latzug
const PULL_A = { shAbd: 165, shTwist: 90, elbow: 15 };
// Ende: Ellbogen nach unten an die Seiten, Stange an der oberen Brust, Oberkörper leicht zurück
const PULL_B = { shAbd: 30, shFlex: 18, shTwist: 90, elbow: 122, lean: -14 };

// Drückübungen über die Hantelposition (siehe mannequin.js, anim.ik):
// grip = Abstand der Handmitten [unten, oben] in m; bottom.touch = Griff so weit vor der
// Schulterlinie (Brust-Aufsetzpunkt), bottom.f = Lage entlang der Querrichtung zur Druckbahn;
// dir = Druckrichtung ("up" = senkrecht, "fwd" = nach vorn, [vor, hoch] gemischt).
const IKARMS = { shAbd: 55, shFlex: 10, elbow: 60 };
const press = (base, ik, o = {}) => ({ ...base, ik, both: { ...base.both, ...IKARMS }, ...o });

const T = {
  lateralRaise: (hands = "db") => stand({ shAbd: 12, elbow: 14, shFlex: 6 }, { shAbd: 86, elbow: 16, shFlex: 8 }, { yaw: 0.3, palm: "in", props: { hands } }),
  lateralRaiseMachine: () => seated({ shAbd: 12, elbow: 85, shFlex: 8 }, { shAbd: 84, elbow: 85, shFlex: 8 }, { yaw: 0.35, props: { base: ["seat"] } }),
  lateralRaiseCable: () => stand({ shAbd_l: 10, elbow_l: 12 }, { shAbd_l: 85, elbow_l: 14 }, { oneArm: true, yaw: 0.3, props: { hands: "handle" } }),
  frontRaise: () => stand({ shFlex: 6, elbow: 8 }, { shFlex: 88, elbow: 10 }, { yaw: 1.2, palm: "back", props: { hands: "db" } }),
  reverseFlyDb: () => stand({ ...hinge(68, 22), lean: 4, shFlex: 72, shAbd: 8, elbow: 16 }, { ...hinge(68, 22), lean: 4, shFlex: 4, shAbd: 84, elbow: 16 }, { yaw: 0.6, palm: "in", props: { hands: "db" } }),
  reverseFlyMachine: (oneArm = false) =>
    oneArm
      ? seated({ shAbd_l: 85, shFlex_l: 84, elbow_l: 10 }, { shAbd_l: 85, shFlex_l: -6, elbow_l: 10 }, { oneArm: true, yaw: 2.6, pitch: 0.45, palm: "in", props: { hands: "handle", base: ["seat", "front"] } })
      : seated({ shAbd: 85, shFlex: 84, elbow: 10 }, { shAbd: 85, shFlex: -6, elbow: 10 }, { yaw: 2.6, pitch: 0.45, palm: "in", props: { hands: "handle", base: ["seat", "front"] } }),
  shoulderPress: (hands = "db", base = ["back", "seat"]) =>
    press(seated({}, {}), { dir: "up", grip: hands === "db" ? ["auto", 0.4] : hands === "bar" ? [0.6, 0.6] : [0.6, 0.5], bottom: hands === "bar" ? { f: 0.13 } : hands === "db" ? { f: 0.04, ph: 0.18 } : { ph: 0.16 }, top: hands === "bar" ? "shoulder" : "keep", follow: 0.6, elbows: "fwd" }, { yaw: 0.5, palm: "fwd", props: { hands, base } }),
  uprightRow: () => stand({ shAbd: 14, shTwist: -90, elbow: 8 }, { shAbd: 84, shTwist: -90, elbow: 112 }, { yaw: 0.4, palm: "back", props: { hands: "bar" } }),

  benchPress: (hands = "bar") =>
    press(supine({}, {}), { dir: "up", grip: hands === "bar" ? ["auto", "auto"] : ["auto", 0.5], bottom: { touch: 0.175, at: 0.1 }, top: "shoulder", topF: 0.05, elbows: "down" }, { palm: "down", eccFirst: true, props: { hands, base: ["back"] } }),
  closeGripBench: () =>
    press(supine({}, {}), { dir: "up", grip: [0.44, 0.44], bottom: { touch: 0.175 }, top: "shoulder", topF: 0.1, follow: 0.5, elbows: "down" }, { palm: "down", eccFirst: true, props: { hands: "bar", base: ["back"] } }),
  inclinePress: (hands = "bar") =>
    press(incline({}, {}), { dir: "up", grip: hands === "bar" ? [0.72, 0.72] : [0.72, 0.5], bottom: { touch: 0.16 }, top: "keep", follow: 0.75, elbows: "down" }, { palm: "down", eccFirst: true, props: { hands, base: ["back", "seat"] } }),
  chestPress: (inclined = false) =>
    inclined
      ? press(incline({}, {}, { both: { tilt: -24, hip: 66 } }), { dir: [1, 0.55], grip: ["auto", 0.5], bottom: { touch: 0.17, f: 0.04 }, top: "keep", follow: 0.6, elbows: "down" }, { palm: "in", props: { hands: "handle", base: ["back", "seat"] } })
      : press(seated({}, {}), { dir: "fwd", grip: ["auto", 0.5], bottom: { touch: 0.17, f: 0.08 }, top: "keep", follow: 0.6, elbows: "down" }, { yaw: 1.1, palm: "in", props: { hands: "handle", base: ["back", "seat"] } }),
  pecDeck: () => seated(FLY_OPEN, FLY_CLOSED, { yaw: 0.5, pitch: 0.4, palm: "fwd", props: { hands: "handle", base: ["back", "seat"] } }),
  dbFly: () => supine(FLY_OPEN, FLY_CLOSED, { palm: "fwd", props: { hands: "dbN" } }),
  cableCross: () => stand({ ...FLY_OPEN, lean: 18, shFlex: -5 }, { ...FLY_CLOSED, lean: 18, shFlex: 85, shAbd: 70 }, { yaw: 0.5, palm: "fwd", props: { hands: "handle" } }),
  pushup: () => ({ anchor: "hands", anchorPos: [0.04, 0.0], A: { tilt: 74, shFlex: 76, shAbd: 12, elbow: 2, hip: 0, knee: 0 }, B: { tilt: 86, shFlex: -60, shAbd: 30, elbow: 135, hip: 0, knee: 0 }, yaw: 1.4, flatFeet: false, palm: "fwd", eccFirst: true }),
  dips: () => ({ anchor: "hands", anchorPos: [1.25, 0.0], A: { lean: 12, shFlex: -8, elbow: 4, knee: 70, hip: 10 }, B: { lean: 25, shFlex: -80, elbow: 110, knee: 70, hip: 10 }, yaw: 1.35, flatFeet: false, palm: "in", eccFirst: true, props: { base: ["bars"] } }),

  latPulldown: (hands = "cablebar") => seated({ ...PULL_A }, { ...PULL_B, lean: -12 }, { yaw: 0.35, palm: "fwd", props: { hands, base: ["seat"] } }),
  closePulldown: () => seated({ shFlex: 172, elbow: 8 }, { shFlex: 25, elbow: 115, lean: -14 }, { yaw: 1.3, props: { hands: "handle", base: ["seat"] } }),
  pullup: () => ({ anchor: "hands", anchorPos: [2.4, 0.0], barType: "pullup", A: { ...PULL_A, knee: 35, hip: 5 }, B: { ...PULL_B, knee: 35, hip: 10, lean: -10 }, yaw: 0.35, flatFeet: false, palm: "fwd", props: { base: ["bars"] } }),
  seatedRow: (hands = "handle") => ({ root: [0, 0.45, 0], both: { hip: 82, knee: 28 }, A: { lean: 16, shFlex: 84, elbow: 4 }, B: { lean: -6, shFlex: -18, elbow: 102 }, yaw: 1.45, flatFeet: false, props: { hands, base: ["seatLow"] } }),
  wideRow: () => seated({ shAbd: 4, shFlex: 86, elbow: 6 }, { shAbd: 80, shFlex: -16, elbow: 96 }, { yaw: 0.9, pitch: 0.4, palm: "down", props: { hands: "handle", base: ["seat", "front"] } }),
  bentRow: (hands = "bar", palm = "back") => stand({ ...hinge(50, 24), lean: 4, shFlex: 54, elbow: 4 }, { ...hinge(50, 24), lean: 4, shFlex: -34, elbow: 96 }, { yaw: 1.45, palm, props: { hands } }),
  oneArmRow: () => stand(
    { tilt: 76, hip_l: 92, knee_l: 24, hip_r: 78, knee_r: 92, lean: 2, shFlex_l: 76, elbow_l: 4, shFlex_r: 74, shAbd_r: 6, elbow_r: 4 },
    { tilt: 76, hip_l: 92, knee_l: 24, hip_r: 78, knee_r: 92, lean: 2, shFlex_l: -24, elbow_l: 100, shFlex_r: 74, shAbd_r: 6, elbow_r: 4 },
    { oneArm: true, yaw: 1.2, palm: "in", props: { hands: "db", base: ["sideBench"] } }
  ),
  standingRow: () => stand({ lean: 14, knee: 20, hip: 12, shFlex: 84, elbow: 4 }, { lean: 4, knee: 20, hip: 12, shFlex: -16, elbow: 100 }, { yaw: 1.45, props: { hands: "handle" } }),
  pullover: () => supine({ shFlex: 172, shAbd: 10, elbow: 14 }, { shFlex: 78, shAbd: 10, elbow: 14 }, { palm: "in", props: { hands: "db1" } }),
  hyperext: () => ({ root: [0, 1.12, 0], both: { knee: 4, shFlex: 25, shAbd: 25, elbow: 130 }, A: { tilt: 120, hip: 72, lean: 8 }, B: { tilt: 48, hip: 0, lean: -2 }, yaw: 1.45, flatFeet: false, props: { base: ["thighFront"] } }),
  deadlift: () => ({ palm: "back", ...stand({ tilt: 52, hip: 108, knee: 84, lean: 4, shFlex: 56, elbow: 2, hipAbd: 6 }, { tilt: 0, hip: 2, knee: 3, lean: 0, shFlex: 0, elbow: 2, hipAbd: 6 }, { yaw: 1.3, dur: 3.2, props: { hands: "bar" } }) }),
  rdl: () => stand({ ...hinge(0, 10), shFlex: 0, elbow: 2 }, { ...hinge(72, 20), lean: 4, shFlex: 76, elbow: 2 }, { yaw: 1.45, dur: 3.2, palm: "back", eccFirst: true, props: { hands: "bar" } }),
  curl: (hands = "db") => stand({ elbow: 8, shFlex: 0, shAbd: hands === "db" || hands === "dbN" ? 6 : 12 }, { elbow: 140, shFlex: 12, shAbd: hands === "db" || hands === "dbN" ? 6 : 12 }, { yaw: 0.9, palm: hands === "dbN" ? "in" : "fwd", props: { hands } }),
  concentrationCurl: () => ({ root: [0, 0.56, 0], both: { hip: 88, knee: 88, hipAbd: 22, lean: 38, shFlex_l: 40, shAbd_l: 6, shFlex_r: 30, elbow_r: 40 }, A: { elbow_l: 6 }, B: { elbow_l: 135 }, oneArm: true, yaw: 0.8, palmL: "out", props: { hands: "db", base: ["seatLow"] } }),
  preacherCurl: () => seated({ shFlex: 50, shAbd: 10, elbow: 12, lean: 14 }, { shFlex: 50, shAbd: 10, elbow: 125, lean: 14 }, { yaw: 1.2, palm: "up", props: { hands: "handle", base: ["seat", "armPad"] } }),
  cableCurl: () => stand({ elbow: 8, shFlex: 6, shAbd: 12 }, { elbow: 138, shFlex: 14, shAbd: 12 }, { yaw: 0.9, palm: "fwd", props: { hands: "cablebar" } }),

  overheadExt: (hands = "sz") => stand({ shFlex: 168, shAbd: 8, elbow: 138 }, { shFlex: 172, shAbd: 8, elbow: 10 }, { yaw: 1.1, palm: "fwd", props: { hands } }),
  pushdown: (hands = "rope") => stand({ lean: 10, shFlex: 8, shAbd: 8, elbow: 98 }, { lean: 10, shFlex: 4, shAbd: 10, elbow: 4 }, { yaw: 1.2, palm: hands === "rope" ? "in" : "down", props: { hands } }),
  skullcrusher: () => supine({ shFlex: 98, shAbd: 8, elbow: 84 }, { shFlex: 92, shAbd: 8, elbow: 6 }, { palm: "down", props: { hands: "sz" } }),
  kickback: () => stand(
    { tilt: 76, hip_l: 92, knee_l: 24, hip_r: 78, knee_r: 92, lean: 2, shFlex_l: -6, elbow_l: 92, shFlex_r: 74, shAbd_r: 6, elbow_r: 4 },
    { tilt: 76, hip_l: 92, knee_l: 24, hip_r: 78, knee_r: 92, lean: 2, shFlex_l: -14, elbow_l: 4, shFlex_r: 74, shAbd_r: 6, elbow_r: 4 },
    { oneArm: true, yaw: 1.45, palm: "in", props: { hands: "db", base: ["sideBench"] } }
  ),
  // Kniebeuge: Hüfte nach hinten-unten, Oberkörper kippt aus der Hüfte (gerader Rücken),
  // Oberschenkel bis etwa parallel, Knie über den Fußspitzen
  squat: (opts = {}) => stand({ tilt: 2, hip: 4, knee: 6, hipAbd: opts.wide ? 16 : 9 }, { tilt: opts.lean ?? 38, lean: 4, hip: (opts.lean ?? 38) + 88, knee: 88 + (opts.shin ?? 34), hipAbd: opts.wide ? 24 : 14 }, {
    yaw: 1.0, dur: 3.2, eccFirst: true, palm: opts.palm || "fwd",
    both: opts.arms || { shAbd: 80, shTwist: 180, elbow: 150, shFlex: -15 },
    props: { hands: "hands" in opts ? opts.hands : "bar", base: opts.base },
  }),
  // Hacksquat: Rücken liegt am Schlitten an und gleitet schräg nach unten-hinten (Hüfte bewegt sich entlang der Lehne)
  hackSquat: () => ({ ...stand({ tilt: -22, hip: -7, knee: 2 }, { tilt: -22, hip: 63, knee: 95 }), eccFirst: true, both: { shAbd: 24, elbow: 135, shFlex: 18 }, yaw: 1.45, dur: 3.2, props: { base: ["sled"] } }),
  legPress: () => ({ root: [0, 0.5, 0], both: { tilt: -55, shAbd: 20, elbow: 20 }, A: { hip: 102, knee: 108 }, B: { hip: 74, knee: 8 }, yaw: 1.45, flatFeet: false, dur: 3.0, props: { base: ["back", "footPlate"] } }),
  legExtension: () => seated({ lean: -8, knee: 92, shFlex: 22, elbow: 30, shAbd: 14 }, { lean: -8, knee: 4, shFlex: 22, elbow: 30, shAbd: 14 }, { yaw: 1.35, flatFeet: false, props: { base: ["seat", "back"] } }),
  legCurlLying: () => ({ root: [0, 0.66, 0], both: { tilt: 90, hip: 0, shFlex: 150, shAbd: 18, elbow: 30 }, A: { knee: 4 }, B: { knee: 118 }, yaw: 1.45, flatFeet: false, props: { base: ["front", "thighFront"] } }),
  legCurlSeated: () => seated({ lean: -10, hip: 92, knee: 8, shFlex: 22, elbow: 30, shAbd: 14 }, { lean: -10, hip: 92, knee: 100, shFlex: 22, elbow: 30, shAbd: 14 }, { yaw: 1.45, flatFeet: false, props: { base: ["seat", "back"] } }),
  lunge: () => stand(
    { hip_l: 24, knee_l: 10, hip_r: -18, knee_r: 8, heel_r: 34 },
    { hip_l: 84, knee_l: 90, hip_r: -8, knee_r: 82, heel_r: 140, lean: 4 },
    { yaw: 1.45, dur: 3.0, eccFirst: true, palm: "in", both: { shAbd: 8, elbow: 6 }, props: { hands: "db" } }
  ),
  hipThrust: () => ({ anchor: "feet", anchorZ: 0.55, A: { tilt: -58, hip: 62, knee: 98 }, B: { tilt: -92, hip: 0, knee: 92 }, both: { shFlex: 16, shAbd: 24, elbow: 14 }, yaw: 1.45, pitch: 0.25, flatFeet: true, palm: "down", props: { hands: "bar", base: ["shoulderBench"] } }),
  abduction: () => seated({ hipAbd: 4 }, { hipAbd: 38 }, { both: { shAbd: 20, elbow: 30 }, yaw: 0.25, pitch: 0.45, props: { base: ["seat", "back"] } }),
  adduction: () => seated({ hipAbd: 38 }, { hipAbd: 4 }, { both: { shAbd: 20, elbow: 30 }, yaw: 0.25, pitch: 0.45, props: { base: ["seat", "back"] } }),
  calfStanding: () => stand({ heel: 0 }, { heel: 38 }, { yaw: 1.45, dur: 2.2 }),
  calfSeated: () => ({ anchor: "feet", both: { hip: 88, knee: 88, shFlex: 30, elbow: 70 }, A: { heel: 0 }, B: { heel: 36 }, yaw: 1.45, dur: 2.2, props: { base: ["seatLow"] } }),

  crunch: () => ({ root: [0, 0.12, 0], both: { tilt: -90, hip: 62, knee: 105, shFlex: 160, shAbd: 45, elbow: 140 }, A: { lean: 0 }, B: { lean: 38 }, yaw: 1.45, pitch: 0.3, flatFeet: true }),
  declineCrunch: () => ({ root: [0, 0.78, 0], both: { tilt: -112, hip: 70, knee: 100, shFlex: 160, shAbd: 45, elbow: 140 }, A: { lean: 0 }, B: { lean: 52 }, yaw: 1.45, pitch: 0.3, flatFeet: false, props: { base: ["back"] } }),
  legRaise: () => ({ root: [0, 0.12, 0], both: { tilt: -90, shAbd: 14, elbow: 6, knee: 6 }, A: { hip: 2 }, B: { hip: 86 }, yaw: 1.45, pitch: 0.3, flatFeet: false }),
  hangingLegRaise: () => ({ anchor: "hands", anchorPos: [2.4, 0.0], barType: "pullup", both: { shFlex: 172, shAbd: 18, elbow: 6 }, A: { hip: 2, knee: 6 }, B: { hip: 92, knee: 10 }, yaw: 1.3, flatFeet: false, palm: "fwd", props: { base: ["bars"] } }),
  plank: () => ({ anchor: "hands", anchorPos: [0.05, 0.0], both: { shFlex: 80, shAbd: 10, elbow: 88, hip: 0, knee: 0 }, A: { tilt: 80, dy: 0 }, B: { tilt: 79, lean: -2 }, yaw: 1.45, dur: 3.5, flatFeet: false, palm: "in" }),
};

// ---------------------------------------------------------------------------
// Bibliothek
// ---------------------------------------------------------------------------
const ex = (id, name, group, equipment, primary, secondary, cues, anim, defaults, aliases = []) => ({
  id, name, group, equipment, primary, secondary, cues, anim, defaults, aliases,
});
const D = (sets, reps, rest) => ({ sets, reps, rest });

export const EXERCISE_GROUPS = ["Brust", "Rücken", "Schultern", "Bizeps", "Trizeps", "Beine", "Po & Hüfte", "Waden", "Bauch", "Ganzkörper"];

// Trainingsart: zweite Ebene für Suche und Filter
export const EXERCISE_TYPES = ["Kraft", "Ausdauer", "Hyrox / Functional", "Mobilität"];

const CORE_LIBRARY = [
  // ---------------- BRUST ----------------
  ex("bankdruecken-lh", "Bankdrücken (Langhantel)", "Brust", "Langhantel", ["chest"], ["triceps", "deltsFront"],
    ["Schulterblätter zusammen und nach unten ziehen", "Stange kontrolliert zur unteren Brust senken", "Füße fest am Boden, Po bleibt auf der Bank"],
    T.benchPress("bar"), D(4, "6-10", 120), ["bankdrücken", "bench press", "flachbankdrücken"]),
  ex("bankdruecken-kh", "Bankdrücken (Kurzhantel)", "Brust", "Kurzhanteln", ["chest"], ["triceps", "deltsFront"],
    ["Hanteln auf Brusthöhe, Ellbogen ca. 45° vom Körper", "Nach oben drücken, oben leicht zusammenführen", "Langsam und tief absenken"],
    T.benchPress("db"), D(3, "8-12", 90), ["kurzhantel bankdrücken", "kh bankdrücken"]),
  ex("schraegbank-lh", "Schrägbankdrücken (Langhantel)", "Brust", "Langhantel", ["chest", "deltsFront"], ["triceps"],
    ["Bank auf ca. 30–45° einstellen", "Stange zur oberen Brust senken", "Schulterblätter fixiert lassen"],
    T.inclinePress("bar"), D(3, "8-10", 90), ["schrägbankdrücken", "incline bench"]),
  ex("schraegbank-multipresse", "Schrägbank Multipresse", "Brust", "Multipresse", ["chest", "deltsFront"], ["triceps"],
    ["Bank so stellen, dass die Stange über der oberen Brust landet", "Kontrolliert absenken, kurz vor der Brust stoppen", "Explosiv hochdrücken, Ellbogen nicht ganz durchstrecken"],
    T.inclinePress("bar"), D(3, "10", 90), ["schrägbank multipresse", "schrägbankdrücken multipresse", "multipresse schrägbank"]),
  ex("schraegbank-kh", "Schrägbankdrücken (Kurzhantel)", "Brust", "Kurzhanteln", ["chest", "deltsFront"], ["triceps"],
    ["Bank auf ca. 30° einstellen", "Hanteln seitlich der oberen Brust absenken", "Oben nicht zusammenschlagen"],
    T.inclinePress("db"), D(3, "8-12", 90), ["kurzhantel schrägbankdrücken"]),
  ex("brustpresse", "Brustpresse (Maschine)", "Brust", "Maschine", ["chest"], ["triceps", "deltsFront"],
    ["Griffe auf Brusthöhe einstellen", "Rücken bleibt am Polster, Brust raus", "Nach vorne drücken, langsam zurück"],
    T.chestPress(false), D(3, "10-12", 60), ["brustpresse maschine", "chest press", "brustpresse sitzend"]),
  ex("brustpresse-schraeg", "Brustpresse Schräg (Maschine)", "Brust", "Maschine", ["chest", "deltsFront"], ["triceps"],
    ["Sitz so einstellen, dass die Griffe auf Höhe der oberen Brust sind", "Schräg nach oben-vorne drücken", "Langsam zurück, Spannung halten"],
    T.chestPress(true), D(3, "8-12", 90), ["brustpresse schräg", "schräge brustpresse", "incline chest press"]),
  ex("butterfly", "Butterfly (Maschine)", "Brust", "Maschine", ["chest"], ["deltsFront"],
    ["Ellbogen leicht gebeugt und auf Schulterhöhe", "Arme vor der Brust zusammenführen, kurz halten", "Langsam öffnen bis zur Dehnung"],
    T.pecDeck(), D(3, "12-15", 60), ["butterfly maschine", "pec deck", "butterfly"]),
  ex("fliegende-kh", "Fliegende (Kurzhantel)", "Brust", "Kurzhanteln", ["chest"], ["deltsFront"],
    ["Leicht gebeugte Arme, wie eine Umarmung", "Seitlich bis zur Dehnung absenken", "Über der Brust zusammenführen"],
    T.dbFly(), D(3, "12", 60), ["fliegende", "kurzhantel fliegende", "flys"]),
  ex("cable-crossover", "Kabelzug Crossover", "Brust", "Kabelzug", ["chest"], ["deltsFront"],
    ["Schritt nach vorne, Oberkörper leicht vorgeneigt", "Griffe in einem Bogen vor dem Körper zusammenführen", "Kontrolliert zurück in die Dehnung"],
    T.cableCross(), D(3, "12-15", 60), ["crossover", "cable fly", "kabel fliegende"]),
  ex("liegestuetze", "Liegestütze", "Brust", "Körpergewicht", ["chest", "triceps"], ["deltsFront", "abs"],
    ["Hände etwas weiter als schulterbreit", "Körper bildet eine gerade Linie, Bauch fest", "Brust bis knapp über den Boden senken"],
    T.pushup(), D(3, "10-20", 60), ["liegestütz", "push ups", "pushups"]),
  ex("dips", "Dips", "Brust", "Barren", ["chest", "triceps"], ["deltsFront"],
    ["Oberkörper leicht nach vorne für mehr Brust", "Absenken bis Oberarme etwa waagerecht", "Schultern nicht hochziehen"],
    T.dips(), D(3, "8-12", 90), ["dips barren", "barrenstütz"]),

  // ---------------- RÜCKEN ----------------
  ex("latzug", "Latzug (breit)", "Rücken", "Kabelzug", ["lats"], ["biceps", "upperBack", "deltsRear"],
    ["Stange breit greifen, Brust raus", "Zur oberen Brust ziehen, Ellbogen nach unten führen", "Langsam nach oben, Lat dehnen"],
    T.latPulldown(), D(3, "10", 90), ["latzug von oben", "latziehen", "lat pulldown", "latzug von oben / klimmzüge", "latzug klimmzüge"]),
  ex("latzug-eng", "Latzug (enger Griff)", "Rücken", "Kabelzug", ["lats"], ["biceps", "upperBack"],
    ["V-Griff oder enger Untergriff", "Zum Brustbein ziehen, Ellbogen eng am Körper", "Oben volle Streckung"],
    T.closePulldown(), D(3, "10-12", 90), ["enger latzug", "latzug eng", "latzug untergriff"]),
  ex("klimmzuege", "Klimmzüge", "Rücken", "Körpergewicht", ["lats"], ["biceps", "upperBack"],
    ["Schulterbreit oder etwas breiter greifen", "Brust zur Stange ziehen", "Kontrolliert bis fast zur vollen Streckung ablassen"],
    T.pullup(), D(3, "6-10", 120), ["klimmzug", "pull ups", "pullups"]),
  ex("rudern-sitzend-kabel", "Rudern sitzend (Kabel)", "Rücken", "Kabelzug", ["upperBack", "lats"], ["biceps", "deltsRear"],
    ["Aufrecht sitzen, Knie leicht gebeugt", "Griff zum Bauch ziehen, Schulterblätter zusammen", "Arme nach vorne strecken, Rücken bleibt gerade"],
    T.seatedRow(), D(3, "12-15", 60), ["rudern sitzen", "rudern sitzend", "kabelrudern", "seated row"]),
  ex("rudern-breit-sitzend", "Breites Rudern im Sitzen (Maschine)", "Rücken", "Maschine", ["upperBack", "deltsRear"], ["lats", "biceps"],
    ["Brust ans Polster, breiter Griff", "Ellbogen weit nach hinten-außen ziehen", "Oben Schulterblätter zusammendrücken"],
    T.wideRow(), D(3, "8-10", 90), ["breites rudern im sitzen", "breites rudern sitzend", "breites rudern", "rudermaschine"]),
  ex("lh-rudern", "Langhantelrudern (Obergriff)", "Rücken", "Langhantel", ["upperBack", "lats"], ["biceps", "deltsRear", "lowerBack"],
    ["Oberkörper ca. 45° vorgeneigt, Rücken gerade", "Stange Richtung Bauchnabel ziehen", "Kontrolliert ablassen"],
    T.bentRow("bar"), D(3, "8-10", 90), ["langhantelrudern", "vorgebeugtes rudern", "barbell row"]),
  ex("lh-rudern-untergriff", "Langhantelrudern im Untergriff", "Rücken", "Langhantel", ["lats", "upperBack"], ["biceps", "deltsRear"],
    ["Oberkörper ca. 45° vorgeneigt, Rücken gerade", "Stange Richtung Bauchnabel ziehen, Ellbogen eng", "Schulterblätter oben zusammenziehen, langsam ablassen"],
    T.bentRow("bar", "fwd"), D(4, "12", 90), ["rudern im untergriff", "langhantel rudern im untergriff", "untergriff rudern"]),
  ex("kh-rudern-einarmig", "Kurzhantelrudern einarmig", "Rücken", "Kurzhantel", ["lats", "upperBack"], ["biceps", "deltsRear"],
    ["Freie Hand und Knie auf der Bank abstützen", "Hantel Richtung Hüfte ziehen", "Rücken bleibt flach, nicht verdrehen"],
    T.oneArmRow(), D(3, "10-12", 60), ["einarmiges rudern", "kurzhantelrudern"]),
  ex("rudern-stehend", "Rudern im Stehen (Kabel)", "Rücken", "Kabelzug", ["upperBack", "lats"], ["biceps", "deltsRear"],
    ["Stabiler Stand, Knie leicht gebeugt", "Griff zum Bauch ziehen, Brust raus", "Langsam nach vorne strecken"],
    T.standingRow(), D(3, "8-12", 90), ["rudern im stehen", "stehendes rudern"]),
  ex("ueberzuege", "Überzüge", "Rücken", "Kurzhantel", ["lats"], ["chest", "triceps"],
    ["Hantel mit beiden Händen über der Brust", "Mit leicht gebeugten Armen hinter den Kopf absenken", "Über den Lat zurück über die Brust ziehen"],
    T.pullover(), D(3, "10-12", 60), ["überzüge", "pullover", "ueberzuege"]),
  ex("hyperextensions", "Hyperextensions", "Rücken", "Hyperextension-Bank", ["lowerBack"], ["glutes", "hamstrings"],
    ["Hüfte knapp vor dem Polster", "Langsam nach unten rollen", "Bis zur geraden Linie aufrichten, nicht überstrecken"],
    T.hyperext(), D(3, "15", 60), ["hyperextension", "rückenstrecker"]),
  ex("kreuzheben", "Kreuzheben", "Rücken", "Langhantel", ["lowerBack", "glutes", "hamstrings"], ["quads", "upperBack", "forearms"],
    ["Stange über der Fußmitte, nah am Schienbein", "Rücken gerade, Brust raus, Lat fest", "Aus den Beinen hochdrücken, Hüfte oben strecken"],
    T.deadlift(), D(2, "8-10", 120), ["deadlift"]),
  ex("rdl", "Rumänisches Kreuzheben", "Rücken", "Langhantel", ["hamstrings", "glutes"], ["lowerBack"],
    ["Knie leicht gebeugt und fixiert", "Hüfte nach hinten schieben, Stange nah an den Beinen", "Bis zur Dehnung hinten am Oberschenkel, dann Hüfte nach vorne"],
    T.rdl(), D(4, "8-10", 90), ["rdls", "rdl", "rumänisches kreuzheben", "rdls/rumänisches kreuzheben", "romanian deadlift"]),
  ex("butterfly-reverse", "Butterfly Reverse (Maschine)", "Rücken", "Maschine", ["deltsRear", "upperBack"], ["traps"],
    ["Brust ans Polster, Griffe auf Schulterhöhe", "Arme mit leicht gebeugten Ellbogen nach hinten führen", "Langsam zurück, Spannung halten"],
    T.reverseFlyMachine(false), D(3, "12-15", 60), ["butterfly reverse", "reverse butterfly", "reverse fly"]),
  ex("butterfly-reverse-einarmig", "Butterfly Reverse einarmig", "Rücken", "Maschine", ["deltsRear", "upperBack"], ["traps"],
    ["Seitlich zur Maschine sitzen bzw. Brust ans Polster", "Einen Arm in weitem Bogen nach hinten führen", "Bewusst aus der hinteren Schulter ziehen"],
    T.reverseFlyMachine(true), D(3, "12-15", 60), ["butterfly reverse einarmig", "reverse butterfly einarmig"]),

  // ---------------- SCHULTERN ----------------
  ex("schulterdruecken-multipresse", "Schulterdrücken (Multipresse)", "Schultern", "Multipresse", ["deltsFront", "deltsSide"], ["triceps"],
    ["Bank aufrecht, Stange vor dem Kopf", "Bis auf Kinnhöhe absenken", "Nach oben drücken, ohne Hohlkreuz"],
    T.shoulderPress("bar"), D(3, "10-15", 60), ["schulterdrücken multipresse"]),
  ex("schulterdruecken-kh", "Schulterdrücken (Kurzhantel)", "Schultern", "Kurzhanteln", ["deltsFront", "deltsSide"], ["triceps"],
    ["Hanteln auf Schulterhöhe, Ellbogen unter den Händen", "Über den Kopf drücken", "Kontrolliert zurück auf Schulterhöhe"],
    T.shoulderPress("db"), D(3, "8-12", 90), ["schulterdrücken", "kurzhantel schulterdrücken", "shoulder press"]),
  ex("schulterpresse-maschine", "Schulterpresse (Maschine)", "Schultern", "Maschine", ["deltsFront", "deltsSide"], ["triceps"],
    ["Sitz so einstellen, dass Griffe auf Schulterhöhe sind", "Nach oben drücken", "Langsam zurück"],
    T.shoulderPress("handle"), D(3, "10-12", 60), ["schulterpresse"]),
  ex("seitheben-kh", "Seitheben (Kurzhantel)", "Schultern", "Kurzhanteln", ["deltsSide"], ["traps"],
    ["Leicht gebeugte Ellbogen, Arme seitlich bis Schulterhöhe", "Schultern unten lassen, nicht mit dem Nacken ziehen", "Kontrolliert absenken, kein Schwung"],
    T.lateralRaise("db"), D(3, "12-15", 60), ["seitheben", "seitheben kh", "seitheben kurzhantel", "lateral raise"]),
  ex("seitheben-maschine", "Seitheben (Maschine)", "Schultern", "Maschine", ["deltsSide"], ["traps"],
    ["Schulter auf Höhe der Drehachse", "Mit den Ellbogen nach außen-oben drücken", "Oben kurz halten, langsam ablassen"],
    T.lateralRaiseMachine(), D(3, "12", 60), ["seitheben maschine", "seitheben an der maschine"]),
  ex("seitheben-kabel", "Seitheben am Kabel (einarmig)", "Schultern", "Kabelzug", ["deltsSide"], ["traps"],
    ["Seitlich zum Kabelturm stehen, Griff vor dem Körper", "Arm seitlich bis Schulterhöhe heben", "Langsam zurück, Spannung halten"],
    T.lateralRaiseCable(), D(3, "12-15", 60), ["kabel seitheben", "seitheben kabel"]),
  ex("frontheben", "Frontheben (Kurzhantel)", "Schultern", "Kurzhanteln", ["deltsFront"], ["chest"],
    ["Arme gestreckt vor dem Körper heben", "Bis Schulterhöhe, nicht höher", "Ohne Schwung absenken"],
    T.frontRaise(), D(3, "12", 60), ["frontheben", "front raise"]),
  ex("vorgebeugtes-seitheben", "Vorgebeugtes Seitheben (Kurzhantel)", "Schultern", "Kurzhanteln", ["deltsRear"], ["upperBack"],
    ["Oberkörper weit vorgebeugt, Rücken gerade", "Arme seitlich nach oben führen", "Schulterblätter nicht hochziehen"],
    T.reverseFlyDb(), D(3, "12-15", 60), ["reverse flys kurzhantel", "vorgebeugtes seitheben"]),
  ex("aufrechtes-rudern", "Aufrechtes Rudern (Langhantel)", "Schultern", "Langhantel", ["deltsSide", "traps"], ["biceps"],
    ["Etwa schulterbreit greifen", "Ellbogen führen die Bewegung, bis Schulterhöhe", "Stange nah am Körper"],
    T.uprightRow(), D(3, "12", 90), ["aufrechtes rudern", "aufrechtes rudern langhantel", "upright row"]),

  // ---------------- BIZEPS ----------------
  ex("bizepscurls-kh", "Bizeps Curls (Kurzhantel)", "Bizeps", "Kurzhanteln", ["biceps"], ["forearms"],
    ["Ellbogen eng am Körper, Handflächen nach vorne", "Hoch bis zur vollen Kontraktion, langsam ablassen", "Oberkörper bleibt ruhig, kein Schwung"],
    T.curl("db"), D(3, "12-15", 60), ["bizeps curls kh", "bizepscurls kh", "kurzhantel curls", "bizeps curls", "bizepscurls"]),
  ex("hammercurls", "Hammercurls", "Bizeps", "Kurzhanteln", ["biceps", "forearms"], [],
    ["Neutraler Griff, Daumen zeigen nach oben", "Ellbogen fixiert", "Langsam ablassen"],
    T.curl("dbN"), D(3, "10-12", 60), ["hammer curls"]),
  ex("bizepscurls-sz", "Bizepscurls (SZ-Stange)", "Bizeps", "SZ-Stange", ["biceps"], ["forearms"],
    ["Schulterbreit an den Knicken greifen", "Ellbogen bleiben seitlich am Körper", "Oben kurz anspannen, langsam ablassen"],
    T.curl("sz"), D(3, "12", 60), ["bizepscurls sz stange", "bizepscurls sz-stange", "sz curls", "bizeps curls sz"]),
  ex("bizepscurls-lh", "Bizepscurls (Langhantel)", "Bizeps", "Langhantel", ["biceps"], ["forearms"],
    ["Schulterbreiter Untergriff", "Ohne Schwung aus dem Rücken curlen", "Kontrolliert ablassen"],
    T.curl("bar"), D(3, "8-12", 60), ["langhantel curls", "barbell curl"]),
  ex("konzentrationscurls", "Konzentrationscurls", "Bizeps", "Kurzhantel", ["biceps"], [],
    ["Ellbogen an der Innenseite des Oberschenkels abstützen", "Langsam hochcurlen, oben kurz halten", "Ganz ablassen bis zur Streckung"],
    T.concentrationCurl(), D(3, "15", 45), ["concentration curls", "konzentrations curls"]),
  ex("bizepsmaschine", "Bizepsmaschine", "Bizeps", "Maschine", ["biceps"], ["forearms"],
    ["Oberarme flach aufs Polster", "Hochcurlen bis zur vollen Kontraktion", "Nicht ganz ablegen, Spannung halten"],
    T.preacherCurl(), D(3, "10", 60), ["bizeps maschine", "scottcurls", "scott curls", "preacher curl"]),
  ex("kabelcurls", "Bizepscurls am Kabel", "Bizeps", "Kabelzug", ["biceps"], ["forearms"],
    ["Stange am unteren Kabel, Ellbogen fixiert", "Hoch bis zur vollen Kontraktion", "Langsam zurück"],
    T.cableCurl(), D(3, "12", 60), ["kabel curls"]),

  // ---------------- TRIZEPS ----------------
  ex("trizeps-ueberkopf-sz", "Trizepsdrücken Überkopf (SZ-Stange)", "Trizeps", "SZ-Stange", ["triceps"], [],
    ["Oberarme senkrecht neben dem Kopf fixieren", "Nur die Unterarme bewegen, Stange hinter den Kopf ablassen", "Bauch fest, kein Hohlkreuz"],
    T.overheadExt("sz"), D(3, "12-15", 60), ["trizeps drücken sz überkopf", "trizepsdrücken überkopf sz-stange", "trizepsdrücken überkopf", "trizeps überkopf"]),
  ex("trizeps-ueberkopf-kh", "Trizepsdrücken Überkopf (Kurzhantel)", "Trizeps", "Kurzhantel", ["triceps"], [],
    ["Hantel mit beiden Händen hinter dem Kopf", "Ellbogen zeigen nach oben", "Strecken ohne Schwung"],
    T.overheadExt("db1"), D(3, "12", 60), ["french press kurzhantel"]),
  ex("trizeps-seil", "Trizepsdrücken am Kabel (Seil)", "Trizeps", "Kabelzug", ["triceps"], [],
    ["Ellbogen seitlich am Körper fixieren", "Seil nach unten drücken und unten auseinanderziehen", "Langsam zurück bis ca. 90°"],
    T.pushdown("rope"), D(3, "12", 60), ["trizeps seil kabelturm", "trizeps seil", "pushdown seil", "trizepsdrücken seil"]),
  ex("trizeps-stange", "Trizepsdrücken am Kabel (Stange)", "Trizeps", "Kabelzug", ["triceps"], [],
    ["Obergriff, Ellbogen fixiert", "Stange nach unten bis zur Streckung drücken", "Langsam zurück"],
    T.pushdown("cablebar"), D(3, "12", 60), ["pushdown", "trizepsdrücken kabel"]),
  ex("french-press", "French Press (SZ, liegend)", "Trizeps", "SZ-Stange", ["triceps"], [],
    ["Oberarme senkrecht, leicht Richtung Kopf geneigt", "Stange zur Stirn senken", "Nur aus dem Ellbogen strecken"],
    T.skullcrusher(), D(3, "10-12", 60), ["skull crusher", "stirndrücken", "french press"]),
  ex("kickbacks", "Trizeps Kickbacks", "Trizeps", "Kurzhantel", ["triceps"], [],
    ["Oberkörper vorgebeugt, Oberarm parallel zum Körper", "Unterarm nach hinten strecken", "Oberarm bewegt sich nicht"],
    T.kickback(), D(3, "12-15", 45), ["kickbacks", "trizeps kickback"]),
  ex("enges-bankdruecken", "Enges Bankdrücken", "Trizeps", "Langhantel", ["triceps"], ["chest", "deltsFront"],
    ["Etwa schulterbreit greifen", "Ellbogen eng am Körper absenken", "Aus dem Trizeps hochdrücken"],
    T.closeGripBench(), D(3, "8-10", 90), ["close grip bench"]),

  // ---------------- BEINE ----------------
  ex("kniebeuge", "Kniebeuge (Langhantel)", "Beine", "Langhantel", ["quads", "glutes"], ["hamstrings", "lowerBack"],
    ["Füße schulterbreit, Knie zeigen Richtung Fußspitzen", "Hüfte nach hinten-unten, Brust bleibt aufrecht", "Über die ganze Fußsohle hochdrücken"],
    T.squat(), D(4, "6-10", 120), ["kniebeugen", "squats", "squat", "back squat"]),
  ex("squats-multipresse", "Squats (Multipresse)", "Beine", "Multipresse", ["quads", "glutes"], ["hamstrings"],
    ["Füße etwas vor der Stange", "Kontrolliert tief beugen, Rücken gerade", "Über die Fersen hochdrücken"],
    T.squat({ lean: 22 }), D(3, "15", 90), ["squats multipresse", "kniebeugen multipresse", "multipresse squats"]),
  ex("goblet-squat", "Goblet Squat", "Beine", "Kurzhantel", ["quads", "glutes"], ["abs"],
    ["Hantel senkrecht vor der Brust halten", "Tief beugen, Ellbogen zwischen die Knie", "Oberkörper aufrecht lassen"],
    T.squat({ lean: 18, hands: "db1", palm: "in", arms: { shFlex: 25, shAbd: 18, elbow: 145 } }), D(3, "10-12", 60), ["goblet squats"]),
  ex("belt-squat", "Belt Squat (Maschine)", "Beine", "Maschine", ["quads", "glutes"], ["adductors"],
    ["Breiter Stand, Fußspitzen leicht nach außen", "Oberkörper aufrecht, Griffe nur zur Stabilität", "Tief in die Hocke, über die ganze Sohle hochdrücken"],
    T.squat({ wide: true, lean: 14, hands: null, palm: "in", arms: { shFlex: 35, elbow: 60, shAbd: 10 } }), D(3, "10", 90), ["belt squat maschine breiter stand", "belt squat", "belt squat maschine"]),
  ex("hackenschmidt", "Hackenschmidt (Hacksquat)", "Beine", "Maschine", ["quads"], ["glutes"],
    ["Rücken fest ans Polster, Schultern unter die Pads", "Tief beugen, Knie folgen den Fußspitzen", "Nicht ganz durchstrecken oben"],
    T.hackSquat(), D(3, "10-15", 90), ["hackenschmidt/hacksquat", "hacksquat", "hack squat", "hackenschmidt"]),
  ex("beinpresse", "Beinpresse 45°", "Beine", "Maschine", ["quads", "glutes"], ["hamstrings"],
    ["Füße schulterbreit mittig auf die Platte", "Absenken bis ca. 90° im Knie, Po bleibt am Polster", "Wegdrücken, Knie nicht ganz durchstrecken"],
    T.legPress(), D(4, "10", 90), ["beinpresse 45°", "beinpresse", "leg press", "beinpresse 45"]),
  ex("beinstrecker", "Beinstrecker", "Beine", "Maschine", ["quads"], [],
    ["Knie auf Höhe der Drehachse der Maschine", "Oben kurz halten und Oberschenkel anspannen", "Langsam zurück, Gewicht nicht aufschlagen lassen"],
    T.legExtension(), D(3, "10-12", 60), ["beinstrecker", "leg extension", "beinstrecken"]),
  ex("beinbeuger-liegend", "Beinbeuger liegend", "Beine", "Maschine", ["hamstrings"], ["calves"],
    ["Knie knapp hinter dem Polster, Hüfte bleibt unten", "Fersen Richtung Po ziehen", "Langsam strecken"],
    T.legCurlLying(), D(3, "12", 60), ["beinbeuger liegend", "liegender beinbeuger", "leg curl liegend"]),
  ex("beinbeuger-sitzend", "Beinbeuger sitzend", "Beine", "Maschine", ["hamstrings"], ["calves"],
    ["Knie auf Höhe der Drehachse, Oberschenkelpolster fest", "Unterschenkel nach unten-hinten ziehen", "Langsam zurück bis fast gestreckt"],
    T.legCurlSeated(), D(3, "12-15", 60), ["beinbeuger sitzend", "sitzender beinbeuger", "leg curl sitzend"]),
  ex("ausfallschritte", "Ausfallschritte (Kurzhantel)", "Beine", "Kurzhanteln", ["quads", "glutes"], ["hamstrings", "adductors"],
    ["Großer Schritt nach vorne", "Hinteres Knie bis knapp über den Boden", "Vorderes Knie bleibt über dem Fuß"],
    T.lunge(), D(3, "10 je Bein", 90), ["ausfallschritt", "lunges", "walking lunges", "gehende ausfallschritte"]),

  // ---------------- PO & HÜFTE ----------------
  ex("hip-thrust", "Hip Thrust", "Po & Hüfte", "Langhantel", ["glutes"], ["hamstrings"],
    ["Oberer Rücken an der Bank, Füße hüftbreit", "Hüfte hochdrücken bis zur geraden Linie", "Oben Po fest anspannen, Kinn zur Brust"],
    T.hipThrust(), D(3, "10-12", 90), ["hipthrust", "hip thrusts", "glute bridge"]),
  ex("abduktion", "Abduktion (Maschine)", "Po & Hüfte", "Maschine", ["abductors", "glutes"], [],
    ["Aufrecht sitzen, Polster außen an den Knien", "Beine kontrolliert nach außen drücken", "Langsam zurück, Gewicht nicht absetzen"],
    T.abduction(), D(3, "12-15", 60), ["abduktion", "abduktoren", "abductor"]),
  ex("adduktion", "Adduktion (Maschine)", "Po & Hüfte", "Maschine", ["adductors"], [],
    ["Polster innen an den Knien", "Beine kontrolliert zusammendrücken", "Langsam öffnen"],
    T.adduction(), D(3, "12-15", 60), ["adduktion", "adduktoren", "adductor"]),

  // ---------------- WADEN ----------------
  ex("wadenheben-stehend", "Wadenheben stehend", "Waden", "Maschine", ["calves"], [],
    ["Fußballen auf der Kante, Ferse frei", "So hoch wie möglich auf die Zehen", "Tief absenken bis zur Dehnung"],
    T.calfStanding(), D(4, "12-15", 60), ["wadenheben", "calf raises", "wadenheben stehend"]),
  ex("wadenheben-sitzend", "Wadenheben sitzend", "Waden", "Maschine", ["calves"], [],
    ["Polster auf den Oberschenkeln knapp über den Knien", "Fersen maximal hochdrücken, oben halten", "Langsam tief absenken"],
    T.calfSeated(), D(3, "15-20", 60), ["waden sitzend", "sitzendes wadenheben", "wadenheben sitzend"]),

  // ---------------- BAUCH ----------------
  ex("crunches", "Crunches", "Bauch", "Körpergewicht", ["abs"], ["obliques"],
    ["Füße aufgestellt, Hände an den Schläfen", "Oberkörper einrollen, unterer Rücken bleibt am Boden", "Nicht am Kopf ziehen"],
    T.crunch(), D(3, "20", 45), ["crunch", "bauchpresse"]),
  ex("crunches-negativ", "Crunches Schrägbank negativ", "Bauch", "Bank", ["abs"], ["obliques"],
    ["Beine unter den Polstern einhaken", "Oberkörper kontrolliert einrollen", "Langsam zurück, nicht ganz ablegen"],
    T.declineCrunch(), D(3, "15-20", 60), ["crunches schrägbank negativ", "negativ crunches", "decline crunches"]),
  ex("beinheben-liegend", "Beinheben liegend (Leg Raises)", "Bauch", "Körpergewicht", ["abs"], ["obliques"],
    ["Rücken flach am Boden, Hände neben dem Körper", "Gestreckte Beine bis ca. 90° heben", "Langsam absenken, Füße nicht ablegen"],
    T.legRaise(), D(4, "15", 45), ["leg raises", "beinheben"]),
  ex("beinheben-haengend", "Beinheben hängend", "Bauch", "Klimmzugstange", ["abs"], ["obliques", "forearms"],
    ["Ruhig hängen, kein Schwung", "Beine bis mindestens waagerecht heben", "Kontrolliert absenken"],
    T.hangingLegRaise(), D(3, "10-15", 60), ["hanging leg raises", "hängendes beinheben"]),
  ex("plank", "Plank (Unterarmstütz)", "Bauch", "Körpergewicht", ["abs"], ["obliques", "deltsFront"],
    ["Ellbogen unter den Schultern", "Körper in einer Linie, Po nicht hochstrecken", "Bauch und Po fest anspannen, ruhig atmen"],
    T.plank(), D(3, "30-60 Sek.", 45), ["unterarmstütz", "planks"]),
];


// ---------------------------------------------------------------------------
// Erweiterung (Dezember 2026): weitere Kraftübungen, Ausdauer, Hyrox/Functional,
// Mobilität. Zyklische Bewegungen (Laufen, Rad, Rudern …) laufen gleichmäßig hin
// und her (anim.cyclic); Schrittfolgen werden über links/rechts gespiegelt.
// ---------------------------------------------------------------------------
const mirror = (p) => {
  const o = {};
  for (const [k, v] of Object.entries(p)) {
    if (k.endsWith("_l")) o[k.slice(0, -2) + "_r"] = v;
    else if (k.endsWith("_r")) o[k.slice(0, -2) + "_l"] = v;
    else o[k] = v;
  }
  return o;
};
// Schritt: linkes Bein vorn + rechter Arm vorn (und umgekehrt)
const stride = ({ hipF, kneeF, hipB, kneeB, armF, armB, ...rest }) => {
  const A = { hip_l: hipF, knee_l: kneeF, hip_r: hipB, knee_r: kneeB, ...rest };
  if (armF !== undefined) Object.assign(A, { shFlex_r: armF, shFlex_l: armB });
  return [A, mirror(A)];
};
const BAR_BACK = { shAbd: 80, shTwist: 180, elbow: 150, shFlex: -15 };
const FRONT_RACK = { shFlex: 100, shAbd: 18, elbow: 150 };
const withType = (type, list) => list.map((e) => ({ ...e, type }));

const [RUN_A, RUN_B] = stride({ hipF: 42, kneeF: 32, hipB: -16, kneeB: 80, armF: 42, armB: -38, elbow: 88, lean: 8 });
const [WALK_A, WALK_B] = stride({ hipF: 22, kneeF: 6, hipB: -14, kneeB: 22, armF: 12, armB: -10, elbow: 8, lean: 2 });
const [XT_A, XT_B] = stride({ hipF: 26, kneeF: 24, hipB: -8, kneeB: 30, armF: 38, armB: 2, elbow: 70, lean: 6 });
const [BIKE_A, BIKE_B] = stride({ hipF: 112, kneeF: 112, hipB: 62, kneeB: 36, elbow: 28, tilt: 22 });
const [STEP_A, STEP_B] = stride({ hipF: 58, kneeF: 66, hipB: 0, kneeB: 4, armF: 20, armB: -10, elbow: 40, lean: 10 });
const [SLED_A, SLED_B] = stride({ hipF: 96, kneeF: 92, hipB: 30, kneeB: 14, tilt: 42 });
const [MC_A, MC_B] = stride({ hipF: 108, kneeF: 118, hipB: 0, kneeB: 0 });
const HB_Y = 1.09, HB_Z = 0.76; // Lenker Ergometer (an Handposition angepasst)
const TREADMILL = [[0, 0.06, 0, 0.7, 0.12, 1.7, "pad"], [0.38, 0.6, 0.62, 0.05, 1.08, 0.05, "steel"], [-0.38, 0.6, 0.62, 0.05, 1.08, 0.05, "steel"], [0, 1.12, 0.62, 0.8, 0.05, 0.12, "steel"]];

const KRAFT_EXTRA = [
  ex("frontkniebeuge", "Frontkniebeuge (Langhantel)", "Beine", "Langhantel", ["quads"], ["glutes", "abs", "upperBack"],
    ["Stange vorne auf den Schultern, Ellbogen hoch", "Oberkörper aufrecht, Knie nach vorn über die Zehen", "Tief gehen, Brust bleibt oben"],
    T.squat({ lean: 18, shin: 40, arms: FRONT_RACK, palm: "up" }), D(4, "5-8", 120), ["front squat", "frontsquat", "frontkniebeugen"]),
  ex("sumo-kreuzheben", "Sumo-Kreuzheben", "Po & Hüfte", "Langhantel", ["glutes", "adductors", "quads"], ["hamstrings", "lowerBack", "upperBack"],
    ["Breiter Stand, Fußspitzen nach außen", "Griff schulterbreit innerhalb der Knie", "Hüfte nach vorn schieben, Rücken gerade"],
    stand({ tilt: 38, hip: 98, knee: 84, hipAbd: 30, lean: 4, shFlex: 42, elbow: 2 }, { tilt: 0, hip: 2, knee: 3, hipAbd: 30, shFlex: 0, elbow: 2 }, { yaw: 0.6, dur: 3.2, palm: "back", grip: 0.4, props: { hands: "bar" } }),
    D(4, "5", 150), ["sumo deadlift", "sumo kreuzheben"]),
  ex("bulgarian-split-squat", "Bulgarian Split Squat (Kurzhantel)", "Beine", "Kurzhanteln + Bank", ["quads", "glutes"], ["adductors", "hamstrings"],
    ["Hinterer Fuß auf der Bank", "Vorderes Knie über dem Fuß, Oberkörper leicht nach vorn", "Tief absenken, über die Ferse hochdrücken"],
    stand({ hip_l: 36, knee_l: 30, hip_r: -8, knee_r: 64, heel_r: 60, shAbd: 8, elbow: 6 }, { hip_l: 86, knee_l: 92, hip_r: -6, knee_r: 104, heel_r: 70, lean: 10, shAbd: 8, elbow: 6 },
      { yaw: 1.45, dur: 3.0, eccFirst: true, palm: "in", props: { hands: "db", boxes: [[0, 0.19, -0.54, 0.4, 0.38, 0.4, "pad"]] } }),
    D(3, "8-10 je Seite", 90), ["bulgarian split squats", "bulgarische kniebeuge", "split squat"]),
  ex("good-morning", "Good Morning (Langhantel)", "Beine", "Langhantel", ["hamstrings", "lowerBack"], ["glutes"],
    ["Stange auf dem oberen Rücken", "Knie leicht gebeugt, Hüfte nach hinten schieben", "Rücken gerade bis Oberkörper fast waagrecht"],
    stand({ ...hinge(0, 10), ...BAR_BACK }, { ...hinge(72, 18), lean: 2, ...BAR_BACK }, { yaw: 1.45, dur: 3.2, eccFirst: true, grip: 0.7, props: { hands: "bar" } }),
    D(3, "10", 90), ["good mornings"]),
  ex("face-pulls", "Face Pulls (Kabel, Seil)", "Schultern", "Kabelzug", ["deltsRear", "upperBack"], ["traps", "biceps"],
    ["Seil auf Gesichtshöhe", "Zum Gesicht ziehen, Ellbogen hoch und nach außen", "Hände enden neben den Ohren, Schulterblätter zusammen"],
    stand({ shFlex: 88, shAbd: 6, elbow: 6, lean: -6 }, { shAbd: 82, shFlex: -12, shTwist: 90, elbow: 112, lean: -6 }, { yaw: 2.5, pitch: 0.2, palm: "in", props: { hands: "rope" } }),
    D(3, "12-15", 60), ["face pull", "facepulls"]),
  ex("arnold-press", "Arnold Press (Kurzhantel)", "Schultern", "Kurzhanteln", ["deltsFront", "deltsSide"], ["triceps"],
    ["Start: Hanteln vor dem Gesicht, Handflächen zu dir", "Beim Hochdrücken Ellbogen nach außen drehen", "Oben Handflächen nach vorn"],
    seated({ shFlex: 82, shAbd: 10, elbow: 150 }, OHP_B, { yaw: 0.6, palm: "back", props: { hands: "db", base: ["back", "seat"] } }), D(3, "8-12", 90), ["arnold press", "arnold drücken"]),
  ex("t-bar-rudern", "T-Bar-Rudern", "Rücken", "T-Bar / Langhantel", ["lats", "upperBack"], ["biceps", "deltsRear", "lowerBack"],
    ["Stange zwischen den Beinen, enger Griff", "Rücken gerade, Oberkörper ca. 45°", "Griff zum Bauch ziehen, Ellbogen eng"],
    stand({ ...hinge(48, 26), lean: 4, shFlex: 52, elbow: 4 }, { ...hinge(48, 26), lean: 4, shFlex: -26, elbow: 96 }, { yaw: 1.45, palm: "in", grip: 0.16, props: { hands: "handle" } }),
    D(4, "8-10", 90), ["t bar row", "t-bar rudern", "landmine rudern"]),
  ex("straight-arm-pulldown", "Überzüge am Kabel (Straight-Arm Pulldown)", "Rücken", "Kabelzug", ["lats"], ["triceps", "abs"],
    ["Arme fast gestreckt, leicht nach vorn geneigt", "Stange in einem Bogen bis zu den Oberschenkeln ziehen", "Langsam zurück bis über Kopfhöhe"],
    stand({ tilt: 14, hip: 20, knee: 12, shFlex: 118, elbow: 10 }, { tilt: 14, hip: 20, knee: 12, shFlex: 4, elbow: 8 }, { yaw: 1.3, palm: "down", grip: 0.5, props: { hands: "cablebar" } }),
    D(3, "12-15", 60), ["straight arm pulldown", "kabelüberzüge", "lat pulldown gestreckt"]),
  ex("glute-bridge", "Glute Bridge (Boden)", "Po & Hüfte", "Körpergewicht", ["glutes"], ["hamstrings", "lowerBack"],
    ["Rückenlage, Füße hüftbreit nah am Po", "Becken anheben bis Knie, Hüfte und Schultern eine Linie bilden", "Oben 1–2 Sekunden Po anspannen"],
    { anchor: "feet", anchorZ: 0.4, A: { tilt: -90, hip: 50, knee: 96, shAbd: 18, elbow: 4 }, B: { tilt: -118, hip: 4, knee: 92, shAbd: 18, shFlex: -26, elbow: 4 }, yaw: 1.45, pitch: 0.25, flatFeet: true },
    D(3, "15", 60), ["glute bridge", "beckenheben", "hip bridge"]),
  ex("dead-bug", "Dead Bug", "Bauch", "Körpergewicht", ["abs"], ["obliques"],
    ["Rückenlage, Lendenwirbelsäule an den Boden drücken", "Gegengleich: einen Arm über Kopf, das andere Bein strecken", "Langsam zurück und Seite wechseln"],
    { root: [0, 0.12, 0], both: { tilt: -90 }, A: { shFlex: 90, hip: 90, knee: 90 }, B: { shFlex_l: 168, shFlex_r: 90, hip_l: 90, knee_l: 90, hip_r: 14, knee_r: 4 }, yaw: 1.3, pitch: 0.35, dur: 3.2 },
    D(3, "8 je Seite", 60), ["deadbug", "dead bugs", "toter käfer"]),
  ex("hollow-hold", "Hollow Hold", "Bauch", "Körpergewicht", ["abs"], ["obliques"],
    ["Rückenlage, unterer Rücken bleibt am Boden", "Schultern und gestreckte Beine leicht anheben", "Arme neben den Ohren, Spannung halten"],
    { root: [0, 0.14, 0], both: { tilt: -90 }, A: { lean: 6, hip: 12, knee: 2, shFlex: 170 }, B: { lean: 8, hip: 14, knee: 2, shFlex: 172 }, yaw: 1.45, pitch: 0.3, dur: 4.0 },
    D(3, "30 s", 45), ["hollow body", "hollow body hold"]),
];

const AUSDAUER = [
  ex("laufen", "Laufen / Laufband", "Beine", "Laufband", ["quads", "hamstrings", "calves"], ["glutes", "abs"],
    ["Aufrecht laufen, leicht nach vorn geneigt", "Füße unter dem Körper aufsetzen, kurze Schritte", "Arme locker im 90°-Winkel mitschwingen"],
    { anchor: "feet", A: RUN_A, B: RUN_B, cyclic: true, dur: 0.62, flatFeet: false, yaw: 1.45, props: { boxes: TREADMILL } }, D(1, "20 min", 0), ["laufen", "joggen", "laufband", "running", "lauf"]),
  ex("gehen-steigung", "Gehen mit Steigung (Laufband)", "Beine", "Laufband", ["glutes", "calves"], ["quads", "hamstrings"],
    ["Steigung 8–15 %, zügiges Tempo", "Nicht am Geländer festhalten", "Aufrechte Haltung, ganze Fußsohle abrollen"],
    { anchor: "feet", A: { ...WALK_A, lean: 8, shFlex_r: 18, shFlex_l: -14 }, B: { ...WALK_B, lean: 8, shFlex_l: 18, shFlex_r: -14 }, cyclic: true, dur: 1.0, yaw: 1.45, props: { boxes: TREADMILL } },
    D(1, "20 min", 0), ["incline walk", "laufband steigung", "12-3-30"]),
  ex("radfahren", "Radfahren (Ergometer)", "Beine", "Ergometer", ["quads", "glutes"], ["calves", "hamstrings"],
    ["Sattelhöhe: Knie unten leicht gebeugt", "Gleichmäßig treten, Oberkörper ruhig", "Intensität über Widerstand oder Trittfrequenz"],
    { root: [0, 0.92, 0], A: { ...BIKE_A, shFlex: 66, elbow: 42 }, B: { ...BIKE_B, shFlex: 66, elbow: 42 }, cyclic: true, dur: 0.9, flatFeet: false, yaw: 1.45, props: { hands: "handle", boxes: [[0, 0.81, -0.04, 0.24, 0.06, 0.28, "pad"], [0, 0.52, 0.04, 0.05, 0.56, 0.05, "steel"], [0, 0.04, 0.3, 0.5, 0.08, 1.0, "steel"], [0, 0.31, 0.3, 0.05, 0.42, 0.42, "plate"], [0, HB_Y / 2 + 0.1, HB_Z, 0.05, HB_Y - 0.2, 0.05, "steel"], [0, HB_Y, HB_Z, 0.52, 0.04, 0.05, "steel"]] } },
    D(1, "30 min", 0), ["radfahren", "fahrrad", "ergometer", "bike", "spinning", "indoor cycling"]),
  ex("rudern-ergometer", "Rudergerät", "Ganzkörper", "Rudergerät", ["lats", "quads", "upperBack"], ["glutes", "hamstrings", "biceps", "abs"],
    ["Reihenfolge Zug: Beine – Oberkörper – Arme", "Griff zum unteren Brustbein ziehen", "Zurück: Arme – Oberkörper – Beine"],
    { anchor: "feetZ", anchorZ: 0.62, root: [0, 0.42, 0], A: { tilt: 20, hip: 132, knee: 126, shFlex: 74, elbow: 4 }, B: { tilt: -20, hip: 56, knee: 4, shFlex: -24, elbow: 112 }, cyclic: true, dur: 2.0, flatFeet: false, yaw: 1.45, palm: "down", grip: 0.3,
      props: { hands: "cablebar", boxes: [[0, 0.15, 0.2, 0.16, 0.3, 2.3, "steel"], [0, 0.17, 0.74, 0.38, 0.3, 0.04, "steel"], [0, 0.38, 1.32, 0.5, 0.6, 0.3, "plate"]] } },
    D(1, "2000 m", 0), ["rudermaschine", "ruderergometer", "concept2", "rowing", "indoor rowing"]),
  ex("skierg", "SkiErg", "Ganzkörper", "SkiErg", ["lats", "triceps", "abs"], ["glutes", "hamstrings", "deltsRear"],
    ["Griffe über Kopf, Arme fast gestreckt", "Mit Oberkörper und Armen kraftvoll nach unten ziehen, Hüfte beugen", "Hände enden neben den Oberschenkeln, zurück strecken"],
    stand({ tilt: 0, hip: 4, knee: 6, shFlex: 158, shAbd: 18, elbow: 18 }, { ...hinge(42, 32), shFlex: 30, shAbd: 12, elbow: 10 },
      { cyclic: true, dur: 1.3, yaw: 1.2, palm: "in", props: { hands: "handle", boxes: [[0, 1.05, 0.72, 0.18, 2.1, 0.14, "steel"]] } }),
    D(1, "1000 m", 0), ["ski erg", "skierg", "skiergometer"]),
  ex("crosstrainer", "Crosstrainer", "Ganzkörper", "Crosstrainer", ["quads", "glutes"], ["hamstrings", "chest", "upperBack"],
    ["Aufrecht stehen, Füße flach auf den Pedalen", "Mit Armen aktiv schieben und ziehen", "Gleichmäßiges Tempo"],
    { anchor: "feet", A: XT_A, B: XT_B, cyclic: true, dur: 1.1, yaw: 1.45, props: { hands: "handle", boxes: [[0, 0.05, 0.1, 0.6, 0.1, 1.4, "steel"]] } }, D(1, "20 min", 0), ["crosstrainer", "elliptical", "ellipsentrainer"]),
  ex("stepper", "Stepper / Treppensteiger", "Beine", "Stepper", ["glutes", "quads"], ["calves", "hamstrings"],
    ["Ganzen Fuß auf die Stufe setzen", "Oberkörper aufrecht, nur leicht am Geländer halten", "Gleichmäßiger Rhythmus"],
    { anchor: "feet", A: STEP_A, B: STEP_B, cyclic: true, dur: 1.0, yaw: 1.45 }, D(1, "15 min", 0), ["stairmaster", "treppensteiger", "stepper", "stair climber"]),
  ex("seilspringen", "Seilspringen", "Waden", "Springseil", ["calves"], ["quads", "deltsSide", "forearms"],
    ["Auf den Fußballen springen, Knie locker", "Ellbogen nah am Körper, Seil aus den Handgelenken drehen", "Kleine, schnelle Sprünge"],
    stand({ knee: 14, hip: 8, heel: 10, shAbd: 26, elbow: 78 }, { knee: 4, hip: 2, heel: 42, shAbd: 26, elbow: 78 }, { cyclic: true, dur: 0.5, yaw: 0.5, palm: "in", props: { hands: "handle" } }),
    D(5, "1 min", 30), ["seilspringen", "jump rope", "springseil", "rope skipping"]),
];

const FUNCTIONAL = [
  ex("sled-push", "Sled Push (Schlitten schieben)", "Ganzkörper", "Schlitten", ["quads", "glutes"], ["calves", "chest", "triceps", "abs"],
    ["Arme gestreckt an den Stangen, Körper schräg nach vorn", "Kurze, kraftvolle Schritte über den Fußballen", "Rücken gerade, Blick nach unten-vorn"],
    { anchor: "feet", A: { ...SLED_A, shFlex: 92, elbow: 22 }, B: { ...SLED_B, shFlex: 92, elbow: 22 }, cyclic: true, dur: 1.2, flatFeet: false, yaw: 1.45, palm: "in",
      props: { hands: "handle", boxes: [[0, 0.1, 1.38, 0.62, 0.14, 0.72, "steel"], [0.17, 0.56, 1.06, 0.05, 0.8, 0.05, "steel"], [-0.17, 0.56, 1.06, 0.05, 0.8, 0.05, "steel"], [0, 0.29, 1.46, 0.42, 0.24, 0.42, "plate"]] } },
    D(4, "25 m", 120), ["sled push", "schlitten schieben", "prowler"]),
  ex("sled-pull", "Sled Pull (Schlitten ziehen)", "Rücken", "Schlitten + Seil", ["lats", "biceps", "upperBack"], ["glutes", "hamstrings", "forearms"],
    ["Stabiler, breiter Stand, Körper leicht zurück", "Seil Hand über Hand kräftig zu dir ziehen", "Rücken gerade, Beine arbeiten mit"],
    stand({ tilt: -10, hip: 30, knee: 34, hipAbd: 14, shFlex_r: 82, elbow_r: 8, shFlex_l: -12, elbow_l: 88 }, { tilt: -10, hip: 30, knee: 34, hipAbd: 14, shFlex_l: 82, elbow_l: 8, shFlex_r: -12, elbow_r: 88 },
      { cyclic: true, dur: 1.2, yaw: 1.2, palm: "in", props: { hands: "handle", ropeTo: [0, 0.18, 3.2], boxes: [[0, 0.14, 3.45, 0.7, 0.2, 0.7, "steel"], [0, 0.32, 3.5, 0.45, 0.2, 0.4, "plate"]] } }),
    D(4, "25 m", 120), ["sled pull", "schlitten ziehen"]),
  ex("burpees", "Burpees", "Ganzkörper", "Körpergewicht", ["quads", "chest"], ["glutes", "triceps", "abs", "calves"],
    ["Hände vor die Füße, in den Liegestütz springen", "Brust zum Boden, Füße zurück zu den Händen", "Aus der Hocke hochspringen, Arme über Kopf"],
    stand({ ...hinge(62, 120), hip: 150, knee: 126, shFlex: 78, elbow: 4 }, { tilt: 0, hip: 2, knee: 2, heel: 40, shFlex: 168, shAbd: 20, elbow: 6 }, { dur: 1.6, yaw: 1.2 }),
    D(4, "10", 60), ["burpee", "burpees"]),
  ex("burpee-broad-jumps", "Burpee Broad Jumps", "Ganzkörper", "Körpergewicht", ["quads", "glutes", "chest"], ["calves", "triceps", "abs"],
    ["Burpee mit Brust am Boden", "Aus der Hocke beidbeinig weit nach vorn springen", "Weich landen und direkt den nächsten Burpee"],
    stand({ ...hinge(62, 120), hip: 150, knee: 126, shFlex: 78, elbow: 4 }, { ...hinge(30, 30), shFlex: 120, elbow: 8, heel: 30 }, { dur: 1.8, yaw: 1.45 }),
    D(4, "20 m", 90), ["burpee broad jump", "bbj", "burpee weitsprung"]),
  ex("farmers-carry", "Farmer's Carry", "Ganzkörper", "Kurzhanteln / Kettlebells", ["forearms", "traps"], ["abs", "glutes", "quads"],
    ["Schwere Gewichte seitlich, Arme lang", "Schultern unten, Oberkörper aufrecht", "Zügige, kurze Schritte"],
    { anchor: "feet", A: { ...WALK_A, shFlex_l: 0, shFlex_r: 0, shAbd: 8 }, B: { ...WALK_B, shFlex_l: 0, shFlex_r: 0, shAbd: 8 }, cyclic: true, dur: 0.9, yaw: 1.2, palm: "in", props: { hands: "db" } },
    D(4, "40 m", 90), ["farmers walk", "farmer carry", "farmers carry", "bauerngang"]),
  ex("sandbag-lunges", "Sandbag Lunges", "Beine", "Sandsack", ["quads", "glutes"], ["hamstrings", "adductors", "abs"],
    ["Sandsack auf den Schultern hinter dem Kopf", "Großer Schritt, hinteres Knie bis knapp über den Boden", "Abwechselnd vorwärts gehen"],
    stand({ hip_l: 24, knee_l: 10, hip_r: -18, knee_r: 8, heel_r: 34, ...BAR_BACK }, { hip_l: 84, knee_l: 90, hip_r: -8, knee_r: 82, heel_r: 140, lean: 4, ...BAR_BACK },
      { yaw: 1.45, dur: 2.4, eccFirst: true, grip: 0.5, props: { hands: "bag" } }),
    D(4, "20 m", 90), ["sandbag lunges", "sandsack ausfallschritte", "sandbag walking lunges"]),
  ex("wall-balls", "Wall Balls", "Ganzkörper", "Medizinball", ["quads", "deltsFront"], ["glutes", "triceps", "abs"],
    ["Ball vor der Brust, Ellbogen unten", "Tiefe Kniebeuge, Brust bleibt oben", "Explosiv hoch und Ball an das Ziel werfen"],
    stand({ tilt: 30, hip: 120, knee: 118, hipAbd: 16, shFlex: 34, shAbd: 14, elbow: 132 }, { tilt: 0, hip: 2, knee: 2, hipAbd: 12, heel: 20, shFlex: 158, shAbd: 18, elbow: 30 },
      { dur: 1.6, yaw: 1.2, palm: "fwd", props: { hands: "ball" } }),
    D(4, "20", 60), ["wall ball", "wallballs", "wall ball shots"]),
  ex("kettlebell-swing", "Kettlebell Swing", "Po & Hüfte", "Kettlebell", ["glutes", "hamstrings"], ["lowerBack", "abs", "deltsFront"],
    ["Hüftbeuge: Kettlebell zwischen den Beinen nach hinten", "Hüfte explosiv nach vorn strecken", "Arme bleiben locker, Kettlebell schwingt auf Brusthöhe"],
    stand({ ...hinge(58, 26), hipAbd: 14, shFlex: 46, shAbd: 4, elbow: 2 }, { tilt: 0, hip: 2, knee: 2, hipAbd: 14, shFlex: 92, shAbd: 4, elbow: 2 }, { dur: 1.3, yaw: 1.45, palm: "back", grip: 0.1, props: { hands: "kb" } }),
    D(4, "15", 60), ["kb swing", "kettlebell swings", "russian swing"]),
  ex("box-jumps", "Box Jumps", "Beine", "Box", ["quads", "glutes"], ["calves", "hamstrings"],
    ["Etwa eine Fußlänge vor der Box stehen", "Arme nach hinten, Hüfte beugen und explosiv springen", "Weich auf der Box landen, absteigen"],
    stand({ ...hinge(42, 70), hip: 92, shFlex: -36, elbow: 6 }, { tilt: 0, hip: 4, knee: 4, heel: 44, shFlex: 110, elbow: 10 }, { dur: 1.4, yaw: 1.45, props: { boxes: [[0, 0.3, 0.78, 0.6, 0.6, 0.5, "pad"]] } }),
    D(4, "6", 90), ["box jump", "boxjumps", "kastensprung"]),
  ex("thruster", "Thruster (Langhantel)", "Ganzkörper", "Langhantel", ["quads", "deltsFront"], ["glutes", "triceps", "abs"],
    ["Frontkniebeuge mit Stange auf den Schultern", "Aus der Hocke explosiv hoch und in einem Zug über Kopf drücken", "Stange zurück auf die Schultern und direkt in die Hocke"],
    stand({ tilt: 18, hip: 104, knee: 118, hipAbd: 12, ...FRONT_RACK }, { tilt: 0, hip: 2, knee: 2, hipAbd: 10, ...OHP_B }, { dur: 1.8, yaw: 0.7, palm: "up", palmL: "fwd", palmR: "fwd", grip: 0.5, props: { hands: "bar" } }),
    D(4, "10", 90), ["thrusters", "thruster"]),
  ex("mountain-climbers", "Mountain Climbers", "Bauch", "Körpergewicht", ["abs", "quads"], ["deltsFront", "chest", "obliques"],
    ["Liegestützposition, Hände unter den Schultern", "Knie abwechselnd zügig zur Brust ziehen", "Hüfte bleibt tief, Rücken gerade"],
    { anchor: "hands", anchorPos: [0.04, 0.0], both: { tilt: 64, shFlex: 64, shAbd: 12, elbow: 2 }, A: MC_A, B: MC_B, cyclic: true, dur: 0.7, flatFeet: false, yaw: 1.4, palm: "fwd", grip: 0.5 },
    D(4, "30 s", 30), ["mountain climber", "bergsteiger"]),
  ex("medball-slams", "Medizinball Slams", "Ganzkörper", "Medizinball", ["lats", "abs"], ["glutes", "triceps", "deltsFront"],
    ["Ball über Kopf, auf die Zehen strecken", "Mit dem ganzen Körper kraftvoll auf den Boden werfen", "In der Hocke fangen und wiederholen"],
    stand({ tilt: 0, hip: 2, knee: 2, heel: 24, shFlex: 168, shAbd: 16, elbow: 14 }, { ...hinge(58, 60), shFlex: 70, elbow: 8 }, { dur: 1.2, yaw: 1.3, palm: "fwd", props: { hands: "ball" } }),
    D(4, "12", 60), ["slam ball", "ball slams", "medicine ball slam"]),
];

const MOBILITAET = [
  ex("hueftbeuger-dehnung", "Hüftbeuger-Dehnung (kniend)", "Po & Hüfte", "Matte", ["quads"], ["abs"],
    ["Halbkniend, hinteres Knie auf der Matte", "Becken nach vorn schieben, Po anspannen", "30–60 Sekunden halten, Seite wechseln"],
    stand({ hip_l: 82, knee_l: 92, hip_r: -12, knee_r: 96, heel_r: 120, lean: -2 }, { hip_l: 88, knee_l: 100, hip_r: -24, knee_r: 104, heel_r: 120, lean: -6, shAbd: 160, shTwist: 90, elbow: 10 },
      { dur: 4.0, yaw: 1.45 }),
    D(2, "45 s je Seite", 15), ["hip flexor stretch", "hüftbeuger dehnen", "couch stretch"]),
  ex("katze-kuh", "Katze-Kuh", "Rücken", "Matte", ["lowerBack", "abs"], ["upperBack"],
    ["Vierfüßlerstand: Hände unter Schultern, Knie unter Hüfte", "Ausatmen: Rücken rund machen (Katze)", "Einatmen: Brust nach vorn, leichtes Hohlkreuz (Kuh)"],
    { anchor: "feet", both: { knee: 90, elbow: 2 }, A: { tilt: 81, hip: 87, lean: -12, shFlex: 69 }, B: { tilt: 60, hip: 66, lean: 22, shFlex: 82 }, cyclic: true, dur: 4.0, yaw: 1.45, flatFeet: false },
    D(2, "10", 15), ["cat cow", "katzenbuckel", "cat-cow"]),
  ex("beinbeuger-dehnung", "Beinbeuger-Dehnung (stehend)", "Beine", "Körpergewicht", ["hamstrings"], ["lowerBack", "calves"],
    ["Beine gestreckt, Knie nicht durchdrücken", "Aus der Hüfte nach vorn beugen, Rücken lang", "Hände Richtung Boden, ruhig atmen"],
    stand({ ...hinge(60, 4), shFlex: 64, elbow: 4 }, { ...hinge(80, 4), shFlex: 84, elbow: 4 }, { dur: 4.0, yaw: 1.45 }),
    D(2, "45 s", 15), ["hamstring stretch", "beinrückseite dehnen", "vorbeuge"]),
  ex("brustdehnung", "Brustdehnung (Türrahmen)", "Brust", "Körpergewicht", ["chest"], ["deltsFront"],
    ["Unterarm am Türrahmen, Ellbogen auf Schulterhöhe", "Oberkörper langsam nach vorn drehen/schieben", "30–45 Sekunden halten, Seite wechseln"],
    stand({ shAbd_l: 88, shFlex_l: -6, shTwist_l: 90, elbow_l: 90, lean: 0 }, { shAbd_l: 88, shFlex_l: -22, shTwist_l: 90, elbow_l: 90, lean: 6 }, { dur: 4.0, yaw: 0.9, oneArm: true, props: { boxes: [[0.54, 1.05, -0.04, 0.08, 2.1, 0.14, "pad"]] } }),
    D(2, "40 s je Seite", 15), ["chest stretch", "brust dehnen"]),
  ex("schulter-dislocates", "Schulter-Dislocates (Stab/Band)", "Schultern", "Stab / Band", ["deltsFront", "deltsRear"], ["chest", "upperBack"],
    ["Breiter Griff, Arme gestreckt", "In einem Bogen über den Kopf nach hinten führen", "Nur so weit, wie es ohne Ellbogenbeugen geht"],
    stand({ shFlex: 8, elbow: 2 }, { shFlex: 176, elbow: 2 }, { dur: 3.0, yaw: 1.2, palm: "down", grip: 1.1, props: { hands: "cablebar" } }),
    D(2, "10", 15), ["shoulder dislocates", "pass throughs", "schulterkreisen stab"]),
  ex("wadendehnung", "Wadendehnung (Wand)", "Waden", "Körpergewicht", ["calves"], ["hamstrings"],
    ["Hände an der Wand, ein Bein weit nach hinten", "Hintere Ferse am Boden, Knie gestreckt", "Hüfte Richtung Wand schieben"],
    stand({ tilt: 12, hip_l: 34, knee_l: 30, hip_r: -6, knee_r: 0, shFlex: 92, elbow: 30 }, { tilt: 18, hip_l: 42, knee_l: 40, hip_r: -10, knee_r: 0, shFlex: 92, elbow: 50 }, { dur: 4.0, yaw: 1.45, props: { boxes: [[0, 1.0, 0.98, 1.4, 2.0, 0.08, "pad"]] } }),
    D(2, "40 s je Seite", 15), ["calf stretch", "waden dehnen"]),
  ex("tiefe-hocke", "Tiefe Hocke halten", "Beine", "Körpergewicht", ["adductors", "glutes"], ["calves", "lowerBack"],
    ["Füße schulterbreit, Fußspitzen leicht nach außen", "Ganz tief in die Hocke, Fersen bleiben unten", "Ellbogen schieben die Knie sanft nach außen"],
    stand({ tilt: 20, hip: 128, knee: 138, hipAbd: 24, shFlex: 70, elbow: 90 }, { tilt: 24, hip: 134, knee: 142, hipAbd: 26, shFlex: 72, elbow: 92 }, { dur: 4.0, yaw: 0.8 }),
    D(2, "60 s", 15), ["deep squat hold", "asian squat", "hocke"]),
];

const EXTRA_LIBRARY = [
  ...withType("Kraft", KRAFT_EXTRA),
  ...withType("Ausdauer", AUSDAUER),
  ...withType("Hyrox / Functional", FUNCTIONAL),
  ...withType("Mobilität", MOBILITAET),
];

const CORE_TYPES = { plank: "Kraft" };
export const EXERCISE_LIBRARY = [...CORE_LIBRARY.map((e) => ({ ...e, type: CORE_TYPES[e.id] || "Kraft" })), ...EXTRA_LIBRARY];

// Griffbreite (Abstand der Handmitten in m) für Stangenübungen – die Hände bleiben
// während der ganzen Bewegung an dieser Stelle der Stange.
const GRIP = {
  // (Drückübungen bekommen ihre Griffbreite aus anim.ik – senkrechter Unterarm am Aufsetzpunkt)
  "latzug": 0.86, "klimmzuege": 0.72, "lh-rudern": 0.56, "lh-rudern-untergriff": 0.5,
  "kreuzheben": 0.52, "rdl": 0.52, "aufrechtes-rudern": 0.42,
  "bizepscurls-sz": 0.44, "bizepscurls-lh": 0.48, "kabelcurls": 0.46, "trizeps-stange": 0.32,
  "trizeps-ueberkopf-sz": 0.26, "french-press": 0.28, "kniebeuge": 0.7, "squats-multipresse": 0.7,
  "hip-thrust": 0.7, "beinheben-haengend": 0.56,
  // Hände auf Boden bzw. Barren dürfen nicht rutschen
  "liegestuetze": 0.5, "dips": 0.5,
  // eine Kurzhantel, mit beiden Händen gehalten
  "ueberzuege": 0.09, "trizeps-ueberkopf-kh": 0.09, "goblet-squat": 0.11,
};
for (const e of EXERCISE_LIBRARY) if (GRIP[e.id]) e.anim = { ...e.anim, grip: GRIP[e.id] };

// ---------------------------------------------------------------------------
// Zuordnung freier Übungsnamen → Bibliothekseintrag
// ---------------------------------------------------------------------------
export function normalizeName(s) {
  return String(s || "")
    .toLowerCase()
    .replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss")
    .replace(/\bkh\b/g, "kurzhantel")
    .replace(/\blh\b/g, "langhantel")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const STOP = new Set(["im", "am", "an", "der", "die", "das", "mit", "von", "auf", "und", "zum", "zur", "in"]);
const tokens = (s) => normalizeName(s).split(" ").filter((t) => t && !STOP.has(t));

const byId = new Map(EXERCISE_LIBRARY.map((e) => [e.id, e]));
const exactIndex = new Map();
for (const e of EXERCISE_LIBRARY) {
  for (const n of [e.name, ...e.aliases]) {
    const k = normalizeName(n);
    if (!exactIndex.has(k)) exactIndex.set(k, e);
  }
}

export function getLibraryExercise(id) {
  return byId.get(id) || null;
}

// Manuelle Zuordnungen (pro Gerät) – falls die automatische Erkennung danebenliegt
const LINK_KEY = "tt_exercise_links_v1";
function readLinks() {
  try {
    return JSON.parse(localStorage.getItem(LINK_KEY) || "{}");
  } catch {
    return {};
  }
}
export function setManualLink(exerciseName, libraryId) {
  try {
    const links = readLinks();
    if (libraryId) links[normalizeName(exerciseName)] = libraryId;
    else delete links[normalizeName(exerciseName)];
    localStorage.setItem(LINK_KEY, JSON.stringify(links));
  } catch {
    /* Speicher nicht verfügbar – ignorieren */
  }
}

export function findLibraryExercise(name) {
  const key = normalizeName(name);
  if (!key) return null;
  const manual = readLinks()[key];
  if (manual && byId.has(manual)) return byId.get(manual);
  if (exactIndex.has(key)) return exactIndex.get(key);

  // Unscharfe Suche: Wortüberschneidung mit Name/Aliasen
  const q = new Set(tokens(name));
  if (!q.size) return null;
  let best = null;
  let bestScore = 0;
  for (const e of EXERCISE_LIBRARY) {
    for (const n of [e.name, ...e.aliases]) {
      const t = new Set(tokens(n));
      let inter = 0;
      for (const w of q) {
        if (t.has(w) || [...t].some((x) => x.length > 4 && (x.startsWith(w) || w.startsWith(x)))) inter++;
      }
      const score = inter / Math.max(q.size, t.size);
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
  }
  return bestScore >= 0.6 ? best : null;
}

export function searchLibrary(query, group, type) {
  const q = tokens(query);
  return EXERCISE_LIBRARY.filter((e) => {
    if (group && e.group !== group) return false;
    if (type && e.type !== type) return false;
    if (!q.length) return true;
    const hay = normalizeName([e.name, e.equipment, e.group, e.type, ...e.aliases].join(" "));
    return q.every((w) => hay.includes(w));
  });
}
