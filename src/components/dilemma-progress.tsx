import { playerName } from "@/config/players";
import type { GameWithData } from "@/lib/data";

export function DilemmaProgress({ progress }: { progress: GameWithData["dilemmaProgress"] }) {
  if (progress.length < 2) return null;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {progress.map(({ playerId, submitted }) => (
        <li key={playerId} className="flex justify-between rounded-xl bg-lys-krem px-4 py-2 tabular-nums">
          <span>{playerName(playerId)}</span>
          <span>{submitted} / {progress.length - 1}</span>
        </li>
      ))}
    </ul>
  );
}
