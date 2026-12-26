import { useState } from "react";
import { btn } from "./Players";
import { exportData, parseBackup } from "./rules/backup";
import { drop, loadAll, replaceAll } from "./storage";

const FILE = "flip7-sicherung.json";

/** Safari tab on iPhone: data there is separate from the installed app. */
const inSafariTab = () =>
  /iPhone|iPad/.test(navigator.userAgent) &&
  !(navigator as { standalone?: boolean }).standalone &&
  !matchMedia("(display-mode: standalone)").matches;

/** Recommends installing first; nothing to say in the installed app. */
export function InstallHint() {
  if (!inSafariTab()) return null;
  return (
    <p className="text-muted">
      Installiere die App zuerst über „Teilen“ → „Zum Home-Bildschirm“. Safari
      und die installierte App haben getrennte Daten: Was du hier einträgst,
      siehst du in der App nicht.
    </p>
  );
}

/** Shown after a finished game until the data is exported or the reminder dismissed. */
export function Reminder({
  onLater,
  link = false,
}: {
  onLater: () => void;
  /** Adds the way to the backup page. */
  link?: boolean;
}) {
  return (
    <div role="status" className="rounded-xl border-4 border-ink bg-paper p-3">
      <p className="font-bold">
        Zeit für eine Sicherung! Sichere deine Daten, bevor du sie verlierst.
      </p>
      <div className="mt-2 flex gap-2">
        {link && (
          <a
            href="#/sicherung"
            className={`${btn} inline-flex items-center bg-accent text-bg`}
          >
            Zur Sicherung
          </a>
        )}
        <button type="button" className={btn} onClick={onLater}>
          Später
        </button>
      </div>
    </div>
  );
}

/** Export and import of all data. */
export function Backup({
  due,
  onDone,
  onLater,
}: {
  due: boolean;
  /** Called once an export is done and the reminder is cleared. */
  onDone: () => void;
  onLater: () => void;
}) {
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  const tell = (text: string, bad = false) => {
    setMessage(text);
    setFailed(bad);
  };
  const exportFile = async () => {
    try {
      const file = new File([exportData(await loadAll())], FILE, {
        type: "application/json",
      });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
        } catch (e) {
          if ((e as Error).name === "AbortError") return; // cancelled: nothing saved
          throw e;
        }
      } else {
        const url = URL.createObjectURL(file);
        const a = Object.assign(document.createElement("a"), {
          href: url,
          download: FILE,
        });
        a.click();
        URL.revokeObjectURL(url);
      }
      await drop("backupDue").then(onDone, () => {});
      tell("Sicherung erstellt.");
    } catch {
      tell("Die Sicherung konnte nicht erstellt werden.", true);
    }
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    let parsed: ReturnType<typeof parseBackup>;
    try {
      parsed = parseBackup(await file.text());
    } catch {
      return tell("Die Datei konnte nicht gelesen werden.", true);
    }
    if ("error" in parsed) return tell(parsed.error, true);
    if (
      !window.confirm(
        "Achtung: Alle Daten in der App werden ersetzt, auch ein laufendes Spiel. Wirklich importieren?",
      )
    )
      return;
    try {
      await replaceAll(parsed.data);
      location.reload();
    } catch {
      tell(
        "Der Import ist fehlgeschlagen. Deine Daten sind unverändert.",
        true,
      );
    }
  };

  return (
    <section aria-labelledby="backup-h" className="w-full text-left">
      <h2 id="backup-h" className="font-display text-2xl font-bold">
        Sicherung
      </h2>
      <div className="mt-2 flex flex-col gap-3">
        <InstallHint />
        {due && <Reminder onLater={onLater} />}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={exportFile}>
          Sicherung exportieren
        </button>
        <label
          className={`${btn} inline-flex cursor-pointer items-center focus-within:outline-2`}
        >
          Sicherung importieren
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              importFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {message && (
        <p
          role={failed ? "alert" : "status"}
          className={`mt-2 ${failed ? "font-bold text-accent" : ""}`}
        >
          {message}
        </p>
      )}
    </section>
  );
}
