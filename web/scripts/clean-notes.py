# Clean the post-it art's edges: drop thin scan leftovers (strips, smears, stray lines) and give the
# straight cropped edges a soft, slightly irregular paper edge. Same size as the source, so the site's
# layout (note aspect ratios) is unchanged.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
# Optional: the last row of paper; rows below it are scan leftovers and are cut off.
last_row = int(sys.argv[3]) if len(sys.argv) > 3 else None
rng = np.random.default_rng(7)
im = Image.open(src).convert("RGBA")
if last_row: im = im.crop((0, 0, im.width, last_row + 1))
a = np.asarray(im).astype(np.float32)
alpha = a[..., 3]
mask = alpha > 100
# 1. Keep the paper: open (erode then dilate) to cut thin strips and threads, keep the largest piece.
r = 11
st = ndi.generate_binary_structure(2, 2)  # square, so the corners stay square
core = ndi.binary_erosion(mask, st, iterations=r)
lab, n = ndi.label(core)
if n > 1:
    sizes = ndi.sum(core, lab, range(1, n + 1)); core = lab == (1 + int(np.argmax(sizes)))
paper = ndi.binary_dilation(core, st, iterations=r) & mask
# Seat A's papers are warm: any bluish speck within 14px of their edge is scan bleed, not paper.
if "seatA" in src:
    near_edge = ndi.distance_transform_edt(paper) < 14
    bluish = (a[..., 2] > a[..., 0] + 4)
    paper &= ~(near_edge & bluish)
    paper = ndi.binary_opening(paper, st, iterations=2)
# 2. A soft, uneven edge: pull the edge in by 0-2.5px along a smooth noise, then feather 1.2px.
d = ndi.distance_transform_edt(paper)
noise = ndi.gaussian_filter(rng.random(paper.shape), 6); noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-6) * 2.5
edge = np.clip((d - noise) / 1.2, 0, 1)
a[..., 3] = alpha * edge
Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA").save(out, "WEBP", quality=92, method=6)
