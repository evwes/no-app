/* THE DISPLAY PATH, SLICED FROM app.js RATHER THAN TRANSCRIBED.
 *
 * Rebuilt 2026-10-01 because the previous copy lived in a session scratchpad
 * and a container restart wiped it — the third time that directory has been
 * cleared mid-session, and this file is the instrument every "what does a
 * reader see today" figure on this record goes through.
 *
 * SO IT LIVES IN THE REPO NOW, for the reason `gen-generic-twin.mjs` does: an
 * instrument the project's published numbers depend on is not a scratch file.
 * Losing it cost a cycle twice; rebuilding it is not free, and a rebuilt
 * harness is a NEW harness whose own defects have to be found again (this one
 * threw on any asterisked row until a positive control caught it).
 *
 * Usage:
 *   import { buildRenderer } from "./apppath.mjs";
 *   const R = buildRenderer();                       // the working tree
 *   const B = buildRenderer({ appjs: "/tmp/head/app.js" });   // the BEFORE
 *   const f = { ...row, nameRaw: row.name, name: R.clean(row.name) };
 *   R.renderRow(plan, f, "menu", menuTotal);  // { tk, er, star, shownType, … }
 *
 * ALWAYS run a POSITIVE CONTROL on both sides before trusting a count — a
 * harness that silently reaches no arm reports 0 and looks like good news.
 *
 * WHY IT SLICES. This record carries SEVEN incomplete transcriptions of
 * app.js expressions, each of which produced a published figure that was
 * wrong: the `er` chain missing three suppressors, `stockRow` missing the
 * `!mistypedStock` gate, `loanRow` missing two arms, the `tk` expression
 * itself. A transcription of a shipped expression rots as the expression
 * grows. So nothing here is retyped: the whole prologue of app.js's IIFE up
 * to `__wampoLookupTicker`, three named constants and THE PER-ROW BLOCK OF
 * `filedLineupTable` are all taken as SOURCE TEXT and evaluated.
 *
 * APPJS_PATH lets the BEFORE side load a different app.js (HEAD's), which is
 * the only honest way to measure a change: a before/after harness is only as
 * honest as its "before". Pair it with DISCLOSE_PATH for the same reason —
 * the canonical copy and its twin must both come from the same side.
 */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ROOT = new URL("..", import.meta.url).pathname;

function cut(src, head, tailMarker, what) {
  const a = src.indexOf(head);
  if (a < 0) throw new Error(`apppath: head not found (${what}): ${head.slice(0, 60)}`);
  const b = src.indexOf(tailMarker, a);
  if (b < 0) throw new Error(`apppath: tail not found (${what}): ${tailMarker.slice(0, 60)}`);
  return src.slice(a, b + tailMarker.length);
}

/* one whole line beginning with `head` */
function line(src, head, what) {
  const a = src.indexOf(head);
  if (a < 0) throw new Error(`apppath: line not found (${what}): ${head}`);
  const b = src.indexOf("\n", a);
  return src.slice(a, b);
}

/* THE COMPOSED DISPLAY PATH AS SOURCE TEXT, split out of `buildRenderer`
 * 2026-10-11 so that something other than the evaluator can READ it.
 *
 * `scripts/lib-sec-fingerprint.mjs` needs exactly this string: the region of
 * app.js and fund-er.js that `sec-tickers.js` is a function of. Hashing the
 * WHOLE of app.js would redden on a template or a formatter edit that cannot
 * move a key; hand-listing the resolver's line ranges would be an eighth
 * transcription of a shipped expression. The slice is already the right
 * surface, and it is already maintained here — so the fingerprint asks for it
 * rather than describing it.
 *
 * `buildRenderer` is now a thin wrapper around this, and `scripts/apppath-
 * compose-test.mjs` pins the two together: the composed string must be
 * byte-identical to what the pre-split `buildRenderer` built. */
