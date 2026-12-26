import { useEffect, useState } from "react";
import { btn } from "./Players";
import { exportData, parseBackup } from "./rules/backup";
import { drop, load, loadAll, replaceAll } from "./storage";

const FILE = "flip7-sicherung.json";

/** Safari tab on iPhone: data there is separate from the installed app. */
const inSafariTab = () =>
  /iPhone|iPad/.test(navigator.userAgent) &&
  !(navigator as { standalone?: boolean }).standalone &&
  !matchMedia("(display-mode: standalone)").matches;

/** Export and import of all data, the back-up reminder and the install hint. */
export function Backup() {
  const [due, setDue] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Best effort: asks the browser not to evict the data.
    navigator.storage?.persist?.().catch(() => {});
    load("backupDue", false).then(setDue, () => {});
  }, []);

  const tell = (text: string, bad = false) => {
    setMessage(text);
    setFailed(bad);
  };
  const clearDue = () =>
    drop("backupDue").then(
      () => setDue(false),
      () => {},
    );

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
      await clearDue();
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
      <h2 id="backup-h" className="font-display text-xl font-bold">
        Sicherung
      </h2>
      {inSafariTab() && (
        <p className="mt-2 text-muted">
          Installiere die App zuerst über „Teilen“ → „Zum Home-Bildschirm“.
          Safari und die installierte App haben getrennte Daten: Was du hier
          einträgst, siehst du in der App nicht.
        </p>
      )}
      {due && (
        <div role="status" className="mt-2 rounded-xl border p-3">
          <p className="font-bold">
            Zeit für eine Sicherung! Sichere deine Daten, bevor du sie
            verlierst.
          </p>
          <button type="button" className={`${btn} mt-2`} onClick={clearDue}>
            Später
          </button>
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={exportFile}>
          Sicherung exportieren
        </button>
        <label className={`${btn} cursor-pointer`}>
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
