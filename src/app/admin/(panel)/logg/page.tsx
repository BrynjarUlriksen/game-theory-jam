import { desc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { safeAuditDetails } from "@/lib/privacy";
import { Suspense } from "react";
import { AdminTitle } from "@/components/admin-ui";
import { Loading } from "@/components/ui";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { formatDateTime } from "@/lib/format";

async function Log() {
  await requireAdmin();
  const rows = await db.select().from(auditLog).orderBy(desc(auditLog.id)).limit(200);
  if (rows.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.id} className="card p-4 text-sm">
          <div className="mb-1 flex flex-wrap justify-between gap-2">
            <span className="font-mono font-semibold text-burgunder">{r.action}</span>
            <span className="text-xs text-burgunder-50">{formatDateTime(r.createdAt)}</span>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-krem p-2 text-xs whitespace-pre-wrap">{JSON.stringify(safeAuditDetails(r.action, r.details), null, 1)}</pre>
        </li>
      ))}
    </ul>
  );
}

export default function AdminLogPage() {
  return (
    <>
      <AdminTitle title="Logg" />
      <Suspense fallback={<Loading />}>
        <Log />
      </Suspense>
    </>
  );
}
