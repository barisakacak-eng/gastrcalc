import { MENUE_GERICHTE, MENUE_WAREN_FOTO } from "./data/burger_ergaenzung.js";
// Trennung 2: Bildzuordnung per Regeln – welches Foto/Piktogramm zu einem Gericht oder einer Ware gehört.
// Gibt nur Namen zurück (foto/<name>.webp, bilder/<name>.svg), kein HTML. Vorher in js/screens/vergleich.js und js/screens/muell.js.
import { fotoSlug } from "./util.js";
import { FOTOS } from "./data/fotos.js";

// Bild je Gericht: eigenes Foto (später), sonst Foto der Familie (foto/g-*.webp), sonst Sanjis Piktogramm (bilder/g-*.svg)
const PIKTO = { doener: "g-doener", "haehnchen-doener": "g-doener", wrap: "g-duerum", "falafel-wrap": "g-duerum", "doener-teller": "g-teller", teller: "g-teller", "falafel-teller": "g-teller",
  "doener-box": "g-box", lahmacun: "g-lahmacun", pide: "g-pide", seele: "g-seele", pizza: "g-pizza", nudeln: "g-nudeln", boerek: "g-boerek", falafel: "g-falafel",
  "doener-salat": "g-salat", salat: "g-salat", pommes: "g-pommes", burger: "g-burger", currywurst: "g-currywurst", wurst: "g-currywurst", "asia-nudeln": "g-asia-nudeln", "pad-thai": "g-asia-nudeln", "asia-reis": "g-asia-nudeln" };
const FOTO = { "haehnchen-doener": "g-doener", "falafel-wrap": ["g-falafel-wrap", "g-falafel"], wrap: "g-duerum", teller: "g-doener-teller", "falafel-teller": "g-falafel-teller", "doener-salat": "g-salat",
  shawarma: "g-duerum", pljeskavica: "g-cevapi", sosse: "g-sosse" };
// Fallback nach Name (erste passende Regel) und nach Katalogbereich, wenn die Familie kein Foto hat (Prüfung 15.10.)
const NAME_FOTO = [[/adana|urfa/i, "g-adana", "g-koefte"], [/^(?!.*(h[äa]hnchen|chicken|tavuk|pute|k[äa]se|halloumi|gem[üu]se|obst|garnele|fisch)).*spie(ß|ss)/i, "g-adana", "g-koefte"] /* 01.01.2027: Hähnchen- und Käsespieß bekamen den Hackspieß */, [/lasagne/i, "g-lasagne", "g-auflauf"], [/sucuk/i, "g-sucuk"], [/suppe|[çc]orba/i, "g-suppe"],
  [/reis|pilav/i, "g-reis"], [/gem[üu]se/i, "g-gemuese"], [/schnitzel/i, "g-fleischgericht"], [/fr[üu]hst[üu]ck/i, "g-fruehstueck"], [/kuchen|torte/i, "g-kuchen"],
  [/cappuccino|\blatte\b|macchiato|flat white|milchkaffee/i, "g-cappuccino", "g-kaffee"], [/aperol|\bspritz\b(?! ?geb[äa]ck)|sprizz/i, "g-aperol-spritz", "g-cocktail"], [/\bgin\b/i, "g-gin-tonic", "g-cocktail"], [/mojito|caipi|\bhugo\b/i, "g-mojito", "g-cocktail"],
  [/(?<![a-zäöüß])cocktail|cuba libre|whisky sour|longdrink|daiquiri|colada|tequila sunrise|moscow mule|sex on the beach/i, "g-cocktail"], [/orangensaft|o-saft/i, "g-orangensaft-0-2-l", "d-saft", "g-getraenk"],
  [/hausgemacht.*limo|zitronen?limo|limonata|lemonade/i, "g-hausgemachte-limonade-0-4-l", "d-limo", "g-getraenk"],
  [/kaffee|espresso|cappuccino|\blatte\b|flat white|kakao|hei(ß|ss)e schokolade|chai/i, "g-kaffee"] /* \blatte\b: „Grillplatte“ bekam den Kaffee */, [/eis\b|eisbecher/i, "g-eis"], [/bier|pils|radler/i, "g-bier"], [/ayran/i, "g-ayran"],
  [/fanta|orangenlimo/i, "d-fanta-0-2-l", "d-limo", "g-getraenk"], [/sprite|7.?up|seven.?up|gazoz(?:u|lar[ıi]?)?(?![a-zäöüßı])|uluda[gğ]$/i, "d-gazoz", "g-getraenk"], [/schorle|ginger ale|almdudler/i, "d-apfelschorle", "d-saft", "g-getraenk"], [/cola/i, "d-cola", "g-getraenk"], [/wasser|sprudel/i, "d-wasser", "g-getraenk"],
  [/eistee|ice ?tea/i, "d-eistee", "g-getraenk"], [/(?:saft|schorle)(?![a-zäöüß])/i, "d-saft", "g-getraenk"], [/limo(?:nade)?(?![a-zäöüß])|orange/i, "d-limo", "g-getraenk"], // 01.01.2027: Fanta bekam die Cola-Dose, Orangensaft die Limo-Dose (Saft steht jetzt vor „orange“)
  [/[çc]ay|\btee\b/i, "d-tee", "g-getraenk"], [/energy/i, "d-energy", "g-getraenk"], [/getr[äa]nk/i, "g-getraenk"], [/pommes|fries/i, "g-pommes"], [/falafel/i, "g-falafel"], [/salat/i, "g-salat"],
  [/pizza/i, "g-pizza"], [/burger/i, "g-burger"], [/b[öo]rek/i, "g-boerek"], [/lahmacun/i, "g-lahmacun"], [/pide/i, "g-pide"], [/d[üu]r[üu]m|wrap/i, "g-duerum"],
  [/d[öo]ner/i, "g-doener"], [/currywurst/i, "g-currywurst"], [/wurst/i, "g-wurst"], [/nudel|pasta|spaghetti|penne/i, "g-nudeln"], [/nugget|wings|fingerfood/i, "g-fingerfood"], [/tantuni|yufka/i, "g-duerum"], [/bifteki/i, "g-koefte"], [/hot ?dog/i, "g-wurst"], [/belegt|croissant/i, "g-fruehstueck"]];
