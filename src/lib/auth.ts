import "server-only";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, verifyToken } from "./auth-token";
import { safeEqual } from "./auth-token";
import { getPlayer } from "@/config/players";

/** Call at the top of every admin server action. */
export async function requireAdmin(): Promise<void> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!(await verifyToken("admin", token))) throw new Error("Ikke innlogget som admin");
}

function playerPins(): Record<string, string> {
  try {
    const parsed = JSON.parse(process.env.PLAYER_PINS || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/** Checks a player's personal 3-digit PIN from env PLAYER_PINS (used in part 2). */
export function verifyPlayerPin(id: string, pin: string): boolean {
  if (!getPlayer(id)) return false;
  const expected = playerPins()[id];
  return typeof expected === "string" && /^\d{3}$/.test(pin) && safeEqual(pin, expected);
}
