import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { getPlayer } from "@/config/players";
import { gamePoints, loadAll, toScoringInput } from "@/lib/data";
import { computeStandings } from "@/lib/scoring";

async function PlayerStats({ params }: { params: PageProps<"/spillere/[id]">["params"] }) {
  const { id } = await params;
  const player = getPlayer(id);
  if (!player) notFound();

  const data = await loadAll();
  const standings = computeStandings(toScoringInput(data));
  const me = standings.find((s) => s.playerId === id)!;
  const meetingsById = new Map(data.meetings.map((m) => [m.id, m]));
  const played = data.meetings.filter((m) => m.status !== "planlagt");
  const attended = played.filter((m) => data.attendance.get(m.id)?.has(id)).length;

  // Per-game results for this player (evening games in played meetings).
  const gameRows = data.games
    .filter((g) => g.kind === "kveld" && g.meetingId && meetingsById.get(g.meetingId)?.status !== "planlagt")
    .flatMap((g) => {
      const entry = gamePoints(g).find((p) => p.playerId === id);
      return entry ? [{ game: g, meeting: meetingsById.get(g.meetingId!)!, ...entry }] : [];
    });
  const best = [...gameRows].sort((a, b) => b.points - a.points || a.rank - b.rank)[0];
  const worst = [...gameRows].sort((a, b) => a.points - b.points || b.rank - a.rank)[0];

  const mellomspill = data.games
    .filter((g) => g.kind === "mellomspill")
    .flatMap((g) => {
      const entry = gamePoints(g).find((p) => p.playerId === id);
      return entry ? [{ game: g, ...entry }] : [];
    });

  return (
    <>
      <div className="py-8 sm:py-12">
        <h1 className="text-4xl font-semibold sm:text-5xl">{player.name}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Plass" value={`${me.rank}.`} accent />
        <Tile label="Totalt" value={me.totalt} />
        <Tile label="Seire" value={me.wins} />
        <Tile label="Oppmøte" value={`${attended}/${played.length}`} />
      </div>

      <section className="mt-8 card">
        <h2 className="mb-3 text-2xl font-semibold">Poeng per møte</h2>
        {me.meetingScores.length > 0 && (
          <ul className="divide-y divide-krem">
            {me.meetingScores.map((s) => {
              const m = meetingsById.get(s.meetingId)!;
              return (
                <li key={s.meetingId} className="flex items-center gap-3 py-2 text-sm">
                  <Link href={`/moter/${m.number}`} className="flex-1 hover:underline">
                    #{m.number} {m.title}
                  </Link>
                  {!s.present && <span className="pill bg-lilla-10 text-lilla">Fravær</span>}
                  {s.dropped && <span className="pill bg-lilla-10 text-lilla">Strøket</span>}
                  <span className={`w-10 text-right font-semibold tabular-nums ${s.dropped ? "text-lilla/50 line-through" : ""}`}>{s.score}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 text-xl font-semibold">Plasseringer</h2>
          {me.placementCounts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {me.placementCounts.map((n, i) => n > 0 && (
                <span key={i} className={`pill ${i === 0 ? "bg-korall text-white" : i < 3 ? "bg-gull text-burgunder" : "bg-krem text-burgunder"}`}>
                  {i + 1}. plass × {n}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <h2 className="mb-3 text-xl font-semibold">Beste og verste spill</h2>
          {best ? (
            <ul className="text-sm">
              <li>
                Beste: <strong>{best.game.name}</strong> (#{best.meeting.number}) – {best.rank > 0 ? `${best.rank}. plass, ` : ""}
                {best.points} p
              </li>
              <li>
                Verste: <strong>{worst.game.name}</strong> (#{worst.meeting.number}) – {worst.rank > 0 ? `${worst.rank}. plass, ` : ""}
                {worst.points} p
              </li>
            </ul>
          ) : null}
        </div>
      </section>

      <section className="mt-6 rounded-[var(--radius-card)] bg-gull/60 p-5">
        <h2 className="mb-3 text-xl font-semibold">Mellomspill</h2>
        {mellomspill.length > 0 && (
          <ul className="text-sm">
            {mellomspill.map((r) => (
              <li key={r.game.id} className="flex justify-between py-1">
                <span>{r.game.name}</span>
                <span className="font-semibold">
                  {r.rank}. plass · +{r.points} p
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Tile({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`rounded-[var(--radius-card)] p-4 ${accent ? "bg-korall text-white" : "bg-lys-krem"}`}>
      <div className={`text-xs font-semibold tracking-wide uppercase ${accent ? "text-white/80" : "text-burgunder-50"}`}>{label}</div>
      <div className={`font-serif text-3xl font-semibold ${accent ? "" : "text-burgunder"}`}>{value}</div>
    </div>
  );
}

export default function PlayerPage({ params }: PageProps<"/spillere/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PlayerStats params={params} />
    </Suspense>
  );
}
