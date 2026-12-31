"""Zeki nie verzerrt (31.12.2026, Baris E14: „Am Anfang und jetzt ist Zeki so verformt.“).
Geht den Erststart Schritt für Schritt durch (Sprache → Code → Laden → Karte → Geräte → Kosten → Fertig), danach Heute, Müll, Kühlung, Putzen, Karte und Büro,
und misst auf jedem Bildschirm jedes sichtbare Zeki-Bild: Breite/Höhe am Bildschirm gegen das natürliche Seitenverhältnis der Datei.
Mehr als 2 % Abweichung = Fehler. (Bei object-fit contain/cover/none/scale-down verzerrt der Browser nicht; gemessen wird dann nur, dass das Bild sichtbar ist.)
Vorher: Start und Fertig zeigten die Figur 116 × 113 statt 164 × 113 (object-fit: fill), also ≈ 29 % zu schmal.
Aufruf: DURCHLAUF_PORT=8873 python3 tests/zeki_nie_verzerrt_browser.py   · Größen: ZV_GROESSEN=390x844,360x740"""
import asyncio, os, sys, pathlib, subprocess, time
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import nav_hilfe
from playwright.async_api import async_playwright
APP = pathlib.Path(__file__).parent.parent; PORT = int(os.environ.get("DURCHLAUF_PORT", "8873"))
GROESSEN = [tuple(int(x) for x in g.split("x")) for g in os.environ.get("ZV_GROESSEN", "390x844,360x740,320x568").split(",")]
GRENZE = 2.0
MESSEN = """() => [...document.querySelectorAll('img')].filter((i) => /zeki/i.test(i.currentSrc || i.src) && i.naturalWidth > 0).map((i) => {
  const b = i.getBoundingClientRect(); const s = getComputedStyle(i); if (b.width < 1 || b.height < 1 || s.visibility === 'hidden' || s.display === 'none') return null;
  const soll = i.naturalWidth / i.naturalHeight, ist = b.width / b.height;
  return { bild: (i.currentSrc || i.src).split('/').slice(-2).join('/'), b: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, fit: s.objectFit, abw: Math.round(Math.abs(ist / soll - 1) * 1000) / 10 }; }).filter(Boolean)"""

# Zekis Bild darf nicht in seinen Satz ragen (Code-Prüfung 31.12.2026: bei 360 × 740 lag die 164 px breite Figur bis 38 px über der Textspalte).
UEBERLAPPT = """() => { const innen = document.querySelector('.gc-buehne .gc-buehne-innen'); if (!innen) return 0;
  const text = innen.querySelector('.gc-buehne-text'); const bild = innen.querySelector('.gc-figur img'); if (!text || !bild) return 0;
  const s = getComputedStyle(bild); if (s.visibility === 'hidden' || s.display === 'none') return 0;
  const a = text.getBoundingClientRect(), b = bild.getBoundingClientRect(); if (a.width < 1 || b.width < 1) return 0;
  return Math.round(Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * 10) / 10; }"""

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=str(APP), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8); fehler = []; befunde = []; gemessen = 0
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for (breite, hoehe) in GROESSEN:
                ctx = await b.new_context(viewport={"width": breite, "height": hoehe}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="de-DE", timezone_id="Europe/Berlin")
                pg = await ctx.new_page(); pg.on("pageerror", lambda e: fehler.append(str(e)))
                async def miss(name, pflicht=True):
                    nonlocal gemessen
                    await pg.wait_for_timeout(700)  # Auftritt und Überblendung abwarten
                    m = await pg.evaluate(MESSEN); gemessen += len(m)
                    if pflicht and not m: befunde.append(f"{breite}x{hoehe} {name}: kein Zeki-Bild sichtbar")
                    ragt = await pg.evaluate(UEBERLAPPT)
                    if ragt > 2: print(f"FEHLT {breite}x{hoehe} {name}: Zeki ragt {ragt} px in den Text"); befunde.append(f"{breite}x{hoehe} {name}: Zeki ragt {ragt} px in seinen Satz")
                    for x in m:
                        verzerrt = x["fit"] == "fill" and x["abw"] > GRENZE
                        print(("FEHLT " if verzerrt else "ok   ") + f"{breite}x{hoehe} {name}: {x['bild']} {x['b']} × {x['h']} ({x['fit']}), Abweichung {x['abw']} %")
                        if verzerrt: befunde.append(f"{breite}x{hoehe} {name}: {x['bild']} ist {x['abw']} % verzerrt ({x['b']} × {x['h']})")
                async def weiter(schritt):
                    for _ in range(3):
                        await pg.click('[data-a="weiter"]')
                        for _ in range(30):
                            await pg.wait_for_timeout(100)
                            if await pg.evaluate("window.__gastrocalc.stand.schrittId") == schritt: await pg.wait_for_timeout(200); return
                    raise AssertionError("Schritt nicht erreicht: " + schritt)
                await pg.goto(f"http://127.0.0.1:{PORT}/index.html"); await pg.wait_for_selector('[data-f="sprache-wahl"]', timeout=20000); await pg.wait_for_timeout(1500)
                await miss("Start (Sprache)")
                await pg.select_option('[data-f="sprache-wahl"]', "de"); await pg.click('[data-a="sprache"][data-wert="de"]'); await pg.wait_for_timeout(1200)
                if await pg.locator('[data-a="bio-einrichten"]').count():
                    await miss("Code"); await pg.click('[data-a="weiter"]'); await pg.wait_for_timeout(800)
                await pg.wait_for_selector('[data-a="laden-art"]', timeout=15000)
                await pg.fill('[data-f="betrieb.name"]', "Döner Test"); await pg.click('[data-a="laden-art"][data-wert="doener"]'); await miss("Laden-Art")
                await weiter("karte-foto"); await miss("Karte")
                await weiter("kuehl-schnell"); await miss("Geräte")
                await weiter("geld"); await miss("Kosten")
                await weiter("fertig-schnell"); await miss("Fertig")
                await pg.locator('[data-a="ob-fertig"].s2los').first.click()
                await pg.wait_for_selector('[data-a="menue-auf"], [data-a="foto-abbrechen"]', timeout=20000)
                if await pg.locator('[data-a="foto-abbrechen"]').count(): await pg.click('[data-a="foto-abbrechen"]')
                # Im Laden kann gerade Zekis Auftritt laufen (die Bühnen-Figur ist dann kurz unsichtbar): messen, was zu sehen ist, aber kein Bild verlangen.
                await nav_hilfe.geh(pg, "start"); await miss("Heute mit Rundgang", pflicht=False)
                await nav_hilfe.rundgang_weg(pg); await miss("Heute", pflicht=False)
                for ziel in ["muell", "kuehl", "putzplan", "karte"]:
                    await nav_hilfe.geh(pg, ziel); await miss(ziel, pflicht=False)
                await nav_hilfe.ins_buero(pg); await miss("Büro", pflicht=False)
                await ctx.close()
            await b.close()
    finally:
        srv.terminate()
    if fehler: befunde.append("Seitenfehler: " + "; ".join(fehler[:3]))
    if gemessen < 7 * len(GROESSEN): befunde.append(f"zu wenig gemessen ({gemessen} Bilder) – der Test sieht Zeki nicht mehr")
    print(f"ZEKI-VERZERRT: {gemessen} Bilder gemessen, {len(befunde)} Befunde")
    for x in befunde: print("FEHLT " + x)
    sys.exit(1 if befunde else 0)

asyncio.run(main())
