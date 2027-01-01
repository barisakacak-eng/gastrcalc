// Runde 01.01.2027: Korrekturen, die ohne Baris gingen (Kartenlesung, Bildzuordnung, Regelwerk, kleine Schutzstellen).
import test from "node:test";
import assert from "node:assert/strict";
import { gleichesGericht, positionenAusText } from "../js/karte_lesen.js";

test("Kartenlesung: dieselbe Zeile mit einem Lesefehler zählt als Duplikat – verschiedene Gerichte bleiben getrennt", () => {
  const g = (a, pa, b, pb) => gleichesGericht({ name: a, preis: pa }, { name: b, preis: pb });
  // Duplikate
  assert.ok(g("Lahmacun", 5, "Lahmacum", 5)); assert.ok(g("Döner Teller", 9.5, "DönerTeller", 9.5)); assert.ok(g("Pizza Margherita", 8, "Pizza Margerita", 8)); assert.ok(g("Pizza Diavolo", 9, "Pizza Diavola", 9));
  for (const [x, y] of [["Pizza Pollo", "Pizza Polpo"], ["Pizza Pesto", "Pizza Pasto"], ["Nudeln Bacon", "Nudeln Baron"], ["Pizza Verona", "Pizza Venona"], ["Pizza Tonno", "Pizza Tonna"]]) assert.ok(!g(x, 8, y, 8), `${x} / ${y}: kurze Wörter bleiben zwei Gerichte (Gegenprüfung)`);
  assert.ok(g("Hähnchen Döner", 7.5, "Hähnchen  Döner", 7.5)); assert.ok(g("Döner Kebab", 7, "Doner Kebab", 7));
  // keine Duplikate
  assert.ok(!g("Sparmenü A", 9, "Sparmenü B", 9), "ein einzelner Buchstabe als Wort ist ein anderes Gericht");
  assert.ok(!g("Menü 12", 9, "Menü 13", 9)); assert.ok(!g("Cola 0,33", 2.5, "Cola 0,5", 2.5));
  assert.ok(!g("Lahmacun", 5, "Lahmacum", 5.5), "anderer Preis: beide behalten, der Chef prüft");
  assert.ok(!g("Hähnchen Döner", 7.5, "Hähnchen Dürüm", 7.5)); assert.ok(!g("Fanta", 2.5, "Santa", 2.5), "anderer Anfangsbuchstabe = anderes Wort"); assert.ok(!g("Rinder Döner", 8, "Kinder Döner", 8)); assert.ok(!g("Pide Käse", 7, "Pita Käse", 7), "kurze Wörter nie zusammenlegen");
  assert.ok(!g("Pizza Salami", 8, "Pizza Tonno", 8)); assert.ok(!g("Lahmacun", null, "Lahmacum", null), "ohne Preis nur bei gleichem Namen");
  assert.ok(g("Ayran", null, "Ayran", null));
});

test("Kartenlesung: positionenAusText legt fast gleiche Zeilen zusammen und lässt echte Nachbarn stehen", () => {
  const pos = positionenAusText(["Lahmacun 5,00", "Lahmacum 5,00", "Pizza Salami 9,00", "Pizza Tonno 9,00", "Döner Teller 9,50", "Döner Teller 9,50"].join("\n"));
  const namen = pos.map((p) => p.name);
  assert.equal(namen.filter((n) => /lahmac/i.test(n)).length, 1, namen.join(" | "));
  assert.equal(namen.filter((n) => /pizza/i.test(n)).length, 2, namen.join(" | "));
  assert.equal(namen.filter((n) => /teller/i.test(n)).length, 1, namen.join(" | "));
});

// ---------- Bildzuordnung (Bestandsaufnahme 01.01.2027) ----------
import { fotoName } from "../js/bilder.js";
import { rezeptBauen } from "../js/rezept_baukasten.js";
import { gerichtEigenAnlegen } from "../js/karte_daten.js";
import { leererBetrieb } from "../js/store.js";
const foto = (name, klasse = "haupt") => fotoName({ name, klasse, rezeptFamilie: klasse === "getraenk" ? "" : rezeptBauen(name)?.familie || "" });