const BEREICH_FOTO = { doener: "g-doener", pizza: "g-pizza", burger: "g-burger", currywurst: "g-currywurst", asia: "g-asia-reis", salat: "g-salat", fingerfood: "g-fingerfood",
  beilagen: "g-pommes", alkoholfrei: "g-getraenk", suppe: "g-suppe", kuchen: "g-kuchen", kaffee: "g-kaffee", fruehstueck: "g-fruehstueck", eis: "g-eis", bier: "g-bier", fleischgericht: "g-fleischgericht" };
// 01.01.2027 (Bild-Bestandsaufnahme): Diese Namen schlagen die Rezept-Familie. Vorher bekam „Köfte Teller“ den Dönerteller, „Kebab Spieß“ den Döner im Brot,
// „Calzone“ das Döner-Baguette, „Spaghettieis“ die Nudeln, „Wiener Schnitzel“ und „Frikadelle“ die Bratwurst, „Frühstücksteller“ den Dönerteller.
const VOR_FAMILIE = [[/(?:h[äa]hnchen|chicken|tavuk|puten?)[ -]?(?:spie(?:ß|ss)|[şs]i[şs])/i, "g-haehnchenspiess-mit-dip"], // 01.01.2027: Einzelbilder aus Sanjis Bildauftrag B, siehe unten VOR_FAMILIE_B
  [/adana|urfa|(?:kebab|kebap|lamm|hack|k[öo]fte|[şs]i[şs])[ -]?spie(?:ß|ss)/i, "g-adana"], [/[çc]evap/i, "g-cevapi"], [/k[öo]fte|frikadelle|bulette/i, "g-koefte"],
  [/fr[üu]hst[üu]ck/i, "g-fruehstueck"], [/calzone|pizzabr[öo]tchen/i, "g-pizza"], [/spaghetti.?eis|eisbecher|\beis\b/i, "g-eis"], [/schnitzel/i, "g-fleischgericht"],
  [/(?:chicken|h[äa]hnchen|crispy).*burger/i, "g-burger"],
  // 01.01.2027 (Freigabe Baris): die 74 eingeschalteten Fotos auch für verwandte Namen – „Spaghetti Napoli“, „Linsensuppe“, „Cheesecake“, „Onion Rings“ …
  [/margherita|pizza marg[ae]rita/i, "g-pizza-margherita"], [/pizza.*(?:salami|sucuk)|(?:salami|sucuk).*pizza/i, "g-pizza-salami"],
  [/spaghetti.*(?:bolognese|napoli|pomodoro|tomate)|(?:nudeln|pasta).*bolognese/i, "g-spaghetti-bolognese"], [/arrabb?iata/i, "g-penne-arrabiata"],
  [/tomaten(?:creme)?suppe/i, "g-tomatensuppe"], [/linsen.?(?:suppe|eintopf)|mercimek|bohnen.?suppe/i, "g-linsensuppe"],
  [/(?:griechisch|bauern|[çc]oban).*sala|sala.*(?:griechisch|bauern)/i, "g-griechischer-salat"], [/thunfisch.?sala/i, "g-thunfischsalat"], [/bohnensalat/i, "g-bohnensalat"], [/salatteller|bunter salat|beilagensalat/i, "g-salatteller"],
  [/k[äa]sekuchen|cheesecake/i, "g-kaesekuchen-stueck"], [/^(?!.*(?:egg|\bei\b|mc|bacon|sausage|english|fr[üu]hst)).*muffin/i, "g-muffin"], [/tiramisu/i, "g-tiramisu-portion"], [/schoko(?:laden)?torte|brownie|sacher/i, "g-schokotorte"],
  [/schoko(?:laden)?kuchen|lava ?cake/i, "g-schokoladenkuchen-stueck"], [/baklava/i, "g-baklava"],
  [/onion ?rings?|zwiebelringe/i, "g-zwiebelringe"], [/mozzarella.?sticks/i, "r-mozzarella-sticks-tk"], [/falafel.?(?:box|bowl)/i, "g-falafel-box"],
  [/^h[äa]hnchen(?:brust|filet|brustfilet)(?: (?:mit|vom|gegrillt|natur|teller)\b.*)?$/i, "g-haehnchenbrust-mit-gemuese"],
  [/backfisch|fischfilet|fish ?(?:&|and|n) ?chips|seelachs/i, "g-backfisch"], [/^brot$|brotkorb|portion brot|scheiben? brot/i, "g-brotlaib"]];
