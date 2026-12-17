import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { FormatPills } from "@/components/format";
import { repeatedRule } from "@/lib/dilemma";
import { PairResult } from "@/components/pair-result";
import { MeanRecap } from "@/components/mean-recap";
import { DilemmaProgress } from "@/components/dilemma-progress";
import { ScreenBoard } from "@/components/screen-board";
import { formatDate } from "@/lib/format";
import { Wordmark } from "@/components/site-chrome";
import { TheoryMathBlock } from "@/components/theory-math";
import { mathFor } from "@/config/theory-math";
import { playerName } from "@/config/players";
import type { AgendaItem, Meeting } from "@/db/schema";
import {
  agendaFor,
  dayPoints,
  gamePoints,
  getLeaderboard,
  liveMeeting,
  loadAll,
  roundGame,
  type AllData,
  type GameWithData,
} from "@/lib/data";
import { absoluteUrl, qrSvg } from "@/lib/qr";

export const metadata = { title: "Storskjerm | Game Theory Jam" };

// Projector view. Follows the live meeting's current step; admin drives it from /admin.

function Big({ kicker, title, children }: { kicker?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      {kicker && <div className="text-2xl font-semibold tracking-widest text-korall uppercase">{kicker}</div>}
      <h1 className="text-7xl leading-tight font-semibold">{title}</h1>
      {children}
    </div>
  );
}

async function JoinQr({ size = "h-56 w-56" }: { size?: string }) {
  const url = await absoluteUrl("/meg/inn");
  const svg = await qrSvg(url);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`${size} rounded-3xl bg-lys-krem p-4`} dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="text-xl font-semibold text-burgunder-50">{url.replace(/^https?:\/\//, "")}</div>
    </div>
  );
}

