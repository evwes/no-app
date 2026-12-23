#!/usr/bin/env node
/* wampo — PINS for the merge-time ticker decision (scripts/lib-ticker-decision.mjs)
 * and its app.js consumer. Every case names the condition that is its ONLY
 * protection, and the mutation block proves each condition load-bearing.
 *
 * MOTIVATING CASES (page-filing-check.mjs, 2026-12-22):
 *   - Fidelity K6: `Fidelity Blue Chip Growth K6` published FBGRX, the retail
 *     fund (fixed in fund-er.js the same day; pinned here so the decision keeps
 *     it), `FID GOVT MMKT K6` published SPAXX where the K6 class is FNBXX, and
 *     MasTec's `FIDELITY LOW PRICED STK FND K6` -> FLKSX.
 *   - Investor vs Admiral: `Vanguard 500 Index Fund Investor Shares` published
 *     VFIAX (Admiral) where Investor is VFINX; `Fidelity Contrafund Class K`
 *     published FCNTX where Class K is FCNKX.
 *   - MasTec's Freedom Index rows: `FIDELITY FREEDOM 2050 INSTL` carrying the
 *     v219 `series` "Fidelity Freedom Index Target Date Series" is the Freedom
 *     INDEX fund's Institutional Premium class, FFOPX — and WITHOUT the series
 *     evidence it must stay undecided (Freedom, Freedom Index and Freedom Blend
 *     all register a 2050 fund).
 * Usage: node scripts/ticker-decision-test.mjs */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildIndex, resolveHolding } from "./match-sec-tickers.mjs";
import { buildRenderer } from "./apppath.mjs";
import { pageDecider, createDecider, formatDecision, parseDecision, guardRefuses, statedClassVerdict } from "./lib-ticker-decision.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fails = [];
const want = (label, got, exp) => { if (got !== exp) fails.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(exp)}`); };

const idx = buildIndex(path.join(ROOT, "sec-funds.json"));
const decide = await pageDecider({ idx });
const D = (row) => formatDecision(decide({ type: "Mutual fund", ...row }));

/* 1. the motivating rows through the decider the merge runs */
want("K6 Blue Chip Growth", D({ name: "Fidelity Blue Chip Growth K6" }), "FBCGX:s");
want("K6 abbreviated Blue Chip", D({ name: "FID BLUE CHIP GR K6" }), "FBCGX:s");
want("MasTec K6 Low-Priced", D({ name: "FIDELITY LOW PRICED STK FND K6" }), "FLKSX:s");
want("K6 Govt MM: the pattern's SPAXX is refused and corrected to the one K6 class", D({ name: "FID GOVT MMKT K6" }), "FNBXX:c");
want("Investor shown Admiral", D({ name: "Vanguard 500 Index Fund Investor Shares" }), "VFINX:s");
want("Investor abbreviated", D({ name: "Vanguard 500 Index Inv" }), "VFINX:s");
want("Admiral stays Admiral (negative control)", D({ name: "Vanguard 500 Index Admiral" }), "VFIAX:s");
want("Contrafund Class K", D({ name: "Fidelity Contrafund Class K" }), "FCNKX:s");
want("MFS Value R3", D({ name: "MFS Value R3" }), "MEIHX:s");
want("MasTec Freedom Index WITH series", D({ name: "FIDELITY FREEDOM 2050 INSTL", series: "Fidelity Freedom Index Target Date Series" }), "FFOPX:x");
want("MasTec Freedom Index WITHOUT series stays undecided", D({ name: "FIDELITY FREEDOM 2050 INSTL" }), null);
want("a pooled vehicle gets no SEC answer", D({ name: "VALIC Vanguard Windsor II Fund", type: "Pooled separate account" }), null);
want("the filed symbol wins", D({ name: "VFINX Vanguard 500 Index Fund Admiral", ftk: "VFINX" }), "VFINX:f");

/* 2. the guard, the same predicate page-filing-check measures with */
want("guard refuses VFIAX for an Investor filing", !!guardRefuses("Vanguard 500 Index Fund Investor Shares", "VFIAX"), true);
want("guard accepts VFINX for an Investor filing", guardRefuses("Vanguard 500 Index Fund Investor Shares", "VFINX"), null);
want("guard does not refuse inside the institutional family", guardRefuses("Fidelity Freedom Index 2050 Instl Prem", "FFOPX"), null);
want("guard does not refuse a series' only class", guardRefuses("Fidelity 500 Index Institutional", "FXAIX"), null);
/* the fund's own name is not a class statement, and a tier word after it names the tier */
want("`Institutional` in the FUND's name: VIIIX is right for `VANG INST INDEX PLUS`", guardRefuses("VANG INST INDEX PLUS", "VIIIX"), null);
want("...and VINIX is refused there (it is the Institutional, not the Plus, class)", !!guardRefuses("VANG INST INDEX PLUS", "VINIX"), true);
want("stated TWICE it is a class: VIIIX refused for `... Institutional Index Fund Institutional Shares`", !!guardRefuses("Vanguard Institutional Index Fund Institutional Shares", "VIIIX"), true);
want("`Inst'l Plus Shr` accepts VTPSX", guardRefuses("Vanguard Total International Stock Index Fund: Inst'l Plus Shr", "VTPSX"), null);
want("a series named `Core Plus` is not an Institutional Plus statement", guardRefuses("Western Asset Core Plus Bond Fund Institutional", "WACPX"), null);
want("`INV GR` is investment grade, not Investor: VFIDX (Admiral) stands", guardRefuses("VANGUARD INT TERM INV GR AD", "VFIDX"), null);
want("...while a real Investor statement still refuses Admiral", !!guardRefuses("Vanguard Intermediate-Term Investment-Grade Fund Inv", "VFIDX"), true);
want("verdict tier for FLPSX on a K6 filing", (statedClassVerdict("FIDELITY LOW PRICED STK FND K6", "FLPSX", false) || {}).tier, "base-class");

