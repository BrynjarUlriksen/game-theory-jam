import Link from "next/link";
import { playerIds, playerName } from "@/config/players";
import type { Leaderboard } from "@/lib/data";
import { TellerChart } from "./teller-chart";

function Change({ value }: { value: number | null }) {
  if (value === null || value === 0) return <span className="text-burgunder-50/50">–</span>;
  return value > 0 ? (
    <span className="text-emerald-700">▲{value}</span>
  ) : (
    <span className="text-korall">▼{-value}</span>
  );
}

function RankBadge({ rank, large }: { rank: number; large?: boolean }) {
  const style =
    rank === 1 ? "bg-korall text-white" : rank <= 3 ? "bg-gull text-burgunder" : "bg-krem text-burgunder";
  const size = large ? "h-14 w-14 text-2xl" : "h-9 w-9 text-sm";
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${size} ${style}`}>{rank}</span>;
}

export function LeaderboardTable({ board, large = false }: { board: Leaderboard; large?: boolean }) {
  const played = board.meetings.filter((m) => m.status !== "planlagt");
  return (
    <ol className="flex flex-col gap-2">
      {board.rows.map((r) => (
        <li key={r.playerId} className={`card flex items-center gap-3 ${large ? "gap-6 p-5" : "p-3 sm:p-4"}`}>
          <RankBadge rank={r.rank} large={large} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              {large ? (
                <span className="truncate font-serif text-4xl font-semibold text-burgunder">{playerName(r.playerId)}</span>
              ) : (
                <Link href={`/spillere/${r.playerId}`} className="truncate font-semibold text-burgunder hover:underline">
                  {playerName(r.playerId)}
                </Link>
              )}
              <span className={large ? "text-2xl" : "text-xs"}>
                <Change value={r.rankChange} />
              </span>
            </div>
            {!large && played.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1" aria-label="Poeng per møte">
                {r.meetingScores.map((m) => (
                  <span
                    key={m.meetingId}
                    title={`Møte ${m.meetingNumber}${m.dropped ? " (strøket)" : ""}${m.present ? "" : " – fravær"}`}
                    className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${
                      m.dropped
                        ? "bg-lilla-10/60 text-lilla/50 line-through"
                        : m.present
                          ? "bg-krem text-burgunder"
                          : "border border-dashed border-lilla-10 text-lilla/60"
                    }`}
                  >
                    {m.score}
                  </span>
                ))}
                {r.bonus > 0 && <span className="pill bg-gull text-burgunder" title="Mellomspill-bonus">+{r.bonus} bonus</span>}
                {r.adjustments !== 0 && (
                  <span className="pill bg-lilla-10 text-lilla" title="Justering">
                    {r.adjustments > 0 ? "+" : ""}
                    {r.adjustments} just.
                  </span>
                )}
              </div>
            )}
          </div>
          <div className={`grid grid-flow-col gap-x-3 text-right sm:gap-x-6 ${large ? "gap-x-10" : ""}`}>
            {board.today && (
              <Stat
                label={board.today.label}
                value={r.meetingScores.find((m) => m.meetingId === board.today!.meetingId)?.score ?? 0}
                large={large}
              />
            )}
            <Stat label="Totalt" value={r.totalt} strong large={large} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function Stat({ label, value, strong, large }: { label: string; value: number; strong?: boolean; large?: boolean }) {
  return (
    <div>
      <div className={`${large ? "text-sm" : "text-[10px]"} font-semibold tracking-wide text-burgunder-50 uppercase`}>{label}</div>
      <div
        className={`tabular-nums ${strong ? "font-bold text-burgunder" : "text-burgunder-50"} ${
          large ? (strong ? "text-5xl" : "text-3xl") : strong ? "text-xl" : "text-base"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

export function LeaderboardChart({ board, large }: { board: Leaderboard; large?: boolean }) {
  return <TellerChart timeline={board.timeline} playerIds={playerIds} large={large} />;
}
