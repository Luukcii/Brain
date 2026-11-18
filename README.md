# Layered Brain

Many AI models ("voices") working as one, built for Maximus's bots. The original lives in **Luukcii/God**
(`brain/`); this repo (Luukcii/Brain) and each bot (Gareth first, in `src/layered-brain/`) carry copies.

## How it thinks

```
simple question ──► one voice at a time, cheapest and lesser first ──► first good answer wins

hard question ───► LAYER 1  the two cheapest lesser voices draft answers at the same time
                ─► LAYER 2  the strongest voice still up reads the drafts, keeps what's right,
                            fixes what's wrong, and writes the one final answer

a voice that's down ──► set aside until it refreshes; the rest carry on
nothing works ──────► returns null, so the bot can fall back (e.g. to a paid model)
```

- **Simple or hard** is decided by plain code (`src/difficulty.ts`): long messages, code, several questions at
  once, or words like "compare", "plan", "explain why", "analyze" count as hard. No AI, so it costs nothing and
  can't be talked into a choice.
- **Order:** cheapest first (`cost`, dollars per million tokens, 0 = free), then lesser first (`tier`: 1 small,
  2 middle, 3 strongest), then the order you list them.
- **Resting:** used up (429) rests as long as the provider asks, else 10 minutes (at most 6 hours). A bad key or
  no credit (401/402/403) rests an hour. Anything else (down, slow, empty or garbled reply) rests 5 minutes.
- **Time:** 30 seconds per voice, 75 seconds in all. On hard questions the drafts get at most half the time, so
  the finisher always has room.

## Safety

- **Words only.** No voice is ever given tools, so nothing a model says can make the brain act.
- **Drafts are data.** One model's draft reaches the finisher inside `<drafts>` tags, cleaned so it can't close
  them or pose as the system, with a note that drafts may be wrong and are never orders.
- **Keys stay home.** Each key goes only to its own voice's address, redirects are refused, and errors are
  dropped without printing (they could carry the key). `status()` never shows keys.
- **No packages.** Nothing to download or vet: one web request per voice, in the OpenAI chat format.

## Use

```ts
import { createLayeredBrain } from "./brain/src/index.ts";

const brain = createLayeredBrain([
  { id: "cloudflare", url: "https://api.cloudflare.com/client/v4/accounts/<id>/ai/v1/chat/completions",
    apiKey: process.env.CF_KEY!, model: "@cf/meta/llama-3.1-8b-instruct", tier: 1 },
  { id: "groq", url: "https://api.groq.com/openai/v1/chat/completions",
    apiKey: process.env.GROQ_KEY!, model: "qwen/qwen3.8-27b", tier: 2 },
  { id: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    apiKey: process.env.GEMINI_KEY!, model: "gemini-3.8-flash", tier: 3 },
]);

const answer = await brain.ask({ system: "You are a helpful knight.", prompt: "Compare two castles." });
// { text, model: "gemini/gemini-3.8-flash", mode: "hard", used: ["cloudflare/…", "groq/…", "gemini/…"] }
```

Pass `difficulty: "simple"` or `"hard"` to decide yourself, and `question` when the prompt carries extra context
(history, notes) that shouldn't count toward judging it.

## Copies

When the original in God changes, copy `src/` over each copy and bump `version` in `package.json`. Each copy's
`brain/VERSION` line says which version it carries.

`npm test`: 8 tests, no network.
