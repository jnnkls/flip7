import { useSyncExternalStore } from "react";

const TABS = [
  {
    page: "",
    label: "Spiel",
    icon: "M4 7l8-3 5 13-8 3zM15 5l5 1-2 9",
  },
  {
    page: "spieler",
    label: "Spieler",
    icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2.5 .8 4 2.7 4 5.5",
  },
  {
    page: "historie",
    label: "Historie",
    icon: "M12 21a9 9 0 1 0-9-9M3 5v7h6M12 7v5l3 2",
  },
  {
    page: "sicherung",
    label: "Sicherung",
    icon: "M12 3v12M7 10l5 5 5-5M4 17v3h16v-3",
  },
];

/** Ref for the heading of a view: a new view starts at its top, and VoiceOver reads on from there. */
export function arrive(heading: HTMLElement | null) {
  if (!heading) return;
  window.scrollTo(0, 0);
  heading.focus({ preventScroll: true });
}

/** Current page and optional detail id from the hash: `#/spieler/<id>`. Hash routes need no server fallback. */
export function useRoute(): { page: string; id: string | undefined } {
  const hash = useSyncExternalStore(
    (notify) => {
      const onChange = () => {
        window.scrollTo(0, 0);
        notify();
      };
      window.addEventListener("hashchange", onChange);
      return () => window.removeEventListener("hashchange", onChange);
    },
    () => window.location.hash,
  );
  const [page = "", id] = hash.replace(/^#\/?/, "").split("/");
  return { page: TABS.some((t) => t.page === page) ? page : "", id };
}

/** Floating menu at the bottom edge, above the home indicator. */
export function Nav({ page, due }: { page: string; due: boolean }) {
  const active = TABS.findIndex((t) => t.page === page);
  return (
    <nav
      aria-label="Hauptmenü"
      className="fixed inset-x-4 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-10 mx-auto max-w-sm rounded-3xl border-4 border-ink bg-paper p-1 shadow-[3px_3px_0_var(--ink)]"
    >
      <div className="relative grid grid-cols-4">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1/4 rounded-2xl bg-accent motion-safe:transition-transform motion-safe:duration-300"
          style={{ transform: `translateX(${active * 100}%)` }}
        />
        {TABS.map((t, i) => (
          <a
            key={t.page}
            href={`#/${t.page}`}
            aria-current={i === active ? "page" : undefined}
            className={`relative flex min-h-12 flex-col items-center justify-center rounded-2xl text-xs font-bold ${i === active ? "text-bg" : "text-ink"}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-6 fill-none stroke-current stroke-2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={t.icon} />
            </svg>
            {t.label}
            {t.page === "sicherung" && due && (
              <>
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1/4 size-3 rounded-full border-2 border-ink bg-rose-400"
                />
                <span className="sr-only">, Sicherung fällig</span>
              </>
            )}
          </a>
        ))}
      </div>
    </nav>
  );
}