test("Bildzuordnung Getränke: Kaffee und Bier haben ihr eigenes Foto, Fanta keine Cola-Dose, Orangensaft kein Limo-Bild", () => {
  for (const n of ["Espresso", "Heiße Schokolade", "Kaffee Crema"]) assert.equal(foto(n, "getraenk"), "g-kaffee", n);
  assert.equal(foto("Cappuccino", "getraenk"), "g-cappuccino"); assert.equal(foto("Latte Macchiato", "getraenk"), "g-cappuccino"); assert.equal(foto("Filterkaffee", "getraenk"), "g-filterkaffee"); // seit 01.01.2027 eigene Fotos
  for (const n of ["Pils 0,5", "Radler", "Helles Bier"]) assert.equal(foto(n, "getraenk"), "g-bier", n);
  assert.equal(foto("Fanta Orange", "getraenk"), "d-fanta-0-2-l"); assert.equal(foto("Cola 0,33", "getraenk"), "d-cola");
  assert.equal(foto("Sprite", "getraenk"), "d-gazoz"); assert.equal(foto("Uludağ Gazozu", "getraenk"), "d-gazoz"); assert.equal(foto("Uludağ Gazoz", "getraenk"), "d-gazoz");
  assert.equal(foto("Orangensaft 0,2 l", "getraenk"), "g-orangensaft-0-2-l"); assert.equal(foto("Orangensaft groß", "getraenk"), "g-orangensaft-0-2-l"); assert.equal(foto("Apfelschorle", "getraenk"), "d-apfelschorle"); assert.equal(foto("Apfelsaft", "getraenk"), "d-saft");
  assert.equal(foto("Eistee Pfirsich", "getraenk"), "d-eistee"); assert.equal(foto("Tee", "getraenk"), "g-tee"); assert.equal(foto("Türkischer Tee", "getraenk"), "d-tee"); assert.equal(foto("Ayran", "getraenk"), "g-ayran");
  for (const n of ["Espresso", "Pils", "Fanta", "Rotwein", "Wasser"]) assert.doesNotMatch(String(foto(n, "getraenk")), /doener|pizza|burger|pommes/, n + ": Getränk nie mit Gerichtfoto");
});

test("Bildzuordnung Gerichte: der Name schlägt die Rezept-Familie, wo die Familie ein falsches Bild gab", () => {
  assert.equal(foto("Köfte Teller"), "g-koefte"); assert.equal(foto("Kebab Spieß"), "g-adana"); assert.equal(foto("Adana-Spieß"), "g-adana");
  assert.equal(foto("Calzone"), "g-pizza"); assert.equal(foto("Spaghettieis", "kleinigkeit"), "g-eis");
  assert.equal(foto("Wiener Schnitzel mit Pommes"), "g-fleischgericht"); assert.equal(foto("Schnitzel mit Pommes"), "g-schnitzel-mit-pommes");
  assert.equal(foto("Frikadelle im Brötchen"), "g-koefte"); assert.equal(foto("Frühstücksteller klein", "kleinigkeit"), "g-fruehstueck");
  assert.equal(foto("Crispy Chicken Burger"), "g-burger");
  // Hähnchen- und Käsespieß: lieber kein Foto (Symbol) als der Hackspieß
  assert.notEqual(foto("Hähnchenspieß mit Dip"), "g-adana"); assert.notEqual(foto("Käsespieß"), "g-adana");
  // unverändert richtig
  assert.equal(foto("Dönerteller"), "g-doener-teller"); assert.equal(foto("Döner Kebab"), "g-doener"); assert.equal(foto("Bratwurst im Brötchen"), "g-wurst");
  assert.equal(foto("Currywurst mit Pommes"), "g-currywurst-mit-pommes"); assert.equal(foto("Currywurst"), "g-currywurst"); assert.equal(foto("Gebratener Reis mit Ei"), "g-asia-reis");
  assert.equal(foto("Pommes groß", "kleinigkeit"), "g-pommes-gross"); assert.equal(foto("Pommes klein", "kleinigkeit"), "g-pommes");
});

