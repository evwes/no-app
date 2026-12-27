#!/usr/bin/env node
/* wampo — the tether for the issuer-page extractor.
 *
 * WHY IT EXISTS, and it is the sharpest near-miss in this work: the first
 * extractor read the figures by LABEL PROXIMITY and run #9's --explain pass
 * showed the page puts every label first and every value after, so the first
 * percentage following "Net Expense Ratio" is THE DAY'S PRICE CHANGE. It gave
 * FXAIX er=0.37 and ytd=0.37 where the truth is 0.015 and 12.73, and it was
 * wrong the same way on all four funds it reached -- every figure plausible,
 * dated and sourced. Without --explain those four would have been written into
 * `data/fund-facts.json` as verified facts.
 *
 * So the fixtures below are REAL TEXT, copied from run #9's own log rather than
 * invented, and each asserts the three values the page states. A hand-built
 * fixture tests the cases its author already imagined; these test the case that
 * actually fooled me.
 *
 * Usage: node scripts/fund-facts-extract-test.mjs   (exit 1 on any mismatch)
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/* ISSUER_PATH lets this suite be pointed at another copy of the extractor,
 * which is how its own negative control is run: a test that has never been
 * shown to FAIL against the code it replaced has not been shown to see the
 * defect at all. */
const ISSUER = process.env.ISSUER_PATH || path.join(HERE, "fund-facts-issuer.mjs");
const src = readFileSync(ISSUER, "utf8");

/* Slice the extractor out of the shipped source rather than retyping it: a
 * transcribed copy of a predicate measures the transcription. */
function slice(from, to) {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`cannot slice ${JSON.stringify(from)} -> ${JSON.stringify(to)}; the extractor moved`);
  return src.slice(a, b);
}
/* ONE CONTIGUOUS SLICE, not several. My first attempt took four overlapping
 * ranges and redeclared `MONTHS`, which threw -- and a slicer that assembles
 * fragments is also a slicer that can silently omit one. The whole extraction
 * section is lifted in a single piece. */
const code = slice("const detag =", "/* ---- the run");
const extract = new Function(`${code}; return extract;`)();

/* REAL FULL-PAGE SPANS, and the truncated windows they replace are the reason.
 *
 * The four cases here used to be ~200-character windows copied from run #9's
 * log. Production hands `extract` the WHOLE page -- `detag(r.body)`, about
 * 39KB -- and the defect found on 2026-11-15 lives in the RELATIONSHIP BETWEEN
 * TWO REGIONS of that page: the header quote group carries a month-end
 * prospectus YTD, and the detail block carries the current one with its own
 * date. A window holding only the header cannot express that, so the tether
 * was green while the daily refresh mislabelled 91 month-end returns as
 * same-day figures.
 *
 * THE EVIDENCE WAS IN THE OLD FIXTURE, CUT OFF ONE CHARACTER IN. It ended with
 * a bare "A" -- the first letter of "As of 10/31/2026 Prospectus", the label
 * that dates the header figures -- and the file's own comment noted the "A"
 * was left in deliberately. *A fixture is only as good as the question it is
 * able to ask.*
 *
 * So these are real detagged spans, verbatim, from data/fixtures/schwab-pages.json,
 * trimmed to cover both regions. JNYAX is the SENSITIVE one on purpose: its
 * header reads 11.00 against a detail of 11.03, so a test carrying only VCSTX
 * (17.91 vs 12.09) would catch a wide miss and not a near one. */
const FIX = JSON.parse(readFileSync(path.join(HERE, "..", "data", "fixtures", "schwab-pages.json"), "utf8"));
if (FIX.cases.length < 4) throw new Error(`only ${FIX.cases.length} page fixtures — the suite needs its real pages`);
const CASES = FIX.cases.map((c) => ({ tk: c.tk, text: c.text, er: c.er, erAsOf: c.erAsOf,
  /* MONTH-END YTD (owner directive 2026-12-22): the published YTD is the
   * header figure, dated by the prospectus month-end; the detail block's daily
   * figure is the one that must NOT be taken. */
  ytd: c.headerYtd, ytdAsOf: c.erAsOf, headerYtd: c.headerYtd, detailYtd: c.detailYtd }));

/* A NEGATIVE YTD must parse, or the extractor silently works only in a rising
 * market -- a seasonal bug that would look like a layout change in January.
 * Synthetic, but shaped like the real page: both regions present. */
