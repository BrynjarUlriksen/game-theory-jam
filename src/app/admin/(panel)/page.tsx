import Link from "next/link";
import { Suspense } from "react";
import { advanceEvening, saveAttendance, saveSchedule, saveResults, shuffleGroups, startEvening, revealRecap } from "@/app/admin/actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { DilemmaProgress } from "@/components/dilemma-progress";
import { GameResults } from "@/components/game-results";
import { HostBallot } from "@/components/host-ballot";
import { PairControls } from "@/components/pair-controls";
import { Loading } from "@/components/ui";
import { hostId, players, playerName } from "@/config/players";
import { agendaFor, dayPoints, loadAll, liveMeeting, roundGame, type GameWithData } from "@/lib/data";
import { repeatedRule, validPairs } from "@/lib/dilemma";
import { defaultGroupSize } from "@/lib/evening";
import { formatDate } from "@/lib/format";
import type { Meeting } from "@/db/schema";

function Attendance({ present }: { present: Set<string> }) {
  return (
    <fieldset className="card">
      <h2 className="mb-3 text-xl font-semibold">Oppmøte</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {players.map(p => <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-xl bg-krem p-3 has-[:checked]:bg-gull">
          <input type="checkbox" name="present" value={p.id} defaultChecked={present.has(p.id)} className="accent-burgunder" />{p.name}
        </label>)}
      </div>
    </fieldset>
  );
}

function Setup({ meeting: m, ballots, present, ready }: {
  meeting: Meeting; ballots: GameWithData[]; present: Set<string>; ready: boolean;
}) {
  const open = ballots.some(g => g.status === "aapen");
  return <>
    <details>
      <summary className="cursor-pointer font-semibold">{[m.date && formatDate(m.date), m.location].filter(Boolean).join(" · ") || "Dato og sted"}</summary>
      <form action={saveSchedule.bind(null, m.id)} className="mt-3 flex flex-wrap items-end gap-3">
        <label>Dato<input className="input" name="date" type="date" defaultValue={m.date ?? ""} /></label>
        <label>Sted<input className="input" name="location" defaultValue={m.location ?? ""} /></label>
        <button className="btn-outline">Lagre</button>
      </form>
    </details>
    {ballots.length > 0 && <section>
      <h2 className="mb-3 text-xl font-semibold">Mellomspill</h2>
      <ul className="grid gap-3">{ballots.map(g => <HostBallot key={g.id} game={g} />)}</ul>
    </section>}
    <form action={startEvening.bind(null, m.id)} className="grid gap-5">
      <Attendance present={present} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button className="btn-primary text-lg" disabled={open || !ready}>Start kvelden →</button>
      </div>
    </form>
  </>;
}

