// Speisekarte lesen – aus erkanntem Text (Foto oder PDF) werden Gerichte mit Preis, und aus den Rezeptvorlagen die Zutaten.
// Daraus entsteht automatisch die Inventurliste (engine.artikelAusGerichten). Etappe 6a, Baris:
// „Kamerafunktion für die Aufnahme der Speisekarte, auf der dann automatisch die Inventurliste entsteht."
// Grundsatz: Nichts wird still übernommen. Jede Zeile kommt als Vorschlag mit Sicherheit; der Wirt bestätigt oder ändert.

import { VORLAGEN, PRODUKT_INDEX } from "./data/katalog.js";
import { profilFuer } from "./profil.js";
import { klasseFuerBereich, steuersatzAusZutaten } from "./engine.js";
import { uid } from "./util.js";
import { rezeptBauen, BEREICH_JE_FAMILIE } from "./rezept_baukasten.js";
import { mwstHeute } from "./geld.js";

const PREIS = /(\d{1,3})\s?[.,]\s?(\d{2})(?!\d)\s*(?:€|eur(?:o)?|e)?/gi;
const RAUSCHEN = /(preise?\s+inkl|inkl\.?\s*mwst|\bmwst\b|\btel\b\.?|telefon|\bfax\b|www\.|@|stra(ss|ß)e\b|\bstr\.|öffnungszeiten|offnungszeiten|ruhetag|mindestbestell|allergene|zusatzstoffe|^\s*seite\s+\d)/iu;
const GROESSEN = /(?<!\p{L})(klein|mittel|gro(?:ß|ss)|normal|maxi|mini|xl|jumbo|kids?|kinder)(?!\p{L})/giu;
const GETRAENK = /\b(\d[.,]\d{1,2}\s?l|\d{2,3}\s?ml|\d{2}\s?cl|cola|fanta|sprite|mezzo|spezi|ayran|wasser|sprudel|schorle|saft|limo|limonade|eistee|ice\s?tea|red\s?bull|energy|bier|pils|radler|weizen|tee|çay|cay|kaffee|espresso|cappuccino|latte|uluda[gğ]|capri|wein|sekt|fritz|dose|flasche|softdrink|mate|club.?mate)\b/i;

const normName = (s) => String(s || "").toLowerCase()
  .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .replace(/[ğ]/g, "g").replace(/[ş]/g, "s").replace(/[ç]/g, "c").replace(/[ı]/g, "i").replace(/[éè]/g, "e")
  .replace(/durum/g, "dueruem").replace(/\bd[eo]?o?ner/g, "doener")
  .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const preisZahl = (a, b) => Number(a) + Number(b) / 100;

// OCR-Eigenheiten glätten: "0,25 |" → "0,25 l", "€" zwischen Ziffern, Punkte-Leitern "......"
function zeileGlaetten(z) {
  // „Cola 0,33 1" → 0,33 l (Menge bis 1,99 l); „0,25 |" → 0,25 l; Punkte-Leitern weg
  return String(z).replace(/(?<![\d,.])([01][.,]\d{1,2})\s?1(?=\s|$)/g, "$1 l").replace(/\t/g, " ").replace(/(?<![\d,.])([01][.,]\d{1,2})\s?[|)!]\s/g, "$1 l ").replace(/(?<![\d,.])([01][.,]\d{1,2})\s?[|)!]$/g, "$1 l")
    .replace(/(?:\s?[.·•:]){2,}\s?|…+|_{3,}|-{3,}/g, " ⋯ ").replace(/\s+/g, " ").trim();
}

function nameSaeubern(n) {
  return nameAufbereiten(n).name;
}

