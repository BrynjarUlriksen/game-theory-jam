import { AdminTitle } from "@/components/admin-ui";
import { FormatPills } from "@/components/format";
import { TheoryMathBlock } from "@/components/theory-math";
import { roundMath } from "@/config/theory-math";
import { gameTemplates, media, mellomspillTemplates, plays, type Round } from "@/config/games";

// Admin only: the library shows round 2, which is secret for players.

function RoundCard({ label, round, mathKey }: { label: string; round: Round; mathKey: [string, 1 | 2] }) {
  const math = roundMath[mathKey[0]]?.[round.theorySlot ?? mathKey[1]];
  return (
    <div className="rounded-2xl bg-krem p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="pill bg-gull text-burgunder">{label}</span>
        <h3 className="text-lg font-semibold">{round.game}</h3>
      </div>
      <FormatPills play={round.play} medium={round.medium} />
      <p className="mt-3 whitespace-pre-line text-sm">{round.body}</p>
      <div className="mt-3 text-sm">
        <div className="label">{round.principle}</div>
        <p>{round.theory}</p>
        {math && <TheoryMathBlock math={math} />}
      </div>
      {round.case && <div className="mt-3 text-sm">
        <div className="label">Case</div>
        <p>{round.case}</p>
      </div>}
    </div>
  );
}

export default function SpillbankPage() {
  const count = (key: "play" | "medium", value: string) =>
    gameTemplates.flatMap((t) => [t.round1, t.round2]).filter((r) => r[key] === value).length;
  return (
    <>
      <AdminTitle title="Spillbank" />

      <section className="card mb-6 grid gap-4 sm:grid-cols-2">
        <div>
          <div className="label">Spillform</div>
          <ul className="flex flex-col gap-1">
            {(Object.keys(plays) as (keyof typeof plays)[]).map((k) => (
              <li key={k} className="flex items-center justify-between gap-2">
                <FormatPills play={k} />
                <span className="tabular-nums text-burgunder-50">{count("play", k)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="label">Medium</div>
          <ul className="flex flex-col gap-1">
            {(Object.keys(media) as (keyof typeof media)[]).map((k) => (
              <li key={k} className="flex items-center justify-between gap-2">
                <FormatPills medium={k} />
                <span className="tabular-nums text-burgunder-50">{count("medium", k)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="flex flex-col gap-6">
        {gameTemplates.map((t, i) => (
          <section key={t.id} className="card">
            <div className="mb-4 flex flex-wrap items-baseline gap-3">
              <span className="font-serif text-lg text-burgunder-50">#{i + 1}</span>
              <h2 className="text-2xl font-semibold">{t.title}</h2>
              <span className="pill bg-lilla-10 text-lilla">{t.theme}</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <RoundCard label="Runde 1" round={t.round1} mathKey={[t.id, 1]} />
              <RoundCard label="Runde 2 · hemmelig" round={t.round2} mathKey={[t.id, 2]} />
            </div>
          </section>
        ))}

        <section className="card">
          <h2 className="mb-4 text-2xl font-semibold">Mellomspill</h2>
          <ul className="flex flex-col gap-3">
            {mellomspillTemplates.map((m) => (
              <li key={m.name} className="rounded-2xl bg-krem p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold">{m.name}</h3>
                  <FormatPills play="alle" medium="app" />
                </div>
                <p className="text-sm">{m.rules}</p>
                <div className="label mt-2">
                  {m.before ? `Før #${m.before} · ` : "Reserve · "}
                  {m.principle}
                </div>
                <p className="text-sm">{m.theory}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
