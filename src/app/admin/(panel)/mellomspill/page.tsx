import Link from "next/link";
import { Suspense } from "react";
import { createGame } from "@/app/admin/actions";
import { mellomspillTemplates } from "@/config/games";
import { AdminTitle } from "@/components/admin-ui";
import { Loading } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { gameStatusLabel } from "@/lib/format";

async function List() {
  const data = await loadAll();
  const games = data.games
    .filter((g) => g.kind === "mellomspill")
    .sort((a, b) => (a.beforeMeetingNumber ?? 99) - (b.beforeMeetingNumber ?? 99));
  const nextNumber = (data.meetings.find((m) => m.status !== "ferdig")?.number ?? 1);
  return (
    <>
      <ul className="mb-6 flex flex-col gap-2">
        {games.map((g) => (
          <li key={g.id}>
            <Link href={`/admin/spill/${g.id}`} className="card flex items-center gap-3 p-4 hover:bg-white">
              <span className="pill bg-gull text-burgunder">Før #{g.beforeMeetingNumber ?? "?"}</span>
              <span className="flex-1 font-semibold">{g.name}</span>
              <span className="text-xs text-burgunder-50">
                {gameStatusLabel[g.status]} · {g.results.length} plassert
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <form action={createGame.bind(null, null)} className="card flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1">
          <span className="label">Mal</span>
          <select name="template" className="input" defaultValue="">
            <option value="">Egen</option>
            {mellomspillTemplates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-48 flex-1">
          <span className="label">Navn</span>
          <input name="name" placeholder="Fra mal" className="input" />
        </label>
        <label className="w-28">
          <span className="label">Før møte nr.</span>
          <input name="beforeMeetingNumber" type="number" min={1} defaultValue={nextNumber} className="input" />
        </label>
        <label>
          <span className="label">Modus</span>
          <select name="mode" defaultValue="mobil" className="input">
            <option value="mobil">Mobil</option>
            <option value="manuell">Manuell</option>
          </select>
        </label>
        <button className="btn-primary">Legg til</button>
      </form>
    </>
  );
}

export default function AdminMellomspillPage() {
  return (
    <>
      <AdminTitle title="Mellomspill" />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}