const GETRAENK_FOTO = /ayran|getraenk|kaffee|bier|^d-|cappuccino|aperol|gin-tonic|mojito|cocktail|orangensaft|limonade|g-tee|g-cola|mineralwasser/; // Fotos, die ein Getränk zeigen
const VOR_TRAEGER = /pizza|pide|burger|d[üu]r[üu]m|wrap|lahmacun|sandwich/i;
export function fotoName(g) {
  g = { ...g, name: g.vorlageName || g.name }; // Perfektionswoche: Fotos hängen am deutschen Vorlagennamen, auch wenn der Wirt türkisch oder englisch benennt
  const f = g.rezeptFamilie || "";
  const menue = MENUE_GERICHTE.find((v) => v.name === (g.vorlageName || g.name));
  if (menue && FOTOS.has(menue.foto)) return menue.foto;
  // Ein altes Foto namens "Döner Kebab" zeigt in Wirklichkeit einen Wrap/Dürüm.
  // Türkischer Döner im Brot erhält daher immer das fachlich richtige Brot-Motiv.
  const nameFoto = "g-" + fotoSlug(g.name);
  const pilotGericht = [
    [/d[öo]ner[ -]?teller/i, "g-doener-teller"],
    [/d[öo]ner[ -]?box/i, "g-doener-box"],
    [/dopp(?:el|le).*smash|double.*smash/i, "g-double-smash-burger"],
    [/cheese.?burger/i, "g-cheeseburger"],
    [/smash.?burger/i, "g-burger"],
    [/burger.*men[üu]/i, "g-burger-menue"]
  ].find(([re]) => re.test(g.name || ""));
  const kandidaten = [...(pilotGericht ? [pilotGericht[1]] : []),
    nameFoto === "g-doener-kebab" ? "g-doener" : nameFoto]; // Einzelbild je Gericht zuerst (Bildliste), dann Familie, Name, Bereich
  if (g.klasse === "getraenk") for (const [re, ...namen] of NAME_FOTO) if (re.test(g.name || "") && namen.some((n) => GETRAENK_FOTO.test(n))) { kandidaten.push(...namen); break; } // Getränk nie mit Gerichtfoto; Kaffee und Bier haben eigene Fotos (vorher: rote Dose)
  if (g.klasse === "getraenk") kandidaten.push("g-getraenk");
  // Gegenprüfung 01.01.2027: Steht das Wort nur als Belag auf einer Pizza, Pide, im Burger oder Dürüm („Pizza Köfte“, „Schnitzelburger“, „Adana Dürüm“), gilt weiter die Familie
  if (g.klasse !== "getraenk") { const vor = VOR_FAMILIE.find(([re]) => re.test(g.name || "")); const art = /burger/i.test(g.name || "") ? "burger" : /pizza/i.test(g.name || "") ? "pizza" : VOR_TRAEGER.test(g.name || "") ? "anderer" : null; // Margherita Burger, Pide Margherita: kein Pizza-Bild
    if (vor && (!art || vor[1].startsWith("g-" + art))) kandidaten.push(vor[1]); }
  if (f) kandidaten.push(...[].concat(FOTO[f] || "g-" + f));
  for (const [re, ...namen] of NAME_FOTO) if (re.test(g.name || "")) { kandidaten.push(...namen); break; }
  if (g.bereich) kandidaten.push(BEREICH_FOTO[g.bereich]);
  if (g.klasse === "getraenk") kandidaten.push("g-getraenk");
  return kandidaten.find((n) => n && FOTOS.has(n)) || null;
}
// Trennung 2: Bildquelle eines Gerichts ohne HTML – { eigen } (Ablage-Verweis, Piktogramm als Platzhalter), { foto } oder { pikto }.
export const piktoName = (g) => PIKTO[g.rezeptFamilie || ""] || "g-teller";
export function gerichtBildQuelle(g) {
  const pikto = piktoName(g);
  if (g.foto) return { eigen: g.foto, pikto };
  const name = fotoName(g);
  return name ? { foto: name } : { pikto };
}

