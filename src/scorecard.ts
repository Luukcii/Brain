// The scorecard: which voices give good answers, which fail, which are slow, and which pass the checker. The brain
// uses it to reorder voices of the same cost and tier, so the ones that do well go first (a "bandit": it learns which
// helper to trust, and an untried one starts in the middle so it still gets its chance). Numbers only, never words.

import type { Store } from "./store.ts";

interface Card {
  ok: number;
  fail: number;
  ms: number; // average reply time of good answers
  pass: number; // checker said PASS
  fix: number; // checker asked for a fix
}

const blank = (): Card => ({ ok: 0, fail: 0, ms: 0, pass: 0, fix: 0 });
const FADE = 200; // past this many answers, older results count less, so a voice that improves (or slips) shows it

export function createScorecard(store?: Store, key = "scorecard") {
  const cards = new Map<string, Card>(Object.entries(store?.get<Record<string, Card>>(key) ?? {}));
  const save = () => store?.set(key, Object.fromEntries(cards));
  const get = (id: string) => cards.get(id) ?? blank();
  const fade = (c: Card) => {
    const n = c.ok + c.fail;
    if (n <= FADE) return c;
    const f = FADE / n;
    return { ok: c.ok * f, fail: c.fail * f, ms: c.ms, pass: c.pass * f, fix: c.fix * f };
  };

  return {
    good(id: string, ms: number): void {
      const c = get(id);
      cards.set(id, fade({ ...c, ok: c.ok + 1, ms: c.ok ? c.ms + (ms - c.ms) / (c.ok + 1) : ms }));
      save();
    },
    bad(id: string): void {
      const c = get(id);
      cards.set(id, fade({ ...c, fail: c.fail + 1 }));
      save();
    },
    checked(id: string, passed: boolean): void {
      const c = get(id);
      cards.set(id, { ...c, pass: c.pass + (passed ? 1 : 0), fix: c.fix + (passed ? 0 : 1) });
      save();
    },
    /** 0 to 1. Reliability and checker passes count most; slowness takes a little off. Untried = 0.5. */
    quality(id: string): number {
      const c = get(id);
      const reliable = (c.ok + 1) / (c.ok + c.fail + 2);
      const checks = (c.pass + 1) / (c.pass + c.fix + 2);
      const slow = Math.min(c.ms / 30_000, 1) * 0.15;
      return Math.max(0, 0.6 * reliable + 0.4 * checks - slow);
    },
    raw(id: string): Card {
      return { ...get(id) };
    },
  };
}

export type Scorecard = ReturnType<typeof createScorecard>;