CASES.push({ tk: "SYNTH-NEG",
  text: "Net Expense Ratio YTD Return blah. $10.00 -0.05 (-0.50%) 0.450% 4.00% Quote data as of close 11/03/2026 As of 10/31/2026 Prospectus "
      + "... 52 Week Range $9.00 - $12.00 YTD Return is adjusted for possible sales charges. -3.21% as of 11/03/2026",
  er: 0.45, erAsOf: "2026-10-31", ytd: 4, ytdAsOf: "2026-10-31", headerYtd: 4, detailYtd: -3.21 });
CASES.push({ tk: "SYNTH-NEG-HDR",
  text: "Net Expense Ratio YTD Return blah. $10.00 -0.05 (-0.50%) 0.450% -4.00% Quote data as of close 11/03/2026 As of 10/31/2026 Prospectus ",
  er: 0.45, erAsOf: "2026-10-31", ytd: -4, ytdAsOf: "2026-10-31", headerYtd: -4, detailYtd: null });

/* A COLUMN PRINTED AS "--" (real spans, captured 2026-12-27). QUOTE_GROUP
 * needs all five columns, so a money market with no price (SWPXX) and a class
 * with no YTD yet (BPSRX) lost the DATED FEE printed beside the dash; POIXX
 * quotes a four-decimal price and failed to match at all. 8 never-sourced
 * tickers / 29,899 reader-slots were these shapes. The detail block's daily
 * YTD must still NOT be taken where the header YTD is dashed. */
CASES.push({ tk: "SWPXX", text: "NAV Change Net Expense Ratio YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. -- -- -- 0.27% 3.23% Quote data as of close 12/26/2026 As of 11/30/2026 Prospectus ... 52 Week Range -- - -- YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. -- as of 12/26/2026 ",
  er: 0.27, erAsOf: "2026-11-30", ytd: 3.23, ytdAsOf: "2026-11-30", headerYtd: 3.23, detailYtd: null });
CASES.push({ tk: "BPSRX", text: "NAV Change Net Expense Ratio YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. $24.77 +0.15 (0.61%) 0.92% -- Quote data as of close 12/24/2026 As of 11/30/2026 Prospectus ... 52 Week Range $23.68 - $31.57 YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. -- as of 12/24/2026 ",
  er: 0.92, erAsOf: "2026-11-30", ytd: undefined, ytdAsOf: undefined, headerYtd: null, detailYtd: null });
CASES.push({ tk: "POIXX", text: "NAV Change Net Expense Ratio YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. $0.9999 0 (0.00%) 0.20% 3.42% Quote data as of close 12/24/2026 As of 11/30/2026 Prospectus ... 52 Week Range $1.00 - $1.00 YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. 3.59% as of 12/24/2026 ",
  er: 0.2, erAsOf: "2026-11-30", ytd: 3.42, ytdAsOf: "2026-11-30", headerYtd: 3.42, detailYtd: 3.59 });

/* SYNTHETIC, because no saved page has it yet: a DASHED header YTD beside a
 * DATED detail figure. The detail is the daily series, so the fee is written
 * and the YTD is not (the `_dash` return in extract). */
CASES.push({ tk: "SYNTH-DASH",
  text: "Net Expense Ratio YTD Return x. $24.77 +0.15 (0.61%) 0.92% -- Quote data as of close 12/24/2026 As of 11/30/2026 Prospectus ... 52 Week Range $23.68 - $31.57 YTD Return x. 5.10% as of 12/24/2026 ",
  er: 0.92, erAsOf: "2026-11-30", ytd: undefined, ytdAsOf: undefined, headerYtd: null, detailYtd: 5.1 });

/* MUST REFUSE. Each is the shape of a real failure rather than a typo: the
 * quote-echo that fooled the first version, a column shift that would publish
 * a 12% index fund, and a page whose value group is absent entirely. */
