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

export const FOOD_LIBRARY = RAW.map(([id, name, category, kcal, protein, carbs, fat, portion]) => ({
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
  "putenbrust": ["pute", "putenfilet", "putenbrustfilet"],
  lachs: ["lachsfilet"],
  "reis-roh": ["reis"],
  "nudeln-roh": ["nudeln", "pasta", "spaghetti"],
  "haferflocken": ["hafer", "oats"],
  "olivenoel": ["oel", "olivenoel"],
  "joghurt-15": ["joghurt"],
  "skyr": ["skyr"],
  "huettenkaese": ["koerniger frischkaese"],
  "beeren-tk": ["beeren", "tk beeren"],
};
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
