"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import * as t from "@/db/schema";
import { openPromptsFor } from "@/lib/player-prompts";
import { audit } from "@/lib/audit";
import { currentPlayer, requirePlayer, verifyPlayerPin } from "@/lib/auth";
import { ADMIN_COOKIE, COOKIE_MAX_AGE, PLAYER_COOKIE, SITE_COOKIE, makePlayerToken, playerNext } from "@/lib/auth-token";
import { parseScore, type ScoreRule, type ScoreRuleInput, scoreRules, isScoreRule } from "@/lib/evening";
import { isDilemma } from "@/lib/dilemma";
import { submitDilemma } from "@/lib/dilemma-store";
import { syncResults } from "@/lib/results";

export type PlayerLoginState = { error?: string };
export type ReportState = { error?: string; ok?: string };

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

/** Switching to player mode must not retain host privileges on a shared device. */
export async function enterPlayer(_: PlayerLoginState, f: FormData): Promise<PlayerLoginState> {
  const id = String(f.get("player") ?? "");
  const pin = String(f.get("pin") ?? "").trim();
  if (!(await verifyPlayerPin(id, pin))) return { error: "Feil PIN." };
  const jar = await cookies();
  jar.set(PLAYER_COOKIE, await makePlayerToken(id, pin), cookieOptions);
  jar.delete(ADMIN_COOKIE);
  jar.delete(SITE_COOKIE);
  redirect(playerNext(f.get("neste")));
}

export async function leavePlayer() {
  (await cookies()).delete(PLAYER_COOKIE);
  redirect("/meg/inn");
}


function parseRuleAnswer(rule: ScoreRule, value: FormDataEntryValue | null, input: ScoreRuleInput): number | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (!isScoreRule(rule)) return null;
  const option = input.type === "choice" ? input.options.find((x) => String(x.value) === raw) : null;
  if (input.type === "choice") return option?.value ?? null;
  const parsed = parseScore(raw);
  if (parsed === null || parsed < input.min || parsed > input.max) return null;
  if (rule !== "tullock" && !Number.isInteger(parsed)) return null;
  if (rule === "tullock" && Math.round(parsed * 2) !== parsed * 2) return null;
  return parsed;
}

/**
 * A player reports scores for one game: their own, or a whole pair/group at once.
 * Rows are added; reporting the same player again adds to their total (one row per opponent).
 */
export async function reportScores(gameId: number, _: ReportState, f: FormData): Promise<ReportState> {
  const me = await requirePlayer();
  const [g] = await openPromptsFor(me, gameId);
  if (!g) return { error: "Ingen åpen oppgave." };

  if (isDilemma(g.scoreRule)) {
    const status = await submitDilemma(gameId, me, String(f.get("opponent") ?? ""), String(f.get("move") ?? ""), Number(f.get("turn")));
    if (status === "invalid") return { error: "Ugyldig valg eller stengt spill." };
    if (status !== "locked") await audit("score.report", { gameId, reportedBy: me });
    refresh();
    return { ok: status === "saved" ? "Lagret" : "Låst" };
  }

  if (g.scoreRule === "matvalg") {
    const vote = String(f.get("vote") ?? "");
    const prediction = String(f.get("prediction") ?? "");
    const ok = await db.transaction(async tx => {
      const [current] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
      if (current?.kind !== "mellomspill" || current.scoreRule !== "matvalg" || current.status !== "aapen" ||
          !current.foodOptions?.includes(vote) || !current.foodOptions.includes(prediction)) return false;
      await tx.insert(t.foodBallot).values({ gameId, playerId: me, vote, prediction }).onConflictDoUpdate({
        target: [t.foodBallot.gameId, t.foodBallot.playerId], set: { vote, prediction },
      });
      return true;
    });
    if (!ok) return { error: "Stemmen ble ikke lagret." };
    await audit("score.report", { gameId, reportedBy: me });
    refresh();
    return { ok: "Svar lagret." };
  }

  // Between-meeting games: one private choice per player, kept hidden until close.
  if (g.kind === "mellomspill" || isScoreRule(g.scoreRule)) {
    if (!g.scoreRule || !isScoreRule(g.scoreRule)) return { error: "Dette mellomspillet mangler svaroppsett." };
    const rule = g.scoreRule;
    const input = scoreRules[rule].input;
    const value = f.get("answer");
    const score = parseRuleAnswer(rule, value, input);
    if (score === null) return { error: "Velg et gyldig svar." };
    const saved = await db.transaction(async tx => {
      const [current] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
      if (current?.status !== "aapen" || current.scoreRule !== rule) return false;
      await tx.delete(t.gameScore).where(and(eq(t.gameScore.gameId, gameId), eq(t.gameScore.playerId, me)));
      await tx.insert(t.gameScore).values({ gameId, playerId: me, score, reportId: randomUUID(), reportedBy: me });
      return true;
    });
    if (!saved) return { error: "Svarrunden er stengt." };
    await audit("score.report", { gameId, reportedBy: me });
    refresh();
    return { ok: "Svar lagret." };
  }

  const rows: { playerId: string; score: number }[] = [];
  for (const [key, value] of f.entries()) {
    if (!key.startsWith("score:")) continue;
    const playerId = key.slice(6);
    const score = parseScore(value);
    if (score === null) continue;
    if (!g.group.includes(playerId)) return { error: "Ikke din gruppe." };
    rows.push({ playerId, score });
  }
  if (rows.length === 0) return { error: "Fyll inn minst én poengsum." };

  const reportId = randomUUID();
  const saved = await db.transaction(async tx => {
    const [current] = await tx.select().from(t.game).where(eq(t.game.id, gameId)).for("update");
    if (current?.status !== "aapen" || current.mode !== "mobil") return false;
    await tx.insert(t.gameScore).values(rows.map(r => ({ gameId, ...r, reportId, reportedBy: me })));
    await syncResults(gameId, tx);
    return true;
  });
  if (!saved) return { error: "Spillet er stengt." };
  await audit("score.report", { gameId, reportedBy: me });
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
    const [g] = await openPromptsFor(me, gameId);
    if (!g) throw new Error("Ingen åpen oppgave");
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
