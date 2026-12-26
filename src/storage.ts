import type { Data } from "./rules/backup";

const STORE = "kv";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("flip7", 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Reads a stored value, or the fallback if nothing was saved yet. */
export async function load<T>(key: string, fallback: T): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(key);
    req.onsuccess = () =>
      resolve(req.result === undefined ? fallback : req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function drop(key: string): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

/** Appends a finished game to the history and removes the running one in one transaction: all or nothing. Fails if no game is running, e.g. because another tab finished it. */
export async function archiveGame(game: unknown): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const running = store.get("game");
    const req = store.get("games");
    req.onsuccess = () => {
      if (!running.result) return tx.abort();
      const games = Array.isArray(req.result) ? req.result : [];
      store.put([...games, game], "games");
      store.delete("game");
      store.put(true, "backupDue");
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

/** All backed-up data as stored. */
export async function loadAll(): Promise<Data> {
  const [players, games, game] = await Promise.all([
    load<Data["players"]>("players", []),
    load<Data["games"]>("games", []),
    load<Data["game"]>("game", null),
  ]);
  return { players, games, game };
}

/** Replaces everything in one transaction: all or nothing. */
export async function replaceAll(data: Data): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    try {
      store.clear();
      store.put(data.players, "players");
      store.put(data.games, "games");
      if (data.game) store.put(data.game, "game");
    } catch {
      tx.abort(); // otherwise the clear() alone would be committed
    }
  });
}

/** Removes this finished game from the history. Fails if it is not there (any more): indices shift when another tab deletes. */
export async function deleteGame(game: unknown): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const req = store.get("games");
    req.onsuccess = () => {
      const games: unknown[] = Array.isArray(req.result) ? req.result : [];
      const wanted = JSON.stringify(game);
      const index = games.findIndex((g) => JSON.stringify(g) === wanted);
      if (index < 0) return tx.abort();
      store.put(games.toSpliced(index, 1), "games");
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

export async function save(key: string, value: unknown): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    // Fires for every failure, including a full disk at commit time.
    tx.onabort = () => reject(tx.error);
  });
}
