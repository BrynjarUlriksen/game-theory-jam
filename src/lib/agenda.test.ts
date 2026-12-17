import { describe, expect, it } from "vitest";
import { agendaFromTemplate, gameTemplates, meetingInfoFromTemplate } from "@/config/games";
import type { AgendaItem, Meeting } from "@/db/schema";
import { mathFor } from "@/config/theory-math";
import { theoryRevealed, visibleAgenda } from "./agenda";

const tpl = gameTemplates[0];
const items: AgendaItem[] = agendaFromTemplate(tpl).map((a, i) => ({ ...a, id: i + 1, meetingId: 1 }));
const byKind = (k: string, r: number | null = null) => items.find((a) => a.kind === k && (r === null || a.round === r))!;
const meeting = (status: Meeting["status"], currentId: number | null = null) =>
  ({ id: 1, status, currentAgendaItemId: currentId, ...meetingInfoFromTemplate(tpl) }) as unknown as Meeting;

describe("evening flow", () => {
  it("schedules the recap before the introduction", () => {
    expect(items.slice(0, 2).map(a => [a.kind, a.time])).toEqual([["mellomspill", "17:00"], ["intro", "17:20"]]);
  });

  it("keeps repeated theory with the pairs and the one-shot matrix with the finale", () => {
    const intro = meeting("planlagt");
    expect(intro.rules).toMatch(/Sett dere sammen/);
    expect(byKind("teori").theoryRef).toBe(intro.theoryRef);
    expect(mathFor(intro.theoryRef)?.steps.join(" ")).toContain("18 > 10");
    expect(byKind("oppgave", 2)).toMatchObject({ title: "Oppgave: Alle mot alle", secret: true });
    expect(mathFor(items.filter(a => a.kind === "teori")[1].theoryRef)?.matrices?.[0].cells[0][1]).toEqual([0, 5]);
  });

  it("puts theory after round 1 results and before round 2", () => {
    const kinds = items.map((a) => `${a.kind}${a.round ?? ""}`);
    expect(kinds.indexOf("teori")).toBeGreaterThan(kinds.indexOf("resultat1"));
    expect(kinds.indexOf("teori")).toBeLessThan(kinds.indexOf("oppgave2"));
  });

  it("hides theory and round 2 while round 1 is played", () => {
    const m = meeting("live", byKind("spill", 1).id);
    const shown = visibleAgenda(items, m);
    expect(shown.some((a) => a.kind === "teori")).toBe(false);
    expect(shown.some((a) => a.round === 2)).toBe(false);
    expect(theoryRevealed(items, m)).toBe(false);
  });

  it("shows theory from the theory item on, but not round 2", () => {
    const m = meeting("live", byKind("teori").id);
    const shown = visibleAgenda(items, m);
    expect(shown.some((a) => a.kind === "teori")).toBe(true);
    expect(shown.some((a) => a.round === 2)).toBe(false);
    expect(theoryRevealed(items, m)).toBe(true);
  });

  it("keeps earlier secret items visible later in the evening", () => {
    const m = meeting("live", byKind("ledertavle").id);
    expect(visibleAgenda(items, m).filter((a) => a.secret)).toHaveLength(5);
  });

  it("planned: no agenda, no theory; done: everything", () => {
    expect(visibleAgenda(items, meeting("planlagt"))).toEqual([]);
    expect(theoryRevealed(items, meeting("planlagt"))).toBe(false);
    expect(theoryRevealed(items, meeting("live"))).toBe(false);
    expect(visibleAgenda(items, meeting("ferdig"))).toHaveLength(items.length);
    expect(theoryRevealed(items, meeting("ferdig"))).toBe(true);
  });
});
