"""Build the 2026-11-30 design study boards: SVG sources and 1600 px PNG exports.

Run from anywhere:  python3 design/studies/2026-11-30/build/build.py
Needs fontTools and Google Chrome (headless) on macOS. No network access.
"""
import math
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from art import MOTIFS, motif, motif_paths, person_from_above, place_setting, plate  # noqa: E402
from common import (C, PALETTE, arrow, blob, button, contrast, esc, fillp, hcircle, header, hem, hline,  # noqa: E402
                    jitter, mic_off, para, rec_dot, resample, smooth, stamp, stroke, svg_doc, t, tl, width, wrap)

OUT = Path(__file__).resolve().parents[1]
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W = 1600


def label(x, y, s, color=None):
    return t(x, y, s.upper(), 14, fill=color or C["pencil"], weight=600, extra='letter-spacing="1.6"')


def numdot(x, y, n, color=None):
    color = color or C["terra"]
    return (f'<circle cx="{x}" cy="{y}" r="15" fill="{C["paper"]}" stroke="{color}" stroke-width="2"/>'
            + t(x, y + 6, str(n), 17, fill=color, weight=600, anchor="middle"))


def status_off(x, y, size=19):
    return mic_off(x, y - 21, 0.95) + t(x + 38, y, "Microphone off", size, weight=500)


# ====================================================================== 01
def board01():
    H = 1410
    b = header("01", "Palette and type", "Eight named colours with roles and measured contrast, and Caveat paired with a readable sans at table reading sizes.")
    b += label(64, 192, "Palette")
    colw, gap = 232, 22
    for i, (key, name, hx, role) in enumerate(PALETTE):
        col, row = i % 4, i // 4
        x, y = 64 + col * (colw + gap), 214 + row * 300
        b += f'<rect x="{x}" y="{y}" width="{colw}" height="112" rx="3" fill="{hx}" stroke="{C["rule"] if key in ("paper", "muslin") else hx}" stroke-width="1.4"/>'
        b += t(x, y + 152, name, 34, "cav", weight=600)
        b += t(x + colw, y + 150, hx, 15, fill=C["pencil"], weight=600, anchor="end")
        txt, n = para(x, y + 178, role, 15, colw, 21, fill=C["pencil"])
        b += txt
        cy = y + 178 + n * 21 + 6
        if key in ("paper", "muslin"):
            notes = [f"Ink on it {contrast(C['ink'], hx):.1f}:1", f"Pencil on it {contrast(C['pencil'], hx):.1f}:1"]
        elif key == "turmeric":
            notes = [f"{contrast(hx, C['paper']):.1f}:1 on Rice paper", "Fails for text. Shapes only."]
        elif key == "ink":
            notes = [f"{contrast(hx, C['paper']):.1f}:1 on Rice paper", f"{contrast(hx, C['muslin']):.1f}:1 on Muslin"]
        else:
            notes = [f"{contrast(hx, C['paper']):.1f}:1 on Rice paper", f"{contrast(hx, C['muslin']):.1f}:1 on Muslin"]
        b += tl(x, cy, notes, 15, 20, weight=600)

    # in use
    x0 = 1100
    b += label(x0, 192, "In use")
    b += t(x0, 238, "Seat colours carry labels, never meaning alone", 16, fill=C["pencil"])
    for j, (seat, col) in enumerate((("Left seat", C["terra"]), ("Right seat", C["leaf"]))):
        bx = x0 + j * 200
        tw = width(seat, 18, weight=600) + 36
        b += f'<rect x="{bx}" y="258" width="{tw:.0f}" height="42" rx="21" fill="none" stroke="{col}" stroke-width="2"/>'
        b += f'<circle cx="{bx+18}" cy="279" r="5" fill="{col}"/>' + t(bx + 30, 285, seat, 18, fill=col, weight=600)
    b += t(x0, 352, "Capture states: symbol + word", 16, fill=C["pencil"])
    b += status_off(x0, 394, 20)
    b += rec_dot(x0 + 230, 373) + t(x0 + 268, 394, "Recording", 20, fill=C["chilli"], weight=600)
    b += t(x0, 446, "Buttons", 16, fill=C["pencil"])
    bt, bw = button(x0, 462, "Name our plate", "primary", 21, 58)
    b += bt
    bt, _ = button(x0 + bw + 16, 462, "About this food", "secondary", 21, 58)
    b += bt
    b += t(x0, 572, "Selected food detail", 16, fill=C["pencil"])
    sel = blob(x0 + 70, 640, 46, 4, 0.1, 10, 1.3, 0.8)
    b += fillp(sel, C["turmeric"], 'opacity="0.55"')
    b += stroke(sel, C["paper"], 6) + f'<path d="{sel}" fill="none" stroke="{C["ink"]}" stroke-width="2.4" stroke-dasharray="7 6" stroke-linecap="round"/>'
    b += t(x0 + 150, 634, "Dashed ink outline with a paper halo,", 16) + t(x0 + 150, 656, "plus the pressed selector button.", 16)
    b += t(x0, 742, "Illustration colours (sauce, fish, peas) live only in", 15, fill=C["pencil"])
    b += t(x0, 763, "the food artwork and are not interface tokens.", 15, fill=C["pencil"])

    # type
    y0 = 830
    b += stroke(hline([(64, y0 - 22), (1536, y0 - 22)], 3, 0.5, 80), C["rule"], 1.2)
    b += label(64, y0 + 4, "Type at installation reading sizes")
    b += t(1536, y0 + 4, "CSS px on a 1920 × 1080 layout. Assumed ~55 in panel read from 50–70 cm; retest on the venue screen.", 14, fill=C["pencil"], anchor="end")
    rows = [
        ("cav", 600, 88, "What did you eat today?", C["ink"], "Caveat 600 · 88 px", "Stage prompt. One per screen."),
        ("cav", 500, 48, "He kept his wish to cook alive.", C["ink"], "Caveat 500 · 48 px", "Listening trace. Six words or fewer."),
        ("cav", 600, 40, "Vegetable Maggi", C["ink"], "Caveat 600 · 40 px", "Note heading, food names."),
        ("sans", 400, 26, "Their mother added vegetables to Maggi so they would eat well.", C["ink"], "Avenir Next Regular · 26 px", "Note body. Line height 1.45."),
        ("sans", 500, 20, "Right seat's story · noticed by the left seat", C["leaf"], "Avenir Next Medium · 20 px", "Source and listener labels."),
        ("ui", 600, 22, "", C["ink"], "Avenir Next 600 / 500 · 22 px", "Buttons, status, errors. Never Caveat."),
    ]
    y = y0 + 16
    for font, wt, size, sample, col, spec, use in rows:
        y += max(size * 1.05 + 18, 64)
        if font == "ui":
            bt, bw = button(64, y - 40, "Name our plate", "primary", 22, 58)
            b += bt + status_off(64 + bw + 40, y - 2, 22)
            b += t(64 + bw + 300, y - 2, "Food history isn't available for this detail.", 20, fill=C["pencil"])
        else:
            b += t(64, y, sample, size, font, col, wt)
        b += t(1150, y - 18, spec, 16, weight=600)
        b += t(1150, y + 4, use, 16, fill=C["pencil"])
    y += 62
    foot = ("Avenir Next ships with macOS; its licence does not cover bundling into a web build. If the table does not run on a Mac, "
            "compare Source Sans 3 and Atkinson Hyperlegible (both SIL OFL, not downloaded here). Caveat covers Latin and Cyrillic; "
            "it has no arrows, Greek, Devanagari or Arabic, so arrows are drawn as line work.")
    txt, n = para(64, y, foot, 16, 1470, 24, fill=C["pencil"])
    b += txt
    return svg_doc(W, H, "01 Palette and type", b), H


