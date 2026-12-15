"use client";

import { useActionState, useState } from "react";
import { type ScoreRuleInput } from "@/lib/evening";
import { reportScores, type ReportState } from "@/app/player-actions";

/** Score entry for one game: the reporter fills in their own score, or the whole pair/group. */
export function ReportForm({
  gameId,
  me,
  players,
  lowerWins,
  group,
  solo,
  label,
  answerInput,
  initialAnswer,
}: {
  gameId: number;
  me: string;
  players: { id: string; name: string }[];
  lowerWins: boolean;
  /** The reporter's group: rows start with the whole group, reporter first. */
  group?: string[];
  /** Own answer only, no teammates (secret-answer games). */
  solo?: boolean;
  /** Replaces the "Høyest vinner" line. */
  label?: string;
  /** Input for one private between-meeting answer. */
  answerInput?: ScoreRuleInput;
  /** Existing answer, prefilled when editing it. */
  initialAnswer?: number;
}) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportScores.bind(null, gameId), {});
  const start = solo ? [me] : [me, ...(group ?? []).filter((id) => id !== me)];
  const [rows, setRows] = useState<string[]>(start);
  const others = players.filter((p) => !rows.includes(p.id));
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? id;

  return (
    <form
      action={async (f) => {
        await action(f);
        setRows(start);
      }}
      key={state.ok}
      className="flex flex-col gap-3"
    >
      {answerInput ? (
        answerInput.type === "choice" ? (
          <label className="flex flex-col gap-2">
            <span className="label">{label}</span>
            <select name="answer" required defaultValue={initialAnswer === undefined ? "" : String(initialAnswer)} className="input">
              <option value="" disabled>Velg svar</option>
              {answerInput.options.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="flex flex-col gap-2">
            <span className="label">{label}</span>
            <input
              name="answer"
              type="number"
              min={answerInput.min}
              max={answerInput.max}
              step={answerInput.step}
              defaultValue={initialAnswer}
              required
              inputMode="decimal"
              autoComplete="off"
              className="input text-center text-xl"
            />
          </label>
        )
      ) : (
        <>
          {rows.map((id) => (
            <label key={id} className="flex items-center gap-3 rounded-2xl bg-krem px-4 py-3">
              <span className="flex-1 text-lg font-semibold">{name(id)}</span>
              <input
                name={`score:${id}`}
                inputMode="decimal"
                autoComplete="off"
                placeholder={solo ? "Svar" : "Poeng"}
                className="input w-28 text-center text-xl"
              />
              {id !== me && (
                <button type="button" onClick={() => setRows(rows.filter((x) => x !== id))} className="btn-outline btn-sm">
                  ✕
                </button>
              )}
            </label>
          ))}
          {!solo && others.length > 0 && (
            <select
              value=""
              onChange={(e) => e.target.value && setRows([...rows, e.target.value])}
              className="input"
            >
              <option value="">+ Legg til medspiller</option>
              {others.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <p className="text-xs text-burgunder-50">{label ?? (lowerWins ? "Lavest vinner" : "Høyest vinner")}</p>
        </>
      )}
      {state.error && <p className="font-medium text-korall">{state.error}</p>}
      {state.ok && <p className="font-medium text-emerald-700">{state.ok}</p>}
      <button className="btn-primary py-3 text-lg" disabled={pending}>
        {pending ? "Sender …" : "Send"}
      </button>
    </form>
  );
}
