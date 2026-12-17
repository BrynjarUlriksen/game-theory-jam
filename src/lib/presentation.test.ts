import { describe, expect, it } from "vitest";
import { agendaFromTemplate, gamesFromTemplate, meetingInfoFromTemplate, season } from "@/config/games";
import type { AgendaItem, Game, Meeting } from "@/db/schema";
import { plannedTemplate, presentation, type Ballot } from "./presentation";

const plan = agendaFromTemplate(season[0]);
const ballot: Ballot = { id: 5, name: "Snitt", status: "ferdig", rulesText: "Tall?", scoreRule: "snitt34", theory: null };

describe("host presentation", () => {
  it("keeps question, answers and theory separate, one ballot at a time", () => {
    const slides = presentation(plan, [ballot, { ...ballot, id: 6, scoreRule: "highest" }]);
    expect(slides.slice(0,6).map(s => [s.kind, s.recapId])).toEqual([
      ["mellomspill",5], ["svar",5], ["forklaring",5], ["mellomspill",6], ["svar",6], ["intro",null],
    ]);
    expect(slides[0]).toMatchObject({ body: "Tall?", theory: null });
    expect(slides[1]).toMatchObject({ secret: true, theory: null });
    expect(slides[2].theory).toContain("225");
    expect(slides.map(s => s.order)).toEqual(slides.map((_, i) => i));
  });
  it("skips unopened games, never displays a blank recap", () => {
    expect(presentation(plan, [{ ...ballot, status: "planlagt" }])[0].kind).toBe("intro");
    expect(presentation(plan, [ballot])).toHaveLength(14);
  });
  it("uses code for new evenings only, not live sessions or edited programs", () => {
    const m = { status: "planlagt", templateId: season[0].id, currentAgendaItemId: null } as Meeting;
    expect(plannedTemplate(m, [], [])).toBe(season[0]);
    expect(plannedTemplate({ ...m, status: "live" }, [], [])).toBeUndefined();
    expect(plannedTemplate({ ...m, status: "ferdig" }, [], [])).toBeUndefined();
    expect(plannedTemplate(m, [{ title: "Custom" } as AgendaItem], [])).toBeUndefined();
  });
  it.each(season)("recognizes untouched older $title plans", template => {
    const m = { number: season.indexOf(template) + 1, currentAgendaItemId: null, status: "planlagt", ...meetingInfoFromTemplate(template) } as Meeting;
    const games = gamesFromTemplate(template).map(g => ({ ...g, status: "planlagt" })) as Game[];
    const items = agendaFromTemplate(template).map((item, i) => ({ ...item, id: i + 1, meetingId: 1 }));
    const [theory] = items.splice(9, 1);
    Object.assign(items[8], { theory: theory.theory, theoryRef: theory.theoryRef });
    expect(plannedTemplate(m, items, games)).toBe(template);
    items[2].body = "Custom";
    expect(plannedTemplate(m, items, games)).toBeUndefined();
  });
});
