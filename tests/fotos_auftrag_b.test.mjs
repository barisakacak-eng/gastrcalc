// 01.01.2027 (Freigabe Baris): 74 der 80 Fotos aus Sanjis Bildauftrag Design B sind eingeschaltet. Dieser Test hält fest, wo sie erscheinen – und wo nicht.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FOTOS } from "../js/data/fotos.js";
import { fotoName, wareBildQuelle } from "../js/bilder.js";
import { VORLAGEN, KATALOG } from "../js/data/katalog.js";
import { rezeptBauen, BEREICH_JE_FAMILIE } from "../js/rezept_baukasten.js";
import { fotoSlug } from "../js/util.js";

const da = (n) => fs.existsSync(new URL(`../foto/${n}.webp`, import.meta.url));
const gericht = (name, klasse = "haupt") => fotoName({ name, klasse, rezeptFamilie: klasse === "getraenk" ? "" : rezeptBauen(name)?.familie || "" });
const ware = (name, gruppe = "teig") => wareBildQuelle({ name, gruppe }).foto || null;

test("Jedes eingetragene Foto liegt als Datei vor; die sechs bewusst nicht eingeschalteten sind nicht eingetragen", () => {
  assert.equal(FOTOS.size, 283);
  for (const n of FOTOS) assert.ok(da(n), n);
  for (const n of ["bereich-beilagen", "bereich-eis", "bereich-salat", "r-doenerspiess-kalb-pute", "r-basmatireis", "r-langkornreis"]) { assert.ok(da(n), n + " liegt weiter im Ordner"); assert.ok(!FOTOS.has(n), n); }
  for (const alt of ["g-doener-kebab", "g-doener-salat", "g-brot", "bereich-fingerfood", "bereich-kuchen", "bereich-suppe", "bereich-bar", "gruppe-fisch", "gruppe-suess", "r-kidneybohnen", "s-brot"]) assert.ok(!da(alt), alt + " wurde umbenannt");
});

test("Kein neues Foto heißt wie eine Rezept-Familie mit anderem Inhalt („… im Brot“ zeigt keinen Brotlaib)", () => {
  assert.ok(!FOTOS.has("g-brot")); assert.equal(gericht("Sucuk im Brot"), "g-sucuk"); assert.notEqual(gericht("Halloumi im Brot"), "g-brotlaib"); assert.equal(gericht("Brot"), "g-brotlaib");
  assert.ok(Object.keys(BEREICH_JE_FAMILIE).length > 20);
});

test("Vorlagen mit eigenem Foto zeigen es", () => {
  const eigen = ["Pizza Margherita", "Pizza Salami", "Spaghetti Bolognese", "Penne Arrabiata", "Currywurst mit Pommes", "Schnitzel mit Pommes", "Chicken Nuggets (6 Stück)", "Käsekuchen (Stück)", "Schokoladenkuchen (Stück)",
    "Muffin", "Tiramisu (Portion)", "Gemischter Salat klein", "Griechischer Salat", "Thunfischsalat", "Tomatensuppe", "Hähnchenbrust mit Gemüse", "Pommes frites (Beilage)", "Reis (Beilage)", "Gemischtes Gemüse", "Hähnchenspieß mit Dip",
    "Dürüm Döner", "Aperol Spritz", "Gin Tonic", "Mojito", "Cappuccino", "Filterkaffee", "Tee", "Cola 0,33 l", "Mineralwasser 0,25 l", "Orangensaft 0,2 l", "Hausgemachte Limonade 0,4 l"];
  const alle = new Set(Object.values(VORLAGEN).flat().map((v) => v.name));
  for (const n of eigen) { assert.ok(alle.has(n), n + " ist eine Vorlage"); assert.equal(gericht(n), "g-" + fotoSlug(n), n); }
  assert.equal(gericht("Döner Kebab"), "g-doener", "Döner im Brot bleibt das Brot-Motiv");
});