// Echte Karten (Pilot 14.10.): Nummern mitten in der Zeile („u 34. Pide …" – Rest der Nachbarspalte davor),
// Fußnoten und Allergene („Weichkäse*® 2"), Beschreibungen nach dem Komma („Lahmacun mit Dönerfl., Weißkohl, …"),
// Anführungszeichen und Buchstabensalat („anEXa", „ReBBu"). Ergebnis: sauberer Name + Kennzeichen „bitte prüfen".
// Pilot 14.10. (echte Karte, 45 Gerichte): Der Name wird 1:1 übernommen – mit Komma, Klammer und Beschreibung auf derselben Zeile
// („Pide mit Spinat, Weichkäse, Eiern" ≠ „Pide mit Spinat, Weichkäse"). Weg kommen nur Dinge, die nicht zum Namen gehören:
// Gerichtnummer, Reste der Nachbarspalte/Fotos links, Allergen-Hochzahlen, Punkte-Leiter und das, was die Erkennung aus ihr macht.
// Kurze echte Wörter am Namensanfang (Sanjis Karten): alles andere mit 2–3 Zeichen vorne ist meist ein Rest der Nachbarspalte
const KURZWORT = /^(pad|bbq|xl|xxl|big|hot|bun|bo|ca|ri|mi|ph[oở]|tom|ga|vit|xa|ot|mie|egg|veg|mix|duo|kid|bao|banh|com|ali|tex|sub|mac|döner|new|old|bio)$/iu;
const LEITER_BUCHSTABEN = /^[unrsemaocvwiz]+$/;
const istLeiterRest = (w) => LEITER_BUCHSTABEN.test(w) && (w.length <= 5 || /(.)\1/.test(w));
export function nameAufbereiten(roh) {
  let n = String(roh || "");
  // Punkte-Leiter: der Name endet davor
  n = n.split("⋯").find((x) => /\p{L}{3,}/u.test(x)) ?? n.split("⋯")[0];
  // Gerichtnummer („01." „35," „47.") mitten in der Zeile: alles davor gehört zur Nachbarspalte
  const nummern = [...n.matchAll(/(?:^|[^\p{L}\d,])(\d{1,3})\s?[.),]\s+(?=\p{L})/gu)];
  let mitNummer = false;
  if (nummern.length) { const m = nummern[nummern.length - 1]; n = n.slice(m.index + m[0].length); mitNummer = true; }
  n = n.replace(/^\s*(nr\.?\s*)?[A-Z]?\d{1,3}[a-z]?\s*[.):\-]\s*/i, "");
  const menge = n.match(/(\d[.,]\d{1,2}|\d{2,3})\s?(l|ml|cl)(?![\p{L}])/iu); if (menge) n = n.replace(menge[0], " ");
  // Allergen-Hochzahlen am Wort („Soße4,7,A,F,G,K" „KäseA,G") und Zeichenmüll
  n = n.replace(/(\p{Ll})(?:\d{1,2}|[A-L])(?:\s?,\s?(?:\d{1,2}|[A-L]))+(?=[\s,.]|$)/gu, "$1");
  n = n.replace(/(\p{Ll}{3,})[il1|](mit|und)\b/gu, "$1 $2");
  n = n.replace(/\s\+\s/g, " \u0001 ").replace(/[*®©™"“”„‟«»‘’‚´`^°§#=!|_~<>[\]{}%+]+/g, " ").replace(/\u0001/g, "+"); // „Currywurst + Pommes" bleibt
  let w = n.split(/\s+/).filter(Boolean);
  // Reste links (Fotos, Nachbarspalte): kurze Schnipsel vor dem ersten richtigen Wort weg
  if (!mitNummer && !/^(mit|und|dazu|im|in|aus|vom|von|zum|zur)$/i.test(w[0] || "")) { // Ein Wort zählt als echt: ab 4 Buchstaben (keine gelesene Punkte-Leiter) – oder großgeschrieben mit 3 Buchstaben, wenn ein weiteres großes Wort folgt („Pad Thai", „BBQ Soße"; nicht „Ira U] Falafel")
    const echt = (x, i) => (/^[\p{L}-]{4,}[.,]?$/u.test(x) && !(istLeiterRest(x.toLowerCase()) && /^\p{Ll}/u.test(x)) && !(/^\p{Ll}/u.test(x) && istLeiterRest(x)))
      || (KURZWORT.test(x) && /^\p{Lu}[\p{L}-]{1,}$/u.test(w[i + 1] || "")); // „XL Yufka", „Ca Ri" – nur bekannte Kurzwörter, sonst Fotoreste („SUN Portion", „EM Vegetarische")
    const k = w.findIndex(echt); if (k > 0) w = w.slice(k); }
  else while (w.length > 1 && !/\p{L}{2,}/u.test(w[0])) w.shift();
  // Reste rechts: Leiter, die als Buchstaben gelesen wurde („unsnnnnr" „nen"), einzelne Zeichen, Ziffern
  while (w.length > 1) {
    const x = w[w.length - 1], l = x.replace(/[.,:;]+$/, "");
    if (!l || !/\p{L}/u.test(l) || /^\p{L}$/u.test(l) || istLeiterRest(l) || /^\p{Ll}{2}$/u.test(l)) w.pop(); else break;
  }
  n = w.join(" ").replace(/^[^\p{L}(]+/u, "").replace(/[\s,;:\-–—|/]+$/, "").replace(/\s+([,.)])/g, "$1").replace(/\(\s+/g, "(").trim();
  if (/\.$/.test(n) && !/\p{L}{2,}\.$/u.test(n.slice(-6))) n = n.replace(/\.+$/, "");
  if (menge) n = `${n} ${menge[1]} ${menge[2].toLowerCase()}`;
  // Buchstabensalat: Großbuchstabe mitten im Wort („anEXa", „ReBBu"), Wort ohne Vokal ab 4 Zeichen
  const pruefen = n.split(" ").map((x) => x.replace(/[(),.]/g, "")).filter((x) => x && !/\d/.test(x) && !/^(l|ml|cl)$/i.test(x)).some((x) => /\p{Ll}\p{Lu}|\p{Lu}{2,}\p{Ll}/u.test(x) && !/^[A-ZÄÖÜ]{2,5}$/.test(x) || (x.length >= 4 && !/[aeiouäöüyıAEIOUÄÖÜ]/.test(x)));
  // Zeichensalat im Namen: Ziffern (außer Menge/Klammer) oder mehrere Ein-/Zwei-Zeichen-Schnipsel („EBENE 5 7 3 re Fig BR", „Salat EU MN")
  const ohneKlammer = n.replace(/\([^)]*\)/g, " ").replace(/\d[.,]\d{1,2}\s?(l|ml|cl)\b/gi, " ");
  const kurz = ohneKlammer.split(/\s+/).filter((x) => x && x.replace(/[.,]/g, "").length <= 2 && !/^(&|zu|im|in|am|an|mit|und|xl|oder)$/i.test(x)).length;
  const salat = /\d/.test(ohneKlammer) || kurz >= 2;
  return { name: n, pruefen: pruefen || salat, nummer: mitNummer };
}

// Text → Positionen [{ name, preis, groesse, roh }]
// Zutaten- oder Beschreibungszeile unter einem Gericht („mit Salat, Tomaten, Zwiebeln und Soße") – nie selbst ein Gericht-Name.
// Pilot 14.10.: „Gericht, darunter die Zutaten, der Preis auf Höhe des Gerichts."
export function istZutatenZeile(z) {
  let t = String(z || "");
  const nr = [...t.matchAll(/(?:^|[^\p{L}\d])(\d{1,3})\s?[.)]\s+(?=\p{L})/gu)]; // „u 34. Pide …": Nummerierung, davor Reste der Nachbarspalte
  if (nr.length) { const m = nr[nr.length - 1]; t = t.slice(m.index + m[0].length); }
  t = t.replace(/^[^\p{L}]+/u, "").trim();
  if (!t) return false;
  if (/^(mit|dazu|und|oder|serviert|wahlweise|inkl|inklusive|gefüllt|gefuellt|belegt|nach\s+wahl|auf\s+wunsch|aus|in|vom|von)\b/i.test(t) && !/^(vom|von)\s+\p{Lu}/iu.test(t)) return true;
  if (/^\p{Ll}/u.test(t) && !/^(extra|zusätzlich|zusaetzlich|portion|kleine?|gro(ß|ss)e?|halbe?)\b/i.test(t)) return true;                     // beginnt klein: Fortsetzung, keine Überschrift
  if ((t.split(/\s[-–]\s/)[0].match(/,/g) || []).length >= 2 && !/\smit\s/i.test(t)) return true; // „Nasi Goreng - Krabben, Huhn, Curry": Name vor dem Strich      // Aufzählung („Tomaten, Zwiebeln, Mais") – „Pide mit Spinat, Weichkäse, Eiern" ist ein Gericht
  return false;
}

