// ============================================================================
// Lebensmittel-Datenbank (für alle Nutzer:innen gleich, liegt in der App).
// Nährwerte je 100 g (bzw. 100 ml) – Durchschnitts-/Richtwerte nach gängigen
// Nährwerttabellen; einzelne Produkte können abweichen (Verpackung prüfen).
//
// Eintrag: [id, Name, Kategorie, kcal, Eiweiß, Kohlenhydrate, Fett, Portion?]
//   Portion = [Bezeichnung, Gramm] – z. B. ["1 Ei (M)", 60]
// Grundlage für: automatische Nährwert-Berechnung im Ernährungsplan und
// (später) das Zusammenstellen eigener Mahlzeiten/Pläne.
// ============================================================================

export const FOOD_CATEGORIES = [
  "Getreide & Brot",
  "Milchprodukte & Eier",
  "Fleisch & Fisch",
  "Hülsenfrüchte & Tofu",
  "Gemüse",
  "Obst",
  "Nüsse & Samen",
  "Fette & Öle",
  "Snacks & Süßes",
  "Saucen & Gewürze",
  "Gerichte (selbst gekocht)",
  "Fertiggerichte & Fast Food",
  "Backwaren & Kuchen",
  "Supplements",
  "Getränke",
];

const RAW = [
  // ---------------- Getreide & Brot ----------------
  ["haferflocken", "Haferflocken", "Getreide & Brot", 372, 13.5, 58.7, 7.0, ["1 Portion", 60]],
  ["reis-roh", "Reis (roh)", "Getreide & Brot", 350, 7.0, 77.0, 0.6, ["1 Portion", 75]],
  ["reis-gekocht", "Reis (gekocht)", "Getreide & Brot", 130, 2.7, 28.0, 0.3, ["1 Portion", 200]],
  ["basmati-roh", "Basmatireis (roh)", "Getreide & Brot", 351, 8.0, 77.0, 0.8, ["1 Portion", 75]],
  ["vollkornreis-roh", "Vollkornreis (roh)", "Getreide & Brot", 350, 7.5, 73.0, 2.7, ["1 Portion", 75]],
  ["nudeln-roh", "Nudeln (roh)", "Getreide & Brot", 355, 12.5, 71.0, 1.5, ["1 Portion", 100]],
  ["vollkornnudeln-roh", "Vollkornnudeln (roh)", "Getreide & Brot", 340, 14.0, 63.0, 2.5, ["1 Portion", 100]],
  ["nudeln-gekocht", "Nudeln (gekocht)", "Getreide & Brot", 150, 5.5, 30.0, 0.9, ["1 Portion", 250]],
  ["kartoffeln", "Kartoffeln", "Getreide & Brot", 75, 2.0, 15.5, 0.1, ["1 mittelgroße", 100]],
  ["suesskartoffel", "Süßkartoffel", "Getreide & Brot", 86, 1.6, 20.0, 0.1, ["1 Stück", 200]],
  ["vollkornbrot", "Vollkornbrot", "Getreide & Brot", 220, 7.5, 40.0, 1.5, ["1 Scheibe", 50]],
  ["mischbrot", "Mischbrot", "Getreide & Brot", 230, 6.5, 46.0, 1.2, ["1 Scheibe", 50]],
  ["toast", "Toastbrot (weiß)", "Getreide & Brot", 265, 8.0, 48.0, 3.5, ["1 Scheibe", 25]],
  ["vollkorntoast", "Vollkorntoast", "Getreide & Brot", 250, 9.0, 42.0, 4.0, ["1 Scheibe", 28]],
  ["broetchen", "Brötchen (Weizen)", "Getreide & Brot", 270, 9.0, 53.0, 1.5, ["1 Stück", 55]],
  ["vollkornbroetchen", "Vollkornbrötchen", "Getreide & Brot", 240, 9.5, 42.0, 3.0, ["1 Stück", 60]],
  ["reiswaffeln", "Reiswaffeln", "Getreide & Brot", 385, 8.0, 81.0, 3.0, ["1 Waffel", 8]],
  ["knaeckebrot", "Knäckebrot (Roggen)", "Getreide & Brot", 335, 9.0, 66.0, 1.5, ["1 Scheibe", 10]],
  ["wraps", "Weizen-Wrap", "Getreide & Brot", 300, 8.5, 50.0, 7.0, ["1 Wrap", 60]],
  ["couscous-roh", "Couscous (roh)", "Getreide & Brot", 360, 12.5, 72.0, 1.5, ["1 Portion", 70]],
  ["bulgur-roh", "Bulgur (roh)", "Getreide & Brot", 345, 12.0, 69.0, 1.5, ["1 Portion", 70]],
  ["quinoa-roh", "Quinoa (roh)", "Getreide & Brot", 365, 14.0, 62.0, 6.0, ["1 Portion", 70]],
  ["cornflakes", "Cornflakes", "Getreide & Brot", 375, 7.5, 83.0, 1.0, ["1 Portion", 30]],
  ["muesli", "Müsli (ungezuckert)", "Getreide & Brot", 365, 10.0, 60.0, 7.5, ["1 Portion", 50]],
  ["granola", "Granola/Knuspermüsli", "Getreide & Brot", 450, 9.0, 62.0, 17.0, ["1 Portion", 50]],
  ["mehl", "Weizenmehl (Type 405)", "Getreide & Brot", 345, 10.0, 72.0, 1.0],
  ["dinkelmehl", "Dinkelmehl (Type 630)", "Getreide & Brot", 340, 12.0, 69.0, 1.5],
  ["gnocchi", "Gnocchi", "Getreide & Brot", 150, 3.5, 32.0, 0.5, ["1 Portion", 200]],

  // ---------------- Milchprodukte & Eier ----------------
  ["ei", "Ei (Hühnerei)", "Milchprodukte & Eier", 155, 13.0, 1.1, 11.0, ["1 Ei (M)", 60]],
  ["eiklar", "Eiklar", "Milchprodukte & Eier", 50, 11.0, 0.7, 0.2, ["1 Eiklar", 33]],
  ["magerquark", "Magerquark", "Milchprodukte & Eier", 68, 12.0, 4.0, 0.3, ["1 Becher", 250]],
  ["quark-20", "Speisequark 20 %", "Milchprodukte & Eier", 110, 12.5, 3.3, 5.0, ["1 Becher", 250]],
  ["skyr", "Skyr natur", "Milchprodukte & Eier", 63, 11.0, 4.0, 0.2, ["1 Becher", 150]],
  ["griechischer-joghurt", "Griechischer Joghurt 10 %", "Milchprodukte & Eier", 120, 4.5, 4.0, 10.0, ["1 Portion", 150]],
  ["joghurt-15", "Naturjoghurt 1,5 %", "Milchprodukte & Eier", 47, 4.0, 4.5, 1.5, ["1 Becher", 150]],
  ["joghurt-35", "Naturjoghurt 3,5 %", "Milchprodukte & Eier", 62, 3.5, 4.5, 3.5, ["1 Becher", 150]],
  ["huettenkaese", "Hüttenkäse", "Milchprodukte & Eier", 98, 12.5, 2.6, 4.3, ["1 Becher", 200]],
  ["milch-15", "Milch 1,5 %", "Milchprodukte & Eier", 46, 3.4, 4.8, 1.5, ["1 Glas", 250]],
  ["milch-35", "Milch 3,5 %", "Milchprodukte & Eier", 64, 3.3, 4.8, 3.5, ["1 Glas", 250]],
  ["proteinpudding", "Proteinpudding", "Milchprodukte & Eier", 75, 10.0, 6.0, 1.5, ["1 Becher", 200]],
  ["gouda", "Gouda (45 % F. i. Tr.)", "Milchprodukte & Eier", 360, 25.0, 0.0, 29.0, ["1 Scheibe", 25]],
  ["gouda-light", "Käse light (30 % F. i. Tr.)", "Milchprodukte & Eier", 270, 30.0, 0.0, 16.0, ["1 Scheibe", 25]],
  ["mozzarella", "Mozzarella", "Milchprodukte & Eier", 250, 18.5, 1.0, 19.0, ["1 Kugel", 125]],
  ["mozzarella-light", "Mozzarella light", "Milchprodukte & Eier", 165, 19.0, 1.0, 9.5, ["1 Kugel", 125]],
  ["feta", "Feta", "Milchprodukte & Eier", 265, 16.5, 0.5, 21.5, ["1 Portion", 50]],
  ["parmesan", "Parmesan", "Milchprodukte & Eier", 400, 33.0, 0.0, 29.0, ["1 EL gerieben", 6]],
  ["frischkaese", "Frischkäse (Doppelrahm)", "Milchprodukte & Eier", 290, 5.5, 3.0, 28.0, ["1 EL", 20]],
  ["frischkaese-light", "Frischkäse light", "Milchprodukte & Eier", 150, 10.0, 4.0, 10.0, ["1 EL", 20]],
  ["butter", "Butter", "Fette & Öle", 741, 0.7, 0.6, 83.0, ["1 TL", 5]],

  // ---------------- Fleisch & Fisch ----------------
  ["haehnchenbrust", "Hähnchenbrust (roh)", "Fleisch & Fisch", 105, 23.5, 0.0, 1.2, ["1 Filet", 150]],
  ["putenbrust", "Putenbrust (roh)", "Fleisch & Fisch", 105, 24.0, 0.0, 1.0, ["1 Filet", 150]],
  ["haehnchenschenkel", "Hähnchenschenkel ohne Haut (roh)", "Fleisch & Fisch", 120, 19.5, 0.0, 4.5],
  ["rinderhack-5", "Rinderhack 5 % Fett", "Fleisch & Fisch", 125, 21.0, 0.0, 5.0],
  ["rinderhack-15", "Rinderhack 15 % Fett", "Fleisch & Fisch", 215, 18.5, 0.0, 15.0],
  ["gemischtes-hack", "Gemischtes Hack", "Fleisch & Fisch", 260, 17.5, 0.0, 21.0],
  ["rindersteak", "Rindersteak (Hüfte, roh)", "Fleisch & Fisch", 115, 22.0, 0.0, 3.0, ["1 Steak", 200]],
  ["schweinefilet", "Schweinefilet (roh)", "Fleisch & Fisch", 105, 21.5, 0.0, 2.0],
  ["schweineschnitzel", "Schweineschnitzel (roh)", "Fleisch & Fisch", 110, 22.5, 0.0, 2.0, ["1 Schnitzel", 150]],
  ["putenaufschnitt", "Putenbrust-Aufschnitt", "Fleisch & Fisch", 100, 20.0, 1.0, 1.5, ["1 Scheibe", 15]],
  ["kochschinken", "Kochschinken", "Fleisch & Fisch", 120, 20.0, 1.0, 4.0, ["1 Scheibe", 20]],
  ["salami", "Salami", "Fleisch & Fisch", 380, 22.0, 1.0, 32.0, ["1 Scheibe", 8]],
  ["lachs", "Lachs (roh)", "Fleisch & Fisch", 200, 20.0, 0.0, 13.5, ["1 Filet", 125]],
  ["thunfisch-dose", "Thunfisch im eigenen Saft (abgetropft)", "Fleisch & Fisch", 110, 25.5, 0.0, 1.0, ["1 Dose", 130]],
  ["kabeljau", "Kabeljau (roh)", "Fleisch & Fisch", 80, 18.0, 0.0, 0.7, ["1 Filet", 150]],
  ["seelachs", "Seelachs (roh)", "Fleisch & Fisch", 82, 18.5, 0.0, 0.8, ["1 Filet", 150]],
  ["garnelen", "Garnelen (roh)", "Fleisch & Fisch", 80, 18.0, 0.5, 0.9],
  ["forelle", "Forelle (roh)", "Fleisch & Fisch", 110, 19.5, 0.0, 3.5],
  ["makrele", "Makrele (roh)", "Fleisch & Fisch", 200, 18.5, 0.0, 14.0],
  ["hering", "Hering (roh)", "Fleisch & Fisch", 210, 18.0, 0.0, 15.0],

  // ---------------- Hülsenfrüchte & Tofu ----------------
  ["linsen-roh", "Linsen (roh)", "Hülsenfrüchte & Tofu", 315, 24.0, 49.0, 1.5, ["1 Portion", 60]],
  ["rote-linsen-roh", "Rote Linsen (roh)", "Hülsenfrüchte & Tofu", 330, 25.0, 50.0, 1.5, ["1 Portion", 60]],
  ["kichererbsen-dose", "Kichererbsen (Dose, abgetropft)", "Hülsenfrüchte & Tofu", 120, 7.0, 16.0, 2.5, ["1 Dose", 265]],
  ["kidneybohnen-dose", "Kidneybohnen (Dose, abgetropft)", "Hülsenfrüchte & Tofu", 100, 7.0, 14.0, 0.5, ["1 Dose", 250]],
  ["weisse-bohnen-dose", "Weiße Bohnen (Dose, abgetropft)", "Hülsenfrüchte & Tofu", 95, 7.0, 13.0, 0.5, ["1 Dose", 250]],
  ["tofu", "Tofu natur", "Hülsenfrüchte & Tofu", 125, 13.0, 1.5, 7.5, ["1 Packung", 200]],
  ["raeuchertofu", "Räuchertofu", "Hülsenfrüchte & Tofu", 160, 16.5, 2.0, 9.5, ["1 Packung", 175]],
  ["tempeh", "Tempeh", "Hülsenfrüchte & Tofu", 195, 19.0, 9.0, 11.0],
  ["edamame", "Edamame", "Hülsenfrüchte & Tofu", 120, 11.5, 9.0, 5.0],
  ["sojaschnetzel", "Sojaschnetzel (trocken)", "Hülsenfrüchte & Tofu", 340, 50.0, 30.0, 1.5],

  // ---------------- Gemüse ----------------
  ["brokkoli", "Brokkoli", "Gemüse", 34, 2.8, 4.5, 0.4],
  ["blumenkohl", "Blumenkohl", "Gemüse", 25, 2.0, 3.0, 0.3],
  ["spinat", "Spinat", "Gemüse", 23, 2.9, 1.5, 0.4],
  ["paprika", "Paprika (rot)", "Gemüse", 31, 1.0, 6.0, 0.3, ["1 Stück", 150]],
  ["tomate", "Tomate", "Gemüse", 18, 0.9, 3.0, 0.2, ["1 Stück", 100]],
  ["gurke", "Gurke", "Gemüse", 15, 0.6, 2.2, 0.1, ["1/2 Gurke", 200]],
  ["zucchini", "Zucchini", "Gemüse", 17, 1.2, 2.5, 0.3, ["1 Stück", 250]],
  ["karotte", "Karotte", "Gemüse", 39, 0.9, 7.5, 0.2, ["1 Stück", 80]],
  ["zwiebel", "Zwiebel", "Gemüse", 40, 1.1, 8.0, 0.1, ["1 Stück", 80]],
  ["knoblauch", "Knoblauch", "Gemüse", 140, 6.0, 28.0, 0.5, ["1 Zehe", 4]],
  ["champignons", "Champignons", "Gemüse", 22, 3.0, 0.5, 0.3],
  ["gruene-bohnen", "Grüne Bohnen", "Gemüse", 31, 2.0, 5.0, 0.2],
  ["erbsen-tk", "Erbsen (TK)", "Gemüse", 80, 5.5, 12.5, 0.5],
  ["mais-dose", "Mais (Dose, abgetropft)", "Gemüse", 85, 3.0, 15.5, 1.2],
  ["salat", "Blattsalat", "Gemüse", 15, 1.3, 1.5, 0.2, ["1 Portion", 80]],
  ["rucola", "Rucola", "Gemüse", 25, 2.6, 2.0, 0.7],
  ["aubergine", "Aubergine", "Gemüse", 25, 1.0, 4.5, 0.2],
  ["spargel", "Spargel", "Gemüse", 20, 2.0, 2.0, 0.1],
  ["rosenkohl", "Rosenkohl", "Gemüse", 43, 4.5, 4.0, 0.3],
  ["gemuesemix-tk", "Gemüsemischung (TK)", "Gemüse", 45, 2.5, 6.5, 0.5],
  ["tomaten-passiert", "Passierte Tomaten", "Gemüse", 30, 1.5, 5.0, 0.2, ["1 Packung", 500]],
  ["avocado", "Avocado", "Obst", 160, 2.0, 2.0, 15.0, ["1/2 Avocado", 70]],

  // ---------------- Obst ----------------
  ["banane", "Banane", "Obst", 93, 1.1, 20.5, 0.2, ["1 Banane (ohne Schale)", 120]],
  ["apfel", "Apfel", "Obst", 54, 0.3, 12.0, 0.2, ["1 Apfel", 150]],
  ["birne", "Birne", "Obst", 55, 0.4, 12.5, 0.2, ["1 Birne", 160]],
  ["orange", "Orange", "Obst", 47, 1.0, 9.0, 0.2, ["1 Orange", 150]],
  ["beeren-tk", "Beerenmischung (TK)", "Obst", 45, 1.0, 8.0, 0.5, ["1 Portion", 125]],
  ["heidelbeeren", "Heidelbeeren", "Obst", 57, 0.7, 12.0, 0.6, ["1 Schale", 125]],
  ["erdbeeren", "Erdbeeren", "Obst", 33, 0.7, 5.5, 0.4, ["1 Portion", 150]],
  ["himbeeren", "Himbeeren", "Obst", 52, 1.2, 5.5, 0.7, ["1 Schale", 125]],
  ["kiwi", "Kiwi", "Obst", 60, 1.0, 11.0, 0.6, ["1 Kiwi", 75]],
  ["ananas", "Ananas", "Obst", 50, 0.5, 12.0, 0.2],
  ["mango", "Mango", "Obst", 60, 0.8, 13.0, 0.4],
  ["weintrauben", "Weintrauben", "Obst", 70, 0.7, 16.0, 0.3],
  ["datteln", "Datteln (getrocknet)", "Obst", 280, 2.5, 65.0, 0.5, ["1 Dattel", 8]],
  ["rosinen", "Rosinen", "Obst", 300, 3.0, 68.0, 0.5],

  // ---------------- Nüsse & Samen ----------------
  ["mandeln", "Mandeln", "Nüsse & Samen", 600, 21.0, 6.0, 52.0, ["1 Handvoll", 25]],
  ["walnuesse", "Walnüsse", "Nüsse & Samen", 665, 15.0, 7.0, 63.0, ["1 Handvoll", 25]],
  ["cashews", "Cashewkerne", "Nüsse & Samen", 575, 18.0, 30.0, 44.0, ["1 Handvoll", 25]],
  ["haselnuesse", "Haselnüsse", "Nüsse & Samen", 645, 14.0, 10.5, 61.0, ["1 Handvoll", 25]],
  ["erdnuesse", "Erdnüsse (geröstet)", "Nüsse & Samen", 590, 25.0, 12.0, 49.0, ["1 Handvoll", 25]],
  ["erdnussmus", "Erdnussmus", "Nüsse & Samen", 620, 25.0, 12.0, 50.0, ["1 EL", 15]],
  ["mandelmus", "Mandelmus", "Nüsse & Samen", 630, 24.0, 6.0, 55.0, ["1 EL", 15]],
  ["chiasamen", "Chiasamen", "Nüsse & Samen", 490, 17.0, 8.0, 31.0, ["1 EL", 12]],
  ["leinsamen", "Leinsamen", "Nüsse & Samen", 500, 24.0, 2.0, 37.0, ["1 EL", 10]],
  ["kuerbiskerne", "Kürbiskerne", "Nüsse & Samen", 575, 32.0, 6.0, 46.0, ["1 EL", 10]],
  ["sonnenblumenkerne", "Sonnenblumenkerne", "Nüsse & Samen", 585, 21.0, 12.0, 49.0, ["1 EL", 10]],

  // ---------------- Fette & Öle ----------------
  ["olivenoel", "Olivenöl", "Fette & Öle", 884, 0.0, 0.0, 100.0, ["1 EL", 10]],
  ["rapsoel", "Rapsöl", "Fette & Öle", 884, 0.0, 0.0, 100.0, ["1 EL", 10]],
  ["kokosoel", "Kokosöl", "Fette & Öle", 890, 0.0, 0.0, 99.0, ["1 EL", 10]],
  ["leinoel", "Leinöl", "Fette & Öle", 884, 0.0, 0.0, 100.0, ["1 EL", 10]],
  ["margarine", "Margarine", "Fette & Öle", 720, 0.2, 0.5, 80.0, ["1 TL", 5]],
  ["mayonnaise", "Mayonnaise", "Fette & Öle", 680, 1.0, 2.0, 75.0, ["1 EL", 15]],
  ["pesto", "Pesto Genovese", "Fette & Öle", 500, 5.0, 5.0, 50.0, ["1 EL", 15]],

  // ---------------- Snacks & Süßes ----------------
  ["honig", "Honig", "Snacks & Süßes", 305, 0.4, 80.0, 0.0, ["1 TL", 8]],
  ["marmelade", "Konfitüre", "Snacks & Süßes", 250, 0.4, 60.0, 0.1, ["1 TL", 10]],
  ["zucker", "Zucker", "Snacks & Süßes", 400, 0.0, 100.0, 0.0, ["1 TL", 5]],
  ["ahornsirup", "Ahornsirup", "Snacks & Süßes", 260, 0.0, 67.0, 0.1, ["1 EL", 15]],
  ["zartbitter", "Zartbitterschokolade 70 %", "Snacks & Süßes", 560, 8.0, 34.0, 41.0, ["1 Riegel", 10]],
  ["vollmilchschoko", "Vollmilchschokolade", "Snacks & Süßes", 535, 7.5, 57.0, 30.0, ["1 Riegel", 10]],
  ["proteinriegel", "Proteinriegel", "Snacks & Süßes", 360, 33.0, 30.0, 11.0, ["1 Riegel", 55]],
  ["reiswaffel-schoko", "Reiswaffel mit Schokolade", "Snacks & Süßes", 480, 7.0, 64.0, 21.0, ["1 Waffel", 17]],
  ["ketchup", "Ketchup", "Snacks & Süßes", 105, 1.5, 23.0, 0.2, ["1 EL", 15]],

  // ---------------- Supplements ----------------
  ["whey", "Whey Protein (Pulver)", "Supplements", 380, 78.0, 6.0, 5.5, ["1 Scoop", 30]],
  ["casein", "Casein (Pulver)", "Supplements", 360, 80.0, 4.0, 2.0, ["1 Scoop", 30]],
  ["veganes-protein", "Veganes Proteinpulver", "Supplements", 380, 75.0, 6.0, 7.0, ["1 Scoop", 30]],
  ["maltodextrin", "Maltodextrin", "Supplements", 380, 0.0, 95.0, 0.0, ["1 Portion", 50]],
  ["kreatin", "Kreatin-Monohydrat", "Supplements", 0, 0.0, 0.0, 0.0, ["1 Portion", 5]],

  // ---------------- Getränke ----------------
  ["wasser", "Wasser", "Getränke", 0, 0.0, 0.0, 0.0, ["1 Glas", 250]],
  ["kaffee-schwarz", "Kaffee (schwarz)", "Getränke", 2, 0.1, 0.0, 0.0, ["1 Tasse", 200]],
  ["orangensaft", "Orangensaft", "Getränke", 43, 0.7, 9.0, 0.2, ["1 Glas", 250]],
  ["apfelschorle", "Apfelschorle", "Getränke", 24, 0.1, 5.5, 0.0, ["1 Glas", 300]],
  ["hafermilch", "Haferdrink", "Getränke", 45, 0.5, 7.0, 1.5, ["1 Glas", 250]],
  ["sojamilch", "Sojadrink (ungesüßt)", "Getränke", 35, 3.5, 0.5, 2.0, ["1 Glas", 250]],
  ["mandelmilch", "Mandeldrink (ungesüßt)", "Getränke", 15, 0.5, 0.3, 1.2, ["1 Glas", 250]],
  ["cola-zero", "Cola Zero", "Getränke", 0, 0.0, 0.0, 0.0, ["1 Dose", 330]],
  ["cola", "Cola", "Getränke", 42, 0.0, 10.6, 0.0, ["1 Dose", 330]],
];

