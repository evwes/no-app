---
name: parse-audit-notes
description: The rules wampo uses to read a full-form filing's audited notes into the plan-term fields — employer match, vesting, contribution types (pre-tax / Roth / after-tax), participant loans and the brokerage window — each published only with the filing's own sentence. Use before changing any feature extractor in scripts/lib-4i.mjs, when a match/vesting/contribution/loans answer is wrong or missing, or inside an /improve cycle.
---

# parse-audit-notes — plan terms from the audited notes

**Read `.claude/learnings.md` first.** Every rule here is already code; this file
says where it lives and what it must never do. Change the code, not this file,
unless the rule itself changes.

## Where it runs

- `extractPlanFeatures(text, sponsorName, planYear)` in `scripts/lib-4i.mjs`,
  called by `scripts/fetch-4i.mjs` with the sponsor's name. **Always pass the
  name** — several arms read it (`employerEntityMoney`, `sponsorMoneyRe`).
- Output lands on the lineup entry as `features` (`data/lineups/NN.json`):
  a label (`match`, `vesting`, `roth`, `afterTax`, `loans`, `sdbaBrand`, …) and
  its verbatim sentence (`matchText`, `vestingText`, `rothText`, …).
- The page's state for each field is `scripts/lib-ledger.mjs`
  (`matchCell`, `vestingCell`, `contributionsCell`): published / withheld
  (the filing's own sentence, no label) / partial / absent / impossible.

## The non-negotiables

1. **Verbatim grounding.** A label ships only with the sentence that states it,
   and that sentence must be ABOUT this field and this plan's money. The eval's
   `quote-wrong-sentence` check exists because Lennar's vesting quote came from a
   note on an ESOP retired in 1998.
2. **Hold back, never guess.** No formula parsed → quote the sentence
   (`withheld`). Ambiguous scope → nothing. Code **2K** is "match and/or
   after-tax" (401(m)) and is rendered as that disjunction, never as
   "after-tax: yes" (`partial`).
3. **No inferred negatives.** Loans and brokerage are "Yes" only when stated;
   otherwise "not stated in the audited notes". A missing sentence is not a "No".
4. **The form's printed questions are in the text.** A composite EFAST2 PDF
   carries the blank Form 5500 pages; line 6g(2) contains a vest word and a
   percentage. Screens must exclude the form before counting.

## Field rules (code → guard)

| field | extractor arm | guard that refuses it |
|---|---|---|
| match | formula parser in lib-4i (tiers, dollar phrasing, "equal to N% … up to M%") | `matchQuoteOk(text, hasFormula)` (`scripts/lib-quote.mjs`) — needs a rate in match position when no formula parsed; cross-cohort tiers must not chain (union vs non-union) |
| vesting | graded / cliff / immediate readers, tables (incl. two-line headers) | `scopeGate` (`scripts/lib-vestslice.mjs`) — the sentence must cover EMPLOYER money; `vestingQuoteOk` vetoes the form's 6g question and contradicting sentences; a dated full-vesting clause supersedes an older table (v96) |
| Roth / after-tax | basis enumerations, "pre-tax or after-tax Roth basis" | `taxFlagDenialClause`; future-effective or catch-up-mandate Roth is withdrawn (v208) |
| loans | "Notes receivable from participants", "allowed to borrow" | must describe a loan PROGRAM, not a loan row's interest-rate range |
| brokerage | 8a code **2R**, a 4i brokerage row, `sdbaBrand` | 2R is the brokerage window — never read it as Roth |

## Known gaps (from the eval — fix, then shrink the baseline)

- Lennar: a 20/40/60/80/100 table under "Company contributions are vested as
  follows:" is beaten by an ESOP history sentence → label "shape not stated".
- Lennar: "Notes Receivable from Participants: A participant is allowed to
  borrow a maximum of 50%…" yields no `loans`.

## Before shipping a change here

Pin the motivating filing in `.claude/eval/golden_set.json` (read by hand),
then `node .claude/eval/run_eval.mjs` and `node scripts/parser-gate.mjs`
(132 feature specimens). A change to `lib-4i.mjs` needs a `PARSER_VERSION`
bump to reach the store, and that is a full re-parse — pre-register its
figures per CLAUDE.md.
