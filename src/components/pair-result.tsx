import { playerName } from "@/config/players";
import type { GameWithData } from "@/lib/data";
import { revealedPayoffs } from "@/lib/dilemma-store";

/** Show this turn's gains, not placement points or individual choices. */
export async function PairResult({ game }: { game: GameWithData }) {
  const gains = await revealedPayoffs(game.id, game.dilemmaTurn);
  if (!game.groups || !game.groups.flat().every(id => gains.has(id))) return null;
  return (
    <div className="grid gap-2 tabular-nums">
      {game.groups.map(([a, b]) => (
        <div key={a} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl bg-krem px-4 py-2">
          <span className="text-right">{playerName(a)}</span>
          <strong className="rounded-xl bg-gull px-4 py-1">{gains.get(a)} : {gains.get(b)}</strong>
          <span>{playerName(b)}</span>
        </div>
      ))}
    </div>
  );
}
