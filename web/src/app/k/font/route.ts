import { readFileSync } from "node:fs";
import path from "node:path";

// Caveat for the hand-written keepsake page (/k/<code>), which can't use next/font. SIL OFL, see src/assets/fonts.
export function GET() {
  const font = readFileSync(path.join(process.cwd(), "src", "assets", "fonts", "Caveat-Variable.ttf"));
  return new Response(new Uint8Array(font), { headers: { "content-type": "font/ttf", "cache-control": "public, max-age=604800, immutable" } });
}
