import { redirect } from "next/navigation";
import { Suspense } from "react";
import { deleteReport, leavePlayer } from "@/app/player-actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { FormatPills } from "@/components/format";
import { ReportForm } from "@/components/report-form";
import { Wordmark } from "@/components/site-chrome";
import { Loading } from "@/components/ui";
import { playerName, players } from "@/config/players";
import { currentPlayer } from "@/lib/auth";
import { dayPoints, liveMeeting, loadAll } from "@/lib/data";
import { isScoreRule, scoreRules } from "@/lib/evening";

export const metadata = { title: "Meg | Game Theory Jam" };

async function Me() {
  const me = await currentPlayer();
  if (!me) redirect("/meg/inn");
  const data = await loadAll();
  const m = liveMeeting(data);
  const open = data.games.filter((g) => g.status === "aapen");
  const present = m ? (data.attendance.get(m.id) ?? new Set<string>()) : new Set<string>();
  const roster = players.filter((p) => present.size === 0 || present.has(p.id) || p.id === me);
  const today = m ? (dayPoints(data, m).get(me) ?? 0) : null;

  return (
    <div className="flex flex-col gap-5">
      <AutoRefresh seconds={5} />
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">{playerName(me)}</h1>
        {today !== null && (
          <div className="text-right">
            <div className="label">I dag</div>
            <div className="font-serif text-3xl font-semibold tabular-nums">{today}</div>
          </div>
        )}
      </div>

      {open.length === 0 && <div className="card text-center text-xl font-semibold">Ingen åpne spill</div>}

      {open.map((g) => {
        const mine = [...new Set(g.scores.filter((s) => s.reportedBy === me).map((s) => s.reportId))];
        const groupIndex = g.groups?.findIndex((x) => x.includes(me)) ?? -1;
        const myGroup = groupIndex >= 0 ? g.groups![groupIndex] : null;
        return (
          <section key={g.id} className="card flex flex-col gap-4">
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="pill bg-gull text-burgunder">{g.kind === "mellomspill" ? "Mellomspill" : "Spill"}</span>
                <h2 className="text-2xl font-semibold">{g.name}</h2>
              </div>
              <FormatPills play={g.play} medium={g.medium} />
              {g.rulesText && <p className="mt-3 whitespace-pre-line text-sm">{g.rulesText}</p>}
            </div>
            {myGroup && (
              <div className="rounded-2xl bg-gull/60 px-4 py-3">
                <div className="label">Gruppe {groupIndex + 1}</div>
                <div className="text-lg font-semibold">{myGroup.map((id) => playerName(id)).join(" · ")}</div>
              </div>
            )}
            <ReportForm
              gameId={g.id}
              me={me}
              players={roster.map((p) => ({ id: p.id, name: p.name }))}
              lowerWins={g.lowerWins}
              group={myGroup ?? undefined}
              solo={isScoreRule(g.scoreRule)}
              label={isScoreRule(g.scoreRule) ? scoreRules[g.scoreRule].label : undefined}
            />
            {mine.length > 0 && (
              <ul className="flex flex-col gap-1 text-sm">
                {mine.map((rid) => {
                  const rows = g.scores.filter((s) => s.reportId === rid);
                  return (
                    <li key={rid} className="flex items-center justify-between gap-2 rounded-xl bg-krem px-3 py-2">
                      <span>
                        {isScoreRule(g.scoreRule) ? `Ditt svar: ${rows[0].score}` : rows.map((r) => `${playerName(r.playerId)} ${r.score}`).join(" · ")}
                      </span>
                      <form action={deleteReport.bind(null, g.id, rid, false)}>
                        <button className="btn-outline btn-sm">Angre</button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}

      <form action={leavePlayer} className="self-center">
        <button className="text-sm text-burgunder-50 underline">Logg ut</button>
      </form>
    </div>
  );
}

export default function MePage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <div className="mb-4">
        <Wordmark className="text-burgunder" />
      </div>
      <Suspense fallback={<Loading />}>
        <Me />
      </Suspense>
    </main>
  );
}