// Zwei Lesarten derselben Seite (Block und Spalten, getrennt durch \f): die mit mehr Gerichten ist die Hauptlesart,
// die andere ergänzt fehlende Gerichte und unlesbare Preise. Ähnliche Namen („Döner (kein) mit Sala" ~ „Döner (klein) mit Salat") zählen als dasselbe Gericht.
// Rubrik-Überschriften („Vegane Gerichte", „Pide aus dem Steinofen", „Nudeln") sind keine Gerichte, auch wenn ein Preis danebenrutscht
const RUBRIK = /^(?:[\p{L}-]+\s){0,2}(gerichte|speisen|getränke|getraenke|beilagen|desserts?|vorspeisen|hauptspeisen|nudeln|salate|menüs|extras)$|\s(aus|qu\/?|au\/?|a\w{1,2})\s+dem\s+[\p{L}]+$/iu;
const istRubrik = (n) => RUBRIK.test(String(n || "").trim());
const nameGuete = (p) => -(p.pruefen ? 5 : 0) - p.name.split(/\s+/).filter((x) => x.replace(/[.,()]/g, "").length <= 2 && !/^(&|zu|im|in|am|an|und|xl)$/i.test(x)).length * 2 - (p.name.match(/[^\p{L}\d\s,.()&\-]/gu) || []).length - (p.name.match(/ı/g) || []).length + Math.min(p.name.length, 40) / 100;
function aehnlichName(a, b) {
  const x = normName(a), y = normName(b); if (x === y) return true;
  // verschiedene Gerichte unterscheiden sich in ganzen Wörtern („Döner-Teller" ≠ „Falafel-Teller", „…, Weichkäse" ≠ „…, Weichkäse, Eiern")
  if (Math.abs(x.length - y.length) > 4 || x.slice(0, 3) !== y.slice(0, 3)) return false;
  const bi = (s) => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const A = bi(x), B = bi(y); let g = 0; for (const [k, n] of A) g += Math.min(n, B.get(k) || 0);
  return (2 * g) / (x.length + y.length - 2) >= 0.8;
}
export function positionenAusText(text) {
  const teile = String(text || "").split("\f");
  if (teile.length > 1) {
    const listen = teile.map(positionenEinerLesart).sort((a, b) => b.length - a.length);
    // Wort-Häufigkeit über die ganze Karte: richtig gelesene Wörter kommen öfter vor („Portion" 2×) als Lesefehler („Porlion" 1×)
    const haeufig = new Map(); for (const p of listen.flat()) for (const w of normName(p.name).split(" ")) haeufig.set(w, (haeufig.get(w) || 0) + 1);
    const guete = (p) => { const w = normName(p.name).split(" ").filter(Boolean); return nameGuete(p) + (w.length ? w.reduce((s, x) => s + Math.min(haeufig.get(x) || 0, 4), 0) / w.length : 0); };
    const aus = listen[0].map((p) => ({ ...p }));
    for (const l of listen.slice(1)) for (const p of l) {
      const h = aus.find((x) => aehnlichName(x.name, p.name));
      if (!h) { aus.push(p); continue; }
      if (guete(p) > guete(h)) { h.name = p.name; h.pruefen = p.pruefen; } // sauberere Schreibweise gewinnt („m Salat" < „mit Salat")
      if ((h.preis === null || h.preisPruefen) && p.preis !== null && !p.preisPruefen) { h.preis = p.preis; h.preisPruefen = false; }
      else if (h.preis !== null && p.preis !== null && !p.preisPruefen && !h.preisPruefen && h.preis !== p.preis) h.preisPruefen = true; // Lesarten widersprechen sich
    }
    return aus;
  }
  return positionenEinerLesart(text);
}
function positionenEinerLesart(text) {
  const zeilen = String(text || "").split(/\r?\n/).map(zeileGlaetten).filter(Boolean);
  const out = []; let vorher = null;
  // Rubrik (Punkt 8.1): die letzte Überschrift („Pizza 32 cm", „Dönergerichte") geht als Hinweis an die Gerichte darunter.
  // Eine Zeile ohne Preis ist erst Kandidat; wird sie als Name des nächsten Gerichts gebraucht (zweizeilige Karte), war sie keine Überschrift.
  let rubrik = null, kandidat = null;
  const istUeberschrift = (z) => !istZutatenZeile(z) && /\p{L}{3,}/u.test(z) && z.split(/\s+/).length <= 7 && !/\d[.,]\d{2}/.test(z);
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i];
    if (RAUSCHEN.test(z)) { vorher = null; continue; }
    let preise = [...z.matchAll(PREIS)].map((m) => ({ wert: preisZahl(m[1], m[2]), index: m.index, laenge: m[0].length }))
      // Mengenangaben wie „0,33 l" sind keine Preise
      .filter((p) => !/^\s?(l|ml|cl|kg|g)\b/i.test(z.slice(p.index + p.laenge)) && p.wert >= 0.5 && p.wert < 100);
    // Preis ohne Komma hinter der Punkte-Leiter („Schinken Seele ……… 850", „……7:00"): als Preis nehmen, aber zum Prüfen markieren
    if (!preise.length) {
      const m = z.match(/⋯[^\p{L}\d]{0,4}(?:\p{L}{1,2}\s)?[^\p{L}\d]{0,3}(\d{1,2})\s?[:;]?\s?(\d{2})(?!\d)/u);
      if (m && /\p{L}{3,}/u.test(z.slice(0, m.index))) { const wert = preisZahl(m[1], m[2]); if (wert >= 0.5 && wert < 100) preise = [{ wert, index: m.index, laenge: m[0].length, unsicher: true }]; }
    }
    // Zeile ohne Preis: als möglicher Name merken – aber Zutatenzeilen überschreiben das Gericht darüber nicht
    if (!preise.length && z.includes("⋯") && /⋯.*\d/.test(z)) {
      const aufb = nameAufbereiten(z.split("⋯")[0]);
      if (aufb.name.length >= 3 && /\p{Lu}\p{L}{3,}/u.test(aufb.name) && !istZutatenZeile(aufb.name) && !istRubrik(aufb.name)) { out.push({ name: aufb.name, preis: null, groesse: null, roh: z, pruefen: aufb.pruefen }); vorher = null; continue; }
    }
    if (!preise.length) { if (!istZutatenZeile(z) || !vorher) vorher = istZutatenZeile(z) ? null : z.replace(/\s+/g, " ").trim(); kandidat = istUeberschrift(z) ? z.replace(/\s*⋯\s*$/, "").trim() : kandidat; continue; }
    let vorherBenutzt = false;
    // Abschnitte: Text bis zum Preis = Name. „Pizza Salami 9,50 Lasagne 10,90" → zwei Gerichte; Preise direkt hintereinander gehören zusammen
    const abschnitte = []; let start = 0;
    for (const p of preise) {
      const seg = z.slice(start, p.index);
      if (/\p{L}{2,}/u.test(seg) || !abschnitte.length) abschnitte.push({ seg, preise: [p] }); else abschnitte[abschnitte.length - 1].preise.push(p);
      start = p.index + p.laenge;
    }
    abschnitte.forEach((a, k) => {
      let aufb = nameAufbereiten(a.seg);
      // Name und Preis in zwei Zeilen (zweispaltige Karten) – oder der Preis ist auf die Zutatenzeile gerutscht: dann gilt das Gericht darüber
      const zutat = !aufb.nummer && istZutatenZeile(aufb.name);
      if (k === 0 && vorher && (aufb.name.length < 2 || zutat)) { aufb = nameAufbereiten(vorher); vorherBenutzt = true; }
      else if (k === 0 && zutat) return;
      let name = aufb.name;
      if (istRubrik(name)) { rubrik = name; kandidat = null; return; } // „Vegane Gerichte" mit danebengerutschtem Preis: Überschrift
      if (name.length < 2 || name.length > 80 || (!/\p{L}{3,}/u.test(name) && !/^(\p{Lu}\p{Ll}+\s){1,3}\p{Lu}\p{Ll}+$/u.test(name))) return; // „Ca Ri" (vietnamesisch) ist ein Gericht
      if (k === 0 && kandidat && !vorherBenutzt) { rubrik = kandidat; } kandidat = null; // „Mr" ist kein Gericht, „Vegane Gerichte" eine Überschrift
      const groessen = [...name.matchAll(GROESSEN)].map((m) => m[0]);
      if (a.preise.length >= 2 && groessen.length >= 2) {
        // „Pommes klein / groß 3,50 4,50"
        const basis = name.replace(GROESSEN, "").replace(/[\s/|]+$/, "").replace(/\s+/g, " ").trim();
        a.preise.slice(0, groessen.length).forEach((p, j) => out.push({ name: `${basis} ${groessen[j]}`.trim(), preis: p.wert, groesse: groessen[j].toLowerCase(), roh: z, rubrik }));
      } else {
        // Zwei Preise ohne Größenwort (Aktion/Liste, Punkt 8.4): der höhere ist der Verkaufspreis, der Wirt prüft
        const zwei = a.preise.length >= 2 && a.preise[a.preise.length - 1].wert !== a.preise[a.preise.length - 2].wert;
        const pz = zwei ? [...a.preise.slice(-2)].sort((x, y) => y.wert - x.wert)[0] : a.preise[a.preise.length - 1]; const cent = Math.round(pz.wert * 100) % 100;
        out.push({ name, preis: pz.wert, groesse: groessen[0]?.toLowerCase() || null, roh: z, pruefen: aufb.pruefen, preisPruefen: zwei || !!pz.unsicher || ![0, 5, 9].includes(cent % 10), ...(zwei ? { zweiPreise: a.preise.slice(-2).map((x) => x.wert) } : {}), rubrik });
      }
    });
    vorher = null;
  }
  // gleiche Gerichte (OCR doppelt) nur einmal – auch wenn dieselbe Zeile einmal mit einem Lesefehler kam („Lahmacun“ / „Lahmacum“, gleicher Preis)
  const behalten = [];
  for (const p of out) if (!behalten.some((x) => gleichesGericht(x, p))) behalten.push(p);
  return behalten;
}

