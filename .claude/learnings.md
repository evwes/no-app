# wampo learnings — the short index

Read this before changing any extraction logic. It is an INDEX, kept under 300
lines: one line per lesson, each pointing at its full record in
`docs/accuracy-log.md` (dated entries) or `docs/closed-classes.md` (refuted and
shipped classes). Add a line when an /improve cycle keeps or rejects an edit;
prune a line when its rule is superseded. Never copy a rule that already lives
in CLAUDE.md — point at it.

## Verified Patterns (proven across many filings)

- A dollar-exact Schedule D line identifies a 4i row: used to type CITs, stamp a
  unit class (`sdc`) and name trustee-only rows (`sdName`). accuracy-log 2026-12-14/15.
- The page decides; the store only carries evidence. Stamps on rows the page
  does not judge nameless are inert by design. accuracy-log 2026-12-15.
- Measure through the page's own functions (`renderRow` via `scripts/apppath.mjs`,
  `lib-ledger` cells) with the arguments the page passes. CLAUDE.md "Instruments".
- Pre-register a run's figures; delivery has matched the registration to the
  participant on every recent ship. CLAUDE.md "Pre-registered".

## Edge Cases & Wording Traps

- Code 2K = match AND/OR after-tax; never "after-tax: yes". CLAUDE.md decision #1.
- Code 2R = brokerage window, not Roth; no 8a code names Roth. accuracy-log 2026-11.
- A vesting sentence must cover EMPLOYER money (`scopeGate`); "immediately
  vested" in an employee-money sentence is not the plan's schedule.
- An ESOP / prior-plan history sentence is not the current schedule (Lennar,
  eval failure `lennar-401k:vesting:wrong-value`).
- "Notes Receivable from Participants … allowed to borrow" states a loan
  program (Lennar, eval failure `lennar-401k:loans:miss`).
- A class stated mid-name ("Freedom 2040 Z Fund", "FID VALUE K ¹") is still a
  stated class. accuracy-log 2026-12-15.

- "Discretionary" is not a formula's absence: a rate OF DEFERRALS stated
  elsewhere outranks it (label or withheld quote); a ceiling ("up to 50% of
  deferrals") does not. A narrowed `Immediate (X)` quotes the other money's
  sentence; "Credit Union" is a name, not a union scope. accuracy-log 2026-12-27.

## Schedule H & OCR Quirks

- 4i rounded to $1,000 (Amazon, Costco) and a uniform % gap (Kelly 0.10%) are
  agreement with Schedule D, not defects. 2026-12-15 reading of the 8,026.
- Schedule D can sum a fund's two share classes (Southern Company). Same reading.
- Asset-category headings ("Common collective trust funds", "Corporate stocks
  (pages 54-164)") are not funds: 91 menus / 520K readers (eval failure
  `waste-management-401k:fundList:published-wrongly`). Owner decision pending:
  relabel vs withdraw.
- A note LABEL (`… measured at NAV`), line 4a's `Repayments are` checkbox and a
  `TYPE count a` description are not holdings; a lone `House | Product` row takes
  its product. Name changes inside the pass move region SCORES (`houseShare`):
  replay them, one flip found (Phillips). accuracy-log 2026-12-25 v222 (A-D).
- A wrapped line can belong to the row ABOVE (`reattachDownWraps`): decide the
  direction per RUN of rows, never per row — a per-row rule re-paired names one
  row off and merged half-moved vintages. accuracy-log 2026-12-27 v224.
- OCR re-rolls: a forced re-parse (`ONLY_ACKS_4I`) restores degraded acks. CLAUDE.md gotchas.
- Prior-year fallback lists are disclosed but can be two years old (Meta). Owner
  decision pending.

## Rejected Edits (must not be re-introduced)

- Retyping a shipped predicate into a harness instead of slicing it — gave the
  opposite attribution once. CLAUDE.md "SLICE a shipped predicate".
- A whole-name class reader for comparables: refused correct funds
  ("JPMorgan Investor Conservative Growth"). Residue reading kept. accuracy-log 2026-12-15.
- A "registry series does not name its registrant" rule: refused Nuveen /
  PGIM / Loomis under legacy registrants. Descriptor-led rule kept. Same entry.
- A loose trustee-name test: renamed "… Trust Company Stable Value Fund" to a
  contract number. Whole-name test kept. accuracy-log 2026-12-15.
- Extractor fee bound looser than the checker's (5 vs 3): two fees sank a
  night's sourcing. accuracy-log 2026-12-15.
