// Is a question simple or hard? Plain code, no AI: it costs nothing, and nobody can talk it into a decision.
// Simple questions get one voice. Hard ones get the layers: lesser voices draft together, a stronger one finishes.

export type Difficulty = "simple" | "hard";

// Words that usually mean real thinking is wanted.
const HARD_WORDS =
  /\b(explain (why|how|in detail)|in (depth|detail)|step[- ]by[- ]step|compare|comparison|versus|vs\.?|pros and cons|trade-?offs?|plan|planning|strategy|design|architect(ure)?|infrastructure|analy[sz]e|analysis|review|debug|refactor|prove|proof|calculate|derive|estimate|forecast|evaluate|critique|summari[sz]e|write (a|an|me|the) (story|tale|poem|plan|guide|script|program|function|essay|report|proposal)|economics?|policy|policies|legal|government|marketing)\b/i;

const LONG = 400; // characters: a long message is usually a real task

/** Simple or hard, from the words alone. */
export function judge(question: string): Difficulty {
  const q = question.trim();
  if (q.length > LONG) return "hard";
  if (q.includes("```")) return "hard"; // code
  if ((q.match(/\?/g) ?? []).length >= 2) return "hard"; // several questions at once
  return HARD_WORDS.test(q) ? "hard" : "simple";
}