// Ist das dieselbe Karten-Zeile, nur zweimal gelesen? (01.01.2027, Pilot-Messung: 2 Duplikate bei 45 Zeilen.) Bewusst vorsichtig:
// gleicher Preis UND (gleicher Name nach Glättung ODER gleich ohne Leerzeichen ODER genau ein Wort weicht um einen Buchstaben ab).
// Das abweichende Wort muss mindestens 5 Buchstaben haben und darf keine Ziffer enthalten – „Menü A“ / „Menü B“, „Nr. 12“ / „Nr. 13“
// und „Cola 0,33“ / „Cola 0,5“ bleiben getrennt. Ohne Preis (null) gilt nur der gleiche Name.
const ABSTAND_HOECHSTENS_1 = (a, b) => { if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1); // ein Buchstabe vertauscht
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); }; // ein Buchstabe fehlt
export function gleichesGericht(x, y) {
  const a = normName(x?.name), b = normName(y?.name); if (!a || !b) return false;
  const px = x?.preis ?? null, py = y?.preis ?? null; if (px !== py) return false;
  if (a === b) return true; if (px === null) return false;
  if (a.replace(/ /g, "") === b.replace(/ /g, "")) return true;
  const wa = a.split(" "), wb = b.split(" "); if (wa.length !== wb.length) return false;
  const anders = wa.map((w, i) => [w, wb[i]]).filter(([u, v]) => u !== v); if (anders.length !== 1) return false;
  const [u, v] = anders[0];
  // gleicher Anfangsbuchstabe: „Fanta“ / „Santa“, „Rinder“ / „Kinder“, „Mango“ / „Tango“ sind andere Wörter, kein Lesefehler
  // Mindestens 7 Buchstaben (Gegenprüfung 01.01.2027): bei kurzen Wörtern sind es oft zwei echte Gerichte – „Pollo“ / „Polpo“, „Pesto“ / „Pasto“, „Verona“ / „Venona“
  return Math.min(u.length, v.length) >= 7 && u[0] === v[0] && !/\d/.test(u + v) && ABSTAND_HOECHSTENS_1(u, v);
}

