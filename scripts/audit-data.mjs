/* wampo — post-merge data sanity audit.
 * Filings are internally redundant (participant counts appear three ways,
 * schedule sums must match Schedule H, contribution averages are bounded by
 * law). Every production bug so far — 6g(2) typos, gain-columns-as-values,
 * doubled summary pages — was visible as a violated identity long before a
 * human noticed it on the site. This prints violations after each merge so
 * the run log surfaces them. Informational: it never fails the build. */
import { readFileSync, writeFileSync, appendFileSync, readdirSync } from "fs";
import { JUNK_NAME_RE, isGenericTypeName, NOT_FUND_SHAPED, PARSER_VERSION, mergedNameShape, AE_NOT_DEFAULT, ROTH_DEF_PRE } from "./lib-4i.mjs";
/* the canonical "may this quote be published under a MATCH heading?" test.
 * Imported rather than reimplemented: this rule living in two places is what
 * printed "Match formula, as filed" over 615 static pages, 269 of them over a
 * sentence with no number in it. The trail must ask the same question the page
 * asks or its number describes nothing a reader sees. */
import { matchQuoteOk } from "./lib-quote.mjs";
import vm from "node:vm";
import { cleanFiledName } from "./lib-disclose.mjs";
/* the SHIPPED leading-symbol rule, for `ticker-conflict`'s corroboration step.
 * Imported rather than reproduced: a check that re-implements the resolver it
 * polices is how this very check once published 65% false findings. */
import { buildIndex, resolveFiledTicker, resolveTrailingFiledTicker } from "./match-sec-tickers.mjs";
/* THE FILING'S OWN TICKER IS A CHECK WE HAVE NEVER RUN. Some 4i schedules state
 * the symbol in the holding name — "VITSX - Vanguard Total Stock Market Index
 * Inst.", "T. Rowe Price Retirement 2050 Fund (TRJLX)". Where fund-er.js also
 * resolves that row and the two DISAGREE, one of them is wrong and the filing
 * is the primary source. Measured on the v188 store: 64 rows / 34 plans /
 * 383,085 participants disagree, and the readable ones are share-class
 * mismatches where the FILING is right — VITSX (Institutional) published as
 * VTSAX (Admiral), MEIJX (R4) published as MEIKX (R6), which is this record's
 * own long-standing MFS Value defect caught automatically for the first time.
 *
 * SCOPED ON PURPOSE. A fundTickerInfo sweep over all 1.7M published rows runs
 * for more than ten minutes — measured, not guessed — and this audit runs in
 * the merge job on every single run. Only rows whose NAME STATES a symbol can
 * conflict, which is ~3,100 rows.
 *
 * COST, measured rather than asserted: the audit goes 44s -> 55s, so this adds
 * about 11 seconds. The first draft of this comment said "costs nothing",
 * which was a guess dressed as a measurement; timing HEAD against the change
 * is what replaced it. (And the first attempt at THAT returned 0s, because
 * Node would not load the copy under a `.headtmp` extension — an implausible
 * number reporting on the harness, for the sixth time in this session.) */
const FILED_TK = /^([A-Z]{4}X)\b\s*[-–—:]?\s+(?=\S)|\(([A-Z]{4}X)\)/;
/* AND AN ALL-CAPS FIVE-LETTER TOKEN ENDING IN X IS NOT NECESSARILY A SYMBOL.
 * `IMPAX US SUSTAINABLE ECONOMY INST` leads with the HOUSE's own name, and
 * `Vanguard Small Cap Index Admiral(VXMAX)` and `Fidelity 500 Index Fund
 * (FXALX)` print a string the SEC registers to nobody — the filer's typo for
 * VSMAX and FXAIX, which is what we already publish. MEASURED on the v196
 * store: of the check's findings 4 extract an unregistered token and in all
 * four OUR answer is the right one, so there was nothing to contradict; across
 * every row FILED_TK matches (3,152) 224 (7.11%) extract one.
 *
 * This is v528's own discovery one level up — that rule found `INDEX` to be a
 * registered ticker (CYBER HORNET S&P 500) and answered it with CORROBORATION
 * conditions, which is why `ftk` is safe and this bare extraction is not. Note
 * the registry is therefore NOT a general answer to that trap: INDEX is in it.
 * It is only an answer to "is this string a symbol at all".
 *
 * FAILS OPEN AND SAYS SO. The gate only ever REMOVES findings, so a missing
 * registry must not silently drop all of them — that is the "an arm that
 * cannot fire is worse than an absent one" trap pointed at a check. */
let REGISTERED_TK = null;
try {
  const secPath = new URL("../sec-funds.json", import.meta.url);
  REGISTERED_TK = new Set(JSON.parse(readFileSync(secPath, "utf8")).funds
    .map((f) => String(f[1] || "").toUpperCase()).filter(Boolean));
  if (!REGISTERED_TK.size) REGISTERED_TK = null;
} catch { REGISTERED_TK = null; }
if (!REGISTERED_TK) console.log("ticker-conflict: sec-funds.json unreadable — the filed-symbol registry gate is OFF for this run");
let __fundTk = null;
const fundTk = (name, type) => {
  if (__fundTk === null) {
    try {
      const c = { console }; vm.createContext(c);
      vm.runInContext(readFileSync("fund-er.js", "utf8") + "\nglobalThis.__t = fundTickerInfo;", c);
      __fundTk = c.__t;
    } catch { __fundTk = false; }
  }
  return __fundTk ? __fundTk(name, type || "") : null;
};

/* ---- THE TWO SUPPRESSIONS ON `ticker-conflict`, 2026-11-08 ----
 *
 * The 2026-11-07 merge log's READ BEFORE MIRRORING block named EIGHT conflicts.
 * All eight filings were opened and read. SIX are this check's own artifacts:
 *
 *  - FIVE take the English word INDEX as the filed symbol. `INDEX` really is a
 *    registered symbol — it belongs to CYBER HORNET TRUST's `CYBER HORNET
 *    S&P 500(R)` — so `REGISTERED_TK` waves it through, and FILED_TK's
 *    LEADING-BARE arm has no corroboration step. The shipped resolver it stands
 *    in for DOES: `resolveFiledTicker` requires the symbol's own registered
 *    entity or series to share a content word with the rest of the name, and
 *    `match-sec-tickers.mjs` says in terms why — "the anchor is load-bearing:
 *    it is what stops a word that merely happens to be a registered symbol
 *    (`INDEX`) being read as one". The check asked the weaker question.
 *  - ONE takes the FIRST of two parentheticals in a WELDED name. I Am
 *    Boundless files `FEDERATED INSTL HIGH YIELD BOND INSTL (FIHBX)` and the
 *    row above it ends `… CLASS (CMTFX)`; the parser welded them, so the row
 *    reads `CLASS (CMTFX) FEDERATED … (FIHBX)`. The page publishes FIHBX —
 *    which is what this row's own name states. The filing contradicts nothing.
 *
 * *AN ERROR CODE IS A PUBLISHED CLAIM, AND SO IS A CHECK.* This check's own
 * comment forty lines down records it publishing 65% false findings once
 * before, and names the cost exactly: a false alarm in a watched metric
 * teaches the operator to skip the line. 6 of 8 is worse than 65%.
 *
 * MEASURED over the whole published+served store before shipping: the current
 * rule reports 8, suppression A drops exactly 5, suppression B exactly 1, and
 * the 2 survivors are the 2 that READ AS GENUINE against their filings —
 * St. Jude's `… Institutional (VBITX)` published as VBTLX (Admiral), and IBEW
 * Local 4's `PIMCO Total Return A (PTTAX)` published as PTTRX. Nothing new is
 * raised. `scripts/ticker-conflict-test.mjs` is the tether and slices this
 * block rather than retyping it.
 *
 * BOTH FAIL OPEN. If the registry index cannot be built, A suppresses NOTHING
 * and says so — an arm that cannot fire is worse than an absent one, and
 * pointed at a check it would silently empty the list. */
const CONFLICT_PARENS = /\(\s*([A-Z]{4}X)\s*\)/g;
let __filedTk = null;
const filedTkCorroborated = (name) => {
  if (__filedTk === null) {
    try {
      const secPath = new URL("../sec-funds.json", import.meta.url);
      const idx = buildIndex(secPath);
      if (!idx || !idx.byTicker || !idx.byTicker.size) throw new Error("empty index");
      __filedTk = (s) => resolveFiledTicker(idx, s);
      __trailIdx = idx;        /* the SAME index; see trailCorroborated below */
    } catch { __filedTk = false; __trailIdx = false; }
    if (__filedTk === false) console.log("ticker-conflict: sec-funds.json index unavailable — the leading-bare corroboration is OFF for this run (no finding is suppressed by it)");
  }
  return __filedTk ? __filedTk(name) : null;
};

/* THE TRAILING-PARENTHETICAL SIBLING, used only to say WHICH SIDE a conflict
 * is on. It deliberately builds NO index of its own: `ticker-conflict-test`
 * slices this region and evaluates it with `new Function`, replacing the ONE
 * `new URL("../sec-funds.json", import.meta.url)` occurrence — and
 * `String.replace` with a string replacement takes only the FIRST, so a second
 * build here breaks the tether with `Cannot use 'import.meta' outside a
 * module`. It did, on the first attempt. So this piggybacks on the lazy build
 * above and shares its FAIL-OPEN contract: no index means null, which makes a
 * conflict read as "the filed symbol is wrong" and is announced there. */
let __trailIdx = null;
const trailCorroborated = (name, iss) => {
  if (__trailIdx === null) filedTkCorroborated("");    /* forces the one build */
  return __trailIdx ? resolveTrailingFiledTicker(__trailIdx, name, iss || "") : null;
};

/* the guard pair, kept as ONE named function so the tether can slice it and so
 * the two conditions cannot drift apart in two call sites */
const conflictSuppressed = (nm, leadBare, filed, gotTk) => {
  if (leadBare) {
    const corro = filedTkCorroborated(nm);
    /* `null` from an UNAVAILABLE index must not suppress; only a built index
     * that disagrees may. `filedTkCorroborated` returns null in both cases, so
     * ask the availability flag directly. */
    if (__filedTk && corro !== filed) return "uncorroborated-lead";
  }
  CONFLICT_PARENS.lastIndex = 0;
  let p;
  while ((p = CONFLICT_PARENS.exec(nm))) if (p[1] === gotTk) return "row-names-our-own-symbol";
  return null;
};

const d = JSON.parse(readFileSync("plans-all.json", "utf8"));
const F = d.fields; const ix = Object.fromEntries(F.map((f, i) => [f, i]));
const g = (r, f) => r[ix[f]];

const findings = { high: [], warn: [] };
const flag = (sev, rule, msg) => findings[sev].push(`[${rule}] ${msg}`);
// extra fields for the accuracy trail, filled in by later blocks. Kept
// separate so a skipped block simply omits its fields instead of throwing.
const auditCoverage = {};

/* LINE 5 CONTRADICTED BY THE SAME FILING — added 2026-09-30 after a
 * participant-weighted draw landed on Iti Intermodal (363206648|001), whose
 * filing reports 294,352 total participants at the beginning of the plan year
 * against 328 ACTIVE participants at that same instant (line 6a(1)), 401 at
 * year end and 338 with account balances, on $8,709,186 of assets. Read in the
 * PDF, not inferred: our ingest is faithful and the filer's keystroke is wrong.
 *
 * This matters past one plan because `participants` is line 5 whenever line 5
 * is >= 100, it is the headline count on the plan's page, and it is what EVERY
 * participant-weighted figure this project publishes is weighted by -- including
 * the random draw that found it, which spent one of two slots on this plan.
 * 390 plans carry a headline count above ten times every other participant field
 * on the same filing, 768,216 participants in total where their own fields imply
 * about 12,957.
 *
 * ONE aggregate line, not 390: the existing per-plan `counts` check compares
 * balances against the END-of-year total and so cannot see this at all, and 390
 * separate WARNs would drown a trail that carries four baseline HIGHs. The test
 * finds a CONTRADICTION and does not say which side is wrong -- line 6a(1) is
 * the same-instant witness that would settle it and prep does not ingest it,
 * which is the concrete next step. */
let boyContra = 0, boyContraPpl = 0, boyContraPlaus = 0;
const boyContraWorst = [];
/* the same contradiction split by WHICH side of the plan year is wrong, which
 * only line 6a(1) / 5d(1) can say, and by whether the plan simply wound down */
let boyWind = 0, boyLine5 = 0, boyLine5Ppl = 0, boyEoy = 0, boyEoyPpl = 0, boyUnsettled = 0, boyNoWitness = 0;
const boyEoyWorst = [];
let statTotal = 0;
for (const r of d.plans) {
  statTotal++;
  const name = `${g(r, "sponsorName")} (${g(r, "ein")}|${g(r, "pn")})`;
  // compare like with like: line 6g(2) (with balances) and the assets are
  // END-of-year, so the denominator must be the end-of-year headcount too.
  // Against line 5 (BOY) every growing plan looked like a filer error —
  // that mismatch is what most [counts] warnings were.
  const pt = g(r, "partEOY") || g(r, "participants") || 0, pb = g(r, "partBalances") || 0;
  const a = g(r, "assetsEOY") || 0, boy = g(r, "assetsBOY") || 0;
  const defer = g(r, "contribParticipant") || 0, er = g(r, "contribEmployer") || 0;
  const act = g(r, "activeParticipants") || 0;

  // average balance: flag when BOTH candidate denominators give an absurd
  // figure, or the site's chosen denominator still crosses $5M (Cravath-class
  // legit plans top out under $3M)
  if (a && pt) {
    const balCnt = pb && pb >= pt * 0.05 && (pb >= pt * 0.5 || a / pb <= 1e6) ? pb : pt;
    const avg = a / balCnt;
    if (avg > 5e6) flag("high", "avg-balance", `${name}: $${(avg / 1e6).toFixed(1)}M avg (assets ${(a / 1e6).toFixed(0)}M / ${balCnt})`);
    else if (avg > 2.5e6) flag("warn", "avg-balance", `${name}: $${(avg / 1e6).toFixed(1)}M avg — verify against the filing`);
  }
  // participant-count identities from the form itself
  if (pb > pt * 1.25 && pt >= 100) flag("warn", "counts", `${name}: ${pb} with balances vs ${pt} total participants`);
  // per-active-participant contributions are bounded by IRC 415(c)/402(g);
  // an average above the annual additions limit means a units or column bug
  if (act >= 100 && defer / act > 80000) flag("high", "contrib", `${name}: avg deferral $${Math.round(defer / act / 1000)}K/active exceeds the legal limit`);
  if (act >= 100 && er / act > 120000) flag("warn", "contrib", `${name}: avg employer contribution $${Math.round(er / act / 1000)}K/active`);
  // year-over-year swings beyond market plausibility (mergers excepted — warn only)
  if (boy > 1e7 && a > boy * 4) flag("warn", "yoy", `${name}: assets grew ${(a / boy).toFixed(1)}x in one year`);
  // line 5 against every other participant field on the same filing
  {
    const head = g(r, "participants") || 0;
    const eoy = g(r, "partEOY") || 0;
    const other = Math.max(act, eoy, pb);
    /* A PLAN THAT TERMINATED MID-YEAR REPORTS THIS HONESTLY, and 219 of the 390
     * this check first flagged are exactly that: the opening count is large, the
     * closing count is tiny, and the money left with the people. SVB Financial
     * files 7,926 -> 3 against $1.19B -> $2.2M. An assets COLLAPSE is the
     * witness that tells a wind-down from a keystroke, so those are counted
     * separately and never reported as a contradiction. */
    const collapsed = boy > 0 && a <= boy * 0.25;
    if (head && other && head > other * 10) {
      boyContra++; boyContraPpl += head; boyContraPlaus += other;
      boyContraWorst.push([head, `${name} ${head} vs ${other}`]);
      if (collapsed) boyWind++;
      else {
        /* LINE 6a(1) IS THE ONLY COUNT TAKEN AT THE SAME INSTANT AS LINE 5, so
         * it is the only field that can say which of the two is the typo — and
         * it answers in BOTH directions. Iti Intermodal files line 5 = 294,352
         * with 6a(1) = 328, convicting line 5. Sun Pharmaceutical files line 5 =
         * 2,439 with 6a(1) = 1,477, EXONERATING line 5 and convicting its line
         * 6d of 71 — which is the number `parts` publishes, so that plan's page
         * shows 71 participants against $308,559,232. One field, two opposite
         * verdicts. Absent the column every row reads 0 and every plan lands in
         * `unsettled`, which is the honest answer rather than a guess. */
        const abo = g(r, "activeBOY") || 0;
        if (!abo) boyNoWitness++;
        else if (abo * 10 < head) { boyLine5++; boyLine5Ppl += head; }
        else if (abo > other * 10) {
          boyEoy++; boyEoyPpl += head;
          boyEoyWorst.push([a, `${name} publishes ${eoy || other} where line 5 says ${head} and line 6a(1) says ${abo}`]);
        } else boyUnsettled++;
      }
    }
  }
}
boyContraWorst.sort((x, y) => y[0] - x[0]);
boyEoyWorst.sort((x, y) => y[0] - x[0]);
if (boyContra)
  flag("warn", "boy-count-contradicted", `${boyContra} plans report a beginning-of-year participant total above 10x every other participant field on the same filing — ${boyContraPpl.toLocaleString()} participants weighted into every published figure where their own fields imply about ${boyContraPlaus.toLocaleString()}. Of those ${boyWind} are plans that WOUND DOWN (assets collapsed to a quarter or less, so the opening count is honest and the filing is correct), leaving ${boyContra - boyWind} real contradictions: line 6a(1) convicts LINE 5 on ${boyLine5} (${boyLine5Ppl.toLocaleString()} ppl), convicts the END-of-year subtotal on ${boyEoy} (${boyEoyPpl.toLocaleString()} ppl, and that subtotal is what the site publishes), ${boyUnsettled} are unsettled by it and ${boyNoWitness} have no 6a(1) filed at all. Worst: ${boyContraWorst.slice(0, 3).map((x) => x[1]).join("; ")} (docs/accuracy-log.md 2026-09-30)`);
