import {
  createAgendaItem,
  deleteAgendaItem,
  setCurrentAgendaItem,
  updateAgendaItem,
} from "@/app/admin/actions";
import { DangerButton } from "@/components/admin-ui";
import { FormatPills, FormatSelects } from "@/components/format";
import type { AgendaItem, Meeting } from "@/db/schema";

function Fields({ item, nextOrder }: { item?: AgendaItem; nextOrder?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[4rem_6rem_1fr]">
      <label>
        <span className="label">Nr</span>
        <input name="order" type="number" defaultValue={item?.order ?? nextOrder} className="input" />
      </label>
      <label>
        <span className="label">Tid</span>
        <input name="time" defaultValue={item?.time ?? ""} placeholder="17:30" className="input" />
      </label>
      <label>
        <span className="label">Tittel</span>
        <input name="title" required defaultValue={item?.title} className="input" />
      </label>
      <label className="sm:col-span-3">
        <span className="label">Hva skjer</span>
        <textarea name="body" rows={3} defaultValue={item?.body ?? ""} className="input" />
      </label>
      <label className="sm:col-span-3">
        <span className="label">Teori</span>
        <textarea name="theory" rows={3} defaultValue={item?.theory ?? ""} className="input" />
      </label>
      <div className="grid gap-3 sm:col-span-3 sm:grid-cols-2">
        <FormatSelects play={item?.play} medium={item?.medium} />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="secret" defaultChecked={item?.secret} className="accent-burgunder" />
        Hemmelig
      </label>
    </div>
  );
}

/** Admin: full agenda incl. secret items, with "now" control. */
export function AgendaEditor({ meeting, items }: { meeting: Meeting; items: AgendaItem[] }) {
  return (
    <section className="card">
      <h2 className="mb-4 text-xl font-semibold">Program</h2>
      <ol className="mb-4 flex flex-col gap-3">
        {items.map((item) => {
          const now = meeting.currentAgendaItemId === item.id;
          return (
            <li key={item.id} className={`rounded-2xl p-4 ${now ? "bg-gull" : "bg-krem"}`}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="font-semibold">
                  {item.time && `${item.time} · `}
                  {item.title}
                </span>
                <FormatPills play={item.play} medium={item.medium} />
                {item.secret && <span className="pill bg-korall/15 text-korall">Hemmelig</span>}
                {now && <span className="pill bg-korall text-white">Nå</span>}
                <form action={setCurrentAgendaItem.bind(null, meeting.id, now ? null : item.id)} className="ml-auto">
                  <button className={now ? "btn-outline btn-sm" : "btn-primary btn-sm"}>{now ? "Fjern nå" : "Sett nå"}</button>
                </form>
              </div>
              <details>
                <summary className="cursor-pointer text-sm font-semibold">Endre</summary>
                <form action={updateAgendaItem.bind(null, item.id)} className="mt-3 flex flex-col gap-3">
                  <Fields item={item} />
                  <div className="flex gap-2">
                    <button className="btn-dark btn-sm">Lagre</button>
                  </div>
                </form>
                <form action={deleteAgendaItem.bind(null, item.id)} className="mt-2">
                  <DangerButton label="Slett" confirm={`Slette «${item.title}»?`} />
                </form>
              </details>
            </li>
          );
        })}
      </ol>
      <form action={createAgendaItem.bind(null, meeting.id)} className="flex flex-col gap-3 rounded-2xl border border-dashed border-burgunder/20 p-4">
        <Fields nextOrder={items.length + 1} />
        <div>
          <button className="btn-primary">Legg til</button>
        </div>
      </form>
    </section>
  );
}
