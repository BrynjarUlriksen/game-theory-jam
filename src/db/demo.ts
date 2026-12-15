import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { season, mellomspillTemplates } from "../config/games";
import { defaultFoods } from "../lib/matvalg";
import { playerIds } from "../config/players";
import { adjustment, agendaItem, auditLog, foodBallot, game, gamePlayer, meeting, meetingPlayer, result } from "./schema";

// Local test data: wipes every table, then fills 5 finished meetings with fake results.
// Refuses to run against anything but localhost so it never touches Neon.

const titles = season.map((t) => t.title);

// Deterministic pseudo-random, so the demo looks the same every time.
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const shuffle = <T,>(xs: T[]) => [...xs].sort(() => rand() - 0.5);

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL mangler");
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1"].includes(host)) {
    throw new Error(`Nekter å kjøre demo-data mot ${host}. Bare localhost.`);
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  await db.execute(
    sql`truncate agenda_item, result, game_player, game, meeting_player, meeting, adjustment, audit_log restart identity cascade`,
  );

  const meetings = await db
    .insert(meeting)
    .values(
      titles.map((title, i) => ({
        number: i + 1,
        title,
        date: `2027-${String(i + 1 + (i >= 5 ? 1 : 0)).padStart(2, "0")}-14`,
        location: "Miles, Bergen",
        status: i < 5 ? ("ferdig" as const) : i === 5 ? ("live" as const) : ("planlagt" as const),
        summary: i < 5 ? "Demo: folk gjorde ikke som teorien sa." : null,
      })),
    )
    .returning();

  for (const m of meetings.filter((m) => m.status !== "planlagt")) {
    // 6–9 present; Brynjar is always there.
    const others = shuffle(playerIds.filter((p) => p !== "brynjar"));
    const present = ["brynjar", ...others.slice(0, 5 + Math.floor(rand() * 4))];
    await db
      .insert(meetingPlayer)
      .values(playerIds.map((p) => ({ meetingId: m.id, playerId: p, present: present.includes(p) })));

    if (m.status === "live") continue;

    // Two games per meeting; Brynjar is game master in the first.
    for (const [order, name] of ["Runde 1", "Runde 2 (med vri)"].entries()) {
      const gm = order === 0 ? "brynjar" : null;
      const [g] = await db
        .insert(game)
        .values({ meetingId: m.id, kind: "kveld", name, mode: "manuell", order, status: "ferdig", gameMasterId: gm })
        .returning();
      // Someone leaves early before round 2 sometimes.
      const players = order === 1 && rand() < 0.5 ? present.slice(0, -1) : present;
      await db.insert(gamePlayer).values(players.map((p) => ({ gameId: g.id, playerId: p })));
      const ranked = shuffle(players.filter((p) => p !== gm));
      await db.insert(result).values(
        ranked.map((p, i) => ({
          gameId: g.id,
          playerId: p,
          // Make a tie for 1st now and then.
          placement: i === 1 && rand() < 0.3 ? 1 : i + 1,
        })),
      );
    }
  }

  // Mellomspill before meetings 1–5, with guesses.
  for (const template of mellomspillTemplates.filter((x) => x.before !== null && x.before <= 5)) {
    const n = template.before!;
    const [g] = await db
      .insert(game)
      .values({
        kind: "mellomspill",
        name: template.name,
        mode: "mobil",
        status: "ferdig",
        beforeMeetingNumber: n,
        scoreRule: template.scoreRule,
        foodOptions: template.scoreRule === "matvalg" ? defaultFoods : null,
        countsForBonus: template.points === "bonus",
        rulesText: template.rules,
        theory: template.theory,
        outcome: template.outcome ?? null,
      })
      .returning();
    const players = shuffle(playerIds).slice(0, 6 + Math.floor(rand() * 4));
    if (template.scoreRule === "matvalg") {
      await db.insert(foodBallot).values(players.map((playerId, i) => ({ gameId: g.id, playerId, vote: defaultFoods[i % 3], prediction: defaultFoods[(i + 1) % 3] })));
      continue;
    }
    await db.insert(gamePlayer).values(players.map((p) => ({ gameId: g.id, playerId: p })));
    await db.insert(result).values(
      players.map((p, i) => ({ gameId: g.id, playerId: p, placement: i + 1, rawValue: String(Math.floor(rand() * 400)) })),
    );
  }
  // Open the between-session game attached to the live meeting.
  const liveMeeting = meetings.find((m) => m.status === "live")!;
  const liveTemplate = mellomspillTemplates.find((x) => x.before === liveMeeting.number);
  if (liveTemplate) await db.insert(game).values({
    kind: "mellomspill",
    name: liveTemplate.name,
    mode: "mobil",
    status: "aapen",
    beforeMeetingNumber: liveMeeting.number,
    scoreRule: liveTemplate.scoreRule,
    countsForBonus: liveTemplate.points === "bonus",
    rulesText: liveTemplate.rules,
    theory: liveTemplate.theory,
    outcome: liveTemplate.outcome ?? null,
  });

  // Agenda for the live meeting: round 2 is secret until it starts.
  const live = meetings.find((m) => m.status === "live")!;
  const items = await db
    .insert(agendaItem)
    .values([
      { meetingId: live.id, order: 1, time: "17:00", title: "Pizza", body: "Kebab hvis pizzaen er tom." },
      { meetingId: live.id, order: 2, time: "17:30", title: "Ledertavle og mellomspill", body: "Resultat fra laveste unike tall." },
      {
        meetingId: live.id,
        order: 3,
        time: "17:40",
        title: "Runde 1: Forhandling",
        body: "To og to. Fordel 100 kr. Hver har en hemmelig smertegrense på lappen.",
      },
      {
        meetingId: live.id,
        order: 4,
        time: "18:10",
        title: "Teori",
        theory: "BATNA: ditt beste alternativ uten avtale. Den som har best BATNA, har mest makt.",
        secret: true,
      },
      {
        meetingId: live.id,
        order: 5,
        time: "18:30",
        title: "Runde 2: Ny vri",
        body: "Én av dere får et ekstra tilbud utenfra. Bare den ene vet det.",
        theory: "Asymmetrisk informasjon og signalisering.",
        secret: true,
      },
      { meetingId: live.id, order: 6, time: "19:20", title: "Totalt + ferdig" },
    ])
    .returning();
  await db.update(meeting).set({ currentAgendaItemId: items[2].id }).where(sql`id = ${live.id}`);

  await db.insert(adjustment).values({
    playerId: playerIds[3],
    points: 2,
    reason: "Demo: tok med kake",
    meetingNumber: 3,
  });
  await db.insert(auditLog).values({ action: "demo-seed", details: { meetings: 5 } });

  console.log("Demo-data lagt inn: 5 ferdige møter, 1 live, mellomspill og en justering.");
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
