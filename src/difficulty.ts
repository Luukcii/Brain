// Reading a question with plain code, no AI: it costs nothing, and nobody can talk it into a decision.
//   judge(): simple (one voice), hard (lesser voices draft together, the smartest finishes, a checker grades),
//            or vital (three voices answer separately and the one most agreed with wins).
//   topic(): which specialist suits it: code, math, writing, or general.

export type Difficulty = "simple" | "hard" | "vital";
export type Topic = "code" | "math" | "writing" | "general";

const HARD_WORDS =
  /\b(explain (why|how|in detail)|in (depth|detail)|step[- ]by[- ]step|compare|comparison|versus|vs\.?|pros and cons|trade-?offs?|plan|planning|strategy|design|architect(ure)?|infrastructure|analy[sz]e|analysis|review|debug|refactor|prove|proof|calculate|derive|estimate|forecast|evaluate|critique|summari[sz]e|write (a|an|me|the) (story|tale|poem|plan|guide|script|program|function|essay|report|proposal)|economics?|policy|policies|legal|government|marketing)\b/i;

// Where being wrong costs something real, or the person asks for certainty.
const VITAL_WORDS =
  /\b(are you sure|double[- ]check|fact[- ]check|verify|is (it|this|that) true|really true|accurate|critical|life or death|emergency|medical|medicine|dosage|legal advice|lawsuit|tax(es)?|invest(ing|ment)?|money on|safe to (eat|take|drink|use))\b/i;

const LONG = 400;

export function judge(question: string): Difficulty {
  const q = question.trim();
  if (VITAL_WORDS.test(q)) return "vital";
  if (q.length > LONG) return "hard";
  if (q.includes("```")) return "hard";
  if ((q.match(/\?/g) ?? []).length >= 2) return "hard";
  return HARD_WORDS.test(q) ? "hard" : "simple";
}

const CODE = /```|\b(code|coding|function|bug|error|stack ?trace|compile|python|javascript|typescript|java|rust|golang|c\+\+|c#|sql|regex|api|json|html|css|script|npm|git|class|variable|async|exception)\b/i;
const MATH = /\b(math|equation|calculate|integral|derivative|algebra|geometry|probability|statistics|percent(age)?|solve for|how many|sum of|average of)\b|\d+\s*[-+*/^×÷]\s*\d+/i;
const WRITING = /\b(write|rewrite|poem|story|tale|essay|letter|lyrics|song|speech|toast|caption|blog|email|message to|tone|grammar|wording|edit my)\b/i;

export function topic(question: string): Topic {
  if (CODE.test(question)) return "code";
  if (MATH.test(question)) return "math";
  if (WRITING.test(question)) return "writing";
  return "general";
}
