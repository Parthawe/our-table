"""Shared drawing helpers for the 2026-11-30 design studies.

Everything is hand-authored geometry. Randomness is seeded so every
rebuild produces the same drawings.
"""
import base64
import math
import random
from pathlib import Path

from fontTools.ttLib import TTCollection, TTFont

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
CAVEAT = REPO / "web/src/assets/fonts/Caveat-Variable.ttf"
AVENIR = Path("/System/Library/Fonts/Avenir Next.ttc")

# ---------------------------------------------------------------- palette
PALETTE = [
    # key, name, hex, role
    ("paper", "Rice paper", "#F4ECDD", "Table surface. Default background for every stage."),
    ("muslin", "Muslin", "#E8DCC5", "Reserved note area, pressed selectors, quiet panels."),
    ("ink", "Ink", "#2A231D", "Body text, line work, primary button fill."),
    ("pencil", "Pencil", "#66594C", "Supporting text, source labels, rules at 40%."),
    ("terra", "Terracotta", "#9A4126", "Left seat. Its labels, tag and motif wash."),
    ("leaf", "Curry leaf", "#45633A", "Right seat. Its labels, tag and motif wash."),
    ("turmeric", "Turmeric", "#DDA53B", "Highlight and food only. Never text."),
    ("chilli", "Chilli", "#B4231C", "Recording state only, always with dot and word."),
]
C = {k: h for k, _, h, _ in PALETTE}
C["rule"] = "#CDBFA8"  # pencil at ~40% on rice paper, used for hairlines

SANS = "'Avenir Next', 'Source Sans 3', 'Helvetica Neue', Arial, sans-serif"