/* 3. each reconciliation branch with a hand-built chain, one condition at a time */
const mk = (P, S, pooledFlag = false, opts = {}) => createDecider({ idx: opts.idx || idx,
  resolveHolding: opts.rh || ((i, n) => (S && (typeof S === "function" ? S(n) : S)) || null),
  chain: () => P, pooled: () => pooledFlag });
const S_ = (ticker, comparable = false) => ({ ticker, comparable, series: "" });
let d = mk({ tk: "VFIAX", comparable: false }, S_("VFINX"))({ name: "Vanguard 500 Index Fund Investor Shares", type: "Mutual fund" });
want("SEC exact accepted outranks the pattern", formatDecision(d), "VFINX:s");
d = mk({ tk: "VFIAX", comparable: false }, null)({ name: "Vanguard 500 Index Fund Investor Shares", type: "Mutual fund" });
want("pattern refused, the one registered Investor class corrects it", formatDecision(d), "VFINX:c");
d = mk({ tk: "VTIAX", comparable: false }, null)({ name: "Vgd Ttl Intl Stk Idx Inst Fund", type: "Mutual fund" });
want("an institutional class word is never CORRECTED by inference: hedged", formatDecision(d), "VTIAX*:g");
d = mk({ tk: "VFIAX", comparable: false }, null, true)({ name: "Vanguard 500 Index Fund Investor Shares", type: "Mutual fund" });
want("a pooled row is hedged, never corrected", formatDecision(d), "VFIAX*:g");
d = mk({ tk: "VFIAX", comparable: false }, null)({ name: "Vanguard 500 Index Fund Investor Shares", type: "Collective trust" });
want("a contradicting type cell is hedged, never corrected", formatDecision(d), "VFIAX*:g");
d = mk({ tk: "VFIAX", comparable: false }, S_("VFINX"))({ name: "Vanguard 500 Index Fund Investor Shares", type: "Collective trust" });
want("a contradicting type cell asks no SEC answer", formatDecision(d), "VFIAX*:g");
d = mk({ tk: "DODGX", comparable: true }, null)({ name: "Dodge & Cox Stock", type: "Mutual fund" });
want("a page comparable stands", formatDecision(d), "DODGX*:p");
d = mk(null, S_("DODGX", true))({ name: "Dodge & Cox Stock", type: "Mutual fund" });
want("an SEC comparable alone makes NO decision (sec-tickers.js's guarded comparables stay live)", d, null);
d = mk(null, null)({ name: "Nothing At All Fund", type: "Mutual fund" });
want("nothing answers: no decision", d, null);
/* two accepted exact answers: the one whose class STATES the filed class wins, else the page's */
d = mk({ tk: "VITSX", comparable: false }, S_("VITNX"))({ name: "Vanguard Total Stock Market Index Fund Institutional Shares", type: "Mutual fund" });
want("an SEC answer accepted only VACUOUSLY (another FUND) does not displace a positive page answer", formatDecision(d), "VITSX:p");
d = mk({ tk: "VWELX", comparable: false }, S_("VWENX"))({ name: "Vanguard Wellington Fund", type: "Mutual fund" });
want("no class stated, two different exact answers: the page's stands", formatDecision(d), "VWELX:p");
/* a page COMPARABLE yields only to a POSITIVE class match, and behind a trust issuer only to a hedge */
d = mk({ tk: "WFSPX", comparable: true }, S_("WFSPX"))({ name: "iShares S&P 500 Index Fund", iss: "BlackRock", type: "Mutual fund" });
want("a single-class registry series does not de-asterisk an unstated class", formatDecision(d), "WFSPX*:p");
d = mk({ tk: "VTTVX", comparable: true }, S_("VTTVX"))({ name: "Vanguard Target Retirement 2025 Fund", iss: "Vanguard Fiduciary Trust Company", type: "Mutual fund" });
want("the trustee-issuer vehicle hazard: a page comparable stands", formatDecision(d), "VTTVX*:p");
d = mk({ tk: "SSSYX", comparable: true }, { ticker: "SSSYX", comparable: false, why: "superset+class" })({ name: "State Street Equity 500 Index K", type: "Mutual fund" });
want("a stated class the registry class STATES removes the asterisk", formatDecision(d), "SSSYX:s");
d = mk({ tk: "FCNTX", comparable: true }, S_("FLCNX"))({ name: "Fidelity Contrafund K6", iss: "Fidelity Management Trust Company", type: "Mutual fund" });
want("...but behind a trust-company issuer the RIGHT class is shown hedged", formatDecision(d), "FLCNX*:s");
/* a stated class the series does not REGISTER refuses nothing (refuted by the differential) */
d = mk({ tk: "VTTHX", comparable: false }, null)({ name: "Vanguard Institutional Target Retirement 2035 Fund", type: "Mutual fund" });
want("the merged-away Institutional TR fund keeps its successor's symbol", formatDecision(d), "VTTHX:p");
d = mk({ tk: "PBFKX", comparable: false }, null)({ name: "Victory Pioneer Bond R6", type: "Mutual fund" });
want("a renamed class the registry still spells `K` is not refused", formatDecision(d), "PBFKX:p");
/* Nuveen's renamed Institutional class: a filed `Inst` is R6 (TLHIX), never the new Class I */
d = mk(null, S_("TLHHX"))({ name: "Nuveen Lifecycle Index 2030 Inst", type: "Mutual fund" });
want("Nuveen `Inst` is corrected from the new Class I to the renamed R6", formatDecision(d), "TLHIX:c");
want("...and the guard reads it so", (statedClassVerdict("Nuveen Lifecycle Index 2030 Inst", "TLHHX", false) || {}).tier, "contradicts");
want("...a house that still registers an Institutional class is read as written", guardRefuses("Cohen & Steers Real Estate Securities Fund Institutional", "CSDIX"), null);
/* read off the second differential: three refusals, each a rule's own population */
d = mk({ tk: "VTSAX", comparable: false }, S_("VITNX"))({ name: "Total Stock Market Index Inst.", iss: "Vanguard", type: "Mutual fund" });
want("a REFUSED page answer is not replaced by a vacuously accepted other FUND", formatDecision(d), "VTSAX*:g");
d = mk({ tk: "VMGRX", comparable: false }, null)({ name: "Admiral Vanguard Mid-Cap Growth", type: "Mutual fund" });
want("the sibling-series correction needs a CLASS token: not the Mid-Cap Growth INDEX fund (and the active fund registers one class, so it stands)", formatDecision(d), "VMGRX:p");
want("...asserted through rightTickersFor: no sibling is offered", JSON.stringify((statedClassVerdict("Admiral Vanguard Mid-Cap Growth", "VMGRX", false) || {}).right), "[]");
want("JPMorgan `Instl` is not read as the bare Class I", D({ name: "JPMorgan Mid Cap Value Instl" }) === "JMVSX:s", false);
/* the money-market asset category may take a class correction */
d = mk({ tk: "SPAXX", comparable: false }, null)({ name: "Fidelity Government Money Market Fund Class K6", type: "Cash / short-term" });
want("a `Cash / short-term` K6 row is corrected to the K6 class", formatDecision(d), "FNBXX:c");
d = mk({ tk: "SPAXX", comparable: false }, null)({ name: "Fidelity Government Money Market Fund Class K6", type: "Separate account" });
want("...a vehicle type is not", formatDecision(d), "SPAXX*:g");
/* fullName may fill, and may not launder a class */
d = mk(null, (n) => /Contrafund Class K$/.test(n) ? S_("FCNKX") : null)({ name: "FID CONTRAFUND K", fullName: "Fidelity Contrafund Class K", type: "Mutual fund" });
want("fullName fills where the filed name resolves to nothing", formatDecision(d), "FCNKX:x");
d = mk(null, (n) => /Contrafund Class K$/.test(n) ? S_("FCNKX") : null)({ name: "FID CONTRAFUND K6", fullName: "Fidelity Contrafund Class K", type: "Mutual fund" });
want("fullName must NOT launder a class the filed name states differently", d, null);
d = mk(null, (n) => /^iShares S&P 500 Index Fund$/.test(n) ? S_("WFSPX") : null)({ name: "ISHARES S&P 500 INDEX FD INSTL", fullName: "iShares S&P 500 Index Fund", type: "Mutual fund" });
want("a classless fullName does not route around a stated class the series lacks", d, null);
d = mk(null, (n) => /2030-R$/.test(n) ? S_("RRTCX") : null)({ name: "T. Rowe Price Retirement 2030", fullName: "T.ROWE PRICE RETIREMENT 2030-R", type: "Mutual fund" });
want("a fullName that states the class the filed name omits is taken", formatDecision(d), "RRTCX:x");
d = mk(null, (n) => /2045 I$/.test(n) ? S_("TRIKX") : null)({ name: "T. Rowe Price Ret 2045 Inv", fullName: "T. Rowe Price Retirement 2045 I", type: "Mutual fund" });
want("a fullName stating ANOTHER class than the filed one is refused (Inv -> the I class)", d, null);
d = mk(null, (n) => /^Fidelity International Index Fund$/.test(n) ? S_("FSPSX") : null)({ name: "FIDELITY INTRNTNL INDX INSTL", fullName: "Fidelity International Index Fund", type: "Mutual fund" });
want("...but a one-class fund is taken (FSPSX is the series' only class)", formatDecision(d), "FSPSX:x");
/* series: an answer outside the stated family is refused */
d = mk({ tk: "FFFHX", comparable: false }, S_("FFFHX"))({ name: "FIDELITY FREEDOM 2050", series: "Fidelity Freedom Index Target Date Series", type: "Mutual fund" });
want("series stated, answer outside the family: the SEC answer is refused", formatDecision(d), "FFFHX:p");

