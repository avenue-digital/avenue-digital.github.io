# Знімає кожен .art з assets/brand/sheet.html у PNG поруч: аватари, словесний знак, обкладинка.
# python -X utf8 scripts/brand-render.py
import pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent / "assets" / "brand"
mark = (root / "mark.svg").read_text(encoding="utf-8")
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1800, "height": 1200})
    pg.goto((root / "sheet.html").as_uri(), wait_until="networkidle")
    pg.evaluate("m => document.querySelectorAll('[data-m]').forEach(el => el.innerHTML = m)", mark)
    pg.evaluate("document.fonts.ready")
    ids = pg.eval_on_selector_all(".art", "els => els.map(e => e.id)")
    for i in ids:
        pg.locator("#" + i).screenshot(path=str(root / f"{i}.png"))
        print(i)
    assert len(ids) == 5, ids
    assert pg.locator("[data-m] svg").count() == 3, "знак не вставився"
    b.close()