// Passt ein Kartenname zu einer Rezeptvorlage? Wert 0..1 (≥ 0,5 = Vorschlag, ≥ 0,75 = sicher)
// Mengenwörter: steht so ein Wort nur auf
// einer Seite, ist es ein anderes Gericht – Abschlag MENGENWORT_ABSCHLAG (Setzung), damit die einfache Vorlage gewinnt.
const MENGENWORT = /\b(doppel\w*|double|dopp|triple|dreifach|xxl|xl|mega|maxi|mini|kids?|kinder|gross|grosse|klein|kleine)\b/g;
const MENGENWORT_ABSCHLAG = 0.25;
export function aehnlichkeit(kartenName, vorlageName) {
  const roh = aehnlichkeitRoh(kartenName, vorlageName); if (!roh) return 0;
  const einheitlich = (w) => /^(doppel|double|dopp)/.test(w) ? "2" : /^(triple|dreifach)/.test(w) ? "3" : /^gross/.test(w) ? "gross" : /^klein/.test(w) ? "klein" : /^(kid|kinder)/.test(w) ? "kids" : w;
  const woerter = (n) => new Set((normName(n).match(MENGENWORT) || []).map(einheitlich));
  const wa = woerter(kartenName), wb = woerter(vorlageName);
  const gleich = wa.size === wb.size && [...wa].every((w) => wb.has(w));
  return gleich ? roh : Math.max(0, roh - MENGENWORT_ABSCHLAG);
}
function aehnlichkeitRoh(kartenName, vorlageName) {
  const a = normName(kartenName), b = normName(vorlageName.replace(/\(.*?\)/g, ""));
  if (!a || !b) return 0;
  if (a === b) return 1;
  const a0 = a.replace(/ /g, ""), b0 = b.replace(/ /g, "");
  if (a0 === b0) return 0.98;
  const ta = new Set(a.split(" ").filter((w) => w.length > 1)), tb = b.split(" ").filter((w) => w.length > 1);
  // Vorlage steckt ganz im Kartennamen („Döner Teller mit Pommes" ⊃ „Dönerteller")
  if (b0.length >= 5 && a0.includes(b0)) return Math.min(0.95, 0.7 + 0.3 * (b0.length / a0.length));
  if (a0.length >= 5 && b0.includes(a0)) return Math.min(0.9, 0.6 + 0.3 * (a0.length / b0.length));
  const gemeinsam = tb.filter((w) => ta.has(w) || [...ta].some((x) => x.length > 3 && (x.startsWith(w) || w.startsWith(x)))).length;
  if (!gemeinsam) return 0;
  return 0.75 * (2 * gemeinsam) / (ta.size + tb.length);
}

