import type { AgendaItem, Game, Meeting } from "@/db/schema";
import { agendaFromTemplate, gamesFromTemplate, getTemplate, meetingInfoFromTemplate, season } from "@/config/games";
import { recapTheory } from "./mean-recap";

type Slide = Omit<AgendaItem, "id" | "meetingId">;
export type Ballot = Pick<Game, "id" | "status" | "name" | "rulesText" | "scoreRule" | "theory">;

/** Only reveal completed ballots. Never put a result or theory on its question slide. */
export function presentation(agenda: Slide[], ballots: Ballot[]): Slide[] {
  const closed = ballots.filter(g => g.status === "ferdig");
  return agenda.flatMap((item): Slide[] => {
    if (item.kind !== "mellomspill" || item.recapId !== null) return [item];
    return closed.flatMap((g): Slide[] => {
      const theory = recapTheory(g);
      const base = { ...item, recapId: g.id, title: g.name, body: null, theory: null, theoryRef: null };
      const slides: Slide[] = [
        { ...base, body: g.rulesText },
        { ...base, kind: "svar", title: `Resultat: ${g.name}`, secret: true },
      ];
      if (theory) slides.push({ ...base, kind: "forklaring", title: `Teori: ${g.name}`, theory, secret: true });
      return slides;
    });
  }).map((item, order) => ({ ...item, order }));
}

/** Recognize unedited installations from before template_id. Custom games stay intact. */
export function plannedTemplate(m: Meeting, items: AgendaItem[], games: Game[]) {
  if (m.status !== "planlagt" || m.currentAgendaItemId !== null) return;
  if (m.templateId && !items.length && !games.length) return getTemplate(m.templateId);
  const template = season[m.number - 1];
  if (!template || !matches(m, meetingInfoFromTemplate(template))) return;
  const expected = gamesFromTemplate(template);
  if (games.length !== expected.length || !expected.every(def => games.some(g =>
    matches(g, def) && g.status === "planlagt" && !g.groups && !g.gameMasterId && !g.lowerWins))) return;
  const plan = agendaFromTemplate(template);
  // Old seeds put the second theory on the results slide and left a gap after the welcome.
  if (items.length === plan.length - 1) {
    const [theory] = plan.splice(9, 1);
    Object.assign(plan[8], { theory: theory.theory, theoryRef: theory.theoryRef });
  }
  if (items.length !== plan.length || !plan.every((slide, i) => {
    const actual = items[i];
    const time = (slide.kind === "intro" && actual.time === "17:00") ||
      (slide.kind === "mellomspill" && actual.time === "17:20") ? actual.time : slide.time;
    return matches(actual, { ...slide, order: actual.order, time });
  })) return;
  return template;
}

function matches<T extends object>(row: T, fields: Partial<T>) {
  return (Object.keys(fields) as (keyof T)[]).every(key => row[key] === fields[key]);
}
