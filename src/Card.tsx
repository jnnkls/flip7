const COLORS = [
  "bg-rose-400",
  "bg-orange-400",
  "bg-amber-300",
  "bg-lime-400",
  "bg-emerald-400",
  "bg-cyan-400",
  "bg-sky-400",
  "bg-violet-400",
  "bg-fuchsia-400",
];

/** A selectable virtual card; number cards get their colour, modifiers stay neutral. */
export function CardButton({
  card,
  selected,
  disabled,
  locked,
  onToggle,
}: {
  card: number | string;
  selected: boolean;
  disabled?: boolean;
  /** Why the card cannot be taken; the tap still fires so the app can explain. */
  locked?: string;
  onToggle: () => void;
}) {
  const label = String(card).replace("x", "×");
  const colour =
    typeof card === "number" ? COLORS[card % COLORS.length] : "bg-paper";
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={locked ? `Karte ${label}, gesperrt` : `Karte ${label}`}
      aria-disabled={locked ? true : undefined}
      disabled={disabled}
      onClick={onToggle}
      className={`flex min-h-14 items-center justify-center rounded-xl border-4 border-ink font-display text-2xl font-black disabled:opacity-40 ${locked ? "opacity-40" : ""} ${colour} ${colour === "bg-paper" ? "text-ink" : "text-card-ink"} ${selected ? "-translate-y-1 shadow-[3px_3px_0_var(--ink)] ring-4 ring-accent" : ""}`}
    >
      {label}
    </button>
  );
}

/** A virtual number card in the app's own retro style (no official artwork). */
export function Card({ value, tilt = 0 }: { value: number; tilt?: number }) {
  return (
    <div
      role="img"
      aria-label={`Karte ${value}`}
      style={{ rotate: `${tilt}deg` }}
      className={`deal flex h-24 w-16 items-center justify-center rounded-xl border-4 border-ink font-display text-4xl font-black text-card-ink shadow-[3px_3px_0_var(--ink)] ${COLORS[value % COLORS.length]}`}
    >
      {value}
    </div>
  );
}