# ====================================================================== 02
def board02():
    H = 1200
    b = header("02", "Table layout from above", "The horizontal screen-table at installation scale, seen from the ceiling. Seats share the near edge; the far edge is at the top.")
    # table body and screen
    tx, ty, tw, th = 88, 196, 960, 640
    b += f'<rect x="{tx}" y="{ty}" width="{tw}" height="{th}" rx="22" fill="#D9C6A6" stroke="{C["pencil"]}" stroke-width="2.2"/>'
    for i in range(9):  # wood grain
        yy = ty + 30 + i * 68
        b += stroke(hline([(tx + 12, yy), (tx + 300, yy + 6), (tx + 640, yy - 4), (tx + tw - 12, yy + 3)], 40 + i, 2, 60), "#C2AA84", 1.2)
    sx, sy, sw = 128, 236, 880
    sh = sw * 9 / 16
    k = sw / 1920
    b += f'<rect x="{sx}" y="{sy}" width="{sw}" height="{sh:.0f}" rx="4" fill="{C["paper"]}" stroke="{C["ink"]}" stroke-width="2.4"/>'
    L = lambda x, y: (sx + x * k, sy + y * k)  # 1920x1080 screen coords -> board

    # reach zones (clipped to the screen)
    seatL, seatR = (sx + 0.32 * sw, ty + th), (sx + 0.68 * sw, ty + th)
    reach = 330
    b += f'<clipPath id="scr"><rect x="{sx}" y="{sy}" width="{sw}" height="{sh:.0f}"/></clipPath>'
    b += f'<clipPath id="reachR"><circle cx="{seatR[0]}" cy="{seatR[1]}" r="{reach}"/></clipPath>'
    b += (f'<g clip-path="url(#scr)"><g clip-path="url(#reachR)"><circle cx="{seatL[0]}" cy="{seatL[1]}" r="{reach}" '
          f'fill="{C["turmeric"]}" opacity="0.22"/></g>')
    for (cx, cy), col in ((seatL, C["terra"]), (seatR, C["leaf"])):
        b += f'<circle cx="{cx}" cy="{cy}" r="{reach}" fill="none" stroke="{col}" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round"/>'
    b += "</g>"

    # zones
    zx, zy = L(80, 70)
    b += t(zx, zy + 26, "Your shared plate", 54 * k * 1.6, "cav", weight=600)
    b += t(zx, zy + 50, "Choose a food detail to explore.", 22 * k * 1.6, fill=C["pencil"])
    pcx, pcy = L(640, 560)
    pr = 290 * k
    b += f'<circle cx="{pcx}" cy="{pcy}" r="{pr*1.42:.1f}" fill="none" stroke="{C["terra"]}" stroke-width="1.4" stroke-dasharray="6 6" opacity="0.8"/>'
    b += stroke(hcircle(pcx, pcy, pr, seed=5, amp=0.01), C["ink"], 2.2)
    b += f'<circle cx="{pcx}" cy="{pcy}" r="{pr*0.78:.1f}" fill="{C["turmeric"]}" opacity="0.25"/>'
    b += t(pcx, pcy + 6, "one food image", 15, fill=C["pencil"], anchor="middle")
    for (mx, my), txt in ((L(150, 300), "trace + label"), (L(1000, 300), "trace + label")):
        b += t(mx, my, txt, 14, "sans", C["terra"], anchor="middle")
    b += motif("pan", *L(110, 340), 34) + motif("spoon", *L(1060, 340), 34)
    nx, ny = L(1260, 110)
    nw, nh = 600 * k, 780 * k
    b += f'<rect x="{nx}" y="{ny}" width="{nw:.1f}" height="{nh:.1f}" fill="{C["muslin"]}" stroke="{C["pencil"]}" stroke-width="1.4" stroke-dasharray="8 6"/>'
    b += t(nx + nw / 2, ny + nh / 2 - 6, "reserved note area", 15, fill=C["pencil"], anchor="middle")
    b += t(nx + nw / 2, ny + nh / 2 + 14, "(kept even when closed)", 13, fill=C["pencil"], anchor="middle")
    selx, sely = L(330, 905)
    for i, wdt in enumerate((150, 220, 190)):
        b += f'<rect x="{selx + sum((150,220,190)[:i])*k + i*10:.1f}" y="{sely}" width="{wdt*k:.1f}" height="{56*k:.1f}" rx="3" fill="none" stroke="{C["ink"]}" stroke-width="1.3"/>'
    cx_, cy_ = L(80, 1000)
    b += mic_off(cx_, cy_ - 14, 0.55) + t(cx_ + 20, cy_, "Microphone off", 13, weight=500)
    bx, by = L(960, 975)
    bt, _ = button(bx, by, "Name our plate", "primary", 13, 30, 14, anchor="middle")
    b += bt
    b += t(nx + nw - 8, ny + nh + 22, "Close ×", 13, anchor="end")

    # card and pen off-screen, on the rim between the seats
    cx0 = (seatL[0] + seatR[0]) / 2
    b += f'<g transform="rotate(-4 {cx0} {ty+th-40})"><rect x="{cx0-62}" y="{ty+th-62}" width="124" height="44" fill="#FBF7EE" stroke="{C["pencil"]}" stroke-width="1.4"/>'
    b += stroke(hline([(cx0 - 44, ty + th - 32), (cx0 + 30, ty + th - 34)], 3, 0.6, 12), C["rule"], 1.2) + "</g>"
    b += stroke(f"M{cx0+74},{ty+th-56} L{cx0+130},{ty+th-30}", C["ink"], 4) + stroke(f"M{cx0+126},{ty+th-32} L{cx0+134},{ty+th-28}", C["terra"], 4)

    # people
    for (cx, cy), seat, col, sd in ((seatL, "Left seat", C["terra"], 4), (seatR, "Right seat", C["leaf"], 9)):
        b += person_from_above(cx, cy + 96, 1.0, C["pencil"], sd)
        b += t(cx, cy + 176, seat, 18, fill=col, weight=600, anchor="middle")

    # numbered callouts on the drawing
    marks = [(L(60, 40), 1), ((pcx + pr * 0.8, pcy + pr * 0.85), 2), (L(260, 230), 3), ((nx + nw - 4, ny - 4), 4),
             ((selx - 22, sely + 12), 5), ((cx_ - 22, cy_ - 30), 6), ((bx + 80, by - 10), 7), ((cx0 - 84, ty + th - 50), 8)]
    for (x, y), n in marks:
        b += numdot(x, y, n)
    b += t(88, 1086, "Reach arcs are illustrative (dotted, one per seat); the shaded overlap is where actions both people need should sit.", 15, fill=C["pencil"])
    b += t(88, 1110, "Screen size, mounting height, bezel, and actual reach are unmeasured. Proportions follow a 16:9 panel set into the table.", 15, fill=C["pencil"])

    # legend
    lx, ly = 1100, 200
    b += label(lx, ly, "What sits where")
    notes = [
        "Stage prompt and wordmark at the far edge, upright for both seats. One prompt at a time, in Caveat.",
        "The shared plate. It keeps one position from reveal through naming; nothing animates it aside.",
        "Listening layer: a ring around the plate. At reveal, one trace per source, placed beside the food it came from.",
        "Reserved note area, sized and held even when closed, so opening a note never shrinks the plate.",
        "Food detail selectors: labelled buttons equal to tapping the image, inside the left seat's reach.",
        "Capture status in words and symbol, always visible at the near edge.",
        "Primary action between the seats, inside both reach arcs.",
        "Paper card and pen on the dry wooden rim, between the seats and off the screen.",
    ]
    yy = ly + 34
    for i, s in enumerate(notes, 1):
        b += numdot(lx + 15, yy - 6, i)
        txt, n = para(lx + 44, yy, s, 17, 392, 24)
        b += txt
        yy += n * 24 + 18
    yy += 10
    b += label(lx, yy, "Question this raises")
    txt, n = para(lx, yy + 30, "The plate sits ahead of the left seat and the note ahead of the right. Is that fair to both readers, or should the plate move to the centre and the note open on whichever side was touched?", 17, 436, 24, fill=C["terra"])
    b += txt
    return svg_doc(W, H, "02 Table layout from above", b), H


