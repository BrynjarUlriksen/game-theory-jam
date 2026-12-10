import type { Meeting } from "@/db/schema";

/** Shared create/edit fields for a meeting. */
export function MeetingFields({ meeting, nextNumber }: { meeting?: Meeting; nextNumber?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label>
        <span className="label">Nummer</span>
        <input name="number" type="number" min={1} required defaultValue={meeting?.number ?? nextNumber} className="input" />
      </label>
      <label>
        <span className="label">Tittel</span>
        <input name="title" required defaultValue={meeting?.title} className="input" />
      </label>
      <label>
        <span className="label">Dato</span>
        <input name="date" type="date" defaultValue={meeting?.date ?? ""} className="input" />
      </label>
      <label>
        <span className="label">Sted</span>
        <input name="location" defaultValue={meeting?.location ?? ""} className="input" />
      </label>
      <label>
        <span className="label">Tema</span>
        <input name="theme" defaultValue={meeting?.theme ?? ""} className="input" />
      </label>
      <label>
        <span className="label">Status</span>
        <select name="status" defaultValue={meeting?.status ?? "planlagt"} className="input">
          <option value="planlagt">Planlagt</option>
          <option value="live">Pågår</option>
          <option value="ferdig">Ferdig</option>
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="label">Oppgave-lenke</span>
        <input name="taskUrl" inputMode="url" defaultValue={meeting?.taskUrl ?? ""} placeholder="https://" className="input" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Summary</span>
        <textarea name="summary" rows={3} defaultValue={meeting?.summary ?? ""} className="input" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Regler</span>
        <textarea name="rules" rows={3} defaultValue={meeting?.rules ?? ""} className="input" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Teori</span>
        <textarea name="theory" rows={4} defaultValue={meeting?.theory ?? ""} className="input" />
      </label>
    </div>
  );
}
