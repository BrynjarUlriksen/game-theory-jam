import "dotenv/config";
import postgres from "postgres";

// Wipes every table (local only). Run `pnpm db:seed` after for the empty season.
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL mangler");
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1"].includes(host)) throw new Error(`Nekter å nullstille ${host}. Bare localhost.`);
  const sql = postgres(url, { max: 1 });
  await sql`truncate agenda_item, player_pin, game_score, result, game_player, game, meeting_player, meeting, adjustment, audit_log restart identity cascade`;
  await sql.end();
  console.log("Alle tabeller tømt.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
