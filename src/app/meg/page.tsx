import { redirect } from "next/navigation";
import { Suspense } from "react";
import { deleteReport, leavePlayer } from "@/app/player-actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { DilemmaForm } from "@/components/dilemma-form";
import { FoodForm } from "@/components/food-form";
import { ReportForm } from "@/components/report-form";
import { Wordmark } from "@/components/site-chrome";
import { Loading } from "@/components/ui";
import { playerName } from "@/config/players";
import { isDilemma, repeatedRule } from "@/lib/dilemma";
import { currentPlayer } from "@/lib/auth";
import { playerPrompts } from "@/lib/player-prompts";
import { isScoreRule, scoreRules } from "@/lib/evening";

export const metadata = { title: "Meg | Game Theory Jam" };

type Props = PageProps<"/meg">;

async function Me({ searchParams }: Props) {
  const me = await currentPlayer();
  if (!me) redirect("/meg/inn");
  const { mote } = await searchParams;
  const nr = typeof mote === "string" && /^[1-9]\d*$/.test(mote) ? Number(mote) : undefined;
  const prompts = mote !== undefined && (!nr || nr > 2147483647) ? [] : await playerPrompts(me, nr);
  return (
    <div className="flex flex-col gap-5">
      <AutoRefresh seconds={5} />
      <h1 className="text-3xl font-semibold">{playerName(me)}</h1>
      {prompts.map(g => {
        const rule = isScoreRule(g.scoreRule) ? scoreRules[g.scoreRule] : null;
        if (isDilemma(g.scoreRule)) return g.decisions.length ? (
          <section key={g.id} className="card flex flex-col gap-4">
            <h2 className="text-2xl font-semibold">{g.name}</h2>
            {g.rulesText && <p className="whitespace-pre-line text-sm">{g.rulesText}</p>}
            {g.scoreRule === repeatedRule && <h3 className="font-semibold">Omgang {g.dilemmaTurn}</h3>}
            {g.last && <div className="rounded-xl bg-krem p-3 text-sm">
              <strong>Omgang {g.last.turn}</strong>
              <p>Du: {g.last.cooperate ? "Samarbeid" : "Svik"}</p>
              <p>{playerName(g.last.opponentId)}: {g.last.opponentCooperates ? "Samarbeid" : "Svik"}</p>
            </div>}
            {g.decisions.map(d => <DilemmaForm key={d.opponentId + ":" + g.dilemmaTurn} turn={g.dilemmaTurn} gameId={g.id} name={playerName(d.opponentId)} decision={d} />)}
          </section>
        ) : null;
        if (g.scoreRule === "matvalg") return <section key={g.id} className="card flex flex-col gap-4">
          <h2 className="text-2xl font-semibold">{g.name}</h2>
          <FoodForm gameId={g.id} menu={g.foodOptions ?? []} ballot={g.ballot} />
        </section>;
        if (g.kind === "mellomspill" && !rule) return null;
        const ownAnswer = g.reports.find(r => r.playerId === me);
        return (
          <section key={g.id} className="card flex flex-col gap-4">
            <h2 className="text-2xl font-semibold">{g.name}</h2>
            {g.rulesText && <p className="whitespace-pre-line text-sm">{g.rulesText}</p>}
            <ReportForm gameId={g.id} me={me} lowerWins={g.lowerWins}
              players={rule ? [] : g.group.map(id => ({ id, name: playerName(id) }))}
              group={rule ? undefined : g.group} solo={!!rule}
              answerInput={rule?.input} label={rule?.label} initialAnswer={rule ? ownAnswer?.score : undefined} />
            {rule && ownAnswer && <p className="text-sm font-medium">Svar lagret.</p>}
            {!rule && [...new Set(g.reports.map(r => r.reportId))].map(id => (
              <form key={id} action={deleteReport.bind(null, g.id, id, false)} className="flex justify-between">
                <span>{g.reports.filter(r => r.reportId === id).map(r => playerName(r.playerId) + " " + r.score).join(" · ")}</span>
                <button className="btn-outline btn-sm">Angre</button>
              </form>
            ))}
          </section>
        );
      })}
      <form action={leavePlayer} className="self-center"><button className="text-sm underline">Logg ut</button></form>
    </div>
  );
}

export default function MePage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <div className="mb-4"><Wordmark className="text-burgunder" /></div>
      <Suspense fallback={<Loading />}><Me {...props} /></Suspense>
    </main>
  );
}
