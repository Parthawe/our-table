// Matching the words a symbol is named by against what someone said. Shared by the server's checks
// (server/table-words.ts) and the table, which draws each thing once per person.

// A word's forms with and without a plural or possessive ending ("leaves" → "leaf", "aunt's" → "aunt",
// "bus" stays "bus"), so the singular Claude names matches the plural someone said, and back.
function forms(token: string) {
  const plain = token.replace(/'s$/, "");
  const out = new Set([plain]);
  if (plain.endsWith("ies")) out.add(`${plain.slice(0, -3)}y`);
  if (plain.endsWith("ves")) { out.add(`${plain.slice(0, -3)}f`); out.add(`${plain.slice(0, -3)}fe`); }
  if (plain.endsWith("es")) out.add(plain.slice(0, -2));
  if (plain.endsWith("s") && !plain.endsWith("ss")) out.add(plain.slice(0, -1));
  return [...out].filter((form) => form.length >= 2);
}
const tokens = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) ?? [];

// Every part of the word (a "Mac Mini" is two) was said by that person, in some form.
export function said(word: string, text: string) {
  const parts = tokens(word).filter((part) => part.replace(/'/g, "").length >= 2);
  if (parts.join("").length < 3) return false;
  const heard = new Set(tokens(text).flatMap(forms));
  return parts.every((part) => forms(part).some((form) => heard.has(form)));
}

// "leaf" and "leaves", "aunt" and "aunt's": the same thing, said two ways.
export function sameWord(a: string, b: string) {
  const [x, y] = [tokens(a), tokens(b)];
  return x.length === y.length && x.every((part, i) => forms(part).some((form) => forms(y[i]).includes(form)));
}
