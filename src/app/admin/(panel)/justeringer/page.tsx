import { Suspense } from "react";
import { createAdjustment, deleteAdjustment } from "@/app/admin/actions";
import { AdminTitle, DangerButton } from "@/components/admin-ui";
import { Loading } from "@/components/ui";
import { players, playerName } from "@/config/players";
import { loadAll } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

async function Adjustments() {
  const data = await loadAll();
  const lastDone = [...data.meetings].reverse().find((m) => m.status === "ferdig")?.number;
  return (
    <>
      <form action={createAdjustment} className="card mb-6 grid gap-3 sm:grid-cols-[1fr_6rem_2fr_7rem_auto] sm:items-end">
        <label>
          <span className="label">Spiller</span>
          <select name="playerId" required className="input">
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Poeng</span>
          <input name="points" type="number" required placeholder="+2 / -1" className="input" />
        </label>
        <label>
          <span className="label">Begrunnelse</span>
          <input name="reason" required className="input" />
        </label>
        <label>
          <span className="label">Fra møte nr.</span>
          <input name="meetingNumber" type="number" min={1} defaultValue={lastDone ?? ""} className="input" title="Brukes i grafen. Tom = kun nåværende stilling." />
        </label>
        <button className="btn-dark">Legg til</button>
      </form>

      {data.adjustments.length > 0 && (
        <ul className="flex flex-col gap-2">
          {data.adjustments.map((a) => (
            <li key={a.id} className="card flex flex-wrap items-center gap-3 p-4 text-sm">
              <span className={`pill ${a.points > 0 ? "bg-gull text-burgunder" : "bg-lilla-10 text-lilla"}`}>
                {a.points > 0 ? "+" : ""}
                {a.points}
              </span>
              <span className="font-semibold">{playerName(a.playerId)}</span>
              <span className="flex-1">{a.reason}</span>
              <span className="text-xs text-burgunder-50">
                {a.meetingNumber ? `fra #${a.meetingNumber} · ` : ""}
                {formatDateTime(a.createdAt)}
              </span>
              <form action={deleteAdjustment.bind(null, a.id)}>
                <DangerButton label="Slett" confirm="Slette justeringen?" />
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminAdjustmentsPage() {
  return (
    <>
      <AdminTitle title="Justeringer" />
      <Suspense fallback={<Loading />}>
        <Adjustments />
      </Suspense>
    </>
  );
}