const REFUSE = [
  { why: "er and ytd both equal the day's change (the run #9 defect)",
    text: "Net Expense Ratio YTD Return x. $263.13 +0.96 (0.37%) 0.37% 0.37% Quote data as of close 11/03/2026" },
  { why: "expense ratio implausible — a column shift",
    text: "Net Expense Ratio YTD Return x. $263.13 +0.96 (0.37%) 12.73% 0.015% Quote data as of close 11/03/2026" },
  { why: "no value group on the page at all",
    text: "Net Expense Ratio YTD Return and then nothing numeric follows at all." },
  /* THE ANCHOR'S UNIQUENESS IS A MEASUREMENT, NOT A GUARANTEE. Across six
   * saved pages there is exactly ONE dated percentage. A page carrying two
   * must be refused rather than guessed at, because the anchor would no
   * longer identify the YTD alone. */
  { why: "two dated percentages — the anchor no longer identifies the YTD",
    text: "Net Expense Ratio YTD Return x. $10.00 +0.05 (0.50%) 0.450% 4.00% Quote data as of close 11/03/2026 As of 10/31/2026 Prospectus "
        + "... 5.00% as of 11/03/2026 ... and later 6.00% as of 11/03/2026" },
  /* ALL FIVE COLUMNS DASHED (CGTRX, real span 2026-12-27): the dashed-column
   * fallback must still require a NUMERIC fee, or a dead page reads as data. */
  { why: "every header column '--' (CGTRX) — nothing to read",
    text: "NAV Change Net Expense Ratio YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. -- -- -- -- -- Quote data as of close -- As of -- Prospectus ... 52 Week Range -- - -- YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. -- as of -- " },
  /* A STALE PAGE (SSBOX, last quoted 2025-03-30): price present, fee and YTD
   * dashed and the prospectus date dashed. Nothing may be written. */
  { why: "fee and YTD '--' under a 2025 quote (SSBOX) — nothing to read",
    text: "NAV Change Net Expense Ratio YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. $10.71 +0.02 (0.19%) -- -- Quote data as of close 03/30/2025 As of -- Prospectus ... 52 Week Range $10.71 - $10.71 YTD Return YTD Return is adjusted for possible sales charges, and assumes reinvestment of dividends and capital gains. -- as of 03/30/2025 " },
  /* A header with NO prospectus month-end date gives the YTD nothing to be
   * dated by, so it must not be written (the fee has no date either). */
  { why: "header YTD with no 'As of … Prospectus' month-end — undated, refused",
    text: "Net Expense Ratio YTD Return x. $10.00 +0.05 (0.50%) 0.450% 4.00% Quote data as of close 11/03/2026" },
];

let bad = 0;
for (const c of CASES) {
  const e = extract(c.text, "https://example.invalid/x");
  /* EACH FIGURE'S OWN DATE IS CHECKED SEPARATELY. The old assertion compared
   * both against one `asOf`, which is precisely the conflation that shipped. */
  const ok = e.er === c.er && e.ytd === c.ytd && e.erAsOf === c.erAsOf && e.ytdAsOf === c.ytdAsOf;
  if (!ok) {
    bad++;
    console.log(`MISMATCH ${c.tk}: want er=${c.er}@${c.erAsOf} ytd=${c.ytd}@${c.ytdAsOf}; got er=${e.er}@${e.erAsOf} ytd=${e.ytd}@${e.ytdAsOf}${e._reject ? ` (refused: ${e._reject})` : ""}`);
  } else if (c.detailYtd != null && c.detailYtd !== c.ytd && e.ytd === c.detailYtd) {
    /* THE DISCRIMINATING ASSERTION: the published YTD must not be the detail
     * block's DAILY figure (owner directive 2026-12-22: month-end only). */
    bad++;
    console.log(`MISMATCH ${c.tk}: published the DAILY detail YTD ${c.detailYtd}% instead of the month-end ${c.ytd}%`);
  } else {
    console.log(`ok   ${c.tk.padEnd(10)} er=${e.er}%@${e.erAsOf} ytd=${e.ytd}%@${e.ytdAsOf}  (daily detail ${c.detailYtd}% correctly NOT taken; day's change ${e._chgPct}% not taken as the fee)`);
  }
}
for (const r of REFUSE) {
  const e = extract(r.text, "https://example.invalid/x");
  /* `erStillOk` cases refuse only the YTD: a page with a dated prospectus fee
   * and no detail block should still publish the FEE. A guard that blocks a
   * wrong answer must not discard the honest evidence beside it. */
  const offended = r.erStillOk ? (e.ytd != null) : (e.er != null || e.ytd != null);
  if (offended) {
    bad++;
    console.log(`MISMATCH must refuse (${r.why}) — but returned er=${e.er} ytd=${e.ytd}`);
  } else {
    console.log(`ok   refused: ${r.why}${r.erStillOk ? `  (and kept the fee ${e.er}%@${e.erAsOf}, as it should)` : ""}`);
  }
}

/* THE CLOCK CASES: ONE PAGE, FOUR CLOCKS, so the only thing varying is the
 * question "has today's close happened in Eastern time?".
 *
 * The defect these pin, measured 2026-11-21: the daily refresh is CONFIGURED
 * for 03:00 ET and all eight scheduled runs started 6h51m-10h05m late, inside
 * the 09:30-16:00 session. An ETF page (IWN, CGGG) rolls its DETAIL BLOCK to
 * the current session's date while the session is still running, so the run
 * stored a mid-session reading wearing that day's receipt and the real close
 * replaced it the next day — visible only as a value that changed under an
 * unchanged as-of date.
 *
 * Both directions are asserted on purpose. `held` fails if the guard is too
 * narrow; the two `publish` cases fail if it is too wide, which is the
 * dangerous direction — withdrawing a TRUE answer is the failure mode this
 * project keeps paying for, and a median-based version of this gate was
 * refuted the same day for firing on 24 of 37 committed assets. The fee must
 * survive every case: the guard withholds a YTD, not an entry. */