# ====================================================================== 03
def board03():
    H = 1130
    b = header("03", "Start screen", "Warm-up stage. Nothing is recorded. Shown at 75% of the 1920 × 1080 layout.")
    fx, fy, fw, fh = 80, 172, 1440, 810
    b += f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" fill="{C["paper"]}" stroke="{C["ink"]}" stroke-width="2"/>'
    b += hem(fx + 18, fy + 18, fw - 36, fh - 36, C["terra"], 4)
    # embroidered corners
    b += motif("leaf", fx + 52, fy + 50, 60, C["leaf"], C["leaf"], seed=2)
    b += f'<g transform="rotate(180 {fx+fw-82} {fy+fh-80})">' + motif("leaf", fx + fw - 112, fy + fh - 110, 60, C["leaf"], C["leaf"], seed=5) + "</g>"
    b += t(fx + 132, fy + 92, "Our Table", 40, "cav", weight=600)
    cxm = fx + fw / 2
    b += t(cxm, fy + 210, "What did you eat today?", 92, "cav", weight=600, anchor="middle")
    pw = width("What did you eat today?", 92, "cav", 600)
    b += stroke(hline([(cxm - pw * 0.36, fy + 232), (cxm, fy + 238), (cxm + pw * 0.4, fy + 230)], 12, 1.2, 30), C["terra"], 3.2)
    b += t(cxm, fy + 286, "Each answer briefly.", 26, fill=C["pencil"], anchor="middle")
    ry0, ry1 = fy + 340, fy + 600
    b += f'<rect x="{fx+18}" y="{ry0}" width="{fw-36}" height="{ry1-ry0}" fill="{C["muslin"]}"/>'
    for yy in (ry0 + 12, ry1 - 12):
        b += f'<line x1="{fx+18}" y1="{yy}" x2="{fx+fw-18}" y2="{yy}" stroke="{C["terra"]}" stroke-width="1.6" stroke-dasharray="9 7" stroke-linecap="round" opacity="0.55"/>'
    for i, (x, seat, col) in enumerate(((cxm - 250, "Left seat", C["terra"]), (cxm + 250, "Right seat", C["leaf"]))):
        b += place_setting(x, fy + 480, 118, seed=3 + i * 5)
        b += t(x, fy + 640, seat, 20, fill=col, weight=600, anchor="middle")
    b += status_off(fx + 70, fy + fh - 74, 21)
    bt, bw = button(cxm, fy + fh - 112, "Continue", "primary", 24, 62, 46, anchor="middle")
    b += bt
    # annotations
    marks = [((cxm + pw / 2 + 30, fy + 170), 1), ((cxm - 250 - 175, fy + 400), 2), ((fx + 50, fy + fh - 82), 3),
             ((cxm + 120, fy + fh - 82), 4), ((fx + 30, fy + 60), 5)]
    for (x, y), n in marks:
        b += numdot(x, y, n)
    notes = [
        "Prompt in Caveat at 92 px (attract size); one terracotta pen stroke underlines it.",
        "Two empty settings drawn with the motif pen. No meal previews, no names, no camera.",
        "Microphone off, in words and symbol, from the first frame.",
        "Continue sits at the centre of the near edge, between both seats.",
        "A muslin runner joins the two places; a stitched hem and two curry leaves frame the cloth.",
    ]
    x, y = 80, 1030
    for i, s in enumerate(notes):
        col = i % 3
        row = i // 3
        xx, yy = x + col * 490, y + row * 52
        b += numdot(xx + 15, yy - 6, i + 1)
        txt, _ = para(xx + 42, yy, s, 15, 430, 20)
        b += txt
    return svg_doc(W, H, "03 Start screen", b), H


