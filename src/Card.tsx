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
