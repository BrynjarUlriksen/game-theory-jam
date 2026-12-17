"use client";

import { useActionState } from "react";
import { reportScores, type ReportState } from "@/app/player-actions";
import type { Decision } from "@/lib/dilemma";

export function DilemmaForm({ gameId, name, decision, turn }: { gameId: number; name: string; decision: Decision; turn: number }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportScores.bind(null, gameId), {});
  return (
    <form action={action} aria-label={name} className="flex flex-col gap-2 border-t border-krem pt-3">
      <div className="flex justify-between font-semibold">
        <span>{name}</span>
        {decision.locked && <span>Låst</span>}
      </div>
      {!decision.locked && <>
        <input type="hidden" name="turn" value={turn} />
        <input type="hidden" name="opponent" value={decision.opponentId} />
        <div className="grid grid-cols-2 gap-2">
          <button name="move" value="cooperate" disabled={pending} aria-pressed={decision.cooperate === true}
            className={decision.cooperate === true ? "btn-primary" : "btn-outline"}>Samarbeid</button>
          <button name="move" value="defect" disabled={pending} aria-pressed={decision.cooperate === false}
            className={decision.cooperate === false ? "btn-primary" : "btn-outline"}>Svik</button>
        </div>
        {state.error && <p role="alert">{state.error}</p>}
      </>}
    </form>
  );
}
