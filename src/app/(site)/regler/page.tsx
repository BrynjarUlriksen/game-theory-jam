import { PageTitle } from "@/components/ui";
import { dropRules, mellomspillPlacementPoints } from "@/config/rules";

export const metadata = { title: "Regler | Game Theory Jam" };

export default function RulesPage() {
  const [b1, b2, b3] = mellomspillPlacementPoints;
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

        <section className="rounded-[var(--radius-card)] bg-gull p-5">
          <h2 className="mb-3 text-2xl font-semibold">Mellomspill</h2>
          <div className="flex flex-wrap gap-2">
            <span className="pill bg-korall text-white">1.: +{b1} p</span>
            <span className="pill bg-lys-krem text-burgunder">2.: +{b2} p</span>
            <span className="pill bg-lys-krem text-burgunder">3.: +{b3} p</span>
          </div>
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
            <li>Mellomspill strykes aldri</li>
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
