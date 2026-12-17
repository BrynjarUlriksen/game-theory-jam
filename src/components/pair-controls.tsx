import { continueDilemma, shuffleGroups } from "@/app/admin/actions";
import { playerName } from "@/config/players";
import type { GameWithData } from "@/lib/data";
import { validPairs } from "@/lib/dilemma";
import { PairResult } from "./pair-result";

export function PairControls({ game: g, revealed }: { game: GameWithData; revealed: boolean }) {
  const ids = g.dilemmaProgress.map(p => p.playerId);
  const ready = validPairs(g.groups, ids);
  const complete = ready && g.dilemmaProgress.every(p => p.submitted === 1);
  const submitted = new Set(g.dilemmaProgress.filter(p => p.submitted).map(p => p.playerId));
  const action = continueDilemma.bind(null, g.id, g.dilemmaTurn);
  if (revealed) return (
    <>
      <PairResult game={g} />
      <div className="flex flex-wrap gap-2">
        <form action={action.bind(null, "same")}><button className="btn-primary">Samme par</button></form>
        {ids.length >= 4 && <form action={action.bind(null, "new")}><button className="btn-primary">Nye par</button></form>}
        <form action={action.bind(null, "finish")}><button className="btn-dark">Avslutt parspill</button></form>
      </div>
    </>
  );
  return (
    <>
      {g.status === "planlagt" && <form action={shuffleGroups.bind(null, g.id)}>
        <button className={g.groups ? "btn-outline btn-sm" : "btn-primary text-lg"}>{g.groups ? "Stokk på nytt" : "Lag par"}</button>
      </form>}
      {ready && <div className="rounded-2xl bg-krem p-4">
        <h3 className="mb-2 font-semibold">Omgang {g.dilemmaTurn}</h3>
        {g.groups?.map(([a, b]) => <div key={a} className="grid grid-cols-2 gap-2 py-1">
          {[a, b].map(id => <span key={id}>{playerName(id)} {submitted.has(id) && "✓"}</span>)}
        </div>)}
        {g.gameMasterId && <div>Spilleder: {playerName(g.gameMasterId)}</div>}
      </div>}
      {g.status === "aapen" && <form action={action.bind(null, "reveal")}>
        <button className="btn-primary" disabled={!complete}>Vis resultat</button>
      </form>}
    </>
  );
}
