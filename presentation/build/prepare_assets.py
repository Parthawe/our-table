"""Crops and background for the deck. Run from the repo root: python3 presentation/build/prepare_assets.py"""
import random
from PIL import Image, ImageDraw, ImageFilter

CAP = "presentation/captures/"
OUT = "presentation/assets/"
STUDY = "design/studies/2026-12-01/plate-library/"


def cap(name):
    return Image.open(CAP + name + ".png").convert("RGB")


# Corner seating at 1920 x 1080: the left seat's placemat runs down the left edge, turned to face
# that person; the right seat's placemat runs along the bottom; the open table is top right.
LEFT_MAT = (18, 14, 545, 1064)      # rotated 90° anticlockwise so its text reads upright
BOTTOM_MAT = (578, 536, 1904, 1064)
OPEN_TABLE = (545, 0, 1920, 536)
RIGHT_PLATE = (760, 560, 1100, 900)

# The finished table, whole frame.
cap("t09-finished-table").save(OUT + "finished-table.png")

# The left seat's placemat during its own turns, turned upright.
for name in ("t02-meal-turn", "t04-listening-turn"):
    cap(name).crop(LEFT_MAT).rotate(90, expand=True).save(OUT + name + "-left-mat.png")

# The right seat's placemat: good news, dish with the layer shown and hidden, naming.
for name in ("t03-good-news", "t06-dish-in-both-plates", "t07-layer-hidden", "t08-naming"):
    cap(name).crop(BOTTOM_MAT).save(OUT + name + "-mat.png")

# The right seat's plate before and after that person answers "what stayed with you".
cap("t04-listening-turn").crop(RIGHT_PLATE).save(OUT + "rim-before.png")
cap("t05-rims-painted").crop(RIGHT_PLATE).save(OUT + "rim-after.png")

# The open table after naming: the tablecloth's objects and earlier dishes, two brought over.
cap("t10-earlier-dishes-brought-over").crop(OPEN_TABLE).save(OUT + "open-table.png")

# Plate-library study (1 December), copied so the deck's assets stay in one folder.
Image.open(STUDY + "before-after.png").convert("RGB").save(OUT + "plate-library-before-after.png")
Image.open(STUDY + "forms.png").convert("RGB").save(OUT + "plate-library-forms.png")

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
