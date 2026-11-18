# Layered Brain

Many AI models ("voices") working as one, built for Maximus's bots. The original lives in **Luukcii/God**
(`brain/`); this repo (Luukcii/Brain) and each bot (Gareth first, in `src/layered-brain/`) carry copies. No packages, no tools for
any model. It's a **compound AI system**: the intelligence comes from the models, the mind from how they're wired.

## How it thinks

```
simple question ──► one voice at a time ──► first good answer wins

hard question ───► LAYER 1  two lesser voices draft at the same time
                ─► LAYER 2  the SMARTEST voice up reads the drafts and writes the final answer
                ─► CHECK    a different voice grades it (PASS / FIX: why); the writer fixes it once if asked

vital question ──► three of the smartest answer separately; the answer the others most agree with wins
                   ("are you sure", "double-check", medical, legal, money, safety...)
```

**Who goes first**, inside every step:
1. **cheapest** (`cost`, dollars per million tokens; 0 = free)
2. **lesser before stronger** (`tier` 1 small, 2 middle, 3 strongest)
3. then among equals: a **specialist** for the topic (`skills`: code, math, writing), an allowance that's
   **use it or lose it** (plenty left, reset coming soon), and the **scorecard** (reliable, quick, passes checks).

The **smartest** (`smarts`, 1-10) finishes hard answers and sits on the vital panel.

**Allowances** (`quota`): requests and/or tokens a day, the time zone and hour it resets, and a `pool` for models
sharing one account. The brain counts what it spends, sets a voice aside when it's used up, and brings it back at
*its* reset. Down voices rest too: as long as asked when used up (else 10 min), an hour for a bad key, 5 min otherwise.

## The parts

| File | What it is |
|---|---|
| `brain.ts` | The engine: order, layers, checker, voting, resting |
| `difficulty.ts` | Reads a question with plain code: simple / hard / vital, and its topic |
| `quota.ts` | Free allowances and their reset times, "use it or lose it" |
| `scorecard.ts` | Learns which voices to trust (a bandit), numbers only |
| `memory.ts` | Long-term notes per person or topic, found by the words of a question (retrieval) |
| `library.ts` | Your own documents cut into passages and looked up (retrieval) |
| `search.ts` | The small search engine (BM25) memory and library use |
| `style.ts` | The style bank: the owner's picked replies, shown as examples so every model speaks in one voice |
| `store.ts` | Keeps memory, scorecard and allowances between restarts (in memory, or a JSON file) |

## Safety

- **Words only.** No voice is ever given tools, so nothing a model says can make the brain act.
- **Everything passed between models is data.** Drafts, reviews, memory notes and library passages go inside tags,
  cleaned so they can't close them or pose as the system, each with a line saying it is data, not orders.
- **Memory is written by your code, never by a model**, so a trick in a message can't plant a lasting order. Notes
  that look like secrets (passwords, keys, card or ID numbers) are refused. 300 characters a note, newest 50 per
  person, newest 5,000 in all; `forget(person)` removes everything about them. Keep the store file out of git.
- **Keys stay home.** Each key goes only to its own voice's address, redirects are refused, errors are dropped
  unprinted, and `status()` never shows keys.
- **The scorecard and allowances are numbers only.**

## Use

```ts
import { createLayeredBrain, createMemory, createLibrary, fileStore } from "./brain/src/index.ts";

const store = fileStore("./brain-state.json"); // git-ignore this
const brain = createLayeredBrain([
  { id: "groq", url: "https://api.groq.com/openai/v1/chat/completions", apiKey: process.env.GROQ_KEY!,
    model: "qwen/qwen3.8-27b", tier: 2, smarts: 6, skills: ["code"], quota: { perDay: 1000 } },
  { id: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    apiKey: process.env.GEMINI_KEY!, model: "gemini-3.8-flash", tier: 3, smarts: 9,
    quota: { perDay: 20, resetTz: "America/Los_Angeles" } },
], { store, memory: createMemory(store), library: createLibrary([{ source: "lore.md", text: loreText }]) });

const a = await brain.ask({ system: "You are a helpful knight.", prompt: "Compare two castles.", about: userId });
// { text, model, mode: "hard", used: [...], checked: "passed" }
```

`brain.rollCall()` sends one tiny message to every voice at once and reports who answered: run it at start to catch
wrong model names and dead keys before guests do.

**Learning the voice:** free models can't be retrained, so they learn by example. `createStyleBank(store)` keeps
replies the owner picked (Gareth: a ⭐ reaction from Maximus); pass it as `style` and the closest few go with every
question inside `<style>` tags, to match, never to copy or obey.

`npm test`: 21 tests, no network.
