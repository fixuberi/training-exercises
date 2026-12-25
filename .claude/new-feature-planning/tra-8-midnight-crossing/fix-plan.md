# TRA-8: Midnight-crossing scheduling bug (fix plan)

Branch: `fix/TRA-8-midnight-crossing` (from `main` @ `47bb209`). Target: `src/lib/scheduling.ts`. It has no callers in `src/`; only `src/app/page.tsx` mentions it in text.

## Root cause (verified with a probe script, run under server TZ=UTC and Europe/Kiev)

Tech hours 8–17. "Now" is what `main` returns; "Hint fix" is the result after changing the inner `return true` to `return false` (exercise Hint 2).

| # | Request (tech local) | Expected | Now | Hint fix |
|---|---|---|---|---|
| 1 | 09:00–12:00 | true | true | true |
| 2 | 23:00–01:00 | false | **true** | **true** |
| 3 | 06:00 → 02:00 next day | false | **true** | false |
| 4 | 16:30–17:30 | false | **true** | **true** |
| 5 | 09:00 day 1 → 10:00 day 2 | false | **true** | **true** |

1. **The main bug:** `isTechnicianAvailable` compares `startHour` and `endHour` separately and ignores the date. For 23:00–01:00, `23 < 8` is false and `1 > 17` is false, so the outer `if` is never entered and the function returns available. The inner `endHour < startHour → return true` branch only runs for odd windows like #3. **The hinted one-line fix does not fix the canonical 23:00–01:00 case.**
2. **Minutes are ignored:** a 16:30–17:30 request has `endHour = 17`, which is not greater than 17, so it passes.
3. **`findNextAvailableSlot` converts the time zone twice:** it builds `dayStart`/`dayEnd` with `setHours` on a `convertToTimezone` result, so the value is a shifted wall clock read as if it were a real instant. Then `isTechnicianAvailable` converts it again. Results:
   - Asia/Tokyo tech, server UTC: offers **23:00–00:00 Tokyo**. That is off-duty, and bug 1 lets it through. This matches "more frequent for timezones far from the server".
   - Asia/Tokyo tech, server Kiev: offers 15:00 instead of 09:00, a 7h skew.
   - America/New_York tech: returns **null for all 14 days**. The next-day step rebuilds the same instant, so the loop never moves forward.

## Fix approaches for `isTechnicianAvailable` (brainstorm)

| | Approach | Fixes | Cost / limits |
|---|---|---|---|
| A | Hint fix: inner `return true` → `false` | only #3 | Rejected: #2, #4 and #5 still fail |
| B | Read the local date and minutes-of-day for start and end with `Intl.DateTimeFormat#formatToParts`. Available iff same local date, `startMin ≥ start*60` and `endMin ≤ end*60` | #2–#5 | ~25 lines. Day shifts only (`start < end`). DST-safe, because each instant's wall time comes from Intl |
| C | Split the request at local midnight into per-day segments and check each one | #2–#5, plus overnight shifts (e.g. 22–6) | More code. No data has overnight shifts today |
| D | Build the working window as real instants and check that it contains the request | #2–#5, multi-day | Needs a local-time → instant conversion (DST offset lookup) without a library; the heaviest option |

Recommendation: **B**. It is the smallest change that meets all the ACs. It also replaces the lossy `toLocaleString` → `new Date()` trick in this function.

## Decisions

| # | Question | Recommendation | Answer |
|---|---|---|---|
| Q1 | Fix the `findNextAvailableSlot` double conversion (bug 3) in TRA-8, or log it as a follow-up issue? | Follow-up issue (1h budget; TRA-8 ACs only cover `isTechnicianAvailable`) | Follow-up issue |
| Q2 | Approach B (day shifts only) or C (also overnight shifts)? | B | B |
| Q3 | Verification: scratch probe whose results are recorded here, or add a committed test runner? | Scratch probe (repo has no test script) | Scratch probe |
| Q4 | Replace the misleading `🐛` comments with a short note on the actual behaviour? | Yes | Yes |

| Q5 | Meaning of `workingHours.start === end` (e.g. 8–8)? | Never available | Never available |
| Q6 | Follow-up to the approach B fix: also support night shifts, reject reversed and zero-length windows, compare to the second, allow end hour 24? | — | Yes, user asked ("fix plus a check") |
| Q7 | How to verify: throwaway script or Vitest? | Vitest, committed (about 20 DST-sensitive cases; TRA-7 cache also needs tests) | Decided by Claude, as the user asked |

### Approach C′ (supersedes B)
Map each instant to a **local wall-clock number**: `Date.UTC(y, m-1, d, h, mi, s)` built from Intl parts in the tech's zone. A shift occurrence anchored on local day D runs from `wall(D, start)` to `wall(D, end)` if `end > start`, otherwise to `wall(D+1, end)`. Available iff `requestedEnd > requestedStart` (real instants), and for D = the request start's local day or the day before, `shiftStart ≤ wall(reqStart)` and `wall(reqEnd) ≤ shiftEnd`. Then booked slots are checked. Hour 24 overflows to the next midnight by itself. DST follows local-clock rules (a fall-back night shift is 1h longer in real time).

Defaults, not asked: `end*60` is inclusive (a job may end at 17:00). `workingHours.start >= end` means never available. Reversed or zero-length windows are left as they are now (out of scope).

## Steps

- [x] Reproduce and find the root cause (probe, table above)
- [x] Brainstorm ≥ 2 approaches
- [x] Answer Q1–Q4
- [x] Implement the chosen approach in `isTechnicianAvailable` (Sonnet subagent)
- [x] Re-run the probe: #1 true, #2–#5 false (server TZ=UTC and Europe/Kiev)
- [x] `npm run lint`, `npm run build` (clean, run by the subagent)
- [x] Follow-up issue for bug 3: **TRA-11** (Backlog, Low, child of TRA-5)
- [x] Comment on TRA-8 in Linear: root cause, approaches, rationale
- [x] Probe remaining gaps: reversed/zero-length windows, night shifts 22–06, seconds, end 24, DST
- [x] Add Vitest 3.2.7 (public registry; lockfile +93 packages, 0 changed, 0 JFrog) + `npm test`; 29 scenario tests in `src/lib/scheduling.test.ts` (9 failed on the approach B code)
- [x] Implement approach C′ in `isTechnicianAvailable` (Sonnet subagent)
- [x] `npm test` 29/29 under TZ=UTC and TZ=Asia/Tokyo; lint and build clean
- [x] Update TRA-8 in Linear with C′
- [x] Commit (Vitest setup, fix + tests, plan, team checklist) and open PR
- [x] User review and merge: PR #4 (`e879311`); TRA-8 Done in Linear

## Progress log

- 2026-12-25: branch created; root cause verified; the hint fix is shown to be insufficient; bug 3 found.
- 2026-12-25: Q1–Q4 answered; approach B implemented and probe-verified; TRA-11 filed. After the fix, `findNextAvailableSlot` returns null for Tokyo on a UTC server, because the double-converted slots are now correctly rejected (TRA-11).
- 2026-12-25: B left gaps (night shifts, reversed/zero-length windows, seconds, end 24). Replaced by C′ with Vitest scenario tests. Vitest 4/5 need `@types/node` ≥ 22, so 3.x was pinned.
- 2026-12-25: PR #4 merged; TRA-8 Done. Session closed.
