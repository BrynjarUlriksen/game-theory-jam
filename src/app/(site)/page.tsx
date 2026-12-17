import Link from "next/link";
import { Suspense } from "react";
import { Agenda } from "@/components/agenda";
import { Loading, StatusPill } from "@/components/ui";
import { playerName } from "@/config/players";
import { currentItem, getLeaderboard, isRevealed, loadAll, publicAgendaFor } from "@/lib/data";
import { formatDate } from "@/lib/format";

async function Home() {
  const data = await loadAll();
  const board = await getLeaderboard(data);
  const live = currentItem(data);
  const next = live?.meeting ?? data.meetings.find((m) => m.status === "planlagt");
  const openMellomspill = data.games.filter((g) => g.kind === "mellomspill" && g.status === "aapen");
  const top = board.rows.slice(0, 3);
  const anyPoints = board.rows.some((r) => r.totalt !== 0);

  return (
    <div className="flex flex-col gap-6">
      {next && (
        <Link
          href={`/moter/${next.number}`}
          className={`block rounded-[var(--radius-card)] p-6 transition-transform hover:-translate-y-0.5 sm:p-10 ${
            next.status === "live" ? "bg-korall text-white" : "bg-burgunder text-krem"
          }`}
        >
          <div className="mb-3 flex items-center gap-3">
            <span className="font-serif text-lg opacity-80">#{next.number}</span>
            <StatusPill status={next.status} />
          </div>
          <h2 className={`text-4xl font-semibold sm:text-6xl ${next.status === "live" ? "text-white" : "text-krem"}`}>{next.title}</h2>
          {isRevealed(next) && (next.date || next.location) && (
            <p className="mt-3 opacity-80">
              {formatDate(next.date)}
              {next.location && ` · ${next.location}`}
            </p>
          )}
        </Link>
      )}

      {live?.item && (
        <section>
          <Agenda items={publicAgendaFor(data, live.meeting).filter((a) => a.id === live.item!.id)} currentId={live.item.id} />
        </section>
      )}

      {openMellomspill.map((g) => (
        <Link key={g.id} href="/meg" className="block rounded-[var(--radius-card)] bg-gull p-6 transition-transform hover:-translate-y-0.5">
          <span className="pill mb-2 bg-burgunder text-krem">Mellomspill</span>
          <h2 className="text-2xl font-semibold">{g.name}</h2>
          {g.rulesText && <p className="mt-2">{g.rulesText}</p>}
          <span className="btn-dark btn-sm mt-4 inline-block">Send svar →</span>
        </Link>
      ))}

      {anyPoints && (
        <Link href="/ledertavle" className="card block transition-transform hover:-translate-y-0.5">
          <h2 className="mb-3 text-2xl font-semibold">Ledertavle</h2>
          <ol className="flex flex-col gap-2">
            {top.map((r) => (
              <li key={r.playerId} className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full font-semibold ${
                    r.rank === 1 ? "bg-korall text-white" : "bg-gull text-burgunder"
                  }`}
                >
                  {r.rank}
                </span>
                <span className="flex-1 font-semibold">{playerName(r.playerId)}</span>
                <span className="font-serif text-2xl font-semibold tabular-nums">{r.totalt}</span>
              </li>
            ))}
          </ol>
        </Link>
      )}

      <nav className="grid gap-3 sm:grid-cols-3">
        {[
          { href: "/ledertavle", label: "Ledertavle" },
          { href: "/program", label: "Program" },
          { href: "/regler", label: "Regler" },
        ].map((l) => (
          <Link key={l.href} href={l.href} className="card text-center font-serif text-xl font-semibold hover:bg-white">
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default function FrontPage() {
  return (
    <>
      <div className="py-10 sm:py-16">
        <h1 className="text-5xl font-semibold sm:text-7xl">
          Game Theory <span className="text-korall">Jam</span>
        </h1>
      </div>
      <Suspense fallback={<Loading />}>
        <Home />
      </Suspense>
    </>
  );
}