if (boyEoy)
  flag("warn", "eoy-count-contradicted", `${boyEoy} plans PUBLISH an end-of-year participant subtotal that their own line 5 and line 6a(1) both contradict, with no assets collapse to explain it — the filer completed line 6a(2) and left 6b and 6c blank, and \`parts\` prefers that subtotal unconditionally: ${boyEoyWorst.slice(0, 3).map((x) => x[1]).join("; ")}`);

// lineup shards: sums vs Schedule H, single-holding dominance
const byAck = new Map(d.plans.map((r) => [g(r, "ack"), r]));
const entriesByAckCov = {};
let entries = 0, confident = 0;
for (let i = 0; i < 64; i++) {
  let sh;
  try { sh = JSON.parse(readFileSync(`data/lineups/${String(i).padStart(2, "0")}.json`, "utf8")); } catch { continue; }
  for (const [ack, e] of Object.entries(sh)) {
    entries++;
    entriesByAckCov[ack] = e;
    if (!e.confident || !e.funds || !e.funds.length) continue;
    confident++;
    const row = byAck.get(ack);
    const schH = row ? g(row, "assetsEOY") : 0;
    const sum = e.funds.reduce((x, f) => x + (f.value || 0), 0);
    // full ack, not the 14-char timestamp — three different filings can
    // share one submission timestamp and the truncated label sent an
    // investigation to the wrong plan (Ross School, 2026-08-11)
    const label = row ? `${g(row, "sponsorName")} ${ack}` : ack;
    // a confident lineup whose sum strays far from Schedule H usually means a
    // wrong value column, a doubled summary page, or (thousands) mis-scaling
    //
    // DEAD ON THE HIGH SIDE, AND THAT IS WHY 471 PLANS GOT PAST IT (2026-09-15).
    // `isConfident` in fetch-4i accepts only `ratio < 1.6`, so no entry that
    // reaches this line can ever satisfy `sum > schH * 1.6`. The bound was
    // copied from the parser's own guard, which makes the check a restatement
    // of the acceptance rule rather than an independent witness of it. The low
    // side still fires (the parser floor is 0.45, this trips at 0.25 — also
    // narrower than the guard, but not identically so).
    // The aggregate OVERSHOOT check below is the real one; this stays only for
    // the low side and for any future entry written by a different path.
    if (schH > 1e7 && (sum > schH * 1.6 || sum < schH * 0.25))
      flag("warn", "lineup-sum", `${label}: funds sum $${(sum / 1e6).toFixed(0)}M vs Sch H $${(schH / 1e6).toFixed(0)}M`);
    if (schH > 1e7 && e.funds[0] && e.funds[0].value > schH * 1.5)
      flag("high", "lineup-row", `${label}: top holding $${(e.funds[0].value / 1e6).toFixed(0)}M exceeds plan assets`);
    // form-instruction vocabulary displayed as a fund name = OCR'd form
    // pages or statement text leaked into a confident lineup (Galliano
    // shipped "K Net income (loss). Subtract lime 2j..." as a $55M fund —
    // its sum was plausible so no identity check fired; only the NAME
    // gives it away)
    const junkName = e.funds.find((f) => JUNK_NAME_RE.test(f.name || ""));
    if (junkName)
      flag("high", "lineup-junk", `${label}: fund name reads as form/statement text: "${junkName.name.slice(0, 60)}"`);
  }
}

// ---- extraction correctness: formula must agree with its own quote -----
// A WRONG formula is worse than a missing one. Every structured value we
// display was derived from a quoted sentence — so every number in the
// formula must appear in that quote (digits, or spelled out for vesting).
const WORDS = { 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six" };
let checked = 0, mismatches = 0;
const mmList = [];
// "Immediate" vesting quoting plan-TERMINATION text is the IRC-required
// acceleration boilerplate misread as a schedule (Sempra shipped a 1-year
// cliff as Immediate; 43 stored cases found on first scan)
for (const [ack, e] of Object.entries(entriesByAckCov)) {
  const f = e && e.features;
  // narrow to ACCELERATION phrasings — a terminated plan truthfully
  // describing its immediate vesting ("Prior to the Plan's termination,
  // participants were immediately vested…") is correct extraction
  /* v78: the flag used to fire on any mention of termination, so it counted
   * the CORRECT extractions too — "Participants are immediately vested in their
   * contributions as well as employer contributions… upon termination of
   * employment" states the schedule and merely says when accounts are paid.
   * Of 19 flagged rows, 8 were right. Termination of EMPLOYMENT is the ordinary
   * vesting trigger and exempts the sentence; what condemns it is the immediate
   * claim being CONDITIONED on the plan terminating. Same test as the extractor
   * now applies, so a row that survives extraction is not then reported as a
   * mismatch. */
  const vt = f && f.vestingText ? String(f.vestingText) : "";
  const employmentEnd = /termination of (?:employment|service)|terminates? employment|separation from service/i.test(vt);
  if (f && /^Immediate\b/.test(f.vesting || "") && vt && !employmentEnd &&
      (/(?:in the event of|upon|at|on)\s+(?:a\s+|the\s+|such\s+)?(?:partial\s+)?plan\s+termination|upon\s+termination\s+of\s+the\s+plan|the plan (?:is|was|were|be) terminated|termination or discontinuan?ce of the plan/i.test(vt)
       || /\b(?:became|become|becomes|will become|shall become|would become|shall vest|vest)\b[^.]{0,70}?\b(?:upon|at|in the event of)\s+(?:the\s+|such\s+)?(?:partial\s+)?termination\b/i.test(vt)
       || /^\s*(?:upon|at|in the event of)\s+(?:the\s+|such\s+)?(?:partial\s+)?termination\b/i.test(vt))) {
    mismatches++;
    if (mmList.length < 12) mmList.push(`${ack.slice(0, 20)}: vesting "Immediate" quotes plan-termination boilerplate`);
  }
}
for (const [ack, e] of Object.entries(entriesByAckCov)) {
  const f = e && e.features;
  if (!f) continue;
  /* v222: a statutory formula the filing NAMES ("basic safe harbor match")
   * carries numbers the quote does not — that is the claim, stated as such in
   * the label, so the number check cannot apply to it */
  if (f.match && f.matchText && !/discretionary|up to|\(the statutory [^)]*the filing names\)$/i.test(f.match)) {
    checked++;
    // the era label's year ("… (formula in effect prior to 2024 per the
    // filing)") is annotation, not formula — strip it before number checks
    const mFormula = f.match.replace(/(?: \([^)]*per the filing\))+$/i, "");
    const nums = (mFormula.match(/\d+(?:\.\d+)?/g) || []).filter((n) => +n !== 100 || !/dollar[- ]for[- ]dollar/i.test(f.matchText));
    // "next N%" tiers derived from cumulative caps ("exceeds 1% up to 6%" →
    // next 5%) are consistent when the quote shows the cumulative number
    const first = +(f.match.match(/first (\d+)/) || [])[1] || 0;
    // spelled-fraction rates ("one-half of the first 8%") display as
    // digits, as do fully spelled numbers ("one hundred percent of the
    // first one percent", O'Neal Steel)
    const RATE_WORDS = { 50: /one[- ]half|\bfifty\b/i, 33: /one[- ]third/i, 25: /one[- ]quarter|twenty[- ]five/i, 67: /two[- ]thirds/i,
      100: /one hundred/i, 75: /seventy[- ]five/i, 20: /\btwenty\b/i, 15: /\bfifteen\b/i, 10: /\bten\b/i,
      30: /\bthirty\b/i, 40: /\bforty\b/i, 60: /\bsixty\b/i, 70: /\bseventy\b/i, 80: /\beighty\b/i, 90: /\bninety\b/i,
      1: /\bone\b/i, 2: /\btwo\b/i, 3: /\bthree\b/i, 4: /\bfour\b/i, 5: /\bfive\b/i, 6: /\bsix\b/i, 7: /\bseven\b/i, 8: /\beight\b/i, 9: /\bnine\b/i };
    // v222: a U+FB01 ligature spells "ﬁve" — a word test must see "five"
    const mtW = f.matchText.replace(/ﬁ/g, "fi").replace(/ﬂ/g, "fl");
    const bad = nums.filter((n) => !f.matchText.includes(n) &&
      !(RATE_WORDS[n] && RATE_WORDS[n].test(mtW)) &&
      !(first && f.match.includes(`next ${n}%`) && f.matchText.includes(String(first + +n))));
    if (bad.length) { mismatches++; if (mmList.length < 12) mmList.push(`${ack.slice(0, 14)}: match "${f.match}" but quote lacks [${bad}]`); }
  }
  if (f.vesting && /([4-9])-year cliff/.test(f.vesting)) {
    mismatches++; if (mmList.length < 12) mmList.push(`${ack.slice(0, 14)}: "${f.vesting}" exceeds the IRC 3-year DC cliff limit — misparse`);
  }
  if (f.vesting && f.vestingText && /(\d)-year cliff/.test(f.vesting)) {
    checked++;
    const n = +f.vesting.match(/(\d)-year/)[1];
    if (!f.vestingText.includes(String(n)) && !new RegExp(`\\b${WORDS[n]}\\b`, "i").test(f.vestingText)) {
      mismatches++; if (mmList.length < 12) mmList.push(`${ack.slice(0, 14)}: vesting "${f.vesting}" not in its quote`);
    }
  }
}
// form-question text must never appear as an audit-note quote (30,795
// false quotes shipped before this check existed)
//
// SYMMETRIC OVER BOTH QUOTE FIELDS AS OF 2026-10-09, AND THE ASYMMETRY RAN
// BOTH WAYS. This check tested `matchText` alone against the four phrases
// below, while `lib-quote`'s VQ_FORM_TEXT vetoes a FIFTH phrase (Form 5500
// line 6g(2)) on the VESTING side only — so each surface was missing the
// other's protection, and `lib-quote:230` records the gap in its own comment.
// Both fields now meet the union: four phrases here, and 6g(2) added so this
// check does not depend on a display guard to cover one of its own cases.
//
// POPULATION TODAY IS ZERO ON ALL FOUR COMBINATIONS (match × 4, match × 6g(2),
// vesting × 4, vesting × 6g(2)), measured over all 64,153 entries carrying
// features. That is PREVENTION, not a repair, and it publishes nothing —
// legitimate here because the 30,795 false quotes are a defect that actually
// shipped, which is the difference between an inert GUARD and the inert
// repair ARM this record calls untested machinery.
//
// *** AND A ZERO HERE IS NOT A CLAIM THAT NO FORM TEXT IS PUBLISHED. *** The
// recorded lesson for exactly this measurement (docs/accuracy-log.md
// 2026-10-04 21:0xZ) is that stored quotes cannot establish it: the form text
// that reaches the store is a DIFFERENT SHAPE (Vensure's
// `23 3607881 2a Name of Participating 2b EIN`), so a both-sided zero across
// the whole population reports on the QUERY. A veto meant to catch that must
// be written from the extractor's CANDIDATE SETS, not from this field. The
// four-sided zero was verified against a positive control first — a broken
// regex and an inert one read the same zero.
const FORM_QUESTION =
  /permissive aggregation|check all boxes|design[- ]based safe harbor|complete this item|\bNumber of participants who terminated employment during the plan year\b/i;
let formQuotes = 0;
const formFields = [];
for (const [ack, e] of Object.entries(entriesByAckCov)) {
  const f = e && e.features;
  if (!f) continue;
  for (const k of ["matchText", "vestingText"]) {
    if (f[k] && FORM_QUESTION.test(f[k])) { formQuotes++; formFields.push(`${ack.slice(0, 14)}:${k}`); }
  }
}
if (formQuotes) {
  mismatches += formQuotes;
  mmList.unshift(formQuotes + " quotes contain FORM-QUESTION text (must be zero): " + formFields.slice(0, 6).join(", "));
}

