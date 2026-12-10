import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Agenda } from "@/components/agenda";
import { GameResults } from "@/components/game-results";
import { MeetingInfo } from "@/components/meeting-info";
import { Loading, StatusPill } from "@/components/ui";
import { playerName } from "@/config/players";
import { isRevealed, loadAll, meetingTheoryRevealed, publicAgendaFor, toScoringInput } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { computeStandings } from "@/lib/scoring";

async function Meeting({ params }: { params: PageProps<"/moter/[nr]">["params"] }) {
  const { nr } = await params;
  const data = await loadAll();
  const m = data.meetings.find((x) => x.number === Number(nr));
  if (!m) notFound();

  // Only games with results: unplayed games (e.g. secret round 2) stay hidden.
  const games = data.games.filter((g) => g.meetingId === m.id && g.results.length > 0);
  // Mellomspill is played before the meeting, so its results show even before the meeting is revealed.
  const mellomspill = data.games.filter(
    (g) => g.kind === "mellomspill" && g.beforeMeetingNumber === m.number && (g.status !== "planlagt" || g.results.length > 0),
  );
  const mellomspillSection =
    mellomspill.length > 0 ? (
      <section id="mellomspill" className="mb-8 scroll-mt-24">
        <h2 className="mb-3 text-2xl font-semibold">Mellomspill før møtet</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {mellomspill.map((g) => (
            <GameResults key={g.id} game={g} />
          ))}
        </div>
      </section>
    ) : null;
  const standings = computeStandings(toScoringInput(data));
  const meetingScores = standings
    .map((s) => ({ playerId: s.playerId, score: s.meetingScores.find((x) => x.meetingId === m.id) }))
    .filter((x) => x.score)
    .sort((a, b) => b.score!.score - a.score!.score);

  if (!isRevealed(m)) {
    return (
      <>
        <div className="py-8 sm:py-12">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-4xl font-semibold sm:text-5xl">{m.title}</h1>
            <StatusPill status={m.status} />
          </div>
          {m.theme && <p className="mt-3 text-burgunder-50">{m.theme}</p>}
        </div>
        {mellomspillSection}
        <MeetingInfo meeting={m} showTheory={meetingTheoryRevealed(data, m)} />
      </>
    );
  }

  return (
    <>
      <div className="py-8 sm:py-12">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-semibold sm:text-5xl">{m.title}</h1>
          <StatusPill status={m.status} />
        </div>
        <p className="mt-3 text-burgunder-50">
          {formatDate(m.date)}
          {m.location && ` · ${m.location}`}
          {m.theme && ` · ${m.theme}`}
        </p>
      </div>

      <MeetingInfo meeting={m} showTheory={meetingTheoryRevealed(data, m)} />

      {(() => {
        const items = publicAgendaFor(data, m);
        return items.length > 0 ? (
          <section className="mb-8">
            <h2 className="mb-3 text-2xl font-semibold">Program</h2>
            <Agenda items={items} currentId={m.status === "live" ? m.currentAgendaItemId : null} />
          </section>
        ) : null;
      })()}


      {mellomspillSection}

      {games.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-2xl font-semibold">Spill</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {games.map((g) => (
              <GameResults key={g.id} game={g} />
            ))}
          </div>
        </section>
      )}

      {m.status !== "planlagt" && games.length > 0 && (
        <section className="card">
          <h2 className="mb-3 text-2xl font-semibold">Poeng denne kvelden</h2>
          <ul className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
            {meetingScores.map(({ playerId, score }) => (
              <li key={playerId} className="flex justify-between gap-2 py-1 text-sm">
                <span className={score!.present ? "font-medium" : "text-burgunder-50"}>
                  {playerName(playerId)}
                  {!score!.present && " (fravær)"}
                </span>
                <span className={`tabular-nums font-semibold ${score!.dropped ? "text-lilla/50 line-through" : ""}`}>
                  {score!.score}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function MeetingPage({ params }: PageProps<"/moter/[nr]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Meeting params={params} />
    </Suspense>
  );
}