// Bild für Rohware, Verpackung und Getränke (Prüfung 15.10.: Reihenfolge zählt, die erste passende Regel gewinnt)
const VERP = [[/handschuh/i, "v-handschuhe"], [/tragetasche|tasche/i, "v-tragetasche"], [/t[üu]te/i, "v-doenertuete"], [/alu|folie/i, "v-alufolie"], [/men[üu]/i, "v-menueschale"],
  [/karton/i, "v-pizzakarton"], [/pommes/i, "v-pommesschale"], [/dressing|so(ß|ss)e|dip|sauce/i, "v-dressingbecher"], [/salat/i, "v-salatschale"], [/burger/i, "v-burgerbox"],
  [/box|asia|nudel/i, "v-asiabox"], [/becher|cup/i, "v-becher"], [/serviette|papier/i, "v-serviette"]];
const WARE = [[/brot|fladen|wrap|yufka|lavash|bun\b|br[öo]tchen|baguette|toast|tortilla/i, "w-brot"], [/onion|stick|nugget|frikandel|fingerfood|wings/i, "w-fingerfood-tk"],
  [/so(ß|ss)e|sauce|mayo|ketchup|dip|dressing|remoulade|aioli|hummus|ajvar|senf|pesto|tzatziki|cac[iı]k/i, "w-sosse"],
  [/gew[üu]rz|salz|pfeffer|oregano|pulver|kreuzk|kumin|flocken|pul biber|sumach|thymian|zimt/i, "w-gewuerz"], [/joghurt|quark|sahne|schmand|cr[eè]me/i, "w-joghurt"],
  [/falafel/i, "w-falafel"], [/sucuk/i, "w-sucuk"], [/salami/i, "w-salami"], [/schinken/i, "w-schinken"], [/patty|hackfleisch/i, "w-hack"], [/d[öo]ner|gyros|kalb|lamm|rind/i, "w-doenerfleisch"], // Patty/Hack vor „rind“
  [/h[äa]hnchen|chicken|pute|truthahn/i, "w-haehnchen"], [/spie(ß|ss)/i, "w-doenerfleisch"], [/hack|patty|k[öo]fte|cevapi/i, "w-hack"], [/wurst|krakauer|wiener/i, "w-wurst"],
  [/feta|hirten|schafsk|wei(ß|ss)k[äa]se/i, "w-feta"], [/k[äa]se|mozzarella|cheddar|gouda|emmentaler|halloumi/i, "w-kaese"], [/thunfisch/i, "w-thunfisch"],
  [/champignon|pilz/i, "w-champignon"], [/peperoni|jalape|chili/i, "w-peperoni"], [/paprika/i, "w-paprika"], [/knoblauch/i, "w-knoblauch"], [/zwiebel/i, "w-zwiebel"],
  [/gurke/i, "w-gurke"], [/tomate/i, "w-tomate"], [/salat|eisberg|rucola|lollo/i, "w-salat"], [/petersilie|basilikum|minze|dill|kr[äa]uter|koriander/i, "w-petersilie"],
  [/kohl/i, "w-kohl"], [/spinat/i, "w-spinat"], [/mais/i, "w-mais"], [/(ö|oe)l(\s|$)|frittier/i, "w-oel"], [/olive/i, "w-oliven"], [/ananas/i, "w-ananas"], [/zitrone|limette/i, "w-zitrone"], [/salatmix|salatmischung/i, "w-salatmix"],
  [/nudel|penne|spaghetti|fusilli|tagliatelle|lasagne/i, "w-nudeln"], [/reis|basmati|bulgur|couscous/i, "w-reis"], [/mehl|teig|hefe/i, "w-mehl"], [/\bei(er)?\b/i, "w-ei"],
  [/pommes|kroketten|wedges|kartoffel/i, "w-pommes-tk"]];
