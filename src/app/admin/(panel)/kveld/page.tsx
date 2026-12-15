import Link from "next/link";
import { Suspense } from "react";
import { deleteReport } from "@/app/player-actions";
import { revealRecap, saveAttendance, setCurrentAgendaItem, setGameStatus, stepMeeting } from "@/app/admin/actions";
import { AdminTitle } from "@/components/admin-ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { FormatPills } from "@/components/format";
import { DilemmaProgress } from "@/components/dilemma-progress";
import { GroupEditor } from "@/components/group-editor";
import { Loading, StatusPill } from "@/components/ui";
import { playerName, players } from "@/config/players";
import { agendaFor, dayPoints, gamePoints, loadAll, roundGame, type GameWithData } from "@/lib/data";
import { defaultGroupSize, stepKinds, isStepKind } from "@/lib/evening";

// The one page Brynjar uses during an evening: Neste/Tilbake drive /skjerm,
// attendance, live reports and results sit next to the current step.

const names = Object.fromEntries(players.map((p) => [p.id, p.name]));

function GamePanel({ g, presentCount }: { g: GameWithData; presentCount: number }) {
  const points = new Map(gamePoints(g).map((e) => [e.playerId, e.points]));
  const reports = [...new Set(g.scores.map((s) => s.reportId))];
  const reported = new Set(g.scores.map((s) => s.playerId));
  return (
    <section className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="pill bg-gull text-burgunder">{g.kind === "mellomspill" ? "Mellomspill" : `Runde ${g.order}`}</span>
        <h2 className="flex-1 text-xl font-semibold">{g.name}</h2>
        <span className={`pill ${g.status === "aapen" ? "bg-emerald-600 text-white" : "bg-lilla-10 text-lilla"}`}>
          {{ planlagt: "Ikke åpnet", aapen: "Åpen", ferdig: "Stengt" }[g.status]}
        </span>
        <form action={setGameStatus.bind(null, g.id, g.status === "aapen" ? "ferdig" : "aapen")}>
          <button className="btn-outline btn-sm">{g.status === "aapen" ? "Steng" : "Åpne"}</button>
        </form>
        <Link href={`/admin/spill/${g.id}`} className="btn-outline btn-sm">
          Rediger
        </Link>
      </div>
      <FormatPills play={g.play} medium={g.medium} />
      {g.scoreRule === "dilemma" ? (
        <DilemmaProgress progress={g.dilemmaProgress} />
      ) : g.kind === "kveld" && (
        <GroupEditor gameId={g.id} groups={g.groups} names={names} defaultSize={defaultGroupSize(g.play, presentCount)} gameMasterId={g.gameMasterId} />
      )}
      {g.scoreRule !== "dilemma" && g.participantIds.length > 0 && (
        <div className="text-sm font-semibold tabular-nums">
          Rapportert {g.participantIds.filter((p) => reported.has(p)).length} / {g.participantIds.length}
        </div>
      )}
      {g.results.length > 0 && (
        <ol className="grid gap-x-6 text-sm sm:grid-cols-2">
          {g.results.map((r) => (
            <li key={r.playerId} className="flex justify-between border-b border-krem py-1">
              <span>
                {r.placement}. {playerName(r.playerId)}
                {r.rawValue != null && <span className="text-burgunder-50"> ({r.rawValue})</span>}
              </span>
              <span className="font-semibold tabular-nums">+{points.get(r.playerId) ?? 0}</span>
            </li>
          ))}
        </ol>
      )}
      {reports.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Rapporter ({reports.length})</summary>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {reports.map((rid) => {
              const rows = g.scores.filter((s) => s.reportId === rid);
              return (
                <li key={rid} className="flex items-center justify-between gap-2 rounded-xl bg-krem px-3 py-1.5">
                  <span>
                    {rows.map((r) => r.score === null ? playerName(r.playerId) : `${playerName(r.playerId)} ${r.score}`).join(" · ")}
                    <span className="text-burgunder-50"> · fra {playerName(rows[0].reportedBy)}</span>
                  </span>
                  <form action={deleteReport.bind(null, g.id, rid, true)}>
                    <button className="btn-outline btn-sm">Slett</button>
                  </form>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}

async function Evening({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { mote } = await searchParams;
  const data = await loadAll();
  const m =
    data.meetings.find((x) => String(x.id) === mote) ??
    data.meetings.find((x) => x.status === "live") ??
    data.meetings.find((x) => x.status === "planlagt") ??
    data.meetings[data.meetings.length - 1];
  if (!m) return <p>Ingen møter.</p>;

  const items = agendaFor(data, m.id);
  const current = items.find((a) => a.id === m.currentAgendaItemId) ?? null;
  const present = data.attendance.get(m.id) ?? new Set<string>();
  const day = dayPoints(data, m);
  const focusGame = current ? roundGame(data, m, current.round) : null;
  const games = [
    ...(focusGame ? [focusGame] : []),
    ...data.games.filter((g) => g.kind === "kveld" && g.meetingId === m.id && g.id !== focusGame?.id),
  ];

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh seconds={4} />

      <div className="flex flex-wrap items-center gap-3">
        <form className="flex items-center gap-2">
          <select name="mote" defaultValue={m.id} className="input">
            {data.meetings.map((x) => (
              <option key={x.id} value={x.id}>
                #{x.number} {x.title}
              </option>
            ))}
          </select>
          <button className="btn-outline btn-sm">Bytt</button>
        </form>
        <StatusPill status={m.status} />
        <Link href="/skjerm" target="_blank" className="btn-dark btn-sm ml-auto">
          Åpne storskjerm ↗
        </Link>
      </div>

      <section className="sticky top-0 z-10 flex items-center gap-3 rounded-[var(--radius-card)] bg-burgunder p-4 text-krem shadow-lg">
        <form action={stepMeeting.bind(null, m.id, -1)}>
          <button className="rounded-full border border-krem/40 px-5 py-3 text-lg font-semibold" disabled={m.status === "planlagt"}>
            ← Tilbake
          </button>
        </form>
        <div className="min-w-0 flex-1 text-center">
          <div className="text-xs font-semibold tracking-widest uppercase opacity-70">
            {m.status === "ferdig" ? "Ferdig" : current ? (isStepKind(current.kind) ? stepKinds[current.kind] : current.kind) : "Ikke startet"}
          </div>
          <div className="truncate font-serif text-2xl font-semibold">{current?.title ?? m.title}</div>
        </div>
        <form action={stepMeeting.bind(null, m.id, 1)}>
          <button className="rounded-full bg-korall px-6 py-3 text-lg font-semibold text-white" disabled={m.status === "ferdig"}>
            {m.status === "planlagt" ? "Start →" : current && items.at(-1)?.id === current.id ? "Avslutt" : "Neste →"}
          </button>
        </form>
      </section>

      {current?.kind === "mellomspill" && <section className="card flex flex-col gap-3">
        <h2>Mellomspill</h2>
        {data.games.filter(g => g.kind === "mellomspill" && g.beforeMeetingNumber === m.number).map(g =>
          <div className="flex items-center gap-3" key={g.id}>
            <Link href={`/admin/spill/${g.id}`} className="flex-1">{g.name}</Link>
            <form action={revealRecap.bind(null, m.id, g.id)}><button className="btn-outline btn-sm" disabled={g.status !== "ferdig" || m.recapGameId === g.id}>
              {m.recapGameId === g.id ? "På storskjerm" : "Vis på storskjerm"}
            </button></form>
          </div>)}
      </section>}
      <ol className="flex flex-wrap gap-1.5">
        {items.map((a) => (
          <li key={a.id}>
            <form action={setCurrentAgendaItem.bind(null, m.id, a.id)}>
              <button
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  a.id === current?.id ? "bg-korall text-white" : "bg-lys-krem text-burgunder hover:bg-white"
                }`}
              >
                {a.order}. {isStepKind(a.kind) ? stepKinds[a.kind] : a.title}
                {a.round ? ` ${a.round}` : ""}
              </button>
            </form>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-4">
          {games.map((g) => (
            <GamePanel key={g.id} g={g} presentCount={present.size} />
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <section className="card">
            <h2 className="mb-3 text-xl font-semibold">Oppmøte ({present.size})</h2>
            <form action={saveAttendance.bind(null, m.id)} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-1.5">
                {players.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 rounded-xl bg-krem px-3 py-2 text-sm has-[:checked]:bg-gull/60">
                    <input type="checkbox" name="present" value={p.id} defaultChecked={present.has(p.id)} className="accent-burgunder" />
                    {p.name}
                  </label>
                ))}
              </div>
              <button className="btn-dark btn-sm">Lagre oppmøte</button>
            </form>
          </section>

          <section className="card">
            <h2 className="mb-3 text-xl font-semibold">I dag</h2>
            <ol className="text-sm">
              {[...day]
                .filter(([id, p]) => p > 0 || present.has(id))
                .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
                .map(([id, p]) => (
                  <li key={id} className="flex justify-between py-0.5">
                    <span>{playerName(id)}</span>
                    <span className="font-semibold tabular-nums">{p}</span>
                  </li>
                ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function KveldPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <>
      <AdminTitle title="Kjør kvelden" />
      <Suspense fallback={<Loading />}>
        <Evening searchParams={searchParams} />
      </Suspense>
    </>
  );
}