function ManualScores({ game: g }: { game: GameWithData }) {
  return <form action={saveResults.bind(null, g.id)} className="grid gap-2">
    {g.participantIds.filter(id => id !== g.gameMasterId).map(id => <label key={id} className="flex items-center justify-between gap-3">
      {playerName(id)}<input type="hidden" name={`played:${id}`} value="on" />
      <input className="input w-24" type="number" min={1} required aria-label={`Plassering for ${playerName(id)}`}
        name={`placement:${id}`} defaultValue={g.results.find(r => r.playerId === id)?.placement} />
    </label>)}
    <button className="btn-dark justify-self-end">Lagre plasseringer</button>
  </form>;
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function Host({ searchParams }: Props) {
  const { mote } = await searchParams;
  const data = await loadAll();
  const m = liveMeeting(data) ?? data.meetings.find(x => String(x.id) === mote) ??
    data.meetings.find(x => x.status === "planlagt") ?? data.meetings.at(-1);
  if (!m) return <Link href="/admin/moter/ny" className="btn-dark">Nytt møte</Link>;
  const present = data.attendance.get(m.id) ?? new Set<string>();
  const ballots = data.games.filter(g => g.kind === "mellomspill" && g.beforeMeetingNumber === m.number);
  const items = agendaFor(data, m.id);
  const index = items.findIndex(a => a.id === m.currentAgendaItemId);
  const current = items[index];
  const next = items[index + 1];
  const game = roundGame(data, m, current?.round ?? null);
  const playing = current?.kind === "spill";
  const setup = current?.kind === "oppgave";
  const repeated = game?.scoreRule === repeatedRule;
  const revealed = repeated && current?.kind === "resultat" && game.status === "aapen";
  const noPairs = setup && repeated && !validPairs(game.groups, game.participantIds);
  const invalidPool = noPairs && (present.size < 2 || (present.size % 2 !== 0 && !present.has(hostId) && !game.gameMasterId));
  const incomplete = playing && game?.scoreRule === "dilemma" && (game.dilemmaProgress.length < 2 ||
    game.dilemmaProgress.some(p => p.submitted !== game.dilemmaProgress.length - 1));
  const manual = playing && game?.mode === "manuell";
  const recap = ballots.find(g => g.id === current?.recapId);
  const label = !next ? "Avslutt" : next.kind === "svar" || next.kind === "resultat" ? "Vis resultat" :
    next.kind === "spill" ? "Start spill" : next.kind === "teori" || next.kind === "forklaring" ? "Vis teori" : "Neste →";
  const entries = [...dayPoints(data, m)].filter(([id, p]) => p || present.has(id)).sort((a,b) => b[1] - a[1]);
  return <div className="grid gap-5" key={m.id}>
    {(playing || (m.status === "planlagt" && ballots.some(g => g.status === "aapen"))) && <AutoRefresh seconds={4} />}
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold">#{m.number} {m.title}</h1>
      <Link href="/skjerm" target="_blank" className="btn-dark">Åpne storskjerm ↗</Link>
    </header>
    {m.status === "planlagt" && <Setup meeting={m} ballots={ballots} present={present} ready={!!m.templateId || items.length > 0} />}
    {m.status === "live" && <section className="card grid gap-5" key={current?.id}>
      <h2 className="text-2xl font-semibold">{revealed ? `Gevinst · omgang ${game.dilemmaTurn}` : current?.title ?? m.title}</h2>
      {current?.body && <p className="whitespace-pre-line text-lg">{current.body}</p>}
      {current?.theory && <p className="whitespace-pre-line text-lg">{current.theory}</p>}
      {current?.kind === "mellomspill" && !current.recapId && ballots.filter(g => g.status === "ferdig").map(g =>
        <form key={g.id} action={revealRecap.bind(null, m.id, g.id)}><button className="btn-dark">Vis resultat: {g.name}</button></form>)}
      {current?.kind === "svar" && recap && <GameResults game={recap} />}
      {game && !revealed && current?.kind === "resultat" && <GameResults game={game} />}
      {game && repeated && (setup || playing || revealed) && !invalidPool && <PairControls game={game} revealed={revealed} />}
      {setup && game && !game.groups && <details open={invalidPool}>
        <summary className="cursor-pointer font-semibold">Endre oppmøte ({present.size})</summary>
        <form action={saveAttendance.bind(null, m.id)}>
          <Attendance present={present} />
          <button className="btn-dark">Lagre oppmøte</button>
        </form>
      </details>}
      {game && playing && game.scoreRule === "dilemma" && <DilemmaProgress progress={game.dilemmaProgress} />}
      {game && setup && !game.scoreRule && (game.play === "lag" || game.play === "1v1" || game.play === "rundbord") &&
        <form action={shuffleGroups.bind(null, game.id)}>
          <input type="hidden" name="size" value={defaultGroupSize(game.play, present.size)} />
          <button className="btn-outline">{game.groups ? "Stokk på nytt" : "Lag grupper"}</button>
          {game.groups?.map(group => <p key={group.join()}>{group.map(playerName).join(" · ")}</p>)}
        </form>}
      {game && manual && <ManualScores game={game} />}
      {game && playing && game.mode === "mobil" && !game.scoreRule && <ul className="grid grid-cols-2 gap-2">
        {game.participantIds.map(id => <li key={id}>{playerName(id)} {game.scores.some(s => s.playerId === id) && "✓"}</li>)}
      </ul>}
      {!(playing && repeated) && !revealed && !noPairs && <form action={advanceEvening.bind(null, m.id, current?.id ?? null)} className="flex flex-wrap items-center justify-end gap-4">
        {next && <span className="text-burgunder-50">{next.title}</span>}
        <button className="btn-primary text-lg" disabled={incomplete || (manual && !game.results.length) || (setup && !!game && !present.size && !game.participantIds.length)}>{label}</button>
      </form>}
    </section>}
    {(m.status === "ferdig" || current?.kind === "vinner") && <ol className="card">
      {entries.map(([id, points]) => <li key={id} className="flex justify-between p-2">{playerName(id)}<strong>{points}</strong></li>)}
    </ol>}
    {m.status !== "live" && <details>
      <summary className="cursor-pointer font-semibold">Velg kveld</summary>
      <nav className="mt-2 grid gap-2">{data.meetings.map(x => <Link key={x.id} href={`/admin?mote=${x.id}`}>#{x.number} {x.title}</Link>)}</nav>
    </details>}
  </div>;
}

export default function AdminPage({ searchParams }: Props) {
  return <Suspense fallback={<Loading />}><Host searchParams={searchParams} /></Suspense>;
}
