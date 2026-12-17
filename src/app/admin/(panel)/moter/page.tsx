import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle } from "@/components/admin-ui";
import { Loading, StatusPill } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { formatDate } from "@/lib/format";

async function List() {
  const data = await loadAll();
  return (
    <ul className="flex flex-col gap-2">
      {data.meetings.map((m) => (
        <li key={m.id}>
          <Link href={`/admin/moter/${m.id}`} className="card flex items-center gap-3 p-4 hover:bg-white">
            <span className="w-8 font-serif text-lg font-semibold text-burgunder">#{m.number}</span>
            <span className="flex-1">
              <span className="font-semibold">{m.title}</span>
              <span className="block text-xs text-burgunder-50">
                {formatDate(m.date)} · {m.templateId && m.status === "planlagt" ? 2 : data.games.filter((g) => g.meetingId === m.id).length} spill · {data.attendance.get(m.id)?.size ?? 0} til stede
              </span>
            </span>
            <StatusPill status={m.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function AdminMeetingsPage() {
  return (
    <>
      <AdminTitle title="Møter">
        <Link href="/admin/moter/ny" className="btn-primary">
          Nytt møte
        </Link>
      </AdminTitle>
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}