/** Who plays whom. Sized so up to 6 groups fit beside the title. */
function Groups({ groups, reported, gameMasterId }: { groups: string[][]; reported?: Set<string>; gameMasterId?: string | null }) {
  return (
    <>
    {gameMasterId && <div className="text-2xl text-burgunder-50">Spilleder: {playerName(gameMasterId)}</div>}
    <ol className={`grid gap-4 ${groups.length > 4 ? "grid-cols-3" : "grid-cols-2"}`}>
      {groups.map((g, i) => (
        <li key={i} className="rounded-3xl bg-lys-krem p-5">
          <div className="mb-2 text-xl font-semibold tracking-widest text-korall uppercase">Gruppe {i + 1}</div>
          <ul className="flex flex-col gap-1">
            {g.map((id) => (
              <li
                key={id}
                className={`font-serif text-3xl font-semibold ${reported && !reported.has(id) ? "opacity-40" : ""}`}
              >
                {playerName(id)}
                {reported?.has(id) && <span className="ml-2 text-emerald-600">✓</span>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
    </>
  );
}

/** Ranked points table for one game or for the day. */
function Ranking({ rows, highlightTop = true }: { rows: { playerId: string; points: number; raw?: string | null }[]; highlightTop?: boolean }) {
  if (rows.length === 0) return <div className="text-4xl text-burgunder-50">Ingen resultater</div>;
  // Competition ranking: equal points share a rank (1, 1, 3).
  const ranked = rows.map((r) => ({ ...r, rank: 1 + rows.filter((o) => o.points > r.points).length }));
  return (
    <ol className="grid grid-flow-col grid-rows-6 gap-x-10 gap-y-3">
      {ranked.map((r) => (
        <li
          key={r.playerId}
          className={`flex items-center gap-5 rounded-3xl px-6 py-4 ${
            highlightTop && r.rank === 1 ? "bg-korall text-white" : "bg-lys-krem"
          }`}
        >
          <span className="w-10 text-3xl font-bold tabular-nums">{r.rank}</span>
          <span className="flex-1 font-serif text-4xl font-semibold">{playerName(r.playerId)}</span>
          {r.raw != null && <span className="text-2xl opacity-60 tabular-nums">{r.raw}</span>}
          <span className="w-20 text-right text-4xl font-bold tabular-nums">+{r.points}</span>
        </li>
      ))}
    </ol>
  );
}

function gameRanking(g: GameWithData) {
  const raw = new Map(g.results.map((r) => [r.playerId, r.rawValue]));
  return gamePoints(g)
    .sort((a, b) => b.points - a.points || a.playerId.localeCompare(b.playerId))
    .map((e) => ({ playerId: e.playerId, points: e.points, raw: raw.get(e.playerId) }));
}

function dayRanking(data: AllData, m: Meeting) {
  return [...dayPoints(data, m)]
    .filter(([id]) => (data.attendance.get(m.id)?.has(id) ?? false) || (dayPoints(data, m).get(id) ?? 0) > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([playerId, points]) => ({ playerId, points }));
}

async function Step({ data, m, item }: { data: AllData; m: Meeting; item: AgendaItem }) {
  const game = roundGame(data, m, item.round);

  switch (item.kind) {
    case "forklaring":
      return <Big title={item.title}><p className="max-w-5xl text-4xl leading-snug whitespace-pre-line">{item.theory}</p></Big>;
    case "svar":
    case "mellomspill": {
      const linked = data.games.filter(g => g.kind === "mellomspill" && g.beforeMeetingNumber === m.number);
      const g = linked.find(g => g.id === (item.recapId ?? m.recapGameId) && g.status === "ferdig");
      if (!g || (item.kind === "mellomspill" && item.recapId)) {
        const question = g ?? linked[0];
        return <Big title={question?.name ?? m.title}>
          <p className="max-w-5xl text-4xl leading-snug whitespace-pre-line">{item.body ?? question?.rulesText ?? m.summary}</p>
        </Big>;
      }
      return <Big title={g.name}>
        {g.food && <div className="text-3xl">{g.food.tally.map(r => <p key={r.food}>{r.food}: {r.votes}</p>)}
          {g.orderedFood && <p>Bestilt: {g.orderedFood}</p>}</div>}
        {g.scoreRule === "snitt34" && <MeanRecap game={g} showTheory={!item.recapId} />}
        {!!g.results.length && <Ranking rows={gameRanking(g)} />}
        {!item.recapId && g.scoreRule !== "snitt34" && g.theory && <p className="text-2xl">{g.theory}</p>}
      </Big>;
    }
    case "intro":
      return (
        <div className="grid grid-cols-[1fr_auto] items-center gap-16">
          <Big kicker={`#${m.number}`} title={m.title}>
            {m.theme && <div className="text-3xl text-burgunder-50">{m.theme}</div>}
            {(item.body ?? m.summary) && <p className="max-w-4xl text-4xl leading-snug">{item.body ?? m.summary}</p>}
          </Big>
          <JoinQr />
        </div>
      );

    case "oppgave":
      return (
        <Big kicker={`Runde ${item.round ?? ""}`} title={game?.name ?? item.title}>
          <FormatPills play={item.play ?? game?.play} medium={item.medium ?? game?.medium} large />
          {!(game?.scoreRule === repeatedRule && game.groups) && (item.body ?? game?.rulesText) && (
            <p className="max-w-5xl text-4xl leading-snug whitespace-pre-line">{item.body ?? game?.rulesText}</p>
          )}
          {game?.groups && <Groups groups={game.groups} gameMasterId={game.gameMasterId} />}
        </Big>
      );

    case "spill": {
      const reported = game ? new Set(game.scores.map((s) => s.playerId)) : new Set<string>();
      const players = game?.participantIds ?? [];
      return (
        <div className="grid grid-cols-[1fr_auto] items-start gap-16">
          <Big kicker={`Spill · runde ${item.round ?? ""}`} title={game?.name ?? item.title}>
            <FormatPills play={item.play ?? game?.play} medium={item.medium ?? game?.medium} large />
            {game?.scoreRule === repeatedRule ? (
              <>
                <div className="text-3xl font-semibold">Omgang {game.dilemmaTurn}</div>
                {game.groups && <Groups groups={game.groups} gameMasterId={game.gameMasterId}
                  reported={new Set(game.dilemmaProgress.filter(p => p.submitted).map(p => p.playerId))} />}
              </>
            ) : game?.scoreRule === "dilemma" ? (
              <div className="text-3xl"><DilemmaProgress progress={game.dilemmaProgress} /></div>
            ) : game?.groups ? (
              <>
                <div className="text-3xl font-semibold tabular-nums">
                  Rapportert: {players.filter((p) => reported.has(p)).length} / {players.length}
                </div>
                <Groups groups={game.groups} reported={reported} gameMasterId={game.gameMasterId} />
              </>
            ) : players.length > 0 && (
              <>
                <div className="text-3xl font-semibold tabular-nums">
                  Rapportert: {players.filter((p) => reported.has(p)).length} / {players.length}
                </div>
                <ul className="flex max-w-5xl flex-wrap gap-3">
                  {players.map((p) => (
                    <li
                      key={p}
                      className={`rounded-full px-5 py-2 text-2xl font-semibold ${
                        reported.has(p) ? "bg-emerald-600 text-white" : "bg-lys-krem text-burgunder-50"
                      }`}
                    >
                      {playerName(p)}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Big>
          {(item.medium ?? game?.medium) === "app" || game?.mode === "mobil" ? <JoinQr /> : <JoinQr size="h-40 w-40" />}
        </div>
      );
    }

    case "resultat": {
      if (game?.scoreRule === repeatedRule && game.status === "aapen") {
        return <Big title={`Gevinst · omgang ${game.dilemmaTurn}`}>
          <div className="rounded-3xl bg-lys-krem p-5 text-4xl"><PairResult game={game} /></div>
        </Big>;
      }
      const math = mathFor(item.theoryRef);
      return (
        <Big kicker={`Resultat · runde ${item.round ?? ""}`} title={game?.name ?? "Resultat"}>
          {game && (game.scoreRule === repeatedRule || game.scoreRule === "dilemma") &&
            <div className="text-2xl font-semibold">Samlet gevinst · Kveldspoeng</div>}
          {game ? <Ranking rows={gameRanking(game)} /> : null}
          {item.theory && (
            <div className="mt-4 rounded-3xl bg-gull/60 p-8 text-2xl">
              <p className="whitespace-pre-line">{item.theory}</p>
              {math && (
                <div className="text-xl">
                  <TheoryMathBlock math={math} />
                </div>
              )}
            </div>
          )}
        </Big>
      );
    }

    case "teori": {
      const math = mathFor(item.theoryRef);
      const [head, ...rest] = (item.theory ?? "").split("\n");
      return (
        <div className="grid grid-cols-[2fr_3fr] items-start gap-12">
          <Big kicker="Teori" title={head || item.title}>
            {rest.length > 0 && <p className="text-3xl leading-snug whitespace-pre-line">{rest.join("\n")}</p>}
          </Big>
          {math && (
            <div className="rounded-3xl bg-lys-krem p-8 text-2xl [&_table]:text-3xl [&_td]:min-w-32 [&_td]:py-5">
              <TheoryMathBlock math={math} />
            </div>
          )}
        </div>
      );
    }

    case "vinner": {
      const rows = dayRanking(data, m);
      const top = rows[0];
      return (
        <Big kicker="Dagens vinner" title={top && top.points > 0 ? playerName(top.playerId) : "–"}>
          <Ranking rows={rows} />
        </Big>
      );
    }

    case "ledertavle": {
      return (
        <Big kicker="Sesongen" title="Ledertavle">
          <ScreenBoard board={await getLeaderboard(data)} />
        </Big>
      );
    }

    default:
      return (
        <Big title={item.title}>
          {item.body && <p className="max-w-5xl text-4xl leading-snug whitespace-pre-line">{item.body}</p>}
        </Big>
      );
  }
}

async function Screen() {
  const data = await loadAll();
  const m = liveMeeting(data);
  const item = m ? agendaFor(data, m.id).find((a) => a.id === m.currentAgendaItemId) : undefined;

  if (m && item) return <Step data={data} m={m} item={item} />;

  if (m) {
    return (
      <div className="grid grid-cols-[1fr_auto] items-center gap-16">
        <Big kicker={`#${m.number}`} title={m.title}>
          {m.summary && <p className="max-w-4xl text-4xl leading-snug">{m.summary}</p>}
        </Big>
        <JoinQr />
      </div>
    );
  }

  // Between meetings: the next meeting, plus the season table once anyone has points.
  const board = await getLeaderboard(data);
  const upcoming = data.meetings.find((x) => x.status === "planlagt");
  const started = board.rows.some((r) => r.totalt !== 0);
  return (
    <div className={`flex flex-col gap-14 ${started ? "" : "min-h-[70vh] justify-center"}`}>
      {upcoming && (
        <div className="grid grid-cols-[1fr_auto] items-center gap-16">
          <Big kicker={`Neste · #${upcoming.number}`} title={upcoming.title}>
            {(upcoming.date || upcoming.location) && (
              <div className="text-3xl text-burgunder-50">
                {[upcoming.date && formatDate(upcoming.date), upcoming.location].filter(Boolean).join(" · ")}
              </div>
            )}
            {upcoming.theme && <div className="text-3xl">{upcoming.theme}</div>}
          </Big>
          <JoinQr size="h-48 w-48" />
        </div>
      )}
      {started && <ScreenBoard board={board} />}
    </div>
  );
}

export default function SkjermPage() {
  return (
    <main className="min-h-screen bg-krem px-12 py-10">
      <AutoRefresh seconds={2} />
      <div className="mb-10 flex justify-end">
        <Wordmark className="text-3xl text-burgunder" />
      </div>
      <Suspense fallback={<p className="text-3xl text-burgunder-50">Laster …</p>}>
        <Screen />
      </Suspense>
    </main>
  );
}
