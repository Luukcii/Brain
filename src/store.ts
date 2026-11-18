// Where the brain keeps what it learns between restarts (memory notes, the scorecard). A store is just "get" and
// "set" of JSON values. Two are built in: one in memory (lost on restart) and one in a JSON file on disk.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export interface Store {
  get<T>(key: string): T | undefined;
  set(key: string, value: unknown): void;
}

export function memoryStore(): Store {
  const data = new Map<string, unknown>();
  return {
    get: <T>(key: string) => structuredClone(data.get(key)) as T | undefined,
    set: (key, value) => void data.set(key, structuredClone(value)),
  };
}

/**
 * A JSON file. Written whole to a temporary file, then swapped in, so a crash mid-write never leaves half a file.
 * Writes are batched: at most once every `everyMs` (default 2 s), plus on `flush()`.
 * Keep this file out of git (it can hold what people asked to be remembered).
 */
export function fileStore(path: string, everyMs = 2000): Store & { flush(): void } {
  let data: Record<string, unknown> = {};
  try {
    if (existsSync(path)) data = JSON.parse(readFileSync(path, "utf8"));
    if (typeof data !== "object" || data === null || Array.isArray(data)) data = {};
  } catch {
    data = {}; // a damaged file starts fresh rather than stopping the bot
  }
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(`${path}.tmp`, JSON.stringify(data));
    renameSync(`${path}.tmp`, path);
  };
  return {
    get: <T>(key: string) => structuredClone(data[key]) as T | undefined,
    set(key, value) {
      data[key] = structuredClone(value);
      if (!timer) {
        timer = setTimeout(flush, everyMs);
        timer.unref?.(); // never keeps the process alive on its own
      }
    },
    flush,
  };
}
