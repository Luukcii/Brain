// Free allowances and when they come back. Each voice can say how much it gets a day and when its day resets
// (Gemini: midnight Pacific; OpenRouter and Cloudflare: midnight UTC; ModelScope: midnight China time). The brain
// counts what it spends, sets a voice aside once its allowance is used, and brings it back at its reset. It also
// spends "use it or lose it" allowances first: plenty left and a reset coming soon means it should go now.

import type { Store } from "./store.ts";

export interface Quota {
  perDay?: number; // requests a day
  tokensPerDay?: number; // tokens a day (estimated here: characters / 4)
  resetTz?: string; // IANA time zone of the reset (default "UTC")
  resetHour?: number; // local hour the day resets (default 0)
  pool?: string; // voices that share one allowance (e.g. every OpenRouter ":free" model) share a pool name
}

const HOUR = 3_600_000;

/** Hour of day (with fractions) and calendar date in a time zone. */
function local(now: number, tz: string): { hour: number; date: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { hour: Number(parts.hour) + Number(parts.minute) / 60 + Number(parts.second) / 3600, date: `${parts.year}-${parts.month}-${parts.day}` };
}

/** Which allowance-day `now` falls in, and how many hours until the next reset. */
export function allowanceDay(q: Quota, now: number): { key: string; hoursLeft: number } {
  const tz = safeTz(q.resetTz);
  const h = q.resetHour ?? 0;
  const { date } = local(now - h * HOUR, tz); // shift back by the reset hour so the "day" starts at the reset
  const { hour } = local(now, tz);
  let hoursLeft = (h - hour + 24) % 24;
  if (hoursLeft === 0) hoursLeft = 24;
  return { key: date, hoursLeft };
}

function safeTz(tz: string | undefined): string {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch {
    return "UTC"; // an unknown zone falls back to UTC rather than stopping
  }
}

interface Spent {
  day: string;
  requests: number;
  tokens: number;
}

export function createQuotas(store?: Store, key = "quotas") {
  const spent = new Map<string, Spent>(Object.entries(store?.get<Record<string, Spent>>(key) ?? {}));
  const save = () => store?.set(key, Object.fromEntries(spent));
  const pool = (id: string, q?: Quota) => q?.pool ?? id;

  function today(id: string, q: Quota | undefined, now: number): Spent {
    const day = q ? allowanceDay(q, now).key : "";
    const s = spent.get(pool(id, q));
    return s && s.day === day ? s : { day, requests: 0, tokens: 0 };
  }

  return {
    /** Records one request's use. */
    spend(id: string, q: Quota | undefined, tokens: number, now = Date.now()): void {
      if (!q) return;
      const s = today(id, q, now);
      spent.set(pool(id, q), { day: s.day, requests: s.requests + 1, tokens: s.tokens + Math.max(0, Math.round(tokens)) });
      save();
    },

    /** Share of today's allowance still left (1 = untouched). Undefined when the voice has no known allowance. */
    left(id: string, q: Quota | undefined, now = Date.now()): number | undefined {
      if (!q || (!q.perDay && !q.tokensPerDay)) return undefined;
      const s = today(id, q, now);
      const r = q.perDay ? 1 - s.requests / q.perDay : 1;
      const t = q.tokensPerDay ? 1 - s.tokens / q.tokensPerDay : 1;
      return Math.max(0, Math.min(r, t));
    },

    /** When a used-up voice comes back (ms), or 0 if it isn't used up. */
    backAt(id: string, q: Quota | undefined, now = Date.now()): number {
      const l = this.left(id, q, now);
      if (l === undefined || l > 0) return 0;
      return now + allowanceDay(q!, now).hoursLeft * HOUR;
    },

    /**
     * How urgently this allowance should be spent, 0 to 1: lots left and a reset coming soon scores high.
     * Unknown allowances score a neutral 0.3.
     */
    urgency(id: string, q: Quota | undefined, now = Date.now()): number {
      const l = this.left(id, q, now);
      if (l === undefined) return 0.3;
      return l * (1 - allowanceDay(q!, now).hoursLeft / 24);
    },
  };
}

export type Quotas = ReturnType<typeof createQuotas>;