const GETRAENK = [[/ayran/i, "g-ayran"], [/schorle|ginger ale/i, "d-apfelschorle"], [/cola|fanta|sprite|dose/i, "d-cola"], [/wasser|sprudel/i, "d-wasser"], [/limo|orange/i, "d-limo"], [/eistee|ice ?tea/i, "d-eistee"],
  [/[çc]ay|\btee\b/i, "d-tee"], [/energy|red ?bull/i, "d-energy"], [/saft|schorle/i, "d-saft"], [/gazoz/i, "d-gazoz"]];
// Echte Fotos (Sanji Welle 3, r-* und v-*), sobald vorhanden; sonst bleibt das Piktogramm
const R_ALIAS = { "w-doenerfleisch": (n) => /h[äa]hnchen|pute/i.test(n) ? "r-haehnchenspiess" : /geschnitten|kg|gegart/i.test(n) ? "r-doener-geschnitten" : "r-doenerspiess",
  "w-kohl": (n) => /wei(ß|ss)/i.test(n) ? "r-weisskohl" : "r-rotkohl", "w-kaese": (n) => /mozzarella/i.test(n) && !/gerieben/i.test(n) ? "r-mozzarella" : "r-pizzakaese",
  "w-ei": () => "r-eier", "w-sosse": (n) => /kr[äa]uter/i.test(n) ? "r-kraeutersauce" : /pizza|tomate/i.test(n) ? "r-pizzasosse" /* Vorab-Prüfung D: kein Ketchup-Foto für Kräuter- oder Pizzasoße; seit 01.01.2027 eigene Fotos */ : /curry/i.test(n) ? "r-currysauce" : /joghurt|cac[iı]k|tzatziki|zaziki/i.test(n) ? "r-joghurtsauce" : /knoblauch|wei(ß|ss)/i.test(n) ? "r-knoblauchsauce" : /scharf|chili|acı/i.test(n) ? "r-scharfe-sosse" : "r-ketchup-mayo",
  "w-brot": (n) => /baguette/i.test(n) ? "r-baguette" : /pita|brottasche|d[öo]nertasche/i.test(n) ? "r-pita-tasche" : /yufka|wrap|d[üu]r[üu]m|lavash|tortilla/i.test(n) ? "r-yufka" : /vollkorn.*(bun|br[öo]tchen)/i.test(n) ? "r-vollkorn-bun" : /burger.*(bun|br[öo]tchen)|\bbun\b/i.test(n) ? "r-burger-bun" : /br[öo]tchen/i.test(n) ? "r-buns" : "r-fladenbrot",
  "w-falafel": () => "r-falafel-tk", "w-reis": (n) => /bulgur/i.test(n) ? "r-bulgur" : /couscous|kuskus/i.test(n) ? "r-couscous" : "r-reis",
  "w-nudeln": (n) => /penne/i.test(n) ? "r-penne" : /band|tagliatelle/i.test(n) ? "r-bandnudeln" : "r-nudeln", "w-haehnchen": (n) => /brust|filet/i.test(n) ? "r-haehnchenbrust" : /streifen|geschnetzelt/i.test(n) ? "r-putenstreifen" : "r-haehnchen",
  "w-fingerfood-tk": (n) => /nugget/i.test(n) ? "r-haehnchen-nuggets" : /mozzarella/i.test(n) ? "r-mozzarella-sticks-tk" : "r-fingerfood-tk", "w-mehl": (n) => /pide/i.test(n) ? "r-pide-teig" : /pizza/i.test(n) ? "r-pizzateig" : /lahmacun/i.test(n) ? "r-lahmacun-teig" : "r-mehl", "w-hack": (n) => /patty/i.test(n) ? "r-patty" : "r-hack" };
