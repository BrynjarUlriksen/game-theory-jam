import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteGame, fillGameFromAttendance, saveResults, updateGame } from "@/app/admin/actions";
import { AdminTitle, DangerButton } from "@/components/admin-ui";
import { GameResults } from "@/components/game-results";
import { FormatSelects } from "@/components/format";
import { Loading } from "@/components/ui";
import { players } from "@/config/players";
import { loadAll } from "@/lib/data";

// datetime-local wants local wall time without zone.
function toLocalInput(d: Date | null) {
  if (!d) return "";
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

async function Game({ params }: { params: PageProps<"/admin/spill/[id]">["params"] }) {
  const { id } = await params;
  const data = await loadAll();
  const g = data.games.find((x) => x.id === Number(id));
  if (!g) notFound();
  const meeting = data.meetings.find((m) => m.id === g.meetingId);
  const present = meeting ? (data.attendance.get(meeting.id) ?? new Set<string>()) : null;
  const participants = new Set(g.participantIds);
  const results = new Map(g.results.map((r) => [r.playerId, r]));
  const isMellomspill = g.kind === "mellomspill";
  const back = meeting ? `/admin/moter/${meeting.id}` : "/admin/mellomspill";

  return (
    <>
      <AdminTitle title={g.name}>
        <Link href={back} className="btn-outline btn-sm">
          ← {meeting ? `#${meeting.number} ${meeting.title}` : "Mellomspill"}
        </Link>
      </AdminTitle>

      <div className="flex flex-col gap-6">
        <section className="card">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">Spillere og plasseringer</h2>
            {meeting && (
              <form action={fillGameFromAttendance.bind(null, g.id)} className="ml-auto">
                <button className="btn-outline btn-sm">Hent oppmøte</button>
              </form>
            )}
          </div>
          <form action={saveResults.bind(null, g.id)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              {players.map((p) => {
                const r = results.get(p.id);
                const isGm = g.gameMasterId === p.id;
                return (
                  <div key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-krem px-3 py-2 has-[:checked]:bg-gull/60">
                    <label className="flex min-w-36 flex-1 items-center gap-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        name={`played:${p.id}`}
                        defaultChecked={participants.has(p.id) || results.has(p.id)}
                        className="accent-burgunder"
                      />
                      {p.name}
                      {isGm && <span className="pill bg-burgunder text-krem">Spilleder</span>}
                      {present && !present.has(p.id) && <span className="text-xs text-burgunder-50">(ikke til stede)</span>}
                    </label>
                    <input
                      name={`placement:${p.id}`}
                      type="number"
                      min={1}
                      placeholder="Plass"
                      defaultValue={r?.placement ?? ""}
                      disabled={isGm}
                      className="input w-20"
                      aria-label={`Plassering for ${p.name}`}
                    />
                    <input
                      name={`raw:${p.id}`}
                      placeholder="Verdi (valgfri)"
                      defaultValue={r?.rawValue ?? ""}
                      className="input w-32"
                      aria-label={`Verdi for ${p.name}`}
                    />
                  </div>
                );
              })}
            </div>
            <div>
              <button className="btn-dark">Lagre resultater</button>
            </div>
          </form>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Forhåndsvisning av poeng</h2>
          <GameResults game={g} />
        </section>

        <section className="card">
          <h2 className="mb-4 text-xl font-semibold">Detaljer</h2>
          <form action={updateGame.bind(null, g.id)} className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Navn</span>
              <input name="name" required defaultValue={g.name} className="input" />
            </label>
            <label>
              <span className="label">Rekkefølge</span>
              <input name="order" type="number" defaultValue={g.order} className="input" />
            </label>
            <label>
              <span className="label">Status</span>
              <select name="status" defaultValue={g.status} className="input">
                <option value="planlagt">Planlagt</option>
                <option value="aapen">Åpen</option>
                <option value="ferdig">Ferdig</option>
              </select>
            </label>
            <label>
              <span className="label">Modus</span>
              <select name="mode" defaultValue={g.mode} className="input">
                <option value="manuell">Manuell</option>
                <option value="mobil">Mobil</option>
              </select>
            </label>
            <FormatSelects play={g.play} medium={g.medium} />
            {isMellomspill ? (
              <>
                <label>
                  <span className="label">Før møte nr.</span>
                  <input name="beforeMeetingNumber" type="number" min={1} defaultValue={g.beforeMeetingNumber ?? ""} className="input" />
                </label>
                <span />
                <label>
                  <span className="label">Åpner</span>
                  <input name="opensAt" type="datetime-local" defaultValue={toLocalInput(g.opensAt)} className="input" />
                </label>
                <label>
                  <span className="label">Stenger</span>
                  <input name="closesAt" type="datetime-local" defaultValue={toLocalInput(g.closesAt)} className="input" />
                </label>
              </>
            ) : (
              <label>
                <span className="label">Spilleder</span>
                <select name="gameMasterId" defaultValue={g.gameMasterId ?? ""} className="input">
                  <option value="">Ingen</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="sm:col-span-2">
              <span className="label">Regler</span>
              <textarea name="rulesText" rows={4} defaultValue={g.rulesText ?? ""} className="input" />
            </label>
            <div className="sm:col-span-2">
              <button className="btn-dark">Lagre spill</button>
            </div>
          </form>
        </section>

        <form action={deleteGame.bind(null, g.id)}>
          <DangerButton label="Slett spillet" confirm={`Slette «${g.name}» med alle resultater?`} />
        </form>
      </div>
    </>
  );
}

export default function AdminGamePage({ params }: PageProps<"/admin/spill/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Game params={params} />
    </Suspense>
  );
}
