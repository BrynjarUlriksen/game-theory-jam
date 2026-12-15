import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { chooseFood, saveFoodMenu, deleteGame, fillGameFromAttendance, saveResults, updateGame } from "@/app/admin/actions";
import { AdminTitle, DangerButton } from "@/components/admin-ui";
import { DilemmaProgress } from "@/components/dilemma-progress";
import { GameResults } from "@/components/game-results";
import { FormatSelects } from "@/components/format";
import { Loading } from "@/components/ui";
import { players, playerName } from "@/config/players";
import { mellomspillTemplates } from "@/config/games";
import { loadAll } from "@/lib/data";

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
        {g.scoreRule === "matvalg" && g.status === "planlagt" && <form action={saveFoodMenu.bind(null, g.id)} className="card">
          <label>Meny (én matrett per linje)<textarea required name="menu" defaultValue={g.foodOptions?.join("\n")} className="input" /></label>
          <button className="btn-outline btn-sm">Lagre meny</button>
        </form>}
        {g.food && <section className="card"><h2>Matvalg</h2>
          {g.food.tally.map(r => <p key={r.food}>{r.food}: {r.votes}</p>)}
          {g.food.top.length > 0 && <form action={chooseFood.bind(null, g.id)}>
            <label>Bestilling<select name="food" defaultValue={g.orderedFood ?? g.food.top[0]} className="input">
              {g.food.top.map(f => <option key={f}>{f}</option>)}
            </select></label><button className="btn-outline btn-sm">Bekreft bestilling</button>
          </form>}
          {g.orderedFood && <p>Bestilt: {g.orderedFood}</p>}
        </section>}
        <section className="card">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">Spillere og plasseringer</h2>
            {meeting && (g.scoreRule !== "dilemma" || !g.dilemmaProgress.some(p => p.submitted)) && (
              <form action={fillGameFromAttendance.bind(null, g.id)} className="ml-auto">
                <button className="btn-outline btn-sm">Hent oppmøte</button>
              </form>
            )}
          </div>
          {g.scoreRule === "dilemma" ? (
            <DilemmaProgress progress={g.dilemmaProgress} />
          ) : isMellomspill ? (
            <div className="w-full">
              <div className="mb-3 text-sm text-burgunder-50">{g.scoreRule === "matvalg" ? g.foodRespondents.length : g.scores.length} svar · {g.results.length} rangert</div>
              {g.scoreRule === "matvalg" && g.foodRespondents.map(id => <p key={id}>{playerName(id)}</p>)}
              {g.scores.length > 0 && (
                <ul className="text-sm">
                  {[...new Set(g.scores.map((s) => s.playerId))].map((playerId) => {
                    const score = g.scores.filter((s) => s.playerId === playerId).at(-1)?.score;
                    return (
                      <li key={playerId} className="flex justify-between border-b border-krem py-1">
                        <span>{playerName(playerId)}</span>
                        {score != null && <span>{g.scoreRule === "rps" ? ["Stein", "Saks", "Papir"][score] : score}</span>}
                      </li>
                    );
                  })}
                </ul>
              )}
              {g.status === "ferdig" && g.theory && (
                <div className="mt-4 rounded-xl bg-gull/60 p-4">
                  <h3 className="mb-2 font-semibold">Fasit og teori</h3>
                  <p className="whitespace-pre-line text-sm">{g.theory}</p>
                  {g.scoreRule === "brier" && g.outcome === null && (
                    <form action={updateGame.bind(null, g.id)} className="mt-3 flex items-end gap-2">
                      <input type="hidden" name="name" value={g.name} />
                      <input type="hidden" name="order" value={g.order} />
                      <input type="hidden" name="status" value={g.status} />
                      <input type="hidden" name="mode" value={g.mode} />
                      <input type="hidden" name="beforeMeetingNumber" value={g.beforeMeetingNumber ?? ""} />
                      <input type="hidden" name="rulesText" value={g.rulesText ?? ""} />
                      <input type="hidden" name="theory" value={g.theory} />
                      <select name="outcome" className="input" defaultValue="">
                        <option value="" disabled>Hva ble fasiten?</option>
                        <option value="true">Ja</option>
                        <option value="false">Nei</option>
                      </select>
                      <button className="btn-dark">Lagre fasit</button>
                    </form>
                  )}
                </div>
              )}
            </div>
          ) : (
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
          )}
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
              <select name="status" disabled={g.scoreRule === "matvalg"} defaultValue={g.status} className="input">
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
                  <span className="label">Mal</span>
                  <select name="template" disabled={g.scoreRule === "matvalg"} className="input" defaultValue="">
                    <option value="">Behold egne verdier</option>
                    {mellomspillTemplates.filter(t => t.scoreRule !== "matvalg").map((template) => (
                      <option key={template.name} value={template.name}>{template.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="label">Før møte nr.</span>
                  <input name="beforeMeetingNumber" type="number" min={1} defaultValue={g.beforeMeetingNumber ?? ""} className="input" />
                </label>
              </>
            ) : (
              <label>
                <span className="label">Spilleder</span>
                <select name="gameMasterId" disabled={g.dilemmaProgress.some(p => p.submitted > 0)} defaultValue={g.gameMasterId ?? ""} className="input">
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
