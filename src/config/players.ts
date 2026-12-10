export type Player = { id: string; name: string; fullName: string };

/** Runs the evenings. Plays when the groups add up, else leads the game and sits out. */
export const hostId = "brynjar";

export const players: Player[] = [
  { id: "adrian", name: "Adrian", fullName: "Adrian Lind Bergersen" },
  { id: "anders", name: "Anders", fullName: "Anders Benjamin Grinde" },
  { id: "brynjar", name: "Brynjar", fullName: "Brynjar Steinbakk Ulriksen" },
  { id: "caroline", name: "Caroline", fullName: "Caroline Gannefors" },
  { id: "jon-hakon", name: "Jon-Håkon", fullName: "Jon-Håkon Røli Skjelvik" },
  { id: "ludvig", name: "Ludvig", fullName: "Ludvig Ånestad" },
  { id: "malin", name: "Malin", fullName: "Malin Jakobsen" },
  { id: "olav", name: "Olav", fullName: "Olav Loen" },
  { id: "peder", name: "Peder", fullName: "Peder Bøen" },
  { id: "sofie", name: "Sofie", fullName: "Sofie Madeleine Refsnes" },
  { id: "vegard", name: "Vegard", fullName: "Vegard Smedsvik" },
  { id: "yngve", name: "Yngve", fullName: "Yngve Aas" },
];

export const playerIds = players.map((p) => p.id);

const byId = new Map(players.map((p) => [p.id, p]));

export function getPlayer(id: string): Player | undefined {
  return byId.get(id);
}

export function playerName(id: string): string {
  return byId.get(id)?.name ?? id;
}
