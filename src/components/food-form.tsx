"use client";
import { useActionState } from "react";
import { reportScores, type ReportState } from "@/app/player-actions";

export function FoodForm({ gameId, menu, ballot }: { gameId: number; menu: string[]; ballot?: { vote: string; prediction: string } }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportScores.bind(null, gameId), {});
  return <form action={action} className="flex flex-col gap-3">
    {([['vote', 'Hva vil du spise?'], ['prediction', 'Hva får flest stemmer?']] as const).map(([field, label]) =>
      <label key={field}>{label}<select name={field} required defaultValue={ballot?.[field] ?? ''} className="input">
        <option value="" disabled>Velg matrett</option>{menu.map(food => <option key={food}>{food}</option>)}
      </select></label>)}
    <button className="btn-primary" disabled={pending}>Lagre svar</button>
    {(state.error || state.ok || ballot) && <p role="status">{state.error ?? state.ok ?? 'Svar lagret.'}</p>}
  </form>;
}
