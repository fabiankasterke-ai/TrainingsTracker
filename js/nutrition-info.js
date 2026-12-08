// ============================================================================
// Lebensmittel-Infos für das ⓘ: Warum ist es gut? Worauf achten?
// Ballaststoffe (g je 100 g, Richtwerte) und nennenswerte Mikronährstoffe.
// Für Lebensmittel ohne eigenen Text wird eine Info aus den Nährwerten erzeugt.
// ============================================================================
import { getFood } from "./food-library.js";

// id: [Vorteile, Worauf achten, Ballaststoffe g/100 g, Mikronährstoffe]
const INFO = {
  // Kohlenhydrate
  "reis-roh": ["Leicht verdaulich, fettarm, gut verträglich – ideale Energie rund ums Training.", "Wenig Ballaststoffe und Mikronährstoffe; mit Gemüse kombinieren. Gewicht roh abwiegen.", 1.4, "Mangan"],
  "basmati-roh": ["Locker, aromatisch, etwas niedrigerer glykämischer Index als Milchreis.", "Wie Reis: Gemüse dazu für Ballaststoffe.", 1.3, "Mangan"],
  "vollkornreis-roh": ["Mehr Ballaststoffe und Mineralstoffe als weißer Reis, sättigt länger.", "Längere Kochzeit; direkt vor dem Training eher schwer.", 3.5, "Magnesium, B-Vitamine, Mangan"],
  "jasminreis-roh": ["Schnell verfügbare Energie, gut nach dem Training.", "Wenig Ballaststoffe.", 1.0, ""],
  "nudeln-roh": ["Günstige, vielseitige Kohlenhydratquelle mit etwas Eiweiß.", "Portion roh abwiegen – gekocht verdreifacht sich das Gewicht.", 3.0, "Eisen (angereichert), B-Vitamine"],
  "vollkornnudeln-roh": ["Mehr Ballaststoffe und Eiweiß als normale Nudeln, sättigen besser.", "Kurz vor dem Training evtl. schwerer verdaulich.", 7.0, "Magnesium, Zink, B-Vitamine"],
  "eiernudeln-roh": ["Etwas mehr Eiweiß, gute Sauce-Begleiter.", "Etwas mehr Fett als Hartweizennudeln.", 3.0, ""],
  "haferflocken": ["Komplexe Kohlenhydrate mit Beta-Glucan (Ballaststoff) – sättigt lange, gut fürs Frühstück.", "Fettanteil ~7 % – bei Kalorienzählen einrechnen.", 10.0, "Magnesium, Eisen, Zink, B1"],
  "kartoffeln": ["Sehr sättigend pro Kalorie, liefern Kalium und Vitamin C.", "Mit Schale garen – Pommes/Bratkartoffeln bringen viel Fett.", 2.0, "Kalium, Vitamin C, B6"],
  "suesskartoffel": ["Ballaststoffreich, viel Beta-Carotin (Vitamin A) – tolle Alternative zu Reis.", "Etwas süßer, mehr Zucker als Kartoffeln.", 3.0, "Vitamin A, Kalium, Mangan"],
  "vollkornbrot": ["Ballaststoffe und B-Vitamine, praktisch für Frühstück und Snacks.", "Belag treibt Kalorien schnell hoch (Butter, Käse).", 7.0, "Magnesium, Eisen, B-Vitamine"],
  "reiswaffeln": ["Leicht, fettarm, schnell verfügbare Kohlenhydrate – guter Snack vor dem Training.", "Kaum Ballaststoffe, sättigen wenig.", 3.0, ""],
  "milchreis-fertig": ["Leicht verdaulich, schnelle KH + etwas Eiweiß – klassisch nach dem Training (z. B. mit Whey).", "Fertigprodukte enthalten oft viel Zucker.", 0.3, "Calcium"],
  cornflakes: ["Sehr schnell verfügbare Kohlenhydrate – praktisch direkt nach dem Training.", "Kaum Ballaststoffe, sättigen schlecht; nicht als Hauptmahlzeit.", 3.0, "oft mit Eisen/Vitaminen angereichert"],
  muesli: ["Kombination aus Getreide, Nüssen und Trockenobst – Ballaststoffe und Mineralien.", "Auf zugesetzten Zucker achten (Knuspermüsli!).", 8.0, "Magnesium, Eisen"],
  "couscous-roh": ["Sehr schnell zubereitet, mild.", "Weniger Ballaststoffe als Bulgur/Vollkorn.", 3.5, ""],
  "bulgur-roh": ["Vollkorn-Weizen mit vielen Ballaststoffen, schnell gar.", "", 8.0, "Magnesium, Eisen"],
  "quinoa-roh": ["Glutenfrei, enthält alle essenziellen Aminosäuren, mineralstoffreich.", "Vorher gut waschen (Bitterstoffe).", 7.0, "Magnesium, Eisen, Folsäure"],
  wraps: ["Praktisch für Mahlzeiten unterwegs.", "Oft mit Fett/Zusätzen – Vollkorn-Wraps sind besser.", 3.0, ""],
  banane: ["Schnelle Energie, Kalium – ideal vor/nach dem Training oder im Shake.", "Reife Bananen enthalten mehr Zucker.", 2.0, "Kalium, Vitamin B6, Magnesium"],
  apfel: ["Ballaststoffe (Pektin), wenig Kalorien, sättigend.", "", 2.0, "Vitamin C"],
  // Protein
  haehnchenbrust: ["Sehr mageres, hochwertiges Eiweiß – Basis vieler Bodybuilding-Pläne.", "Gut durchgaren; Gewicht roh abwiegen (gegart ~25 % leichter).", 0, "Niacin (B3), B6, Selen"],
  putenbrust: ["Mager wie Hähnchen, viel Eiweiß, wenig Fett.", "Roh abwiegen.", 0, "Niacin, B6, Zink"],
  putenhack: ["Günstige Eiweißquelle, vielseitig (Pfanne, Sauce, Bowls).", "Fettgehalt je nach Produkt 2–10 % – Packung prüfen.", 0, "Zink, B12, Eisen"],
  "rinderhack-5": ["Mageres Rinderhack: viel Eiweiß plus Eisen und B12.", "Höherer Fettgehalt bei anderen Sorten.", 0, "Eisen, Zink, Vitamin B12"],
  rindersteak: ["Hochwertiges Eiweiß, sehr gute Eisen- und Zinkquelle.", "Rotes Fleisch in Maßen (ca. 1–2× pro Woche).", 0, "Eisen, Zink, B12, Kreatin"],
  lachs: ["Eiweiß plus Omega-3-Fettsäuren (EPA/DHA) – gut für Herz und Entzündungsregulation.", "Fettreich (~13 %) – Kalorien einplanen.", 0, "Omega-3, Vitamin D, B12, Selen"],
  "thunfisch-dose": ["Extrem eiweißreich, fettarm, günstig und lange haltbar.", "Wegen Quecksilber nicht täglich in großen Mengen.", 0, "B12, Selen, Niacin"],
  kabeljau: ["Sehr mager, leichtes Eiweiß.", "", 0, "Jod, Selen, B12"],
  garnelen: ["Viel Eiweiß, kaum Fett, schnell gegart.", "Enthalten Cholesterin – bei normaler Ernährung meist unproblematisch.", 0, "Jod, Selen, Zink"],
  ei: ["Sehr hochwertiges Eiweiß, Cholin und viele Vitamine – günstig und vielseitig.", "Eigelb enthält das Fett (~5 g pro Ei).", 0, "Vitamin D, B12, Cholin, Selen"],
  eiklar: ["Reines Eiweiß fast ohne Fett – ideal zum Aufstocken von Protein.", "Roh schlecht verwertbar – immer erhitzen.", 0, ""],
  magerquark: ["Viel Eiweiß (überwiegend Casein = langsam verdaulich), kaum Fett – top am Abend.", "Laktose enthalten.", 0, "Calcium, B12, Phosphor"],
  skyr: ["Sehr eiweißreich und fettfrei, cremig – super mit Beeren oder Haferflocken.", "Fruchtvarianten enthalten Zucker.", 0, "Calcium, B12"],
  huettenkaese: ["Viel Eiweiß bei wenig Kalorien, sättigend.", "Relativ salzig.", 0, "Calcium, B12, Phosphor"],
  "huettenkaese-honig": ["Eiweißreicher Snack mit etwas Süße.", "Honig = Zucker, Menge im Blick behalten.", 0, "Calcium"],
  "joghurt-15": ["Probiotische Kulturen, Eiweiß und Calcium.", "Weniger Eiweiß als Skyr/Quark.", 0, "Calcium, B2"],
  tofu: ["Günstige pflanzliche Eiweißquelle mit allen essenziellen Aminosäuren.", "Würzen/marinieren – schmeckt pur neutral.", 2.0, "Calcium (wenn mit Calciumsulfat), Eisen, Magnesium"],
  raeuchertofu: ["Würzig, direkt essbar, viel Eiweiß.", "Salzhaltiger als Natur-Tofu.", 2.0, "Eisen, Calcium"],
  seitan: ["Sehr eiweißreich (Weizeneiweiß), fleischähnliche Konsistenz.", "Nicht geeignet bei Glutenunverträglichkeit.", 0.6, "Eisen, Selen"],
  feta: ["Würzig, etwas Eiweiß – macht Salate und Bowls interessant.", "Fett- und salzreich – sparsam dosieren.", 0, "Calcium, Natrium"],
  mozzarella: ["Mild, gutes Eiweiß, Calcium.", "Normale Variante ~19 % Fett – light spart Kalorien.", 0, "Calcium, B12"],
  "mozzarella-light": ["Halb so viel Fett wie normaler Mozzarella, gleich viel Eiweiß.", "", 0, "Calcium"],
  whey: ["Schnell verdauliches Eiweiß mit viel Leucin – praktisch nach dem Training.", "Nahrungsergänzung, kein Ersatz für Mahlzeiten; Laktose bei Konzentrat.", 0, "Calcium"],
  casein: ["Langsam verdauliches Eiweiß – gut vor dem Schlafen.", "", 0, "Calcium"],
  "milch-15": ["Eiweiß und Calcium, gut für Shakes.", "Laktose enthalten.", 0, "Calcium, B2, B12, Jod"],
  // Fette
  olivenoel: ["Einfach ungesättigte Fettsäuren und Polyphenole – herzfreundlich.", "Sehr kalorienreich (88 kcal pro EL) – abmessen statt schütten.", 0, "Vitamin E"],
  rapsoel: ["Gutes Verhältnis von Omega-3 zu Omega-6, ideal zum Kochen.", "Kalorienreich – abmessen.", 0, "Vitamin E, Omega-3 (ALA)"],
  leinoel: ["Reich an pflanzlichem Omega-3 (ALA).", "Nicht erhitzen, kühl lagern.", 0, "Omega-3 (ALA)"],
  butter: ["Geschmack; enthält fettlösliche Vitamine.", "Viele gesättigte Fettsäuren – sparsam.", 0, "Vitamin A"],
  erdnussmus: ["Gesunde Fette und etwas Eiweiß – macht Porridge/Shakes kalorienreicher.", "Sehr energiedicht – mit dem Löffel, nicht aus dem Glas.", 6.0, "Magnesium, Vitamin E, Niacin"],
  mandeln: ["Ungesättigte Fette, Vitamin E und Magnesium; sättigend.", "Eine Handvoll (25 g) hat ~150 kcal.", 12.5, "Vitamin E, Magnesium, Calcium"],
  walnuesse: ["Beste Nuss-Quelle für pflanzliches Omega-3.", "Sehr energiedicht.", 6.0, "Omega-3 (ALA), Mangan"],
  cashews: ["Mild, Magnesium und Zink.", "Mehr Kohlenhydrate als andere Nüsse.", 3.0, "Magnesium, Zink, Eisen"],
  chiasamen: ["Sehr ballaststoffreich, quellen auf – gut für Sättigung und Verdauung.", "Viel trinken.", 34.0, "Omega-3 (ALA), Calcium, Magnesium"],
  leinsamen: ["Ballaststoffe und Omega-3; geschrotet besser verwertbar.", "", 23.0, "Omega-3 (ALA), Magnesium"],
  avocado: ["Einfach ungesättigte Fette, Ballaststoffe und Kalium.", "Kalorienreich (½ Avocado ≈ 110 kcal).", 6.5, "Kalium, Vitamin E, Folsäure"],
  // Gemüse & Obst
  brokkoli: ["Sehr nährstoffreich: Vitamin C, K, Folsäure, Ballaststoffe – kaum Kalorien.", "Nicht zerkochen (Vitamine).", 3.0, "Vitamin C, Vitamin K, Folsäure, Kalium"],
  spinat: ["Viel Vitamin K, Folsäure und Magnesium.", "Eisen pflanzlich – mit Vitamin C besser aufgenommen.", 2.5, "Vitamin K, Folsäure, Magnesium, Eisen"],
  paprika: ["Eine der besten Vitamin-C-Quellen.", "", 2.0, "Vitamin C, Vitamin A"],
  tomate: ["Lycopin (Antioxidans), Vitamin C, kaum Kalorien.", "", 1.2, "Vitamin C, Kalium"],
  "tomaten-passiert": ["Basis für Saucen, Lycopin besonders gut verfügbar (erhitzt).", "Fertigsaucen oft mit Zucker/Öl.", 1.0, "Kalium, Vitamin C"],
  zucchini: ["Sehr kalorienarm, gibt Volumen.", "", 1.0, "Vitamin C, Kalium"],
  karotte: ["Beta-Carotin (Vitamin A) für Augen und Haut.", "", 3.0, "Vitamin A"],
  gurke: ["Fast nur Wasser – Volumen für praktisch null Kalorien.", "", 0.5, ""],
  salat: ["Volumen, Folsäure, kaum Kalorien.", "Dressing macht die Kalorien.", 1.5, "Folsäure, Vitamin K"],
  "gemuesemix-tk": ["Praktisch, nährstoffreich (TK hält Vitamine gut).", "Fertigmischungen mit Sauce meiden.", 3.0, "Vitamin C, Folsäure"],
  champignons: ["Kaum Kalorien, etwas Eiweiß, B-Vitamine.", "", 2.0, "B2, Niacin, Selen"],
  "beeren-tk": ["Antioxidantien, Ballaststoffe, wenig Zucker – ideal zu Skyr/Quark/Porridge.", "", 4.0, "Vitamin C, Mangan"],
  heidelbeeren: ["Reich an Anthocyanen (Antioxidantien).", "", 2.5, "Vitamin C, Vitamin K"],
  // Gerichte
  "suesskartoffel-hack-pfanne": ["Ausgewogenes Gericht: Eiweiß, ballaststoffreiche KH und Gemüse.", "Öl beim Braten abmessen.", 2.0, "Vitamin A, Zink, B12"],
  haehnchenbrot: ["Einfache Eiweiß-/KH-Mahlzeit für unterwegs.", "Aufschnitt kann salzig sein.", 4.5, "B-Vitamine"],
};