// Laden-Profil (Punkt 9): Vorlagen außerhalb von Kern und „Oft dabei“ brauchen einen deutlich besseren Treffer (0,15 Vorsprung).
// Der Vorsprung gilt nur für die Rangfolge; „sicher“ (≥ 0,75) misst weiter die echte Ähnlichkeit.
const PROFIL_VORSPRUNG = 0.15;
function besteVorlage(name, stand) {
  const p = profilFuer(stand); const kern = new Set(p.kern), oft = new Set(p.oft);
  let best = null;
  for (const [b, liste] of Object.entries(VORLAGEN)) for (const v0 of liste) {
    const s = aehnlichkeit(name, v0.name); if (!s) continue;
    const rang = s + (kern.has(b) ? PROFIL_VORSPRUNG : oft.has(b) ? PROFIL_VORSPRUNG - 0.03 : 0); // Kern vor „Oft dabei“
    if (!best || rang > best.rang) best = { v: { ...v0, bereich: b }, s, rang };
  }
  return best && best.s >= 0.5 ? { v: best.v, s: best.s } : null;
}

export const istGetraenk = (name) => GETRAENK.test(name);
const GETRAENK_RUBRIK = /getr[äa]nke?|drinks?|softdrinks?|hei(ß|ss)getr|kaltgetr|i[çc]ecek/i;

