# Карусели для Instagram, Facebook и Telegram из JSON: 1080x1350, бренд Avenue Digital (docs/brand.md).
#   python -X utf8 scripts/social-cards.py docs/marketing/cards/w1-pain.json
# Результат: assets/social/<id>/01.png, 02.png, ... Слайды: cover, point, image, cta.
# Один JSON -> все площадки: меняется подпись, картинки те же (zapys-functions: docs/marketing/2026-11-29-marketing-engine.md).
import html
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
spec = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
mark = (root / "assets/brand/mark.svg").read_text(encoding="utf-8")
out = root / "assets" / "social" / spec["id"]
out.mkdir(parents=True, exist_ok=True)
e = html.escape
handle = spec.get("handle", "")

CSS = """
:root{--paper:#F5F0E6;--ink:#17140F;--terra:#B8431A;--mute:#6B6358;--card:#FFFDF8}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;font-family:"Golos Text",sans-serif;color:var(--ink);background:var(--paper);display:flex;flex-direction:column;padding:96px 88px 80px;position:relative}
.cover{background:var(--ink);color:var(--paper)} .cta{background:var(--terra);color:#fff}
.k{font:600 30px/1 "Golos Text";letter-spacing:.06em;text-transform:uppercase;color:var(--terra)} .cover .k{color:#E9A07F} .cta .k{color:#fff;opacity:.85}
h1{font:700 78px/1.12 Unbounded;margin-top:44px;letter-spacing:-.01em}
.n{font:700 220px/1 Unbounded;color:var(--terra);opacity:.95}
.point h1{font-size:60px;margin-top:20px} p{font:500 40px/1.45 "Golos Text";margin-top:44px;max-width:860px}
.mid{margin:auto 0}
.ph{margin:auto 0;border-radius:20px;overflow:hidden;border:2px solid #17140F22;background:#fff} .ph img{display:block;width:100%;height:auto}
.foot{position:absolute;left:88px;right:88px;bottom:72px;display:flex;justify-content:space-between;align-items:center;font:600 30px "Golos Text";opacity:.9}
.foot svg{width:76px;height:76px;background:var(--paper);border-radius:50%}
"""


def page(i, n, s):
    t = s.get("t", "point")
    cls = {"cover": "cover", "cta": "cta"}.get(t, "point")
    body = ""
    if t == "point":
        body = f'<div class="mid"><div class="n">{e(s.get("n", ""))}</div><h1>{e(s["title"])}</h1><p>{e(s.get("body", ""))}</p></div>'
    elif t == "image":
        img = (root / s["src"]).as_uri()
        body = f'<div class="k">{e(s.get("kicker", ""))}</div><h1 style="font-size:56px;margin-top:20px">{e(s["title"])}</h1><div class="ph"><img src="{img}"></div>'
    else:
        body = f'<div class="mid"><div class="k">{e(s.get("kicker", ""))}</div><h1>{e(s["title"])}</h1>' + (f'<p>{e(s["body"])}</p>' if s.get("body") else "") + "</div>"
    foot = e(s.get("foot") or (handle if t == "cta" else f"{i}/{n}"))
    return f'<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@700&family=Golos+Text:wght@500;600&display=block" rel="stylesheet"><style>{CSS}</style><body class="{cls}">{body}<div class="foot"><span>{foot}</span>{mark}</div></body>'


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1080, "height": 1350})
    n = len(spec["slides"])
    for i, s in enumerate(spec["slides"], 1):
        f = out / f"_{i:02d}.html"
        f.write_text(page(i, n, s), encoding="utf-8")
        pg.goto(f.as_uri(), wait_until="networkidle")
        pg.evaluate("document.fonts.ready")
        pg.screenshot(path=str(out / f"{i:02d}.png"))
        f.unlink()
        print(out / f"{i:02d}.png")
    b.close()
