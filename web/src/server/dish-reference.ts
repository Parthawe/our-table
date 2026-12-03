import { readFileSync } from "node:fs";
import path from "node:path";
import type { ImageInput } from "./claude.ts";

// Alfonssette's painted shared dish (storyboard frame 10), sent with every compose call so Claude
// composes towards her layering: base, main on top, garnish scattered last. Read once and kept.
// 953 × 946 px is about 1,200 input tokens (width × height / 750); the ledger reserves 1,600, the
// most any image of this size can cost. If the file is missing (a host without public/), the call
// goes ahead without it.
const FILE = path.join(process.cwd(), "public", "table", "ot_shared_dish-on-plate.webp");
export const DISH_REFERENCE_TOKENS = 1600;

let cached: ImageInput | null | undefined;
export function dishReference(): ImageInput | null {
  if (cached === undefined) {
    try {
      cached = { mediaType: "image/webp", data: readFileSync(/*turbopackIgnore: true*/ FILE).toString("base64"), tokens: DISH_REFERENCE_TOKENS };
    } catch {
      console.warn("compose: the painted dish reference was not found, so Claude composes without it");
      cached = null;
    }
  }
  return cached;
}
