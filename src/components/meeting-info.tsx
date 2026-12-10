import { TheoryMathBlock } from "@/components/theory-math";
import { mathFor } from "@/config/theory-math";
import type { Meeting } from "@/db/schema";

/** Oppgave, regler, summary og teori. Shown in every status; empty fields are hidden. */
export function MeetingInfo({ meeting, showTheory }: { meeting: Meeting; showTheory: boolean }) {
  const { taskUrl, summary, rules } = meeting;
  const theory = showTheory ? meeting.theory : null;
  const math = showTheory ? mathFor(meeting.theoryRef) : null;
  if (!taskUrl && !summary && !rules && !theory) return null;
  return (
    <section className="mb-8 flex flex-col gap-3">
      {taskUrl && (
        <a
          href={taskUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary self-start px-6 py-3 text-base"
        >
          Oppgave →
        </a>
      )}
      {summary && (
        <div className="card">
          <div className="label">Summary</div>
          <p className="whitespace-pre-line">{summary}</p>
        </div>
      )}
      {rules && (
        <div className="card">
          <div className="label">Regler</div>
          <p className="whitespace-pre-line">{rules}</p>
        </div>
      )}
      {theory && (
        <div className="rounded-[var(--radius-card)] bg-gull/60 p-5">
          <div className="label">Teori</div>
          <p className="whitespace-pre-line">{theory}</p>
          {math && <TheoryMathBlock math={math} />}
        </div>
      )}
    </section>
  );
}
