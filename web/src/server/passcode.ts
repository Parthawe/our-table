// HTTP Basic passcode check for the hosted preview (see src/proxy.ts).
export function passcodeMatches(header: string | null, passcode: string) {
  if (!header?.startsWith("Basic ")) return false;
  let decoded: string;
  try { decoded = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(header.slice(6)), (char) => char.charCodeAt(0))); } catch { return false; }
  const separator = decoded.indexOf(":");
  if (separator < 0) return false;
  const supplied = decoded.slice(separator + 1);
  // Compare every character so timing doesn't reveal how much matched.
  let difference = supplied.length ^ passcode.length;
  for (let index = 0; index < passcode.length; index += 1) {
    difference |= (supplied.charCodeAt(index) || 0) ^ passcode.charCodeAt(index);
  }
  return difference === 0;
}
