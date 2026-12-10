import { FormatPills } from "@/components/format";
import { TheoryMathBlock } from "@/components/theory-math";
import { mathFor } from "@/config/theory-math";
import type { AgendaItem } from "@/db/schema";

/** Public agenda list. Caller filters out secret items. */
export function Agenda({ items, currentId }: { items: AgendaItem[]; currentId: number | null }) {
  if (items.length === 0) return null;
  return (
    <ol className="flex flex-col gap-3">
      {items.map((item) => {
        const now = item.id === currentId;
        return (
          <li key={item.id} className={`rounded-[var(--radius-card)] p-5 ${now ? "bg-gull ring-2 ring-korall" : "bg-lys-krem"}`}>
            <div className="flex flex-wrap items-baseline gap-3">
              {item.time && <span className="font-semibold tabular-nums text-burgunder-50">{item.time}</span>}
              <h3 className="text-xl font-semibold">{item.title}</h3>
              {now && <span className="pill bg-korall text-white">Nå</span>}
            </div>
            {(item.play || item.medium) && (
              <div className="mt-2">
                <FormatPills play={item.play} medium={item.medium} />
              </div>
            )}
            {item.body && <p className="mt-2 whitespace-pre-line">{item.body}</p>}
            {item.theory && (
              <div className="mt-3 rounded-2xl bg-krem p-4">
                <div className="label">Teori</div>
                <p className="whitespace-pre-line">{item.theory}</p>
                {mathFor(item.theoryRef) && <TheoryMathBlock math={mathFor(item.theoryRef)!} />}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
