type Modifier = "+2" | "+4" | "+6" | "+8" | "+10" | "x2";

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
