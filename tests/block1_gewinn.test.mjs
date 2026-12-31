// Block 1 (31.12.2026, Baris): „Ab hier Gewinn“ statt „null“, die Zahl gilt für den Monat, Zeki nie verzerrt, Steuerberater-Paket im Januar/Februar = Vorjahr.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { steuerJahrStart, paketZeitVon } from "../js/ordner_text.js";
import de from "../js/lang/de.js";

const SPRACHEN = fs.readdirSync(new URL("../js/lang/", import.meta.url)).filter((f) => /^[a-z]{2}\.js$/.test(f)).map((f) => f.slice(0, 2));
const lies = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const flach = (o, p = "", out = []) => { if (typeof o === "string") out.push([p, o]); else if (typeof o === "function") out.push([p, o.toString()]); else if (o && typeof o === "object") for (const k of Object.keys(o)) flach(o[k], p ? p + "." + k : k, out); return out; };

test("Zekis Satz zur großen Zahl spricht vom Monat, nicht von „heute“ (Baris 14.11.: „nicht die Zahl, die heute erreicht werden muss, sondern den ganzen Monat“)", () => {
  for (const k of [de.rundgang.kurz.k1, de.rundgang.mitmach.s1, de.rundgang.schritte.ziel]) {
    assert.match(k, /Monat/, k); assert.doesNotMatch(k, /\bheute\b/i, k); assert.match(k, /Gewinn/, k);
  }
});

test("„null“ als Wort für die Gewinn-Marke kommt in den deutschen Texten nicht mehr vor (nur noch als Menge: „über null“, „kleiner als null“)", () => {
  const erlaubt = new Set(["beleg.inhaltFehlt", "inventur.verbrauchNegativ"]);
  const treffer = flach(de).filter(([p, s]) => !erlaubt.has(p) && /(^|[\s"`„(])(bis|über|bei|an|von) null\b|\bNull (am|bei|erreicht|voraussichtlich)\b|Nullpunkt/i.test(s.replace(/=== null|: null|null \?/g, "")));
  assert.deepEqual(treffer.map((x) => x[0]), []);
});

test("Heute und das Blatt „Dein Monat“ benennen zwei Zahlen verschieden: „fehlt bis zum Gewinn“ gegen „Kosten gedeckt ab“", () => {
  assert.notEqual(de.heute.stufe.bisNull, de.heute.blatt.nullpunkt);
  assert.match(de.heute.blatt.nullpunkt, /Kosten gedeckt/); assert.match(de.heute.stufe.bisNull, /Gewinn/);
  assert.equal(de.cockpit.nullErreicht, "Ab hier Gewinn");
});

test("Alle 18 Sprachen: die Schlüssel der Gewinn-Marke sind übersetzt (kein englischer Ersatztext mehr für k1, s1 und das Blatt)", async () => {
  const en = (await import("../js/lang/en.js")).default;
  assert.equal(SPRACHEN.length, 18);
  for (const s of SPRACHEN) { if (s === "en") continue; const L = (await import(`../js/lang/${s}.js`)).default;
    for (const [name, hol] of [["k1", (x) => x.rundgang.kurz.k1], ["s1", (x) => x.rundgang.mitmach.s1], ["blatt", (x) => x.heute.blatt.nullpunkt]]) {
      assert.equal(typeof hol(L), "string", `${s} ${name}`); assert.notEqual(hol(L), hol(en), `${s} ${name} ist noch englisch`);
    }
    for (const b of ["12 €"]) { assert.ok(L.abschluss.naeher(b, null).includes(b), `${s} naeher`); assert.ok(L.abschluss.weiterWeg(b).includes(b), `${s} weiterWeg`); assert.ok(L.cockpit.bandKnapp(b).includes(b), `${s} bandKnapp`); }
    assert.ok(L.cockpit.bisNull("M").includes("M") && L.cockpit.nullAm("D").includes("D") && L.eigentuemer.satz.minus("L", "E").includes("L"), `${s} Platzhalter`);
    assert.ok(L.abschluss.naeher("12 €", "ZUSATZ").endsWith("ZUSATZ"), `${s} naeher mit Zusatz`);
  }
});

test("Zeki nie verzerrt: kein „object-fit: fill“ mehr für die Bühnen-Figur, Breite und Höhe sind fest 164 × 113 (Bild 512 × 354)", () => {
  const css = lies("../css/buehne.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const regeln = css.split("}").filter((r) => /\.gc-figur[^{]*img\s*\{/.test(r) || /\.gc-figur\s*\{/.test(r));
  assert.ok(regeln.length >= 2);
  for (const r of regeln) assert.doesNotMatch(r, /object-fit\s*:\s*fill/, r);
  assert.match(css, /\.gc-figur img\{inline-size:164px;block-size:113px;object-fit:contain/);
  assert.ok(Math.abs(164 / 113 - 512 / 354) / (512 / 354) < 0.02, "164 × 113 weicht weniger als 2 % vom Bild ab");
});

test("Steuerberater-Paket: im Januar und Februar ist das Vorjahr voreingestellt, sonst das laufende Jahr", () => {
  assert.equal(steuerJahrStart("2027-01-01"), "2026"); assert.equal(steuerJahrStart("2027-02-28"), "2026");
  assert.equal(steuerJahrStart("2027-03-01"), "2027"); assert.equal(steuerJahrStart("2026-12-31"), "2026");
  // Laden erst im neuen Jahr angelegt: es gibt kein Vorjahr
  assert.equal(steuerJahrStart("2027-01-15", "2027-01-10T09:00:00.000Z"), "2027");
  assert.equal(steuerJahrStart("2027-01-15", "2026-11-02T09:00:00.000Z"), "2026");
  // angelegt ist UTC: 31.12.2026 23:30 UTC = 01.01.2027 00:30 in Berlin, Geschäftstag bis 4 Uhr = noch der 31.12. → Vorjahr gibt es
  assert.equal(steuerJahrStart("2027-01-15", "2026-12-31T23:30:00.000Z"), "2026");
  assert.equal(steuerJahrStart("2027-01-15", "2027-01-01T04:30:00.000Z"), "2027"); assert.equal(steuerJahrStart("2027-01-15", "kaputt"), "2026");
  assert.deepEqual(paketZeitVon({}, "steuer", "2027-01-01"), { von: "2026-01-01", bis: "2026-12-31", monat: "2026", jahr: 2026 });
  // eine bewusste Wahl (Pfeil) gewinnt immer
  assert.equal(paketZeitVon({ steuer: "2027" }, "steuer", "2027-01-20").monat, "2027");
  assert.equal(paketZeitVon({}, "steuer", "2026-10-17").monat, "2026");
});