test("Verwandte Namen bekommen das passende Foto, Fremdes nicht", () => {
  const soll = { "Falafel-Dürüm": "g-falafel-wrap", "Falafel Box": "g-falafel-box", "Hähnchenspieß": "g-haehnchenspiess-mit-dip", "Tavuk Şiş": "g-haehnchenspiess-mit-dip", "Souvlaki": "g-haehnchenspiess-mit-dip",
    "Linsensuppe": "g-linsensuppe", "Mercimek Çorbası": "g-linsensuppe", "Baklava": "g-baklava", "Onion Rings": "g-zwiebelringe", "Zwiebelringe": "g-zwiebelringe", "Backfisch": "g-backfisch", "Cheesecake": "g-kaesekuchen-stueck",
    "Brownie": "g-schokotorte", "Spaghetti Napoli": "g-spaghetti-bolognese", "Nudeln Bolognese": "g-spaghetti-bolognese", "Pizza Sucuk": "g-pizza-salami", "Bauernsalat": "g-griechischer-salat", "Salatteller": "g-salatteller",
    "Bohnensalat": "g-bohnensalat", "Mozzarella Sticks": "r-mozzarella-sticks-tk" };
  for (const [n, f] of Object.entries(soll)) assert.equal(gericht(n), f, n);
  // nicht: Eis, Gebäck, Gyros, Pizza mit Belag-Wort
  assert.equal(gericht("Spaghettieis"), "g-eis"); assert.notEqual(gericht("Spritzgebäck"), "g-aperol-spritz"); assert.notEqual(gericht("Griechisches Gyros"), "g-griechischer-salat");
  assert.equal(gericht("Pizza Bolognese"), "g-pizza"); assert.equal(gericht("Salat mit Hähnchenbrust"), "g-salat"); assert.notEqual(gericht("Ginger Ale", "getraenk"), "g-gin-tonic");
  // Getränke
  assert.equal(gericht("Cuba Libre", "getraenk"), "g-cocktail"); assert.equal(gericht("Whisky Sour", "getraenk"), "g-cocktail"); assert.equal(gericht("Hugo", "getraenk"), "g-mojito");
  assert.equal(gericht("Sprite 0,33", "getraenk"), "d-sprite-0-2-l"); assert.equal(gericht("Zitronenlimonade", "getraenk"), "g-hausgemachte-limonade-0-4-l"); assert.equal(gericht("Fanta", "getraenk"), "d-fanta-0-2-l");
  for (const n of ["Glas Rotwein 0,2 l", "Prosecco 0,1 l", "Pils", "Wasser"]) assert.doesNotMatch(String(gericht(n, "getraenk")), /cocktail|aperol|mojito|gin/, n);
});

test("Waren: Einzelbild je Artikel, passende Sauce, passendes Brot", () => {
  const artikel = new Set(Object.values(KATALOG).flatMap((k) => k.produkte.map((p) => p.n)));
  for (const n of ["Baguette", "Bandnudeln", "Brötchen", "Bulgur", "Couscous", "Currysauce", "Dönerbrot / Fladen", "Dürüm-Wrap", "Falafelbällchen", "Frikadelle", "Garnelen", "Gyrosfleisch", "Hähnchen-Nuggets", "Hähnchenbrust",
    "Hirtenkäse / Feta", "Joghurtsauce", "Kichererbsen", "Kräutersauce", "Mini-Frikadellen", "Möhren", "Mozzarella-Sticks TK", "Penne", "Peperoni eingelegt", "Pizzakäse gerieben", "Pizzasoße", "Putenstreifen", "Scharfe Sauce",
    "Schweinegeschnetzeltes", "Weizenwraps"]) { assert.ok(artikel.has(n), n + " steht im Katalog"); assert.equal(ware(n), "r-" + fotoSlug(n), n); }
  assert.match(ware("Dönerspieß Kalb/Pute", "fleisch"), /^r-(doener|haehnchen)spiess$/, "weiter ein echter Spieß, nicht das geschnittene Fleisch");
  assert.equal(ware("Basmatireis"), "r-reis"); assert.equal(ware("Langkornreis"), "r-reis"); assert.equal(ware("Kidneybohnen", "gemuese"), null, "kein Bohnensalat-Foto für die Dose Bohnen");
  assert.equal(ware("Kräuter-Joghurt-Sauce", "sauce"), "r-kraeutersauce"); assert.equal(ware("Tomatensauce", "sauce"), "r-pizzasosse"); assert.equal(ware("Cacık", "sauce"), "r-joghurtsauce");
  assert.equal(ware("Knoblauchsauce", "sauce"), "r-knoblauchsauce"); assert.equal(ware("Pita-Brot"), "r-pita-tasche"); assert.equal(ware("Fladenbrot"), "r-fladenbrot");
  assert.equal(ware("Feiner Bulgur"), "r-bulgur"); assert.equal(ware("Tagliatelle"), "r-bandnudeln"); assert.equal(ware("Sprite 0,33 l", "getraenk"), "d-sprite-0-2-l"); assert.equal(ware("Cola 0,33 l", "getraenk"), "d-cola");
});
