export function formatDate(date: string | null | undefined): string {
  if (!date) return "Dato kommer";
  const d = new Date(`${date}T12:00:00`);
  return d.toLocaleDateString("nb-NO", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}

export function formatDateTime(d: Date | null | undefined): string {
  if (!d) return "–";
  return d.toLocaleString("nb-NO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Oslo",
  });
}

export const statusLabel = { planlagt: "Planlagt", live: "Pågår", ferdig: "Ferdig" } as const;
export const gameStatusLabel = { planlagt: "Planlagt", aapen: "Åpen", ferdig: "Ferdig" } as const;

export function ordinal(rank: number): string {
  return `${rank}.`;
}