const CAT_HINT = {
  "Fertiggerichte & Fast Food": "Verarbeitetes Gericht – oft viel Salz und Fett. Eher gelegentlich.",
  "Snacks & Süßes": "Genuss in Maßen – meist viel Zucker oder Fett, wenig Mikronährstoffe.",
  "Backwaren & Kuchen": "Viel Zucker/Fett, wenig Eiweiß – eher als Ausnahme einplanen.",
  Getränke: "Flüssige Kalorien sättigen kaum – bei Säften und Softdrinks aufpassen.",
  Supplements: "Nahrungsergänzung – sinnvoll zur Ergänzung, ersetzt keine Mahlzeiten.",
  Sportnahrung: "Für Training und Wettkampf (z. B. Gels, Iso-Getränke): schnelle Kohlenhydrate rund ums Training, im Alltag eher sparsam.",
  "Saucen & Gewürze": "Kleine Mengen – auf versteckten Zucker und Fett achten.",
};

export function getFoodInfo(foodOrId) {
  const f = typeof foodOrId === "string" ? getFood(foodOrId) : foodOrId;
  if (!f) return null;
  const p = f.per100;
  const cur = INFO[f.id];
  const good = [];
  const watch = [];
  let fiber = null;
  let micros = "";
  if (cur) {
    if (cur[0]) good.push(cur[0]);
    if (cur[1]) watch.push(cur[1]);
    fiber = cur[2];
    micros = cur[3] || "";
  } else {
    // automatisch aus den Nährwerten
    const pShare = p.kcal ? (p.protein * 4) / p.kcal : 0;
    const fShare = p.kcal ? (p.fat * 9) / p.kcal : 0;
    if (p.protein >= 15 || pShare >= 0.4) good.push(`Gute Eiweißquelle (${p.protein.toLocaleString("de-DE")} g pro 100 g) – unterstützt Muskelaufbau und Sättigung.`);
    if (f.category === "Gemüse") good.push("Wenig Kalorien, viel Volumen – liefert Ballaststoffe, Vitamine und Mineralstoffe.");
    if (f.category === "Obst") good.push("Vitamine, sekundäre Pflanzenstoffe und Ballaststoffe – natürliche Süße.");
    if (f.category === "Getreide & Brot" && p.carbs >= 40) good.push("Kohlenhydratquelle – Energie für Training und Regeneration.");
    if (f.category === "Nüsse & Samen") good.push("Ungesättigte Fette, Vitamin E und Mineralstoffe.");
    if (fShare >= 0.6 && f.category !== "Nüsse & Samen") watch.push(`Sehr energiedicht (${p.kcal} kcal pro 100 g) – Menge abmessen.`);
    else if (p.fat >= 20) watch.push(`Recht fettreich (${p.fat.toLocaleString("de-DE")} g pro 100 g).`);
    if (CAT_HINT[f.category]) watch.push(CAT_HINT[f.category]);
    if (!good.length && !watch.length) good.push(`${p.kcal} kcal pro 100 g.`);
  }
  return { food: f, good, watch, fiber, micros, curated: !!cur };
}
