---
description: One recursive self-improvement cycle — baseline the eval, fix the largest failing class, keep the change only if precision holds and the score rises.
---

# /improve — one RSI cycle

Read `.claude/learnings.md` and the relevant skill (`parse-audit-notes`,
`parse-schedule-h`) before touching anything. CLAUDE.md's rules apply
throughout (mirror only via `scripts/mirror.sh`; never push the build-data
trigger files while a run is in flight).

1. **Baseline.** `node .claude/eval/run_eval.mjs` and
   `node scripts/ledger-report.mjs`. Note Precision, Coverage, Quote %,
   Reconcile %, Holdbacks and the failure list.
2. **Pick ONE target**: the baseline failure (or a newly read failure) that
   affects the most participants. Size its class through the page's own
   functions before believing it. A wrong published claim outranks a missing one.
3. **Pin first.** If the failure is not already in `golden_set.json`, read the
   filing by hand, add an entry asserting only what you read, cache its text
   (`node .claude/eval/fetch_text.mjs`) and confirm the eval now FAILS on it.
4. **Make the smallest change** in the parser, merge, page rule or skill.
5. **Re-run** the eval, `node scripts/parser-gate.mjs`, and every suite in
   `.github/workflows/site-test.yml`'s run block (derive the list from the file).
6. **Ratchet.**
   - KEEP only if: no NEW failures, Precision did not fall, Holdbacks did not
     rise, and Coverage or Reconcile % rose (or a known failure left the
     baseline). Then `node .claude/eval/run_eval.mjs --write-baseline`, add one
     line to `.claude/learnings.md`, a ≤25-line `docs/accuracy-log.md` entry,
     commit, and ship per CLAUDE.md (dispatch / site-test / mirror).
   - Otherwise REVERT (`git checkout -- <files>`) and add one line under
     **Rejected Edits** in `.claude/learnings.md` saying what failed and why.
7. **Report** in plain language: what moved, what was rejected, what waits on
   the owner.

Never add a key to `baseline.json` to make a run pass. The baseline only shrinks.
