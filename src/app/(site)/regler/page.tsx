import { PageTitle } from "@/components/ui";
import { dropRules } from "@/config/rules";

export const metadata = { title: "Regler | Game Theory Jam" };

export default function RulesPage() {
  return (
    <>
      <PageTitle title="Regler" />

      <div className="flex flex-col gap-4">
        <section className="card">
          <h2 className="mb-3 text-2xl font-semibold">Poeng</h2>
          <div className="flex flex-wrap gap-2">
            <span className="pill bg-korall text-white">1.: antall spillere</span>
            <span className="pill bg-gull text-burgunder">2.: antall − 1</span>
            <span className="pill bg-krem text-burgunder">Sist: 1 p</span>
            <span className="pill bg-lilla-10 text-lilla">Borte: 0 p</span>
            <span className="pill bg-lilla-10 text-lilla">Spilleder: 0 p</span>
          </div>
        </section>

        <section className="card">
          <h2 className="mb-3 text-2xl font-semibold">Svik eller samarbeid · 10 spillere</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-2 tabular-nums">
            <dt>Parspill · alle omganger samlet</dt><dd>1–10 p</dd>
            <dt>Alle mot alle</dt><dd>1–10 p</dd>
            <dt>3/4 av snittet · sesongbonus</dt><dd>3 / 2 / 1 p</dd>
          </dl>
        </section>

        {dropRules.length > 0 && (
        <section className="card">
          <h2 className="mb-3 text-2xl font-semibold">Stryk</h2>
          <ul className="flex flex-col gap-1">
            {dropRules.map((r) => (
              <li key={r.afterMeetings}>
                Etter {r.afterMeetings} møter: {r.drop} dårligste strykes
              </li>
            ))}
          </ul>
        </section>
        )}

        <section className="card">
          <h2 className="mb-3 text-2xl font-semibold">Likt</h2>
          <ul className="flex flex-col gap-1">
            <li>Delt plass i spill: 1, 1, 3</li>
            <li>Likt totalt: flest 1.-plasser, så 2.-plasser, så 3.-plasser …</li>
          </ul>
        </section>
      </div>
    </>
  );
}
