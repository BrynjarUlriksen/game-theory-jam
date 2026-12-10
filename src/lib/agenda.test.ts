import { describe, expect, it } from "vitest";
import { agendaFromTemplate, gameTemplates, meetingInfoFromTemplate } from "@/config/games";
import type { AgendaItem, Meeting } from "@/db/schema";
import { theoryRevealed, visibleAgenda } from "./agenda";

const tpl = gameTemplates[0];
const items: AgendaItem[] = agendaFromTemplate(tpl).map((a, i) => ({ ...a, id: i + 1, meetingId: 1 }));
const byTitle = (t: string) => items.find((a) => a.title.startsWith(t))!;
const meeting = (status: Meeting["status"], currentId: number | null = null) =>
  ({ id: 1, status, currentAgendaItemId: currentId, ...meetingInfoFromTemplate(tpl) }) as unknown as Meeting;
const titles = (xs: AgendaItem[]) => xs.map((a) => a.title);

describe("evening flow", () => {
  it("follows oppgave → spill → resultat → teori → runde 2 → resultat → totalt", () => {
    expect(titles(items).map((t) => t.split(":")[0])).toEqual([
      "Mat + mellomspill",
      "Oppgave",
      "Spill",
      "Resultat + poeng",
      "Teori",
      "Runde 2",
      "Resultat + poeng",
      "Totalt + ferdig",
    ]);
  });

  it("hides theory and round 2 while round 1 is played", () => {
    const m = meeting("live", byTitle("Spill").id);
    const shown = titles(visibleAgenda(items, m));
    expect(shown).not.toContain("Teori");
    expect(shown.some((t) => t.startsWith("Runde 2"))).toBe(false);
    expect(theoryRevealed(items, m)).toBe(false);
  });

  it("shows theory from the theory item on, but not round 2", () => {
    const m = meeting("live", byTitle("Teori").id);
    const shown = titles(visibleAgenda(items, m));
    expect(shown).toContain("Teori");
    expect(shown.some((t) => t.startsWith("Runde 2"))).toBe(false);
    expect(theoryRevealed(items, m)).toBe(true);
  });

  it("keeps earlier secret items visible later in the evening", () => {
    const m = meeting("live", byTitle("Totalt").id);
    expect(visibleAgenda(items, m).filter((a) => a.secret)).toHaveLength(3);
  });

  it("planned: no agenda, no theory; done: everything", () => {
    expect(visibleAgenda(items, meeting("planlagt"))).toEqual([]);
    expect(theoryRevealed(items, meeting("planlagt"))).toBe(false);
    expect(theoryRevealed(items, meeting("live"))).toBe(false);
    expect(visibleAgenda(items, meeting("ferdig"))).toHaveLength(items.length);
    expect(theoryRevealed(items, meeting("ferdig"))).toBe(true);
  });
});
