import Link from "next/link";
import { Suspense } from "react";
import { createGame, setGameStatus } from "@/app/admin/actions";
import { mellomspillTemplates } from "@/config/games";
import { AdminTitle } from "@/components/admin-ui";
import { Loading } from "@/components/ui";
import { loadAll } from "@/lib/data";

async function List() {
  const data = await loadAll();
  const games = data.games
    .filter((g) => g.kind === "mellomspill")
    .sort((a, b) => (a.beforeMeetingNumber ?? 99) - (b.beforeMeetingNumber ?? 99));
  const nextNumber = data.meetings.find((m) => m.status === "planlagt")?.number ?? 1;

  return (
    <>
      <ul className="mb-6 flex flex-col gap-2">
        {games.map((g) => (
          <li key={g.id} className="card flex items-center gap-3 p-4">
            <Link href={`/admin/spill/${g.id}`} className="flex flex-1 flex-wrap items-center gap-3">
              <span className="pill bg-gull text-burgunder">Før #{g.beforeMeetingNumber ?? "?"}</span>
              <span className="flex-1 font-semibold">{g.name}</span>
              <span className="text-xs text-burgunder-50">
                {g.status === "aapen" ? "Svarrunde åpen" : g.status === "ferdig" ? "Resultat klart" : "Ikke åpnet"} · {g.scoreRule === "matvalg" ? g.foodRespondents.length : g.scores.length} svar · {g.results.length} rangert
              </span>
            </Link>
            {g.beforeMeetingNumber && <Link href={`/admin?mote=${data.meetings.find(m => m.number === g.beforeMeetingNumber)?.id ?? ""}`} className="btn-dark btn-sm">Kjør kvelden</Link>}
            <form action={setGameStatus.bind(null, g.id, g.status === "aapen" ? "ferdig" : "aapen")}>
              <button className="btn-outline btn-sm">{g.status === "aapen" ? "Steng" : g.status === "ferdig" ? "Åpne igjen" : "Åpne"}</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={createGame.bind(null, null)} className="card flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1">
          <span className="label">Mal</span>
          <select name="template" className="input" defaultValue="">
            <option value="">Egen</option>
            {mellomspillTemplates.map((template) => (
              <option key={template.name} value={template.name}>{template.name}</option>
            ))}
          </select>
        </label>
        <label className="min-w-48 flex-1">
          <span className="label">Navn</span>
          <input name="name" placeholder="Navn på mellomspill" className="input" />
        </label>
        <label className="w-28">
          <span className="label">Før møte nr.</span>
          <input name="beforeMeetingNumber" type="number" min={1} defaultValue={nextNumber} className="input" />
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
