import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { playerPin } from "@/db/schema";
import { getPlayer } from "@/config/players";
import { ADMIN_COOKIE, PLAYER_COOKIE, makePlayerToken, playerIdFromToken, safeEqual, verifyToken } from "./auth-token";

/** Call at the top of every admin server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Ikke innlogget som admin");
}

export async function isAdmin(): Promise<boolean> {
  return verifyToken("admin", (await cookies()).get(ADMIN_COOKIE)?.value);
}

export async function pinFor(id: string): Promise<string | null> {
  const [row] = await db.select().from(playerPin).where(eq(playerPin.playerId, id));
  return row?.pin ?? null;
}

/** Checks a player's personal 3-digit PIN against the database. */
export async function verifyPlayerPin(id: string, pin: string): Promise<boolean> {
  if (!getPlayer(id) || !/^\d{3}$/.test(pin)) return false;
  const expected = await pinFor(id);
  return expected !== null && safeEqual(pin, expected);
}

/** The logged-in player, or null. Re-checks the cookie against the current PIN. */
export async function currentPlayer(): Promise<string | null> {
  const token = (await cookies()).get(PLAYER_COOKIE)?.value;
  const id = playerIdFromToken(token);
  if (!id || !getPlayer(id)) return null;
  const pin = await pinFor(id);
  if (!pin) return null;
  return safeEqual(token!, await makePlayerToken(id, pin)) ? id : null;
}

export async function requirePlayer(): Promise<string> {
  const id = await currentPlayer();
  if (!id) throw new Error("Ikke innlogget som spiller");
  return id;
}
