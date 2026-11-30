"""Hand-authored illustration: motif library, the fish/Maggi plate, place settings."""
import math
import random

from common import C, blob, fillp, hcircle, hline, jitter, resample, smooth, stroke

# ---------------------------------------------------------------- motifs
# Each motif lives in a 100 x 100 box. Strokes are drawn with one pen:
# 3.2 units wide, round caps, slight wobble, and loops that overshoot.
# `wash` is an optional closed shape filled behind the line, offset a little,
# like a watercolour wash laid down slightly out of register.

MOTIF_W = 3.2


def _arc(cx, cy, rx, ry, a0, a1, n=12, rot=0.0):
    pts = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        x, y = rx * math.cos(a), ry * math.sin(a)
        r = math.radians(rot)
        pts.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return pts


def motif_paths(name, seed=0):
    s = seed * 31 + sum(map(ord, name))
    L = lambda pts, k=0, amp=0.7: hline(pts, s + k, amp, 9)
    O = lambda cx, cy, rx, ry, k=0, rot=0: hcircle(cx, cy, rx, ry, s + k, 0.015, 0.25, math.radians(rot))
    if name == "pan":
        strokes = [O(38, 56, 30, 22, 1), O(38, 56, 22, 15, 2),
                   L([(66, 49), (80, 43), (95, 37)], 3), L([(68, 58), (82, 52), (96, 46)], 4),
                   L(_arc(95.5, 41.5, 4.6, 4.6, -100, 70, 6), 5)]
        wash = blob(37, 58, 24, s, 0.06, 12, 1.15, 0.8)
    elif name == "spoon":
        strokes = [O(30, 70, 13, 19, 1, 40), L(_arc(30, 72, 7, 11, 160, 260, 6, 40), 2, 0.4),
                   L([(40, 54), (58, 36), (74, 22), (86, 12)], 3),
                   L([(44, 58), (62, 40), (78, 25), (89, 15)], 4), L([(86, 12), (89.5, 12.5), (89, 15)], 5, 0.1)]
        wash = blob(30, 71, 13, s, 0.05, 10, 1.0, 1.35)
    elif name == "pot":
        strokes = [O(50, 36, 31, 8, 1),
                   L([(19, 37), (21, 60), (25, 76), (36, 83), (64, 83), (75, 76), (79, 60), (81, 37)], 2),
                   L(_arc(14, 47, 6, 5, 90, 270, 6), 3, 0.3), L(_arc(86, 47, 6, 5, -90, 90, 6), 4, 0.3),
                   L([(38, 25), (44, 22), (56, 22), (62, 25)], 5, 0.4)]
        wash = smooth([(22, 42), (78, 42), (77, 70), (64, 81), (36, 81), (23, 70)], True)
    elif name == "steam":
        strokes = []
        for i, x in enumerate((30, 50, 70)):
            top = 14 + (i % 2) * 8
            pts = [(x + 7 * math.sin((y - 86) / 11 + i), y) for y in range(86, top, -6)]
            strokes.append(L(pts, i + 1, 0.4))
        wash = None
    elif name == "leaf":
        tip, base = (84, 18), (24, 80)
        upper = [(24, 80), (30, 52), (50, 30), (84, 18)]
        lower = [(84, 18), (74, 46), (52, 70), (24, 80)]
        strokes = [L(upper, 1), L(lower, 2), L([(24, 80), (52, 50), (82, 21)], 3, 0.4),
                   L([(14, 90), (24, 80)], 4, 0.2)]
        for k, (fx, fy) in enumerate([(36, 66), (48, 54), (60, 42), (70, 33)]):
            strokes.append(L([(fx, fy), (fx - 2, fy - 13 + k)], 10 + k, 0.2))
            strokes.append(L([(fx, fy), (fx + 12 - k, fy + 3)], 20 + k, 0.2))
        wash = smooth(upper[:-1] + lower[:-1], True)
    elif name == "cup":
        strokes = [O(46, 34, 25, 7, 1),
                   L([(21, 35), (24, 62), (30, 74), (46, 78), (62, 74), (68, 62), (71, 35)], 2),
                   L(_arc(73, 52, 10, 11, -80, 95, 8), 3, 0.3),
                   O(47, 81, 38, 8, 4)]
        wash = smooth([(24, 38), (68, 38), (66, 64), (58, 74), (46, 76), (34, 74), (26, 64)], True)
    elif name == "flame":
        outer = [(50, 88), (30, 80), (22, 62), (30, 42), (42, 28), (50, 10), (58, 30), (70, 42), (78, 60), (70, 80), (50, 88)]
        inner = [(50, 82), (40, 75), (38, 62), (45, 50), (50, 38), (56, 52), (62, 64), (59, 76), (50, 82)]
        strokes = [L(outer, 1), L(inner, 2, 0.5)]
        wash = smooth(outer[:-1], True)
    elif name == "fork":
        strokes = [L([(50, 92), (49, 70), (48, 52)], 1, 0.4),
                   L([(56, 92), (55, 70), (54, 52)], 2, 0.4),
                   L(_arc(53, 92, 3, 2.5, 0, 180, 4), 3, 0.1),
                   L([(48, 52), (38, 44), (36, 34)], 4, 0.3), L([(54, 52), (64, 44), (66, 34)], 5, 0.3),
                   L([(36, 34), (36, 10)], 6, 0.3), L([(46, 38), (46, 10)], 7, 0.3),
                   L([(56, 38), (56, 10)], 8, 0.3), L([(66, 34), (66, 10)], 9, 0.3)]
        wash = None
    else:
        raise KeyError(name)
    return strokes, wash