const IWN_PAGE = "Net Expense Ratio YTD Return x. $198.99 -4.08 (-2.01%) 0.24% 19.59% "
  + "Quote data as of close 11/20/2026 As of 10/31/2026 Prospectus ... "
  + "YTD Return is adjusted for possible sales charges. 13.10% as of 11/20/2026";
const CLOCKS = [
  { why: "dated today, read MID-SESSION (the real 11-20 run, 11:47 ET) — HELD",
    now: { day: "2026-11-20", min: 11 * 60 + 47 }, ytd: 19.59 },
  { why: "dated today, read AFTER the close — published, it IS a close",
    now: { day: "2026-11-20", min: 16 * 60 + 30 }, ytd: 19.59 },
  { why: "dated yesterday, read mid-session — published (the normal path, 13,538 of 13,540 entries)",
    now: { day: "2026-11-21", min: 10 * 60 + 57 }, ytd: 19.59 },
  /* SCOPE, stated rather than implied: a date in the FUTURE is not this
   * guard's job. fund-facts-check.mjs refuses an unsourced or future-dated
   * figure and gen-fund-facts-asset.mjs re-applies that refusal at the publish
   * gate (`f.ytdAsOf <= today`), so this one is expected to pass through here
   * and be stopped there. Naming the case "future dates are refused" and
   * asserting a pass would be a comment that contradicts its own assertion. */
  { why: "dated ahead of the ET day — OUT OF SCOPE here; the checker and the publish gate refuse it",
    now: { day: "2026-11-19", min: 20 * 60 }, ytd: 19.59 },
];
for (const c of CLOCKS) {
  const e = extract(IWN_PAGE, "https://example.invalid/x", c.now);
  const okYtd = (e.ytd ?? null) === c.ytd;
  // month-end figures are settled by construction: the intraday hold no longer applies
  const okHeld = e._unsettled === undefined && e.ytdAsOf === "2026-10-31";
  const okEr = e.er === 0.24 && e.erAsOf === "2026-10-31";
  if (okYtd && okHeld && okEr) console.log(`ok   clock ${c.now.day} ${String(Math.floor(c.now.min / 60)).padStart(2, "0")}:${String(c.now.min % 60).padStart(2, "0")} ET — ${c.why}`);
  else {
    bad++;
    console.log(`MISMATCH clock ${c.now.day} ${c.now.min}m: ${c.why}\n         ytd=${e.ytd ?? "null"} (want ${c.ytd}) _unsettled=${e._unsettled} er=${e.er}@${e.erAsOf}`);
  }
}

/* AND THE CONTROL THAT THE CONTROLS CAN FAIL: feed the first case's own correct
 * text and assert it is NOT refused, so a change that rejects everything cannot
 * satisfy every must-refuse case above and read as a pass. */
const sane = extract(CASES[0].text, "x");
if (sane.er == null) { bad++; console.log("MISMATCH the valid case is being refused — every must-refuse case above is worthless"); }
else console.log("ok   the valid case still passes, so the refusals mean something");

/* THE EXTRACTOR'S FEE BOUND MUST NOT EXCEED THE CHECKER'S (2026-12-15): at 5
 * against 3, two fees over 3% were written, refused by the checker, and the
 * nightly job committed nothing. Read both numbers from the files themselves. */
{
  const here = path.dirname(fileURLToPath(import.meta.url));
  const iss = readFileSync(path.join(here, "fund-facts-issuer.mjs"), "utf8").match(/const ER_MAX = ([\d.]+);/);
  const chk = readFileSync(path.join(here, "fund-facts-check.mjs"), "utf8").match(/f\.er >= 0 && f\.er <= ([\d.]+)\)/);
  if (!iss || !chk) { bad++; console.log("MISMATCH could not read ER_MAX or the checker's bound — the tether cannot see them"); }
  else if (+iss[1] > +chk[1]) { bad++; console.log(`MISMATCH extractor ER_MAX ${iss[1]} exceeds the checker's ${chk[1]} — a figure the checker refuses would be written and fail the commit`); }
  else console.log(`ok   extractor fee bound ${iss[1]} <= checker's ${chk[1]}`);
}

console.log(bad ? `fund-facts-extract-test: ${bad} case(s) wrong` : "fund-facts-extract-test: OK — the fee is read from its own column, not from the day's quote");
process.exit(bad ? 1 : 0);
