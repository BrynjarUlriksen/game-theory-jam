import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { ensurePins, regeneratePin } from "@/app/admin/actions";
import { AdminTitle } from "@/components/admin-ui";
import { Loading } from "@/components/ui";
import { players } from "@/config/players";
import { db } from "@/db";
import { playerPin } from "@/db/schema";
import { absoluteUrl, qrSvg } from "@/lib/qr";

// Print or show this page to hand out PINs: each card has the player's QR code and PIN.
async function Pins() {
  await requireAdmin();
  const rows = await db.select().from(playerPin);
  const pins = new Map(rows.map((r) => [r.playerId, r.pin]));
  const cards = await Promise.all(
    players.map(async (p) => {
      const url = await absoluteUrl(`/meg/inn?spiller=${p.id}`);
      return { ...p, pin: pins.get(p.id) ?? null, svg: await qrSvg(url) };
    }),
  );
  const missing = cards.some((c) => !c.pin);
  return (
    <>
      {missing && (
        <form action={ensurePins} className="mb-4">
          <button className="btn-primary">Lag manglende PIN-er</button>
        </form>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <li key={c.id} className="card flex items-center gap-4">
            <div className="h-24 w-24 shrink-0" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-lg font-semibold">{c.name}</div>
              <div className="font-mono text-3xl font-bold tracking-widest tabular-nums">{c.pin ?? "–"}</div>
              <form action={regeneratePin.bind(null, c.id)}>
                <button className="mt-1 text-xs text-burgunder-50 underline">Ny PIN</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function PlayersAdminPage() {
  return (
    <>
      <AdminTitle title="Spillere" />
      <Suspense fallback={<Loading />}>
        <Pins />
      </Suspense>
    </>
  );
}
