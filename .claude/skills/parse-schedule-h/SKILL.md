---
name: parse-schedule-h
description: The rules wampo uses to turn a full-form filing's Schedule H line 4i schedule of assets into a published fund list — table extraction (multi-page, OCR, varied headers), reconciliation against Schedule H assets, fund typing, ticker discipline and the Schedule D cross-check. Use before changing parse4i, the confidence band, fund typing or ticker resolution, when a published fund list is wrong, or inside an /improve cycle.
---

# parse-schedule-h — the fund list from line 4i

**Read `.claude/learnings.md` first.** These rules are code; this file says where.

## Where it runs

- `parse4i(text, assetsEOY, sponsorName, codes)` in `scripts/lib-4i.mjs`,
  called by `scripts/fetch-4i.mjs` on `pdftotext -layout` output (OCR fallback
  for scanned or cipher-font pages: pdftoppm 200dpi, one page per call,
  tesseract, cached by `OCR_VERSION`).
- **Publish band**: `isConfident(parsed)` in `fetch-4i.mjs` — ≥3 rows, ratio to
  Schedule H year-end assets in 0.45–1.6, and ≥5 rows or 0.7–1.3; never a
  statement-vocabulary parse (`stmt`) or a trust pointer (`trustPtr`). Outside it
  the list is **withheld**, never shown "with a caveat".
- `scripts/merge-4i.mjs` re-types rows against Schedule D (collective trusts by
  exact value), stamps Schedule D unit classes (`sdc`) and names (`sdName`).
- The page (`app.js` `renderRow`) decides type, ticker, fee and name per row.

## Extraction traps (all handled; keep their specimens green)

- Leading `*` = party-in-interest, not a footnote; trailing `**` (>5%) stripped.
- "(thousands)" scaling only when the region says so.
- Multi-page heading clusters merge; section headers must not glue into names.
- `Current Value | Shares Par` → sharesLast; `COST | MARKET | UNREALIZED` →
  gainLast (else every value is the gain).
- Trustee statements: a class summary page beats thousands of security pages.
- Subtotals (`subtotalIndices`, `namedSubtotals`), loan rows, forfeiture and
  date-header rows are not holdings.

## Reconciliation and the Schedule D cross-check

- The sum is judged against **Schedule H year-end assets**; a prior-year
  fallback discloses its year on the page.
- Schedule D Part I lists every collective trust (C) and pooled account (P) with
  the plan's dollar interest. Measured 2026-12-15: 78% of those lines match a 4i
  row to the dollar. **Not a defect:** 4i rounded to $1,000 (Amazon, Costco), a
  uniform % gap (Kelly, 0.10%), Schedule D summing two classes of one fund
  (Southern Company). **A defect:** a 4i list of asset-category headings
  (Waste Management, NRECA, GM, Cummins — 91 menus / 520K readers).

## Typing and tickers

- Types: Mutual fund, Collective trust, Pooled/Separate account, Company stock,
  Brokerage window, Cash / short-term, Stable value / GIC, Managed account.
- A collective trust has no public ticker. An asterisk marks a **comparable**
  (decision #2): symbol only, **no fee**, and only where the filing states no
  class (`lib-comparable-guard.mjs` refuses a different stated class, a
  descriptor-only registry series, and AF Growth Portfolio for "Growth Fund").
- A stated class wins (`statedInstitutionalFix`: Vanguard Admiral→Institutional,
  Dodge & Cox I→X): correct the symbol, withdraw the fee until sourced.
- Fees, YTDs and tickers come only from `data/fund-facts.json` (sourced, dated)
  or are labelled "est.".

## Known gaps (from the eval)

- Waste Management: category totals ("Common collective trust funds" $3.2B,
  "Mutual funds") plus an address row pass `isConfident` and publish.

## Before shipping a change here

Pin the filing in `.claude/eval/golden_set.json`, run
`node .claude/eval/run_eval.mjs`, `node scripts/parser-gate.mjs` and
`node scripts/diff-lineups.mjs`; a parser change needs a `PARSER_VERSION` bump
and a pre-registered re-parse.