export function composeSource(opts = {}) {
  const appPath = opts.appjs || process.env.APPJS_PATH || (ROOT + "app.js");
  const app = readFileSync(appPath, "utf8");
  const fundEr = readFileSync(opts.funder || process.env.FUNDER_PATH || (ROOT + "fund-er.js"), "utf8");
  /* THE SOURCED TABLES, ADDED 2026-11-14 BECAUSE WITHOUT THEM THIS HARNESS
   * CANNOT SEE A SOURCED CELL AT ALL.
   *
   * `renderRow` has always returned the PRE-override estimate, so every caller
   * measuring a published fee had to re-apply the lookup by hand -- and that
   * hand-composition is a re-implementation of a shipped expression, which is
   * the thing this file exists to stop. It cost a wrong reading today: a whole
   * fund family was measured as publishing 0.5 against a sourced 0.08 when the
   * page was in fact correct.
   *
   * It matters more now that FUND_VEHICLES exists, because the vehicle path is
   * reached THROUGH the row block rather than after it: a caller cannot
   * compose it from the outside at all. Loading the real asset is the only way
   * the before/after can differ. `fundfacts: false` keeps the old behaviour
   * for a caller that deliberately wants the estimate alone. */
  const wantFacts = opts.fundfacts !== false && process.env.FUND_FACTS_PATH !== "none";
  const fundFacts = wantFacts
    ? readFileSync(opts.fundfacts || process.env.FUND_FACTS_PATH || (ROOT + "fund-facts.js"), "utf8")
    : "const FUND_FACTS = undefined; const FUND_VEHICLES = undefined;";
  /* `sec-tickers.js` IS ONE OF THE PAGE'S SCRIPTS (index.html loads it before
   * app.js), so the default must load it: a harness missing one of the page's
   * globals measures a page that does not exist — `lookupTicker`'s last arm
   * would read `typeof SEC_TICKERS === "undefined"` and every row it answers
   * would come back blank.
   *
   * `secTickers: false` EXISTS FOR EXACTLY ONE CALLER and the reason is a trap
   * worth naming. `scripts/gen-sec-tickers.mjs` GENERATES that table, and its
   * gate is "the page's own chain resolves nothing". Run with the table loaded,
   * the generator would see its own previous output as an answer the page
   * already has, every gain would fall into `already`, and the SECOND run would
   * write an EMPTY table — a generator that silently erases its own work. The
   * generator asserts the flag took effect rather than trusting it. */
  const wantSec = opts.secTickers !== false && process.env.SEC_TICKERS_PATH !== "none";
  const secTickers = wantSec
    ? readFileSync(opts.secTickers || process.env.SEC_TICKERS_PATH || (ROOT + "sec-tickers.js"), "utf8")
    : "";

  /* (1) the prologue: everything from the IIFE's first statement through the
   * lookupTicker hook. That region holds cleanFiledName, the GENERATED twin
   * block (every lib-disclose suppressor), fundER's wrappers, fundERRow and
   * lookupTicker. */
  const prologue = cut(app, '  const $ = (id) => document.getElementById(id);',
    "  window.__wampoLookupTicker = lookupTicker;", "prologue");

  /* (2) three named things the per-row block needs that live after it */
  const tickerName = line(app, "  const TICKER_NAME = {", "TICKER_NAME");
  const sponsorIdx = cut(app, "  let _sponsorTickers = null;", "\n  }\n", "sponsorTickerIndex");
  const loanRowRe = line(app, "  const LOAN_ROW = ", "LOAN_ROW");

  /* (3) THE PER-ROW BLOCK, verbatim: every cell the page computes for one
   * holding, ending at `shownName`. The `return` template that follows is the
   * only thing not taken, and the cells it interpolates are all named here. */
  /* The block ends at `shownName`, whose line changed on 2026-12-15 (the
   * Schedule D name join), so either spelling ends it: a BEFORE side built
   * from an older app.js must still slice. */
  const SHOWN_NEW = '      const shownName = descLoanRow ? "Participant loans" : sdNamed ? f.sdName : f.name;';
  const SHOWN_OLD = '      const shownName = descLoanRow ? "Participant loans" : f.name;';
  const rowBlock = cut(app, "      // a holding Schedule D reports as a collective trust is NOT the",
    app.includes(SHOWN_NEW) ? SHOWN_NEW : SHOWN_OLD, "row block");

  const src = `
${fundEr}
${fundFacts}
${secTickers}
const window = {};
const document = { getElementById: () => null };
let state = { plans: [], lineupTab: {} };
(() => {
  "use strict";
${prologue}
${tickerName}
${sponsorIdx}
${loanRowRe}
  globalThis.__renderRow = function (plan, f, tab, total) {
    /* filedLineupTable's own closure flag, set by the sliced block. Declared
     * here rather than left undeclared: the first version of this harness
     * threw only on rows where the asterisk fired, so every asterisked row
     * would have been absent from a measurement. */
    let starred = false;
    /* The same shape, and found by reading rather than by a failure: the row
     * block also writes sourcedAny and ytdDates, which app.js declares OUTSIDE
     * the slice. Today that assignment is unreachable here because FUND_FACTS
     * is undefined in this context, so the harness survived by accident -- and
     * the moment a caller supplied the sourced table it would have thrown a
     * ReferenceError under "use strict" on every row that resolved a sourced
     * symbol. Declared so the block can RUN; a caller that wants to MEASURE a
     * sourced cell still applies the lookup itself, on this harness's tk and
     * star. NO BACKTICKS: this sits inside the src template literal. */
    let sourcedAny = false;
    let vehicleAny = false;
    /* bandAny joins them for the same reason and was found the same way -- by a
     * ReferenceError on the first row that resolved a band, not by reading.
     * app.js declares it outside the slice, so the slice assigns to a name this
     * context does not have. A real browser is unaffected; only a harness that
     * runs the block in isolation needs it, which is why smoke-test cannot
     * catch this class and a differential can. */
    let bandAny = false;
    const ytdDates = new Set();
${rowBlock}
    /* NO BACKTICKS -- this comment sits inside the src template literal and
     * one ends it. (The file says so already; I did it anyway.)
     * er stays the pre-override ESTIMATE, because callers depend on it and
     * changing its meaning silently would be worse than adding a field.
     * erShown is what the page actually prints, and erSourced / ytdSourced say
     * WHERE it came from -- a ticker's own page, or the trust unit class named
     * by vehicleCls. */
    return { name: shownName, nameClean: f.name, tk, er, star, shownType,
      erShown, erSourced, ytdSourced, sourcedAny, vehicleAny,
      /* typeof, NOT a declaration: the row block declares vehicleCls ITSELF in
       * this same scope, so a let here is a duplicate-declaration SyntaxError
       * on the current file -- while an older app.js does not declare it at
       * all and a bare reference is a ReferenceError. typeof is the one form
       * that reads both. This is what a BEFORE side made of an older app.js
       * costs, and it is the point of having one. */
      vehicleCls: (typeof vehicleCls === "undefined" ? null : vehicleCls),
      sdNamed: (typeof sdNamed === "undefined" ? false : sdNamed),
      vehicleSchd: (typeof vehicleSchd === "undefined" ? false : vehicleSchd),
      mergedInto: (typeof mergedInto === "undefined" ? null : mergedInto),
      liquidated: (typeof liquidated === "undefined" ? false : liquidated),
      /* the identity gate on the name-pattern estimate (2026-12-22), typeof for
       * the BEFORE side's sake like every field above */
      estWithheld: (typeof estWithheld === "undefined" ? false : estWithheld),
      symbolClassConflict: (typeof symbolClassConflict === "undefined" ? false : symbolClassConflict),
      /* typeof for the same reason as vehicleCls: a BEFORE side built from an
       * app.js predating the band does not declare it, and a bare reference is
       * a ReferenceError. An instrument that omits this field cannot see a
       * banded cell at all and would read a band as a blank -- *an omitted
       * ANSWER field makes a hedged page look confident*. */
      band: (typeof bandShown === "undefined" ? null : bandShown),
      /* THE TRAILING CURVE'S SOURCE, 2026-11-17, and typeof for the third time
       * for the third reason that is the same reason: the BEFORE side of this
       * ship's own differential is an app.js that does not declare these, and a
       * bare reference under "use strict" is a ReferenceError on every row.
       *
       * retSourced is the ENTRY the 1Y/3Y/5Y/10Y cells read -- a ticker's
       * FUND_FACTS entry or a trust unit class's FUND_VEHICLES entry -- and
       * retVehicleCls is non-null exactly when it is the latter, which is the
       * difference between "this fund's return" and "this trust class's own
       * return". A caller measuring a published curve reads the horizons off
       * retSourced (with the date at retSourced[h + "AsOf"] || retSourced.rAsOf)
       * and falls back to band[h + "Lo"], which is the page's own per-horizon
       * precedence. */
      retSourced: (typeof retSourced === "undefined" ? null : retSourced),
      retVehicleCls: (typeof retVehicleCls === "undefined" ? null : retVehicleCls),
      value: f.value, pct: total ? (f.value / total) * 100 : null,
      iss: f.iss || "", type: f.type || "",
      flags: { loanRow, descLoanRow, namelessRow, stockRow, mistypedStock,
        gicRow, subtotalRow, annuityRow, contractRow, noPublicPrice, brokRow,
        bankDepositFee, guaranteeOnlyFee, mistypedGuaranteeFee } };
  };
  globalThis.__clean = cleanFiledName;
  globalThis.__setPlans = (ps) => { state.plans = ps; _sponsorTickers = null; };
  globalThis.__hooks = window;
  /* The individual resolvers, for callers that need one cell rather than a row.
   * They are handed out from INSIDE this context so such a caller cannot reach
   * for a second slice of app.js to get them — which is how the superseded
   * scratchpad copy came to exist and to under-report. fundTickerInfo and
   * fundER are fund-er.js's, in scope here, and fundTickerInfo takes
   * (name, type): calling it with ONE argument is a fault this record carries
   * twice, once in audit-data's own ticker metrics. */
  globalThis.__fns = { lookupTicker, fundERRow, fundERFiled, issuerPricedER,
    cleanFiledName, fundER, fundTickerInfo, statedInstitutionalFix,
    pooledVehicleRow: (typeof pooledVehicleRow === "function" ? pooledVehicleRow : null),
    vehicleKeyFor: (typeof vehicleKeyFor === "function" ? vehicleKeyFor : null),
    FUND_VEHICLES: (typeof FUND_VEHICLES === "object" ? FUND_VEHICLES : null) };
})();
`;
  return { src, appPath };
}

export function buildRenderer(opts = {}) {
  const { src, appPath } = composeSource(opts);
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: "apppath:" + appPath });
  return {
    renderRow: ctx.__renderRow, clean: ctx.__clean,
    setPlans: ctx.__setPlans, hooks: ctx.__hooks, fns: ctx.__fns,
  };
}
