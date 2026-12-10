"use client";

import { useActionState } from "react";
import { enterPlayer, type PlayerLoginState } from "@/app/player-actions";

export function PlayerLoginForm({
  players,
  selected,
  neste,
}: {
  players: { id: string; name: string }[];
  selected: string | null;
  neste: string;
}) {
  const [state, action, pending] = useActionState<PlayerLoginState, FormData>(enterPlayer, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="neste" value={neste} />
      <label>
        <span className="label">Hvem er du?</span>
        <select name="player" required defaultValue={selected ?? ""} className="input text-lg">
          <option value="" disabled>
            Velg
          </option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="label">PIN</span>
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          pattern="\d{3}"
          maxLength={3}
          autoComplete="off"
          autoFocus={!!selected}
          required
          className="input text-center text-2xl tracking-[0.4em]"
        />
      </label>
      {state.error && <p className="text-sm font-medium text-korall">{state.error}</p>}
      <button className="btn-dark" disabled={pending}>
        {pending ? "Sjekker …" : "Inn"}
      </button>
    </form>
  );
}