// ---------------------------------------------------------------------------
// Erweiterung (2026-11-30): weitere gängige Lebensmittel, Werte je 100 g/ml
// ---------------------------------------------------------------------------
const RAW2 = [
  // ---------------- Getreide & Brot ----------------
  ["roggenbrot", "Roggenbrot", "Getreide & Brot", 215, 6.5, 41.0, 1.2, ["1 Scheibe", 50]],
  ["dinkelbrot", "Dinkelvollkornbrot", "Getreide & Brot", 235, 9.0, 40.0, 2.5, ["1 Scheibe", 50]],
  ["pumpernickel", "Pumpernickel", "Getreide & Brot", 190, 5.5, 38.0, 1.0, ["1 Scheibe", 40]],
  ["eiweissbrot", "Eiweißbrot", "Getreide & Brot", 260, 24.0, 7.0, 13.0, ["1 Scheibe", 40]],
  ["baguette", "Baguette", "Getreide & Brot", 265, 8.5, 53.0, 1.5, ["1 Stück (1/4)", 60]],
  ["laugenbrezel", "Laugenbrezel", "Getreide & Brot", 270, 8.0, 54.0, 2.0, ["1 Brezel", 80]],
  ["laugenbroetchen", "Laugenbrötchen", "Getreide & Brot", 270, 8.5, 53.0, 2.5, ["1 Stück", 70]],
  ["croissant", "Croissant", "Getreide & Brot", 410, 8.0, 44.0, 22.0, ["1 Stück", 60]],
  ["bagel", "Bagel", "Getreide & Brot", 260, 10.0, 50.0, 1.5, ["1 Bagel", 90]],
  ["fladenbrot", "Fladenbrot", "Getreide & Brot", 270, 9.0, 54.0, 1.5, ["1 Stück (1/4)", 100]],
  ["pita", "Pita-Brot", "Getreide & Brot", 275, 9.0, 55.0, 1.2, ["1 Pita", 60]],
  ["tortilla-mais", "Mais-Tortilla", "Getreide & Brot", 220, 5.7, 45.0, 2.8, ["1 Tortilla", 30]],
  ["vollkornwrap", "Vollkorn-Wrap", "Getreide & Brot", 290, 9.5, 45.0, 7.0, ["1 Wrap", 60]],
  ["zwieback", "Zwieback", "Getreide & Brot", 390, 10.0, 75.0, 4.5, ["1 Scheibe", 10]],
  ["paniermehl", "Paniermehl", "Getreide & Brot", 355, 11.0, 72.0, 2.0],
  ["hirse-roh", "Hirse (roh)", "Getreide & Brot", 355, 10.5, 69.0, 4.0, ["1 Portion", 70]],
  ["buchweizen-roh", "Buchweizen (roh)", "Getreide & Brot", 345, 11.5, 71.0, 2.0, ["1 Portion", 70]],
  ["amaranth-roh", "Amaranth (roh)", "Getreide & Brot", 370, 14.0, 60.0, 7.0, ["1 Portion", 60]],
  ["polenta-roh", "Polenta/Maisgrieß (roh)", "Getreide & Brot", 355, 8.5, 74.0, 1.5, ["1 Portion", 70]],
  ["griess", "Weichweizengrieß", "Getreide & Brot", 335, 10.5, 69.0, 1.0, ["1 Portion", 50]],
  ["dinkelflocken", "Dinkelflocken", "Getreide & Brot", 350, 13.0, 63.0, 2.5, ["1 Portion", 60]],
  ["haferkleie", "Haferkleie", "Getreide & Brot", 345, 17.0, 50.0, 7.0, ["1 EL", 10]],
  ["kernige-hafer", "Haferflocken kernig", "Getreide & Brot", 372, 13.5, 58.7, 7.0, ["1 Portion", 60]],
  ["porridge-fertig", "Porridge mit Milch (zubereitet)", "Getreide & Brot", 100, 4.0, 14.0, 2.5, ["1 Schüssel", 300]],
  ["reis-wild-roh", "Wildreis-Mischung (roh)", "Getreide & Brot", 355, 9.0, 74.0, 1.5, ["1 Portion", 75]],
  ["risottoreis-roh", "Risottoreis (roh)", "Getreide & Brot", 350, 7.0, 78.0, 0.6, ["1 Portion", 80]],
  ["jasminreis-roh", "Jasminreis (roh)", "Getreide & Brot", 355, 7.0, 79.0, 0.6, ["1 Portion", 75]],
  ["milchreis-roh", "Milchreis (roh)", "Getreide & Brot", 350, 7.0, 78.0, 0.6],
  ["reisnudeln-roh", "Reisnudeln (roh)", "Getreide & Brot", 360, 6.0, 80.0, 0.6, ["1 Portion", 80]],
  ["eiernudeln-roh", "Eiernudeln (roh)", "Getreide & Brot", 370, 13.5, 70.0, 3.5, ["1 Portion", 100]],
  ["linsennudeln-roh", "Linsennudeln (roh)", "Getreide & Brot", 340, 25.0, 50.0, 2.0, ["1 Portion", 80]],
  ["glasnudeln-roh", "Glasnudeln (roh)", "Getreide & Brot", 350, 0.2, 86.0, 0.1, ["1 Portion", 60]],
  ["tortellini", "Tortellini mit Käsefüllung (frisch)", "Getreide & Brot", 290, 11.5, 45.0, 7.0, ["1 Portion", 125]],
  ["spaetzle-frisch", "Spätzle (frisch)", "Getreide & Brot", 180, 6.5, 33.0, 2.0, ["1 Portion", 200]],
  ["kartoffelpueree", "Kartoffelpüree (zubereitet)", "Getreide & Brot", 90, 2.0, 13.0, 3.5, ["1 Portion", 200]],
  ["pommes-backofen", "Pommes (Backofen, zubereitet)", "Getreide & Brot", 220, 3.5, 32.0, 8.5, ["1 Portion", 150]],
  ["kartoffel-gekocht", "Kartoffeln (gekocht, geschält)", "Getreide & Brot", 70, 2.0, 15.0, 0.1, ["1 mittelgroße", 100]],
  ["bratkartoffeln", "Bratkartoffeln", "Getreide & Brot", 150, 2.5, 19.0, 7.0, ["1 Portion", 200]],
  ["kartoffelknoedel", "Kartoffelknödel", "Getreide & Brot", 110, 2.5, 23.0, 0.5, ["1 Knödel", 90]],
  ["semmelknoedel", "Semmelknödel", "Getreide & Brot", 180, 6.5, 29.0, 4.0, ["1 Knödel", 100]],
  ["schupfnudeln", "Schupfnudeln", "Getreide & Brot", 160, 4.0, 33.0, 1.0, ["1 Portion", 200]],
  ["cornflakes-vollkorn", "Vollkorn-Flakes", "Getreide & Brot", 360, 10.0, 70.0, 2.0, ["1 Portion", 30]],
  ["proteinmuesli", "Protein-Müsli", "Getreide & Brot", 380, 30.0, 38.0, 10.0, ["1 Portion", 50]],
  ["schoko-muesli", "Schoko-Müsli", "Getreide & Brot", 410, 9.0, 66.0, 11.0, ["1 Portion", 50]],
  ["puffreis", "Puffreis", "Getreide & Brot", 385, 7.0, 85.0, 1.0, ["1 Portion", 30]],
  ["maiswaffeln", "Maiswaffeln", "Getreide & Brot", 380, 8.0, 80.0, 2.5, ["1 Waffel", 8]],

  // ---------------- Milchprodukte & Eier ----------------
  ["eigelb", "Eigelb", "Milchprodukte & Eier", 350, 16.0, 0.3, 32.0, ["1 Eigelb", 18]],
  ["ei-gekocht", "Ei (hart gekocht)", "Milchprodukte & Eier", 155, 13.0, 1.1, 11.0, ["1 Ei (M)", 55]],
  ["ruehrei", "Rührei (mit etwas Fett)", "Milchprodukte & Eier", 180, 12.0, 1.5, 14.0, ["1 Portion (2 Eier)", 120]],
  ["eiklar-fluessig", "Eiklar flüssig (Packung)", "Milchprodukte & Eier", 48, 10.5, 0.8, 0.2, ["1 Glas", 100]],
  ["milch-01", "Milch 0,1 % (Magermilch)", "Milchprodukte & Eier", 34, 3.4, 4.9, 0.1, ["1 Glas", 250]],
  ["laktosefrei-milch", "Laktosefreie Milch 1,5 %", "Milchprodukte & Eier", 46, 3.4, 4.8, 1.5, ["1 Glas", 250]],
  ["buttermilch", "Buttermilch", "Milchprodukte & Eier", 37, 3.5, 4.0, 0.5, ["1 Glas", 250]],
  ["kefir", "Kefir 1,5 %", "Milchprodukte & Eier", 50, 3.4, 4.8, 1.5, ["1 Glas", 250]],
  ["ayran", "Ayran", "Milchprodukte & Eier", 35, 1.7, 2.0, 1.8, ["1 Glas", 250]],
  ["kakao-milch", "Kakao-Milchgetränk", "Milchprodukte & Eier", 75, 3.5, 11.0, 1.5, ["1 Glas", 250]],
  ["proteinmilch", "Protein-Milchdrink", "Milchprodukte & Eier", 60, 8.0, 5.0, 0.5, ["1 Flasche", 330]],
  ["sahne", "Schlagsahne 30 %", "Milchprodukte & Eier", 290, 2.5, 3.0, 30.0, ["1 EL", 15]],
  ["kochsahne", "Kochsahne 15 %", "Milchprodukte & Eier", 160, 3.0, 4.0, 15.0, ["1 EL", 15]],
  ["saure-sahne", "Saure Sahne 10 %", "Milchprodukte & Eier", 115, 3.0, 4.0, 10.0, ["1 EL", 20]],
  ["schmand", "Schmand 24 %", "Milchprodukte & Eier", 240, 2.5, 3.0, 24.0, ["1 EL", 20]],
  ["creme-fraiche", "Crème fraîche 30 %", "Milchprodukte & Eier", 290, 2.5, 3.0, 30.0, ["1 EL", 20]],
  ["joghurt-01", "Magerjoghurt 0,1 %", "Milchprodukte & Eier", 36, 4.5, 4.0, 0.1, ["1 Becher", 150]],
  ["fruchtjoghurt", "Fruchtjoghurt 3,5 %", "Milchprodukte & Eier", 100, 3.5, 14.5, 3.0, ["1 Becher", 150]],
  ["proteinjoghurt", "Protein-Joghurt (Pudding-Art)", "Milchprodukte & Eier", 70, 10.0, 5.0, 1.0, ["1 Becher", 200]],
  ["skyr-frucht", "Skyr mit Frucht", "Milchprodukte & Eier", 80, 8.5, 10.0, 0.2, ["1 Becher", 150]],
  ["quark-40", "Sahnequark 40 %", "Milchprodukte & Eier", 160, 11.0, 3.0, 11.5, ["1 Becher", 250]],
  ["proteinquark", "Protein-Quark (aromatisiert)", "Milchprodukte & Eier", 70, 11.0, 4.5, 0.3, ["1 Becher", 200]],
  ["schokopudding", "Schokoladenpudding", "Milchprodukte & Eier", 110, 3.0, 18.0, 3.0, ["1 Becher", 125]],
  ["griesbrei", "Grießbrei (zubereitet)", "Milchprodukte & Eier", 100, 3.5, 15.0, 3.0, ["1 Becher", 150]],
  ["milchreis-fertig", "Milchreis (Fertigprodukt)", "Milchprodukte & Eier", 110, 3.0, 18.0, 3.0, ["1 Becher", 200]],
  ["emmentaler", "Emmentaler", "Milchprodukte & Eier", 380, 28.5, 0.0, 30.0, ["1 Scheibe", 25]],
  ["edamer", "Edamer (40 % F. i. Tr.)", "Milchprodukte & Eier", 340, 26.0, 0.0, 26.5, ["1 Scheibe", 25]],
  ["bergkaese", "Bergkäse", "Milchprodukte & Eier", 395, 29.0, 0.0, 31.0, ["1 Scheibe", 25]],
  ["cheddar", "Cheddar", "Milchprodukte & Eier", 405, 25.0, 1.3, 33.0, ["1 Scheibe", 25]],
  ["camembert", "Camembert (45 % F. i. Tr.)", "Milchprodukte & Eier", 300, 20.0, 0.1, 24.0, ["1 Portion", 30]],
  ["brie", "Brie", "Milchprodukte & Eier", 335, 21.0, 0.5, 28.0, ["1 Portion", 30]],
  ["harzer", "Harzer Käse", "Milchprodukte & Eier", 115, 27.0, 0.0, 0.7, ["1 Portion", 50]],
  ["grana-padano", "Grana Padano", "Milchprodukte & Eier", 390, 33.0, 0.0, 28.0, ["1 EL gerieben", 6]],
  ["halloumi", "Halloumi", "Milchprodukte & Eier", 320, 22.0, 2.0, 25.0, ["1 Portion", 60]],
  ["ricotta", "Ricotta", "Milchprodukte & Eier", 150, 9.0, 3.5, 11.0, ["1 EL", 30]],
  ["mascarpone", "Mascarpone", "Milchprodukte & Eier", 430, 4.5, 3.5, 44.0, ["1 EL", 30]],
  ["burrata", "Burrata", "Milchprodukte & Eier", 270, 14.5, 1.5, 23.0, ["1 Kugel", 125]],
  ["streichkaese-light", "Streichkäse light", "Milchprodukte & Eier", 140, 13.0, 6.0, 7.0, ["1 EL", 20]],
  ["koerniger-light", "Körniger Frischkäse light", "Milchprodukte & Eier", 70, 13.0, 3.0, 0.7, ["1 Becher", 200]],
  ["schafskaese-light", "Hirtenkäse light", "Milchprodukte & Eier", 180, 21.0, 1.0, 10.0, ["1 Portion", 50]],

  // ---------------- Fleisch & Fisch ----------------
  ["haehnchenbrust-gebraten", "Hähnchenbrust (gebraten)", "Fleisch & Fisch", 155, 31.0, 0.0, 3.5, ["1 Filet", 120]],
  ["haehnchenbrust-aufschnitt", "Hähnchenbrust-Aufschnitt", "Fleisch & Fisch", 100, 21.0, 1.0, 1.5, ["1 Scheibe", 15]],
  ["haehnchenkeule", "Hähnchenkeule mit Haut (roh)", "Fleisch & Fisch", 200, 17.5, 0.0, 14.5, ["1 Keule", 200]],
  ["haehnchenfluegel", "Hähnchenflügel (roh)", "Fleisch & Fisch", 220, 18.0, 0.0, 16.0],
  ["haehnchen-geschnetzeltes", "Hähnchengeschnetzeltes (roh)", "Fleisch & Fisch", 105, 23.0, 0.0, 1.5],
  ["putenhack", "Putenhack", "Fleisch & Fisch", 140, 20.0, 0.0, 6.5],
  ["putenschnitzel", "Putenschnitzel (roh)", "Fleisch & Fisch", 105, 24.0, 0.0, 1.0, ["1 Schnitzel", 150]],
  ["putenkeule", "Putenkeule ohne Haut (roh)", "Fleisch & Fisch", 115, 20.0, 0.0, 3.5],
  ["rinderhack-10", "Rinderhack 10 % Fett", "Fleisch & Fisch", 175, 20.0, 0.0, 10.0],
  ["rinderhack-20", "Rinderhack 20 % Fett", "Fleisch & Fisch", 250, 17.5, 0.0, 20.0],
  ["rinderfilet", "Rinderfilet (roh)", "Fleisch & Fisch", 120, 21.0, 0.0, 4.0, ["1 Steak", 180]],
  ["entrecote", "Entrecôte/Rib-Eye (roh)", "Fleisch & Fisch", 210, 20.0, 0.0, 14.5, ["1 Steak", 250]],
  ["rumpsteak", "Rumpsteak (roh)", "Fleisch & Fisch", 150, 22.0, 0.0, 7.0, ["1 Steak", 200]],
  ["rindergulasch", "Rindergulasch (roh)", "Fleisch & Fisch", 135, 21.0, 0.0, 5.5],
  ["roastbeef", "Roastbeef (Aufschnitt)", "Fleisch & Fisch", 125, 22.0, 0.5, 4.0, ["1 Scheibe", 20]],
  ["corned-beef", "Corned Beef", "Fleisch & Fisch", 150, 21.0, 0.5, 7.0],
  ["beef-jerky", "Beef Jerky", "Fleisch & Fisch", 290, 45.0, 11.0, 6.0, ["1 Packung", 25]],
  ["schweinehack", "Schweinehack", "Fleisch & Fisch", 260, 17.0, 0.0, 21.5],
  ["schweinenacken", "Schweinenacken (roh)", "Fleisch & Fisch", 210, 18.0, 0.0, 15.5, ["1 Steak", 200]],
  ["schweinekotelett", "Schweinekotelett (roh)", "Fleisch & Fisch", 165, 21.0, 0.0, 9.0, ["1 Kotelett", 180]],
  ["schweinebauch", "Schweinebauch (roh)", "Fleisch & Fisch", 380, 13.0, 0.0, 36.5],
  ["lammfilet", "Lammfilet (roh)", "Fleisch & Fisch", 115, 20.5, 0.0, 3.5],
  ["lammkotelett", "Lammkotelett (roh)", "Fleisch & Fisch", 250, 17.5, 0.0, 20.0],
  ["kalbsschnitzel", "Kalbsschnitzel (roh)", "Fleisch & Fisch", 105, 22.0, 0.0, 1.8, ["1 Schnitzel", 150]],
  ["wild-hirsch", "Hirsch (roh)", "Fleisch & Fisch", 110, 21.5, 0.0, 2.5],
  ["ente", "Entenbrust mit Haut (roh)", "Fleisch & Fisch", 200, 18.5, 0.0, 14.0],
  ["leberkaese", "Leberkäse", "Fleisch & Fisch", 300, 12.5, 1.0, 27.5, ["1 Scheibe", 100]],
  ["bratwurst", "Bratwurst (Schwein)", "Fleisch & Fisch", 300, 13.0, 1.0, 27.0, ["1 Wurst", 100]],
  ["gefluegelwurst", "Geflügelwürstchen", "Fleisch & Fisch", 210, 14.0, 1.0, 16.5, ["1 Würstchen", 50]],
  ["wiener", "Wiener Würstchen", "Fleisch & Fisch", 275, 13.5, 1.0, 24.0, ["1 Würstchen", 50]],
  ["frikadelle", "Frikadelle", "Fleisch & Fisch", 240, 15.0, 8.0, 16.5, ["1 Stück", 80]],
  ["chorizo", "Chorizo", "Fleisch & Fisch", 450, 24.0, 2.0, 38.0, ["1 Scheibe", 8]],
  ["serrano", "Serranoschinken", "Fleisch & Fisch", 240, 30.0, 0.5, 13.5, ["1 Scheibe", 15]],
  ["lachsschinken", "Lachsschinken", "Fleisch & Fisch", 120, 22.0, 1.0, 3.0, ["1 Scheibe", 10]],
  ["bacon", "Bacon/Frühstücksspeck", "Fleisch & Fisch", 400, 14.0, 1.0, 38.0, ["1 Scheibe", 10]],
  ["mortadella", "Mortadella", "Fleisch & Fisch", 310, 15.0, 1.0, 27.5, ["1 Scheibe", 15]],
  ["gefluegel-salami", "Geflügelsalami", "Fleisch & Fisch", 270, 21.0, 1.0, 20.0, ["1 Scheibe", 8]],
  ["leberwurst", "Leberwurst", "Fleisch & Fisch", 320, 14.0, 1.5, 29.0, ["1 EL", 20]],
  ["hackepeter", "Mett/Hackepeter", "Fleisch & Fisch", 220, 18.0, 0.5, 16.5],
  ["thunfisch-oel", "Thunfisch in Öl (abgetropft)", "Fleisch & Fisch", 200, 25.0, 0.0, 11.0, ["1 Dose", 130]],
  ["thunfischsteak", "Thunfischsteak (roh)", "Fleisch & Fisch", 110, 24.0, 0.0, 1.0, ["1 Steak", 150]],
  ["raeucherlachs", "Räucherlachs", "Fleisch & Fisch", 180, 21.5, 0.0, 10.5, ["1 Scheibe", 20]],
  ["lachs-wild", "Wildlachs (roh)", "Fleisch & Fisch", 140, 20.5, 0.0, 6.0, ["1 Filet", 125]],
  ["pangasius", "Pangasius (roh)", "Fleisch & Fisch", 90, 15.5, 0.0, 3.0, ["1 Filet", 150]],
  ["tilapia", "Tilapia (roh)", "Fleisch & Fisch", 95, 20.0, 0.0, 1.7, ["1 Filet", 150]],
  ["rotbarsch", "Rotbarsch (roh)", "Fleisch & Fisch", 105, 18.5, 0.0, 3.5, ["1 Filet", 150]],
  ["scholle", "Scholle (roh)", "Fleisch & Fisch", 85, 17.0, 0.0, 1.9],
  ["zander", "Zander (roh)", "Fleisch & Fisch", 85, 19.0, 0.0, 0.7],
  ["dorade", "Dorade (roh)", "Fleisch & Fisch", 110, 20.0, 0.0, 3.0],
  ["sardinen-dose", "Sardinen in Öl (abgetropft)", "Fleisch & Fisch", 210, 24.5, 0.0, 12.5, ["1 Dose", 90]],
  ["matjes", "Matjes", "Fleisch & Fisch", 250, 16.0, 0.0, 21.0, ["1 Filet", 50]],
  ["fischstaebchen", "Fischstäbchen (zubereitet)", "Fleisch & Fisch", 215, 12.5, 18.0, 10.0, ["1 Stück", 28]],
  ["surimi", "Surimi/Krebsfleisch-Sticks", "Fleisch & Fisch", 100, 7.5, 15.0, 1.0, ["1 Stick", 15]],
  ["tintenfisch", "Tintenfischringe (roh)", "Fleisch & Fisch", 80, 16.0, 1.0, 1.0],
  ["muscheln", "Miesmuscheln (Fleisch)", "Fleisch & Fisch", 85, 12.0, 3.5, 2.2],

  // ---------------- Hülsenfrüchte & Tofu ----------------
  ["kichererbsen-roh", "Kichererbsen (getrocknet)", "Hülsenfrüchte & Tofu", 335, 19.0, 44.0, 6.0, ["1 Portion", 60]],
  ["bohnen-schwarz-dose", "Schwarze Bohnen (Dose, abgetropft)", "Hülsenfrüchte & Tofu", 110, 7.5, 15.0, 0.5, ["1 Dose", 250]],
  ["linsen-dose", "Linsen (Dose, abgetropft)", "Hülsenfrüchte & Tofu", 100, 7.5, 14.0, 0.5, ["1 Dose", 265]],
  ["beluga-linsen-roh", "Belugalinsen (roh)", "Hülsenfrüchte & Tofu", 330, 26.0, 49.0, 1.5, ["1 Portion", 60]],
  ["erbsen-gelb-roh", "Gelbe Erbsen/Schälerbsen (roh)", "Hülsenfrüchte & Tofu", 330, 23.0, 50.0, 1.5],
  ["hummus", "Hummus", "Hülsenfrüchte & Tofu", 280, 7.5, 12.0, 22.0, ["1 EL", 20]],
  ["falafel", "Falafel", "Hülsenfrüchte & Tofu", 330, 13.0, 30.0, 17.5, ["1 Stück", 20]],
  ["tofu-seiden", "Seidentofu", "Hülsenfrüchte & Tofu", 55, 5.0, 1.5, 3.0],
  ["seitan", "Seitan", "Hülsenfrüchte & Tofu", 140, 25.0, 6.0, 2.0, ["1 Portion", 100]],
  ["soja-hack", "Veganes Hack (Soja/Erbse)", "Hülsenfrüchte & Tofu", 185, 18.0, 4.0, 10.0],
  ["veggie-burger", "Veggie-Burger-Patty", "Hülsenfrüchte & Tofu", 230, 17.0, 6.0, 15.0, ["1 Patty", 110]],
  ["erdnuesse-roh", "Erdnüsse (ungeröstet)", "Hülsenfrüchte & Tofu", 570, 26.0, 10.0, 48.0, ["1 Handvoll", 25]],

  // ---------------- Gemüse ----------------
  ["gemuese-paprika-gelb", "Paprika (gelb)", "Gemüse", 27, 1.0, 5.0, 0.2, ["1 Stück", 150]],
  ["paprika-gruen", "Paprika (grün)", "Gemüse", 20, 0.9, 3.0, 0.2, ["1 Stück", 150]],
  ["kirschtomaten", "Cherrytomaten", "Gemüse", 20, 1.0, 3.0, 0.3, ["1 Handvoll", 100]],
  ["tomaten-dose", "Tomaten (Dose, gehackt)", "Gemüse", 22, 1.2, 3.5, 0.2, ["1 Dose", 400]],
  ["tomatenmark", "Tomatenmark", "Gemüse", 85, 4.5, 15.0, 0.5, ["1 EL", 15]],
  ["getrocknete-tomaten", "Getrocknete Tomaten (in Öl)", "Gemüse", 215, 5.0, 23.0, 14.0, ["1 EL", 15]],
  ["kohlrabi", "Kohlrabi", "Gemüse", 27, 2.0, 4.0, 0.1, ["1 Stück", 250]],
  ["weisskohl", "Weißkohl", "Gemüse", 25, 1.4, 4.2, 0.2],
  ["rotkohl", "Rotkohl", "Gemüse", 29, 1.5, 3.5, 0.2],
  ["rotkohl-glas", "Rotkohl (Glas, zubereitet)", "Gemüse", 60, 1.2, 11.0, 0.5, ["1 Portion", 150]],
  ["sauerkraut", "Sauerkraut", "Gemüse", 20, 1.5, 0.8, 0.3, ["1 Portion", 150]],
  ["wirsing", "Wirsing", "Gemüse", 32, 3.0, 3.0, 0.4],
  ["chinakohl", "Chinakohl", "Gemüse", 13, 1.2, 1.2, 0.3],
  ["pak-choi", "Pak Choi", "Gemüse", 14, 1.5, 1.2, 0.2],
  ["gruenkohl", "Grünkohl", "Gemüse", 40, 4.3, 2.5, 0.9],
  ["lauch", "Lauch/Porree", "Gemüse", 30, 2.2, 3.3, 0.3, ["1 Stange", 200]],
  ["fruehlingszwiebel", "Frühlingszwiebeln", "Gemüse", 32, 1.8, 5.0, 0.2, ["1 Bund", 100]],
  ["rote-zwiebel", "Rote Zwiebel", "Gemüse", 42, 1.2, 8.5, 0.1, ["1 Stück", 80]],
  ["schalotte", "Schalotte", "Gemüse", 72, 2.5, 14.5, 0.1, ["1 Stück", 25]],
  ["sellerie-knolle", "Knollensellerie", "Gemüse", 25, 1.6, 2.5, 0.3],
  ["staudensellerie", "Staudensellerie", "Gemüse", 16, 1.2, 2.2, 0.2, ["1 Stange", 40]],
  ["fenchel", "Fenchel", "Gemüse", 24, 2.4, 3.0, 0.3, ["1 Knolle", 250]],
  ["rote-bete", "Rote Bete (gekocht)", "Gemüse", 42, 1.6, 8.5, 0.1, ["1 Knolle", 100]],
  ["radieschen", "Radieschen", "Gemüse", 15, 1.0, 2.2, 0.1, ["1 Bund", 150]],
  ["rettich", "Rettich", "Gemüse", 15, 1.0, 2.5, 0.2],
  ["pastinake", "Pastinake", "Gemüse", 60, 1.3, 12.0, 0.4],
  ["kuerbis-hokkaido", "Hokkaido-Kürbis", "Gemüse", 40, 1.7, 8.5, 0.2],
  ["butternut", "Butternut-Kürbis", "Gemüse", 45, 1.0, 10.0, 0.1],
  ["mangold", "Mangold", "Gemüse", 20, 2.0, 2.5, 0.3],
  ["feldsalat", "Feldsalat", "Gemüse", 15, 1.8, 0.7, 0.4, ["1 Portion", 80]],
  ["eisbergsalat", "Eisbergsalat", "Gemüse", 14, 0.9, 2.0, 0.2, ["1 Portion", 80]],
  ["romana", "Romanasalat", "Gemüse", 17, 1.2, 1.8, 0.3, ["1 Portion", 80]],
  ["babyspinat", "Babyspinat", "Gemüse", 23, 2.9, 1.5, 0.4, ["1 Portion", 80]],
  ["spinat-tk", "Rahmspinat (TK)", "Gemüse", 60, 2.5, 3.5, 4.0, ["1 Portion", 200]],
  ["artischocke-glas", "Artischockenherzen (Glas)", "Gemüse", 45, 2.0, 5.0, 0.5],
  ["oliven-gruen", "Oliven (grün)", "Gemüse", 145, 1.0, 1.0, 15.0, ["5 Oliven", 20]],
  ["oliven-schwarz", "Oliven (schwarz)", "Gemüse", 120, 0.8, 2.0, 11.0, ["5 Oliven", 20]],
  ["essiggurken", "Essiggurken", "Gemüse", 20, 0.5, 3.0, 0.1, ["1 Gurke", 40]],
  ["peperoni-glas", "Peperoni (Glas)", "Gemüse", 30, 1.2, 4.5, 0.3],
  ["jalapenos", "Jalapeños (Glas)", "Gemüse", 25, 1.0, 4.0, 0.4],
  ["chili", "Chilischote", "Gemüse", 40, 2.0, 7.0, 0.4, ["1 Schote", 10]],
  ["ingwer", "Ingwer", "Gemüse", 80, 1.8, 16.0, 0.8, ["1 Stück (2 cm)", 10]],
  ["shiitake", "Shiitake", "Gemüse", 35, 2.2, 5.0, 0.5],
  ["kraeuterseitlinge", "Kräuterseitlinge", "Gemüse", 35, 3.0, 5.0, 0.4],
  ["mais-kolben", "Maiskolben", "Gemüse", 90, 3.2, 16.0, 1.2, ["1 Kolben", 150]],
  ["kaiserschoten", "Zuckerschoten", "Gemüse", 42, 2.8, 7.5, 0.2],
  ["sojasprossen", "Sojasprossen", "Gemüse", 30, 3.0, 4.0, 0.2],
  ["brokkoli-tk", "Brokkoli (TK)", "Gemüse", 28, 2.8, 3.0, 0.3],
  ["kaisergemuese-tk", "Kaisergemüse (TK)", "Gemüse", 30, 2.0, 4.0, 0.3],
  ["suppengemuese", "Suppengemüse", "Gemüse", 28, 1.5, 4.5, 0.2],
  ["gemuesebruehe", "Gemüsebrühe (zubereitet)", "Gemüse", 5, 0.2, 0.6, 0.2, ["1 Tasse", 250]],

  // ---------------- Obst ----------------
  ["apfel-gruen", "Apfel Granny Smith", "Obst", 58, 0.4, 12.5, 0.2, ["1 Apfel", 150]],
  ["mandarine", "Mandarine/Clementine", "Obst", 47, 0.7, 10.0, 0.3, ["1 Stück", 70]],
  ["grapefruit", "Grapefruit", "Obst", 40, 0.7, 8.5, 0.1, ["1/2 Frucht", 150]],
  ["zitrone", "Zitrone (Saft)", "Obst", 30, 0.4, 3.5, 0.2, ["1 Zitrone (Saft)", 40]],
  ["limette", "Limette (Saft)", "Obst", 25, 0.4, 2.5, 0.1, ["1 Limette (Saft)", 30]],
  ["pfirsich", "Pfirsich", "Obst", 41, 0.8, 8.5, 0.1, ["1 Pfirsich", 130]],
  ["nektarine", "Nektarine", "Obst", 44, 1.0, 9.5, 0.3, ["1 Nektarine", 130]],
  ["aprikose", "Aprikose", "Obst", 43, 0.9, 8.5, 0.1, ["1 Aprikose", 45]],
  ["pflaume", "Pflaume/Zwetschge", "Obst", 47, 0.6, 10.0, 0.2, ["1 Pflaume", 35]],
  ["kirschen", "Süßkirschen", "Obst", 63, 0.9, 13.5, 0.3, ["1 Handvoll", 100]],
  ["wassermelone", "Wassermelone", "Obst", 30, 0.6, 7.0, 0.2, ["1 Scheibe", 250]],
  ["honigmelone", "Honigmelone", "Obst", 36, 0.9, 8.0, 0.1, ["1 Scheibe", 200]],
  ["papaya", "Papaya", "Obst", 40, 0.5, 9.0, 0.1],
  ["granatapfel", "Granatapfel (Kerne)", "Obst", 80, 1.7, 17.0, 1.2, ["1/2 Frucht", 100]],
  ["feige-frisch", "Feige (frisch)", "Obst", 70, 1.3, 13.0, 0.4, ["1 Feige", 50]],
  ["feige-getrocknet", "Feige (getrocknet)", "Obst", 250, 3.5, 55.0, 1.2, ["1 Feige", 20]],
  ["aprikose-getrocknet", "Aprikosen (getrocknet)", "Obst", 240, 3.5, 55.0, 0.5, ["1 Stück", 8]],
  ["pflaume-getrocknet", "Trockenpflaumen", "Obst", 230, 2.3, 55.0, 0.5, ["1 Stück", 10]],
  ["cranberries-getrocknet", "Cranberries (getrocknet, gesüßt)", "Obst", 330, 0.1, 80.0, 1.2, ["1 EL", 15]],
  ["bananenchips", "Bananenchips", "Obst", 520, 2.3, 58.0, 33.0, ["1 Handvoll", 25]],
  ["johannisbeeren", "Johannisbeeren (rot)", "Obst", 40, 1.1, 5.0, 0.2],
  ["brombeeren", "Brombeeren", "Obst", 45, 1.2, 6.0, 1.0, ["1 Schale", 125]],
  ["stachelbeeren", "Stachelbeeren", "Obst", 40, 0.8, 7.0, 0.2],
  ["kokosnuss", "Kokosnuss (Fruchtfleisch)", "Obst", 355, 3.5, 6.5, 33.5],
  ["apfelmus", "Apfelmus (ungezuckert)", "Obst", 55, 0.3, 12.5, 0.2, ["1 Portion", 100]],
  ["obstkonserve", "Pfirsiche (Dose, abgetropft)", "Obst", 65, 0.5, 15.0, 0.1],
  ["smoothie", "Fruchtsmoothie", "Obst", 55, 0.6, 12.0, 0.2, ["1 Flasche", 250]],

  // ---------------- Nüsse & Samen ----------------
  ["pistazien", "Pistazien (geschält)", "Nüsse & Samen", 590, 20.0, 18.0, 46.0, ["1 Handvoll", 25]],
  ["paranuesse", "Paranüsse", "Nüsse & Samen", 670, 14.0, 4.0, 67.0, ["1 Nuss", 4]],
  ["macadamia", "Macadamia", "Nüsse & Samen", 720, 8.0, 5.0, 76.0, ["1 Handvoll", 25]],
  ["pekannuesse", "Pekannüsse", "Nüsse & Samen", 700, 9.0, 4.5, 72.0, ["1 Handvoll", 25]],
  ["pinienkerne", "Pinienkerne", "Nüsse & Samen", 675, 14.0, 4.0, 68.0, ["1 EL", 10]],
  ["sesam", "Sesam", "Nüsse & Samen", 570, 18.0, 10.0, 50.0, ["1 EL", 10]],
  ["tahin", "Tahin (Sesammus)", "Nüsse & Samen", 600, 18.0, 10.0, 53.0, ["1 EL", 15]],
  ["hanfsamen", "Hanfsamen (geschält)", "Nüsse & Samen", 570, 31.0, 4.5, 49.0, ["1 EL", 10]],
  ["cashewmus", "Cashewmus", "Nüsse & Samen", 600, 19.0, 27.0, 46.0, ["1 EL", 15]],
  ["haselnussmus", "Haselnussmus", "Nüsse & Samen", 660, 14.0, 7.0, 63.0, ["1 EL", 15]],
  ["studentenfutter", "Studentenfutter", "Nüsse & Samen", 480, 13.0, 37.0, 30.0, ["1 Handvoll", 30]],
  ["nussmix", "Nussmischung (ungesalzen)", "Nüsse & Samen", 630, 18.0, 10.0, 56.0, ["1 Handvoll", 25]],
  ["erdnuesse-gesalzen", "Erdnüsse (geröstet, gesalzen)", "Nüsse & Samen", 600, 26.0, 11.0, 50.0, ["1 Handvoll", 25]],
  ["kokosraspeln", "Kokosraspeln", "Nüsse & Samen", 660, 6.0, 7.0, 62.0, ["1 EL", 8]],
  ["mandeln-gemahlen", "Mandeln (gemahlen)", "Nüsse & Samen", 600, 21.0, 6.0, 52.0, ["1 EL", 8]],
  ["flohsamenschalen", "Flohsamenschalen", "Nüsse & Samen", 200, 2.0, 2.0, 0.6, ["1 TL", 5]],

  // ---------------- Fette & Öle ----------------
  ["sonnenblumenoel", "Sonnenblumenöl", "Fette & Öle", 884, 0.0, 0.0, 100.0, ["1 EL", 10]],
  ["sesamoel", "Sesamöl", "Fette & Öle", 884, 0.0, 0.0, 100.0, ["1 EL", 10]],
  ["walnussoel", "Walnussöl", "Fette & Öle", 884, 0.0, 0.0, 100.0, ["1 EL", 10]],
  ["butterschmalz", "Butterschmalz/Ghee", "Fette & Öle", 895, 0.3, 0.0, 99.5, ["1 EL", 10]],
  ["halbfettbutter", "Halbfettbutter", "Fette & Öle", 370, 1.0, 1.0, 40.0, ["1 TL", 5]],
  ["kraeuterbutter", "Kräuterbutter", "Fette & Öle", 690, 1.0, 1.5, 76.0, ["1 TL", 5]],
  ["mayo-light", "Salatmayonnaise light", "Fette & Öle", 300, 1.0, 8.0, 29.0, ["1 EL", 15]],
  ["aioli", "Aioli", "Fette & Öle", 600, 1.5, 4.0, 64.0, ["1 EL", 15]],
  ["oel-spray", "Bratöl-Spray (pro Sprühstoß ~0,2 g)", "Fette & Öle", 820, 0.0, 0.0, 91.0],

  // ---------------- Saucen & Gewürze ----------------
  ["senf", "Senf (mittelscharf)", "Saucen & Gewürze", 90, 6.0, 5.0, 4.5, ["1 TL", 5]],
  ["senf-suess", "Süßer Senf", "Saucen & Gewürze", 180, 3.5, 30.0, 4.0, ["1 TL", 5]],
  ["sojasauce", "Sojasauce", "Saucen & Gewürze", 60, 8.0, 6.0, 0.1, ["1 EL", 15]],
  ["teriyaki", "Teriyaki-Sauce", "Saucen & Gewürze", 110, 4.5, 21.0, 0.0, ["1 EL", 15]],
  ["bbq-sauce", "BBQ-Sauce", "Saucen & Gewürze", 165, 1.0, 39.0, 0.5, ["1 EL", 15]],
  ["chilisauce-suess", "Süß-saure Chilisauce", "Saucen & Gewürze", 220, 0.5, 52.0, 0.3, ["1 EL", 15]],
  ["sriracha", "Sriracha", "Saucen & Gewürze", 95, 2.0, 18.0, 1.0, ["1 TL", 5]],
  ["tabasco", "Tabasco", "Saucen & Gewürze", 12, 1.3, 0.8, 0.8],
  ["ketchup-zero", "Ketchup ohne Zuckerzusatz", "Saucen & Gewürze", 40, 1.5, 7.0, 0.2, ["1 EL", 15]],
  ["currysauce", "Currysauce/Curry-Ketchup", "Saucen & Gewürze", 120, 1.2, 27.0, 0.5, ["1 EL", 15]],
  ["tomatensauce", "Tomatensauce (Fertig, Basilikum)", "Saucen & Gewürze", 55, 1.5, 7.5, 2.0, ["1 Portion", 125]],
  ["pesto-rosso", "Pesto Rosso", "Saucen & Gewürze", 400, 5.0, 8.0, 38.0, ["1 EL", 15]],
  ["salatdressing", "Salatdressing (Joghurt)", "Saucen & Gewürze", 180, 1.5, 9.0, 15.5, ["1 EL", 15]],
  ["balsamico", "Aceto Balsamico", "Saucen & Gewürze", 100, 0.5, 18.0, 0.0, ["1 EL", 15]],
  ["balsamico-creme", "Balsamico-Crème", "Saucen & Gewürze", 230, 0.6, 55.0, 0.0, ["1 TL", 5]],
  ["essig", "Essig (Weinessig)", "Saucen & Gewürze", 20, 0.0, 0.5, 0.0, ["1 EL", 15]],
  ["bratensauce", "Bratensauce (zubereitet)", "Saucen & Gewürze", 40, 1.0, 5.5, 1.5, ["1 Portion", 60]],
  ["hollandaise", "Sauce Hollandaise", "Saucen & Gewürze", 470, 1.5, 4.0, 50.0, ["1 EL", 15]],
  ["kokosmilch", "Kokosmilch", "Saucen & Gewürze", 180, 1.5, 3.0, 18.0, ["1 Dose", 400]],
  ["kokosmilch-light", "Kokosmilch light", "Saucen & Gewürze", 75, 0.6, 2.5, 7.0, ["1 Dose", 400]],
  ["tzatziki", "Tzatziki", "Saucen & Gewürze", 120, 4.0, 4.0, 10.0, ["1 EL", 20]],
  ["guacamole", "Guacamole", "Saucen & Gewürze", 155, 1.8, 7.0, 13.0, ["1 EL", 20]],
  ["salsa", "Salsa-Dip", "Saucen & Gewürze", 35, 1.3, 6.0, 0.2, ["1 EL", 20]],
  ["gewuerzgurken-relish", "Relish", "Saucen & Gewürze", 130, 0.6, 31.0, 0.3, ["1 TL", 10]],
  ["salz", "Salz", "Saucen & Gewürze", 0, 0.0, 0.0, 0.0, ["1 Prise", 1]],
  ["pfeffer", "Pfeffer (gemahlen)", "Saucen & Gewürze", 250, 10.0, 39.0, 3.3, ["1 Prise", 1]],
  ["paprikapulver", "Paprikapulver", "Saucen & Gewürze", 280, 14.0, 34.0, 13.0, ["1 TL", 2]],
  ["zimt", "Zimt", "Saucen & Gewürze", 250, 4.0, 27.0, 1.2, ["1 TL", 2]],
  ["kakaopulver", "Backkakao (entölt)", "Saucen & Gewürze", 360, 20.0, 11.0, 21.0, ["1 TL", 5]],
  ["backpulver", "Backpulver", "Saucen & Gewürze", 100, 0.0, 25.0, 0.0, ["1 Päckchen", 15]],
  ["hefe", "Hefe (frisch)", "Saucen & Gewürze", 100, 12.0, 7.0, 1.2, ["1 Würfel", 42]],
  ["suessstoff", "Süßstoff (flüssig)", "Saucen & Gewürze", 0, 0.0, 0.0, 0.0],
  ["erythrit", "Erythrit", "Saucen & Gewürze", 0, 0.0, 100.0, 0.0, ["1 TL", 5]],
  ["flavour-drops", "Flavour Drops", "Saucen & Gewürze", 0, 0.0, 0.0, 0.0],
  ["zero-sirup", "Zero-Sirup", "Saucen & Gewürze", 5, 0.0, 1.0, 0.0, ["1 EL", 15]],

  // ---------------- Gerichte (selbst gekocht) – Werte je 100 g fertiges Gericht ----------------
  // Süßkartoffel-Pfanne: 300 g Süßkartoffel + 200 g Putenhack + 200 g Gemüse + 5 g Öl
  ["suesskartoffel-hack-pfanne", "Süßkartoffel-Pfanne mit Putenhack & Gemüse", "Gerichte (selbst gekocht)", 96, 7.1, 10.4, 2.8, ["1 Portion", 450]],
  // 2 Scheiben Vollkornbrot (100 g) + 60 g Hähnchenbrust-Aufschnitt
  ["haehnchenbrot", "Vollkornbrot mit Hähnchenbrust", "Gerichte (selbst gekocht)", 175, 12.6, 25.4, 1.5, ["2 Scheiben belegt", 160]],
  // 200 g körniger Frischkäse + 15 g Honig
  ["huettenkaese-honig", "Körniger Frischkäse mit Honig", "Gerichte (selbst gekocht)", 113, 11.7, 8.0, 4.0, ["1 Becher + 1 EL Honig", 215]],
  // 100 g Reis (roh) gekocht + 200 g Hähnchenbrust + 200 g Gemüse + 5 g Öl (≈ 650 g fertig)
  ["reis-haehnchen-gemuese", "Reis mit Hähnchen & Gemüse", "Gerichte (selbst gekocht)", 107, 9.1, 13.8, 1.4, ["1 Portion", 500]],
  // 100 g Nudeln (roh) + 150 g Putenhack + 200 g passierte Tomaten + 5 g Öl (≈ 555 g fertig)
  ["nudeln-putenhack-tomate", "Nudeln mit Putenhack-Tomatensauce", "Gerichte (selbst gekocht)", 121, 8.2, 14.6, 3.0, ["1 Portion", 450]],
  // 60 g Haferflocken + 150 g Skyr + 100 g TK-Beeren + 150 ml Milch 1,5 %
  ["oats-skyr-beeren", "Haferflocken mit Skyr & Beeren", "Gerichte (selbst gekocht)", 94, 6.7, 12.3, 1.6, ["1 Schüssel", 460]],
  // 200 g Tofu + 100 g Reis (roh) gekocht + 200 g Gemüse + 10 g Öl + 15 g Sojasauce (≈ 690 g fertig)
  ["tofu-reis-pfanne", "Tofu-Reis-Pfanne mit Gemüse", "Gerichte (selbst gekocht)", 114, 5.7, 13.6, 3.9, ["1 Portion", 500]],
  // Tomate-Mozzarella: 200 g Tomaten + 125 g Mozzarella + 5 g Olivenöl
  ["tomate-mozzarella", "Tomate-Mozzarella", "Gerichte (selbst gekocht)", 120, 7.5, 2.2, 8.9, ["1 Teller", 330]],
  // Rührei: 3 Eier + 1/2 Avocado (70 g) + 1 Scheibe Vollkornbrot (50 g)
  ["eier-avocado-brot", "Rührei mit Avocado auf Vollkornbrot", "Gerichte (selbst gekocht)", 167, 9.5, 7.8, 10.3, ["1 Teller", 300]],

  // ---------------- Fertiggerichte & Fast Food ----------------
  ["pizza-margherita", "Pizza Margherita (TK)", "Fertiggerichte & Fast Food", 240, 10.0, 31.0, 8.5, ["1 Pizza", 350]],
  ["pizza-salami", "Pizza Salami (TK)", "Fertiggerichte & Fast Food", 265, 10.5, 28.0, 12.0, ["1 Pizza", 350]],
  ["proteinpizza", "Protein-Pizza (TK)", "Fertiggerichte & Fast Food", 215, 17.0, 19.0, 7.0, ["1 Pizza", 300]],
  ["doener", "Döner im Brot", "Fertiggerichte & Fast Food", 215, 12.0, 20.0, 9.5, ["1 Döner", 400]],
  ["doener-teller", "Dönerteller mit Pommes", "Fertiggerichte & Fast Food", 230, 11.0, 18.0, 13.0, ["1 Teller", 550]],
  ["duerum", "Dürüm", "Fertiggerichte & Fast Food", 220, 12.0, 21.0, 9.5, ["1 Dürüm", 400]],
  ["burger", "Hamburger (Fast Food)", "Fertiggerichte & Fast Food", 250, 12.5, 30.0, 9.0, ["1 Burger", 105]],
  ["cheeseburger", "Cheeseburger (Fast Food)", "Fertiggerichte & Fast Food", 260, 13.5, 27.0, 11.0, ["1 Burger", 115]],
  ["big-burger", "Großer Burger (Doppel-Patty)", "Fertiggerichte & Fast Food", 255, 13.0, 19.0, 14.0, ["1 Burger", 220]],
  ["chicken-nuggets", "Chicken Nuggets", "Fertiggerichte & Fast Food", 260, 15.0, 17.0, 15.0, ["1 Nugget", 18]],
  ["pommes-frittiert", "Pommes frites (frittiert)", "Fertiggerichte & Fast Food", 300, 3.5, 38.0, 15.0, ["1 mittlere Portion", 115]],
  ["currywurst", "Currywurst mit Sauce", "Fertiggerichte & Fast Food", 230, 9.0, 10.0, 17.0, ["1 Portion", 200]],
  ["schnitzel-paniert", "Schnitzel paniert (gebraten)", "Fertiggerichte & Fast Food", 230, 20.0, 10.0, 12.5, ["1 Schnitzel", 180]],
  ["lasagne", "Lasagne", "Fertiggerichte & Fast Food", 150, 7.5, 13.0, 7.5, ["1 Portion", 400]],
  ["spaghetti-bolo", "Spaghetti Bolognese", "Fertiggerichte & Fast Food", 145, 6.5, 19.0, 4.5, ["1 Teller", 450]],
  ["chili-con-carne", "Chili con Carne", "Fertiggerichte & Fast Food", 110, 8.0, 9.0, 4.5, ["1 Teller", 400]],
  ["gulaschsuppe", "Gulaschsuppe", "Fertiggerichte & Fast Food", 75, 5.5, 5.0, 3.5, ["1 Teller", 350]],
  ["linseneintopf", "Linseneintopf", "Fertiggerichte & Fast Food", 90, 5.0, 10.0, 3.0, ["1 Teller", 400]],
  ["huehnersuppe", "Hühnersuppe mit Nudeln", "Fertiggerichte & Fast Food", 45, 3.0, 5.0, 1.2, ["1 Teller", 350]],
  ["sushi-maki", "Sushi Maki (Lachs)", "Fertiggerichte & Fast Food", 150, 5.5, 27.0, 2.0, ["1 Stück", 25]],
  ["sushi-nigiri", "Sushi Nigiri (Lachs)", "Fertiggerichte & Fast Food", 160, 7.5, 25.0, 3.0, ["1 Stück", 35]],
  ["gebratene-nudeln", "Gebratene Nudeln mit Huhn", "Fertiggerichte & Fast Food", 165, 8.0, 20.0, 5.5, ["1 Portion", 400]],
  ["curry-huhn-reis", "Hähnchen-Curry mit Reis", "Fertiggerichte & Fast Food", 140, 7.5, 17.0, 4.5, ["1 Portion", 450]],
  ["burrito", "Burrito", "Fertiggerichte & Fast Food", 210, 9.5, 25.0, 8.0, ["1 Burrito", 300]],
  ["kebab-box", "Pommes-Döner-Box", "Fertiggerichte & Fast Food", 240, 10.0, 22.0, 12.5, ["1 Box", 400]],
  ["flammkuchen", "Flammkuchen", "Fertiggerichte & Fast Food", 250, 7.5, 27.0, 12.5, ["1 Flammkuchen", 350]],
  ["kaesespaetzle", "Käsespätzle", "Fertiggerichte & Fast Food", 230, 10.0, 22.0, 11.0, ["1 Portion", 350]],
  ["belegtes-broetchen", "Belegtes Brötchen (Käse)", "Fertiggerichte & Fast Food", 280, 12.0, 32.0, 11.0, ["1 Stück", 110]],
  ["sandwich-huhn", "Sandwich mit Hähnchen", "Fertiggerichte & Fast Food", 220, 12.0, 25.0, 7.5, ["1 Sandwich", 180]],
  ["caesar-salad", "Caesar Salad mit Hähnchen", "Fertiggerichte & Fast Food", 140, 10.0, 5.0, 9.0, ["1 Schüssel", 300]],
  ["ofenkartoffel", "Ofenkartoffel mit Kräuterquark", "Fertiggerichte & Fast Food", 110, 4.0, 15.0, 3.5, ["1 Portion", 350]],
  ["proteinshake-fertig", "Proteinshake (Fertigdrink)", "Fertiggerichte & Fast Food", 60, 9.0, 3.5, 1.0, ["1 Flasche", 330]],

  // ---------------- Backwaren & Kuchen ----------------
  ["rosinenbroetchen", "Rosinenbrötchen", "Backwaren & Kuchen", 290, 8.0, 52.0, 5.0, ["1 Stück", 65]],
  ["laugencroissant", "Laugencroissant", "Backwaren & Kuchen", 400, 8.5, 42.0, 21.5, ["1 Stück", 70]],
  ["schokocroissant", "Schokocroissant", "Backwaren & Kuchen", 430, 7.5, 46.0, 24.0, ["1 Stück", 75]],
  ["berliner", "Berliner/Krapfen", "Backwaren & Kuchen", 340, 6.0, 48.0, 13.5, ["1 Stück", 75]],
  ["donut", "Donut (glasiert)", "Backwaren & Kuchen", 420, 5.0, 50.0, 22.0, ["1 Donut", 60]],
  ["muffin", "Muffin (Schoko)", "Backwaren & Kuchen", 410, 5.5, 50.0, 21.0, ["1 Muffin", 90]],
  ["apfelstrudel", "Apfelstrudel", "Backwaren & Kuchen", 230, 3.0, 33.0, 9.5, ["1 Stück", 150]],
  ["kaesekuchen", "Käsekuchen", "Backwaren & Kuchen", 240, 7.5, 26.0, 11.5, ["1 Stück", 120]],
  ["marmorkuchen", "Marmorkuchen", "Backwaren & Kuchen", 410, 6.0, 52.0, 19.5, ["1 Stück", 70]],
  ["obstkuchen", "Obstkuchen (Hefeteig)", "Backwaren & Kuchen", 200, 4.0, 32.0, 6.0, ["1 Stück", 120]],
  ["schwarzwaelder", "Schwarzwälder Kirschtorte", "Backwaren & Kuchen", 270, 4.0, 27.0, 16.0, ["1 Stück", 130]],
  ["waffel", "Waffel (Bäcker)", "Backwaren & Kuchen", 380, 6.0, 48.0, 18.0, ["1 Waffel", 60]],
  ["pfannkuchen", "Pfannkuchen", "Backwaren & Kuchen", 200, 7.5, 25.0, 7.5, ["1 Pfannkuchen", 100]],
  ["proteinpancakes", "Protein-Pancakes (zubereitet)", "Backwaren & Kuchen", 175, 16.0, 18.0, 4.0, ["1 Pancake", 50]],
  ["butterkekse", "Butterkekse", "Backwaren & Kuchen", 440, 7.5, 72.0, 13.0, ["1 Keks", 5]],
  ["vollkornkekse", "Vollkornkekse", "Backwaren & Kuchen", 460, 7.0, 64.0, 18.0, ["1 Keks", 10]],
  ["schokokekse", "Schokoladenkekse", "Backwaren & Kuchen", 490, 6.0, 64.0, 23.0, ["1 Keks", 12]],
  ["loeffelbiskuit", "Löffelbiskuits", "Backwaren & Kuchen", 390, 8.0, 80.0, 3.5, ["1 Stück", 6]],

  // ---------------- Snacks & Süßes ----------------
  ["gummibaerchen", "Fruchtgummi/Gummibärchen", "Snacks & Süßes", 345, 6.5, 77.0, 0.2, ["1 Handvoll", 25]],
  ["lakritz", "Lakritz", "Snacks & Süßes", 350, 3.5, 80.0, 0.5, ["1 Handvoll", 25]],
  ["schokoriegel", "Schokoriegel (Karamell)", "Snacks & Süßes", 450, 4.5, 67.0, 17.5, ["1 Riegel", 50]],
  ["nougatcreme", "Nuss-Nougat-Creme", "Snacks & Süßes", 540, 6.0, 57.0, 31.0, ["1 TL", 10]],
  ["proteincreme", "Protein-Schokocreme", "Snacks & Süßes", 470, 20.0, 18.0, 34.0, ["1 TL", 10]],
  ["weisse-schokolade", "Weiße Schokolade", "Snacks & Süßes", 550, 6.0, 58.0, 32.0, ["1 Riegel", 10]],
  ["zartbitter-85", "Zartbitterschokolade 85 %", "Snacks & Süßes", 600, 11.0, 19.0, 50.0, ["1 Riegel", 10]],
  ["pralinen", "Pralinen", "Snacks & Süßes", 520, 6.5, 52.0, 31.0, ["1 Praline", 12]],
  ["eiscreme", "Speiseeis (Sahneeis)", "Snacks & Süßes", 210, 3.5, 24.0, 11.0, ["1 Kugel", 60]],
  ["sorbet", "Sorbet", "Snacks & Süßes", 120, 0.3, 29.0, 0.1, ["1 Kugel", 60]],
  ["proteineis", "Protein-Eis", "Snacks & Süßes", 90, 8.0, 10.0, 2.5, ["1 Becher", 125]],
  ["chips", "Kartoffelchips", "Snacks & Süßes", 535, 6.0, 52.0, 33.0, ["1 Handvoll", 30]],
  ["chips-light", "Chips light/gebacken", "Snacks & Süßes", 440, 7.0, 68.0, 15.0, ["1 Handvoll", 30]],
  ["proteinchips", "Protein-Chips", "Snacks & Süßes", 390, 40.0, 30.0, 11.0, ["1 Tüte", 40]],
  ["tortillachips", "Tortilla-Chips", "Snacks & Süßes", 495, 7.0, 60.0, 24.0, ["1 Handvoll", 30]],
  ["salzstangen", "Salzstangen", "Snacks & Süßes", 385, 10.0, 76.0, 3.5, ["1 Handvoll", 25]],
  ["popcorn-suess", "Popcorn (süß)", "Snacks & Süßes", 470, 4.5, 75.0, 17.0, ["1 Handvoll", 25]],
  ["popcorn-salz", "Popcorn (gesalzen)", "Snacks & Süßes", 470, 9.0, 55.0, 23.0, ["1 Handvoll", 25]],
  ["muesliriegel", "Müsliriegel", "Snacks & Süßes", 420, 6.0, 64.0, 15.0, ["1 Riegel", 25]],
  ["fruchtschnitte", "Fruchtschnitte", "Snacks & Süßes", 340, 3.0, 75.0, 2.0, ["1 Riegel", 30]],
  ["proteinwaffel", "Protein-Waffel", "Snacks & Süßes", 480, 30.0, 35.0, 25.0, ["1 Waffel", 40]],
  ["proteincookie", "Protein-Cookie", "Snacks & Süßes", 400, 25.0, 40.0, 15.0, ["1 Cookie", 75]],
  ["reiswaffel-joghurt", "Reiswaffel mit Joghurtüberzug", "Snacks & Süßes", 490, 7.0, 66.0, 22.0, ["1 Waffel", 17]],
  ["nutella-toast", "Toast mit Nuss-Nougat-Creme", "Snacks & Süßes", 400, 7.0, 54.0, 17.0, ["1 Toast", 45]],
  ["dattel-kugel", "Energy Balls (Datteln/Nüsse)", "Snacks & Süßes", 420, 9.0, 52.0, 19.0, ["1 Kugel", 20]],
  ["agavendicksaft", "Agavendicksaft", "Snacks & Süßes", 310, 0.1, 76.0, 0.0, ["1 EL", 15]],
  ["puderzucker", "Puderzucker", "Snacks & Süßes", 400, 0.0, 100.0, 0.0, ["1 EL", 10]],
  ["rohrzucker", "Rohrzucker", "Snacks & Süßes", 390, 0.0, 98.0, 0.0, ["1 TL", 5]],

  // ---------------- Supplements ----------------
  ["whey-isolat", "Whey Isolat (Pulver)", "Supplements", 370, 88.0, 2.0, 1.0, ["1 Scoop", 30]],
  ["mehrkomponenten", "Mehrkomponenten-Protein (Pulver)", "Supplements", 370, 75.0, 8.0, 4.0, ["1 Scoop", 30]],
  ["erbsenprotein", "Erbsenprotein (Pulver)", "Supplements", 380, 80.0, 3.0, 6.5, ["1 Scoop", 30]],
  ["clear-whey", "Clear Whey (Pulver)", "Supplements", 360, 85.0, 3.0, 0.5, ["1 Scoop", 25]],
  ["weight-gainer", "Weight Gainer (Pulver)", "Supplements", 390, 20.0, 70.0, 3.0, ["1 Portion", 100]],
  ["instant-oats", "Instant Oats (Pulver)", "Supplements", 380, 13.0, 63.0, 7.0, ["1 Portion", 50]],
  ["cyclic-dextrin", "Cyclic Dextrin", "Supplements", 380, 0.0, 95.0, 0.0, ["1 Portion", 30]],
  ["eaa", "EAA/BCAA (Pulver)", "Supplements", 200, 45.0, 3.0, 0.0, ["1 Portion", 10]],
  ["pre-workout", "Pre-Workout (Pulver)", "Supplements", 50, 0.0, 10.0, 0.0, ["1 Portion", 10]],
  ["kollagen", "Kollagenpulver", "Supplements", 360, 90.0, 0.0, 0.0, ["1 Portion", 10]],
  ["omega3", "Omega-3-Kapseln", "Supplements", 900, 0.0, 0.0, 100.0, ["1 Kapsel", 1]],
  ["isotonisch", "Isotonisches Getränk", "Supplements", 25, 0.0, 6.0, 0.0, ["1 Flasche", 500]],

  // ---------------- Getränke ----------------
  ["mineralwasser", "Mineralwasser", "Getränke", 0, 0.0, 0.0, 0.0, ["1 Flasche", 500]],
  ["tee", "Tee (ungesüßt)", "Getränke", 1, 0.0, 0.2, 0.0, ["1 Tasse", 250]],
  ["espresso", "Espresso", "Getränke", 2, 0.1, 0.0, 0.2, ["1 Tasse", 30]],
  ["cappuccino", "Cappuccino (Vollmilch)", "Getränke", 35, 2.0, 2.8, 1.8, ["1 Tasse", 200]],
  ["latte-macchiato", "Latte Macchiato (Vollmilch)", "Getränke", 45, 2.5, 3.5, 2.3, ["1 Glas", 300]],
  ["kaffee-hafer", "Kaffee mit Haferdrink", "Getränke", 25, 0.3, 3.5, 0.8, ["1 Tasse", 250]],
  ["apfelsaft", "Apfelsaft", "Getränke", 46, 0.1, 11.0, 0.1, ["1 Glas", 250]],
  ["multivitaminsaft", "Multivitaminsaft", "Getränke", 50, 0.4, 11.5, 0.1, ["1 Glas", 250]],
  ["kokoswasser", "Kokoswasser", "Getränke", 20, 0.2, 4.5, 0.1, ["1 Packung", 330]],
  ["limonade", "Limonade", "Getränke", 40, 0.0, 10.0, 0.0, ["1 Dose", 330]],
  ["limo-zero", "Limonade zuckerfrei", "Getränke", 1, 0.0, 0.0, 0.0, ["1 Dose", 330]],
  ["eistee", "Eistee", "Getränke", 30, 0.0, 7.5, 0.0, ["1 Glas", 330]],
  ["energydrink", "Energy Drink", "Getränke", 45, 0.0, 11.0, 0.0, ["1 Dose", 250]],
  ["energydrink-zero", "Energy Drink zuckerfrei", "Getränke", 3, 0.0, 0.5, 0.0, ["1 Dose", 250]],
  ["bier", "Bier (Pils)", "Getränke", 42, 0.5, 3.0, 0.0, ["1 Flasche", 500]],
  ["bier-alkoholfrei", "Bier alkoholfrei", "Getränke", 25, 0.3, 5.5, 0.0, ["1 Flasche", 500]],
  ["radler", "Radler", "Getränke", 40, 0.3, 6.5, 0.0, ["1 Flasche", 500]],
  ["weizen", "Weizenbier", "Getränke", 45, 0.5, 3.5, 0.0, ["1 Flasche", 500]],
  ["wein-rot", "Rotwein", "Getränke", 70, 0.1, 2.5, 0.0, ["1 Glas", 200]],
  ["wein-weiss", "Weißwein", "Getränke", 70, 0.1, 2.5, 0.0, ["1 Glas", 200]],
  ["reisdrink", "Reisdrink", "Getränke", 50, 0.1, 10.0, 1.0, ["1 Glas", 250]],
];

