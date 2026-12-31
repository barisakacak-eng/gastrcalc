// Block 3 (31.12.2026, Baris): Impressum als Platzhalter, Datenschutz nennt Uberspace ehrlich („vorbereitet, nicht aktiv“), Karte „Neu seit Januar 2027“,
// Kassenpflicht-Karte vorbereitet und unsichtbar, Hinweis „KI-Übersetzung“ in den Einstellungen.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { IMPRESSUM, impressumText, DATENSCHUTZ } from "../js/data/datenschutz.js";
import { HINWEISE, hinweiseFuer, hinweisPruefen, hinweisMitId, AUSLOESER } from "../js/hinweis.js";
import { regel } from "../js/data/regelwerk.js";

const laden = () => ({ betrieb: {}, personen: [{ id: "p1", kuerzel: "AL", aktiv: true }], abschluesse: [], schwund: [], lieferungen: [], kostenbelege: [], inventuren: [] });

test("Impressum: vier Sprachen, Platzhalter ohne Namen und Anschrift (öffentliches Repo), sonst Englisch", () => {
  for (const s of ["de", "en", "tr", "ar"]) { const d = IMPRESSUM[s]; assert.ok(d.titel && d.stand && d.zeilen.length === 3, s); }
  assert.match(IMPRESSUM.de.zeilen[0], /wird vor dem Pilotstart ergänzt/);
  assert.equal(impressumText("vi"), IMPRESSUM.en);
  const alles = JSON.stringify(IMPRESSUM);
  assert.doesNotMatch(alles, /\d{5}\s|\bStraße\b|@|\+49|\b01\d{8,}/, "keine Anschrift, keine Mail, keine Telefonnummer im Repo");
});

test("Datenschutz: Hosting nennt Uberspace als vorbereitet, nicht als aktiv; Stand 31.12.2026", () => {
  const hosting = DATENSCHUTZ.de.abschnitte.find(([k]) => k === "Hosting")[1];
  assert.match(hosting, /GitHub Pages/); assert.match(hosting, /Uberspace\) ist vorbereitet, aber noch nicht aktiv/);
  for (const s of ["de", "en", "tr", "ar"]) { assert.match(JSON.stringify(DATENSCHUTZ[s].abschnitte), /Uberspace/, s); assert.match(DATENSCHUTZ[s].stand, /31/, s); }
});

test("Karte „Neu seit Januar 2027“: nur 2027, nur mit Personal, Zahlen aus dem Regelwerk (14,60 € und 633 €)", () => {
  const s = laden();
  assert.ok(!hinweiseFuer(s, { datum: "2026-12-31" }).some((h) => h.id === "neu_2027"), "2026 noch nicht");
  const k = hinweiseFuer(s, { datum: "2027-01-01" }).find((h) => h.id === "neu_2027"); assert.ok(k, "ab 01.01.2027 sichtbar");
  assert.match(k.satz, /14,60 €/); assert.match(k.satz, /633 €/);
  assert.equal(regel("mindestlohn", "2027-01-01").wert, 14.6); assert.equal(regel("minijob_grenze", "2027-01-01").wert, 633);
  assert.ok(!hinweiseFuer(s, { datum: "2028-01-01" }).some((h) => h.id === "neu_2027"), "2028 nicht mehr");
  assert.ok(!hinweiseFuer({ ...laden(), personen: [] }, { datum: "2027-03-01" }).some((h) => h.id === "neu_2027"), "ohne Personal keine Karte");
  assert.equal(AUSLOESER.jahr2027Personal(s, "2027-06-30"), true); assert.equal(AUSLOESER.jahr2027Personal(s, "2026-06-30"), false);
  assert.deepEqual(hinweisPruefen(hinweisMitId("neu_2027")), []);
});

test("Kassenpflicht 2028: vorbereitet, aber unsichtbar (nicht geprüft), ohne Grenzwerte im Satz", () => {
  const h = hinweisMitId("kassenpflicht_2028"); assert.ok(h); assert.equal(h.geprueft, false);
  assert.doesNotMatch(h.satz, /\d{2,3}\.\d{3}|\d+ ?€/, "keine Beträge, solange der Gesetzestext nicht gelesen ist");
  const s = laden(); for (let i = 1; i <= 5; i++) s.abschluesse.push({ id: "a" + i, datum: "2027-01-0" + i });
  assert.ok(!hinweiseFuer(s, { datum: "2027-02-01" }).some((x) => x.id === "kassenpflicht_2028"), "in der App nicht zu sehen");
  assert.ok(hinweiseFuer(s, { datum: "2027-02-01", nurGeprueft: false }).some((x) => x.id === "kassenpflicht_2028"), "für die Prüfung vorhanden");
  assert.equal(new Set(HINWEISE.map((x) => x.register)).size, HINWEISE.length, "Register-Nummern eindeutig");
});

test("Einstellungen zeigen den Hinweis zur KI-Übersetzung (Schlüssel in allen 18 Sprachen, Anzeige in home.js)", async () => {
  const dateien = fs.readdirSync(new URL("../js/lang/", import.meta.url)).filter((f) => /^[a-z]{2}\.js$/.test(f)); assert.equal(dateien.length, 18);
  for (const f of dateien) { const L = (await import("../js/lang/" + f)).default; assert.ok(typeof L.einstellungen.uebersetzungKi === "string" && L.einstellungen.uebersetzungKi.length > 20, f); }
  assert.match(fs.readFileSync(new URL("../js/screens/home.js", import.meta.url), "utf8"), /t\("einstellungen\.uebersetzungKi"\)/);
});

// 31.12.2026: Beim Einbau des Hinweises hat ein Kommentar am Zeilenende den Rest der Zeile „einstellungen: { … }“ auskommentiert – 4 Schlüssel
// (u. a. „Fehler melden“) waren in allen 18 Sprachen weg, und die Sprachprüfung merkte nichts, weil Deutsch genauso betroffen war. Darum eine feste Untergrenze.
test("Kein stiller Verlust: Deutsch hat mindestens 3.499 Texte, „Fehler melden“ ist da, alle Sprachen haben gleich viele Schlüssel", async () => {
  const zaehle = (o) => (o && typeof o === "object" ? Object.values(o).reduce((a, v) => a + zaehle(v), 0) : 1);
  const de = (await import("../js/lang/de.js")).default; const n = zaehle(de);
  assert.ok(n >= 3499, `Deutsch hat nur noch ${n} Texte`);
  assert.equal(de.einstellungen.fehler.titel, "Fehler melden");
  for (const f of fs.readdirSync(new URL("../js/lang/", import.meta.url)).filter((x) => /^[a-z]{2}\.js$/.test(x))) assert.equal(zaehle((await import("../js/lang/" + f)).default), n, f);
});

test("Monatskalender Arabisch: sieben verschiedene Wochentag-Kürzel (vorher hieß jeder Tag „ال“)", async () => {
  const { kurzWt } = await import("../js/screens/umsatz.js");
  for (const s of ["ar", "fa", "de", "tr", "ru"]) { const f = new Intl.DateTimeFormat(s, { weekday: "short" });
    const k = Array.from({ length: 7 }, (_, i) => kurzWt(f.format(new Date(2026, 9, 12 + i)).replace(".", "")));
    assert.equal(new Set(k).size, 7, `${s}: ${k.join(" ")}`); assert.ok(k.every((x) => x.length >= 1 && x.length <= 2), s); }
  assert.equal(kurzWt("الاثنين"), "اث"); assert.equal(kurzWt("Montag"), "Mo");
});
