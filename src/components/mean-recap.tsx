import type { GameWithData } from "@/lib/data";
import { meanRecap } from "@/lib/mean-recap";

const number = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 2 });

export function MeanRecap({ game, showTheory = true }: { game: GameWithData; showTheory?: boolean }) {
  const recap = meanRecap(game);
  if (!recap) return null;

  const { count, mean, target, theory } = recap;
  return (
    <div className="@container grid gap-2">
      {mean !== null && target !== null ? (
        <dl className="flex flex-wrap items-baseline gap-x-8 gap-y-1 text-lg tabular-nums @2xl:text-2xl">
          <div className="flex items-baseline gap-3">
            <dt>Snitt</dt>
            <dd className="text-2xl font-bold @2xl:text-4xl">{number.format(mean)}</dd>
          </div>
          <div className="flex items-baseline gap-3">
            <dt>3/4 av snittet</dt>
            <dd className="text-2xl font-bold text-korall @2xl:text-4xl">{number.format(target)}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-lg @2xl:text-2xl">{count} svar</p>
      )}
      {showTheory && theory && <p className="text-lg whitespace-pre-line @2xl:text-2xl">{theory}</p>}
    </div>
  );
}
