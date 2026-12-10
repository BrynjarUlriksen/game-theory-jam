"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getPlayer } from "@/config/players";
import { audit } from "@/lib/audit";
import { currentPlayer, requirePlayer, verifyPlayerPin } from "@/lib/auth";
import { COOKIE_MAX_AGE, PLAYER_COOKIE, SITE_COOKIE, makePlayerToken, makeToken, safeNext } from "@/lib/auth-token";
import { parseScore, placementsFromScores } from "@/lib/evening";

export type PlayerLoginState = { error?: string };
export type ReportState = { error?: string; ok?: string };

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

/** Personal PIN login. Also sets the site cookie, so players skip the shared PIN. */
export async function enterPlayer(_: PlayerLoginState, f: FormData): Promise<PlayerLoginState> {
  const id = String(f.get("player") ?? "");
  const pin = String(f.get("pin") ?? "").trim();
  if (!(await verifyPlayerPin(id, pin))) return { error: "Feil PIN." };
  const jar = await cookies();
  jar.set(PLAYER_COOKIE, await makePlayerToken(id, pin), cookieOptions);
  jar.set(SITE_COOKIE, (await makeToken("site"))!, cookieOptions);
  redirect(safeNext(f.get("neste"), "/meg"));
}

export async function leavePlayer() {
  (await cookies()).delete(PLAYER_COOKIE);
  redirect("/meg/inn");
}

/** Recomputes a game's results from all reported scores. Players without a score keep no result. */
async function syncResults(gameId: number) {
  const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!g) return;
  const rows = await db.select().from(t.gameScore).where(eq(t.gameScore.gameId, gameId));
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(r.playerId, (totals.get(r.playerId) ?? 0) + r.score);
  const placed = placementsFromScores(
    [...totals].map(([playerId, score]) => ({ playerId, score })),
    g.lowerWins,
  );
  await db.transaction(async (tx) => {
    await tx.delete(t.result).where(eq(t.result.gameId, gameId));
    if (placed.length) {
      await tx
        .insert(t.result)
        .values(placed.map((p) => ({ gameId, playerId: p.playerId, placement: p.placement, rawValue: String(p.score) })));
      await tx
        .insert(t.gamePlayer)
        .values(placed.map((p) => ({ gameId, playerId: p.playerId })))
        .onConflictDoNothing();
    }
  });
}

/**
 * A player reports scores for one game: their own, or a whole pair/group at once.
 * Rows are added; reporting the same player again adds to their total (one row per opponent).
 */
export async function reportScores(gameId: number, _: ReportState, f: FormData): Promise<ReportState> {
  const me = await requirePlayer();
  const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
  if (!g) return { error: "Spillet finnes ikke." };
  if (g.status !== "aapen") return { error: "Spillet er stengt." };

  const rows: { playerId: string; score: number }[] = [];
  for (const [key, value] of f.entries()) {
    if (!key.startsWith("score:")) continue;
    const playerId = key.slice(6);
    const score = parseScore(value);
    if (score === null) continue;
    if (!getPlayer(playerId)) return { error: "Ukjent spiller." };
    rows.push({ playerId, score });
  }
  if (rows.length === 0) return { error: "Fyll inn minst én poengsum." };

  const reportId = randomUUID();
  await db.insert(t.gameScore).values(rows.map((r) => ({ gameId, ...r, reportId, reportedBy: me })));
  await syncResults(gameId);
  await audit("score.report", { gameId, reportedBy: me, rows });
  refresh();
  return { ok: `Sendt: ${rows.length} ${rows.length === 1 ? "spiller" : "spillere"}.` };
}

/** Removes one report. The reporter can undo their own while the game is open; admin can always. */
export async function deleteReport(gameId: number, reportId: string, asAdmin = false) {
  if (asAdmin) {
    const { requireAdmin } = await import("@/lib/auth");
    await requireAdmin();
  } else {
    const me = await currentPlayer();
    if (!me) throw new Error("Ikke innlogget som spiller");
    const [g] = await db.select().from(t.game).where(eq(t.game.id, gameId));
    if (g?.status !== "aapen") throw new Error("Spillet er stengt");
    const [row] = await db
      .select()
      .from(t.gameScore)
      .where(and(eq(t.gameScore.gameId, gameId), eq(t.gameScore.reportId, reportId)));
    if (row?.reportedBy !== me) throw new Error("Ikke din rapport");
  }
  await db.delete(t.gameScore).where(and(eq(t.gameScore.gameId, gameId), eq(t.gameScore.reportId, reportId)));
  await syncResults(gameId);
  await audit("score.delete", { gameId, reportId, asAdmin });
  refresh();
}
