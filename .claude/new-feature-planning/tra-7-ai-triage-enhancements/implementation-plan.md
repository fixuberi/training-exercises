# TRA-7: AI triage enhancements

Status: **approved** (2026-12-24), merged (2026-12-25) · Branch: `feature/TRA-7-ai-triage-enhancements`
Sources: Linear TRA-7, [exercise 2](../../../exercises/session-5/exercise-2-implement.md). The Coda Requirements page is empty.

## Scope

- **In:** 1 Zod validation, 2 response cache, 3 confidence score.
- **Out, to TRA-10:** 4 history, 5 batch endpoint.
- **Out, Session 10 material that stays as it is:** no rate limiting, verbose 500 errors with stack trace, both in [route.ts](../../../src/app/api/ai/triage/route.ts).

## Architecture

```text
page.tsx (client) → POST /api/ai/triage → triageServiceRequest() → cache hit? return it
                    validates the body                           → miss: Groq → validate the reply → store
```

- The route owns the HTTP contract. `triageServiceRequest()` owns caching and checking the AI reply, so callers cannot bypass either.
- No new endpoints, components or dependencies (`zod` is already installed).

| File | Change |
|---|---|
| `src/types/index.ts` | `TriageResult.confidence`; `TriageOutcome` (`result` + `cached`); optional `issues` and `cached` on the API response |
| `src/lib/triage-cache.ts` (new) | `getCachedTriage(description)` / `cacheTriage(description, result)`; hides key, TTL and eviction |
| `src/lib/groq.ts` | Confidence in the prompt; Zod check of the reply instead of `JSON.parse(...) as TriageResult`; cache lookup and store |
| `src/app/api/ai/triage/route.ts` | Zod request schema, structured 400s, `cached` in the response |
| `src/app/ai-triage/page.tsx` | Confidence badge, "cached" label, new model name in the intro text |
| `src/lib/utils.ts` | `getConfidenceColor()` |
| `README.md` | New model name |

## Behaviour

**Validation**
- `description`: string, trimmed, 1–5000 characters.
- 400 body: `{ success: false, error: "<first message>", issues: [{ path, message }] }`. The page already shows `error`.
- Malformed JSON returns 400. Today it returns 500.

**Cache**
- In-memory `Map`, 5-minute TTL (from TRA-7). Only successful, validated results are stored.
- Lives in one server process: a restart clears it, and several instances would not share it. Fine for this app.

**Confidence**
- Integer 0–100. TRA-7 says 0–1; the exercise and your command say 0–100, so 0–100 wins.
- The prompt asks for an integer and says not to return a fraction.

**Model** (added during step 1)
- Groq shut down `llama-3.1-8b-instant` on 2026-08-16, so every request failed with a 404. Replaced with `openai/gpt-oss-20b`, the replacement Groq names. The key allows 100 requests a day on it.

## Decisions

| # | Question | Recommendation | Answer |
|---|---|---|---|
| Q1 | What counts as an identical description? | Ignore case and extra whitespace | As recommended |
| Q2 | How is a cache hit made visible? | `cached: true` in the response plus a small "cached" label in the UI | As recommended |
| Q3 | Cache size limit? | 100 entries, drop the oldest | As recommended |
| Q4 | The AI returns a missing or invalid confidence (e.g. `0.85`)? | Keep the result, set confidence to `null`, show "n/a" | As recommended |
| Q5 | The AI returns an unknown category, priority or skill level? | Fail with the existing 500 path and don't cache | As recommended |
| Q6 | Badge colours? No mockup exists. | ≥ 80 green, 50–79 amber, < 50 red, `null` grey | As recommended |

## Steps

- [x] 1. API chunk: types, cache, groq, route (`api-route-designer`, Sonnet)
- [x] 2. UI chunk: badge, cached label, model name in the page text (`react-component-writer`, Sonnet)
- [x] 3. `npm run lint`, `npm run build`, API check with `curl`: valid, repeated, empty, too long, malformed JSON
- [x] 4. UI check (you): examples, same text twice, text over 5000 characters. Empty text can't be sent from the page because the button is disabled, so step 3 covers it.
- [x] 5. `/ReviewCode` on the route and `groq.ts`; fix Critical, High and Medium, except the Session 10 items above
- [x] 6. PR → merge, TRA-7 → Done, follow-up issue for 4 and 5
- [x] 7. `/EndSession`

## Progress log

- 2026-12-24: plan written.
- 2026-12-24: Q1–Q6 approved as recommended; API chunk started.
- 2026-12-24: API chunk done. Lint, type check and build pass. API checks pass: valid, repeated (cache hit), near-limit, empty, blank, missing, wrong type, `null`, malformed, too long. Model switched, not in the original plan. Not exercised: TTL expiry, eviction at 100 entries, an invalid AI reply end to end.
- 2026-12-24: model switch approved. UI chunk done; lint and build pass. Not checked visually.
- 2026-12-25: UI check done by the user. Code review: 0 Critical, 0 High, 1 Medium (fixed), 2 Low (open), see [report](../../../docs/reports/code-review-2026-12-25.md). An invalid AI reply is now tested end to end with a stub.
- 2026-12-25: merged via PR #2 (`8be55a7`). TRA-7 → Done; history, batch, L1 and L2 → TRA-10.
