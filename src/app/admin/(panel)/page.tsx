import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle } from "@/components/admin-ui";
import { Loading, StatusPill } from "@/components/ui";
import { playerName } from "@/config/players";
import { getLeaderboard } from "@/lib/data";
import { formatDate } from "@/lib/format";

async function Dashboard() {
  const board = await getLeaderboard();
  const next = board.meetings.find((m) => m.status !== "ferdig");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="card">
        <h2 className="mb-2 text-xl font-semibold">Neste møte</h2>
        {next ? (
          <>
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              #{next.number} {next.title} <StatusPill status={next.status} />
            </p>
            <p className="mb-4 text-sm text-burgunder-50">{formatDate(next.date)}</p>
            <Link href={`/admin/moter/${next.id}`} className="btn-dark">
              Åpne møtet
            </Link>
          </>
        ) : null}
      </section>
      <section className="card">
        <h2 className="mb-2 text-xl font-semibold">Topp 3</h2>
        <ol className="text-sm">
          {board.rows.slice(0, 3).map((r) => (
            <li key={r.playerId} className="flex justify-between py-1">
              <span>
                {r.rank}. {playerName(r.playerId)}
              </span>
              <span className="font-semibold">{r.totalt} p</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="card sm:col-span-2">
        <h2 className="mb-3 text-xl font-semibold">Snarveier</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/moter/ny" className="btn-primary">
            Nytt møte
          </Link>
          <Link href="/admin/mellomspill" className="btn-outline">
            Mellomspill
          </Link>
          <Link href="/admin/justeringer" className="btn-outline">
            Justeringer
          </Link>
          <Link href="/skjerm" className="btn-outline">
            Storskjerm
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <AdminTitle title="Oversikt" />
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