test("Eigenes Gericht: Orangensaft, Apfelschorle und Uludağ sind Getränke; Teller, Ayran und Pommes bleiben, was sie waren", () => {
  const k = (n) => { const s = leererBetrieb(); gerichtEigenAnlegen(s, n); return s.gerichte.at(-1).klasse; };
  for (const n of ["Orangensaft 3,00", "Apfelschorle 3,50", "Uludağ 2,50", "Gazoz 2,50", "Cola 2,50", "Tee 1,50", "Espresso 2,00"]) assert.equal(k(n), "getraenk", n);
  assert.equal(k("Dönerteller 9,50"), "haupt"); assert.equal(k("Ayran 2,00"), "kleinigkeit"); assert.equal(k("Pommes 3,50"), "kleinigkeit"); assert.equal(k("Tellergericht 8,00"), "haupt");
});

// ---------- zweite Hälfte der Runde: Texte, Schutzstellen, Müll-Reihenfolge, Ordner-Pfeile ----------
import { mock } from "node:test";
import { nettoVonBrutto, aufteilen } from "../js/geld.js";
import { haeufigsteMuell } from "../js/muell.js";
import { HM_HINWEISE } from "../js/hinweis_motor.js";
import de from "../js/lang/de.js";
import { SPRACHEN } from "../js/i18n.js";

test("Geld: ein Steuersatz von −100 % oder Unsinn teilt nie durch null", () => {
  for (const satz of [-1, -2, NaN, Infinity, "abc", null, undefined]) assert.equal(nettoVonBrutto(119, satz), 119, String(satz));
  assert.ok(Math.abs(nettoVonBrutto(119, 0.19) - 100) < 1e-9); assert.ok(Math.abs(nettoVonBrutto(107, 0.07) - 100) < 1e-9);
  assert.deepEqual(aufteilen(11900, -1), { netto: 11900, ust: 0 });
});

test("Müll-Kacheln: im Döner-Laden ohne Karte steht Brot vor Pizzateig", () => {
  const s = leererBetrieb(); s.betrieb.kuechen = ["doener"]; s.gerichte = [];
  s.artikel = ["Pizzateig", "Pide-Teig", "Lahmacun-Teig", "Dönerbrot / Fladen", "Knoblauchsauce"].map((name) => ({ name, einheit: "g", gruppe: "vorprodukt" }));
  const namen = haeufigsteMuell(s, { mischen: true, datum: "2027-01-01" }).map((x) => x.name);
  assert.deepEqual(namen.slice(0, 2), ["Dönerbrot / Fladen", "Knoblauchsauce"]); assert.equal(namen.length, 5);
  assert.deepEqual(haeufigsteMuell(s, { datum: "2027-01-01", max: 10000 }).filter((x) => x.typ === "artikel").slice(0, 2).map((x) => x.name), ["Dönerbrot / Fladen", "Knoblauchsauce"], "auch die Kacheln im Reiter „Ware“");
  s.betrieb.kuechen = ["pizza"]; // andere Küche: Reihenfolge wie angelegt
  assert.equal(haeufigsteMuell({ ...s, _takt: undefined }, { mischen: true, datum: "2027-01-02" }).map((x) => x.name)[0], "Pizzateig");
});