const fotoFuer = (n, name) => { const kand = n.startsWith("v-") ? n : R_ALIAS[n] ? R_ALIAS[n](name) : "r-" + n.slice(2); return FOTOS.has(kand) ? kand : null; };
// Trennung 2: Bildquelle einer Ware ohne HTML – { foto } (foto/<name>.webp) oder { pikto } (bilder/<name>.svg).
export function wareBildQuelle(x) {
  const menueFoto = MENUE_WAREN_FOTO[x.name];
  if (menueFoto) return FOTOS.has(menueFoto) ? { foto: menueFoto } : { pikto: "w-ware" };
  // Einzelbild je Artikel zuerst (Bildliste: r-/v-/d- + fotoSlug(Name)), dann Sammelbild, dann Piktogramm
  const eigen = (x.gruppe === "verpackung" ? "v-" : x.gruppe === "getraenk" || x.gruppe === "spirituose" ? "d-" : "r-") + fotoSlug(x.name);
  if (FOTOS.has(eigen)) return { foto: eigen };
  // PILOTBURGER: ein sachlich falsches Foto ist schlechter als ein klares Piktogramm.
  // Cheddar sind Scheiben (nicht geriebener Pizzakäse); Burgersoße ist keine Ketchup-/Mayoflasche.
  if (/cheddar/i.test(x.name || "")) return FOTOS.has("r-cheddar") ? { foto: "r-cheddar" } : { pikto: "r-cheddar" };
  if (/burger\s*so(ß|ss)e|burger\s*sauce|burgersauce|burgerdressing/i.test(x.name || "")) return FOTOS.has("r-burgersauce") ? { foto: "r-burgersauce" } : { pikto: "r-sauce" };
  if (/pickles|essig\s*gurken|gewürz\s*gurken/i.test(x.name || "")) return FOTOS.has("r-pickles") ? { foto: "r-pickles" } : { pikto: "r-pickles" };
  if (x.gruppe === "getraenk") return { foto: (GETRAENK.find(([re, n]) => re.test(x.name) && FOTOS.has(n)) || [])[1] || "g-getraenk" };
  const liste = x.gruppe === "verpackung" ? VERP : WARE;
  const n = (liste.find(([re]) => re.test(x.name)) || [])[1] || "w-ware";
  const foto = fotoFuer(n, x.name);
  if (foto) return { foto };
  // Facelift 1.0: Burger-Rohwaren erhalten eigene lokale, lizenzfreie Piktogramme,
  // falls der Betrieb noch kein Produktfoto besitzt (bestehende Food-Fotos haben Vorrang).
  const burgerPikto = [
    [/\bpatty\b|burgerfleisch|burger-patty/i, "r-patty"],
    [/burgerbr[öo]tchen|burger[ -]?bun|hamburgerbr[öo]tchen/i, "r-burgerbroetchen"],
    [/cheddar/i, "r-cheddar"],
    [/burgersauce|burger[ -]?so(ß|ss)e|burgerdressing/i, "r-sauce"]
  ].find(([re]) => re.test(x.name || ""));
  return { pikto: burgerPikto ? burgerPikto[1] : /zitrone|salatmix/.test(n) ? "w-ware" : n };
}