/* 4. format round trip */
for (const s of ["FBCGX:s", "VTIAX*:g", ":g"]) want(`round trip ${s}`, formatDecision(parseDecision(s)), s);

/* 5. THE PAGE CONSUMES IT: renderRow over a decided row shows the decision,
 *    withdraws the pattern estimate when the symbol MOVED, and an asterisk
 *    publishes no fee. And an UNDECIDED row renders exactly as before. */
const R = buildRenderer({});
R.setPlans([]);
const row = (name, tkd) => { const f = { name: R.clean(name), nameRaw: name, type: "Mutual fund", value: 1 }; if (tkd) f.tkd = tkd; return R.renderRow({}, f, "menu", 1); };
let r = row("Fidelity Contrafund Class K", "FCNKX:s");
want("page shows the decided symbol", r.tk, "FCNKX");
want("page asserts it", !!r.star, false);
want("page withdraws the estimate priced for FCNTX (the fee is FCNKX's sourced figure or blank)", r.er, null);
r = row("Fidelity Contrafund Class K", null);
want("an undecided row still resolves through the chain (fallback)", r.tk, "FCNTX");
r = row("Vgd Ttl Intl Stk Idx Inst Fund", "VTIAX*:g");
want("a hedged decision shows the asterisk", !!r.star, true);
want("a hedged decision publishes no fee", r.erShown, null);
r = row("Vanguard 500 Index Admiral", "VFIAX:s");
const r0 = row("Vanguard 500 Index Admiral", null);
want("a decision that AGREES with the chain keeps the chain's fee", r.er, r0.er);

/* 6. MUTATIONS — each condition must be load-bearing on its own pin */
{
  const L = await import("./lib-ticker-decision.mjs");
  const saved = [...L.REFUSING_TIERS];
  L.REFUSING_TIERS.clear();
  const dd = mk({ tk: "SPAXX", comparable: false }, null)({ name: "FID GOVT MMKT K6", type: "Mutual fund" });
  if (formatDecision(dd) !== "SPAXX:p") fails.push(`mutation: with the guard emptied the K6 Govt MM row must publish SPAXX, got ${formatDecision(dd)}`);
  for (const t of saved) L.REFUSING_TIERS.add(t);
  const dd2 = mk({ tk: "SPAXX", comparable: false }, null)({ name: "FID GOVT MMKT K6", type: "Mutual fund" });
  if (formatDecision(dd2) !== "FNBXX:c") fails.push(`mutation control: restored guard must correct again, got ${formatDecision(dd2)}`);
}

if (fails.length) { console.error(`ticker-decision-test: ${fails.length} FAILED\n  ` + fails.join("\n  ")); process.exit(1); }
console.log("ticker-decision-test: all pins hold (motivating rows, guard, every branch, page consumer, mutation)");
