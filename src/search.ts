// A small search index (BM25, the classic search-engine scoring), used by memory and the library.
// Plain code, no AI, no packages: it finds the notes or passages that share the most telling words with a question.

const STOP = new Set(
  "a an and are as at be but by can do does for from had has have how i if in into is it its me my no not of on or our so than that the their them then there these they this to was we were what when where which who why will with you your".split(" "),
);

/** Words worth matching: lowercase, letters and digits, a light trim of plural/-ing/-ed endings. */
export function words(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w));
}

export interface Doc {
  id: string;
  text: string;
}

export class Index<T extends Doc = Doc> {
  private docs = new Map<string, { doc: T; terms: Map<string, number>; length: number }>();
  private df = new Map<string, number>(); // how many docs contain each word
  private totalLength = 0;

  add(doc: T): void {
    this.remove(doc.id);
    const terms = new Map<string, number>();
    const ws = words(doc.text);
    for (const w of ws) terms.set(w, (terms.get(w) ?? 0) + 1);
    for (const w of terms.keys()) this.df.set(w, (this.df.get(w) ?? 0) + 1);
    this.docs.set(doc.id, { doc, terms, length: ws.length });
    this.totalLength += ws.length;
  }

  remove(id: string): void {
    const e = this.docs.get(id);
    if (!e) return;
    for (const w of e.terms.keys()) {
      const n = (this.df.get(w) ?? 1) - 1;
      if (n > 0) this.df.set(w, n);
      else this.df.delete(w);
    }
    this.totalLength -= e.length;
    this.docs.delete(id);
  }

  get size(): number {
    return this.docs.size;
  }

  all(): T[] {
    return [...this.docs.values()].map((e) => e.doc);
  }

  /** The best `k` matches for a query, best first. Only documents sharing at least one word come back. */
  search(query: string, k = 3, filter?: (doc: T) => boolean): { doc: T; score: number }[] {
    const q = [...new Set(words(query))];
    if (!q.length || !this.docs.size) return [];
    const N = this.docs.size;
    const avg = this.totalLength / N || 1;
    const k1 = 1.2;
    const b = 0.75;
    const out: { doc: T; score: number }[] = [];
    for (const e of this.docs.values()) {
      if (filter && !filter(e.doc)) continue;
      let score = 0;
      for (const w of q) {
        const tf = e.terms.get(w);
        if (!tf) continue;
        const df = this.df.get(w) ?? 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * e.length) / avg)));
      }
      if (score > 0) out.push({ doc: e.doc, score });
    }
    return out.sort((x, y) => y.score - x.score).slice(0, k);
  }
}
