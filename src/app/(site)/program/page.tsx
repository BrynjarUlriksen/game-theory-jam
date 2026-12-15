import Link from "next/link";
import { Suspense } from "react";
import { Agenda } from "@/components/agenda";
import { FormatPills } from "@/components/format";
import { Loading, PageTitle, StatusPill } from "@/components/ui";
import { agendaFor, isRevealed, loadAll, publicAgendaFor } from "@/lib/data";
import { formatDate } from "@/lib/format";

async function Meetings() {
  const data = await loadAll();
  const focus = data.meetings.find((m) => m.status === "live");
  const next = focus ?? data.meetings.find((m) => m.status === "planlagt");
  const nextMellomspill = next
    ? data.games.find((g) => g.kind === "mellomspill" && g.beforeMeetingNumber === next.number)
    : null;

  return (
    <>
      {nextMellomspill && (
        <section className="card mb-5">
          <span className="pill bg-gull text-burgunder">Mellomspill · før møte #{next?.number}</span>
          <h2 className="mt-2 text-xl font-semibold">{nextMellomspill.name}</h2>
          {nextMellomspill.rulesText && <p className="mt-2 whitespace-pre-line text-sm">{nextMellomspill.rulesText}</p>}
          {nextMellomspill.status === "aapen" && <Link href="/meg" className="btn-dark btn-sm mt-4 inline-block">Svar på mellomspill →</Link>}
        </section>
      )}
      <ol className="flex flex-col gap-3">
        {data.meetings.map((m) => {
          const firstRound = agendaFor(data, m.id).find((a) => !a.secret && (a.play || a.medium));
          return (
            <li key={m.id} className="flex flex-col gap-2">
              <Link href={`/moter/${m.number}`} className="card flex items-center gap-4 transition-transform hover:-translate-y-0.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-burgunder font-serif text-lg font-semibold text-krem">
                  {m.number}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold">{m.title}</h2>
                    <StatusPill status={m.status} />
                    {firstRound && <FormatPills play={firstRound.play} medium={firstRound.medium} />}
                  </div>
                  {isRevealed(m) && (
                    <p className="text-sm text-burgunder-50">
                      {formatDate(m.date)}
                      {m.location && ` · ${m.location}`}
                      {m.theme && ` · ${m.theme}`}
                    </p>
                  )}
                </div>
              </Link>
              {focus?.id === m.id && (
                <div className="ml-6">
                  <Agenda items={publicAgendaFor(data, m)} currentId={m.status === "live" ? m.currentAgendaItemId : null} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export default function ProgramPage() {
  return (
    <>
      <PageTitle title="Program" />
      <Suspense fallback={<Loading />}>
        <Meetings />
      </Suspense>
    </>
  );
}
