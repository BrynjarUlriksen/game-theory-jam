import Link from "next/link";
import { Suspense } from "react";
import { Agenda } from "@/components/agenda";
import { FormatPills } from "@/components/format";
import { Loading, PageTitle, StatusPill } from "@/components/ui";
import { agendaFor, isRevealed, loadAll, publicAgendaFor } from "@/lib/data";
import { formatDate } from "@/lib/format";

async function Meetings() {
  const data = await loadAll();
  const mellomspill = data.games.filter((g) => g.kind === "mellomspill");
  const focus = data.meetings.find((m) => m.status === "live");
  return (
    <ol className="flex flex-col gap-3">
      {data.meetings.map((m) => {
        const before = mellomspill.filter((g) => g.beforeMeetingNumber === m.number);
        // Format of the first open round, so players know what to bring. Secret rounds stay hidden.
        const firstRound = agendaFor(data, m.id).find((a) => !a.secret && (a.play || a.medium));
        return (
          <li key={m.id} className="flex flex-col gap-2">
            {before.map((g) => (
              <Link
                key={g.id}
                href={`/moter/${m.number}#mellomspill`}
                className="ml-6 flex items-center gap-2 rounded-2xl border border-dashed border-burgunder/20 px-4 py-2 text-sm hover:bg-white"
              >
                <span className="pill bg-gull text-burgunder">Mellomspill</span>
                <span className="flex-1">{g.name}</span>
                {g.status === "aapen" && <span className="pill bg-emerald-600 text-white">Åpen</span>}
                {g.results.length > 0 && <span className="text-burgunder-50">{g.results.length} resultater →</span>}
              </Link>
            ))}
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