export const FOOD_LIBRARY = [...RAW, ...RAW2].map(([id, name, category, kcal, protein, carbs, fat, portion]) => ({
  id,
  name,
  category,
  per100: { kcal, protein, carbs, fat },
  portion: portion ? { label: portion[0], grams: portion[1] } : null,
}));

// Weitere übliche Schreibweisen (für die Zuordnung importierter Pläne)
const ALIASES = {
  erdnussmus: ["erdnussbutter", "peanut butter"],
  magerquark: ["quark", "quark mager"],
  "basmati-roh": ["basmati", "basmati reis", "basmatireis"],
  ei: ["eier", "egg", "eggs"],
  whey: ["whey", "proteinpulver", "eiweisspulver", "protein shake", "proteinshake"],
  "haehnchenbrust": ["haehnchen", "huhn", "chicken", "haehnchenbrustfilet", "haehnchenfilet"],
  "putenbrust": ["pute", "putenfilet", "putenbrustfilet", "truthahn", "truthahnbrust"],
  putenhack: ["gehacktes truthahn", "truthahnhack", "truthahn hack", "pute hack", "gehacktes pute"],
  "milchreis-fertig": ["reispudding", "milchreis"],
  "huettenkaese-honig": ["koerniger frischkaese mit honig", "huettenkaese mit honig"],
  "suesskartoffel-hack-pfanne": ["suesskartoffel mit gehacktem", "suesskartoffeln mit hack", "suesskartoffel hack"],
  haehnchenbrot: ["haehnchenbrust auf brot", "haehnchen brot"],
  mozzarella: ["morzarella", "mozarella"],
  tomate: ["tomaten", "frische tomaten"],
  lachs: ["lachsfilet"],
  "reis-roh": ["reis"],
  "nudeln-roh": ["nudeln", "pasta", "spaghetti"],
  "haferflocken": ["hafer", "oats"],
  "olivenoel": ["oel", "olivenoel"],
  "joghurt-15": ["joghurt"],
  "skyr": ["skyr"],
  "huettenkaese": ["koerniger frischkaese"],
  "beeren-tk": ["beeren", "tk beeren", "gefrorene beeren", "tiefkuehlbeeren"],
};
// Vorausgewählte Favoriten (Liste von Fabian, 2026-11-30); jede:r kann eigene Favoriten setzen
export const DEFAULT_FAVORITES = [
  "reis-roh", "basmati-roh", "nudeln-roh", "vollkornnudeln-roh", "haehnchenbrust", "putenhack", "suesskartoffel",
  "suesskartoffel-hack-pfanne", "haferflocken", "milchreis-fertig", "beeren-tk", "skyr", "tofu", "feta", "tomate",
  "mozzarella", "ei", "avocado", "haehnchenbrot", "huettenkaese-honig", "reiswaffeln", "brokkoli", "paprika", "zucchini",
];