# ====================================================================== 04
def board04():
    H = 1200
    b = header("04", "Shared plate with the listening layer", "Sample fish and Maggi plate with one trace per source, their motifs, and the Maggi note open.")
    b += stamp(1290, 110, "Design study", C["terra"], 18, -3)
    fx, fy, fw, fh = 48, 166, 1504, 930
    b += f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" fill="{C["paper"]}" stroke="{C["ink"]}" stroke-width="2"/>'
    b += hem(fx + 14, fy + 14, fw - 28, fh - 28, C["terra"], 8)
    b += t(fx + 64, fy + 92, "Your shared plate", 50, "cav", weight=600)
    b += t(fx + 64, fy + 126, "Choose a food detail to explore.", 21, fill=C["pencil"])

    pcx, pcy, R = 590, 612, 288
    defs, g, (mx, my, mr), (fsx, fsy), mblob, k = plate(pcx, pcy, R, seed=11, defs_id="a")
    b += g
    # selection outline around the Maggi
    sel = blob(mx + 4, my + 2, mr * 1.08, 77, 0.05, 18)
    b += stroke(sel, C["paper"], 7) + f'<path d="{sel}" fill="none" stroke="{C["ink"]}" stroke-width="2.6" stroke-dasharray="9 7" stroke-linecap="round"/>'
    b += f'<circle cx="{mx+8:.1f}" cy="{my:.1f}" r="7" fill="{C["ink"]}" stroke="{C["paper"]}" stroke-width="3"/>'

    # listening layer: left seat's fish story, noticed by the right seat
    lx, ly = 112, 420
    b += t(lx, ly, "He kept his wish", 42, "cav", weight=500) + t(lx, ly + 44, "to cook alive.", 42, "cav", weight=500)
    b += t(lx, ly + 84, "Left seat's story", 17, fill=C["terra"], weight=600)
    b += t(lx, ly + 106, "noticed by the right seat", 17, fill=C["pencil"])
    b += motif("pan", lx - 6, ly + 140, 96, C["ink"], C["terra"], seed=1)
    b += motif("flame", lx + 96, ly + 170, 40, C["ink"], C["terra"], seed=2)
    b += arrow([(lx + 200, ly + 58), (lx + 250, ly + 96), (fsx - 44, fsy - 40)], 5, C["pencil"], 2)
    # right seat's Maggi story, noticed by the left seat
    rx, ry = 892, 300
    b += motif("leaf", rx + 6, ry - 98, 46, C["ink"], C["leaf"], seed=4)
    b += motif("spoon", rx + 64, ry - 112, 62, C["ink"], C["leaf"], seed=3)
    b += tl(rx, ry, ["Her care", "stayed", "with you."], 42, 42, font="cav", weight=500)
    b += t(rx, ry + 124, "Right seat's story", 17, fill=C["leaf"], weight=600)
    b += t(rx, ry + 146, "noticed by the", 17, fill=C["pencil"]) + t(rx, ry + 168, "left seat", 17, fill=C["pencil"])
    b += arrow([(rx - 8, ry + 60), (rx - 44, ry + 110), (mx + mr * 0.55, my - mr * 0.8)], 8, C["pencil"], 2)

    # note area
    nx, ny, nw, nh = 1066, 196, 452, 790
    b += f'<rect x="{nx}" y="{ny}" width="{nw}" height="{nh}" fill="{C["muslin"]}"/>'
    b += stroke(hline([(nx, ny), (nx + nw, ny)], 2, 0.4, 60), C["pencil"], 1.4)
    b += stroke(hline([(mx + 8, my), (mx + 120, my + 26), (nx - 60, my + 30), (nx, my + 30)], 21, 0.8, 30), C["ink"], 1.8)
    b += f'<circle cx="{nx}" cy="{my+30}" r="4" fill="{C["ink"]}"/>'
    b += t(nx + 32, ny + 70, "Vegetable Maggi", 46, "cav", weight=600)
    b += t(nx + nw - 28, ny + 64, "Close ×", 19, weight=600, anchor="end")
    yy = ny + 140
    b += t(nx + 32, yy, "From the right seat's story", 18, fill=C["leaf"], weight=600)
    txt, n = para(nx + 32, yy + 36, "Their mother added vegetables to the Maggi so they would eat well.", 24, nw - 64, 34)
    b += txt
    yy += 36 + n * 34 + 30
    b += t(nx + 32, yy, "What the left seat noticed", 18, fill=C["terra"], weight=600)
    txt, n = para(nx + 32, yy + 36, "The lasting care in that wish to feed them well.", 24, nw - 64, 34)
    b += txt
    yy += 36 + n * 34 + 26
    b += t(nx + 32, yy, "Paraphrases from the sample fixture. No quotation marks.", 15, fill=C["pencil"])
    yy += 60
    b += stroke(hline([(nx + 32, yy - 26), (nx + nw - 32, yy - 26)], 4, 0.4, 60), C["rule"], 1.2)
    bt, _ = button(nx + 32, yy, "About this food", "secondary", 20, 54, 22)
    b += bt
    b += t(nx + 32, ny + nh - 40, "Plate stays where it is while this note changes.", 15, fill=C["pencil"])

    # selectors and controls
    sy = 962
    x = 290
    for lab, kind in (("Crisp fish", "secondary"), ("Coconut–tomato sauce", "secondary"), ("Vegetable Maggi", "pressed")):
        bt, bw = button(x, sy - 30, lab, kind, 18, 50, 18)
        b += bt
        x += bw + 14
    b += status_off(fx + 52, 1050, 19)
    bt, _ = button(1290, 1014, "Name our plate", "primary", 20, 52, 26)
    b += bt
    foot = "Hand-drawn SVG standing in for the generated food image. Fish sits on the left seat's side, Maggi on the right seat's, so whose meal is also where it is. Wording follows web/src/fixtures/public/fish-maggi.json."
    txt, _ = para(48, 1132, foot, 15, 1500, 21, fill=C["pencil"])
    b += txt
    return svg_doc(W, H, "04 Shared plate with listening layer", b, defs), H


