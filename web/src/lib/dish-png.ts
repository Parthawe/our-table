// The dish as a PNG for the phone keepsake: the plate's SVG drawn onto a canvas, transparent outside
// the plate. An SVG drawn as an image can't fetch anything, so any <image> (a museum rim) is carried
// inside it first.
// clip: a circle (fractions of the image) outside which the PNG is transparent. Leave it out when the
// SVG is already transparent round its plate (the corner table's PlateArt); a crop would cut its rim.
export async function dishPng(svg: SVGSVGElement, size = 1024, clip?: { x: number; y: number; r: number }): Promise<string> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // An SVG drawn as an image can't fetch anything, so the museum rim is carried inside it.
  await Promise.all([...clone.querySelectorAll("image")].map(async (node) => {
    const href = node.getAttribute("href");
    if (!href || href.startsWith("data:")) return;
    const rim = new Image();
    rim.src = href;
    await rim.decode().catch(() => { throw new Error("The plate's rim didn't load."); });
    const canvas = document.createElement("canvas");
    canvas.width = rim.naturalWidth; canvas.height = rim.naturalHeight;
    canvas.getContext("2d")?.drawImage(rim, 0, 0);
    // Photos stay JPEG; drawn pieces with transparent edges (the table's plates) stay PNG.
    node.setAttribute("href", /\.jpe?g(\?|$)/i.test(href) ? canvas.toDataURL("image/jpeg", 0.9) : canvas.toDataURL("image/png"));
  }));
  clone.setAttribute("width", String(size));
  clone.setAttribute("height", String(size));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't draw the dish.");
    if (clip) {
      context.beginPath();
      context.arc(size * clip.x, size * clip.y, size * clip.r, 0, Math.PI * 2);
      context.clip();
    }
    context.drawImage(image, 0, 0, size, size);
    return canvas.toDataURL("image/png").split(",")[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}