const aliasIndex = new Map();
for (const [id, list] of Object.entries(ALIASES)) for (const a of list) aliasIndex.set(a, id);

const byId = new Map(FOOD_LIBRARY.map((f) => [f.id, f]));
export const getFood = (id) => byId.get(id) || null;

export function normalizeFoodName(s) {
  return String(s || "")
    .toLowerCase()
    .replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Freien Namen aus einem importierten Plan einem Lebensmittel zuordnen
export function findFood(name) {
  const q = normalizeFoodName(name);
  if (!q) return null;
  if (aliasIndex.has(q)) return byId.get(aliasIndex.get(q));
  let best = null;
  let bestScore = 0;
  const qt = q.split(" ");
  for (const f of FOOD_LIBRARY) {
    const n = normalizeFoodName(f.name);
    if (n === q || f.id === q.replace(/ /g, "-")) return f;
    const nt = n.split(" ");
    let hit = 0;
    for (const w of qt) if (w.length > 2 && nt.some((x) => x.startsWith(w) || w.startsWith(x))) hit++;
    const score = hit / Math.max(qt.length, nt.length);
    if (score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return bestScore >= 0.5 ? best : null;
}

export function searchFoods(query, category) {
  const q = normalizeFoodName(query).split(" ").filter(Boolean);
  return FOOD_LIBRARY.filter((f) => {
    if (category && f.category !== category) return false;
    if (!q.length) return true;
    const hay = normalizeFoodName(f.name + " " + f.category);
    return q.every((w) => hay.includes(w));
  });
}

// Gramm-Menge aus Mengenangabe + Einheit (g, ml, Stück/Portion, EL, TL)
export function gramsFor(amount, unit, food) {
  const a = Number(amount) || 0;
  const u = normalizeFoodName(unit || "g");
  if (!u || u === "g" || u === "gramm" || u === "ml") return a;
  if (u === "kg" || u === "l") return a * 1000;
  if (u === "el") return a * (food?.portion?.label?.includes("EL") ? food.portion.grams : 15);
  if (u === "tl") return a * (food?.portion?.label?.includes("TL") ? food.portion.grams : 5);
  // Stück / Portion / Scheibe / Scoop … → Portionsgröße aus der Datenbank
  return a * (food?.portion?.grams || 100);
}

export function nutrientsFor(food, grams) {
  const k = (grams || 0) / 100;
  return {
    kcal: food.per100.kcal * k,
    protein: food.per100.protein * k,
    carbs: food.per100.carbs * k,
    fat: food.per100.fat * k,
  };
}
