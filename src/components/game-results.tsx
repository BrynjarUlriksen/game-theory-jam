import { FormatPills } from "@/components/format";
import { playerName } from "@/config/players";
import { gamePoints, type GameWithData } from "@/lib/data";

/** Placements and points for one game, game master shown separately. */
export function GameResults({ game }: { game: GameWithData }) {
  const points = gamePoints(game);
  const raw = new Map(game.results.map((r) => [r.playerId, r.rawValue]));
  const showsPoints = game.kind !== "mellomspill" || game.countsForBonus;
  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">{game.name}</h3>
        <FormatPills play={game.play} medium={game.medium} />
        {game.gameMasterId && (
          <span className="text-xs text-burgunder-50">Spilleder: {playerName(game.gameMasterId)}</span>
        )}
      </div>
      {points.length === 0 ? (
        null
      ) : (
        <ol className="divide-y divide-krem">
          {points.map((p) => (
            <li key={p.playerId} className="flex items-center gap-3 py-1.5 text-sm">
              <span className="w-8 font-semibold text-burgunder-50 tabular-nums">{p.rank > 0 ? `${p.rank}.` : "–"}</span>
              <span className="flex-1 font-medium">{playerName(p.playerId)}</span>
              {raw.get(p.playerId) && <span className="text-xs text-burgunder-50">{raw.get(p.playerId)}</span>}
              {showsPoints && <span className={`pill ${p.rank === 1 ? "bg-korall text-white" : "bg-krem text-burgunder"}`}>{p.points} p</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
