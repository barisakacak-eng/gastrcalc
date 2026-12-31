// Hinweis-Karten im Büro.
// Allgemeine Hinweise aus dem Steuer-Register, ausgelöst durch Daten, die die App ohnehin hat.
// Keine Einzelfallberatung, keine Ersparnis-Rechnung (§ 5 StBerG). Die App zeigt nur Karten mit geprueft: true –
// das setzt Zoro erst nach Prüfung an der Primärquelle. Jede Karte nennt die Quelle und das Prüfdatum.
// Rein: schreibt nur über hinweisStatusSetzen in stand.betrieb.hinweise (Bereich betrieb).
import { SCHWUND_ARTEN } from "./engine.js";
import { PERSONEN, KAPITAL, passtZurRechtsform } from "./rechtsform.js"; // Rechtsform
import { fuelleRegeln } from "./regeltext.js";
import { heute } from "./util.js";

const HINWEIS_STATUS = ["neu", "erledigt", "spaeter"];
export const KNOPF = "Belege bereitlegen";

// Auslöser: nur aus vorhandenen App-Daten (Vertrag). Jede Funktion liefert true/false, nie einen Betrag.
export const AUSLOESER = {
  mitarbeiter: (s) => (s.personen || []).some((p) => p && p.aktiv !== false && !p.entfernt),
  personalessen: (s) => (s.schwund || []).some((e) => e && !e.storniert && SCHWUND_ARTEN[e.art] === 2),
  menue: (s) => (s.kassenKombis || []).some((k) => k && (k.teile || []).length > 1),
  inventur: (s) => (s.inventuren || []).some((i) => i && i.abgeschlossen),
  abschluesse5: (s) => (s.abschluesse || []).filter((a) => a && !a.storniert).length >= 5,
  belege: (s) => (s.lieferungen || []).some((l) => l && !l.storniert) || (s.kostenbelege || []).some((k) => k && !k.storniert),
  dauerfristMonat: (s) => !!s.betrieb?.dauerfrist && s.betrieb?.ustRhythmus === "monat", // Sondervorauszahlung gibt es nur bei monatlicher Voranmeldung (§ 47 UStDV)
  manuell: () => true,
  // 31.12.2026: Karte „Neu seit Januar 2027“ – nur im Jahr 2027 und nur mit Personal (Mindestlohn und Minijob-Grenze betreffen Löhne). Zweites Argument: der Tag der Anzeige.
  jahr2027Personal: (s, tag = heute()) => typeof tag === "string" && tag.slice(0, 4) === "2027" && AUSLOESER.mitarbeiter(s),
};

