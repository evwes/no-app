# Morning brief — 2026-12-18

## What shipped overnight, and what it changed in numbers

**LIVE (mirrored, Pages deployed):**
- **The contract** — `docs/contract.json` (10 goals, 7 hypotheses) and
  `scripts/contract-verdict.mjs`, run first by the daily cycle. Owner approved
  every target. First reading: 4 met, 4 open, 2 blocked.
- **The SEC 11-K reader** — 811 2026 Form 11-Ks read from their tagged
  (XBRL) schedules, 605 plans joined; **330 of 367 same-year plans agree with
  our published menu on >= 90% of value** (split-aware matching).

**ON THE DEV BRANCH, RE-PARSE IN FLIGHT (not yet live):**
- **v216 — a shared description may not merge different funds.** Found by the
  11-K cross-check: Polaris published 11 Vanguard vintages as one $657M
  "CCT lifecycle" row; TopBuild 13 Freedom Index trusts as "Lifecycle fund".
  Corpus (19,723 filings): confident +34, lost 0, fabricated rows −27,
  introduced 0. Gate pins Polaris 33, TopBuild 26, JD Machine 30, Triangle
  Chemical 38 rows, each failing on v215. Run `50258870441` started 08:41Z.
- **Instruments:** `fund-identity-size.mjs` (the contract's unmeasured goal —
  **44.1% of readers' menu dollars are rows the page cannot name**; CITs 19.1%,
  untyped 9.6%, mutual funds 8.2%), and the fund-figures goal now judges
  company stock by the page's row type: **541,460 -> 206,641** unexplained
  reader-slots.

## Found wrong, and status

- **v216's accepted costs** — five small plans lose a few rows to a
  region-contest side effect (Mawd Pathology's $1.29M brokerage row the
  largest). Named in `docs/accuracy-log.md`; the cause is queued.
- **QUEUED v217 — "$ in millions" schedules lose their decimal** and a plan
  number becomes a row (Louisiana-Pacific "ERISA Plan" $40M, Trinity
  "Exhibit" $23M). 9 menus / 137,766 readers to read.

## Waiting on the run (the daily cycle at 7:59 ET takes it over)

**State at 11:46Z (06:46 ET):** run `50258870441` — prep done, 13 of 20 parse
shards finished, all `success`; 7 still parsing (OCR-heavy), merge not started.

1. Verdict: confident should rise (+34 to ~+200), nothing published lost.
2. Repair the six known flaky filings with `ONLY_ACKS_4I` (they degrade every re-parse).
3. Re-run `sec-11k-compare.mjs` — Polaris and TopBuild should move to agree.
4. `bash scripts/mirror.sh`, then `node scripts/contract-verdict.mjs`.

## Waiting on the owner

Nothing new. Standing: counsel review of terms.html; CIT trustee sheets
(BlackRock / State Street) if you can obtain them.