# ====================================================================== 05
RULES = {
    "pan": "Someone mentions frying or cooking at a stove.",
    "spoon": "Feeding someone, serving, or tasting.",
    "pot": "Something simmered, or cooked for many.",
    "steam": "Hot food, waiting for food, a kitchen smell.",
    "leaf": "Herbs, a garden, or a named leaf.",
    "cup": "Tea, coffee, or a drink that was shared.",
    "flame": "Cooking over fire, or a stove's heat.",
    "fork": "Empty place settings only. Not a story claim.",
}
WASH = {"pan": "terra", "spoon": "leaf", "pot": "turmeric", "steam": None, "leaf": "leaf", "cup": "terra", "flame": "turmeric", "fork": None}


def board05():
    H = 1120
    b = header("05", "Motif library", "Eight line-drawn motifs with one pen. Each appears only when something said supports it.")
    cw = 368
    for i, name in enumerate(MOTIFS):
        col, row = i % 4, i // 4
        x, y = 64 + col * cw, 186 + row * 400
        if col:
            b += stroke(hline([(x - 18, y + 10), (x - 18, y + 360)], 50 + i, 0.6, 60), C["rule"], 1.2)
        wash = C[WASH[name]] if WASH[name] else None
        b += motif(name, x + 6, y + 14, 170, C["ink"], wash, seed=0)
        b += motif(name, x + 222, y + 50, 48, C["ink"], None, seed=0)
        b += motif(name, x + 290, y + 62, 32, C["ink"], None, seed=0)
        b += t(x + 246, y + 128, "48", 13, fill=C["pencil"], anchor="middle") + t(x + 306, y + 128, "32", 13, fill=C["pencil"], anchor="middle")
        b += t(x + 6, y + 240, name.capitalize(), 40, "cav", weight=600)
        txt, n = para(x + 6, y + 274, RULES[name], 17, 320, 24)
        b += txt
        b += t(x + 6, y + 280 + n * 24 + 6, f"Wash: {WASH[name] and dict((k, nm) for k, nm, _, _ in PALETTE)[WASH[name]] or 'none'}", 14, fill=C["pencil"])
    y = 1010
    b += stroke(hline([(64, y - 30), (1536, y - 30)], 3, 0.5, 80), C["rule"], 1.2)
    spec = ("Pen: 2.4 px at 80 px and below, 3 px above, round caps and joins, light wobble, loops overshoot their start. "
            "Wash: one colour, 32% opacity, offset 3 px down-right. In the listening layer the wash takes the source seat's colour "
            "(Terracotta for left, Curry leaf for right). Sources live in build/art.py and as single files in motifs/.")
    txt, _ = para(64, y, spec, 17, 1470, 25, fill=C["pencil"])
    b += txt
    return svg_doc(W, H, "05 Motif library", b), H