MOTIFS = ["pan", "spoon", "pot", "steam", "leaf", "cup", "flame", "fork"]


def motif(name, x, y, size, color=None, wash=None, seed=0, w=None):
    """Place a motif with its top-left at (x, y) scaled to `size` px.

    Line width is set in output pixels (non-scaling), so a 48 px motif and a
    160 px motif share the same pen. Default: 2.4 px up to 80 px, 3 px above.
    """
    color = color or C["ink"]
    w = w or (2.4 if size <= 80 else 3.0)
    strokes, wash_d = motif_paths(name, seed)
    k = size / 100
    g = f'<g transform="translate({x:.1f},{y:.1f}) scale({k:.4f})">'
    if wash and wash_d:
        g += f'<path d="{wash_d}" fill="{wash}" opacity="0.32" transform="translate(3,3)"/>'
    for d in strokes:
        g += stroke(d, color, w, 'vector-effect="non-scaling-stroke"')
    return g + "</g>"


# ---------------------------------------------------------------- the plate
def _noodles(rng, cx, cy, R, n):
    out = []
    for _ in range(n):
        a, r = rng.uniform(0, 2 * math.pi), R * math.sqrt(rng.random())
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        head = rng.uniform(0, 2 * math.pi)
        turn = rng.uniform(-0.035, 0.035)
        Lmax = rng.uniform(70, 170)
        lam, A = rng.uniform(8, 11), rng.uniform(2.2, 3.0)
        pts, s = [], 0.0
        while s < Lmax:
            px, py = -math.sin(head), math.cos(head)
            off = A * math.sin(2 * math.pi * s / lam)
            pts.append((x + px * off, y + py * off))
            x += 2 * math.cos(head)
            y += 2 * math.sin(head)
            head += turn + 0.02 * math.sin(s / 23)
            s += 2
        out.append("M" + " L".join(f"{p[0]:.1f},{p[1]:.1f}" for p in pts))
    return out


def _fish_outline():
    top, bot = [], []
    for i in range(29):
        tt = i / 28
        x = -130 + 300 * tt
        h = 64 * math.sin(math.pi * (0.08 + 0.92 * tt)) ** 0.75
        top.append((x, -h * 1.02))
        bot.append((x, h * 0.92))
    tail = [(-140, -24), (-200, -66), (-190, -30), (-180, 0), (-190, 30), (-200, 64), (-140, 24)]
    return top + list(reversed(bot))[1:-1] + list(reversed(tail))


