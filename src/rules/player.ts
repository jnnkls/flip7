export type Player = {
  id: string;
  name: string;
  color: string;
  emoji: string;
  archived: boolean;
};

/** Trimmed name, or null if blank. */
export function cleanName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed === "" ? null : trimmed;
}

/** A player who took part in any game is archived, never deleted. */
export function removalFor(
  playerId: string,
  games: { players: string[] }[],
): "delete" | "archive" {
  return games.some((g) => g.players.includes(playerId)) ? "archive" : "delete";
}
