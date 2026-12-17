import "dotenv/config";
import { randomInt } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { season, mellomspillTemplates } from "../config/games";
import { defaultFoods } from "../lib/matvalg";
import { playerIds } from "../config/players";
import { auditLog, game, meeting, playerPin } from "./schema";

// Idempotent: inserts the planned season only when the meeting table is empty.
// Create evening games and the presentation only at Start.

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL mangler");
  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  // Personal PINs: only for players without one, so reruns never change a PIN.
  const pins = playerIds.map((playerId) => ({ playerId, pin: String(100 + randomInt(900)) }));
  const added = await db.insert(playerPin).values(pins).onConflictDoNothing().returning();
  if (added.length) console.log(`Lagde PIN for ${added.length} spillere.`);

  const existing = await db.select({ id: meeting.id }).from(meeting).limit(1);
  if (existing.length > 0) {
    console.log("Databasen har allerede møter. Hopper over seed.");
    await client.end();
    return;
  }

  await db.transaction(async (tx) => {
    await tx.insert(meeting).values(season.map((t, i) => ({ number: i + 1, templateId: t.id, title: t.title })));
    await tx.insert(game).values(
      mellomspillTemplates
        .filter((template) => template.before !== null && template.before <= season.length)
        .map((template) => ({
          kind: "mellomspill" as const,
          name: template.name,
          mode: "mobil" as const,
          play: "alle",
          medium: "app",
          beforeMeetingNumber: template.before,
          rulesText: template.rules,
          scoreRule: template.scoreRule,
          foodOptions: template.scoreRule === "matvalg" ? defaultFoods : null,
          countsForBonus: template.points === "bonus",
          theory: template.theory,
          outcome: template.outcome ?? null,
        })),
    );
    await tx.insert(auditLog).values({ action: "seed", details: { meetings: season.length } });
  });

  console.log(`La inn ${season.length} møter med program og mellomspill.`);
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