def plate(cx, cy, R=330, seed=11, defs_id="p"):
    """Top-down plate: crisp fish on coconut-tomato sauce (left), vegetable Maggi (right).

    Returns (svg, maggi_centre, maggi_radius, fish_centre) in output coordinates.
    Geometry is authored at R=330 and scaled.
    """
    k = R / 330
    rng = random.Random(seed)
    P = defs_id
    defs = f"""
<radialGradient id="{P}fishg" cx="0.55" cy="0.45" r="0.65"><stop offset="0" stop-color="#DA9A4C"/><stop offset="0.6" stop-color="#B8692C"/><stop offset="1" stop-color="#7E3E17"/></radialGradient>
<radialGradient id="{P}sauceg" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="#E7904F"/><stop offset="0.8" stop-color="#D2683A"/><stop offset="1" stop-color="#BC5530"/></radialGradient>
<radialGradient id="{P}plateg" cx="0.45" cy="0.42" r="0.7"><stop offset="0" stop-color="#FCF8F0"/><stop offset="1" stop-color="#F1E7D6"/></radialGradient>
<filter id="{P}soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
"""
    g = f'<g transform="translate({cx},{cy}) scale({k:.4f})">'
    # cast shadow on the cloth: explains that the plate sits on the table
    g += f'<ellipse cx="10" cy="16" rx="332" ry="330" fill="#5A3E24" opacity="0.16" filter="url(#{P}soft)"/>'
    g += f'<circle r="330" fill="url(#{P}plateg)"/>'
    g += stroke(hcircle(0, 0, 330, seed=seed, amp=0.004, over=0.12), C["ink"], 3)
    g += stroke(hcircle(0, 0, 268, seed=seed + 1, amp=0.006, over=0.3), C["pencil"], 1.4, op=0.45)
    # hand-painted rim: terracotta dashes and small herb-green leaves
    for i in range(48):
        a = 2 * math.pi * i / 48 + rng.uniform(-0.01, 0.01)
        r1, r2 = 296 + rng.uniform(-2, 2), 310 + rng.uniform(-2, 2)
        if i % 4 == 0:
            lx, ly = 303 * math.cos(a), 303 * math.sin(a)
            deg = math.degrees(a) + 90
            g += (f'<ellipse cx="{lx:.1f}" cy="{ly:.1f}" rx="3.2" ry="7.5" fill="{C["leaf"]}" opacity="0.75" '
                  f'transform="rotate({deg:.1f} {lx:.1f} {ly:.1f})"/>')
        else:
            g += stroke(f"M{r1*math.cos(a):.1f},{r1*math.sin(a):.1f} L{r2*math.cos(a+0.02):.1f},{r2*math.sin(a+0.02):.1f}",
                        C["terra"], 2.6, op=0.7)

    # --- coconut-tomato sauce, left half
    sx, sy = -108, 40
    sauce = blob(sx, sy, 150, seed + 2, 0.07, 18, 0.95, 1.15)
    g += fillp(sauce, f"url(#{P}sauceg)")
    g += stroke(sauce, "#9C4424", 1.6, op=0.6)
    for i in range(5):
        a = rng.uniform(0, 2 * math.pi)
        r = rng.uniform(40, 120)
        px, py = sx + r * math.cos(a), sy + r * math.sin(a) * 1.1
        g += stroke(hline([(px - 30, py), (px - 5, py - 10), (px + 25, py - 4)], seed + 30 + i, 2.5, 10),
                    "#F8E7CF", rng.uniform(4, 7), op=0.75)
    for i in range(9):
        a = rng.uniform(0, 2 * math.pi)
        r = rng.uniform(30, 130)
        px, py = sx + r * math.cos(a), sy + r * math.sin(a) * 1.1
        g += fillp(blob(px, py, rng.uniform(6, 10), seed + 50 + i, 0.25, 6), "#A8301F", 'opacity="0.9"')
        g += f'<circle cx="{px-2:.1f}" cy="{py-2:.1f}" r="2" fill="#E9765A"/>'

    # --- vegetable Maggi, right half
    mx, my, mR = 112, 8, 150
    mblob = blob(mx, my, mR, seed + 3, 0.06, 20)
    g += f'<clipPath id="{P}mclip"><path d="{mblob}"/></clipPath>'
    g += fillp(mblob, "#D99A33")
    g += f'<g clip-path="url(#{P}mclip)">'
    for d in _noodles(rng, mx, my, mR * 1.05, 95):
        g += f'<path d="{d}" fill="none" stroke="#A86F1D" stroke-width="6" stroke-linecap="round"/>'
        g += f'<path d="{d}" fill="none" stroke="#F0C255" stroke-width="3.8" stroke-linecap="round"/>'
        g += f'<path d="{d}" fill="none" stroke="#FBE6A6" stroke-width="1.1" stroke-linecap="round" opacity="0.8" transform="translate(-0.8,-0.8)"/>'
    g += "</g>"
    g += stroke(mblob, "#8D5A14", 1.6, op=0.55)
    veg = []
    for i in range(34):
        a, r = rng.uniform(0, 2 * math.pi), mR * 0.85 * math.sqrt(rng.random())
        veg.append((mx + r * math.cos(a), my + r * math.sin(a), i))
    for px, py, i in veg:
        kind = i % 3
        if kind == 0:  # pea
            g += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="6.5" fill="#86A844" stroke="#4A6A27" stroke-width="1.3"/>'
            g += f'<circle cx="{px-2:.1f}" cy="{py-2:.1f}" r="1.8" fill="#C9DE8E"/>'
        elif kind == 1:  # carrot cube
            rot = rng.uniform(0, 90)
            g += (f'<rect x="{px-6:.1f}" y="{py-6:.1f}" width="12" height="12" rx="2.5" fill="#E2752D" stroke="#9E4718" '
                  f'stroke-width="1.3" transform="rotate({rot:.0f} {px:.1f} {py:.1f})"/>')
        else:  # green bean piece
            rot = rng.uniform(0, 180)
            g += (f'<rect x="{px-12:.1f}" y="{py-4.5:.1f}" width="24" height="9" rx="4.5" fill="#6F9A3C" stroke="#3F5E22" '
                  f'stroke-width="1.3" transform="rotate({rot:.0f} {px:.1f} {py:.1f})"/>')
            g += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="1.6" fill="#B8D27A" transform="rotate({rot:.0f} {px:.1f} {py:.1f})"/>'

    # --- crisp fish on the sauce
    fx, fy, frot = -112, 4, -62
    outline = jitter(resample(_fish_outline(), 12), 0.8, seed + 7, keep_ends=False)
    fd = smooth(outline, closed=True)
    g += f'<g transform="translate({fx},{fy}) rotate({frot})">'
    g += f'<clipPath id="{P}fclip"><path d="{fd}"/></clipPath>'
    # dorsal and belly fins, drawn before the body so the body overlaps their roots
    dors = [(-60, -50), (-40, -76), (0, -84), (40, -80), (70, -62)]
    g += fillp(smooth(dors + [(60, -58), (-50, -48)], True), "#9C5524", 'opacity="0.9"')
    for i in range(9):
        x0 = -55 + i * 14
        g += stroke(f"M{x0},-52 L{x0 + 4},{-74 - 6*math.sin(i/2.6)}", "#5E2C10", 1.2, op=0.7)
    g += fillp(smooth([(-10, 52), (5, 78), (30, 74), (35, 52)], True), "#9C5524", 'opacity="0.9"')
    g += fillp(fd, f"url(#{P}fishg)")
    g += f'<g clip-path="url(#{P}fclip)">'
    for i in range(140):
        px, py = rng.uniform(-180, 170), rng.uniform(-70, 70)
        col = "#6B3112" if i % 3 else "#F3BE73"
        g += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{rng.uniform(0.8, 2.2):.1f}" fill="{col}" opacity="0.55"/>'
    for i, x0 in enumerate((-70, -30, 10, 50)):
        d = hline([(x0 - 8, -52), (x0 + 4, -10), (x0 + 14, 40)], seed + 60 + i, 1.0, 12)
        g += stroke(d, "#5A270C", 6, op=0.85) + f'<path d="{d}" fill="none" stroke="#F0B464" stroke-width="2" stroke-linecap="round" transform="translate(4,0)" opacity="0.9"/>'
    g += stroke(hline([(-130, 4), (-40, 8), (60, 4), (140, 0)], seed + 70, 1, 20), "#E8A85A", 3, op=0.5)
    g += "</g>"
    g += stroke(fd, C["ink"], 2.4)
    g += stroke(hline([(104, -46), (96, -12), (100, 22), (110, 44)], seed + 8, 0.8, 10), C["ink"], 2.2)
    g += f'<circle cx="132" cy="-12" r="8.5" fill="#F6EAD2" stroke="{C["ink"]}" stroke-width="2"/><circle cx="133" cy="-12" r="4" fill="{C["ink"]}"/>'
    g += stroke(hline([(160, 6), (150, 12), (140, 12)], seed + 9, 0.3, 6), C["ink"], 2)
    for yy in (-56, -36, -16, 16, 36, 56):
        g += stroke(f"M{-192 + abs(yy)*0.05:.0f},{yy:.0f} L-146,{yy*0.3:.0f}", "#5E2C10", 1.2, op=0.6)
    g += "</g>"

    # --- curry leaves and coriander scattered over both foods
    for i, (lx, ly, rot, sz) in enumerate([(-30, 150, 20, 1.0), (-200, 120, -40, 0.85), (-150, -150, 70, 0.8),
                                           (190, 120, -20, 0.7), (60, -130, 40, 0.65)]):
        g += (f'<g transform="translate({lx},{ly}) rotate({rot}) scale({sz})">'
              f'<path d="M-24,0 Q0,-14 24,0 Q0,14 -24,0Z" fill="#3F6131" stroke="#28401F" stroke-width="1.4"/>'
              f'<path d="M-22,0 L22,0" stroke="#7E9F5C" stroke-width="1.2"/></g>')
    for i in range(16):
        a, r = rng.uniform(0, 2 * math.pi), rng.uniform(40, 230)
        px, py = r * math.cos(a), r * math.sin(a)
        g += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="2.2" fill="#5D8A3A" opacity="0.9"/>'
    g += "</g>"
    maggi = (cx + mx * k, cy + my * k, mR * k)
    fish = (cx + fx * k, cy + fy * k)
    return defs, g, maggi, fish, mblob, k


