// Geld aus einer Quelle. Regel: An den Schnittstellen (Eingabe, Speichern, Summen, Anzeige) wird in ganzen Cent gerechnet;
// Euro-Kommazahlen sind nur Zwischenwerte. Es gibt genau EINE Rundung (cent) – kaufmännisch, halbe Cent nach oben.
//   Eingabe → Cent:  cent(12.345)  = 1235
//   Cent → Anzeige:  euro(1235)    = 12.35
//   rund2(x) = euro(cent(x)) – ein Euro-Betrag auf den Cent genau.
// Umsatzsteuer: Die Sätze kommen aus dem Regelwerk (mwst). Brutto teilt sich so in Netto und Steuer, dass die Teile zusammen
// immer genau das Ganze ergeben (aufteilen): Netto wird gerundet, die Steuer ist der Rest.
import { wert } from "./data/regelwerk.js";
import { isoTag } from "./zeit.js";

// Euro (Kommazahl) → ganze Cent. toPrecision(15) entfernt den Rechenrest der Kommazahl (1.005 × 100 = 100.49999999999999 → 100.5 → 101).
export function cent(eur) {
  const n = Number(eur); if (!Number.isFinite(n)) return 0;
  const c = Number((Math.abs(n) * 100).toPrecision(15)); const r = Math.floor(c + 0.5);
  return (n < 0 ? -r : r) + 0; // + 0: aus −0 wird 0 (Lauf 6, E11 C1: nie „−0“)
}
export const euro = (c) => c / 100 + 0;
// Kein Betrag (Text, leer, NaN) bleibt „kein Betrag“ (NaN) – die Anzeige zeigt dann „–“ statt fälschlich 0 €.
export const rund2 = (eur) => (eur === null || eur === undefined || !Number.isFinite(Number(eur)) ? NaN : euro(cent(eur)));
// Summe von Euro-Beträgen, auf den Cent genau (jeder Posten wird zuerst zu Cent)
export const summe = (liste) => euro(liste.reduce((s, x) => s + cent(x), 0));

// Umsatzsteuer-Satz am Tag: "voll" (19 %) oder "ermaessigt" (7 %)
export const mwst = (art, tag) => wert(art === "ermaessigt" ? "mwst_ermaessigt" : "mwst_voll", tag);
// Netto aus Brutto als Kommazahl (Zwischenwert, ungerundet – gerundet wird erst an der Schnittstelle)
// 01.01.2027 (Prüfteam 24.12.): Satz −1 (= −100 %) teilte durch null → Infinity in der Rechnung. Ein Steuersatz unter 0 oder nicht endlich gilt als 0.
export const nettoVonBrutto = (betrag, satz) => { const s = Number(satz); return (Number(betrag) || 0) / (1 + (Number.isFinite(s) && s > 0 ? s : 0)); };
// Brutto (Cent) in Netto und Steuer (Cent) teilen: netto + ust = brutto, immer.
export function aufteilen(bruttoCent, satz) { const netto = cent(nettoVonBrutto(bruttoCent, satz) / 100); return { netto, ust: bruttoCent - netto }; }
// Einen Betrag (Cent) nach Gewichten auf Teile verteilen, ohne dass ein Cent verloren geht (größter Rest bekommt den Rest-Cent)
export function verteilen(betragCent, gewichte) {
  const g = gewichte.map((x) => (x > 0 ? x : 0)); const sum = g.reduce((a, b) => a + b, 0); if (!sum) return g.map(() => 0);
  // Lauf 6, E11 (C4): Betrag oder Gewicht nicht endlich (oder zu groß für ganze Cent) → lauter Nullen, kein Hänger in der Rest-Schleife unten
  if (!Number.isFinite(sum) || !Number.isFinite(Number(betragCent)) || Math.abs(Number(betragCent)) > Number.MAX_SAFE_INTEGER) return g.map(() => 0);
  betragCent = Number(betragCent);
  const roh = g.map((x) => betragCent * x / sum); const teile = roh.map((x) => Math.floor(x)); let rest = betragCent - teile.reduce((a, b) => a + b, 0);
  const reihen = roh.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; rest > 0 && k < 4 * reihen.length; k++, rest--) teile[reihen[k % reihen.length][1]] += 1;
  return teile;
}
// Lauf 6, Etappe 4 – Sätze für Stellen ohne Vorgangsdatum und in der Schreibweise, in der die App sie speichert
// Satz am heutigen Kalendertag (Berlin): mwstHeute("voll") ist der Regelsatz, mwstHeute("ermaessigt") der ermäßigte
export const mwstHeute = (art) => mwst(art, isoTag());
// Satz als ganze Prozent, wie ihn Kostenposten speichern (19 / 7): mwstProzent("voll") = 19. Das Speicherformat bleibt, nur die Quelle ist das Regelwerk.
export const mwstProzent = (art, tag = isoTag()) => Math.round(mwst(art, tag) * 100);