test("Texte: Minijob-Karte sagt „nah“, Wochentags-Satz nennt keine festen Tage, Einzahl stimmt", async () => {
  assert.equal(HM_HINWEISE.find((h) => h.id === "hm_midijob").titel, "Nah an der Minijob-Grenze");
  for (const c of SPRACHEN) { const L = (await import(`../js/lang/${c}.js`)).default; const w = L.bestand.wochentage; assert.equal(typeof w, "string", c); assert.ok(w.includes("4") || w.includes("۴"), c); }
  assert.ok(!/Freitag|Samstag/.test(de.bestand.wochentage));
  const alle = []; const lauf = (o) => { for (const v of Object.values(o)) { if (typeof v === "function") alle.push(v); else if (v && typeof v === "object") lauf(v); } }; lauf(de);
  const eins = alle.map((f) => { try { return f(1); } catch { return ""; } }).filter((x) => typeof x === "string" && !/Warenwert|verbrauchen|Verbrauchsdatum/.test(x)); // die drei „mehrere“-Sätze kommen nur ab 2 Waren (js/haltbar.js)
  for (const falsch of ["1 Waren", "1 Rezepte ", "1 verkaufte Stück"]) assert.deepEqual(eins.filter((x) => x.includes(falsch)), [], falsch);
  // Einzahl überall (40 Sätze am 01.01.2027 nachgezogen): nach „1 “ darf keine Mehrzahl stehen
  const MEHRZAHL = /(?:^|[^\d.,])1 (?:neue |verkauften )?(Gerichte|Tage|Tagen|Monate|Einträge|Zutaten|Messungen|Fotos|Zeilen|Quellen|Richtpreise|Preise|Portionen|Aufgaben|Reinigungsaufgaben|Minuten|Stunden|Punkte)\b/;
  const eins3 = alle.map((f) => { try { return f(1, 1, 1); } catch { return ""; } }).filter((x) => typeof x === "string");
  assert.deepEqual([...eins, ...eins3].filter((x) => MEHRZAHL.test(x) && !/ von 1 /.test(x)), []);
});

test("Ordner: der Pfeil vor/zurück geht nie in die Zukunft (Monat beim Buchhalter, Jahr beim Steuerberater)", async () => {
  mock.timers.enable({ apis: ["Date"], now: new Date("2027-01-15T11:00:00Z") });
  try {
    const { ordnerAktion } = await import("../js/screens/ordner.js");
    const s = leererBetrieb(); s.angelegt = "2026-11-01T10:00:00.000Z"; const el = (w) => ({ dataset: { wert: String(w) } });
    assert.equal(await ordnerAktion("ordner-monat", el(1), s, "ordner-buch"), true, "Vormonat → laufender Monat");
    assert.equal(await ordnerAktion("ordner-monat", el(1), s, "ordner-buch"), false, "weiter als heute geht nicht");
    assert.equal(await ordnerAktion("ordner-monat", el(-1), s, "ordner-buch"), true);
    assert.equal(await ordnerAktion("ordner-monat", el(1), s, "ordner-steuer"), true, "Januar: Start im Vorjahr, ein Jahr vor geht");
    assert.equal(await ordnerAktion("ordner-monat", el(1), s, "ordner-steuer"), false, "über das laufende Jahr hinaus geht nicht");
  } finally { mock.timers.reset(); }
});