// Positionen → Vorschläge für die Bestätigung. Jeder Vorschlag sagt, woher das Rezept kommt.
export function vorschlaegeAusText(text, stand) {
  const pos = positionenAusText(text);
  // Zeilen ohne lesbaren Preis, die klar ein bekanntes Gericht sind („Döner Kebab", Preis verwischt): trotzdem anbieten, Preis fehlt
  const schon = new Set(pos.map((p) => normName(p.name)));
  for (const z of String(text || "").split(/\r?\n/).map(zeileGlaetten)) {
    if (!z || RAUSCHEN.test(z) || PREIS.test(z)) { PREIS.lastIndex = 0; continue; }
    PREIS.lastIndex = 0;
    const name = nameSaeubern(z);
    if (name.length < 3 || schon.has(normName(name))) continue;
    const tr = besteVorlage(name, stand);
    // Name der Vorlage nehmen (der Rest der Zeile ist meist der verwischte Preis)
    if (tr && tr.s >= 0.85 && !schon.has(normName(tr.v.name))) { pos.push({ name: tr.v.name, preis: null, groesse: null, roh: z }); schon.add(normName(tr.v.name)); }
  }
  // Gleicher Name, anderer Preis, andere Rubrik (Punkt 8.5): beide behalten, Rubrik in Klammern dazu
  const jeName = new Map(); for (const p of pos) { const k = normName(p.name); jeName.set(k, [...(jeName.get(k) || []), p]); }
  for (const liste of jeName.values()) {
    if (liste.length < 2 || new Set(liste.map((p) => p.rubrik || "")).size < 2 || new Set(liste.map((p) => p.preis)).size < 2) continue;
    for (const p of liste) if (p.rubrik) p.name = `${p.name} (${p.rubrik})`;
  }
  return pos.map((p) => {
    const treffer = besteVorlage(p.name, stand);
    const getraenk = istGetraenk(p.name) || GETRAENK_RUBRIK.test(p.rubrik || "");
    // Kein sicherer Vorlagen-Treffer: Rezept aus dem Baukasten (Grundrezept + Belag + Größe, Rubrik als Hinweis) – nie ein Gericht ohne Rezept
    const bau = !getraenk && !(treffer && treffer.s >= 0.75) ? rezeptBauen(p.name, { rubrik: p.rubrik }) : null;
    const v = {
      id: uid(), name: p.name, preis: p.preis, roh: p.roh, an: true, pruefen: !!p.pruefen, preisPruefen: !!p.preisPruefen,
      vorlage: treffer ? treffer.v.name : null, bereich: treffer ? treffer.v.bereich : null,
      sicher: treffer && treffer.s >= 0.75 ? "sicher" : bau ? "baukasten" : treffer ? "vorschlag" : getraenk ? "getraenk" : "ohne",
      getraenk, rubrik: p.rubrik || null, ...(p.zweiPreise ? { zweiPreise: p.zweiPreise } : {}),
    };
    if (bau) Object.assign(v, { vorlage: null, bereich: BEREICH_JE_FAMILIE[bau.familie] || null, bau });
    return v;
  });
}

