"""Crops and background for the deck. Run from the repo root: python3 presentation/build/prepare_assets.py"""
import random
from PIL import Image, ImageDraw, ImageFilter

CAP = "presentation/captures/"
OUT = "presentation/assets/"

# Plate and listening layer, identical crop for the hidden and shown frames.
box = (40, 236, 1080, 1060)
for name in ("05-plate-layer-shown", "06-plate-layer-hidden"):
    Image.open(CAP + name + ".png").crop(box).save(OUT + name + "-crop.png")

# Tighter crops so the app's text is legible on the theater screen.
for name, b in {
    "02-typed-meal-turn": (30, 90, 1310, 810),
    "03-typed-listening-turn": (30, 90, 1880, 877),
    "08-naming": (40, 100, 1880, 1050),
    "13-earlier-plate-stories": (1100, 236, 1880, 1040),
    "11-moma-note": (30, 175, 1880, 1060),
}.items():
    Image.open(CAP + name + ".png").crop(b).save(OUT + name + "-crop.png")

# The fried-fish note on its own.
Image.open(CAP + "07-food-note.png").crop((1100, 236, 1880, 900)).save(OUT + "07-food-note-crop.png")

# Concept storyboard 15, panel 6 ("Bring them together").
Image.open("output/our-table-storyboard/15-adopted-two-layer-plate-storyboard.png").crop((788, 505, 1192, 862)).save(OUT + "storyboard-15-panel-6.png")

# Linen background: rice paper with faint warp and weft threads.
random.seed(4)
W, H = 2400, 1350
bg = Image.new("RGB", (W, H), (244, 236, 221))
d = ImageDraw.Draw(bg)
for x in range(0, W, 3):
    t = random.randint(-7, 4)
    d.line([(x, 0), (x, H)], fill=(244 + t, 236 + t, 221 + t))
over = Image.new("RGB", (W, H), (244, 236, 221))
d2 = ImageDraw.Draw(over)
for y in range(0, H, 3):
    t = random.randint(-7, 4)
    d2.line([(0, y), (W, y)], fill=(244 + t, 236 + t, 221 + t))
bg = Image.blend(bg, over, 0.5).filter(ImageFilter.GaussianBlur(0.6))
bg.save(OUT + "linen.jpg", quality=88)
print("ok")
