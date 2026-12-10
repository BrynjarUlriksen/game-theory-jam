"use client";

import { clearGroups, movePlayerToGroup, shuffleGroups } from "@/app/admin/actions";

// Admin: split present players into groups for one game, then fix by hand.
export function GroupEditor({
  gameId,
  groups,
  names,
  defaultSize,
  gameMasterId,
}: {
  gameId: number;
  groups: string[][] | null;
  names: Record<string, string>;
  defaultSize: number;
  gameMasterId: string | null;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-krem p-3">
      <form action={shuffleGroups.bind(null, gameId)} className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm font-semibold">
          Per gruppe
          <input name="size" type="number" min={1} max={12} defaultValue={defaultSize} className="input w-16 py-1 text-center" />
        </label>
        <button className="btn-primary btn-sm">{groups ? "Stokk på nytt" : "Lag grupper"}</button>
        {groups && (
          <button formAction={clearGroups.bind(null, gameId)} className="btn-outline btn-sm">
            Fjern
          </button>
        )}
      </form>
      {groups && gameMasterId && (
        <div className="text-sm">
          <span className="font-semibold">Spilleder:</span> {names[gameMasterId] ?? gameMasterId}
        </div>
      )}
      {groups && (
        <ol className="grid gap-2 sm:grid-cols-2">
          {groups.map((g, i) => (
            <li key={i} className="rounded-xl bg-lys-krem p-2">
              <div className="mb-1 text-xs font-semibold tracking-wide text-korall uppercase">Gruppe {i + 1}</div>
              <ul className="flex flex-col gap-1">
                {g.map((id) => (
                  <li key={id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{names[id] ?? id}</span>
                    <form action={movePlayerToGroup.bind(null, gameId, id)}>
                      <select
                        name="to"
                        defaultValue={i}
                        onChange={(e) => e.currentTarget.form?.requestSubmit()}
                        className="rounded-lg border border-burgunder/20 bg-white px-1 py-0.5 text-xs"
                        aria-label={`Flytt ${names[id] ?? id}`}
                      >
                        {groups.map((_, j) => (
                          <option key={j} value={j}>
                            Gruppe {j + 1}
                          </option>
                        ))}
                        <option value={groups.length}>Ny gruppe</option>
                      </select>
                    </form>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