test("Bildzuordnung: Suppe, Sucuk und Lasagne behalten ihre Regel (ein Kommentar mitten in der Zeile hatte sie abgeschaltet)", async () => {
  const { fotoName } = await import("../js/bilder.js");
  const f = (name, klasse = "haupt") => fotoName({ name, klasse });
  assert.equal(f("Linsensuppe"), "g-linsensuppe"); assert.equal(f("Hühnersuppe"), "g-suppe"); assert.equal(f("Sucuk im Brot"), "g-sucuk"); assert.equal(f("Lasagne"), "g-lasagne");
  assert.equal(f("Tantuni"), "g-duerum"); assert.equal(f("Hot Dog"), "g-wurst"); assert.equal(f("Belegtes Brötchen"), "g-fruehstueck");
  assert.equal(f("Fischbrötchen"), null, "kein passendes Foto → Symbol, kein falsches Bild");
  // kein „//“-Kommentar mitten in einer Regelzeile (schaltet alles dahinter ab)
  const fs = await import("node:fs"); const q = fs.readFileSync(new URL("../js/bilder.js", import.meta.url), "utf8");
  for (const z of q.split("\n")) if (/^const (NAME_FOTO|VOR_FAMILIE)|^\s+\[\//.test(z)) assert.ok(!/\],? \/\/ .*\[\//.test(z), z.slice(0, 80));
});

test("Zeki: geht er nach der Führung gerade ab, startet kein zweiter Auftritt – und der Abgang endet beim ersten Tipp", async () => {
  const { introStarten, INTRO_SCHLUESSEL } = await import("../js/intro.js");
  const merk = new Map(); const sp = { getItem: (k) => merk.get(k) ?? null, setItem: (k, v) => merk.set(k, v) };
  const doc = { defaultView: { matchMedia: () => ({ matches: false }), sessionStorage: sp }, querySelector: (s) => (s === ".rg-abgang" ? {} : null) };
  assert.equal(introStarten(doc, { speicher: sp }), false); assert.equal(merk.get(INTRO_SCHLUESSEL), "1", "für diesen App-Start gemerkt");
  const fs = await import("node:fs"); const q = fs.readFileSync(new URL("../js/zeki_figur.js", import.meta.url), "utf8");
  const ab = q.slice(q.indexOf("export function zekiAbgang")); const fn = ab.slice(0, ab.indexOf("\n}\n"));
  assert.match(fn, /addEventListener\?\.\("pointerdown", ende, true\)/); assert.match(fn, /removeEventListener\?\.\("pointerdown", ende, true\)/); assert.match(fn, /lauf\.fertig\.then\(ende\)/);
});

test("Gegenprüfung: Speisen mit Saft, Espresso, Uludağ im Namen bleiben Speisen; Belag-Wörter auf Pizza, Pide, Burger ändern das Foto nicht", async () => {
  const { fotoName } = await import("../js/bilder.js");
  const an = (n) => { const s = leererBetrieb(); return gerichtEigenAnlegen(s, n + " 7,00"); };
  for (const n of ["Saftiges Steak", "Saftiger Burger", "Saftbraten", "Hähnchen saftig", "Saftschinken Pizza", "Baguette mit Saftschinken", "Espresso-Kuchen", "Espressotorte", "Macchiato-Torte", "Cappuccino-Torte",
    "Tiramisu mit Espresso", "Espresso Panna Cotta", "Kirschsaftkuchen", "Limonadenhuhn", "Gazozlu Tavuk", "Uludağ Kebab", "Uludağ Teller", "Pizza Uludag"]) {
    const g = an(n); assert.notEqual(g.klasse, "getraenk", n); assert.ok(!/^d-|getraenk/.test(fotoName(g) || ""), `${n}: kein Getränkefoto (${fotoName(g)})`);
  }
  for (const n of ["Orangensaft", "Apfelschorle", "Uludağ", "Cappuccino", "Espresso", "Latte Macchiato", "Hausgemachte Limonade", "Mineralwasser", "Apfelsaft 0,2 l"]) assert.equal(an(n).klasse, "getraenk", n);
  const f = (n) => fotoName(an(n));
  assert.equal(f("Pizza Köfte"), "g-pizza"); assert.equal(f("Köfte Pizza"), "g-pizza"); assert.equal(f("Pide Köfte"), "g-pide"); assert.equal(f("Pizza Schnitzel"), "g-pizza"); assert.equal(f("Pizza Adana"), "g-pizza");
  assert.equal(f("Schnitzelburger"), "g-burger"); assert.equal(f("Frühstücksburger"), "g-burger"); assert.equal(f("Adana Dürüm"), "g-duerum");
  assert.equal(f("Köfte Teller"), "g-koefte"); assert.equal(f("Kebab Spieß"), "g-adana"); assert.equal(f("Calzone"), "g-pizza"); assert.equal(f("Crispy Chicken Burger"), "g-burger"); assert.equal(f("Spaghettieis"), "g-eis");
});