# ---------------------------------------------------------------- empty setting
def place_setting(cx, cy, R=150, seed=3, label=None):
    """Two-line empty plate outline flanked by the fork and spoon motifs."""
    g = f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="#FBF7EE"/>'
    g += stroke(hcircle(cx, cy, R, seed=seed, amp=0.008, over=0.18), C["ink"], 2.6)
    g += (f'<circle cx="{cx}" cy="{cy}" r="{R*0.72:.1f}" fill="none" stroke="{C["pencil"]}" stroke-width="1.6" '
          f'stroke-dasharray="2 10" stroke-linecap="round" opacity="0.8"/>')
    fs = R * 1.05
    g += motif("fork", cx - R - fs * 0.78, cy - fs / 2, fs, seed=seed)
    g += f'<g transform="rotate(-38 {cx + R + fs*0.32:.1f} {cy:.1f})">' + motif("spoon", cx + R - fs * 0.06, cy - fs / 2, fs, seed=seed) + "</g>"
    return g


# ---------------------------------------------------------------- seated people from above
def person_from_above(cx, cy, s=1.0, color=None, seed=4):
    color = color or C["pencil"]
    g = f'<g transform="translate({cx},{cy}) scale({s})">'
    g += stroke(hcircle(0, 0, 92, 38, seed, 0.02, 0.2), color, 2.4)
    g += stroke(hcircle(0, 6, 34, 40, seed + 1, 0.02, 0.3), color, 2.4)
    g += stroke(hline([(-70, -18), (-62, -70), (-52, -98)], seed + 2, 0.8, 12), color, 2.2)
    g += stroke(hline([(70, -18), (62, -70), (52, -98)], seed + 3, 0.8, 12), color, 2.2)
    return g + "</g>"
