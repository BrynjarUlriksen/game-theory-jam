import { playerName } from "@/config/players";
import type { Leaderboard } from "@/lib/data";
import { LeaderboardChart } from "./leaderboard";

// Leaderboard for the projector: two columns, fits 12 players on one 16:9 screen.
export function ScreenBoard({ board }: { board: Leaderboard }) {
  const started = board.rows.some((r) => r.totalt !== 0);
  const showChart = started && board.timeline.length >= 2;
  const today = board.today;
  const half = Math.ceil(board.rows.length / 2);
  const cols = [board.rows.slice(0, half), board.rows.slice(half)];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-x-8">
        {cols.map((col, i) => (
          <ol key={i} className="flex flex-col">
            {col.map((r) => {
              const lead = started && r.rank === 1;
              const podium = started && r.rank <= 3;
              return (
                <li
                  key={r.playerId}
                  className={`flex items-center gap-5 border-b border-burgunder/10 px-4 py-3 ${lead ? "rounded-2xl border-none bg-korall text-white" : ""}`}
                >
                  <span
                    className={`w-12 text-center text-3xl font-bold tabular-nums ${podium && !lead ? "text-korall" : ""} ${started ? "" : "opacity-30"}`}
                  >
                    {r.rank}
                  </span>
                  <span className="flex-1 truncate font-serif text-4xl font-semibold">{playerName(r.playerId)}</span>
                  {r.rankChange ? (
                    <span className={`text-xl font-semibold ${lead ? "" : r.rankChange > 0 ? "text-emerald-700" : "text-korall"}`}>
                      {r.rankChange > 0 ? `▲${r.rankChange}` : `▼${-r.rankChange}`}
                    </span>
                  ) : null}
                  {today && (
                    <span className={`w-16 text-right text-2xl tabular-nums ${lead ? "opacity-80" : "text-burgunder-50"}`}>
                      {(today.points[r.playerId] ?? 0) > 0 ? `+${today.points[r.playerId]}` : ""}
                    </span>
                  )}
                  <span className="w-20 text-right text-4xl font-bold tabular-nums">{r.totalt}</span>
                </li>
              );
            })}
          </ol>
        ))}
      </div>
      {showChart && (
        <div className="card p-6">
          <LeaderboardChart board={board} large />
        </div>
      )}
    </div>
  );
}
