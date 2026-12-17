import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { applyTemplate, createGame, deleteMeeting, saveAttendance, setMeetingStatus, updateMeeting } from "@/app/admin/actions";
import { gameTemplates } from "@/config/games";
import { FormatPills, FormatSelects } from "@/components/format";
import { AdminTitle, DangerButton } from "@/components/admin-ui";
import { AgendaEditor } from "@/components/agenda-editor";
import { MeetingFields } from "@/components/meeting-fields";
import { Loading, StatusPill } from "@/components/ui";
import { players, playerName } from "@/config/players";
import { agendaFor, loadAll } from "@/lib/data";

async function Meeting({ params }: { params: PageProps<"/admin/moter/[id]">["params"] }) {
  const { id } = await params;
  const data = await loadAll();
  const m = data.meetings.find((x) => x.id === Number(id));
  if (!m) notFound();
  const present = data.attendance.get(m.id) ?? new Set<string>();
  const games = data.games.filter((g) => g.meetingId === m.id);

  return (
    <>
      <AdminTitle title={`#${m.number} ${m.title}`}>
        <Link href={`/moter/${m.number}`} className="btn-outline btn-sm">
          Se offentlig side
        </Link>
      </AdminTitle>

      <div className="flex flex-col gap-6">
        <Link href={`/admin?mote=${m.id}`} className="btn-dark">Kjør kvelden</Link>
        {(!m.templateId || m.status === "live") && <>
        <section className="card flex flex-wrap items-center gap-2">
          <StatusPill status={m.status} />
          <div className="ml-auto flex flex-wrap gap-2">
            {(["planlagt", "live", "ferdig"] as const).map((s) => (
              <form key={s} action={setMeetingStatus.bind(null, m.id, s)}>
                <button className={m.status === s ? "btn-dark btn-sm" : "btn-outline btn-sm"} disabled={m.status === s}>
                  {{ planlagt: "Planlagt", live: "Start", ferdig: "Ferdig" }[s]}
                </button>
              </form>
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="mb-4 text-xl font-semibold">Mal</h2>
          <form action={applyTemplate.bind(null, m.id)} className="flex flex-wrap items-end gap-3">
            <label className="min-w-56 flex-1">
              <span className="label">Spill</span>
              <select name="template" className="input" defaultValue={gameTemplates.find((t) => t.title === m.title)?.id}>
                {gameTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}: {t.round1.game} → {t.round2.game}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="replaceGames" className="accent-burgunder" />
              Erstatt spill
            </label>
            <DangerButton label="Bruk mal" confirm="Erstatte programmet med malen?" />
          </form>
        </section>

        <AgendaEditor meeting={m} items={agendaFor(data, m.id)} />

        <section className="card">
          <h2 className="mb-4 text-xl font-semibold">Oppmøte</h2>
          <form action={saveAttendance.bind(null, m.id)} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {players.map((p) => (
                <label key={p.id} className="flex items-center gap-2 rounded-xl bg-krem px-3 py-2 text-sm has-[:checked]:bg-gull">
                  <input type="checkbox" name="present" value={p.id} defaultChecked={present.has(p.id)} className="accent-burgunder" />
                  {p.name}
                </label>
              ))}
            </div>
            <div>
              <button className="btn-dark">Lagre oppmøte</button>
            </div>
          </form>
        </section>

        <section className="card">
          <h2 className="mb-4 text-xl font-semibold">Spill</h2>
          {games.length > 0 && (
            <ul className="mb-4 divide-y divide-krem">
              {games.map((g) => (
                <li key={g.id}>
                  <Link href={`/admin/spill/${g.id}`} className="flex items-center gap-3 py-2 text-sm hover:underline">
                    <span className="w-6 text-burgunder-50">{g.order}</span>
                    <span className="flex-1 font-semibold">{g.name}</span>
                    <FormatPills play={g.play} medium={g.medium} />
                    <span className="text-xs text-burgunder-50">
                      {g.participantIds.length} spillere · {g.results.length} plassert
                      {g.gameMasterId && ` · leder: ${playerName(g.gameMasterId)}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <form action={createGame.bind(null, m.id)} className="flex flex-wrap items-end gap-3 rounded-2xl bg-krem p-4">
            <label className="min-w-40 flex-1">
              <span className="label">Nytt spill</span>
              <input name="name" required placeholder="Navn på spillet" className="input" />
            </label>
            <label className="w-20">
              <span className="label">Rekkefølge</span>
              <input name="order" type="number" defaultValue={games.length + 1} className="input" />
            </label>
            <label>
              <span className="label">Spilleder</span>
              <select name="gameMasterId" defaultValue="brynjar" className="input">
                <option value="">Ingen</option>
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Modus</span>
              <select name="mode" defaultValue="manuell" className="input">
                <option value="manuell">Manuell</option>
                <option value="mobil">Mobil</option>
              </select>
            </label>
            <FormatSelects />
            <button className="btn-primary">Legg til</button>
          </form>
        </section>

        <section className="card">
          <h2 className="mb-4 text-xl font-semibold">Detaljer</h2>
          <form action={updateMeeting.bind(null, m.id)} className="flex flex-col gap-4">
            <MeetingFields meeting={m} />
            <div>
              <button className="btn-dark">Lagre møte</button>
            </div>
          </form>
        </section>

        </>}
        <form action={deleteMeeting.bind(null, m.id)}>
          <DangerButton label="Slett møtet" confirm={`Slette møte #${m.number} med alle spill og resultater?`} />
        </form>
      </div>
    </>
  );
}

export default function AdminMeetingPage({ params }: PageProps<"/admin/moter/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Meeting params={params} />
    </Suspense>
  );
}