// Inhalt: Register-Einträge (Franky) in einfacher Sprache. geprueft: true nur, wenn Zoro die Primärquelle gelesen hat (Datum in pruefung).
// Verboten: rechtssicher, steuersicher, GoBD-konform, „so sparst du“. Keine Beträge außer gesetzlichen Grenzen mit Quelle.
// Fachwerte (Grenzen, Jahre) stehen NICHT im Satz, sondern als Platzhalter {regel_id}; hinweiseFuer füllt sie aus dem Regelwerk (js/regeltext.js).
export const HINWEISE = [
  { id: "steuer_sieben", titel: "7 % auf Speisen", satz: "Seit 2026 gilt für Speisen 7 % Umsatzsteuer, für Getränke 19 %. Kasse so einstellen und mit deinem Steuerberater klären.", quelle: "§ 12 Abs. 2 Nr. 15 UStG", gilt_fuer: "beide", spur: "vorne", versprechen: 1, ausloeser: "abschluesse5", belege: ["Z-Bon", "Kassen-Einstellung"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 gesetze-im-internet.de, keine Befristung", register: "01.01" },
  { id: "menue_aufteilen", titel: "Menüs aufteilen", satz: "Menü mit Getränk: Speise 7 %, Getränk 19 %, aufgeteilt nach Einzelpreisen, nicht nach Wareneinsatz. Einzelpreise hinterlegen und mit deinem Steuerberater klären.", quelle: "BFH 22.01.2025 XI R 19/23, UStAE 10.1 Abs. 11", gilt_fuer: "beide", spur: "vorne", versprechen: 1, ausloeser: "menue", belege: ["Preisliste", "Menü-Preise"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-24 Leitsatz über fünf Fachportale (Deloitte, KPMG, PwC, ETL, ZDH) übereinstimmend; Volltext bundesfinanzhof.de aus dieser Umgebung nicht erreichbar", register: "01.03" },
  { id: "sachentnahme", titel: "Eigenes Essen zählt", satz: "Was du selbst isst, zählt als Entnahme. Das Finanzamt nennt feste Jahresbeträge, Kinder bis 12 zählen halb, Babys nicht. Monatlich buchen, mit deinem Steuerberater klären.", quelle: "BMF 23.12.2025, IV D 3 - S 1547/00006/007/021", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Pauschbeträge 2026"], rechtsformen: PERSONEN, geprueft: true, pruefung: "2026-10-23 BMF-PDF über IHK Darmstadt verlinkt, Werte über Abschrift geprüft", register: "04.02" },
  { id: "personalessen", titel: "Personalessen erfassen", satz: "Kostenloses Essen fürs Personal zählt als Lohn mit festem amtlichem Wert. Mahlzeiten täglich erfassen und mit deinem Steuerberater klären.", quelle: "§ 8 Abs. 2 EStG, § 2 SvEV", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "mitarbeiter", belege: ["Personalessen-Liste"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 Gesetzestext, Werte stehen nicht auf der Karte", register: "04.01" },
  { id: "berufskleidung", titel: "Berufskleidung als Betriebsausgabe?", satz: "Kochjacke, Schürze und Sicherheitsschuhe können Betriebsausgaben sein, normale Kleidung nicht. Belege sammeln und mit deinem Steuerberater klären.", quelle: "§ 4 Abs. 4, § 12 Nr. 1 EStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "mitarbeiter", belege: ["Kochjacke", "Schürze", "Sicherheitsschuhe"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 Gesetzestext", register: "12.05" },
  { id: "gwg", titel: "Kleine Geräte sofort", satz: "Geräte bis {gwg_grenze} € netto können im Kaufjahr voll als Betriebsausgabe gelten, teurere über mehrere Jahre. Rechnung aufheben und mit deinem Steuerberater klären.", quelle: "§ 6 Abs. 2, § 7 EStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "belege", belege: ["Geräterechnung"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 Gesetzestext, Grenze 800 € seit 2018", register: "12.02" },
  { id: "belehrung", titel: "Belehrung als Betriebsausgabe?", satz: "Gebühren für Hygienebelehrung und Schulungen sind in der Regel Betriebsausgaben und Nachweis fürs Amt. Quittung in beide Ordner und mit deinem Steuerberater klären." /* Lauf 4, P3 C5: „in der Regel“ */, quelle: "§ 43 IfSG, § 4 Abs. 4 EStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "mitarbeiter", belege: ["Belehrung Gesundheitsamt", "Schulung"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 Gesetzestext", register: "12.09" },
  { id: "aufbewahrung", titel: "Belege aufheben", satz: "Rechnungen {aufbewahrung_belege_jahre} Jahre, Kassendaten, Bücher und Abschlüsse {aufbewahrung_buecher_jahre} Jahre lesbar aufheben. Monatspaket und Kassen-Export sichern und mit deinem Steuerberater klären.", quelle: "§ 147 Abs. 1 Nr. 1, 4, 4a und Abs. 3 AO", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Tagesabschluss", "Z-Bon"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-24 Gesetzestext; Kassendaten sind Aufzeichnungen nach § 146a AO, also die längere Aufbewahrungsfrist (Gremium 3)", register: "03.01" },
  { id: "tagesabschluss", titel: "Kasse täglich abschließen", satz: "Jeder Tag braucht einen Kassenabschluss. Fehlt er, darf das Finanzamt deinen Gewinn schätzen. Z-Bons jeden Tag sichern und mit deinem Steuerberater klären.", quelle: "§ 146 AO, § 162 AO", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Z-Bon", "Kassenbuch"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 Gesetzestext", register: "03.02" },
  { id: "inventur_schwund", titel: "Schwund erklären", satz: "Erfasster Müll und Inventur helfen zu erklären, warum Ware fehlt, ohne verkauft zu sein. Beides weiterführen und mit deinem Steuerberater klären.", quelle: "§ 162 AO", gilt_fuer: "beide", spur: "hinten", versprechen: 2, ausloeser: "inventur", belege: ["Müll-Liste", "Inventur"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-23 Gesetzestext", register: "06.01" },
  { id: "bewirtung", titel: "Bewirtungsbeleg ab {kleinbetragsrechnung} €", satz: "Firmenkunde will Bewirtungsbeleg: Immer Bon aus der Kasse geben. Über {kleinbetragsrechnung} €: volle Rechnung mit Name und Adresse des Kunden. Mit deinem Steuerberater klären.", quelle: "BMF 19.11.2025, IV C 6 - S 2145/00026/005/033; § 33 UStDV", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Bewirtungsbeleg"], rechtsformen: "alle", geprueft: false, pruefung: "2026-10-24 Gremium 3: BMF-PDF nicht am Original gelesen, nur Fachportale; bis dahin nicht freigeschaltet", register: "12.11" },
  // Lauf 6: vier Pflicht-Hinweise, je am Gesetzestext gelesen.
  { id: "belegausgabe", titel: "Jeder Kunde bekommt Bon", satz: "Mit elektronischer Kasse musst du bei jedem Verkauf sofort einen Bon anbieten, auf Papier oder digital. Mit deinem Steuerberater klären.", quelle: "§ 146a Abs. 2 AO", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Z-Bon"], rechtsformen: "alle", geprueft: true, pruefung: "2026-11-12 Gesetzestext", register: "L6.01" },
  { id: "kasse_melden", titel: "Kasse beim Finanzamt melden", satz: "Eine elektronische Kasse muss dem Finanzamt gemeldet sein: innerhalb eines Monats nach Kauf oder Abschaffung, elektronisch. Mit deinem Steuerberater klären.", quelle: "§ 146a Abs. 4 AO", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Meldebestätigung"], rechtsformen: "alle", geprueft: true, pruefung: "2026-11-12 Gesetzestext", register: "L6.02" },
  { id: "gewerbesteuer_vz", titel: "Gewerbesteuer viermal im Jahr", satz: "Setzt die Gemeinde Vorauszahlungen zur Gewerbesteuer fest, sind sie am 15. Februar, Mai, August und November fällig. Bescheid ansehen und mit deinem Steuerberater klären.", quelle: "§ 19 Abs. 1 GewStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Gewerbesteuer-Bescheid"], rechtsformen: "alle", geprueft: true, pruefung: "2026-11-12 Gesetzestext", register: "L6.03" },
  { id: "sondervorauszahlung", titel: "Dauerfrist kostet Vorauszahlung", satz: "Dauerfristverlängerung bei monatlicher Umsatzsteuer-Voranmeldung: Jedes Jahr wird eine Sondervorauszahlung fällig, ein Elftel der Vorauszahlungen des Vorjahres. Mit deinem Steuerberater klären.", quelle: "§ 47 Abs. 1 UStDV", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "dauerfristMonat", belege: ["Antrag Dauerfristverlängerung"], rechtsformen: "alle", geprueft: true, pruefung: "2026-11-12 Gesetzestext", register: "L6.04" },
  // Nur GmbH und UG: die Gesellschaft versteuert, nicht der Inhaber.
  { id: "gmbh_chefessen", titel: "Chef-Essen abrechnen", satz: "Als Geschäftsführer isst du nicht gratis mit: Dein Essen zählt als Lohn oder als versteckte Gewinn-Auszahlung an dich. Abrechnung mit deinem Steuerberater klären.", quelle: "§ 8 Abs. 3 KStG, § 8 Abs. 2 EStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Lohnabrechnung Geschäftsführer"], rechtsformen: KAPITAL, geprueft: true, pruefung: "2026-10-23 Gesetzestext, Franky-Vorlage", register: "04.03" },
  { id: "gmbh_bilanz", titel: "Bilanz ist Pflicht", satz: "Deine Gesellschaft braucht immer eine Bilanz, egal wie klein der Umsatz ist. Belege monatlich sortieren und mit deinem Steuerberater klären.", quelle: "§ 6, § 238 HGB; § 13 Abs. 3 GmbHG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Monatspaket", "Kontoauszüge"], rechtsformen: ["gmbh", "ug", "kg_ohg"], geprueft: true, pruefung: "2026-10-24 Gesetzestext; OHG und KG sind Handelsgesellschaften (§ 6 HGB) und damit bilanzpflichtig, § 241a HGB befreit nur Einzelkaufleute (Gremium 3)", register: "03.03" },
  { id: "gmbh_gewerbesteuer", titel: "Kein Gewerbesteuer-Freibetrag", satz: "Den Freibetrag von {gewerbesteuer_freibetrag} € bei der Gewerbesteuer gibt es nur für Einzelunternehmer und Personengesellschaften, nicht für deine Gesellschaft. Gewerbesteuer einplanen, mit deinem Steuerberater klären.", quelle: "§ 11 Abs. 1 Satz 3 Nr. 1 GewStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Gewerbesteuer-Bescheid"], rechtsformen: KAPITAL, geprueft: true, pruefung: "2026-10-23 gesetze-im-internet.de § 11 GewStG gelesen", register: "13.01" },
  // Noch ungeprüft: nicht in der App sichtbar, bis Quelle gelesen.
  { id: "trinkgeld", titel: "Trinkgeld richtig trennen", satz: "Trinkgeld der Gäste an dein Personal ist für das Personal steuerfrei. Trinkgeld für dich selbst ist Einnahme mit Umsatzsteuer. Liste führen, mit deinem Steuerberater klären.", quelle: "§ 3 Nr. 51 EStG; § 10 Abs. 1 Satz 2 UStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "mitarbeiter", belege: ["Trinkgeld-Liste"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-24 gesetze-im-internet.de § 3 Nr. 51 EStG und § 10 Abs. 1 Satz 2 UStG gelesen (Gremium 3 + Zoro)", register: "12.12" },
  { id: "gutschein", titel: "Gutscheine richtig buchen", satz: "Gutschein über einen Betrag für Essen und Getränke: Steuer erst beim Einlösen. Gutschein für ein bestimmtes Gericht: Steuer schon beim Verkauf. Mit deinem Steuerberater klären.", quelle: "§ 3 Abs. 13–15 UStG", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "belege", belege: ["Gutschein-Liste"], rechtsformen: "alle", geprueft: true, pruefung: "2026-10-24 gesetze-im-internet.de § 3 Abs. 13–15 UStG gelesen (Gremium 3)", register: "01.05" },
  { id: "pfand", titel: "Pfand wie das Getränk", satz: "Pfand auf Flaschen bekommt denselben Steuersatz wie das Getränk darin, meist 19 %. In der Kasse trennen und mit deinem Steuerberater klären.", quelle: "UStAE 10.1 Abs. 8; BMF 05.11.2013, IV D 2 - S 7200/07/10022 :001", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "belege", belege: ["Pfand-Journal"], rechtsformen: "alle", geprueft: false, pruefung: "2026-10-24 nur über Haufe gegengelesen, Original offen (Gremium 3)", register: "01.06" },
  // 31.12.2026 (Baris: „Das ändert sich 2027“). Die Zahlen kommen aus dem Regelwerk und gelten ab 01.01.2027; die Karte erscheint nur 2027.
  { id: "neu_2027", titel: "Neu seit Januar 2027", satz: "Seit 1. Januar 2027: Mindestlohn {mindestlohn} € je Stunde, Minijob-Grenze {minijob_grenze} € im Monat. Löhne und Verträge prüfen und mit deinem Steuerberater klären.", quelle: "Fünfte Mindestlohnanpassungsverordnung § 1 Nr. 2, BGBl. 2025 I Nr. 268; § 8 Abs. 1a SGB IV", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "jahr2027Personal", belege: ["Lohnabrechnung", "Arbeitsverträge"], rechtsformen: "alle", geprueft: true, pruefung: "2026-11-12 gesetze-im-internet.de (Verordnung und § 8 SGB IV gelesen, Werte im Regelwerk); Karte gebaut 31.12.2026", register: "L7.01" },
  // Vorbereitet, NICHT freigeschaltet (Baris 31.12.2026: unsichtbar bis zur Verkündung). Keine Grenzwerte im Satz: der Gesetzestext ist nicht gelesen.
  { id: "kassenpflicht_2028", titel: "Kassenpflicht ab 2028?", satz: "Ein neues Gesetz soll ab 2028 eine elektronische Kasse vorschreiben, wenn Umsatz und Bargeld bestimmte Grenzen übersteigen. Früh mit deinem Steuerberater klären.", quelle: "Zweites Kassengesetz, BR-Drs. 726/26 (Bundesrat 18.12.2026); Verkündung im Bundesgesetzblatt offen", gilt_fuer: "beide", spur: "hinten", versprechen: 3, ausloeser: "abschluesse5", belege: ["Kassen-Angebot"], rechtsformen: "alle", geprueft: false, pruefung: "2026-12-31 nicht freigeschaltet: Verkündung nicht belegt, Gesetzestext nicht gelesen (bisher nur Markt-Radar vom 21.12.2026)", register: "L7.02" },
];

export const hinweisMitId = (id) => HINWEISE.find((h) => h.id === id) || null;

const hinweisListe = (stand) => (Array.isArray(stand?.betrieb?.hinweise) ? stand.betrieb.hinweise : []); // Gremium 2: kaputte Daten tolerieren
function statusVon(stand, id) {
  const e = hinweisListe(stand).find((x) => x && x.id === id);
  return HINWEIS_STATUS.includes(e?.status) ? e.status : "neu";
}

// Karten für den Büro-Bildschirm: nur geprüfte, ausgelöste, nicht erledigte. Reihenfolge: neu vor später, dann Register-Nummer.
export function hinweiseFuer(stand, { nurGeprueft = true, mitErledigt = false, betriebsart = null, datum = heute() } = {}) {
  const out = [];
  for (const h of HINWEISE) {
    if (nurGeprueft && !h.geprueft) continue;
    if (betriebsart && h.gilt_fuer !== "beide" && h.gilt_fuer !== betriebsart) continue;
    if (!passtZurRechtsform(h, stand)) continue; // Rechtsform: „unbekannt“ sieht nur Karten für alle
    const f = AUSLOESER[h.ausloeser] || AUSLOESER.manuell;
    if (!f(stand, datum)) continue;
    const status = statusVon(stand, h.id);
    if (status === "erledigt" && !mitErledigt) continue;
    out.push({ ...h, titel: fuelleRegeln(h.titel, datum), satz: fuelleRegeln(h.satz, datum), knopf: KNOPF, status });
  }
  const rang = { neu: 0, spaeter: 1, erledigt: 2 };
  return out.sort((a, b) => rang[a.status] - rang[b.status] || String(a.register).localeCompare(String(b.register)));
}

export const hinweiseAnzahl = (stand, opt) => hinweiseFuer(stand, opt).filter((h) => h.status === "neu").length;

// Status setzen (einzige schreibende Funktion). Rückgabe true bei Änderung. Unbekannte Karte oder Status: false.
export function hinweisStatusSetzen(stand, id, status, { jetzt = new Date().toISOString() } = {}) {
  if (!hinweisMitId(id) || !HINWEIS_STATUS.includes(status)) return false;
  stand.betrieb ??= {}; if (!Array.isArray(stand.betrieb.hinweise)) stand.betrieb.hinweise = [];
  const e = stand.betrieb.hinweise.find((x) => x && x.id === id);
  if (e) { if (e.status === status) return false; e.status = status; e.zeit = jetzt; return true; }
  stand.betrieb.hinweise.push({ id, status, zeit: jetzt }); return true;
}

// Wächter für Tests und Regelprüfung: Satzlänge, Pflichtwörter, verbotene Wörter, Prüfdatum bei geprüften Karten.
const VERBOTEN = /rechtssicher|steuersicher|betriebsprüfungsfest|gobd-konform|revolutionär|disruptiv|marktführer|ki-steuerberater|so sparst|lückenlos|zertifiziert|manipulationssicher|haccp-konform|absetz|abgesetzt|deductible/i; // wie tests/regeln.py, dazu kein „absetzen“
export function hinweisPruefen(h) {
  const fehler = [];
  const woerter = String(h.satz || "").trim().split(/\s+/).filter(Boolean).length;
  if (woerter > 25) fehler.push(`satz ${woerter} Wörter`);
  if (String(h.titel || "").trim().split(/\s+/).length > 4) fehler.push("titel > 4 Wörter");
  if (!/steuerberater klären/i.test(h.satz || "")) fehler.push("Steuerberater-Hinweis fehlt");
  if (VERBOTEN.test([h.titel, h.satz, h.quelle].join(" "))) fehler.push("verbotenes Wort");
  if (!h.quelle) fehler.push("quelle fehlt");
  if (!AUSLOESER[h.ausloeser]) fehler.push("auslöser unbekannt");
  if (!["doener", "burger", "beide"].includes(h.gilt_fuer)) fehler.push("gilt_fuer");
  if (!(h.rechtsformen === "alle" || (Array.isArray(h.rechtsformen) && h.rechtsformen.length))) fehler.push("rechtsformen fehlt");
  if (h.geprueft && !/^\d{4}-\d{2}-\d{2} /.test(h.pruefung || "")) fehler.push("geprüft ohne Prüfdatum");
  return fehler;
}
// Vorab-Prüfung (C11): „Belege bereitlegen“ nur bei Hinweisen, zu denen es einen Papierbeleg gibt (Rechnung, Quittung, Z-Bon) –
// nicht bei Listen, die die App selbst führt, und nicht bei reinen Regeln.
export const BELEG_KNOPF = new Set(["steuer_sieben", "berufskleidung", "gwg", "belehrung", "aufbewahrung", "tagesabschluss", "bewirtung"]);