/* v221 — TWO PUBLISHED-CLAIM CLASSES FROM THE 2026-12-23 INTEGRITY DRAW,
 * counted every refresh so a fix shows as a fall and a return shows at all
 * (CLAUDE.md "ONE REPORTED PLAN IS A CLASS"). Both are CONDITION counts over
 * stored labels, not defect counts — WARN, never HIGH.
 *   match-tier-dropped  a single-tier label ("100% of the first 3% of pay")
 *                       over a quote that states a second tier ("and 50% on
 *                       the next 2%"). NW Ohio Orthopedics; 342 plans / 962,566
 *                       readers at first count, 6 of 6 read wrong.
 *   vesting-scope       a vesting label with no scope whose quote names ONE
 *                       specific money source (safe harbor / profit sharing /
 *                       prior employer / nonelective / discretionary), or a
 *                       table-derived label ("Vesting schedule as filed") with
 *                       no scope. Omnicom, Cencora, NW Ohio; the candidate pool,
 *                       not the wrong set — a uniform read found 2 of 3 and 4
 *                       of 6 wrong in its two halves. */
{
  const pplByAck = new Map();
  for (const r of d.plans) { if (g(r, "sf")) continue; const a = g(r, "ack"); pplByAck.set(a, (pplByAck.get(a) || 0) + (+g(r, "participants") || 0)); }
  const TIER_Q = /\b(?:and|plus)\b[^.]{0,40}?\d{1,3}(?:\.\d+)? ?(?:%|percent) (?:of|on)\b[^.]{0,60}?(?:next|additional)/i;
  const ONE_SRC = /safe[- ]?harbor|profit[- ]?sharing|prior employer|non[- ]?elective|discretionary/i;
  let tierN = 0, tierP = 0, scN = 0, scP = 0; const tierEx = [], scEx = [];
  for (const [ack, e] of Object.entries(entriesByAckCov)) {
    const f = e && e.features;
    if (!f) continue;
    const pp = pplByAck.get(ack) || 0;
    if (f.match && /^\d+(?:\.\d+)?% of the first \d+(?:\.\d+)?% of pay$/.test(f.match) && TIER_Q.test(f.matchText || "")) {
      tierN++; tierP += pp; if (tierEx.length < 5) tierEx.push(ack.slice(0, 20));
    }
    if (f.vesting && !/\(/.test(f.vesting) && f.vestingText
        && (/^Vesting schedule as filed/.test(f.vestingText) || ONE_SRC.test(f.vestingText))) {
      scN++; scP += pp; if (scEx.length < 5) scEx.push(ack.slice(0, 20));
    }
  }
  if (tierN) flag("warn", "match-tier-dropped", `${tierN} plans / ${tierP.toLocaleString()} readers publish a one-tier match label over a quote stating a second tier (e.g. ${tierEx.join(", ")})`);
  if (scN) flag("warn", "vesting-scope", `${scN} plans / ${scP.toLocaleString()} readers publish an unscoped vesting label over a table or a single-source quote — the candidate pool, must FALL (e.g. ${scEx.join(", ")})`);
  auditCoverage.matchTierDropped = tierN; auditCoverage.matchTierDroppedPpl = tierP;
  /* v223 — autoenroll-not-default (2026-12-25 integrity draw, FedEx): an
   * auto-enroll label "N% default deferral" whose N appears in its own quote
   * ONLY as an escalation step or a ceiling ("increase automatically by 1%",
   * "until it reaches 10%", "up to 15%"). The parser now refuses those; this
   * counts any that return. A CONDITION count over stored labels — WARN. */
  {
    const NOT_DEF = AE_NOT_DEFAULT;   // lib-4i's own predicate, never a copy
    let aeN = 0, aeP = 0; const aeEx = [];
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      const f = e && e.features;
      const m = f && typeof f.autoEnroll === "string" && /^(\d+(?:\.\d+)?)% default deferral$/.exec(f.autoEnroll);
      if (!m || !f.autoEnrollText) continue;
      const q = f.autoEnrollText;
      const hits = [...q.matchAll(/(?<![\d.])(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/gi)].filter((h) => +h[1] === +m[1]);
      if (hits.length && hits.every((h) => NOT_DEF.test(q.slice(Math.max(0, h.index - 40), h.index)))) {
        aeN++; aeP += pplByAck.get(ack) || 0; if (aeEx.length < 5) aeEx.push(ack.slice(0, 20));
      }
    }
    if (aeN) flag("warn", "autoenroll-not-default", `${aeN} plans / ${aeP.toLocaleString()} readers publish an auto-enroll default that their own quote states only as an escalation step or cap (e.g. ${aeEx.join(", ")})`);
    auditCoverage.autoEnrollNotDefault = aeN; auditCoverage.autoEnrollNotDefaultPpl = aeP;
  }
  /* v223 — match-range-tier (2026-12-25 integrity draw, Nelnet / Home Depot):
   * a label "… of the next N%" over a quote that bounds that tier at both ends,
   * "next N% to M%". The parser now publishes the band as worded; this counts
   * any label that drops the upper bound again. WARN, a condition count. */
  {
    let rtN = 0, rtP = 0; const rtEx = [];
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      const f = e && e.features;
      if (!f || typeof f.match !== "string" || !f.matchText) continue;
      const bands = [...f.matchText.matchAll(/next (\d{1,2}(?:\.\d+)?) ?(?:percent|%) (?:to|through) (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/gi)];
      if (bands.some((b) => new RegExp(`of the next ${b[1].replace(".", "\\.")}%(?! to)`).test(f.match))) {
        rtN++; rtP += pplByAck.get(ack) || 0; if (rtEx.length < 5) rtEx.push(ack.slice(0, 20));
      }
    }
    if (rtN) flag("warn", "match-range-tier", `${rtN} plans / ${rtP.toLocaleString()} readers publish "of the next N%" over a quote stating "next N% to M%" (e.g. ${rtEx.join(", ")})`);
    auditCoverage.matchRangeTier = rtN; auditCoverage.matchRangeTierPpl = rtP;
  }
  /* v224 — four plan-term classes from the 2026-12-26 integrity draw, each a
   * CONDITION count over stored labels (WARN, never HIGH), so a fix shows as a
   * fall and a return shows at all.
   *   disc-over-stated      the bare "Discretionary — set year to year" label
   *                         over a quote that states a rate OF DEFERRALS, or
   *                         calls itself an ADDITIONAL / SEPARATE / HCE match
   *                         (SkyWest, Allegis, Erh) — the candidate pool
   *   vesting-partial-imm   bare "Immediate" over a quote naming only
   *                         safe-harbor / nonelective money and never the match
   *                         or employer money generally (Capital One, Paychex);
   *                         984 plans / 1.58M on v223 — an UPPER bound
   *   aftertax-roth-def     afterTax true where every after-tax phrase in its
   *                         quote ends a Roth DEFINITION ("Roth deferral
   *                         contributions, which are after-tax contributions",
   *                         LG) — WRONG wherever it is the only evidence
   *   union-scoped-term     a match or vesting label with no union scope whose
   *                         quote's rule is a union group's (Alltech, Lineage)
   * And `necHigh` (coverage only): plans publishing a nonelective rate above
   * 15% of pay (Delta Pilots, 17%) — a POSITIVE count; a fall to 0 means the
   * v224 arm stopped reaching the data. */
  {
    const DSR = /\b\d{1,3}(?:\.\d+)? ?(?:percent|%) of (?:the first \$[\d,]+ of )?(?:the |a |each |their )?(?:eligible )?(?:participant|employee)s?['’]?s?['’]? (?:\w+ )?(?:contributions?|deferrals?)\b/i;
    const ADDL = /\b(?:an? )?(?:additional|separate|supplemental)\b[^.]{0,30}?\bdiscretionary\b|\bdiscretionary\b[^.]{0,30}?\b(?:additional|separate|supplemental)\b|\bhighly compensated\b/i;
    const SH_NEC = /safe[- ]?harbou?r|non[- ]?elective/i;
    const BROAD = /\bmatch\w*\b|\ball (?:employer |company )?contributions\b|\b(?:employer|company)(?:['’]s)? contributions\b|\baccounts?\b/i;
    const UNION_Q = /(?<!credit )\bunion (?:participants?|employees?|members?|plants?|locations?|groups?)\b|\bcollective(?:ly)? bargain|\bbargaining unit/i;
    const c = { dsc: [0, 0, []], vpi: [0, 0, []], atr: [0, 0, []], uni: [0, 0, []] };
    let necHigh = 0;
    const hit = (k, ack, pp) => { c[k][0]++; c[k][1] += pp; if (c[k][2].length < 5) c[k][2].push(ack.slice(0, 20)); };
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      const f = e && e.features;
      if (!f) continue;
      const pp = pplByAck.get(ack) || 0;
      if (f.match === "Discretionary — set year to year" && f.matchText && (DSR.test(f.matchText) || ADDL.test(f.matchText))) hit("dsc", ack, pp);
      if (f.vesting === "Immediate" && f.vestingText && SH_NEC.test(f.vestingText) && !BROAD.test(f.vestingText.replace(/safe[- ]?harbou?r[^.]{0,20}?match\w*/gi, " "))) hit("vpi", ack, pp);
      if (f.afterTax && f.afterTaxText) {
        const q = f.afterTaxText;
        const at = [...q.matchAll(/after[- ]tax/gi)];
        if (at.length && at.every((m) => ROTH_DEF_PRE.test(q.slice(Math.max(0, m.index - 140), m.index)))) hit("atr", ack, pp);
      }
      const uq = (x) => String(x || "").replace(/\bnon-?union\b/gi, " ");
      if ((f.match && !/union/i.test(f.match) && UNION_Q.test(uq(f.matchText))) || (f.vesting && !/union/i.test(f.vesting) && /^(?:[^.]{0,40}?\b)?union (?:participants|employees)/i.test(uq(f.vestingText)))) hit("uni", ack, pp);
      if (typeof f.nec === "string" && /^(\d+(?:\.\d+)?)% of pay$/.test(f.nec) && +f.nec.match(/^(\d+(?:\.\d+)?)/)[1] > 15) necHigh++;
    }
    const say = (k, code, what) => { if (c[k][0]) flag("warn", code, `${c[k][0]} plans / ${c[k][1].toLocaleString()} readers ${what} (e.g. ${c[k][2].join(", ")})`); };
    say("dsc", "disc-over-stated", `publish the bare "Discretionary" label over a quote stating a rate of deferrals or an ADDITIONAL/HCE discretionary match — the pool, must FALL`);
    say("vpi", "vesting-partial-imm", `publish a bare "Immediate" over a quote naming only safe-harbor/nonelective money — an upper bound, must FALL`);
    say("atr", "aftertax-roth-def", `publish after-tax: yes from a quote whose only after-tax words DEFINE Roth`);
    say("uni", "union-scoped-term", `publish an unscoped match/vesting label over a union group's rule`);
    auditCoverage.discOverStated = c.dsc[0]; auditCoverage.discOverStatedPpl = c.dsc[1];
    auditCoverage.vestPartialImm = c.vpi[0]; auditCoverage.vestPartialImmPpl = c.vpi[1];
    auditCoverage.afterTaxRothDef = c.atr[0]; auditCoverage.afterTaxRothDefPpl = c.atr[1];
    auditCoverage.unionScopedTerm = c.uni[0]; auditCoverage.unionScopedTermPpl = c.uni[1];
    auditCoverage.necHigh = necHigh;
  }
  /* v222 — sh-match-no-formula: a plan tagged safeHarbor "match" whose page
   * shows NO formula (no label, or only the bare "Discretionary — set year to
   * year"). Owner 2026-12-25; 2,409 plans / 2,598,064 readers on v221 data
   * (Discretionary 862 / 1.02M, quote-only 1,025 / 1.18M, blank 440 / 334K,
   * misread-withheld 82 / 62K). A POOL, not a wrong
   * count: many state no rates at all and must stay without them — WARN. */
  let shN = 0, shP = 0; const shEx = [];
  for (const [ack, e] of Object.entries(entriesByAckCov)) {
    const f = e && e.features;
    if (!f || f.safeHarbor !== "match" || !pplByAck.has(ack)) continue;
    if (f.match && f.match !== "Discretionary — set year to year") continue;
    shN++; shP += pplByAck.get(ack) || 0; if (shEx.length < 5) shEx.push(ack.slice(0, 20));
  }
  if (shN) flag("warn", "sh-match-no-formula", `${shN} plans / ${shP.toLocaleString()} readers are tagged safe-harbor MATCH and publish no formula — the pool, must FALL (e.g. ${shEx.join(", ")})`);
  auditCoverage.shNoFormula = shN; auditCoverage.shNoFormulaPpl = shP;
  auditCoverage.vestScope = scN; auditCoverage.vestScopePpl = scP;
  console.log(`== v221 CLASS COUNTS: match-tier-dropped ${tierN} plans / ${tierP.toLocaleString()} readers | vesting-scope ${scN} plans / ${scP.toLocaleString()} readers | sh-match-no-formula ${shN} plans / ${shP.toLocaleString()} readers`);
}

console.log(`\n== CORRECTNESS (formula-vs-quote): ${checked} checked, ${mismatches} mismatches${mismatches ? "" : " — all consistent"}`);
for (const l of mmList) console.log("  " + l);

// ---- per-field coverage: the completeness scorecard --------------------
// Printed every run so extractor progress is a number that moves and any
// regression shows the night it happens. "unextracted match" = plans where
// employer money demonstrably flowed but no formula came out — the
// correctable backlog, distinct from plans that genuinely have no match.
const covTot = { full: 0, rk: 0, match: 0, vesting: 0, matchQuote: 0, matchQuoteShown: 0, vestQuote: 0, roth: 0, afterTax: 0, lineup: 0, menu: 0, noMatchBacklog: 0, noEmployerMoney: 0, matchInZeroEmp: 0, custody: 0, custodyPpl: 0 };
for (const r of d.plans) {
  if (g(r, "sf")) continue;
  covTot.full++;
  if (g(r, "recordkeeper")) covTot.rk++;
  const e = entriesByAckCov[g(r, "ack")];
  const f = e && e.features;
  if (e && e.confident && e.funds && e.funds.length) covTot.lineup++;
  if (!f) continue;
  // "covered" must not be inflated by boilerplate mentions in plans that
  // paid nothing — count $0-employer plans separately (their answer is
  // "none this year", which the site now states)
  const zeroEmp = (g(r, "contribEmployer") || 0) === 0;
  // counted separately so `matchAny` can report extractor progress without
  // disturbing `match`, whose definition the whole trail depends on
  if (zeroEmp && f.match) covTot.matchInZeroEmp++;
  if (zeroEmp) covTot.noEmployerMoney++;
  // v57 metric redefinition: coverage counts EXTRACTED VALUES only.
  // Quote-only entries are tracked separately — 3,322 of the 12,465
  // stored quote-only vesting entries were the IRC plan-termination
  // boilerplate displayed as if it described the plan's vesting, and
  // removing them (a pure accuracy win) read as "vesting -2,529" under
  // the old quote-inclusive count and blocked two publishes
  else if (f.match) covTot.match++;
  /* matchQuote counts a CONDITION — a match sentence is stored — and that is
   * not what a reader gets. Found via an owner-sent filing 2026-09-24: AEP
   * (22,387 participants, $81,284,557 of employer money) is counted here while
   * its stored sentence is about WITHDRAWALS and `matchQuoteOk` correctly
   * refuses to publish it, so the page shows no formula and no quote. Measured
   * whole-store at the time: 5,397 counted, 1,785 (33.1%) actually shown,
   * 3,612 plans / 8,490,877 participants / $20.5B of employer money credited
   * in the metric while their readers see nothing. `matchQuoteShown` is the
   * OUTCOME beside the condition, so the gap is visible instead of absorbed. */
  else if (f.matchText) {
    covTot.matchQuote++;
    if (matchQuoteOk(f.matchText, !!f.match)) covTot.matchQuoteShown++;
  }
  else if (!f.nec && !f.safeHarbor) covTot.noMatchBacklog++;
  if (f.vesting) covTot.vesting++;
  else if (f.vestingText) covTot.vestQuote++;
  if (f.roth) covTot.roth++;
  if (f.afterTax) covTot.afterTax++;
  if (f.menu) covTot.menu++;
}
/* CUSTODIAN / TRUSTEE (owner-requested 2026-09-21). We publish a
 * RECORDKEEPER; who actually HOLDS the assets is a different role and was
 * never surfaced. It needs no new extraction — the Schedule C service codes
 * are already in the fee shards. Codes: 18 custodial (non-securities),
 * 19 custodial (securities), 21 trustee (bank/trust co.), 24 trustee
 * (discretionary), 25 trustee (directed).
 * Code 20, trustee (INDIVIDUAL), is deliberately EXCLUDED: a named person is
 * not a custodian institution, and counting one would publish a claim the
 * filing does not make.
 * `c` is a SPACE-SEPARATED STRING, not an array — verified by reading a shard
 * rather than assuming, after a first pass built on the wrong shape. */
try {
  const CUSTODY = new Set([18, 19, 21, 24, 25]);
  const pplByAck = new Map();
  for (const r of d.plans) { if (!g(r, "sf")) pplByAck.set(g(r, "ack"), g(r, "participants") || 0); }
  for (const shard of readdirSync("data/fees")) {
    if (!shard.endsWith(".json")) continue;
    const j = JSON.parse(readFileSync(`data/fees/${shard}`, "utf8"));
    for (const [ack, entry] of Object.entries(j)) {
      if (!pplByAck.has(ack)) continue;
      const rows = entry && entry.p;
      if (!Array.isArray(rows)) continue;
      if (!rows.some((row) => String((row && row.c) || "").split(/\s+/).some((c) => c && CUSTODY.has(+c)))) continue;
      covTot.custody++; covTot.custodyPpl += pplByAck.get(ack) || 0;
    }
  }
} catch (e) { console.warn("custodian coverage skipped: " + e.message); }

const pct = (n) => (100 * n / covTot.full).toFixed(1) + "%";
console.log(`\n== COVERAGE (of ${covTot.full} full-form filers; SF filers carry none of this by law)`);
console.log(`  recordkeeper ${covTot.rk} (${pct(covTot.rk)}) | match ${covTot.match} (${pct(covTot.match)}) | vesting ${covTot.vesting} (${pct(covTot.vesting)})`);
console.log(`  quote-only (descriptive sentence shown, no value extracted): match ${covTot.matchQuote} (shown to readers ${covTot.matchQuoteShown}, refused ${covTot.matchQuote - covTot.matchQuoteShown}) | vesting ${covTot.vestQuote}`);
console.log(`  roth ${covTot.roth} (${pct(covTot.roth)}) | after-tax ${covTot.afterTax} (${pct(covTot.afterTax)}) | lineups ${covTot.lineup} (${pct(covTot.lineup)}) | named menus ${covTot.menu}`);
console.log(`  custodian/trustee on Sch C ${covTot.custody} (${pct(covTot.custody)}, ${covTot.custodyPpl.toLocaleString()} ppl) | match formulas incl. $0-employer ${covTot.match + covTot.matchInZeroEmp}`);
console.log(`  match backlog (employer money but no formula extracted): ${covTot.noMatchBacklog} | genuinely no employer money: ${covTot.noEmployerMoney}`);

// Fee-shard sanity: a structurally-present-but-empty column (the Sch C
// service codes shipped blank in every Latest ITEM2 extract, 2026-08-07)
// passes every row-level check — only an aggregate coverage floor sees it.
let feeCodesShare = null;
try {
  const { existsSync } = await import("fs");
  let provRows = 0, provWithCodes = 0, feePlans = 0;
  for (let i = 0; i < 64; i++) {
    const p = `data/fees/${String(i).padStart(2, "0")}.json`;
    if (!existsSync(p)) continue;
    for (const e of Object.values(JSON.parse(readFileSync(p, "utf8")))) {
      feePlans++;
      for (const pr of e.p || []) { provRows++; if (pr.c) provWithCodes++; }
    }
  }
  if (provRows) {
    const share = 100 * provWithCodes / provRows;
    feeCodesShare = +share.toFixed(1);
    console.log(`\n== FEES: ${feePlans} plans, ${provRows} provider rows, ${provWithCodes} with service codes (${share.toFixed(1)}%)`);
    if (share < 50) flag("high", "fee-codes", `only ${share.toFixed(1)}% of Sch C provider rows carry service codes — codes ingestion is broken (child-table join?)`);
  }
} catch (e) { console.warn("fee-shard audit skipped: " + e.message); }

/* FABRICATED HOLDINGS — the v100-v105 class, checked every run instead of
 * whenever someone remembers to run the audit scripts by hand.
 *
 * Five separate parser causes over 2026-09-02/03 all produced the same harm:
 * several real holdings collapsing onto a SHARED NAME and summed into one
 * holding that does not exist, published as a confident lineup. Amgen showed a
 * $3.59B "Collective Trust Fund"; SAP a $2.4B "Registered investment company";
 * W. L. Gore an $852M "American Funds"; Comcast published "At fair value" at
 * 91% of a $19.69B plan whose filing contains no 4i table at all.
 *
 * Not one of these tripped an existing check. They were confident, their ratios
 * were inside the band, and their names looked like something. So the shape
 * itself is the check: a row whose NAME is only an investment type or a bare
 * house, or a single non-fund row carrying almost the whole plan.
 *
 * BASELINES, measured 2026-09-03 on v104 data with the SHARED definitions in
 * lib-4i (GENERIC_TYPE_NAME, NOT_FUND_SHAPED): **206 generic-named, 50
 * dominant non-fund**. Those exports exist because three copies of this
 * vocabulary had drifted and the same store reported 45 by one definition and
 * 206 by another — a measurement of the query, not the data. Earlier figures
 * in the accuracy log (63 -> 45 plans) used the narrower copy; the IMPROVEMENT
 * they record is real because each end was measured the same way, but the
 * absolute population is the number here. Thresholds sit just above baseline
 * so a rise fires and normal drift does not. */
try {
  let genericPlans = 0, dominantPlans = 0;
  const worstGeneric = [], worstDominant = [];
  const tickerConflicts = [];
  /* what the two suppressions removed. PRINTED, not discarded: a suppression
   * nobody can see is indistinguishable from a check that stopped working, and
   * this list is how a later cycle notices the arm has gone over-broad. */
  const tickerConflictSuppressed = [];
  {
    // entriesByAckCov already holds every lineup entry, loaded above — a second
    // pass over 64 shards would double the audit's IO for nothing
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      if (!e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
      const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0) || 1;
      const top = e.funds.reduce((a, x) => ((+x.value || 0) > (a ? +a.value : -1) ? x : a), null);
      const genericShare = e.funds.filter((x) => isGenericTypeName(String(x.name).trim()))
        .reduce((a, x) => a + (+x.value || 0), 0) / sum;
      if (genericShare >= 0.25) { genericPlans++; if (worstGeneric.length < 6) worstGeneric.push(ack); }
      /* v197: THIS CHECK ASKED A NARROWER QUESTION THAN THE GUARD IT AUDITS,
       * and had done since v105. `dominanceIsAggregate` in lib-4i refuses a
       * lineup when the top row is `NOT_FUND_SHAPED.test(n) ||
       * isGenericTypeName(n)`; this line tested NOT_FUND_SHAPED alone, so the
       * whole `isGenericTypeName` half was invisible to it — every widening
       * of that vocabulary since (v137's plurals, v187's commingled funds,
       * v189's kerning, v190's bare trust, v192's preferred stock, v196's
       * measurement basis, v197's misspellings) moved the guard and could not
       * move this metric. It published `0 dominant non-fund` into the coverage
       * line and the auto-managed issue while the standalone
       * `audit-dominant-row.mjs` and the guard itself both read 4.
       *
       * A CHECK PUBLISHES A CLAIM, and this is the same shape as the
       * `diff-lineups` failure lib-4i's own comment records — a check policing
       * a rule that reads ANY while testing NAME. Now it asks the guard's own
       * question. REPORTING ONLY: nothing here changes a parse, and the
       * threshold below is untouched at 60. */
      const topName = String(top && top.name || "").trim();
      if (top && (+top.value || 0) / sum >= 0.9 &&
          (NOT_FUND_SHAPED.test(topName) || isGenericTypeName(topName))) {
        dominantPlans++; if (worstDominant.length < 6) worstDominant.push(`${ack} ("${String(top.name).slice(0, 34)}")`);
      }
      /* the filing states a symbol and we publish a DIFFERENT one.
       *
       * `got` MUST be computed the way `lookupTicker` computes it, and until
       * 2026-10-02 it was not: the three fund-er.js attempts alone, with
       * neither of the two STORED fields the page consults. `lookupTicker`
       * returns `f.ftk` FIRST (v528's filed-symbol rule) and `f.stk` LAST, so
       * the check was reporting what one resolver would say rather than what a
       * reader sees. MEASURED on the v196 store: of its 48 findings **31 were
       * false** — the page already published the filed symbol on every one of
       * them, through the very `ftk` that FILED_TK had just re-extracted from
       * the same name — and only 17 were real. 65% of a check's output, written
       * into `docs/coverage-history.jsonl` as `warn` on every run since it
       * shipped.
       *
       * This is the 2026-09-30 `tkExact` defect (which re-implemented
       * `lookupTicker` and stopped one stage short of `f.stk`, reading 0 of
       * 147,835 rows) in a second place — and worse in kind, because a coverage
       * metric that under-counts is wrong in private while *a check PUBLISHES A
       * CLAIM*. A false alarm in a watched metric is not noise: it teaches the
       * operator to skip the line, which is how `site-test` stayed red for ten
       * consecutive runs.
       *
       * The 17 survivors are a clean class and not a residue: every one carries
       * the symbol in a TRAILING PARENTHETICAL (`… Fund Institutional (VIEIX)`,
       * `Fidelity 500 Index Fund (FXALX)`), which is outside v528's LEADING
       * anchor by construction, so none of them has an `ftk` to consult. */
      for (const fd of e.funds) {
        const nm = cleanFiledName(String(fd.name || "")).trim();
        const m = FILED_TK.exec(nm); if (!m) continue;
        const filed = m[1] || m[2];
        if (REGISTERED_TK && !REGISTERED_TK.has(filed)) continue;  // not a symbol, so nothing is contradicted
        const iss = fd.iss ? String(fd.iss).replace(/\*+/g, "").trim() + " " : "";
        const tkdAt = typeof fd.tkd === "string" ? fd.tkd.lastIndexOf(":") : -1;
        const tkdT = tkdAt >= 0 ? fd.tkd.slice(0, tkdAt) : null;
        const got = (tkdAt >= 0 ? (tkdT ? { tk: tkdT.replace(/\*$/, ""), comparable: /\*$/.test(tkdT) } : { tk: null }) : null)   // the merge's decision, as app.js reads it
          || (typeof fd.ftk === "string" && fd.ftk ? { tk: fd.ftk } : null)
          || (iss ? fundTk(iss + nm, fd.type) : null) || fundTk(nm, fd.type)
          || (typeof fd.stk === "string" && fd.stk ? { tk: fd.stk } : null) || null;
        if (!got || !got.tk || got.comparable) continue;   // a labelled analogue is a different claim
        if (got.tk === filed) continue;
        /* the two measured suppressions — see `conflictSuppressed` above */
        const sup = conflictSuppressed(nm, !!m[1], filed, got.tk);
        if (sup) { tickerConflictSuppressed.push(`${ack} ${filed}/${got.tk} (${sup})`); continue; }
        /* NAME THE SIDE THE DAMAGE IS ON, 2026-11-24. "the filing states X"
         * is true about the TEXT and is not a prescription: the filer can be
         * the one who is wrong. St. Jude files `Vanguard Total Bond Market
         * Index Fund Institutional (VBITX)` and VBITX is registered to the
         * SHORT-TERM Bond fund, so adopting the filed symbol would publish the
         * wrong FUND on $41.9M and 11,230 readers — a worse error than the
         * wrong share class the page shows today. The pipeline already knows
         * this: `resolveTrailingFiledTicker` REFUSED that symbol on exactly the
         * two-funds test, which is why the row carries no `ftk`.
         *
         * So the message now says which it is. *An ERROR CODE IS A PUBLISHED
         * CLAIM, AND SO IS A CHECK* — this check's own comment above records it
         * publishing 65% false findings once, and a finding whose remedy is
         * harmful is the same failure wearing a true sentence. */
        const corroborated = !m[1] ? trailCorroborated(nm, fd.iss) : null;
        if (!m[1] && !corroborated) {
          tickerConflicts.push(`[ticker-conflict] ${ack} publishes ${got.tk} and the filing prints ${filed}, but ${filed} is registered to a DIFFERENT fund — the FILED symbol is the wrong one, so do NOT adopt it; the page's share class is the open question — "${nm.slice(0, 48)}"`);
          continue;
        }
        tickerConflicts.push(`[ticker-conflict] ${ack} publishes ${got.tk} where the filing states ${filed} — "${nm.slice(0, 48)}"`);
      }
    }
  }
  /* Raised as WARN and listed in the CATS section below, which prints IN FULL.
   * A plain WARN would be wrong here and this file says why forty lines down:
   * the WARN list truncates at 40 and these are appended last, which is how
   * `swaps-degraded` sat unprinted from the day it shipped. A check nobody
   * reads is a check that does not exist. */
  for (const f of tickerConflicts) findings.warn.push(f);
  if (tickerConflicts.length) console.log(`ticker-conflict: ${tickerConflicts.length} rows publish a symbol the filing itself contradicts`);
  if (tickerConflictSuppressed.length) {
    console.log(`ticker-conflict: ${tickerConflictSuppressed.length} candidate(s) suppressed as this check's own artifacts`);
    for (const s of tickerConflictSuppressed.slice(0, 40)) console.log(`  suppressed  ${s}`);
    if (tickerConflictSuppressed.length > 40) console.log(`  … +${tickerConflictSuppressed.length - 40} more`);
  }

  /* OVERSHOOT — the arithmetic witness the two shapes above lack.
   *
   * Both checks in this block ask what a row is CALLED. That is how the
   * v100-v105 arc was diagnosed each time, and the vocabulary has now been
   * beaten three separate ways: by a wrapped continuation fragment (Owens
   * Corning's "Fund, Class S" = twelve merged Freedom Blend vintages), by
   * Form 5500 checkbox coordinates ("le 0 0 1f", published at 70% of Kraft
   * Heinz's and Deutsche Bank's menus), and by a bare noun ("Trust", $13.34B
   * = half of PepsiCo's nine-row "menu", which is really a fair-value note).
   * No list written in advance contains those.
   *
   * A merge has a consequence that owes nothing to vocabulary: the published
   * menu stops adding up to the plan. That is checkable for every plan we
   * publish, needs no names, and cannot be outrun by a new one.
   *
   * MEASURED 2026-09-15 on the live v124 store: 183 plans / 472,585 ppl at
   * 1.30-1.60x, 288 / 721,294 at 1.15-1.30x — 471 / 1,193,879 at >=1.15x.
   * Below 1.15 lives ordinary timing and loan treatment, so that is the floor.
   * The population is a KNOWN OPEN DEFECT, not a clean baseline, so this
   * reports every run (a check whose number is never printed is a check nobody
   * reads) and escalates on a RISE. It must FALL, and the number it has to
   * fall from is written here rather than remembered. */
  let over = 0, overPpl = 0;
  const worstOver = [];
  for (const [ack, e] of Object.entries(entriesByAckCov)) {
    if (!e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const row = byAck.get(ack);
    if (!row) continue;
    const schH = g(row, "assetsEOY") || 0;
    if (schH < 1e6) continue;            // below $1M the ratio is meaningless (dx "tiny")
    const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0);
    if (sum < schH * 1.15) continue;
    const ppl = g(row, "partEOY") || g(row, "participants") || 0;
    over++;
    overPpl += ppl;
    // rank the named examples by PEOPLE, not by shard iteration order — the
    // first six encountered are a random six, and a finding that names random
    // members reads as small when its largest member is PepsiCo
    const top = e.funds.reduce((a, x) => ((+x.value || 0) > (a ? +a.value : -1) ? x : a), null);
    worstOver.push([ppl, `${g(row, "sponsorName")} ${ppl.toLocaleString()}p ${(sum / schH).toFixed(2)}x ("${String(top && top.name).slice(0, 28)}")`]);
  }
  worstOver.sort((a, b) => b[0] - a[0]);
  worstOver.splice(6);
  const OVER_BASELINE = 471;

  /* THE SAME ARITHMETIC, ON THE POPULATION IT COULD NOT SEE: MASTER TRUSTS.
   *
   * The loop above ends at `if (!row) continue` — `byAck` is built from
   * plans-all, and a master trust has no row there. Every trust lineup was
   * therefore exempt from the one check that needs no vocabulary, and a member
   * plan renders the TRUST's holdings: its participants read those rows on
   * their own page. Measured on the v132 store, that exemption was hiding
   * **13 trusts / 17 member plans / 803,266 participants** at >=1.15x, led by
   * HCA at 1.27x (379,101 participants) whose largest row was named "CUSIP:"
   * and was a nine-digit security identifier read as $7.9B — the v133 class.
   * The plan-side check would have caught that shape on day one; there simply
   * was no trust-side check. Counted SEPARATELY from `overshoot` so the
   * plan-side trend stays continuous run to run rather than jumping the day
   * the denominator changed. */
  let overT = 0, overTPpl = 0, overTPlans = 0;
  const worstOverT = [];
  /* hoisted: the folded-aggregate check below needs the same two maps, and a
   * trust counted with zero participants is how a 60-vs-56 discrepancy gets
   * published without either number being wrong */
  let trusts = new Map(); const memb = new Map();
  try {
    const mt = JSON.parse(readFileSync("mtias.json", "utf8"));
    trusts = new Map((mt.trusts || mt).map((t) => [t.ack, t]));
    for (const r of d.plans) {
      const m = g(r, "mtiaAck");
      if (!m) continue;
      const e2 = memb.get(m) || { n: 0, ppl: 0 };
      e2.n++; e2.ppl += g(r, "partEOY") || g(r, "participants") || 0;
      memb.set(m, e2);
    }
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      if (!e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
      const t = trusts.get(ack);
      if (!t) continue;
      const assets = +t.assetsEOY || 0;
      if (assets < 1e6) continue;
      const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0);
      if (sum < assets * 1.15) continue;
      const m = memb.get(ack) || { n: 0, ppl: 0 };
      overT++; overTPpl += m.ppl; overTPlans += m.n;
      const top = e.funds.reduce((a, x) => ((+x.value || 0) > (a ? +a.value : -1) ? x : a), null);
      worstOverT.push([m.ppl, `${t.name} ${m.ppl.toLocaleString()}p ${(sum / assets).toFixed(2)}x ("${String(top && top.name).slice(0, 28)}")`]);
    }
    worstOverT.sort((a, b) => b[0] - a[0]);
    worstOverT.splice(4);
    auditCoverage.overshootTrust = overT;
    auditCoverage.overshootTrustPpl = overTPpl;
  } catch (e) { console.warn("trust-overshoot check skipped: " + e.message); }
  const OVER_TRUST_BASELINE = 13;
  /* Into the accuracy trail beside `dl` and `pvTopShare`, because the log is
   * not a record: WARN prints only its first 40 of ~540 and this one is pushed
   * around position 500, so as a WARN alone it is written and never read — the
   * failure this whole check exists to end. In coverage-history.jsonl it is
   * diffable run to run, which is what "must fall" actually requires. */
  auditCoverage.overshoot = over;
  auditCoverage.overshootPpl = overPpl;

  /* THE OTHER SIDE OF THE BAND: A CONFIDENT MENU THAT DOES NOT ADD UP TO THE
   * PLAN (2026-12-23, the SEC 11-K cross-check). `isConfident` accepts a menu
   * at ratio 0.45 with five rows, so a schedule that DROPPED its largest
   * holding publishes as confidently as one that kept it: The Northern Trust
   * Company sat at 0.67 without its $1.06B S&P 500 fund, Flushing Bank at 0.51
   * with 8 of 27 holdings, Lincoln National at 0.85 without $545M. Every one
   * was found by an outside source, because no check here looked below 1.0.
   * Below 0.9 also lives honest absence (receivables, a prior-year fallback
   * judged against current assets, a trust interest held elsewhere), so this
   * is a CONDITION count and not a defect count — WARN, never HIGH, and it
   * must FALL from the baseline written here: 2,155 menus / 4,053,470
   * participants at < 0.9x, measured 2026-12-23 on the v219 store. */
  let under = 0, underPpl = 0;
  const worstUnder = [];
  for (const [ack, e] of Object.entries(entriesByAckCov)) {
    if (!e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const row = byAck.get(ack);
    if (!row) continue;
    const schH = g(row, "assetsEOY") || 0;
    if (schH < 1e6) continue;
    const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0);
    if (sum >= schH * 0.9) continue;
    const ppl = g(row, "partEOY") || g(row, "participants") || 0;
    under++; underPpl += ppl;
    worstUnder.push([ppl, `${g(row, "sponsorName")} ${ppl.toLocaleString()}p ${(sum / schH).toFixed(2)}x`]);
  }
  worstUnder.sort((a, b) => b[0] - a[0]);
  const UNDER_BASELINE = 2155;
  auditCoverage.undershoot = under;
  auditCoverage.undershootPpl = underPpl;
  console.log(`== LINEUP UNDERSHOOT: ${under} confident menus sum to <0.9x plan assets (${underPpl.toLocaleString()} participants; baseline ${UNDER_BASELINE} measured 2026-12-23, must fall)`);
  if (under > 0)
    flag("warn", "lineup-undershoot", `${under} confident lineups (${underPpl.toLocaleString()} participants) sum to <0.9x the plan's Schedule H assets (baseline ${UNDER_BASELINE}) — a holding the filing lists may be missing: ${worstUnder.slice(0, 4).map((x) => x[1]).join("; ")}`);

  /* A PARSER-MADE ROW CARRYING MOST OF A MENU IS A CLAIM ABOUT THE FILING'S
   * STRUCTURE, NOT A HOLDING (2026-09-17).
   *
   * `Managed account holdings (N positions)` and its brokerage twin are the
   * one row type this parser INVENTS: several itemised securities rolled into
   * a single line, because the innards of a managed account or a stock window
   * are not investment choices. The fold is right, and it is right by a
   * judgement — which rows are innards — that no check ever tested. When the
   * judgement is wrong it is spectacularly wrong and completely silent: the
   * sum is correct, the ratio is correct, confidence holds, and every
   * arithmetic guard here passes while the reader is shown NOTHING. H&R
   * Block's 27,766 participants saw five rows, one of which was 96.8% of the
   * plan and was their whole menu; Duke Energy's 35,031 could not see a
   * single target-date fund.
   * Baseline on the v132/v133 store: 56 plans / 158,541 participants at >=30%.
   * The <10% band (104 plans / 3.77M participants) is the DESIGNED case — a
   * small sleeve beside a full menu — and is deliberately not counted. */
  const AGG_ROW = /^(?:managed account|brokerage(?: account)?|self-directed brokerage) holdings \(\d+ positions?\)/i;
  let aggBig = 0, aggBigPpl = 0;
  const worstAgg = [];
  for (const [ack, e] of Object.entries(entriesByAckCov)) {
    if (!e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0) || 1;
    const agg = e.funds.find((x) => AGG_ROW.test(String(x.name || "")));
    if (!agg || (+agg.value || 0) / sum < 0.3) continue;
    const row = byAck.get(ack);
    // a master trust's readers are its member plans' participants
    const ppl = row ? (g(row, "partEOY") || g(row, "participants") || 0) : (memb.get(ack) || { ppl: 0 }).ppl;
    const who = row ? g(row, "sponsorName") : ((trusts.get(ack) || {}).name || ack);
    aggBig++; aggBigPpl += ppl;
    worstAgg.push([ppl, `${who} ${ppl.toLocaleString()}p ${(100 * (+agg.value || 0) / sum).toFixed(0)}% ("${String(agg.name).slice(0, 34)}")`]);
  }
  worstAgg.sort((a, b) => b[0] - a[0]);
  worstAgg.splice(4);
  auditCoverage.aggRow = aggBig;
  auditCoverage.aggRowPpl = aggBigPpl;
  /* 2026-09-19: re-based 60 → 120. v144 folds itemized securities BEFORE the
   * 120-row display cap, so the fold sees every sleeve position where it used
   * to see the largest 80 rows; plans whose sleeve is most of the plan (RTX
   * 61%, Nordstrom 41%, Abbott 38%, Marriott 31%) crossed 30% by mechanism,
   * and the count sat at 109–117 for #381–#383 while each verdict read the
   * top of the list as sleeves, not menus. A HIGH that is always red hides
   * the next real one; the WARN line still prints the count every run. */
  const AGG_BASELINE = 120;
  console.log(`== FOLDED-AGGREGATE SHARE: ${aggBig} published menus whose parser-made aggregate row carries >=30% of the shown sum (${aggBigPpl.toLocaleString()} participants; baseline ${AGG_BASELINE}, must fall)`);
  if (aggBig > AGG_BASELINE)
    flag("high", "folded-aggregate", `${aggBig} published menus hide >=30% of themselves inside a parser-made aggregate row, up from the ${AGG_BASELINE} baseline — a menu may have been folded as if it were a managed account: ${worstAgg.map((x) => x[1]).join("; ")}`);
  else if (aggBig > 0)
    flag("warn", "folded-aggregate", `${aggBig} published menus (${aggBigPpl.toLocaleString()} participants) hide >=30% of themselves inside a parser-made aggregate row: ${worstAgg.slice(0, 3).map((x) => x[1]).join("; ")}`);

  /* v220: NOTE TEXT, THE FILING's OWN EIN, AND A FOLD THAT SWALLOWED A FUND —
   * three row-correctness classes the SEC 11-K cross-check found, each a
   * published holding that is not one, and each invisible to every sum here
   * (the fold preserves the sum; the junk rows are small). Counted every
   * refresh so a class closed at v220 cannot return unnoticed:
   *   noteRow   a row `isNoteFragmentRowName` refuses (wrapped loan-rate
   *             tail, a note sentence quoting money, a bare statement caption)
   *             OR whose VALUE is the plan's own EIN (9 digits or the last 7)
   *   smaFund   a `Managed account holdings` row whose folded positions name a
   *             unitized STOCK FUND, an ESOP allocation status, or a
   *             TARGET-DATE vintage — a menu option inside the "sleeve". */
  try {
    const { isNoteFragmentRowName } = await import("./lib-4i.mjs");
    const einsOf = new Map();
    for (const r of d.plans) for (const a of [g(r, "ack"), g(r, "mtiaAck")]) if (a) {
      const s = einsOf.get(a) || new Set(); s.add(String(g(r, "ein")).padStart(9, "0")); einsOf.set(a, s);
    }
    const SMA_FUND = /\bstock\s+fund\b|^(?:non[- ]?)?participant[- ]directed$|^(?:un)?allocated$|\b(?:target\s+(?:date|retirement|solution)|lifecycle|life\s?path|freedom)\b.*\b20[0-7][05]\b/i;
    let noteRow = 0, notePpl = 0, smaFund = 0, smaPpl = 0;
    const worstNote = [], worstSma = [];
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      if (!e || !e.confident || !Array.isArray(e.funds)) continue;
      const row = byAck.get(ack);
      const ppl = row ? (g(row, "partEOY") || g(row, "participants") || 0) : (memb.get(ack) || { ppl: 0 }).ppl;
      const who = row ? g(row, "sponsorName") : ((trusts.get(ack) || {}).name || ack);
      const eins = [...(einsOf.get(ack) || [])];
      const bad = e.funds.filter((f) => {
        const v = Math.round(+f.value || 0);
        return isNoteFragmentRowName(f.name) || (v > 0 && eins.some((x) => v === +x || (+x.slice(2) >= 10000 && v === +x.slice(2))));
      });
      if (bad.length) { noteRow++; notePpl += ppl; worstNote.push([ppl, `${who} ${ppl.toLocaleString()}p "${String(bad[0].name).slice(0, 30)}" $${Math.round(+bad[0].value || 0).toLocaleString()}`]); }
      const agg = e.funds.find((f) => /^Managed account holdings \(\d+ positions?\)$/.test(String(f.name || "")));
      const inner = agg && Array.isArray(e.sma) ? e.sma.filter((f) => SMA_FUND.test(String(f.name || "").trim())) : [];
      if (inner.length) { smaFund++; smaPpl += ppl; worstSma.push([ppl, `${who} ${ppl.toLocaleString()}p ${agg.name} holds "${String(inner[0].name).slice(0, 34)}"`]); }
    }
    worstNote.sort((a, b) => b[0] - a[0]); worstSma.sort((a, b) => b[0] - a[0]);
    auditCoverage.noteRow = noteRow; auditCoverage.noteRowPpl = notePpl;
    auditCoverage.smaFund = smaFund; auditCoverage.smaFundPpl = smaPpl;
    console.log(`== NOTE-TEXT / EIN ROWS: ${noteRow} published menus (${notePpl.toLocaleString()} participants); FUND INSIDE A MANAGED-ACCOUNT FOLD: ${smaFund} (${smaPpl.toLocaleString()} participants) — both must fall to ~0 once v220 is the store's pv`);
    if (noteRow) flag("warn", "note-text-row", `${noteRow} published menus carry a note-text row or a row valued at the plan's own EIN: ${worstNote.slice(0, 4).map((x) => x[1]).join("; ")}`);
    if (smaFund) flag("warn", "sma-fund-fold", `${smaFund} published "Managed account holdings" rows fold a stock fund, an ESOP allocation status or a target-date vintage: ${worstSma.slice(0, 4).map((x) => x[1]).join("; ")}`);
  } catch (err) { console.warn("note-text / sma-fund check skipped: " + err.message); }

  /* v222: THREE MORE JUNK-ROW CLASSES from the 2026-12-23 scored draw, each
   * counted every refresh over CONFIDENT menus so a class closed at v222 cannot
   * return unnoticed (docs/accuracy-log.md 2026-12-25):
   *   fvLabel   a row that is the fair-value note's own label (`isFvNoteLabel`
   *             — anchor + empty residue), usually the note's two years ADDED
   *             (Whataburger `Investments measure at NAV(A)` $27,957,904)
   *   repayRow  line 4a's `Check here if late participant loan repayments are
   *             included` caption, valued at the LATE-CONTRIBUTION total
   *             (Terrible Herbst `Repayments are` $96,135; loans are $225,050)
   *   descName  the DESCRIPTION cell published as the name — a vehicle type,
   *             a share count and the cost column's footnote letter (Omnicom
   *             `Mutual Fund 6,975,899 a` = T. Rowe Price Inst Large Cap Value)
   * Measured on the v221 store: 148 / 103 / 9 menus. All three must fall to ~0
   * once v222 is the store's pv; WARN while non-zero. */
  try {
    const { isFvNoteLabel, isLoanRepayCaption } = await import("./lib-4i.mjs");
    const DESC_AS_NAME = /^(?:mutual funds?|money market funds?|common\/?\s*collective trusts?(?: funds?)?|collective (?:investment )?trusts?(?: funds?)?|pooled separate accounts?|separate accounts?|registered investment compan(?:y|ies)|stable value funds?|commingled (?:trust )?funds?)\s+\d[\d,]{2,}(?:\.\d+)?(?:[A-Z]|\s+[a-z]{1,2}|\s*\*+)?\s*$/i;
    const k = { fvLabel: [0, 0, []], repayRow: [0, 0, []], descName: [0, 0, []] };
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      if (!e || !e.confident || !Array.isArray(e.funds)) continue;
      const row = byAck.get(ack);
      const ppl = row ? (g(row, "partEOY") || g(row, "participants") || 0) : (memb.get(ack) || { ppl: 0 }).ppl;
      const who = row ? g(row, "sponsorName") : ((trusts.get(ack) || {}).name || ack);
      for (const [key, test] of [["fvLabel", isFvNoteLabel], ["repayRow", isLoanRepayCaption],
        ["descName", (n) => DESC_AS_NAME.test(String(n || "").trim())]]) {
        const bad = e.funds.find((f) => test(f.name));
        if (!bad) continue;
        k[key][0]++; k[key][1] += ppl;
        k[key][2].push([ppl, `${who} ${ppl.toLocaleString()}p "${String(bad.name).slice(0, 32)}" $${Math.round(+bad.value || 0).toLocaleString()}`]);
      }
    }
    for (const key in k) { auditCoverage[key] = k[key][0]; auditCoverage[key + "Ppl"] = k[key][1]; k[key][2].sort((a, b) => b[0] - a[0]); }
    console.log(`== JUNK ROWS (v222): fair-value note label ${k.fvLabel[0]} menus (${k.fvLabel[1].toLocaleString()} ppl); line-4a repayment caption ${k.repayRow[0]} (${k.repayRow[1].toLocaleString()}); description-as-name ${k.descName[0]} (${k.descName[1].toLocaleString()}) — all must fall to ~0 once v222 is the store's pv`);
    for (const [key, code, what] of [["fvLabel", "fv-note-label", "a fair-value note LABEL (often two years added) as a holding"],
      ["repayRow", "loan-repay-caption", "line 4a's late-loan-repayment checkbox caption as a holding"],
      ["descName", "desc-as-name", "the description cell (type + share count) as the fund's name"]]) {
      if (k[key][0]) flag("warn", code, `${k[key][0]} published menus carry ${what}: ${k[key][2].slice(0, 4).map((x) => x[1]).join("; ")}`);
    }
  } catch (err) { console.warn("v222 junk-row check skipped: " + err.message); }

  /* IDENTIFIED-ROW SHARE — the fee column's coverage, which had never been
   * printed in any unit until 2026-09-15.
   *
   * `fund-er.js` is the ONLY expense-ratio source, so a holding row whose name
   * does not resolve to a fund shows a BLANK fee cell. That was true of ~80% of
   * published rows and nobody had counted it, because an unidentified row still
   * renders, its value is right, and every arithmetic check here passes. A
   * silent blank is a defect no audit can raise — unless one counts it.
   *
   * SAMPLED, and deliberately so. A full pass is ~1.7M regex-heavy calls and
   * minutes of wall clock on a job that now runs every hour. Every 20th row is
   * DETERMINISTIC rather than random, which matters more than the sample size:
   * run-to-run comparison is the whole point, and a fresh random draw each run
   * would add noise to exactly the signal being watched. Treat it as a TREND,
   * not as the exact figure — `node scripts/ticker-sweep.mjs` computes that. */
  let tkSeen = 0, tkHit = 0;
  try {
    const { default: vm } = await import("node:vm");
    const ctx2 = { console };
    vm.createContext(ctx2);
    vm.runInContext(readFileSync("fund-er.js", "utf8")
      + "\nglobalThis.__t = fundTickerInfo;\nglobalThis.__pooled = pooledVehicleRow;", ctx2);
    const tickerOf = ctx2.__t;
    const pooledVehicleRow = ctx2.__pooled;
    /* THE GENERATED SEC TABLE IS ONE OF THE PAGE'S SCRIPTS, and this metric was
     * blind to all of it. `lookupTicker`'s LAST arm reads `sec-tickers.js`
     * (7,350 keys reaching 19,413 published rows as of 2026-10-11) and the
     * re-implementation below never loaded it, so `tkExact` under-reported by
     * 1.11 points and could not witness the vehicle gate that withholds a
     * pooled row's symbol. *A coverage metric that cannot see the field it is
     * meant to measure* — the same shape this block's own `f.stk` comment
     * names, one arm further along.
     *
     * A MISSING TABLE IS REPORTED, NOT SWALLOWED: the metric still runs (the
     * audit must not die for a reporting key) but says so in its own line,
     * because a silent fallback here recreates exactly the under-report being
     * fixed. */
    let SEC_TICKERS = null;
    try {
      const ctx3 = { console };
      vm.createContext(ctx3);
      vm.runInContext(readFileSync("sec-tickers.js", "utf8")
        + "\nglobalThis.__s = SEC_TICKERS;", ctx3);
      SEC_TICKERS = ctx3.__s && typeof ctx3.__s === "object" ? ctx3.__s : null;
    } catch (e) { SEC_TICKERS = null; }
    if (!SEC_TICKERS || !Object.keys(SEC_TICKERS).length)
      console.warn("!! sec-tickers.js did not load — tkExact UNDER-REPORTS by roughly a point");
    if (typeof pooledVehicleRow !== "function")
      console.warn("!! fund-er.js exposes no pooledVehicleRow — the vehicle gate is not applied to tkExact");
    /* Sample by ACK HASH, not by row position (2026-09-18, run #369): the
     * positional 1-in-20 re-phased on every row removed anywhere before it,
     * so v139's 300 junk-row deletions produced a DIFFERENT 85,987-row sample
     * and the trail read 23.21 -> 22.77 while the exact store-wide count
     * went 456,060 -> 456,065. A row's inclusion now depends only on which
     * entry it belongs to, so the number moves only when names or entries
     * actually change. The first line carrying this is not comparable to
     * the ones before it — note the discontinuity in the trail. */
    const ackHash = (a) => { let h = 0; for (const c of a) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
    for (const [ack, e] of Object.entries(entriesByAckCov)) {
      if (!e || !e.confident || !Array.isArray(e.funds)) continue;
      if (ackHash(ack) % 20) continue;
      for (const x of e.funds) {
        const nm = String(x.name || "").trim();
        if (!nm) continue;
        tkSeen++;
        try { if (tickerOf(nm)) tkHit++; } catch { /* a throw is a miss */ }
      }
    }
    /* THE SPLIT THE OWNER ASKED FOR (2026-09-21), and it measures something
     * `tkShare` above does not. tkShare calls fundTickerInfo with ONE
     * argument and the bare stored name — no issuer prefix, no cleaned name,
     * no type — so it is not what a reader sees, and it lumps an EXACT
     * ticker together with a labelled COMPARABLE, which are different claims:
     * "this is the fund you hold" versus "this is what your holding tracks".
     * These two keys run the SAME 1-in-20 ack-hash sample through a
     * RE-IMPLEMENTATION of app.js's lookupTicker — arm for arm, in its order,
     * and that is a claim this file got wrong twice: `f.ftk` and the SEC table
     * were added to the page and not here. Check the arm list against
     * app.js's whenever either moves. The trend is comparable run to run while tkShare
     * keeps its history unbroken. Whole-store exact figures:
     * `node scripts/ticker-sweep.mjs`. */
    let tkEx = 0, tkCo = 0;
    try {
      const lookup = (f) => {
        /* FIRST OF ALL, as app.js does since 2026-12-22: the merge-time ticker
         * DECISION (scripts/lib-ticker-decision.mjs). Where `tkd` exists the
         * page displays it and resolves nothing, so this metric must too — a
         * re-implementation that skips it measures the fallback chain only. */
        if (typeof f.tkd === "string") {
          const at = f.tkd.lastIndexOf(":");
          const t = at >= 0 ? f.tkd.slice(0, at) : "";
          if (at >= 0) return t ? { tk: t.replace(/\*$/, ""), comparable: /\*$/.test(t) } : null;
        }
        /* FIRST, exactly as app.js does: the symbol the merge resolved through
         * the SEC matcher and stored on the row. It runs ahead of every
         * pattern arm there because it CORRECTS one, so a metric that reads it
         * late (or not at all) measures a different chain. */
        if (typeof f.ftk === "string" && f.ftk) return { tk: f.ftk, comparable: false };
        const raw = typeof f.nameRaw === "string" ? f.nameRaw : f.name;
        const iss = f.iss ? String(f.iss).replace(/\*+/g, "").trim() + " " : "";
        const order = /\s\|+\s*$/.test(raw) && raw !== f.name ? [f.name, raw] : [raw, f.name];
        for (const n of order) {
          const hit = (iss ? tickerOf(iss + n, f.type) : null) || tickerOf(n, f.type);
          if (hit) return hit;
          if (order[0] === order[1]) break;
        }
        /* LAST, exactly as app.js:1487 does: the ticker the merge resolved from
         * the SEC file and stored on the row. Without this line the metric is
         * blind BY CONSTRUCTION to the whole SEC path — it read 0 of the
         * 147,835 rows that field already carried, and would have recorded no
         * movement at all for the 2026-09-30 type-gate widening (109,662 rows
         * / 13.7M participants). A coverage metric that cannot see the field
         * it is meant to measure is the "flag nobody can read" shape one
         * column along. `tkShare` is deliberately left alone: it asks
         * `fundTickerInfo` one argument on the bare name and its value is an
         * unbroken history. */
        if (typeof f.stk === "string" && f.stk) return { tk: f.stk, comparable: false };
        /* AND LAST, the generated table, behind the SAME vehicle gate the page
         * applies — `f.tk` stand-down, both name spellings, fund-er.js's own
         * `pooledVehicleRow`. Without the gate this key would count 81 sample
         * rows the page deliberately withholds, which is the opposite error:
         * a metric that reports a claim the reader never sees. */
        if (SEC_TICKERS && !f.tk) {
          const pooled = typeof pooledVehicleRow === "function"
            && (pooledVehicleRow(f.name, f.type || "") || pooledVehicleRow(f.nameRaw, f.type || ""));
          const sec = SEC_TICKERS[(f.iss || "") + "\u0000" + (f.nameRaw || f.name || "")];
          if (!pooled && typeof sec === "string" && sec) return { tk: sec, comparable: false };
        }
        return null;
      };
      for (const [ack, e] of Object.entries(entriesByAckCov)) {
        if (!e || !e.confident || !Array.isArray(e.funds)) continue;
        if (ackHash(ack) % 20) continue;
        for (const x of e.funds) {
          if (!String(x.name || "").trim()) continue;
          let r = null; try { r = lookup(x); } catch { /* a throw is a miss */ }
          if (r && r.tk) { if (r.comparable) tkCo++; else tkEx++; }
        }
      }
    } catch (e) { console.warn("ticker split skipped: " + e.message); }
    if (tkSeen) {
      const pct = +(100 * tkHit / tkSeen).toFixed(2);
      auditCoverage.tkShare = pct;
      auditCoverage.tkSampled = tkSeen;
      auditCoverage.tkExact = +(100 * tkEx / tkSeen).toFixed(2);
      auditCoverage.tkComparable = +(100 * tkCo / tkSeen).toFixed(2);
      console.log(`== FUND LABELLING (same sample, through app.js's arm set incl. the SEC table): exact ${auditCoverage.tkExact}% | comparable ${auditCoverage.tkComparable}% | unlabelled ${(100 - auditCoverage.tkExact - auditCoverage.tkComparable).toFixed(2)}%`);
      console.log(`== TICKER COVERAGE: ${pct}% of published holding rows resolve to a fund (1-in-20 sample of ${tkSeen.toLocaleString()} rows; blank fee cell otherwise)`);
    }
  } catch (e) { console.warn("ticker-coverage sample skipped: " + e.message); }
  console.log(`== LINEUP OVERSHOOT: ${over} published menus sum to >=1.15x plan assets (${overPpl.toLocaleString()} participants; open-defect baseline ${OVER_BASELINE}, must fall)`);
  if (over > OVER_BASELINE)
    flag("high", "lineup-overshoot", `${over} published lineups sum to >=1.15x the plan's own Schedule H assets, up from the ${OVER_BASELINE} measured 2026-09-15 — rows that do not exist have been added: ${worstOver.map((x) => x[1]).join("; ")}`);
  else if (over > 0)
    flag("warn", "lineup-overshoot", `${over} published lineups (${overPpl.toLocaleString()} participants) sum to >=1.15x plan assets — known open defect, see docs/accuracy-log.md 2026-09-15: ${worstOver.slice(0, 3).map((x) => x[1]).join("; ")}`);
  console.log(`== TRUST LINEUP OVERSHOOT: ${overT} confident master-trust menus sum to >=1.15x the TRUST's own assets (${overTPlans} member plans / ${overTPpl.toLocaleString()} participants read them; baseline ${OVER_TRUST_BASELINE} on the v132 store, must fall)`);
  if (overT > OVER_TRUST_BASELINE)
    flag("high", "trust-overshoot", `${overT} master-trust lineups sum to >=1.15x the trust's own assets, up from the ${OVER_TRUST_BASELINE} measured on the v132 store — rows that do not exist are being shown to member plans: ${worstOverT.map((x) => x[1]).join("; ")}`);
  else if (overT > 0)
    flag("warn", "trust-overshoot", `${overT} master-trust lineups (${overTPlans} plans / ${overTPpl.toLocaleString()} participants) sum to >=1.15x trust assets: ${worstOverT.slice(0, 3).map((x) => x[1]).join("; ")}`);

  /* THE FAIR-VALUE NOTE PUBLISHED AS A HOLDING — 2026-10-19, owner-reported.
   *
   * Merus Corporation published `hierarchy Investments measured at net` at
   * 45.8% of its menu, on $10,639,220 that is the note's 2025 and 2024 columns
   * ADDED TOGETHER and appears in no filing. v204 cured that instance (the
   * region had run past the attachment into the notes), but the CLASS is wider
   * and is seeded other ways: Bank Of Marin re-traces on the fixed code still
   * showing `value hierarchy Investments measured at` at 99.6% of its menu.
   *
   * ***NOTHING COULD SEE THIS, AND THAT IS THE POINT OF ADDING IT.***
   * `lineup-overshoot` fires at 1.15x and Merus sat at 0.815 — comfortably
   * inside the band, because the phantom row REPLACED the holdings it was
   * summarising rather than being added to them. The hands-on draw is
   * participant-weighted, so a 194-participant plan is drawn about never. The
   * class was in the data the whole time with no screen pointed at it.
   *
   * The vocabulary is ASC 820's own table labels and the NAV practical-
   * expedient table that follows it. None of them names an investment: a
   * holding is a fund, a trust or a contract, never "Level 2" or "Total assets
   * in the fair value hierarchy". Reported EVERY run like the overshoot checks
   * above — a check whose number is never printed is a check nobody reads —
   * and escalated on a RISE against a baseline written down rather than
   * remembered. It must FALL. */
  const FV_NOTE = /\bfair value hierarchy\b|\bhierarchy\b|investments? measured at net|measured at net asset value|\btotal (?:assets|investments) (?:in|at) (?:the )?fair value|\blevel [123]\b|\bunfunded commitments?\b/i;
  /* 68 is THIS CHECK'S OWN count and not the 69 in the accuracy log: that one
   * is plan-deduplicated over published+SERVED rows through the renderer, this
   * one is ack-keyed over confident entries. Two honest counts of one class,
   * and a baseline keyed to the other population would let a plan appear here
   * without escalating. */
  const FV_BASELINE = 68;             // confident menus, measured 2026-10-19 on the v203 store
  let fvRows = 0, fvPlans = 0, fvPpl = 0;
  const worstFv = [];
  for (const [ack, e] of Object.entries(entriesByAckCov)) {
    if (!e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const hits = e.funds.filter((x) => FV_NOTE.test(String(x.name || "")));
    if (!hits.length) continue;
    const row = byAck.get(ack);
    if (!row) continue;
    const ppl = g(row, "partEOY") || g(row, "participants") || 0;
    const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0) || 1;
    const worst = hits.reduce((a, x) => ((+x.value || 0) > (a ? +a.value : -1) ? x : a), null);
    fvRows += hits.length; fvPlans++; fvPpl += ppl;
    worstFv.push([(+worst.value || 0) / sum, ppl,
      `${g(row, "sponsorName")} ${ppl.toLocaleString()}p ${(100 * (+worst.value || 0) / sum).toFixed(0)}% of menu ("${String(worst.name).slice(0, 34)}")`]);
  }
  // ranked by the SHARE of the menu the phantom carries: a note row at 99% is
  // a different finding from one at 2%, and the share is what says so
  worstFv.sort((a, b) => b[0] - a[0]);
  auditCoverage.fvNote = fvPlans;
  console.log(`== FAIR-VALUE NOTE AS A HOLDING: ${fvRows} rows across ${fvPlans} confident menus (${fvPpl.toLocaleString()} participants; baseline ${FV_BASELINE} measured 2026-10-19, must fall)`);
  if (fvPlans > FV_BASELINE)
    flag("high", "fair-value-note", `${fvPlans} published menus carry a fair-value NOTE label as a holding, up from the ${FV_BASELINE} measured 2026-10-19 — these rows are in no filing: ${worstFv.slice(0, 6).map((x) => x[2]).join("; ")}`);
  else if (fvPlans > 0)
    flag("warn", "fair-value-note", `${fvPlans} published menus (${fvPpl.toLocaleString()} participants) carry a fair-value note label as a holding — known open defect, docs/accuracy-log.md 2026-10-19: ${worstFv.slice(0, 3).map((x) => x[2]).join("; ")}`);

  /* A ROW THAT NAMES NO SINGLE FUND — 2026-12-23, found by the SEC 11-K
   * cross-check (docs/accuracy-log.md "SEVERAL FUNDS MERGED INTO ONE ROW").
   * ConocoPhillips published `Vanguard Target Retirement` at $2.16B (twelve
   * trusts), BMO `Non-Lendable Fund H` at $1.85B (nine LifePath vintages),
   * BellRing `The Vanguard Group` at $32.8M (thirteen trusts), S&P Global its
   * auditor `Ernst & Young LLP` at $3,000,000 (a phone number). Every dollar
   * was present in each, so no sum-based check could move: the witness is the
   * NAME. Shapes (`mergedNameShape` in lib-4i, shared with nothing else so the
   * screen cannot drift from a private copy): a wrap FRAGMENT, a target-date
   * FAMILY stem with no vintage, a bare HOUSE, the AUDITOR's firm. Counted over
   * SERVED menus (own lineup if confident, else the linked trust's), rows at
   * >=5% of the menu (auditor at any share). A house or fragment row is not
   * always a merge — Fidelity's `Fidelity` can be one fund named by its family
   * — so this is a WARN with a written baseline that must FALL, escalated on
   * a rise. Baseline measured on the v219 store, 2026-12-23. */
  /* this check's OWN counts on the v219 store (served menus as audit-data reads
   * them), not a sizing script's; a DOL refresh moves them a little, so a
   * rise is escalated only past 5% + 2 plans — a gate red on every refresh
   * teaches its reader to ignore it */
  const MERGED_BASELINE = { fragment: 336, house: 604, "family-stem": 93, auditor: 3 };
  const mergedBy = {}; const mergedEx = [];
  for (const r of d.plans) {
    const own = g(r, "ack"), mt = g(r, "mtiaAck");
    const pick = [own, mt].find((a) => a && entriesByAckCov[a] && entriesByAckCov[a].confident);
    const e = pick && entriesByAckCov[pick];
    if (!e || !Array.isArray(e.funds) || !e.funds.length) continue;
    const ppl = g(r, "partEOY") || g(r, "participants") || 0;
    const sum = e.funds.reduce((a, x) => a + (+x.value || 0), 0) || 1;
    const shapes = new Set();
    for (const f of e.funds) {
      const sh = mergedNameShape(f.name);
      if (!sh || (sh !== "auditor" && (+f.value || 0) / sum < 0.05)) continue;
      if (!shapes.has(sh)) mergedEx.push([ppl, sh, `${g(r, "sponsorName")} ${ppl.toLocaleString()}p ${sh} "${String(f.name).slice(0, 34)}" ${(100 * (+f.value || 0) / sum).toFixed(0)}%`]);
      shapes.add(sh);
    }
    for (const sh of shapes) { const m = mergedBy[sh] || (mergedBy[sh] = { plans: 0, ppl: 0 }); m.plans++; m.ppl += ppl; }
  }
  mergedEx.sort((a, b) => b[0] - a[0]);
  console.log(`== ROW NAMES NO SINGLE FUND (merged / misnamed): ${Object.entries(mergedBy).map(([k, v]) => `${k} ${v.plans} plans / ${v.ppl.toLocaleString()} ppl (baseline ${MERGED_BASELINE[k] ?? 0})`).join("; ") || "none"}`);
  const mergedRise = Object.entries(mergedBy).filter(([k, v]) => v.plans > Math.ceil((MERGED_BASELINE[k] ?? 0) * 1.05) + 2);
  if (mergedRise.length)
    flag("high", "merged-name", `published menus carrying a row that names no single fund ROSE past the 2026-12-23 baseline (${mergedRise.map(([k, v]) => `${k} ${v.plans} > ${MERGED_BASELINE[k] ?? 0}`).join(", ")}) — several funds may have merged onto one name: ${mergedEx.filter((x) => mergedRise.some(([k]) => k === x[1])).slice(0, 6).map((x) => x[2]).join("; ")}`);
  else if (mergedEx.length)
    flag("warn", "merged-name", `${Object.values(mergedBy).reduce((a, v) => a + v.plans, 0)} plan-shapes publish a row naming no single fund — known open class, docs/accuracy-log.md 2026-12-23: ${mergedEx.slice(0, 3).map((x) => x[2]).join("; ")}`);

  /* FOUR ROW-CORRECTNESS SHAPES FROM THE 2026-12-25/26 INTEGRITY DRAWS, counted
   * every refresh over SERVED menus (own lineup if confident, else the linked
   * trust's). Each is a WARN with a written baseline that must FALL; a rise
   * past 5% + 2 menus is HIGH. Baselines are the v223 store, measured
   * 2026-12-27 before the v224 fixes landed (docs/accuracy-log.md 2026-12-27).
   *   welded-prefix      a name that OPENS with the row above's class line
   *                      (`Retail Class Vanguard Mid-Cap Index Fund`, Lineage)
   *   dup-value          two rows >= $1M within $2 under different names, one
   *                      of them CUSIP- or $-led (an appendix read with its
   *                      schedule, Capital One). The any-name pair count is
   *                      printed too, and is only an UPPER BOUND: Oracle's own
   *                      filing prints a genuine duplicate.
   *   income-caption-row a Schedule H Part II caption as a holding (Delta's
   *                      `NET GAIN(LOSS) ON SALE OF ASSETS AGGREGATE PROCEEDS`)
   *   schd-cct-near-miss a row Schedule D lists as a collective trust within
   *                      +/-$2, unique both ways, still typed something else
   *                      (Alltech 2045). merge-4i retypes these, so it reads 0
   *                      unless the merge arm stops firing. */
  {
    const WELD = /^(?:(?:retail|institutional|inst'?l|instl|investor|admiral|premium|service|advisor|founders)\s+(?:shares?|shr|class)|(?:class|cl)\s+[a-z0-9-]{1,4}|(?:shares|trust|admiral|instl)(?=\s+(?:the\s+)?(?:vanguard|fidelity|american|t\.?\s*rowe|blackrock|schwab|jp|dodge|pimco|metwest|victory|federated|principal)))\s+\S/i;
    const INCOME_CAP = /^(?:net gain\s*\(?\s*loss|aggregate proceeds|aggregate carrying amount|received or receivable|net investment gain)/i;
    const CUSIPISH = /^(?:\$|[0-9][0-9A-Z]{5,8}\b)/;
    const NEAR_SKIP = /^(?:collective trust|company stock|brokerage window|managed account|participant loans|pooled separate account|separate account|stable value \/ gic)$/i;
    const RC_BASELINE = { "welded-prefix": 882, "dup-value": 5, "income-caption-row": 10, "schd-cct-near-miss": 1339 };
    const rc = {}; const rcEx = {}; let dupAll = 0, dupAllPpl = 0, weldExact = 0;
    const bump = (k, ppl, ex) => {
      const m = rc[k] || (rc[k] = { plans: 0, ppl: 0 }); m.plans++; m.ppl += ppl;
      if (!rcEx[k]) rcEx[k] = [];
      if (rcEx[k].length < 6) rcEx[k].push(ex);
    };
    for (const r of d.plans) {
      const own = g(r, "ack"), mt = g(r, "mtiaAck");
      const pick = [own, mt].find((a) => a && entriesByAckCov[a] && entriesByAckCov[a].confident);
      const e = pick && entriesByAckCov[pick];
      if (!e || !Array.isArray(e.funds) || !e.funds.length) continue;
      const ppl = g(r, "partEOY") || g(r, "participants") || 0;
      const who = `${g(r, "sponsorName")} ${ppl.toLocaleString()}p`;
      const weld = e.funds.filter((f) => WELD.test(String(f.name || "")));
      if (weld.length) {
        bump("welded-prefix", ppl, `${who} "${String(weld[0].name).slice(0, 40)}"`);
        weldExact += weld.filter((f) => typeof f.tkd === "string" && /^[^:*]+:/.test(f.tkd)).length;
      }
      const inc = e.funds.find((f) => INCOME_CAP.test(String(f.name || "")));
      if (inc) bump("income-caption-row", ppl, `${who} "${String(inc.name).slice(0, 40)}" $${(+inc.value || 0).toLocaleString()}`);
      const big = e.funds.filter((f) => (+f.value || 0) >= 1e6).sort((x, y) => x.value - y.value);
      let anyDup = false, cuDup = null;
      for (let i = 1; i < big.length; i++) {
        const x = big[i - 1], y = big[i];
        if (y.value - x.value > 2 || String(x.name) === String(y.name)) continue;
        anyDup = true;
        if (!cuDup && (CUSIPISH.test(String(x.name)) || CUSIPISH.test(String(y.name)))) cuDup = [x, y];
      }
      if (anyDup) { dupAll++; dupAllPpl += ppl; }
      if (cuDup) bump("dup-value", ppl, `${who} "${String(cuDup[0].name).slice(0, 28)}" = "${String(cuDup[1].name).slice(0, 28)}" $${(+cuDup[1].value).toLocaleString()}`);
      if (pick === own) {
        const vals = String(g(r, "cctVals") || "").split(" ").map(Number).filter((v) => v > 0);
        if (vals.length) {
          const exact = new Set(vals);
          const miss = e.funds.find((f) => {
            const v = +f.value;
            if (!(v >= 1000) || f.cit || exact.has(v) || NEAR_SKIP.test(String(f.type || ""))) return false;
            const near = vals.filter((x) => Math.abs(x - v) <= 2);
            return near.length === 1 && !e.funds.some((h) => h !== f && Math.abs((+h.value) - near[0]) <= 2);
          });
          if (miss) bump("schd-cct-near-miss", ppl, `${who} "${String(miss.name).slice(0, 36)}" ${miss.type || "untyped"}`);
        }
      }
    }
    const RC_KEYS = ["welded-prefix", "dup-value", "income-caption-row", "schd-cct-near-miss"];
    console.log(`== ROW-CORRECTNESS SHAPES (served menus): ${RC_KEYS.map((k) => `${k} ${(rc[k] || { plans: 0 }).plans} menus / ${((rc[k] || { ppl: 0 }).ppl).toLocaleString()} ppl (baseline ${RC_BASELINE[k]})`).join("; ")}; welded rows with an exact symbol ${weldExact}; any-name dup-value ${dupAll} menus / ${dupAllPpl.toLocaleString()} ppl (upper bound)`);
    for (const [k, v] of Object.entries(rc)) {
      if (v.plans > Math.ceil(RC_BASELINE[k] * 1.05) + 2) flag("high", k, `${v.plans} served menus (${v.ppl.toLocaleString()} ppl) carry the ${k} shape, up from a baseline of ${RC_BASELINE[k]} (2026-12-27): ${rcEx[k].join("; ")}`);
      else flag("warn", k, `${v.plans} served menus (${v.ppl.toLocaleString()} ppl) carry the ${k} shape, known open class, docs/accuracy-log.md 2026-12-27: ${rcEx[k].slice(0, 3).join("; ")}`);
    }
  }

  console.log(`\n== FABRICATED-HOLDING SHAPES: ${genericPlans} generic-named, ${dominantPlans} dominant non-fund`);
  /* THE THRESHOLD IS DELIBERATELY NOT MOVED, and v196 crosses it. Widening
   * `isGenericTypeName` to the measurement-basis family took this count from
   * 214 plans / 438 rows to 238 / 482 ON THE SAME STORE, so the crossing is the
   * audit seeing more of a class that was always published, not new
   * fabrication — and raising a threshold to accommodate one's own widening is
   * how a regression gets normalised. v189 left this number to the owner and
   * wrote that "a later run crossing 230 is a real signal"; this is that run.
   * The flag text says so, because a HIGH that fires every run with no
   * explanation becomes the noise that hides a real one. */
  if (genericPlans > 230) flag("high", "fabricated-name", `${genericPlans} published lineups carry a bare investment-type name holding >=25% of the shown sum (baseline 206 on v104 data; v196's measurement-basis widening re-based the same store 214 -> 238, so the first crossing is EXPECTED — see docs/accuracy-log.md 2026-09-30 and the owner-queued whole-table test) — several real funds have merged onto one name: ${worstGeneric.join(" ")}`);
  if (dominantPlans > 60) flag("high", "fabricated-name", `${dominantPlans} published lineups are one non-fund row carrying >=90% of the sum (baseline 50 on v104 data) — that is not a menu: ${worstDominant.join(" ")}`);
} catch (e) { console.warn("fabricated-holding audit skipped: " + e.message); }

/* RUN COMPLETENESS — did this run actually READ the universe?
 *
 * Every other check here asks whether the data we published is right. None of
 * them asks how much of the data we published this run even looked at, and
 * that gap has now cost two runs. Run #239 was cancelled mid-parse, its merge
 * job committed anyway under `if: always()`, and the branch took a store with
 * 44,466 acks at pv 116 beside 24,237 at pv 117. Run #244 read every ack but
 * 11,495 of their DOWNLOADS failed (16.7%, against 63 = 0.09% in the run an
 * hour earlier) — so a sixth of the universe kept its previous parse while
 * the coverage line went UP and every check below passed. Both stores looked
 * healthy by every metric that existed.
 *
 * CLAUDE.md already names the right test — "check the pv distribution before
 * mirroring, always" — but leaves it to the eye, and the eye is what missed
 * both. The two failure shapes are distinguishable and both are cheap:
 *
 *   pv spread     the run did not FINISH (cancel, crash, time budget). One
 *                 dominant pv plus the chronic ~190-ack old-version tail is
 *                 complete; a second large cohort is partial.
 *   e:"download"  the run finished but could not FETCH. Failures keep the
 *                 stored entry and an old pv (correctly — that is the v37
 *                 protection), so nothing is lost and nothing is refreshed.
 *
 * Neither is automatically a defect: withdrawn-from-bucket filings answer 403
 * permanently and a handful always fail. Both are reasons not to MIRROR, which
 * is why they are HIGH rather than fatal. */
try {
  const S = JSON.parse(readFileSync("lineups-status.json", "utf8")).plans;
  const acks = Object.entries(S);
  const pvCount = new Map();
  let dlFail = 0;
  let exFail = 0;
  for (const [, st] of acks) {
    pvCount.set(st.pv || 0, (pvCount.get(st.pv || 0) || 0) + 1);
    if (st.e === "download") dlFail++;
    /* A THIRD FAILURE SHAPE, and the one that got through: the run FINISHED,
     * fetched everything, and could not EXTRACT. Run #604 carried
     * `e:"pdftotext"` on 68,865 of 69,046 acks — 99.7% of the store — and this
     * block printed `dominant pv 203 covers 68865 (99.7%); 181 download
     * failures (0.26%)`, a clean bill of health, because it enumerated exactly
     * two shapes: a pv spread and a download failure. An extraction failure is
     * neither. Only the publish gate's REPARSE VERDICT caught it.
     * docs/accuracy-log.md 2026-10-09. */
    if (st.e === "pdftotext") exFail++;
  }
  /* KEEP-BEST (2026-12-22): fetch-4i refused to overwrite these acks' stored
   * menus with a worse parse of the same filing (scripts/lib-keepbest.mjs).
   * NAME EVERY ONE — a kept ack is a read this run did not trust, and the
   * keep is only correct while the stored menu is the better reading of the
   * filing. WARN, not HIGH: the store lost nothing. */
  const kept = acks.filter(([, st]) => st.e === "kept-best");
  console.log(`\n== KEEP-BEST: ${kept.length} acks kept their stored lineup over a worse re-read of the same filing`);
  for (const [ack, st] of kept.slice(0, 200)) console.log(`  ${ack} keep#${st.kb || 1}: ${st.kbw || "?"}`);
  if (kept.length) flag("warn", "kept-best", `${kept.length} acks kept their stored lineup over a worse re-read (listed under KEEP-BEST above): ${kept.slice(0, 8).map(([a]) => a).join(" ")}`);
  const [topPv, topN] = [...pvCount].sort((a, b) => b[1] - a[1])[0] || [0, 0];
  const topShare = acks.length ? topN / acks.length : 1;
  const dlShare = acks.length ? dlFail / acks.length : 0;
  const exShare = acks.length ? exFail / acks.length : 0;
  console.log(`\n== RUN COMPLETENESS: ${acks.length} status entries; ` +
    `dominant pv ${topPv} covers ${topN} (${(topShare * 100).toFixed(1)}%); ` +
    `${dlFail} download failures (${(dlShare * 100).toFixed(2)}%); ` +
    `${exFail} UNREADABLE (${(exShare * 100).toFixed(2)}%)`);
  if (topShare < 0.97) {
    const others = [...pvCount].sort((a, b) => b[1] - a[1]).slice(1, 4)
      .map(([v, n]) => `pv ${v}: ${n}`).join(", ");
    flag("high", "partial-store", `only ${(topShare * 100).toFixed(1)}% of acks are at pv ${topPv} (${others}) — ` +
      `this is a PARTIAL re-parse, not a finished one. Do not mirror; re-dispatch and let it complete`);
  }
  if (dlShare > 0.01) {
    flag("high", "download-failures", `${dlFail} filings (${(dlShare * 100).toFixed(1)}%) could not be downloaded this run — ` +
      `they kept their stored parse, so the coverage line below describes the PREVIOUS read of them, not this one. ` +
      `Baseline is under 0.1%; investigate before mirroring`);
  }
  /* An extraction failure destroys the entry (fetch-4i's `record` keeps
   * nothing without funds or features), so unlike a download failure it does
   * NOT fall back to the stored parse. Any non-trivial share means the store
   * now describes filings nobody read. The threshold is deliberately an order
   * of magnitude tighter than `download-failures`: a download 403 is a fact
   * about the EFAST2 bucket and has a 48-ack baseline, where an extraction
   * failure is always ours and the healthy baseline is zero. */
  if (exShare > 0.001) {
    flag("high", "extraction-failures", `${exFail} filings (${(exShare * 100).toFixed(1)}%) were downloaded and could NOT be read ` +
      `(pdftotext). Unlike a download failure this DESTROYS the stored entry rather than preserving it, so the ` +
      `coverage line below describes a store those filings have dropped out of. Check the parse job's toolchain ` +
      `probe before anything else — run #604 lost 60,033 lineups to a missing poppler-utils`);
  }
  auditCoverage.ex = exFail;
  auditCoverage.dl = dlFail;
  auditCoverage.pvTopShare = +(topShare * 100).toFixed(1);
  /* AND `pv` IS THE DOMINANT PER-ACK VERSION, NOT THE ONE IN THIS TREE —
   * measured wrong on run #577, 2026-10-04.
   *
   * The merge job resets to the LATEST fetched branch state before it runs, so
   * a `[skip ci]` PARSER_VERSION bump committed WHILE a run is in flight is in
   * the tree the merge reads. #577's parse shards ran v201 and its merge
   * stamped the trail `pv: 202`, because v202 had landed 24 minutes earlier
   * under `[skip ci]` — the very practice the cadence prescribes for a run in
   * flight. The store itself was honest (68,996 of 69,046 acks at pv 201); only
   * this field lied.
   *
   * That matters because of why the field exists: it was added so a reader
   * could tell whether a PARSER run had occurred. A version number it reports
   * from the TREE answers "what was committed", and the question is "what
   * produced this data". `topPv` already answers the second — it is computed
   * four lines up from the per-ack `pv` the shards write (fetch-4i:441) and is
   * what every completeness test in this file already uses.
   *
   * `...auditCoverage` is spread AFTER the `pv: PARSER_VERSION` default below,
   * so this overrides it, and the default still covers the case where this
   * whole block is skipped. */
  auditCoverage.pv = topPv;
} catch (e) { console.warn("run-completeness audit skipped: " + e.message); }


// LOSS TRIAGE (from merge-4i): every confidence loss whose old parse was
// real-menu-shaped is a HIGH — junk-cleanup losses are expected on guard
// changes, but a lost real menu means the new version broke something.
// Owner directive 2026-08-12: every re-parse must use everything learned
// and produce a provably BETTER version — these two blocks are the proof.
try {
  const triage = readFileSync("losses-triage.txt", "utf8").trim().split("\n").filter(Boolean);
  if (triage.length) {
    for (const a of triage.slice(0, 20))
      flag("high", "reparse-loss", `real-menu-shaped lineup lost confidence this run: ${a} — pull the filing before accepting`);
    if (triage.length > 20)
      flag("high", "reparse-loss", `… and ${triage.length - 20} more real-menu-shaped losses (losses-triage.txt in the merge log)`);
  }
} catch { /* no triage file — merge didn't run in this invocation */ }

/* SOURCE SWAPS that degraded coverage. The loss triage above compares
 * confident to not-confident; this is the case where a plan stays confident
 * while its lineup source changes and the new parse accounts for materially
 * less of the plan. WARN rather than HIGH deliberately: measured on run #254,
 * 157 plans swapped and only 2 degraded, so the population is tiny and a HIGH
 * would drown the four known-baseline findings. It exists so the next one is
 * seen at all — nothing looked at this class before 2026-09-11. */
try {
  const swaps = readFileSync("swaps-degraded.txt", "utf8").trim().split("\n").filter(Boolean);
  for (const line of swaps.slice(0, 20))
    flag("warn", "source-swap-degraded", `lineup moved off its prior-year filing and now covers materially less of the plan: ${line}`);
  if (swaps.length > 20)
    flag("warn", "source-swap-degraded", `… and ${swaps.length - 20} more (swaps-degraded.txt in the merge log)`);
} catch { /* no swaps file — merge didn't run in this invocation */ }

/* ROWS DROPPED FROM A CONFIDENT LINEUP (2026-09-20). The third blind spot:
 * losses-triage sees lineups that vanish, swaps-degraded sees plans that
 * change source, and NEITHER sees a plan that stays confident, keeps its
 * source and publishes fewer rows. v172 deleted $2,153,504,672 from Apple's
 * menu — 7% of the plan, 145,428 participants — as a 27 -> 26 row move, and
 * every check passed. WARN, because a removed FABRICATION also drops the
 * ratio honestly: this is a read-before-you-mirror list, not a verdict. */
try {
  const dropped = readFileSync("rows-dropped.txt", "utf8").trim().split("\n").filter(Boolean);
  for (const line of dropped.slice(0, 20))
    flag("warn", "rows-dropped", `confident lineup lost rows and now covers materially less of the plan: ${line}`);
  if (dropped.length > 20)
    flag("warn", "rows-dropped", `… and ${dropped.length - 20} more (rows-dropped.txt in the merge log)`);
} catch { /* no file — merge didn't run in this invocation */ }

/* THE SUMMARY PRINTS HERE, AFTER THE THREE TRIAGE BLOCKS — it used to print
 * BEFORE them, and so never counted a single one of their findings.
 *
 * Measured on run #416 (2026-09-20): the log tail announced `== HIGH (5)` and
 * `== WARN (543)` while the coverage line the SAME run wrote recorded
 * `high: 6, warn: 546`. The three extra were Thrivent's `reparse-loss` HIGH
 * and the `rows-dropped` WARNs — real findings, correctly computed, written
 * to `audit-high.txt` and to the accuracy trail, and absent from the only
 * output a human actually reads after a run.
 *
 * `swaps-degraded` has been in this file since 2026-09-11 with the stated
 * purpose "it exists so the next one is seen at all". Its WARNs have never
 * once been printed. The check worked; the reporting did not — which is the
 * same computed-and-discarded shape as run #244's silent catches, the
 * Schedule A carrier, and the feature-fallback denominator, and it is the
 * third instance found in this repo by looking rather than by being bitten. */
console.log(`\naudit: ${statTotal} plans, ${entries} lineup entries (${confident} confident)`);
for (const sev of ["high", "warn"]) {
  const all = findings[sev];
  console.log(`\n== ${sev.toUpperCase()} (${all.length})`);
  for (const f of all.slice(0, 40)) console.log("  " + f);
  if (all.length > 40) {
    console.log(`  … and ${all.length - 40} more`);
    /* A FLAG NOBODY CAN READ IS A FLAG THAT DOES NOT EXIST. Class-level findings
     * are raised AFTER the per-plan loop, so they land at the end of the array
     * and the 40-row cut hid them: `boy-count-contradicted` shipped 2026-09-30,
     * counted toward `warn` on every run since, and its text has never once
     * appeared in a run log. The discriminator needs no registry and cannot go
     * stale — a per-plan rule fires many times and a class-level rule fires
     * ONCE, so any rule with a single finding is printed past the cut. */
    const byRule = new Map();
    const ruleOf = (f) => (String(f).match(/^\[([^\]]+)\]/) || [, ""])[1];
    for (const f of all) byRule.set(ruleOf(f), (byRule.get(ruleOf(f)) || 0) + 1);
    for (const f of all.slice(40)) if (byRule.get(ruleOf(f)) === 1) console.log("  " + f);
  }
}

/* AND THE THREE TRIAGE CATEGORIES GET THEIR OWN SECTION, because counting
 * them is not reading them. Moving the summary after the triage blocks fixed
 * the COUNT — 543 -> 546 on the control — and changed nothing a human sees:
 * the WARN list truncates at 40 and these findings are appended last, so they
 * sat at positions 544-546 under 543 routine [yoy] and [counts] lines.
 *
 * These are the only findings that answer "did this version break something
 * for a reader", which is the question asked immediately before a mirror. So
 * they print in full, separately, under a heading that says what to do. */
{
  const CATS = ["reparse-loss", "source-swap-degraded", "rows-dropped", "ticker-conflict"];
  const must = [...findings.high, ...findings.warn]
    .filter((f) => CATS.some((c) => f.includes(`[${c}]`) || f.startsWith(c)));
  if (must.length) {
    console.log(`\n== READ BEFORE MIRRORING (${must.length}) — plans this version changed for the worse, or may have`);
    for (const f of must.slice(0, 60)) console.log("  " + f);
    if (must.length > 60) console.log(`  … and ${must.length - 60} more (losses-triage.txt / swaps-degraded.txt / rows-dropped.txt)`);
  }
}

// REPARSE VERDICT: compare this run's coverage line to the previous one.
// Improvement is the contract; a regression beyond tolerance is a HIGH
// that demands diff-sampling before the data is mirrored to main.
let verdictNote = "";
try {
  // parse per line: one corrupt line must not skip the verdict — a
  // hand-edited rebase line missing its closing brace crashed this block's
  // JSON.parse and silently BYPASSED the publish gate (run 2026-08-18);
  // corrupt lines are a HIGH and the verdict uses the last parseable line
  const hist = [];
  for (const l of readFileSync("docs/coverage-history.jsonl", "utf8").trim().split("\n")) {
    try { hist.push(JSON.parse(l)); }
    catch { flag("high", "coverage-history", `unparseable coverage-history line (fix it — the verdict compared against the line before it): ${l.slice(0, 80)}`); }
  }
  if (hist.length >= 1) {
    /* COMPARE LIKE WITH LIKE (2026-12-22). A merged main data commit can land
     * its trail line LAST while describing a universe this store no longer
     * holds — main's pre-removal line (115,775 plans) sat after the first
     * post-removal line (114,894), so the verdict read the approved removal of
     * 881 older EIN-continuation listings as a -599 regression with no credit
     * to apply (the removed acks were already gone at git HEAD). When the
     * newest line's universe exceeds this one by exactly the removals that
     * data/plans/continuations.json records, step back to the newest line
     * measured on THIS universe size. Any other size change compares as before. */
    let p = hist[hist.length - 1];
    try {
      const nRemoved = Object.keys(JSON.parse(readFileSync("data/plans/continuations.json", "utf8")).removed || {}).length;
      if (nRemoved && p.plans === statTotal + nRemoved) {
        const same = [...hist].reverse().find((h) => h.plans === statTotal);
        if (same) { console.log(`  verdict baseline: newest trail line is the pre-removal universe (${p.plans} plans = ${statTotal} + ${nRemoved} removed); comparing against the newest line on ${statTotal} plans (${same.d}, pv ${same.pv})`); p = same; }
      }
    } catch { /* no map: compare against the newest line, as before */ }
    const c = { confident, match: covTot.match, vesting: covTot.vesting, lineups: covTot.lineup, entries };
    const d = (k, pv) => { const x = c[k] - pv; return `${k} ${x >= 0 ? "+" : ""}${x}`; };
    verdictNote = [d("confident", p.confident), d("match", p.match), d("vesting", p.vesting), d("lineups", p.lineups)].join(", ");
    /* OWNER-APPROVED REMOVALS ARE NOT A REGRESSION (2026-12-22). When prep
     * drops the older listing of an EIN continuation (data/plans/
     * continuations.json), merge purges that listing's lineup entry, so
     * `confident` falls by exactly the confident entries those listings owned
     * — 597 on the first run, which tripped this gate and blocked the commit.
     * Count them against the PRE-merge status (git HEAD) and credit them back;
     * every other loss still counts. A missing map or git read credits 0. */
    const credit = { confident: 0, match: 0, vesting: 0, lineups: 0 };
    try {
      const cont = JSON.parse(readFileSync("data/plans/continuations.json", "utf8")).removed || {};
      const keys = Object.keys(cont);
      if (keys.length) {
        const { execFileSync } = await import("node:child_process");
        const gshow = (path) => JSON.parse(execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8", maxBuffer: 1 << 30 }));
        const prev = gshow("lineups-status.json").plans || {};
        const now = JSON.parse(readFileSync("lineups-status.json", "utf8")).plans || {};
        const gone = new Set(keys.map((k) => cont[k] && cont[k].ack).filter(Boolean));
        for (const a of gone) if (prev[a] && prev[a].c && !(now[a] && now[a].c)) credit.confident++;
        /* match / vesting / lineups are PLAN counts over the universe, so a
         * removed plan takes its answers with it. Re-count exactly what the
         * coverage loop above counts, for the removed plans only, from the
         * PRE-merge universe and lineup shards at git HEAD. */
        const pa = gshow("plans-all.json"); const fi = Object.fromEntries(pa.fields.map((f, i) => [f, i]));
        const shardOf = (ack) => { let h = 0; for (const ch of ack) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return String(h % 64).padStart(2, "0"); };
        const shards = new Map();
        const keySet = new Set(keys);
        for (const r of pa.plans) {
          const k = `${r[fi.ein]}|${r[fi.pn]}`; if (!keySet.has(k) || r[fi.sf]) continue;
          const ack = r[fi.ack]; if (!ack) continue;
          const sh = shardOf(ack); if (!shards.has(sh)) { try { shards.set(sh, gshow(`data/lineups/${sh}.json`)); } catch { shards.set(sh, {}); } }
          const e = shards.get(sh)[ack]; const f = e && e.features;
          if (e && e.confident && e.funds && e.funds.length) credit.lineups++;
          if (!f) continue;
          const zeroEmp = (r[fi.contribEmployer] || 0) === 0;
          if (!zeroEmp && f.match) credit.match++;
          if (f.vesting) credit.vesting++;
        }
      }
    } catch (e) { console.log(`  (continuation credit not computed: ${String(e.message).slice(0, 80)})`); }
    if (credit.confident || credit.match || credit.vesting || credit.lineups)
      console.log(`  verdict credits APPROVED EIN-continuation removals (data/plans/continuations.json): confident ${credit.confident}, match ${credit.match}, vesting ${credit.vesting}, lineups ${credit.lineups}`);
    const removedConf = credit.confident;
    const regress = [];
    if (c.confident - p.confident + removedConf < -200) regress.push(`confident ${c.confident - p.confident} (${removedConf} of it approved continuation removals)`);
    if (c.match - p.match + credit.match < -150) regress.push(`match ${c.match - p.match} (${credit.match} of it approved removals)`);
    if (c.vesting - p.vesting + credit.vesting < -150) regress.push(`vesting ${c.vesting - p.vesting} (${credit.vesting} of it approved removals)`);
    if (regress.length)
      flag("high", "reparse-regression", `coverage regressed vs previous run (${regress.join(", ")}) — justify with sampled losses or roll back before mirroring`);
    console.log(`\n== REPARSE VERDICT vs previous run: ${verdictNote}${regress.length ? "  ⚠ REGRESSED" : "  — improved or held"}`);
  }
} catch { /* first run — no history yet */ }

// Machine-readable accuracy trail: one JSONL line per pipeline run,
// committed with the data — coverage trends are diffable, and a silent
// regression shows up as a dip in the next line rather than needing
// someone to read run logs. audit-high.txt feeds the workflow step that
// keeps the auto-managed "HIGH findings" GitHub issue current.
//
// GATED 2026-09-28, AND THE GATE IS THE POINT. This script reads as a
// REPORTING step — it prints findings and a verdict — and had a write side
// effect on a file CLAUDE.md calls the source of truth for coverage trends.
// Developing one new check meant running it five times, so five lines
// describing no pipeline run landed in the trail, one of them carrying
// `warn: 1970` from a deliberately inverted negative control. They were
// caught only because a stop hook flagged the dirty tree, and reverted; a
// one-line append to a 307-line log is exactly the diff nobody reads.
//
// WHY THE CONDITION IS "CI, UNLESS TOLD OTHERWISE" RATHER THAN AN EXPLICIT
// WORKFLOW FLAG: a flag the workflow must pass is a guard that fails SILENT
// and in the worse direction — forget to wire it and the trail simply stops,
// which takes the REPARSE VERDICT's baseline with it and shows up as nothing
// at all. The merge job is the only place CI runs this (one call site,
// build-data.yml:222), so `GITHUB_ACTIONS` names the pipeline run exactly and
// needs no wiring. WAMPO_RECORD=1 is the deliberate local override, and
// WAMPO_RECORD=0 suppresses it even in CI for a dry run.
const recordTrail = process.env.WAMPO_RECORD === "1"
  || (process.env.GITHUB_ACTIONS && process.env.WAMPO_RECORD !== "0");
try {
  const line = JSON.stringify({
    d: new Date().toISOString().slice(0, 10),
    plans: statTotal, fullForm: covTot.full, entries, confident,
    rk: covTot.rk, match: covTot.match, vesting: covTot.vesting,
    matchQuote: covTot.matchQuote, matchQuoteShown: covTot.matchQuoteShown,
    vestQuote: covTot.vestQuote,
    lineups: covTot.lineup, feeCodesPct: feeCodesShare,
    /* OWNER-REQUESTED INDICATORS (2026-09-21). Three of these were already
     * tallied above and PRINTED and then thrown away every run — the same
     * computed-and-discarded shape as run #244's failure reason and the
     * Schedule A carrier — so no one could diff them.
     *   roth / aftertax : the contribution accounts a reader can be told
     *                     about. PRE-TAX is deliberately absent: elective
     *                     deferrals to a 401(k)/403(b) are pre-tax BY LAW,
     *                     so it is not a coverage question and a metric
     *                     claiming otherwise would be noise at 100%.
     *   menu            : plans with no parsed lineup whose audited NOTES
     *                     still name the options — the honest second-best
     *                     for the investment list.
     *   matchAny        : match formulas extracted REGARDLESS of whether
     *                     employer money flowed. `match` above counts only
     *                     plans that paid, which is the right number for
     *                     "what can we tell a reader" and the wrong one for
     *                     "is the extractor improving" — a version that
     *                     parses 200 more formulas in $0-employer plans
     *                     moves matchAny and leaves match flat. */
    roth: covTot.roth, aftertax: covTot.afterTax, menu: covTot.menu,
    matchAny: covTot.match + covTot.matchInZeroEmp,
    /* cust/custPpl were computed and PRINTED and left out of this object on
     * the first pass — the exact defect these keys were added to end, made
     * once more inside the fix for it. Caught by reading the written line
     * instead of the console output. */
    cust: covTot.custody, custPpl: covTot.custodyPpl,
    high: findings.high.length, warn: findings.warn.length,
    /* WHICH PARSER WROTE THIS LINE — added 2026-10-03, because a recurring
     * question about this project's own cadence turned out to be unanswerable
     * from 374 lines of its own record.
     *
     * Three consecutive dispatches produced byte-identical lines, which raised
     * the obvious question: does an INCREMENTAL run (no version bump) ever move
     * a published number, or is hourly dispatch spending ~10 runner-minutes and
     * 48 doomed S3 requests for nothing? Measured over all 373 consecutive
     * pairs: 51.2% identical, 48.8% moved something, longest identical streak
     * 34 — so a 3-streak is unremarkable and the premise was wrong. **But the
     * measurement cannot answer the question it was built for**, because a
     * PARSER run obviously moves numbers and the line does not say whether one
     * ran. Mixing the two populations is the whole limitation.
     *
     * One field ends that permanently. `pv` is already the completeness test
     * everywhere else in this file; writing it into the trail makes "did an
     * incremental run change anything" a one-pass query over history instead of
     * an unanswerable one. Costs ~10 bytes a run. */
    /* the TREE's version, as a fallback only: the run-completeness block above
     * overrides this with the dominant PER-ACK pv, which is what actually
     * produced the data. See its comment for the #577 case. */
    pv: PARSER_VERSION,
    // dl / pvTopShare: how much of the universe this run actually read.
    // Without them a partial store is indistinguishable from a complete one
    // in the trail, which is how #244's 16.7% download failures read as a
    // clean +160 improvement.
    ...auditCoverage,
  }) + "\n";
  if (recordTrail) appendFileSync("docs/coverage-history.jsonl", line);
  /* `pv` and `pvTopShare` printed OUTSIDE the truncated preview below, because
   * the preview cuts at 160 characters and both sit past it — so the field that
   * says WHICH PARSER produced this store was unreadable from a local run, and
   * the #577 mislabelling could only be found by reading committed JSON.
   * A completeness field nobody can see locally is a field nobody checks. */
  console.log(`  store version: pv ${JSON.parse(line).pv} at ${JSON.parse(line).pvTopShare}% of acks`
    + ` (the dominant PER-ACK pv, not this tree's PARSER_VERSION ${PARSER_VERSION})`);
  /* Say which way it went, every run and in both directions. A guard that is
   * silent when it suppresses is how someone later concludes the trail has
   * stopped working; a guard that is silent when it writes is how the write
   * went unnoticed in the first place. The two suppression REASONS are named
   * separately because they are different facts: a local run is not a
   * pipeline run, while WAMPO_RECORD=0 is a pipeline run told to hold its
   * tongue. The first draft printed "this is not a pipeline run" for both,
   * which is a false statement of a cause — the shape this project keeps
   * finding in its own error codes. */
  console.log(recordTrail
    ? "\naccuracy trail: line APPENDED to docs/coverage-history.jsonl (pipeline run)"
    : "\naccuracy trail: line computed and NOT written — "
      + (process.env.WAMPO_RECORD === "0" ? "suppressed by WAMPO_RECORD=0" : "this is not a pipeline run")
      + ".\n  " + line.trim().slice(0, 160) + (line.trim().length > 160 ? "…" : "")
      + "\n  (set WAMPO_RECORD=1 to record it deliberately)");
  // cap the issue feed — GitHub bodies max out at 65k chars, and a mass
  // finding (like the 500+ lineup-junk sweep) must not break the step
  const highLines = findings.high.length > 150
    ? [...findings.high.slice(0, 150), `… and ${findings.high.length - 150} more (full list in the run log)`]
    : findings.high;
  writeFileSync("audit-high.txt", highLines.join("\n") + (highLines.length ? "\n" : ""));
} catch (e) { console.warn("accuracy trail write skipped: " + e.message); }
