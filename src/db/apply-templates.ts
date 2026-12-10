import "dotenv/config";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { agendaFromTemplate, gameTemplates, meetingInfoFromTemplate } from "../config/games";
import { agendaItem, meeting } from "./schema";

// Rewrites agenda and info for planned meetings from the template with the same title.
// Games and results are left alone. Safe to run against prod after template changes.

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL mangler");
  const client = postgres(url, { max: 1 });
  const db = drizzle(client);
  const planned = await db.select().from(meeting).where(eq(meeting.status, "planlagt"));
  let n = 0;
  for (const m of planned) {
    const tpl = gameTemplates.find((t) => t.title === m.title);
    if (!tpl) continue;
    await db.transaction(async (tx) => {
      await tx.update(meeting).set({ ...meetingInfoFromTemplate(tpl), currentAgendaItemId: null }).where(eq(meeting.id, m.id));
      await tx.delete(agendaItem).where(eq(agendaItem.meetingId, m.id));
      await tx.insert(agendaItem).values(agendaFromTemplate(tpl).map((a) => ({ meetingId: m.id, ...a })));
    });
    n++;
  }
  console.log(`Oppdaterte program for ${n} planlagte møter.`);
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
