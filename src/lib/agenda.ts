import type { AgendaItem, Meeting } from "@/db/schema";

// Reveal rules for the evening flow: oppgave → spill → resultat → teori → spill → resultat → totalt.
// A secret item becomes public when the evening reaches it and stays public after that.

/** Order of the current agenda item, or -Infinity when nothing is current. */
function reachedOrder(items: AgendaItem[], m: Meeting) {
  if (m.status === "ferdig") return Infinity;
  return items.find((a) => a.id === m.currentAgendaItemId)?.order ?? -Infinity;
}

/** Public agenda: nothing before start; secret items once reached or after the meeting. */
export function visibleAgenda(items: AgendaItem[], m: Meeting) {
  if (m.status === "planlagt") return [];
  const reached = reachedOrder(items, m);
  return items.filter((a) => !a.secret || a.order <= reached);
}

/**
 * The meeting-level theory is shown only once the evening reaches the agenda item
 * with the same theory, so nobody gets the answer before round 1 is played.
 * Without such an item it is shown when the meeting is done.
 */
export function theoryRevealed(items: AgendaItem[], m: Meeting) {
  if (m.status === "ferdig") return true;
  const item = m.theoryRef ? items.find((a) => a.theoryRef === m.theoryRef) : undefined;
  return !!item && item.order <= reachedOrder(items, m);
}
