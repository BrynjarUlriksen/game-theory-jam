import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { FormatPills } from "@/components/format";
import { LeaderboardChart, LeaderboardTable } from "@/components/leaderboard";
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

// Projector view. Follows the live meeting's current step; admin drives it from /admin/kveld.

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
  const mellomspill = data.games.find((g) => g.kind === "mellomspill" && g.beforeMeetingNumber === m.number);

  switch (item.kind) {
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

    case "mellomspill":
      return (
        <Big kicker="Mellomspill" title={mellomspill?.name ?? "Mellomspill"}>
          {mellomspill ? <Ranking rows={gameRanking(mellomspill)} /> : null}
        </Big>
      );

    case "oppgave":
      return (
        <Big kicker={`Runde ${item.round ?? ""}`} title={game?.name ?? item.title}>
          <FormatPills play={item.play ?? game?.play} medium={item.medium ?? game?.medium} large />
          {(item.body ?? game?.rulesText) && (
            <p className="max-w-5xl text-4xl leading-snug whitespace-pre-line">{item.body ?? game?.rulesText}</p>
          )}
        </Big>
      );

    case "spill": {
      const reported = game ? new Set(game.scores.map((s) => s.playerId)) : new Set<string>();
      const players = game?.participantIds ?? [];
      return (
        <div className="grid grid-cols-[1fr_auto] items-start gap-16">
          <Big kicker={`Spill · runde ${item.round ?? ""}`} title={game?.name ?? item.title}>
            <FormatPills play={item.play ?? game?.play} medium={item.medium ?? game?.medium} large />
            {players.length > 0 && (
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
      const math = mathFor(item.theoryRef);
      return (
        <Big kicker={`Resultat · runde ${item.round ?? ""}`} title={game?.name ?? "Resultat"}>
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
      const board = await getLeaderboard();
      return (
        <div className="grid gap-8 xl:grid-cols-[3fr_2fr]">
          <LeaderboardTable board={board} large />
          <div className="card self-start p-6">
            <LeaderboardChart board={board} large />
          </div>
        </div>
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

  const board = await getLeaderboard();
  return (
    <div className="grid gap-8 xl:grid-cols-[3fr_2fr]">
      <LeaderboardTable board={board} large />
      <div className="card self-start p-6">
        <LeaderboardChart board={board} large />
      </div>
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
