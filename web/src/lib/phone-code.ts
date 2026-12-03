import type { Keepsake } from "./table-backend.ts";
export type PhoneCodeState = { state: "idle" | "pending" } | { state: "ready"; keepsake: Keepsake } | { state: "error"; error: string };

export async function makePhoneCode(request: () => Promise<Keepsake | null>, timeoutMs = 15_000): Promise<PhoneCodeState> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const keepsake = await Promise.race([request(), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("The phone code took too long. Try again.")), timeoutMs); })]);
    if (!keepsake) throw new Error("The phone code was not returned. Try again.");
    return { state: "ready", keepsake };
  } catch (error) {
    return { state: "error", error: error instanceof Error ? error.message : "Your phone code could not be made. Try again." };
  } finally { clearTimeout(timer); }
}