def _lum(hex_):
    hex_ = hex_.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(hex_[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * out[0] + 0.7152 * out[1] + 0.0722 * out[2]


def contrast(a, b):
    la, lb = _lum(a), _lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


# ---------------------------------------------------------------- text measure
_cav = TTFont(str(CAVEAT))
_cav_cmap = _cav.getBestCmap()
_cav_hmtx = _cav["hmtx"]
_av = {}
for f in TTCollection(str(AVENIR)).fonts:
    _av[f["name"].getDebugName(4)] = f
_AV_W = {400: "Avenir Next Regular", 500: "Avenir Next Medium", 600: "Avenir Next Demi Bold", 700: "Avenir Next Bold"}


def width(text, size, font="sans", weight=400):
    if font == "cav":
        units = sum(_cav_hmtx[_cav_cmap.get(ord(ch), _cav_cmap[ord("n")])][0] for ch in text)
        return units / 1000 * size * (1 + (weight - 400) / 2000)
    f = _av[_AV_W.get(weight, "Avenir Next Regular")]
    cm, hm, upm = f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm
    units = sum(hm[cm.get(ord(ch), cm[ord("n")])][0] for ch in text)
    return units / upm * size


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


# ---------------------------------------------------------------- svg shell
def font_face():
    b64 = base64.b64encode(CAVEAT.read_bytes()).decode()
    return (
        "@font-face{font-family:'Caveat';"
        f"src:url(data:font/ttf;base64,{b64}) format('truetype');"
        "font-weight:400 700;font-style:normal;}"
    )


def svg_doc(w, h, title, body, defs=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">\n'
        f"<title>{esc(title)}</title>\n<defs><style>{font_face()}\n"
        f".cav{{font-family:'Caveat',cursive}} .sans{{font-family:{SANS}}}</style>\n{defs}</defs>\n"
        f'<rect width="{w}" height="{h}" fill="{C["paper"]}"/>\n{body}\n</svg>\n'
    )


def t(x, y, s, size, font="sans", fill=None, weight=400, anchor="start", extra=""):
    fill = fill or C["ink"]
    return (
        f'<text x="{x:.1f}" y="{y:.1f}" class="{font}" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}" text-anchor="{anchor}" {extra}>{esc(s)}</text>'
    )


def tl(x, y, lines, size, lh=None, **kw):
    lh = lh or size * 1.35
    return "".join(t(x, y + i * lh, s, size, **kw) for i, s in enumerate(lines))


def wrap(text, size, maxw, font="sans", weight=400):
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        trial = (cur + " " + w_).strip()
        if width(trial, size, font, weight) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def para(x, y, text, size, maxw, lh=None, **kw):
    lines = wrap(text, size, maxw, kw.get("font", "sans"), kw.get("weight", 400))
    return tl(x, y, lines, size, lh, **kw), len(lines)


# ---------------------------------------------------------------- hand line work
def smooth(pts, closed=False):
    if len(pts) < 2:
        return ""
    if closed:
        P = [pts[-1]] + pts + [pts[0], pts[1]]
        rng = range(1, len(pts) + 1)
    else:
        P = [pts[0]] + pts + [pts[-1]]
        rng = range(1, len(P) - 2)
    d = f"M{P[1][0]:.1f},{P[1][1]:.1f}"
    for i in rng:
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
    return d + ("Z" if closed else "")


def resample(pts, step):
    out = [pts[0]]
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        L = math.hypot(x2 - x1, y2 - y1)
        n = max(1, int(L / step))
        for i in range(1, n + 1):
            out.append((x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n))
    return out


def jitter(pts, amp, seed, keep_ends=True):
    r = random.Random(seed)
    out = []
    for i, (x, y) in enumerate(pts):
        if keep_ends and i in (0, len(pts) - 1):
            out.append((x, y))
        else:
            out.append((x + r.uniform(-amp, amp), y + r.uniform(-amp, amp)))
    return out


def hline(pts, seed=1, amp=0.9, step=16):
    """A hand-drawn open stroke through the given points."""
    return smooth(jitter(resample(pts, step), amp, seed))


def hcircle(cx, cy, rx, ry=None, seed=1, amp=0.012, over=0.22, rot=0.0, n=None):
    """Hand-drawn ellipse that overshoots its start, like a pen loop."""
    ry = ry if ry is not None else rx
    r = random.Random(seed)
    n = n or max(14, int((rx + ry) / 5))
    a0 = r.uniform(0, 2 * math.pi)
    ph = [r.uniform(0, 6.28) for _ in range(3)]
    pts = []
    total = 2 * math.pi + over
    for i in range(n + 1):
        a = a0 + total * i / n
        k = 1 + amp * (math.sin(2 * a + ph[0]) + 0.6 * math.sin(3 * a + ph[1])) + amp * 1.5 * i / n
        x, y = rx * k * math.cos(a), ry * k * math.sin(a)
        cr, sr = math.cos(rot), math.sin(rot)
        pts.append((cx + x * cr - y * sr, cy + x * sr + y * cr))
    return smooth(pts)


def blob(cx, cy, r, seed, amp=0.08, n=16, sx=1.0, sy=1.0):
    rr = random.Random(seed)
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        k = 1 + rr.uniform(-amp, amp)
        pts.append((cx + r * k * sx * math.cos(a), cy + r * k * sy * math.sin(a)))
    return smooth(pts, closed=True)


def stroke(d, color=None, w=2.5, extra="", op=1):
    color = color or C["ink"]
    o = f' opacity="{op}"' if op != 1 else ""
    return (f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"{o} {extra}/>')


def fillp(d, color, extra=""):
    return f'<path d="{d}" fill="{color}" {extra}/>'


def arrow(pts, seed=3, color=None, w=2, head=10):
    """Hand-drawn connector arrow ending at the last point."""
    color = color or C["pencil"]
    d = hline(pts, seed, amp=1.0, step=22)
    (x1, y1), (x2, y2) = pts[-2], pts[-1]
    a = math.atan2(y2 - y1, x2 - x1)
    h1 = (x2 - head * math.cos(a - 0.45), y2 - head * math.sin(a - 0.45))
    h2 = (x2 - head * math.cos(a + 0.45), y2 - head * math.sin(a + 0.45))
    hd = f"M{h1[0]:.1f},{h1[1]:.1f} L{x2:.1f},{y2:.1f} L{h2[0]:.1f},{h2[1]:.1f}"
    return stroke(d, color, w) + stroke(hd, color, w)


# ---------------------------------------------------------------- board furniture
def header(num, title, sub, w=1600):
    out = t(64, 82, f"{num} · {title}", 54, "cav", C["ink"], 600)
    out += t(64, 116, sub, 18, fill=C["pencil"])
    out += t(w - 64, 64, "Our Table · design study · 30 November 2026", 15, fill=C["pencil"], anchor="end")
    out += t(w - 64, 86, "Hand-drawn SVG. Caveat embedded from the repository font file.", 15, fill=C["pencil"], anchor="end")
    out += stroke(hline([(64, 140), (w - 64, 140)], seed=num_seed(num), amp=0.6, step=60), C["rule"], 1.5)
    return out


def num_seed(num):
    return sum(ord(c) for c in str(num)) * 7


def stamp(x, y, label, color=None, size=18, rot=-3):
    color = color or C["terra"]
    tw = width(label.upper(), size, weight=600) + size * 0.12 * len(label)
    pad = 14
    w_, h_ = tw + pad * 2, size + 20
    d = smooth(jitter(resample([(0, 0), (w_, 0), (w_, h_), (0, h_), (0, 0)], 30), 1.2, 9))
    return (f'<g transform="translate({x},{y}) rotate({rot})">'
            + stroke(d, color, 2.2)
            + t(w_ / 2, h_ / 2 + size * 0.36, label.upper(), size, fill=color, weight=600, anchor="middle",
                extra=f'letter-spacing="{size*0.12:.1f}"')
            + "</g>")


def button(x, y, label, kind="primary", size=22, h=64, padx=30, anchor="start"):
    tw = width(label, size, weight=600)
    w_ = tw + padx * 2
    if anchor == "middle":
        x -= w_ / 2
    if kind == "primary":
        bg, fg, bd = C["ink"], C["paper"], C["ink"]
    elif kind == "pressed":
        bg, fg, bd = C["muslin"], C["ink"], C["ink"]
    else:
        bg, fg, bd = "none", C["ink"], C["ink"]
    sw = 2.5 if kind == "pressed" else 1.6
    out = f'<rect x="{x:.1f}" y="{y:.1f}" width="{w_:.1f}" height="{h}" rx="6" fill="{bg}" stroke="{bd}" stroke-width="{sw}"/>'
    out += t(x + w_ / 2, y + h / 2 + size * 0.36, label, size, fill=fg, weight=600, anchor="middle")
    return out, w_


def mic_off(x, y, s=1.0, color=None):
    """Microphone with a slash. (x, y) is the top-left of a 28px box."""
    color = color or C["ink"]
    g = f'<g transform="translate({x},{y}) scale({s})">'
    g += f'<rect x="8" y="1" width="12" height="18" rx="6" fill="none" stroke="{color}" stroke-width="2"/>'
    g += stroke("M3,14 q0,9 11,9 q11,0 11,-9 M14,23 v4 M9,27 h10", color, 2)
    g += stroke("M3,3 L25,27", color, 2.4)
    return g + "</g>"


def rec_dot(x, y, color=None):
    color = color or C["chilli"]
    return (f'<circle cx="{x+14}" cy="{y+14}" r="12" fill="none" stroke="{color}" stroke-width="2"/>'
            f'<circle cx="{x+14}" cy="{y+14}" r="7" fill="{color}"/>')


def hem(x, y, w, h, color=None, seed=5):
    """A stitched cloth hem around the table surface: one rule and a running stitch."""
    color = color or C["terra"]
    out = stroke(hline([(x, y), (x + w, y), (x + w, y + h), (x, y + h), (x, y)], seed, 0.5, 80), C["rule"], 1.5)
    i = 14
    out += (f'<rect x="{x+i}" y="{y+i}" width="{w-2*i}" height="{h-2*i}" fill="none" stroke="{color}" '
            f'stroke-width="1.6" stroke-dasharray="9 7" stroke-linecap="round" opacity="0.55"/>')
    return out
