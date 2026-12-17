import { chooseFood, saveFoodMenu, setGameStatus } from "@/app/admin/actions";
import { MeanRecap } from "@/components/mean-recap";
import { playerName } from "@/config/players";
import { gamePoints, type GameWithData } from "@/lib/data";

export function FoodControls({ game: g }: { game: GameWithData }) {
  if (g.scoreRule !== "matvalg") return null;
  if (g.status === "planlagt") {
    return (
      <form action={saveFoodMenu.bind(null, g.id)} className="card flex flex-col items-start gap-3">
        <label className="w-full">
          <span className="label">Meny (én matrett per linje)</span>
          <textarea required name="menu" defaultValue={g.foodOptions?.join("\n")} className="input" />
        </label>
        <button className="btn-outline btn-sm">Lagre meny</button>
      </form>
    );
  }
  if (g.status !== "ferdig" || !g.food) return null;

  return (
    <section className="card grid gap-3">
      <h3 className="font-semibold">Matvalg</h3>
      <ul className="text-sm">
        {g.food.tally.map(({ food, votes }) => (
          <li key={food}>{food}: {votes}</li>
        ))}
      </ul>
      {g.food.top.length > 0 && (
        <form action={chooseFood.bind(null, g.id)} className="flex flex-wrap items-end gap-3">
          <label className="min-w-36 flex-1">
            <span className="label">Bestilling</span>
            <select name="food" defaultValue={g.orderedFood ?? g.food.top[0]} className="input">
              {g.food.top.map((food) => <option key={food}>{food}</option>)}
            </select>
          </label>
          <button className="btn-outline btn-sm">Bekreft bestilling</button>
        </form>
      )}
      {g.orderedFood && <p>Bestilt: {g.orderedFood}</p>}
    </section>
  );
}

export function HostBallot({ game: g }: { game: GameWithData }) {
  const open = g.status === "aapen";
  const closed = g.status === "ferdig";
  const respondents = g.scoreRule === "matvalg"
    ? g.foodRespondents
    : [...new Set(g.scores.map((s) => s.playerId))];
  const points = closed ? gamePoints(g) : [];

  return (
    <li className="card flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-36 flex-1">
          <h3 className="text-lg font-semibold">{g.name}</h3>
          <p className="text-sm text-burgunder-50">
            {open ? "Svarrunde åpen" : closed ? "Stengt" : "Ikke åpnet"} · {respondents.length} svar
            {closed && ` · ${g.results.length} rangert`}
          </p>
        </div>
        <form action={setGameStatus.bind(null, g.id, open ? "ferdig" : "aapen")}>
          <button className="btn-outline btn-sm">{open ? "Steng" : closed ? "Åpne igjen" : "Åpne"}</button>
        </form>
      </div>
      <FoodControls game={g} />
      {open && respondents.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Har svart</summary>
          <ul className="mt-2 text-sm">
            {respondents.map((id) => <li key={id}>{playerName(id)}</li>)}
          </ul>
        </details>
      )}
      {closed && (g.scoreRule === "snitt34" || points.length > 0) && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">Forhåndsvisning</summary>
          <div className="mt-3 grid gap-3">
            <MeanRecap game={g} />
            {points.length > 0 && (
              <ul className="divide-y divide-krem">
                {points.map((p) => (
                  <li key={p.playerId} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                    <span className="font-medium">{playerName(p.playerId)}</span>
                    <span className="pill bg-krem text-burgunder">{p.points} p</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}
    </li>
  );
}