def motif_files():
    d = OUT / "motifs"
    d.mkdir(exist_ok=True)
    for name in MOTIFS:
        strokes, _ = motif_paths(name, 0)
        body = "".join(f'<path d="{p}"/>' for p in strokes)
        (d / f"{name}.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100" fill="none" '
            f'stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            f"<title>{name}</title>{body}</svg>\n")


# ====================================================================== 06
def underline_span(x, y, line, phrase, size, color):
    i = line.find(phrase)
    if i < 0:
        return ""
    x0 = x + width(line[:i], size)
    x1 = x0 + width(phrase, size)
    return f'<rect x="{x0:.1f}" y="{y + size*0.18:.1f}" width="{x1-x0:.1f}" height="{max(4, size*0.16):.1f}" fill="{color}" opacity="0.75"/>'


def board06():
    H = 1140
    b = header("06", "Language and translation", "Alfonssette's proposal: each seat picks a language; the partner reads a translation beneath the speaker's words.")
    b += stamp(1166, 104, "Concept, not adopted", C["terra"], 18, -2)
    fx, fy, fw, fh = 64, 176, 1000, 640
    b += f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" fill="{C["paper"]}" stroke="{C["ink"]}" stroke-width="2"/>'
    b += hem(fx + 12, fy + 12, fw - 24, fh - 24, C["terra"], 3)
    b += t(fx + 56, fy + 84, "What's a meal that reminds you of someone?", 46, "cav", weight=600)
    b += t(fx + 56, fy + 118, "Who were you with? What do you still remember?", 19, fill=C["pencil"])
    # speaker caption
    cy = fy + 200
    b += t(fx + 56, cy, "Left seat · speaking · Español", 17, fill=C["terra"], weight=600)
    es = ["Mi papá siempre quiso cocinar. Nos hacía", "pescado frito con salsa de coco y tomate."]
    for j, line in enumerate(es):
        yy = cy + 50 + j * 46
        for ph in ("pescado frito con salsa de coco y tomate",):
            b += underline_span(fx + 56, yy, line, ph, 32, C["turmeric"])
        b += t(fx + 56, yy, line, 32, weight=500)
    ty = cy + 180
    b += stroke(hline([(fx + 56, ty - 34), (fx + 300, ty - 34)], 6, 0.4, 40), C["rule"], 1.2)
    b += t(fx + 56, ty, "For the right seat · English · machine translation", 16, fill=C["leaf"], weight=600)
    en = ["My dad always wanted to cook. He made us", "pescado frito con salsa de coco y tomate."]
    for j, line in enumerate(en):
        yy = ty + 40 + j * 36
        b += underline_span(fx + 56, yy, line, "pescado frito con salsa de coco y tomate", 25, C["turmeric"])
        b += t(fx + 56, yy, line, 25, fill=C["pencil"])
    b += t(fx + 640, ty + 112, "food names kept as spoken", 15, fill=C["pencil"])
    b += arrow([(fx + 700, ty + 92), (fx + 680, ty + 70), (fx + 560, ty + 56)], 4, C["pencil"], 1.6, 8)
    # seat tags and controls
    by = fy + fh - 74
    b += stroke(hline([(fx + 40, by - 30), (fx + fw - 40, by - 30)], 9, 0.5, 80), C["rule"], 1.2)
    b += rec_dot(fx + 48, by - 6) + t(fx + 86, by + 15, "Recording", 19, fill=C["chilli"], weight=600)
    b += t(fx + 196, by + 15, "Stop recording", 17, weight=500, extra='text-decoration="underline"')
    for j, (seat, lang, col, x) in enumerate((("Left seat", "ES · Español", C["terra"], fx + 380), ("Right seat", "EN · English", C["leaf"], fx + 600))):
        s = f"{seat} · {lang}"
        tw = width(s, 16, weight=600) + 36
        b += f'<rect x="{x}" y="{by-8}" width="{tw:.0f}" height="38" rx="19" fill="none" stroke="{col}" stroke-width="2"/>'
        b += f'<circle cx="{x+17}" cy="{by+11}" r="5" fill="{col}"/>' + t(x + 29, by + 16, s, 16, fill=col, weight=600)
    bt, _ = button(fx + fw - 160, by - 14, "Done", "primary", 20, 50, 34)
    b += bt

    # after reveal
    ay = fy + fh + 56
    b += label(fx, ay, "After the reveal: one trace, both languages")
    b += t(fx, ay + 62, "He kept his wish to cook alive.", 44, "cav", weight=500)
    b += t(fx, ay + 108, "Mantuvo vivo su deseo de cocinar.", 34, "cav", C["pencil"], 500)
    b += t(fx, ay + 146, "Noticed by the right seat · Spanish line for the left seat", 16, fill=C["pencil"])
    b += motif("pan", fx + 600, ay + 24, 92, C["ink"], C["terra"], seed=1)
    b += t(fx, ay + 200, "Spanish and English are placeholders for this study. A seat's language is chosen by the visitor, never inferred.", 15, fill=C["pencil"])
    b += t(fx, ay + 222, "Caption wording is illustrative, not a transcript.", 15, fill=C["pencil"])

    # right column
    x0 = 1120
    b += label(x0, 196, "How it would work")
    steps = [
        "Each seat sets a small language tag before Begin. Default: the table's language.",
        "While a seat speaks, captions appear in that seat's language, in readable sans.",
        "The partner's translation sits beneath, smaller and in Pencil, labelled as machine translation.",
        "Food names stay as spoken and get a Turmeric underline in both lines.",
        "After reveal, each trace shows its partner-language line beneath in a lighter Caveat.",
    ]
    y = 236
    for i, s in enumerate(steps, 1):
        b += numdot(x0 + 15, y - 6, i, C["leaf"])
        txt, n = para(x0 + 42, y, s, 17, 374, 24)
        b += txt
        y += n * 24 + 16
    y += 20
    b += label(x0, y, "Why it is not adopted yet")
    risks = [
        "Live translation needs a provider call during capture. None is connected or authorised.",
        "A mistranslated family memory is a real harm, and the speaker cannot check the partner's language.",
        "Translation lag needs its own pending state; captions must never look final early.",
        "Deciding what counts as a food name needs a rule. A wrong guess translates Maggi or leaves a word untranslated.",
        "Caveat has no Devanagari, Arabic, Chinese or Greek. Those scripts need a second handwriting face.",
        "Two languages double the text near the plate. The one-trace-per-source budget still has to hold.",
    ]
    y += 36
    for s in risks:
        b += stroke(f"M{x0+4},{y-7} L{x0+16},{y-7}", C["terra"], 2.4)
        txt, n = para(x0 + 30, y, s, 17, 386, 24)
        b += txt
        y += n * 24 + 14
    return svg_doc(W, H, "06 Language and translation concept", b), H


# ====================================================================== 07
def board07():
    H = 1200
    b = header("07", "MoMA shelf after naming", "Collection works whose titles share a food with the plate, left on the table like postcards. One note open.")
    b += stamp(1290, 104, "Placeholders", C["pencil"], 18, -2)
    fx, fy, fw, fh = 48, 166, 1504, 920
    b += f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" fill="{C["paper"]}" stroke="{C["ink"]}" stroke-width="2"/>'
    b += hem(fx + 14, fy + 14, fw - 28, fh - 28, C["terra"], 8)
    b += t(fx + 64, fy + 92, "Your plate is on the table now.", 48, "cav", weight=600)
    b += t(fx + 64, fy + 126, "Some works in MoMA's collection share a food with it.", 21, fill=C["pencil"])
    pcx, pcy, R = 420, 620, 250
    defs, g, (mx, my, mr), (fsx, fsy), _, _ = plate(pcx, pcy, R, seed=11, defs_id="m")
    b += g
    b += tl(80, 372, ["He kept his wish", "to cook alive."], 32, 34, font="cav", weight=500)
    b += t(pcx + 60, pcy + 300, "Her care stayed with you.", 30, "cav", C["ink"], 500)

    cards = [(760, 250, -3, "fish", "Title includes “fish”", True), (790, 470, 2.5, "tomato", "Title includes “tomato”", False),
             (750, 690, -1.5, "coconut", "Title includes “coconut”", False), (785, 900, 3, "noodles", "Title includes “noodle”", False)]
    cw, ch = 250, 150
    for x, y, rot, food, line, selected in cards:
        y = y - 30 if y > 880 else y
        cx, cy = x + cw / 2, y + ch / 2
        b += f'<g transform="rotate({rot} {cx} {cy})">'
        b += f'<rect x="{x+4}" y="{y+5}" width="{cw}" height="{ch}" fill="#5A3E24" opacity="0.10"/>'
        b += f'<rect x="{x}" y="{y}" width="{cw}" height="{ch}" fill="#FBF7EE" stroke="{C["ink"] if selected else C["rule"]}" stroke-width="{2.6 if selected else 1.4}"/>'
        b += f'<rect x="{x+12}" y="{y+12}" width="96" height="{ch-24}" fill="#B9B4AC"/>'
        b += t(x + 60, y + ch / 2 + 4, "placeholder", 12, fill="#4A4540", anchor="middle")
        b += t(x + 124, y + 52, food, 34, "cav", weight=600)
        b += t(x + 124, y + 82, line.split(" includes ")[0] + " includes", 14, fill=C["pencil"])
        b += t(x + 124, y + 102, line.split(" includes ")[1], 14, fill=C["pencil"])
        b += "</g>"
    # note
    nx, ny, nw, nh = 1090, 196, 432, 820
    b += f'<rect x="{nx}" y="{ny}" width="{nw}" height="{nh}" fill="{C["muslin"]}"/>'
    b += stroke(hline([(nx, ny), (nx + nw, ny)], 2, 0.4, 60), C["pencil"], 1.4)
    b += stroke(hline([(760 + cw + 6, 320), (1040, 300), (nx, 300)], 4, 0.8, 40), C["ink"], 1.8)
    b += f'<circle cx="{nx}" cy="300" r="4" fill="{C["ink"]}"/>'
    b += t(nx + 30, ny + 44, "PLACEHOLDER RECORD", 13, fill=C["pencil"], weight=600, extra='letter-spacing="1.4"')
    b += t(nx + nw - 26, ny + 44, "Close ×", 18, weight=600, anchor="end")
    b += f'<rect x="{nx+30}" y="{ny+70}" width="{nw-60}" height="230" fill="#B9B4AC"/>'
    b += t(nx + nw / 2, ny + 182, "Artwork image placeholder", 16, fill="#4A4540", anchor="middle")
    b += t(nx + nw / 2, ny + 204, "No MoMA image copied", 14, fill="#4A4540", anchor="middle")
    b += t(nx + 30, ny + 356, "Title of the work", 40, "cav", weight=600)
    b += t(nx + 30, ny + 390, "Artist name · Year · Medium", 19, fill=C["pencil"])
    yy = ny + 452
    b += t(nx + 30, yy, "Why it is here", 17, fill=C["ink"], weight=600)
    txt, n = para(nx + 30, yy + 32, "Its title includes the word fish. Fish is on your plate.", 22, nw - 60, 31)
    b += txt
    yy += 32 + n * 31 + 12
    txt, n = para(nx + 30, yy, "A word match, not a claim about your stories or about the artwork.", 17, nw - 60, 24, fill=C["pencil"])
    b += txt
    bt, bw = button(nx + 30, ny + nh - 160, "Previous work", "secondary", 18, 50, 18)
    b += bt
    bt, _ = button(nx + 30 + bw + 12, ny + nh - 160, "Next work", "secondary", 18, 50, 18)
    b += bt
    b += t(nx + 30, ny + nh - 52, "Link to the work's page only once the record is real.", 15, fill=C["pencil"])
    # controls
    b += status_off(fx + 52, fy + fh - 40, 19)
    bt, _ = button(330, fy + fh - 78, "Explore an earlier plate", "secondary", 19, 52, 22)
    b += bt
    foot = ("Grey rectangles, titles and record fields are placeholders. No MoMA images, titles or records were used. "
            "Which works match, how matching is done, and rights to show images are all unresolved.")
    txt, _ = para(48, 1126, foot, 15, 1500, 21, fill=C["pencil"])
    b += txt
    return svg_doc(W, H, "07 MoMA shelf", b, defs), H


# ====================================================================== render
BOARDS = [
    ("01-palette-and-type", board01),
    ("02-table-layout", board02),
    ("03-start-screen", board03),
    ("04-shared-plate-with-listening-layer", board04),
    ("05-motif-library", board05),
    ("06-language-and-translation-concept", board06),
    ("07-moma-shelf", board07),
]


def render(svg_path, png_path, h):
    with tempfile.TemporaryDirectory() as td:
        html = Path(td) / "page.html"
        html.write_text(f'<!doctype html><html><head><meta charset="utf-8"><style>html,body{{margin:0;background:{C["paper"]}}}'
                        f"svg{{display:block}}</style></head><body>{svg_path.read_text()}</body></html>")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        f"--window-size={W},{h}", f"--screenshot={png_path}", "--virtual-time-budget=3000", html.as_uri()],
                       check=True, capture_output=True)


if __name__ == "__main__":
    only = sys.argv[1:]
    motif_files()
    for name, fn in BOARDS:
        if only and not any(name.startswith(o) for o in only):
            continue
        svg, h = fn()
        sp = OUT / f"{name}.svg"
        sp.write_text(svg)
        render(sp, OUT / f"{name}.png", h)
        print("built", name, h)
