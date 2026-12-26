export type Modifier = "+2" | "+4" | "+6" | "+8" | "+10" | "x2";
/** A number card 0 to 12 or a modifier card. */
export type Card = number | Modifier;

export type Result =
  { bust: true } | { numbers: number[]; modifiers: Modifier[] };

/** Round score: numbers (doubled by ×2) + flat modifiers + 15 for seven number cards. */
export function roundScore(result: Result): number {
  if ("bust" in result) return 0;
  const sum = result.numbers.reduce((a, b) => a + b, 0);
  const doubled = result.modifiers.includes("x2") ? sum * 2 : sum;
  const flat = result.modifiers.reduce(
    (a, m) => (m === "x2" ? a : a + Number(m.slice(1))),
    0,
  );
  return doubled + flat + (result.numbers.length === 7 ? 15 : 0);
}

export const isFlip7 = (r: Result | undefined): boolean =>
  !!r && !("bust" in r) && r.numbers.length === 7;

/**
 * Adds the card, or removes it if held (each card at most once per player).
 * An eighth number card is ignored. A bust is replaced by the card.
 * Returns undefined when no card is left, meaning no result.
 */
export function toggleCard(
  result: Result | undefined,
  card: Card,
): Result | undefined {
  const { numbers, modifiers } =
    result && !("bust" in result) ? result : { numbers: [], modifiers: [] };
  const next =
    typeof card === "number"
      ? {
          numbers: numbers.includes(card)
            ? numbers.filter((n) => n !== card)
            : numbers.length < 7
              ? [...numbers, card].sort((a, b) => a - b)
              : numbers,
          modifiers,
        }
      : {
          numbers,
          modifiers: modifiers.includes(card)
            ? modifiers.filter((m) => m !== card)
            : [...modifiers, card],
        };
  return next.numbers.length + next.modifiers.length ? next : undefined;
}