// Bestätigte Vorschläge in die Karte übernehmen. Bestehende Gerichte gleichen Namens bekommen nur den neuen Preis.
// Rückgabe: { neu, aktualisiert, ohneRezept }
export function vorschlaegeUebernehmen(stand, vorschlaege) {
  let neu = 0, aktualisiert = 0, ohneRezept = 0;
  const alleVorlagen = Object.entries(VORLAGEN).flatMap(([b, l]) => l.map((v) => ({ ...v, bereich: b })));
  for (const v of vorschlaege) {
    if (!v.an || !String(v.name).trim()) continue;
    const name = String(v.name).trim().slice(0, 80);
    const vorhanden = stand.gerichte.find((g) => normName(g.name) === normName(name));
    if (vorhanden) { if (typeof v.preis === "number") vorhanden.preis = v.preis; aktualisiert += 1; continue; } // leere Rezepte füllt fehlendeRezepteErgaenzen
    const vl = v.vorlage ? alleVorlagen.find((x) => x.name === v.vorlage) : null;
    let zutaten, klasse, bereich = vl?.bereich || null, steuer, baukasten = null;
    if (vl) { zutaten = vl.zutaten.map(([n, menge, einheit]) => ({ name: n, menge, einheit })); klasse = klasseFuerBereich(vl.bereich); steuer = steuersatzAusZutaten(zutaten); }
    else if (v.bau || (!v.getraenk && rezeptBauen(name))) {
      // Rezept aus dem Baukasten: Startwerte, gekennzeichnet – der Wirt passt sie an
      const b = rezeptBauen(name, { rubrik: v.rubrik }) || v.bau; // Name evtl. vom Wirt geändert: neu bauen
      zutaten = b.zutaten.map((z) => ({ name: z.name, menge: z.menge, einheit: z.einheit })); bereich = BEREICH_JE_FAMILIE[b.familie] || null;
      klasse = klasseFuerBereich(bereich); steuer = steuersatzAusZutaten(zutaten);
      baukasten = b.familie;
    }
    else if (v.getraenk) {
      // Getränk ohne Vorlage: es wird 1:1 eingekauft und verkauft – Zutat ist das Getränk selbst
      zutaten = [{ name, menge: 1, einheit: "stk" }]; klasse = "getraenk"; steuer = mwstHeute("voll");
      if (!stand.artikel.some((a) => a.name === name)) stand.artikel.push({ name, gruppe: "getraenk", einheit: "stk", packung: { menge: null, einheit: "stk" }, gebinde: { art: "kiste", zwischen: null }, preis: null, preisBasis: "netto", preisHistorie: [], status: "offen", benutzt: true });
    } else { zutaten = []; klasse = "haupt"; steuer = mwstHeute("ermaessigt"); ohneRezept += 1; }
    stand.gerichte.push({ id: uid(), name, vorlageName: vl?.name || null, bereich, klasse, zeit: vl?.zeit ?? (baukasten ? (rezeptBauen(name, { rubrik: v.rubrik })?.zeit ?? 4) : 4), vorlage: !!vl, zutaten, ...(v.rubrik ? { rubrik: v.rubrik } : {}),
      ...(baukasten ? { rezeptQuelle: "baukasten", rezeptFamilie: baukasten } : vl ? { rezeptFamilie: rezeptBauen(name, { rubrik: v.rubrik })?.familie || null } : {}),
      preis: typeof v.preis === "number" ? v.preis : null, mengeTag: null, steuer, quelle: "foto" });
    neu += 1;
  }
  return { neu, aktualisiert, ohneRezept };
}

// Für die Anzeige „Daraus entsteht deine Inventurliste": Zutaten aller Gerichte, je Warengruppe gezählt.
export function inventurVorschau(stand) {
  const namen = new Set(); for (const g of stand.gerichte) for (const z of g.zutaten) namen.add(z.name);
  const gruppen = {}; for (const n of namen) { const g = PRODUKT_INDEX[n]?.g || stand.artikel.find((a) => a.name === n)?.gruppe || "gewuerz"; gruppen[g] = (gruppen[g] || 0) + 1; }
  return { anzahl: namen.size, gruppen, namen: [...namen] };
}

// Trennung 2: Zahlen der Prüfliste „Karte per Foto“ (vorher in js/screens/foto.js kartePruefenView).
// an = übernommene Vorschläge, mitRezept = davon mit Vorlage, zutaten = Zahl verschiedener Waren (Zutaten der Vorlagen, Getränke selbst).
// Baris („48 € für Maccaroni rutscht durch“): Preis auffällig, wenn über 30 € oder mehr als das Dreifache des mittleren Kartenpreises.
export function preisAuffaellig(v, alle) {
  if (!v || v.preis === null || v.preis === undefined) return false;
  const p = (alle || []).filter((x) => x.an !== false && x.preis !== null && x.preis !== undefined).map((x) => x.preis).sort((a, b) => a - b);
  const median = p.length ? p[Math.floor(p.length / 2)] : 0;
  return v.preis > 30 || (median > 0 && p.length >= 5 && v.preis > 3 * median);
}

export function kartePruefZahlen(vorschlaege) {
  const an = vorschlaege.filter((v) => v.an);
  const zutaten = new Set(); for (const v of an) { if (v.vorlage) for (const l of Object.values(VORLAGEN)) { const x = l.find((y) => y.name === v.vorlage); if (x) x.zutaten.forEach((z) => zutaten.add(z[0])); } else if (v.getraenk) zutaten.add(v.name); }
  return { an: an.length, mitRezept: an.filter((v) => v.vorlage).length, zutaten: zutaten.size,
    pruefen: vorschlaege.filter((v) => v.gruppe === "pruefen"), erkannt: vorschlaege.filter((v) => v.gruppe === "erkannt") };
}
// Startwert-Rezept aus dem Baukasten ohne Verpackung (Schale, Tüte, Karton, Box, Folie, Bogen) – die Zeile unter dem Vorschlag.
export const baukastenZutatenOhneVerpackung = (bau) => bau.zutaten.filter((z) => !/schale|tüte|karton|box|folie|bogen/i.test(z.name));
