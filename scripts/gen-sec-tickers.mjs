#!/usr/bin/env node
/* wampo — GENERATE `sec-tickers.js`, the last-resort symbol table the report
 * consults when its own resolver chain has nothing. 2026-10-09.
 *
 * WHY THIS FILE EXISTS AT ALL. `sec-funds.json` holds 29,406 SEC series/class
 * rows from the Investment Company Series and Class file, with share classes,
 * and `scripts/match-sec-tickers.mjs` resolves filed holding names against it
 * with rules this project trusts (exact-normalized, or filed tokens superset of
 * the series tokens WITH the manager token, never across managers, and an
 * UNSTATED share class gets a labelled comparable rather than a silently chosen
 * class). The page could not ask it: the predicate needs that 29,406-row index
 * and the browser must never download it. So the question is asked HERE, once,
 * over the rows that are actually published, and only the ANSWERS ship.
 *
 * ONLY ASSERTED ANSWERS ARE EMITTED. A `comparable` answer renders an asterisk
 * and a footnote — a whole category of claim, 224,741 rows reaching 59,709,578
 * participants — and publishing it is the owner's decision, not this script's.
 * `--with-comparables` exists only so the refused half can be re-sized; it
 * writes to stdout and never to the asset.
 *
 * THE GATE IS "THE PAGE HAS NOTHING", and it is asked of the page's own
 * `lookupTicker` through the TRACKED harness `scripts/apppath.mjs`, with the
 * row the page passes. Two consequences, both load-bearing:
 *   - a key is emitted only where the page resolves NOTHING, so the table can
 *     never contradict an answer the page already publishes;
 *   - a row carrying `f.tk` — the symbol the FILING's own code stated — is
 *     excluded, because `renderRow` falls back to `f.tk` when `lookupTicker`
 *     returns null (`tk = info ? info.tk : (f.tk || null)`). Measured over all
 *     1,721,920 published rows: 414 such rows exist, and on 87 of them the SEC
 *     answer is a comparable in the BASE class where the filing's own symbol
 *     names the class held (`MFS Growth Fund R2` -> MEGRX, SEC's base MFEGX).
 *     The 25 where SEC answers exactly all answer the SAME symbol. So the
 *     exclusion costs nothing and is what makes "0 swaps" true BY
 *     CONSTRUCTION rather than by luck.
 *
 * THE KEY IS THE TWO RAW CELLS THE PAGE HOLDS, joined by NUL:
 *     (f.iss || "") + "\u0000" + (f.nameRaw || f.name || "")
 * and nothing is normalized on either side. That is deliberate: a normalizer
 * would be a browser TWIN of `match-sec-tickers.mjs`'s `norm`, and this record
 * carries four twins lost to a generator and seven incomplete transcriptions.
 * An exact string match has no twin to drift. The cost is that the table is
 * keyed on spellings and a spelling absent from it resolves to nothing — which
 * is the honest status quo, never a wrong symbol.
 *
 * `f.nameRaw` IS NOT THE STORED NAME. `cleanCostMarkers` (app.js) strips a
 * trailing `N/R` or `$0.00` first and `f.name` is `cleanFiledName(f.nameRaw)`.
 * That expression is sliced out of app.js here rather than retyped.
 *
 * DRIFT, named rather than hidden: the table is a function of three inputs —
 * the lineup store, `sec-funds.json`, and app.js's own resolver chain. A DOL
 * refresh that brings a new spelling leaves that row blank until this is
 * re-run, and a widening of `fund-er.js` leaves a stale key that can never be
 * reached (the arm runs last). Neither direction can publish a wrong symbol.
 * Re-run it after a parser version lands, and commit `sec-tickers.js` plus a
 * re-stamped `index.html`.
 *
 *   node scripts/gen-sec-tickers.mjs            write sec-tickers.js
 *   node scripts/gen-sec-tickers.mjs --check    exit 1 if the asset is stale
 *   node scripts/gen-sec-tickers.mjs --dump N   print N gains (seeded draw)
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import { loadPlans } from "./lib-schema.mjs";
import { buildRenderer } from "./apppath.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { buildIndex, resolveHolding, norm, decodeEntities, assertRegistrantHouses,
  STRUCTURAL, CLASS_WORDS, DESCRIPTIVE, isAssetWord } from "./match-sec-tickers.mjs";
import { buildAfIndex, assertAfFamily, buildFidIndex, buildVgIndex, buildJhIndex,
  assertFamily, afAbbrevAsk, afToks, houseRun,
  buildFidSingleIndex, fidSingleClassAsk } from "./lib-af-abbrev.mjs";
import { codeFingerprint, codeLine, assetFingerprint } from "./lib-sec-fingerprint.mjs";
import { comparableRefusal } from "./lib-comparable-guard.mjs";
import { shareClassToken } from "./lib-disclose.mjs";

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const argv = process.argv.slice(2);
const CHECK = argv.includes("--check");
const WITH_COMP = argv.includes("--with-comparables");
const DUMP = argv.includes("--dump") ? Number(argv[argv.indexOf("--dump") + 1] || 24) : 0;
const SEED = argv.includes("--seed") ? argv[argv.indexOf("--seed") + 1] : "20261009";
const WHY = argv.includes("--why") ? argv[argv.indexOf("--why") + 1] : "";
const OUT = `${ROOT}/sec-tickers.js`;

/* ---------- two expressions sliced from app.js, never transcribed ---------- */
const APP = readFileSync(`${ROOT}/app.js`, "utf8");
function sliced(re, what) {
  const m = APP.match(re);
  if (!m) throw new Error(`gen-sec-tickers: ${what} not found in app.js — the expression moved, refusing to guess`);
  return m;
}
/* cleanCostMarkers DROPS any row whose cleaned name matches ID_ONLY, so a name
 * change can change ROW MEMBERSHIP; a harness that skips the drop counts rows
 * no reader sees. */
const ID_ONLY = vm.runInNewContext(
  sliced(/^ {2}const ID_ONLY = (.*);$/m, "ID_ONLY")[1]);
if (!ID_ONLY.test("CUSIP: 922908363") || ID_ONLY.test("Vanguard 500 Index Fund"))
  throw new Error("gen-sec-tickers: the ID_ONLY slice does not behave like ID_ONLY");
/* the cost-marker strip that produces f.nameRaw from the STORED name. The
 * character class must allow an ESCAPED slash: the shipped literal contains
 * `N\/R`, and `[^/]+` stops dead on it. */
const COST_MARKER = vm.runInNewContext(
  sliced(/f\.nameRaw = f\.name\.replace\((\/(?:\\.|[^/\\])+\/[a-z]*), ""\)/, "cost-marker strip")[1]);
if ("Vanguard 500 Index Fund N/R".replace(COST_MARKER, "").trim() !== "Vanguard 500 Index Fund"
  || "Vanguard N/R Index".replace(COST_MARKER, "") !== "Vanguard N/R Index")
  throw new Error("gen-sec-tickers: the cost-marker slice does not behave like the N/R strip");

/* ---------- the matcher and the page's own chain ---------- */
const idx = buildIndex(`${ROOT}/sec-funds.json`);
/* THE SOURCED REGISTRANT-HOUSE MAP IS GATED HERE, on the `assertAfFamily`
 * precedent below: a sourced entry whose registrant the registry no longer
 * carries is INERT, and an inert entry reads exactly like a working one. It
 * also re-asserts the two-directional property the map's safety rests on, so a
 * registry refresh that hands some other adviser a `PGIM …` series stops this
 * regeneration instead of laundering one house's fund onto another's name. */
{
  const n = assertRegistrantHouses(idx);
  console.error(`registrant-house map OK  (${n} registrants sourced to a house by their own N-CEN)`);
}
/* `secTickers: false` IS NOT OPTIONAL HERE AND IT IS NOT A PERFORMANCE FLAG.
 * This script's gate is "the page's own chain resolves nothing", and the page's
 * chain now ENDS in the table this script writes. Loaded, the generator would
 * read its own previous output as an answer the page already has, every gain
 * would fall into `already`, and the next run would write an EMPTY table —
 * silently, because an empty table publishes exactly what today's page does.
 * So the flag is asserted rather than trusted. */
const { renderRow, clean, setPlans, fns } = buildRenderer({ secTickers: false });
{
  const probe = { name: "Dodge and Cox Stock", nameRaw: "Dodge and Cox Stock", iss: "", type: "Mutual fund", value: 1 };
  if (fns.lookupTicker(probe)) throw new Error("gen-sec-tickers: the harness resolves a name only SEC can answer — secTickers:false did not take effect, and this run would write a table from its own output");
  /* and a POSITIVE control that the rest of the chain is alive, so the line
   * above cannot pass because the whole renderer is broken */
  const live = fns.lookupTicker({ name: "Vanguard 500 Index Fund Admiral Shares",
    nameRaw: "Vanguard 500 Index Fund Admiral Shares", iss: "", type: "Mutual fund", value: 1 });
  if (!live || live.tk !== "VFIAX") throw new Error(`gen-sec-tickers: the harness cannot resolve VFIAX (${JSON.stringify(live)}) — it is not measuring the page`);
}

/* ---------- A POOLED VEHICLE IS NOT THE REGISTERED FUND ----------
 *
 * FOUND BY THE SECOND SEEDED DRAW, 2026-10-09, and it is the single most
 * important thing this script refuses.
 *
 * `fund-er.js:1451` already carries this rule and its comment already names
 * the exact failure: an insurance separate account filed as `VALIC Vanguard
 * Windsor II Fund` resolved to VWNAX with `comparable: false` — "the claim that
 * the plan holds the Vanguard fund itself. It does not; it holds a separate
 * account that invests in it, at the separate account's higher cost." 878 rows
 * / 311,893 participants made that claim before the type arm was widened.
 * `match-sec-tickers.mjs` has the same rule on the NAME (`pooled`), and it
 * cannot see the TYPE cell because `resolveHolding` is never given one.
 *
 * So the page's own policy for a pooled row is **a labelled comparable, never
 * an assertion** — and my first draft returned `comparable: false`
 * unconditionally. Bridgestone's `Fidelity Freedom Blend 2055 Fund Class Z`,
 * typed `Collective trust`, issuer `Fidelity Institutional Asset Management
 * Trust Company`, $8,387,513, would have ASSERTED the mutual fund's FHPEX.
 * The draw was what caught it: the row's own TYPE cell was printed beside the
 * answer. *A count could not have — the symbol is right for the fund and wrong
 * for the vehicle.*
 *
 * THE REMEDY IS REFUSAL, NOT AN ASTERISK. Returning `comparable: true` here
 * would be the owner-gated half of this item arriving by a side door — 224,748
 * rows / 59,710,081 participants of new hedged content is a decision of its
 * own. A withheld row keeps the blank it has today, which is honest.
 *
 * THE PREDICATE IS SLICED FROM fund-er.js, all three of its arms and the
 * TRUST_CLASS constant it needs, because a transcription of a shipped
 * expression rots as the expression grows — and this one has already grown
 * once, from two of the five pooled type values to four. */
{
  const fe = readFileSync(`${ROOT}/fund-er.js`, "utf8");
  const tc = fe.match(/^const TRUST_CLASS = .*$/m);
  const po = fe.match(/^ {2}const pooled = [\s\S]*?\.test\(type \|\| ""\);$/m);
  if (!tc || !po) throw new Error("gen-sec-tickers: could not slice fund-er.js's pooled rule — it moved, refusing to guess");
  vm.runInNewContext(`${tc[0]}\n__out.pooledRow = (name, type) => {\n${po[0]}\n  return !!pooled;\n};`,
    { __out: globalThis });
}
const pooledRow = globalThis.pooledRow;
{
  /* controls in both directions, one per arm, each a case where that arm is
   * the ONLY protection */
  const cases = [
    ["Fidelity Freedom Blend 2055 Fund Class Z", "Collective trust", true],   // TYPE arm only
    ["Vanguard Value Index Adm", "Pooled separate account", true],            // TYPE arm only
    ["Vanguard Target Retirement 2035 Trust I", "Mutual fund", true],         // NAME arm only
    ["TROWEPRICE RETIRE 2035 TR B", "Mutual fund", true],                     // TRUST_CLASS arm only
    ["Vanguard Value Index Adm", "Mutual fund", false],                       // must NOT fire
    ["Fidelity Mid Cap Index Fund", "", false],
  ];
  for (const [n, t, want] of cases) {
    const got = pooledRow(n, t);
    if (got !== want) throw new Error(`gen-sec-tickers: POOLED CONTROL — ${JSON.stringify(n)} / ${JSON.stringify(t)} should be ${want}, got ${got}`);
  }
  console.error("pooled controls OK  (type arm, name arm and TRUST_CLASS arm each pinned alone)");
}

/* ---------- THE REGISTRANT MUST BE ATTESTED BY THE FILING ----------
 *
 * FOUND BY READING THE TABLE THIS SCRIPT WROTE, 2026-10-09, and it is a
 * PRE-EXISTING hole in `match-sec-tickers.mjs` that this call site is the first
 * thing to expose at corpus scale.
 *
 * `(Vanguard Asset Allocation Fund)` resolved to **VCAAX**, asserted, and the
 * SEC registers VCAAX as `VALIC Co I :: Asset Allocation Fund` — A DIFFERENT
 * HOUSE. The superset arm matched because VALIC's series name is the wholly
 * generic `Asset Allocation Fund`, whose tokens the filed name contains, and
 * the leftover `vanguard` was then EXCUSED by the arm's own rule that "a house
 * name the filing states and the registrant's legal name omits" is a
 * legitimate leftover. That rule is right for `American Funds Growth Fund of
 * America`, whose registrant genuinely omits the house — and it never asks
 * whether the registrant is THAT house. So `match-sec-tickers` can cross
 * managers exactly when the registered series name carries no house of its
 * own. CLAUDE.md describes the rule as "never across managers"; that
 * description is true of the exact arm and FALSE of the superset arm.
 *
 * THE GUARD IS NOT A MANAGER TEST, because a manager test was written first
 * and refuted by its own output: `namesManager` works on multi-word phrases
 * (`mfs series`, `dimensional`), so asking "do the filed and registered
 * manager phrases intersect" flagged 69 keys of which ~68 are CORRECT —
 * `Empower Annuity Insurance Company MFS Lifetime 2025 R6` -> LTTKX (Empower
 * is the TRUSTEE prefix, MFS the house), `DFA Real Estate Securities
 * Portfolio` -> DFREX (registrant says `DIMENSIONAL`), `Ishares S&P 500 Index
 * K` -> WFSPX (registrant says `BlackRock Funds III`). *A count keyed on a
 * vocabulary measures the vocabulary.*
 *
 * What the evidence actually supports is weaker and sufficient: THE
 * REGISTRANT'S OWN NAME MUST SAY SOMETHING THE FILING ALSO SAYS. Take
 * `entity :: series`, drop every word that is structural, a share-class word,
 * descriptive or an asset word, keep what is left at three characters or more
 * — the registrant's distinctive vocabulary — and require ONE of those words
 * in the filed name or its issuer cell.
 *   VALIC Co I Asset Allocation Fund -> {valic}, absent from the filing -> REFUSE
 *   MFS SERIES TRUST XII MFS Lifetime 2025 Fund -> {mfs, lifetime, 2025} -> ALLOW
 *   BlackRock Funds III iShares S&P 500 Index Fund -> {blackrock, ishares, 500} -> ALLOW
 *
 * AN EMPTY DISTINCTIVE SET ALLOWS, deliberately. `GROWTH FUND OF AMERICA` and
 * `SHORT-TERM BOND FUND OF AMERICA` are real American Funds funds whose legal
 * names are entirely descriptive; the matcher's own `anonDistinct` already
 * handles that population and refusing it here would withdraw correct answers
 * on no evidence. Where the registrant says nothing distinctive there is
 * nothing to contradict. */
const regRows = JSON.parse(readFileSync(`${ROOT}/sec-funds.json`, "utf8")).funds;
/* ticker -> registry row, for the comparable guard (lib-comparable-guard.mjs),
 * which reads the registry's own "REGISTRANT :: Fund" and class name. */
const REG_BY_TK = new Map();
for (const r of regRows) if (Array.isArray(r) && r[1] && !REG_BY_TK.has(String(r[1]).toUpperCase())) REG_BY_TK.set(String(r[1]).toUpperCase(), r);
const entitiesByTicker = new Map();
for (const r of regRows) {
  const t = r[1];
  if (!entitiesByTicker.has(t)) entitiesByTicker.set(t, []);
  entitiesByTicker.get(t).push(decodeEntities(r[0]));
}
/* THE REGISTRANT'S WORDS ARE TAKEN BOTH NORMALISED AND RAW, because `norm`
 * EXPANDS HOUSE ALIASES and the expansion is one-sided on damaged text.
 * `DFA INVESTMENT DIMENSIONS GROUP INC` normalises to `dimensional investment
 * dimensions group inc` — the alias fires — while the filed `D F A US S m all
 * C ap F u n d` normalises to `d f a us s m all c ap f u n d`, where `dfa` is
 * three separate tokens and no alias can reach it. So the registrant said
 * `dimensional`, the filing said `DFA`, and a correct answer was refused.
 * Found by reading the refusal list, not by any count. */
const distinctiveCache = new Map();
function distinctiveWords(s) {
  if (distinctiveCache.has(s)) return distinctiveCache.get(s);
  const out = new Set();
  const raw = String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (const w of (norm(s) + " " + raw).split(" ")) {
    if (w.length < 3) continue;
    if (STRUCTURAL.has(w) || CLASS_WORDS.has(w) || DESCRIPTIVE.has(w) || isAssetWord(w)) continue;
    out.add(w);
  }
  distinctiveCache.set(s, out);
  return out;
}
/* THE FIRST VERSION ASKED ONLY FOR A WHOLE TOKEN AND REFUSED 25 CORRECT
 * ANSWERS, every one a BROKEN FONT. `F id e lity Large C ap Gro w th In d e x`
 * resolves correctly to FSPGX — `joinCandidates` repairs the split seam — and
 * the attestation then looked for the token `fidelity` in a string that spells
 * it in six pieces. Same for `V anguard Inte rnational V alue Fund`,
 * `D F A R e a l E s ta te S e cu ri ti e s F u n d`, `IN VESCO SMALL CAP
 * GROWTH R6`, `Sch w ab To tal Sto ck M ark e t In d e x Fu n d` and twenty
 * more. ***THE TEST WAS REFUTED BY READING ITS OWN REFUSALS, which a count of
 * them could not have done*** — 75 keys is a number, and only the list says
 * that a third of it is the guard misfiring on OCR damage.
 *
 * So attestation also accepts the word as a SUBSTRING of the filed string with
 * all whitespace removed, which is exactly the damage class and nothing else.
 * `MASS MUTUAL` -> `massmutual` passes for the same reason and is likewise a
 * correct answer the token test refused.
 *
 * IT LEAKS, named: a three-character distinctive word could appear by accident
 * inside a de-spaced name. That direction is safe — attestation is a
 * PERMISSION, so a leak returns the decision to the matcher's own judgment,
 * which is the status quo. A false REFUSAL costs a correct symbol, which is
 * why that is the direction measured and read. */
/* ---------- A BARE REGISTERED NAME MEANS THE BARE CLASS ----------
 *
 * Oracle Corporation (101,985 participants) files `Fidelity Worldwide Fund`
 * and the page publishes NOTHING on $410,529,000, because the matcher answers
 * **FWAFX**, the `Fidelity ADVISOR Worldwide Fund: Class A` — a comparable, and
 * this generator ships assertions only. The registry carries a class whose
 * registered name IS `Fidelity Worldwide Fund`, ticker **FWWFX**, and the
 * filing names exactly that string.
 *
 * The mechanism is `match-sec-tickers.mjs:1306`: with no class word in the
 * filed name `hintsOf` is empty, the class filter is skipped entirely, and the
 * representative falls to `uniq.find(c => c.hint === "a")` — which for every
 * Fidelity retail fund is the ADVISOR product line, a different product sold
 * with a load.
 *
 * ***THE PRINCIPLE IS ALREADY SHIPPED ONE LEVEL UP.*** `match-sec-tickers.mjs`
 * line 1286 narrows a one-word class statement to the class stating only that
 * word, and its comment reads *"a more specific class is a different class, and
 * it is not what a bare mention selects."* The same sentence with "one"
 * replaced by "no" is this arm: **a filing stating NO class word means the
 * class that states none** — and the registry says which class that is, for
 * 376 multi-class series, with **0 series carrying more than one** such class,
 * so there is never a tie to break.
 *
 * THE CONDITION IS STRUCTURAL, NOT A VOCABULARY. `why === "exact+ambiguous"`
 * means the filed name's TOKEN SET EQUALS the series' token set — the `exact`
 * arm's own standard — so the filed name carries no word beyond the series
 * name, and the un-designated class's registered name IS the series name.
 * Together: **the filed name equals that class's registered name, token for
 * token.** That is an identification by the exact arm's own standard, not an
 * inference about an unstated class.
 *
 * THE LOAD-BEARING CONTROL IS THAT FILERS SAY SO WHEN THEY HOLD ANOTHER CLASS,
 * and it is internal. The whole hazard is a 401(k) holding `Class K` — the
 * retirement-plan class — and filing the fund's plain name. Measured over the
 * universe's own spellings for these families, filers state it constantly and
 * in many forms: `FID MID CAP STOCK K6` (28 rows / 239,368 ppl), `FID MID CAP
 * STOCK K` (21 / 87,680), `Fidelity Mid-Cap Stock Fund Class K`, `FID EQUITY
 * INCOME K6` (23 / 104,231), `Fidelity Equity Income Fund - Class K`,
 * `T. Rowe Price Large-Cap Value Fund I Class` (4 / 60,124), `TRP LARGE-CAP
 * VAL I`, `Fidelity Freedom Blend 2050 Fund Class K6`, `… Class Z`. Every one
 * carries an extra token and is therefore outside this arm BY CONSTRUCTION.
 * **So a bare spelling is a statement about the class by omission.**
 *
 * TWO CONDITIONS SELECT THE CLASS, AND AN ASSERTION OF MINE HAD TO FIRE BEFORE
 * I BELIEVED THE SECOND. My sizing compared `className` to the series name with
 * `norm` and reported **0** series carrying more than one un-designated class;
 * the arm keys on `tokens`, which filters NOISE — `fund`, `portfolio`,
 * `account` — and under THAT comparison **42 series carry more than one**.
 * *A population measured through one normalisation is not the population a
 * repair runs under.*
 *
 * ***AND READING THE 42 REFUTED THE VEHICLE CONCLUSION I HAD ALREADY WRITTEN
 * HERE.*** I had recorded that a `Fund`/`Portfolio` difference is only the
 * filer's wording, measured over 127 rows — `State Street Aggregate Bond Index
 * Fund` -> SSAFX `… Index Portfolio`, `Fidelity Real Estate Investment Fund` ->
 * FRESX `… Investment Portfolio` — and for those houses it is. For T. Rowe
 * Price it is a DIFFERENT REGISTERED PRODUCT: `T. Rowe Price Equity Income
 * Fund` is **PRFDX** and `T. Rowe Price Equity Income Portfolio` is
 * **QAAHCX**, a variable-annuity portfolio, and the same pair exists for
 * Mid-Cap Growth (RPMGX / QAMWEX), Blue Chip Growth (TRBCX / QAAAJX), Equity
 * Index 500 (PREIX / QAAGTX), International Stock (PRITX / QAAGYX) and All-Cap
 * Opportunities (PRWAX / QAOSWX). My 127-row screen read only houses where the
 * words coincide and never looked at the counter-population. *A screen that
 * finds its own conclusion in every member it reads has not been shown the
 * members that would refute it.*
 *
 * So the vehicle question is answered by REFUSING the series, not by trusting
 * the words: (1) exactly one class of the series may be TOKENS-equal to the
 * series key — where a `Fund` and a `Portfolio` edition both are, a bare filed
 * name cannot choose between them and *a guess about the class is a guess about
 * the FEE*; and (2) that class must also be NORM-equal to the series name, so a
 * series whose only token-equal class is spelled with the other vehicle noun is
 * refused rather than asserted. Condition (1) catches the generic series name
 * that collapses across registrants ONLY where several of them are
 * un-designated and therefore tie — `Stock Index Fund` holds VSTIX, HSTIX and
 * NOSIX, `Core Bond Fund` holds VCBDX and NOCBX, and VCBDX is the very symbol
 * the issuer-cell arm's pinned VALIC hazard turned on. Where ONE registrant of
 * several has the un-designated class there is no tie, and condition (3) below
 * is the only thing standing between this arm and a cross-registrant
 * assertion.
 *
 * The dangerous vehicle words are refused upstream and independently:
 * `resolveHolding`'s own `pooled` test and this file's sliced `pooledRow` both
 * read the NAME for `trust`/`commingled`/`pool`.
 *
 * `registrantAttested` still runs on the promoted symbol, and `pooledRow` still
 * runs before it, so this arm adds no exemption: it changes WHICH class of an
 * already-identified series is the answer, and nothing else.
 *
 * AND THE ANSWER IS READ OFF `sec.series`, NEVER OFF THE FILED NAME. Sizing it
 * by looking the series up from the filed tokens read Universal Health
 * Services' `Equity-Income Fund` / issuer `Vanguard` — which resolves the
 * VANGUARD series — against a different registrant's series `Equity Income
 * Portfolio`, and would have published **GEQIX** for a Vanguard holding. The
 * resolver uses the issuer cell and a name-keyed lookup cannot, so the two
 * reach different series on the same row. */
const BARE_CLASS = new Map();            // series token key -> the un-designated class
{
  /* `tokens` is not exported, so it is SLICED from the matcher the way this
   * file already slices `pooledRow` from fund-er.js — a transcription of a
   * shipped expression rots as the expression grows, and NOISE has grown. */
  const ms = readFileSync(`${ROOT}/scripts/match-sec-tickers.mjs`, "utf8");
  const mN = ms.match(/const NOISE = new Set\(\[[\s\S]*?\]\);/);
  const mT = ms.match(/const tokens = \(s\) => [^\n]+;/);
  if (!mN || !mT) throw new Error("gen-sec-tickers: could not slice the matcher's NOISE/tokens — refusing to guess");
  const tok = new Function("norm", `${mN[0]}\n${mT[0]}\nreturn tokens;`)(norm);
  if (tok("Fidelity Worldwide Fund").join(" ") !== "fidelity worldwide")
    throw new Error("gen-sec-tickers: the sliced tokens() does not behave as expected");
  const keyOf = (s) => tok(String(s || "")).join(" ");
  let multi = 0, refusedTie = 0, refusedSpelling = 0;
  for (const [k, list] of idx.bySeries) {
    if (list.length < 2) continue;
    multi++;
    const sn = list[0].series || "", sk = keyOf(sn);
    if (!sk) continue;
    /* (1) exactly one class token-equal to the series key */
    const bare = list.filter((c) => keyOf(c.className) === sk);
    if (bare.length > 1) { refusedTie++; continue; }
    if (bare.length < 1) continue;
    /* (2) and spelled the same, so the other vehicle noun is not accepted */
    if (norm(bare[0].className) !== norm(sn)) { refusedSpelling++; continue; }
    BARE_CLASS.set(k, bare[0]);
  }
  console.error(`bare-class index: ${BARE_CLASS.size} of ${multi} multi-class series usable; refused ${refusedTie} for a Fund/Portfolio or cross-registrant TIE, ${refusedSpelling} because the only token-equal class is spelled with another vehicle noun`);
  /* assert what IS invariant — the pin's series must resolve to exactly one —
   * rather than a premise about the whole file that turned out to be false */
  if (!BARE_CLASS.size) throw new Error("gen-sec-tickers: the bare-class index is empty — the registry or the key has moved, refusing to write");
  BARE_CLASS.keyOf = keyOf;
}
/* Promote an ambiguous answer to the series' un-designated class. Returns the
 * ORIGINAL answer unchanged in every other case, so it is additive by
 * construction and can never take a symbol away. */
function bareClassPromote(sec) {
  if (!sec || !sec.comparable || sec.why !== "exact+ambiguous") return sec;
  const b = BARE_CLASS.get(BARE_CLASS.keyOf(sec.series || ""));
  if (!b || b.ticker === sec.ticker) return sec;
  /* (3) THE PROMOTED CLASS MUST BELONG TO THE SAME REGISTRANT AS THE ANSWER
   * THE RESOLVER GAVE, AND ONLY A SEEDED DRAW FOUND THIS.
   *
   * `idx.bySeries` is keyed on the series TOKEN KEY, so several registrants'
   * series collapse into one list. The key `emerging markets equity` holds
   * FIVE classes across THREE registrants: Morgan Stanley Pathway's TEMUX,
   * Morgan Stanley VIF's MSMBX/MEMEX, and GuideStone's GEMYX/GEMZX. The
   * resolver answers **GEMZX\*** — honestly hedged, because the class is
   * ambiguous — and exactly one class in that list is un-designated, TEMUX, so
   * conditions (1) and (2) both PASS and the promotion crossed from GuideStone
   * to Morgan Stanley. On a real row filed `Emerging Markets Equity` with
   * issuer **`GQG Partners`** — a third manager again — the page would have
   * ASSERTED a Morgan Stanley symbol.
   *
   * ***My own comment on condition (1) overclaimed and the draw is what caught
   * it.*** I wrote that the tie test "also disposes of the generic series name
   * that collapses across registrants", and for `Stock Index Fund` (VSTIX,
   * HSTIX, NOSIX) it does — because ALL THREE are un-designated, so they tie.
   * Where only ONE registrant of several has an un-designated class there is no
   * tie to find, and the test is silent. *A condition that catches one instance
   * of a hazard is not a condition against the hazard* — and 23 of the 24 keys
   * drawn were correct, so no count and no sample average would have shown it.
   *
   * The registrant is read off `idx.byTicker`, which is the index's own record
   * of who the symbol belongs to, so this needs no new source. */
  const be = idx.byTicker.get(String(b.ticker).toUpperCase());
  const se = idx.byTicker.get(String(sec.ticker).toUpperCase());
  if (!be || !se || norm(be.entity || "") !== norm(se.entity || "")) return sec;
  return { ...sec, ticker: b.ticker, comparable: false, why: sec.why + "+bare",
    className: b.className };
}
{
  /* controls in both directions, each a case where the condition under test is
   * the ONLY thing deciding the verdict */
  const must = resolveHolding(idx, "Fidelity Worldwide Fund", "");
  if (!must || !must.comparable || must.why !== "exact+ambiguous" || must.ticker !== "FWAFX")
    throw new Error(`gen-sec-tickers: BARE-CLASS PIN — "Fidelity Worldwide Fund" should answer FWAFX* exact+ambiguous, got ${must && must.ticker}${must && must.comparable ? "*" : ""} (${must && must.why}); the matcher has moved`);
  const got = bareClassPromote(must);
  if (got.ticker !== "FWWFX" || got.comparable)
    throw new Error(`gen-sec-tickers: BARE-CLASS PIN — the promotion should assert FWWFX, got ${got.ticker}${got.comparable ? "*" : ""}`);
  /* must NOT fire: a filing that STATES a class reaches a `+class` answer and
   * is not ambiguous at all, so the arm must leave it exactly as it was */
  const stated = resolveHolding(idx, "Fidelity Mid-Cap Stock Fund Class K", "");
  if (stated && bareClassPromote(stated).ticker !== stated.ticker)
    throw new Error("gen-sec-tickers: BARE-CLASS CONTROL — a filing stating Class K must not be promoted");
  /* must NOT fire: a SUPERSET match is not `exact`, so the filed name carries a
   * word the series does not and the token-equality premise does not hold */
  for (const n of ["Fidelity Advisor Worldwide Fund", "Fidelity Worldwide Index Fund"]) {
    const r = resolveHolding(idx, n, "");
    if (r && r.why === "exact+ambiguous" && bareClassPromote(r).ticker !== r.ticker)
      throw new Error(`gen-sec-tickers: BARE-CLASS CONTROL — ${JSON.stringify(n)} is not a bare registered name and must not be promoted`);
  }
  /* SINGLE-PROTECTION CASES FOR THE TWO SELECTION CONDITIONS, drawn FROM the
   * 42 the assertion caught rather than imagined — the record's rule is to
   * measure a guard's blocking population over the live data, and a case
   * protected twice proves neither.
   *
   * (1) THE TIE. `T. Rowe Price Equity Income Fund` is token-equal to BOTH
   *     PRFDX (the fund) and QAAHCX (the variable-annuity portfolio), so the
   *     series must be refused outright. Only condition (1) blocks it:
   *     PRFDX is norm-equal to the series name, so (2) would pass it. */
  if (BARE_CLASS.has(BARE_CLASS.keyOf("T. Rowe Price Equity Income Fund")))
    throw new Error("gen-sec-tickers: BARE-CLASS CONTROL (1) — the T. Rowe Price Equity Income Fund/Portfolio TIE must be refused; PRFDX and QAAHCX are different registered products");
  /* (2) THE SPELLING. `Wireless Portfolio` has one class token-equal to its key
   *     under a DIFFERENT vehicle noun. Only condition (2) can block a series
   *     whose single token-equal class is spelled the other way. */
  for (const s of ["Wireless Portfolio", "Stock Index Fund", "Core Bond Fund", "GROWTH FUND"])
    if (BARE_CLASS.has(BARE_CLASS.keyOf(s)))
      throw new Error(`gen-sec-tickers: BARE-CLASS CONTROL (2) — ${JSON.stringify(s)} must be refused; a generic or cross-vehicle series has no unique un-designated class`);
  /* (3) THE REGISTRANT. `Emerging Markets Equity Fund` passes (1) and (2) — one
   *     un-designated class, spelled the same — and the resolver's own answer
   *     is GuideStone's GEMZX while that class is Morgan Stanley's TEMUX. Only
   *     condition (3) blocks it, which is why it is pinned by the ANSWER and
   *     not by the index: `BARE_CLASS` legitimately holds this key. */
  {
    const r = resolveHolding(idx, "Emerging Markets Equity Fund", "");
    if (!r || !r.comparable || r.why !== "exact+ambiguous")
      throw new Error(`gen-sec-tickers: BARE-CLASS CONTROL (3) — the cross-registrant pin no longer answers exact+ambiguous (got ${r && r.ticker}, ${r && r.why}); re-choose it from the data`);
    if (!BARE_CLASS.has(BARE_CLASS.keyOf("Emerging Markets Equity Fund")))
      throw new Error("gen-sec-tickers: BARE-CLASS CONTROL (3) — the pin must be in BARE_CLASS, or it tests (1)/(2) instead of (3)");
    if (bareClassPromote(r).ticker !== r.ticker)
      throw new Error(`gen-sec-tickers: BARE-CLASS CONTROL (3) — "Emerging Markets Equity Fund" must NOT be promoted across registrants (${r.ticker} -> ${bareClassPromote(r).ticker})`);
  }
}

function registrantAttested(ticker, filedName, iss) {
  const ents = entitiesByTicker.get(ticker) || [];
  if (!ents.length) return false;                 // a symbol we cannot attribute at all
  const n = norm(`${filedName} ${iss || ""}`);
  const said = new Set(n.split(" "));
  const squashed = n.replace(/\s+/g, "");
  for (const e of ents) {
    const d = distinctiveWords(e);
    if (!d.size) return true;                     // registrant says nothing distinctive
    for (const w of d) if (said.has(w) || squashed.includes(w)) return true;
  }
  return false;
}
/* controls, in BOTH directions, on the case that exposed it and on three the
 * refuted manager test got wrong */
{
  const must = [
    ["VCAAX", "(Vanguard Asset Allocation Fund)", "", false],
    ["VMIDX", "VALIC Mid Cap Index Fund", "", true],
    ["LTTKX", "Empower Annuity Insurance Company MFS Lifetime 2025 R6", "", true],
    ["WFSPX", "13,952 Mutual Fund Shares", "Ishares S&P 500 Index K", true],
    ["DFREX", "1,088 Mutual Fund Shares", "DFA Real Estate Securities Portfolio", true],
    ["RFDTX", "Mutual Fund – Target Date 2025 R6 Fund", "American Funds", true],
    /* MUST REFUSE: a generically-named registrant magnetizing another house's
     * fund. Homestead's series is the bare `Intermediate Bond Fund`, and the
     * matcher's own comment records the same registrant doing this with
     * `Short-Term Bond Fund`. Both of these are the filed name naming the
     * OTHER house outright. */
    ["HOIBX", "Vanguard Intermediate Bond Fund", "", false],
    ["HOIBX", "JPMorgan Intermediate Bond Fund", "", false],
    ["HOIBX", "Intermediate Bond Fund", "Voya Financial", false],
    /* the de-spaced clause is the ONLY protection on each of these — the whole
     * token is absent from the filed string, split by a broken font or spelled
     * as two words, and the token-only version of this guard refused all four */
    ["FSPGX", "F id e lity Large C ap Gro w th In d e x", "", true],
    ["SWTSX", "Sch w ab To tal Sto ck M ark e t In d e x Fu n d", "", true],
    ["GTSFX", "IN VESCO SMALL CAP GROWTH R6", "", true],
    ["MKSXX", "Mass Mutual US Government Money Market Fund", "", true],
    /* the RAW-words clause is the only protection on this one: the registrant
     * normalises to `dimensional` and the filing spells `D F A` */
    ["DFSTX", "D F A US S m all C ap F u n d", "", true],
  ];
  for (const [tk, n, iss, want] of must) {
    const got = registrantAttested(tk, n, iss);
    if (got !== want) throw new Error(`gen-sec-tickers: ATTESTATION CONTROL — ${tk} on ${JSON.stringify(n)} / ${JSON.stringify(iss)} should be ${want}, got ${got}`);
  }
  console.error("attestation controls OK  (VCAAX refused; VMIDX, LTTKX, WFSPX, DFREX, RFDTX allowed)");
}

/* ---------- FIXTURES AHEAD OF THE COUNT ----------
 * A must-SEE fixture turns a wrong answer into a refusal; this record has had
 * two implausible screens refused by one before a number was ever read. */
{
  const row = (name, type, iss) => ({ name, nameRaw: name, iss: iss || "", type: type || "Mutual fund", value: 1 });
  /* (1) the SEC side must answer where the page cannot */
  const dc = row("Dodge and Cox Stock");
  if (fns.lookupTicker(dc)) throw new Error("gen-sec-tickers: FIXTURE — the page already resolves `Dodge and Cox Stock`; the SEC answer must be the only one");
  const dcSec = resolveHolding(idx, dc.name, "");
  if (!dcSec || dcSec.ticker !== "DODGX") throw new Error(`gen-sec-tickers: FIXTURE — SEC must answer DODGX for \`Dodge and Cox Stock\`, got ${JSON.stringify(dcSec)}`);
  /* ...and it must answer it as a COMPARABLE, because the SEC registers two
   * classes of that fund and the filing states none. So this row is in the
   * REFUSED half and must NOT appear in the asset — which makes it the control
   * on the asserted-only gate itself. */
  if (!dcSec.comparable) throw new Error("gen-sec-tickers: FIXTURE — `Dodge and Cox Stock` has two registered classes, so the answer must be a comparable; if it is asserted the ambiguity test has moved");
  /* (2) employer stock is no registered series: null on BOTH sides. Without
   * this control a synthetic-plan shortcut would inflate every gain figure. */
  const cc = row("Costco Wholesale Corporation", "Company stock");
  if (fns.lookupTicker(cc)) throw new Error("gen-sec-tickers: FIXTURE — the page must not resolve employer stock from the name");
  if (resolveHolding(idx, cc.name, "")) throw new Error("gen-sec-tickers: FIXTURE — SEC must not resolve employer stock");
  /* (3) a POSITIVE control on the asserted path, so a table that comes back
   * empty is a failing test rather than a finding. */
  const ac = row("American Century Mid Cap Val R6");
  const acSec = resolveHolding(idx, ac.name, "");
  if (!acSec || acSec.comparable || acSec.ticker !== "AMDVX")
    throw new Error(`gen-sec-tickers: FIXTURE — SEC must ASSERT AMDVX for \`American Century Mid Cap Val R6\`, got ${JSON.stringify(acSec)}`);
  console.error("fixtures OK  (page-null + SEC-comparable: Dodge and Cox Stock; null on both: Costco; SEC-asserted: AMDVX)");
}

/* ---------- the published + served pool ----------
 * Both gates, in this order: `lineups-index` bit 1 (the site renders a lineup
 * only when the entry is CONFIDENT), then the SERVING condition — a trust's
 * menu reaches a plan only where the plan's own lineup is unusable. The
 * condition is imported from lib-ledger, the one place it lives. */
const idxFile = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8"));
if (!idxFile.plans || typeof idxFile.plans !== "object")
  throw new Error(`gen-sec-tickers: lineups-index.json has no .plans map; its keys are ${Object.keys(idxFile).join(", ")}`);
const INDEX = idxFile.plans;

const d = loadPlans();
setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));

const members = new Map();
for (const r of d.rows) {
  const o = { sponsorName: d.get(r, "sponsorName"), ein: d.get(r, "ein"), pn: d.get(r, "pn"),
    ticker: d.get(r, "ticker"), ppl: d.get(r, "partEOY") || d.get(r, "participants") || 0,
    ack: d.get(r, "ack"), mtiaAck: d.get(r, "mtiaAck") };
  for (const a of [o.ack, o.mtiaAck]) {
    if (!a) continue;
    if (!members.has(a)) members.set(a, []);
    members.get(a).push(o);
  }
}
const servedBy = (m) => servedLineup(m, INDEX).ack;

/* ---------- the Capital Group abbreviation index, built and ASSERTED ----------
 * `assertAfFamily` throws if the registry-derived family stops being the
 * Capital Group trusts, because that set is the arm's whole safety claim. */
const AF_INDEX = buildAfIndex(regRows);
const AF_FAMILY_N = assertAfFamily(AF_INDEX);
{
  /* controls in BOTH directions, ahead of any count, each a case where the
   * condition under test is the only thing deciding the verdict */
  const must = [
    ["AMERFUNDS 2055 TARG DATERET R6", "RFKTX"],   // house AND product contracted
    ["AMERICAN FUNDS 2055 TARG DATERET R6", "RFKTX"], // product only
    ["AMER FUNDS NEW PERSP R6", "RNPGX"],          // series carrying no house of its own
    ["AMERFUNDS AMER BALANCED - R6", "RLBGX"],     // first-letter rule: NOT Global Balanced
    ["Amer Funds Bond Fnd Amer R6", "RBFGX"],      // internal-elision contraction
    ["AMERFDS 2035 TARG DATE RET-R4", "RDFTX"],    // R-4 is a different class and ticker
    ["American Funds Trgt Date Ret 2055 R6", "RFKTX"],  // the VINTAGE lifted out of position
    ["American Fund Trgt Date Ret 2055 R6", "RFKTX"],   // ... and the SINGULAR house, which blocks nothing
    /* must NOT fire */
    ["MyCompass Amer Fds 2035 Fd R", null],        // a WRAPPER lead, correct as filed
    ["MyCompass Amer Fds 2055 Fd R6", null],
    ["American Century Growth R6", null],          // another house opening with `American`
    ["American Beacon Small Cap Value R6", null],
    ["American Funds Vanguard 500 Index R6", null],   // a foreign house welded in
    ["AMERFUNDS GROWTH R6", null],                // too generic to pin to one series
    ["AMERFUNDS 2030 R6", null],
    ["AMERFUNDS 2025 TARG DATERET R6", null],      // registered as `… Retirement INCOME Fund`
    ["American Funds Trgt Date Ret 2025 R6", null],     // the same rename, through the lift
    ["American Funds Trgt Date Ret 2055 2035 R6", null],// two vintages
    ["American Funds Trgt Date Ret 2099 R6", null],     // a vintage the registry does not carry
  ];
  for (const [n, want] of must) {
    const got = afAbbrevAsk(AF_INDEX, n);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: AF-ABBREV CONTROL — ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  console.error(`af-abbrev controls OK  (family ${AF_FAMILY_N} registrants, ${AF_INDEX.series.size} series)`);
}

/* ---------- THE SAME ARM, THE FIDELITY FAMILY ----------
 * 2026-10-16. The Freedom ladder carries the identical defect and the relation
 * needed no change: `lib-af-abbrev.mjs` is now parameterised by a family
 * (registry marker, house phrase, skippable series words, and whether the CLASS
 * may be matched by the relation as well as by equality), and the Capital Group
 * arm is a thin wrapper over it — asserted at 0 differences over all 644,064
 * distinct strings in the store, against HEAD's own copy of the module.
 *
 * WHAT IS FIDELITY-SPECIFIC IS THE CLASS. Capital Group's designations are CODES
 * that survive normalisation; Fidelity's are WORDS filers contract, so a filed
 * `IPR` can never equal `classKey("Institutional Premium Class")`. The family
 * header carries the whole argument, including why the tokens stay distinct
 * under the relation and why a token that IS a registered designation elsewhere
 * in the family (a bare `K`) must abstain rather than be offered the nearest
 * class.
 *
 * THE HOUSE PHRASE IS ONE WORD, which is weaker than `american funds`, so it was
 * checked by READING rather than by argument: all 21 leading runs the phrase
 * accepts anywhere in the store were enumerated, and the eleven SHORT ones — `f`,
 * `ft`, `fit`, `fl`, `fd`, `fe`, `fei`, `fi`, `flt`, `fdl`, `fdlty`, where
 * another house could hide (`FT` is Franklin Templeton's own abbreviation) — hold
 * 316 distinct names of which the arm answers on ZERO. The product match is what
 * refuses them, which is a structural refusal rather than a blocklist. */
const FID_INDEX = buildFidIndex(regRows);
const FID_FAMILY_N = assertFamily(FID_INDEX);
{
  const must = [
    ["FID FDM IDX 2050 IPR", "FFOPX"],             // class by the RELATION: Institutional Premium
    ["FID FDM IDX 2050 INSTP", "FFOPX"],           // a second contraction of the same class
    ["FID FDM IDX 2050 PRM", "FRLPX"],             // Premier — and NOT Institutional Premium
    ["Fidelity Freedom Index 2050 Premier", "FRLPX"], // spelled out, the undamaged control
    ["Fidelity Freedom 2050 K", "FNSBX"],          // class by EQUALITY, unchanged
    ["FID FREEDOM 2050 K6", "FZTKX"],
    /* must NOT fire */
    ["FID FDM IDX 2050 IPR PRM", null],            // two class claims: ambiguous
    ["FIDELITY FREEDOM INDEX 2050 IN", null],      // a TRUNCATION: Investor or Institutional Premium
    ["FID FDM IDX 2050 PREMIE", null],             // six characters and still a prefix of Premier II
    ["Fidelity Freedom 2050 P", null],             // a one-character class run
    ["FT BEHAV SM-CPEQ R6", null],                 // another house behind a short run
    ["FIT Balanced Portfolio Class C", null],
    ["Fidelity Freedom 2050", null],               // no class stated: a comparable is the owner's
    ["Fidelity 500 Index Fund K6", null],          // outside the family's series
    /* THE SOURCED FORMER NAME (2026-11-13). `Fidelity Freedom Index Income
     * Fund` was renamed `Fidelity Freedom Index Retirement Fund` effective
     * 2025-09-09 (the issuer's own 497: sec.gov/Archives/edgar/data/880195/
     * 000088019525001032/filing11000.htm), and filings written before the
     * rename state the old name the registry no longer carries. */
    ["Fidelity Freedom Index Income Fund Institutional Premium Class", "FFGZX"],
    ["Fidelity Freedom Index Inc Instl Prem", "FFGZX"],
    ["Fidelity Freedom Index Income Premier", "FAPIX"],
    ["Fidelity Freedom Income Fund Class K", "FNSHX"],
    /* …and the alias must NOT invent a name no filing ever stated: a generic
     * `Retirement -> Income` rewrite would reach 13 series of this family. */
    ["Fidelity Managed Income 2015 Fund Class K", null],
    ["Fidelity Sustainable Target Date Income Fund Class K", null],
    /* AND THE SERIES MUST STAY SETTLED BY THE REGISTRY. `INSTL` is not a
     * registered Fidelity class designation and no ACTIVE Freedom series
     * registers an institutional class at all, so these abstain — read against
     * the filings, MasTec's own statements call the aggregate `Fidelity Freedom
     * INDEX Target Date Series` while Aristocrat's expand the same spelling as
     * `Freedom 2050 INSTITUTIONAL Fund` with no `Index` anywhere, and one key
     * serves both. `docs/accuracy-log.md` 2026-11-13. */
    ["FIDELITY FREEDOM 2050 INSTL", null],
    ["FIDELITY FREEDOM INCOME INSTL", null],
    /* and a run that could be the FORMER NAME's own word states no class: the
     * same position `classStated` already takes on `… Index Retirement Inc` */
    ["Fidelity Freedom Index Income Inc", null],
    ["Fidelity Advisor Freedom Income Fund Class I", "FIAFX"],   // equality still answers
  ];
  for (const [n, want] of must) {
    const got = afAbbrevAsk(FID_INDEX, n);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: FID-ABBREV CONTROL — ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  /* ---------- THE ISSUER-CELL ROUTE, asked exactly as `secAsk` asks it -------
   * Must-fire cases are real filed (issuer, name) pairs from the store; the
   * must-abstain list is what bounds the route, and every one of them is a
   * shape that EXISTS in the store rather than an invention: a multi-word
   * custodian cell, a second Fidelity cell that is not the house alone, a
   * foreign issuer, a foreign house welded into the name behind a Fidelity
   * issuer, no class stated, and the ambiguous `IN` truncation. */
  const issMust = [
    [["Fidelity", "Freedom Index 2030 IPR"], "FFEGX"],
    [["Fidelity", "Freedom Index 2050 Instl Prem"], "FFOPX"],
    [["Fidelity", "Freedom Index Income Fund Institutional Premium Class"], "FFGZX"],
    [["FIDELITY", "FREEDOM INDEX 2030 FUND IPR"], "FFEGX"],
    [["Fidelty", "Freedom Index 2030 IPR"], "FFEGX"],          // the filer's typo
    [["Fidelity Advisor", "Freedom 2045 Fund Class I"], "FFFIX"],
    /* must NOT fire */
    [["Fidelity Management Trust Company", "Freedom Index 2030 IPR"], null],
    [["Fidelity Investments", "Freedom Index 2030 IPR"], null],
    [["Vanguard", "Freedom Index 2030 IPR"], null],
    [["State Street", "Freedom Index 2030 IPR"], null],
    [["Fidelity", "Vanguard Freedom Index 2030 IPR"], null],
    [["Fidelity", "Vanguard 500 Index Fund Admiral"], null],
    [["Fidelity", "Freedom Index 2030"], null],
    [["Fidelity", "Freedom Index 2030 IN"], null],
  ];
  for (const [[iss, n], want] of issMust) {
    const got = afAbbrevAsk(FID_INDEX, `${iss} ${n}`);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: FID-ABBREV ISSUER CONTROL — iss=${JSON.stringify(iss)} ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  console.error(`fid-abbrev controls OK  (family ${FID_FAMILY_N} registrants, ${FID_INDEX.series.size} series, ${must.length} name + ${issMust.length} issuer-cell cases)`);
}

/* ---------- THE SAME ARM, THE VANGUARD FAMILY (2026-11-16) ----------
 * Everything family-specific is in `lib-af-abbrev.mjs`'s VG_FAMILY header: the
 * marker (`Admiral Shares`, exactly 28 Vanguard registrants and 0 foreign), the
 * two widenings MEASURED AND REFUSED, the class relation and the structural
 * reason every collective-trust spelling abstains.
 *
 * THE HOUSE PHRASE IS ONE WORD, as Fidelity's is, so the short leading runs the
 * relation accepts are checked by READING rather than by argument — the run
 * report at the end of this file prints every key the arm adds. */
/* ---------- A FIDELITY FUND REGISTERED WITH ONE CLASS (2026-12-16) ---------
 * Naming a single-class fund names its ticker. Asked AFTER every family arm,
 * on the filed name only (never through the issuer cell), so it fills a blank
 * and moves no answer another arm gives. Controls are the read cases: each
 * wrong answer the first version gave is pinned as a must-not. */
const FID1_INDEX = buildFidSingleIndex(regRows);
{
  const must = [
    ["FID EXTD MKT IDX", "FSMAX"], ["Fidelity Total Int Idx Fund", "FTIHX"],
    ["FID INFL-P BD IDX", "FIPDX"], ["FID SMALL CAP GR K6", "FOCSX"],
    ["FID LG CAP GR IDX", "FSPGX"], ["Fidelity Sm Cp Ind Fd", "FSSNX"],
    ["Fidelity Contrafund K", null],                 // Class K of a multi-class fund, NOT the K6 fund
    ["FID BLUE CHIP GRK", null],                     // `grk` must not span `growth k6`
    ["Fidelity Bond Index", null],                   // not the Series Bond Index fund
    ["Fidelity Floating Rate High Income Fund", null], // not the Series fund
    ["Fidelity Advisors Equity Growth A", null],     // not the Advisor Series fund
    ["Fidelity Contrafund", null],                   // multi-class: the class arms' question
    ["Vanguard Extended Market Index", null],        // another house
  ];
  for (const [n, want] of must) {
    const got = fidSingleClassAsk(FID1_INDEX, n);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: FID-SINGLE CONTROL — ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  console.error(`fid-single controls OK  (${FID1_INDEX.series.size} Fidelity series, ${must.length} cases)`);
}
const VG_INDEX = buildVgIndex(regRows);
const VG_FAMILY_N = assertFamily(VG_INDEX);
{
  const must = [
    ["VGD DEVELOPED MARKETS INDEX FUND INSTITUTIONAL", "VTMNX"], // the motivating spelling
    ["VGD DEVELOPED MKTS INDX ADM", "VTMGX"],      // both sides contracted, class by RELATION
    ["VANGUARD DEVELOPED MARKETS INDEX FUND ADMIRAL", "VTMGX"],  // the undamaged control
    ["VGD TOTAL STOCK MKT INDX ADM", "VTSAX"],
    ["VGD MCP INDEX ADM", "VIMAX"],                // `mcp` -> mid cap, one token two words
    ["VGD INTL GROWTH ADM", "VWILX"],
    ["VGD WNDSR ADM", "VWNEX"],                    // Windsor, and NOT Windsor II
    ["VGD WNDSR II ADM", "VWNAX"],                 // ... which is a different fund and fee
    ["Vanguard Total Bond Market Index Fund Instl Plus", "VBMPX"],
    ["VGD TARGET RETIRE 2040 INV", "VFORX"],       // the mutual fund, Investor class stated
    /* must NOT fire */
    ["VGD DEVELOPED MKTS INDX INST", null],        // `INST`: Institutional OR Institutional Plus
    ["Vanguard Developed Markets Index Fund Inst", null],        // ... the same, spelled out
    ["Vanguard 500 Index Fund", null],             // no class stated: a comparable is the owner's
    ["VGD INDEX ADM", null],                       // a product too generic to pin one series
    ["Vanguard Growth Index Fund E", null],        // a one-character class run
    ["500 Index Fund Admiral Shares", null],       // no leading house: that is `admAsk`'s row
    ["Fidelity Vanguard 500 Index Fund Admiral", null],          // a wrapper/foreign lead
    ["Vanguard Fidelity 500 Index Admiral", null], // a foreign house welded in behind ours
    ["Vanguard Institutional Index Fund Institutional Plus", null], // registrant OUT of the family
    /* AND EVERY COLLECTIVE-TRUST SPELLING, which is the vehicle harm this arm
     * must never commit: the registry holds the mutual fund, whose only class is
     * `Investor Shares`, and the trust's unit designations are not abbreviations
     * of it. `VANGUARD TARGET RET 2040 II` matters most — `fund-er.js` resolves
     * that exact spelling to a SOURCED trust unit-class price. */
    ["Vanguard Target Retirement 2040 Trust", null],
    ["Vanguard Target Retirement 2040 Trust I", null],
    ["Vanguard Target Retirement 2040 Trust II", null],
    ["Vanguard Target Retirement 2040 Trust Plus", null],
    ["Vanguard Target Retirement 2040 Trust Select", null],
    ["VANGUARD TARGET RET 2040 II", null],
    ["VGD TGT RETIRE 2040 TR II", null],
  ];
  for (const [n, want] of must) {
    const got = afAbbrevAsk(VG_INDEX, n);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: VG-ABBREV CONTROL — ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  console.error(`vg-abbrev controls OK  (family ${VG_FAMILY_N} registrants, ${VG_INDEX.series.size} series, ${must.length} cases incl. 7 collective-trust spellings)`);
}

/* ---------- THE SAME ARM, THE JOHN HANCOCK FAMILY (2026-11-16) ----------
 * `JHCOCK3 DISCIPLINED VAL MCP R6` -> JVMRX needed two things: this family, and
 * the trailing-digit repair of the LEADING house token (`lib-af-abbrev.mjs`'s
 * LEAD_DIGITS header carries the three narrowings and why the ordering is a
 * scope limit rather than a guard). The marker is `Class NAV`, which is
 * John-Hancock-exclusive at 3 registrants / 87 series, and the class is matched
 * by EQUALITY only — John Hancock's designations are codes. */
const JH_INDEX = buildJhIndex(regRows);
const JH_FAMILY_N = assertFamily(JH_INDEX);
{
  const must = [
    ["JHCOCK3 DISCIPLINED VAL MCP R6", "JVMRX"],   // the motivating spelling, digits and all
    ["JHCOCK DISCIPLINED VAL MCP R6", "JVMRX"],    // ... without the digits
    ["JOHN HANCOCK DISCIPLINED VALUE MID CAP R6", "JVMRX"],      // the undamaged control
    ["John Hancock Disciplined Value Mid Cap Fund Class R6", "JVMRX"],
    ["JOHN HANCOCK DISCIPLINED VALUE R6", "JDVWX"],// a DIFFERENT fund: Mid Cap is not it
    ["JOHN HANCOCK BALANCED R6", "JBAWX"],
    ["JOHN HANCOCK MULTIMANAGER 2040 LIFETIME R6", "JLIIX"],     // `Portfolio` skipped
    ["JOHN HANCOCK 2040 LIFETIME BLEND R6", "JRTWX"],
    ["JOHN HANCOCK 2040 PRESERVATION BLEND R6", "JRRSX"],
    /* must NOT fire */
    ["John Hancock Disciplined Value Mid Cap NAV", null],  // that series registers no Class NAV
    ["John Hancock Disciplined Value Mid Cap 1", null],    // ... nor a Class 1
    ["JHCOCK2 BOND R6", null],                     // no unique series: `bond` pins nothing
    ["JOHN HANCOCK 2040 LIFETIME R6", null],       // Blend or Multimanager: ambiguous
    ["Disciplined Value Mid Cap R6", null],        // no leading house
    ["JOHN HANCOCK VANGUARD DISCIPLINED VALUE R6", null],        // a foreign house welded in
    ["John Hancock Disciplined Value Mid Cap Fund", null],        // no class stated
    /* THE DIGIT STRIP IS THE LEADING TOKEN'S AND A VINTAGE IS NEVER THE LEAD.
     * Asked of the Capital Group family, where the vintage is the whole
     * product: the year must survive in position 2 and must NOT survive welded
     * onto the house, where the arm abstains rather than picking a vintage. */
    ["2040 LIFETIME BLEND R6", null],
  ];
  for (const [n, want] of must) {
    const got = afAbbrevAsk(JH_INDEX, n);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: JH-ABBREV CONTROL — ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  /* the digit repair, asked of the OLDEST family so the narrowing is proved
   * where the vintage is load-bearing rather than where it is decoration */
  const digit = [
    ["AMERFUNDS 2040 TARG DATERET R6", "RFGTX"],   // the vintage is T[1]: untouched
    ["AMERFUNDS2040 TARG DATERET R6", null],       // welded onto the house: the year is LOST
    ["AMERFUNDS2 2040 TARG DATERET R6", "RFGTX"],  // a digit run on the house, year intact
  ];
  for (const [n, want] of digit) {
    const got = afAbbrevAsk(AF_INDEX, n);
    if ((got ? got.ticker : null) !== want)
      throw new Error(`gen-sec-tickers: LEAD-DIGIT CONTROL — ${JSON.stringify(n)} should answer ${want || "nothing"}, got ${got ? got.ticker : "nothing"}`);
  }
  /* and the DIGITS-ONLY leading token is refused BY THE RELATION rather than by
   * a guard: `2040` strips to the empty string, which can satisfy no phrase
   * because every head token must consume at least one phrase word. Asserted,
   * because this is the condition deliberately NOT written. */
  const PH = [["american", "funds"], ["capital", "group"], ["fidelity"], ["vanguard"],
    ["john", "hancock"]];
  for (const [t, want] of [["amerfunds2", 1], ["jhcock3", 1], ["vgd1", 1], ["fid3", 1],
    ["2040", 0], ["", 0], ["x9", 0]])
    if (houseRun([t, "x", "y"], PH) !== want)
      throw new Error(`gen-sec-tickers: LEAD-DIGIT CONTROL — houseRun on a leading ${JSON.stringify(t)} should be ${want}; re-derive the scope limit`);
  console.error(`jh-abbrev controls OK  (family ${JH_FAMILY_N} registrants, ${JH_INDEX.series.size} series, ${must.length} cases + ${digit.length} lead-digit cases)`);
}

const secCache = new Map();
/* AN APOSTROPHE-ELIDED SHARE CLASS LEAVES A STRAY LETTER AND THE MATCHER THEN
 * REFUSES THE WHOLE ROW — 2026-10-10 (05:3xZ).
 *
 * `norm("Inst'l Shares")` is `"institutional l shares"`: the expansion is
 * already in `norm`, and it leaves a one-letter token behind. That token is an
 * unexplained leftover, so `resolveHolding` declines — measured, the same
 * series answers `VINIX*` when the class is spelled out and NOTHING when it is
 * filed as `Inst'l`. So this is not a registry gap; the answer is in the file
 * and one stray letter stands between.
 *
 * FOUR SPELLINGS, EACH ITS OWN RULE, because they are not one class of
 * abbreviation: `Inst'l` is institutional and `Int'l` is INTERNATIONAL, and a
 * single "drop the apostrophe" rule would conflate them. Measured over
 * published+served rows the page resolves nothing for: 1,247 carry one, and
 * repairing the spelling makes the matcher newly answer on **324 rows / 304
 * plans / 1,199,200 participants ASSERTED** plus 194 / 178 / 488,810 comparable
 * — and only the asserted half can ship, because this generator emits
 * assertions and the comparable half is the owner's call.
 *
 * APPENDED AFTER the existing candidates and never substituted for them, so the
 * change is ADDITIVE BY CONSTRUCTION: a row that resolves today resolves first
 * and identically, and a repaired spelling can only ever be consulted where
 * every existing spelling already came back empty. That is the loss profile
 * this record prefers and the reason it sits here rather than in `norm` —
 * `merge-4i` shares that function to write `ftk`, which is consulted FIRST by
 * `lookupTicker` and so can take a symbol AWAY as readily as add one.
 *
 * The issuer is expanded too, because `resolveHolding` reads it. */
const APOS_EXPAND = [
  [/\bInst'l\b/gi, "Institutional"],
  [/\bInt'l\b/gi, "International"],
  [/\bGov't\b/gi, "Government"],
  [/\bNat'l\b/gi, "National"],
];
const aposExpand = (s) => {
  let o = String(s == null ? "" : s);
  for (const [re, to] of APOS_EXPAND) o = o.replace(re, to);
  return o;
};

/* `MEFS` IS `MFS` WITH AN INSERTED E — a filer/OCR typo, not a house. Over all
 * 29,406 registry rows **0 spell MEFS and 695 spell MFS**, so the token names
 * no registered entity and the correction is REGISTRY-ATTESTED rather than
 * guessed; our own store carries both spellings in one cell four times.
 *
 * HOISTED to module scope 2026-10-11 because `registrantAttested` is now asked
 * of it as well as `secAsk` — see ATTESTATION_INPUTS below. */
const deTypo = (x) => String(x == null ? "" : x).replace(/\bMEFS\b/gi, "MFS");

/* ---------- WHICH SPELLING IS `registrantAttested` ASKED OF ----------
 *
 * The guard asks whether the registrant's own distinctive vocabulary appears in
 * the FILED name or issuer cell, and it was asked of `f.nameRaw`/`f.iss` alone.
 * That is right for a filing we have not touched and WRONG for one whose house
 * token we have corrected: it refused the MEFS class on exactly the rows where
 * the house token was the only distinctive evidence, which is the rows the
 * repair exists for. `MEFS Value Fund R6` resolves MEIKX, whose registrant
 * `MFS SERIES TRUST I :: MFS Value Fund` offers the single distinctive word
 * `mfs`, and the filing spells `mefs`. The row the class was found on was in
 * the refused half.
 *
 * SO THE QUESTION IS WHICH REPAIRED SPELLINGS MAY BE ATTESTED AGAINST, AND THE
 * TEST IS NOT "did the filing contain the word" BUT ***DOES THE REPAIR DEPEND
 * ON THE DESTINATION?*** A rewrite that is a pure function of the filed string,
 * fixed before any resolution and blind to which symbol it will reach, cannot
 * be attesting against our own guess about the house. A rewrite that SUPPLIES a
 * house taken from the answer's own registrant is circular by construction.
 *
 * Measured over the whole store (1,730,931 rows / 553,274 distinct cells), per
 * arm, with the transcribed guard first reproducing all 14 of the attestation
 * controls below:
 *
 *   deTypo      PURE function of the filed string, destination-blind. 362 cells
 *               / 474 rows touchable; 117 resolve ASSERTED; attestation moves
 *               41 -> 117, i.e. **76 cells**, and 0 are refused under both.
 *               ALL 76 READ: every one an MFS product under the typo, every
 *               destination an `MFS SERIES TRUST` registrant whose ONLY
 *               distinctive word is `mfs`, every one stating its share class.
 *               SHIPPED.
 *   aposExpand  PURE and destination-blind too, and therefore eligible — and
 *               **MEASURED INERT**: 1,592 cells / 2,547 rows touchable, 232
 *               resolve asserted, and the verdict moves on **0**. Three of its
 *               four expansions produce words `distinctiveWords` drops outright
 *               (`institutional`, `international`, `government` are CLASS_WORDS
 *               or DESCRIPTIVE); only `National` survives the filter, and its
 *               entire live population is `Lincoln Nat'l Life` in the ISSUER
 *               cell — a separate-account platform, where attesting a row on
 *               `national` would be a FALSE permission read off the custodian.
 *               NOT shipped: an arm inert on the data is untested machinery.
 *   houseCore   A REDUCTION of the issuer: it only REMOVES tokens. Attestation
 *               reads `norm(name + " " + iss)`, so the reduced cell's token set
 *               is a SUBSET and the guard asked of it is STRICTLY WEAKER —
 *               it can never admit anything. Asserted over all 15,686 distinct
 *               issuer cells in the store: 0 tokens of any 1-3 leading
 *               reduction absent from `norm(iss)`. NOT shipped, and could not
 *               be.
 *   admAsk      ***CIRCULAR.*** It prefixes a house drawn from the
 *               registry-derived Admiral family — a word chosen from the
 *               ANSWER, which the filing never wrote. Attesting `Vanguard
 *               Growth Index Adm` against VANGUARD INDEX FUNDS is attesting
 *               our own guess. Its 204 refused rows / 144 keys stay refused and
 *               need a different WITNESS, not a different input. NOT shipped.
 *   af-abbrev   Already EXEMPT at the call site, for the stronger reason that
 *               its whole subject is a filed spelling abbreviating the
 *               registrant, so the guard refutes its premise rather than
 *               testing it. Unchanged.
 *
 * THE RELAXATION'S TOUCHABLE POPULATION IS EXACTLY THE ROWS CARRYING A `MEFS`
 * TOKEN, by construction: `deTypo` is the identity on every other string, so
 * the second call is byte-identical to the first and returns the same verdict.
 * That is why the adversarial population is untouched without needing to be
 * measured — `(Vanguard Asset Allocation Fund)` -> VCAAX and the three HOIBX
 * cross-house magnets contain no `MEFS` token — and they are pinned anyway, in
 * the controls below and in scripts/sec-attest-test.mjs. */
const ATTESTATION_INPUTS = [(n, i) => [n, i], (n, i) => [deTypo(n), deTypo(i)]];
function attestedAnySpelling(ticker, filedName, iss) {
  for (const f of ATTESTATION_INPUTS) {
    const [n, i] = f(filedName, iss);
    if (registrantAttested(ticker, n, i)) return true;
  }
  return false;
}
/* CONTROLS, in both directions. The relaxation must ADMIT the typo'd class and
 * must leave every recorded cross-house magnet REFUSED, asserted by name. */
{
  const must = [
    ["MEIKX", "MEFS Value Fund R6", "", true, "the row the MEFS class was found on"],
    ["MVCKX", "MEFS Mid Cap Value R6", "", true, "7 store rows, the class's commonest spelling"],
    ["MGRDX", "MEFS International Growth R6", "", true, "7 store rows"],
    ["VCAAX", "(Vanguard Asset Allocation Fund)", "", false, "VALIC's fund on a Vanguard name"],
    ["HOIBX", "Vanguard Intermediate Bond Fund", "", false, "Homestead magnetizing Vanguard"],
    ["HOIBX", "JPMorgan Intermediate Bond Fund", "", false, "Homestead magnetizing JPMorgan"],
    ["HOIBX", "Intermediate Bond Fund", "Voya Financial", false, "Homestead magnetizing Voya"],
  ];
  for (const [tk, n, iss, want, why] of must) {
    const got = attestedAnySpelling(tk, n, iss);
    if (got !== want)
      throw new Error(`gen-sec-tickers: REPAIRED-SPELLING ATTESTATION CONTROL — ${tk} on ${JSON.stringify(n)} / ${JSON.stringify(iss)} should be ${want} (${why}), got ${got}`);
    /* and the MUST-ADMIT cases must be admitted BY THE REPAIR and not already
     * by the raw spelling, or they test nothing */
    if (want && registrantAttested(tk, n, iss))
      throw new Error(`gen-sec-tickers: REPAIRED-SPELLING ATTESTATION CONTROL — ${tk} on ${JSON.stringify(n)} is already attested on the RAW spelling, so it is protected twice and proves neither`);
  }
  console.error("repaired-spelling attestation controls OK  (3 MEFS rows admitted BY the repair; VCAAX and 3 HOIBX magnets still refused)");
}

/* A CUSTODIAN'S OWN WORDS IN THE ISSUER CELL BLOCK THE HOUSE THEY CARRY, AND
 * THEY BLOCK IT TWO INDEPENDENT WAYS — measured, not reasoned:
 *
 *   iss "Vanguard Fiduciary Trust"         -> no answer
 *   iss "Vanguard Fiduciary Trust Company" -> no answer
 *   iss "Vanguard Group"                   -> no answer
 *   iss "Vanguard"                         -> VINIX
 *
 * `resolveFaithful` prepends the issuer IN FULL and hands the composed string
 * to `resolve`, whose first act is to test that string for `\btrust\b` and
 * friends — so a custodian named `… Trust` makes the row read as a COLLECTIVE
 * TRUST, which the matcher must never assert a registered fund for. That is
 * mechanism one, and it is the custodian's word doing it, not the holding's.
 * Mechanism two is plainer: `Group`, `Company`, `Fiduciary` are left as
 * unexplained leftover tokens and the superset arm declines.
 *
 * THE REDUCTION IS REGISTRY-ATTESTED, NOT A VOCABULARY. This record has twice
 * measured a guessed word list as harmful here (`inv.` -> `Investment` gave 9
 * false positives of 21 rows), so the house core is the LONGEST leading 1-3
 * token phrase of the issuer that the registry itself registers as a manager —
 * exactly the shape `leadManager` already uses on the filed name. Longest
 * first, so `American Funds Fiduciary Trust` reduces to `american funds` and
 * never to a bare `american`.
 *
 * APPENDED LAST, so it is ADDITIVE BY CONSTRUCTION: a row that resolves under
 * any existing spelling resolves first and identically, and the reduced issuer
 * can only ever be consulted where every existing candidate came back empty.
 * It returns null when the reduction changes nothing, so a bare-house issuer
 * adds no candidate at all.
 *
 * THE HAZARD IS NAMED AND IS WHY THE MEASUREMENT MUST READ A DRAW RATHER THAN A
 * COUNT: this record has three times found that the issuer cell routinely holds
 * the CUSTODIAN rather than the manager, and reducing a custodian to its house
 * core supplies a house the holding may not belong to. Reducing makes that
 * failure MORE reachable, not less. */
/* AND THE HAZARD IS NOT HYPOTHETICAL — IT WAS FOUND BY READING, AND THE
 * REDUCTION IS WHAT REMOVES ITS PROTECTION.
 *
 * Unguarded, the arm newly ASSERTED a registered fund on 37 keys whose issuer
 * cell is `VALIC variable annuity accounts` and kin: `Core Bond Fund` ->
 * VCBDX, `Stock Index Fund` -> VSTIX. Those symbols are real VALIC Company I
 * funds and the claim is still false, because the filer's own issuer cell says
 * the holding is a variable annuity SUB-ACCOUNT — the plan does not hold the
 * fund, it holds an account that invests in it, at the account's higher cost.
 * `fund-er.js`'s pooled veto already carries that exact reasoning for VALIC.
 *
 * WHAT HAD BEEN STOPPING THEM IS THE MECHANISM THIS ARM EXISTS TO REMOVE: the
 * words `variable annuity accounts` were unexplained leftover tokens, so the
 * superset arm declined. The same leftover behaviour that blocks a legitimate
 * house was accidentally blocking a platform's own declaration — so removing it
 * cannot be done without replacing the protection deliberately.
 *
 * TWO REFUSALS, BOTH STRUCTURAL RATHER THAN BRAND VOCABULARIES — each asks what
 * the CELL IS SAYING, not which house it names:
 *
 *  (1) the cell DECLARES A VEHICLE (`variable annuity`, `separate account`,
 *      `annuity account`). That is a statement about the holding, not a company
 *      name, which is why `Empower Annuity Insurance Co.` — a legal entity — is
 *      deliberately NOT reached by it. IT IS NOT A GUARD: measured over the
 *      store it changes no answer, because (3) or the loop already refuse
 *      whatever it would. What it IS, is the DETECTOR the pre-pass for (3)
 *      reads — one condition read twice, not two conditions.
 *  (2) the cell names SEVERAL FIRMS, slash-separated (`VALIC/SunAmerica`,
 *      `VALIC/T. Rowe Price/RCM/Wellington`). A manager cell holds one manager;
 *      a platform-and-sub-adviser pair is a sub-account naming convention, and
 *      reducing it to the first name supplies a house that is not the fund's.
 *  (3) the STORE ITSELF attests the house as selling through a wrapper. A brand
 *      token would have fixed the one case that survives (1) and (2) —
 *      `Valic Corebridge`, 5 keys, no slash and no declaration — and a guessed
 *      brand list is the shape this record has twice measured as harmful, and
 *      is `fund-er.js`'s job rather than the matcher's. So the issuer column
 *      answers instead: where the same house LEADS another cell that DOES
 *      declare a wrapper, that house sells its funds through separate accounts
 *      and a bare cell naming it is not evidence the plan holds the fund. It is
 *      `registrantAttested`'s discipline pointed at the issuer column, and it
 *      keeps working as brands are renamed.
 *      Measured in BOTH directions over the store's 15,683 issuer cells: it
 *      flags `valic` and does NOT flag `fidelity`, `vanguard`, `principal`,
 *      `dimensional`, `american funds`, `american century`, `neuberger`,
 *      `schwab`, `prudential` or `new york` — the ten houses the whole gain
 *      rests on. A test that also flagged those would be a worse instrument
 *      than the brand list it replaces, so the control is the point.
 *      It is LEADING-ANCHORED, deliberately and with a named limit: a cell like
 *      `Variable Annuity Prudential` puts the declaration first, so no house is
 *      extracted and `prudential` is not flagged. The house that LEADS such a
 *      cell is the one selling the wrapper, which is the claim we want.
 *
 * THE CONVERSE IS LEFT ALONE, on this record's own measured rule: an insurer in
 * the issuer cell with a SHARE CLASS stated in the name is the retail fund and
 * the symbol is right, because a separate account has no share class. So
 * `Lifetime Hybrid 2015 R6 Fund` [iss `Principal Life Insurance Company`] ->
 * PLRRX ships, and 14 Principal keys with it. */
const ISS_DECLARES_VEHICLE = /\bvariable\s+annuit|separate\s+account|\bannuity\s+account/i;
const PLATFORM_HOUSE = new Set();                         // filled by the pre-pass below
const houseCore = (iss) => {
  const raw = String(iss == null ? "" : iss);
  /* NO REFUSAL HERE FOR A VEHICLE DECLARATION, and that is measured rather than
   * an omission. A cell declaring a wrapper either leads with a registered
   * manager — in which case the pre-pass has already put that house in
   * PLATFORM_HOUSE and (3) refuses it — or leads with no manager, in which case
   * the loop below finds nothing and returns null anyway. So the refusal is
   * UNREACHABLE: evaluated both ways over all 15,685 distinct issuer cells in
   * the store it fires on 136 and changes the answer on 0.
   * A condition unreachable by construction is worse than an inert one, because
   * it reads as a guard and is dead code. The regex survives because the
   * PRE-PASS needs it; the guard does not. */
  if (raw.includes("/")) return null;                     // (2) names several firms
  const t = norm(iss).split(" ").filter(Boolean);
  if (t.length < 2) return null;                   // already bare — nothing to reduce
  for (let n = Math.min(3, t.length); n >= 1; n--) {
    const p = t.slice(0, n).join(" ");
    if (!idx.managers.has(p)) continue;
    if (n === t.length) return null;               // no reduction is not a candidate
    return PLATFORM_HOUSE.has(p) ? null : p;       // (3) store-attested platform
  }
  return null;
};

/* THE PRE-PASS FOR (3). It must complete before the main loop, because that
 * loop is where `houseCore` is consulted — so this reads the issuer column of
 * the lineup shards on its own. Cheap: the `iss` field only, no renderer.
 * The house is taken with the SAME reduction, minus (1) and (2), so a house is
 * judged on its own merits rather than being pre-refused by the conditions this
 * one complements. */
{
  const lead = (iss) => {
    const t = norm(iss).split(" ").filter(Boolean);
    for (let n = Math.min(3, t.length); n >= 1; n--) {
      const p = t.slice(0, n).join(" ");
      if (idx.managers.has(p)) return p;
    }
    return null;
  };
  let cells = 0;
  for (let s = 0; s < 64; s++) {
    const f = `${ROOT}/data/lineups/${String(s).padStart(2, "0")}.json`;
    if (!existsSync(f)) continue;
    for (const e of Object.values(JSON.parse(readFileSync(f, "utf8")))) {
      if (!e || !Array.isArray(e.funds)) continue;
      for (const fd of e.funds) {
        const i = String(fd.iss || "").trim();
        if (!i || !ISS_DECLARES_VEHICLE.test(i)) continue;
        cells++;
        const h = lead(i);
        if (h) PLATFORM_HOUSE.add(h);
      }
    }
  }
  /* assert the control rather than trust it: the houses the gain rests on must
   * not be flagged, and a run where they are is a run that must not ship */
  for (const h of ["fidelity", "vanguard", "principal", "dimensional", "american funds",
                   "american century", "neuberger", "schwab", "prudential", "new york"]) {
    if (PLATFORM_HOUSE.has(h)) throw new Error(`platform pre-pass flagged "${h}" — it carries the gain; refusing to write a table`);
  }
  console.error(`platform pre-pass: ${PLATFORM_HOUSE.size} house(s) attested as selling through a wrapper, from ${cells} declaring cell(s) — ${[...PLATFORM_HOUSE].join(", ")}`);
}

/* ---------- AN ADMIRAL SHARE CLASS WITH NO HOUSE ----------
 *
 * 2026-10-11. The 04:08 draw found Boston Scientific filing FOURTEEN rows shaped
 * `<product> Adm` with an EMPTY issuer cell, typed `Mutual fund`, publishing a
 * pattern-table fee and NO ticker — `Growth Index Adm` at 0.1 where VIGAX costs
 * about 0.05. `Adm` is Vanguard's own Admiral share class, so **the filing states
 * the CLASS and omits the HOUSE** — the inverse of every abbreviation class on
 * this record, where the house is abbreviated and the product spelled out.
 *
 * THIS ARM IS DIFFERENT IN KIND FROM EVERY OTHER CANDIDATE IN `secAsk`, AND THE
 * DIFFERENCE IS WHY IT CARRIES ITS OWN CONDITIONS. The apostrophe expansion, the
 * `MEFS` typo repair and `houseCore` all REPAIR A SPELLING THE FILING STATES —
 * the evidence is in the cell and we are reading it correctly. This arm SUPPLIES
 * a word the filing does not contain. So the registry has to supply the house,
 * and it has to be the registry rather than a constant.
 *
 * THE PRESCRIBED WITNESS WAS REFUTED BY ITS OWN PROBE and the shipped one is a
 * conjunction. "Prefix every registry manager phrase and require a unique
 * asserted answer" fails because `CLASS_MARK` excuses `Admiral` for ANY house:
 * `500 Index Admiral` answers under Vanguard (VFIAX) *and* Fidelity (FXAIX).
 * Adding one condition — THE RESOLVED TICKER'S OWN REGISTERED `className` MUST
 * STATE ADMIRAL — restores uniqueness on every probe and abstains on the
 * MassMutual decoy. *So the `Adm` token licenses a CLASS, not a HOUSE, and the
 * registry is what supplies the house.*
 *
 * THE HOUSE SET IS DERIVED, NEVER WRITTEN: the manager phrases leading a
 * registrant that registers a class whose name states Admiral. Today that set is
 * exactly `{vanguard}` — 1 house from 28 registrants and 107 registered Admiral
 * classes — and the assertion below is what makes that a measured fact rather
 * than an assumption. A second house appearing there would mean the premise
 * ("Admiral names Vanguard's class") no longer holds and the arm needs a
 * uniqueness test across houses, so a THROW is the correct response and not a
 * false red: `--check` runs in no workflow, and `sec-tickers-test` reads the
 * COMMITTED table, so this can only ever stop a regeneration.
 *
 * AND THE UNIQUENESS TEST IS DELIBERATELY ABSENT RATHER THAN PRESENT-AND-DEAD.
 * I wrote `hits.size !== 1` first; with one house it reduces to "there is an
 * answer", which the next line already says, so it was UNREACHABLE BY
 * CONSTRUCTION — measured at 0 blocked cells, and *a condition unreachable by
 * construction is worse than an inert one, because it reads as a guard and is
 * dead code*. The invariant it was pretending to enforce is asserted instead.
 */
const ADM_TOKEN = /(?<![a-z0-9])(?:admiral|adm)(?![a-z0-9])/i;
const ADM_CLASS = /admiral/i;
/* a LOOKBEHIND and not `\b`, because `_` is a word character — the flexPATH
 * lesson of 10:5xZ, where a leading `\b` missed `… Ins Co _FLEXPATH …`. And the
 * longer alternative FIRST: regex alternation is first-match, not longest-match
 * (the plan-name-suffix lesson of 2026-10-05). */
const ADM_HOUSES = new Set();
{
  let admClasses = 0;
  const regs = new Set();
  for (const [, rec] of idx.byTicker) {
    if (!ADM_CLASS.test(rec.className || "")) continue;
    admClasses++;
    regs.add(rec.entity || "");
    const t = norm(rec.entity || "").split(" ").filter(Boolean);
    for (let n = Math.min(3, t.length); n >= 1; n--) {
      const p = t.slice(0, n).join(" ");
      if (idx.managers.has(p)) { ADM_HOUSES.add(p); break; }
    }
  }
  console.error(`admiral house set (registry-derived): ${admClasses} registered Admiral classes across ${regs.size} registrants -> ${ADM_HOUSES.size} house(s): ${[...ADM_HOUSES].join(", ")}`);
  if (ADM_HOUSES.size !== 1 || !ADM_HOUSES.has("vanguard"))
    throw new Error(`gen-sec-tickers: the Admiral arm's premise is that "Admiral" names ONE house's share class, and the registry now attests ${ADM_HOUSES.size} (${[...ADM_HOUSES].join(", ")}). The arm needs a uniqueness test across houses before it can run again — refusing to write a table.`);
}
/* THE FILED NAME MUST NOT NAME ANOTHER HOUSE, and this condition is the only
 * thing between the arm and a false claim on a row that says whose fund it is.
 * `registrantAttested` CANNOT do it: that guard asks whether the registrant's
 * distinctive words appear in the filing, and VANGUARD INDEX FUNDS contributes
 * the PRODUCT word `500`, which `Fidelity 500 Index Admiral` repeats — so
 * attestation ALLOWS it and the page would publish VFIAX on a row naming
 * Fidelity. Measured over the whole reachable pool, this condition alone blocks
 * exactly two cells and both are that harm:
 *     "Fidelity Emerging Markets Stock Index Adm"  iss ""   -> VEMAX
 *     "American Funds 500 Index Adm"               iss ""   -> VFIAX
 *
 * IT IS NOT `namesManager`, and not a vocabulary. `idx.managers` holds MAGNET
 * entries — `emerging`, `intermediate`, `primecap`, `mutual fund`, `morningstar`
 * are all manager phrases — so a bare manager test flags `PRIMECAP Fund Admiral
 * Shares` and `Intermediate-Term Bond Index Admiral`, which are CORRECT. The
 * structural exclusion is that a phrase whose tokens the DESTINATION'S OWN
 * REGISTERED SERIES NAME also carries says nothing about a foreign house: the
 * series is literally called `Vanguard PRIMECAP Fund`. *A count keyed on a
 * vocabulary measures the vocabulary* — and this file already records a manager
 * test written here once and refuted by its own output.
 *
 * THE STAND-DOWN COSTS NOTHING AND RECOVERS TWO CORRECT ROWS, measured: where
 * the filing states the SUPPLIED house anywhere — name or issuer — the arm is
 * not supplying evidence at all, the row is the recorded CONTRACTION class, and
 * a foreign token in the name is secondary. Without it `Mutual Fund - Total
 * Stock Market Index Admiral` [iss `The Vanguard Group`] and `Morningstar
 * Small-Cap Index Fund Admiral` [iss `Vanguard`] are refused, and both are
 * right. Dropping the condition entirely LOSES 0 cells, so the stand-down is
 * free in both directions.
 *
 * A FOREIGN HOUSE IN THE ISSUER CELL IS DELIBERATELY NOT REFUSED, on this
 * record's own measured rule: *the issuer cell routinely holds the CUSTODIAN or
 * PLATFORM* — found three times and priced at approximately nothing on
 * 2026-10-09. All eight such cells were read (`500 Index Fund Admiral Shares`
 * [iss `Nuveen`], [iss `John Hancock Life Insurance Company (U.S.A.)`],
 * `Information Technology Index Admiral Fund` [iss `Lincoln`], …) and in every
 * one the NAME's own class word says Vanguard while the issuer names a platform.
 * Where the name contradicts itself we abstain; where one weak evidence source
 * disagrees with the name's own class word, the name wins. The vehicle question
 * for those rows is answered independently and better by `pooledRow`, which
 * reads the filing's TYPE cell at the call site. */
const ADM_MGRS = [...idx.managers].map((m) => ({ p: m, t: m.split(" ") }))
  .sort((a, b) => b.t.length - a.t.length);
function admForeignHouse(name, iss, series, house) {
  if (` ${norm(`${name} ${iss || ""}`)} `.includes(` ${house} `)) return null;  // stand-down
  const hay = ` ${norm(name)} `;
  const sv = new Set(norm(series).split(" "));
  for (const m of ADM_MGRS) {
    if (m.p === house) continue;
    if (!hay.includes(` ${m.p} `)) continue;
    if (m.t.every((w) => sv.has(w))) continue;     // the destination series says it too
    return m.p;
  }
  return null;
}
const admForeignKeys = new Map();
/* STRICTLY ADDITIVE, like every other arm here: `admAsk` is consulted only after
 * every spelling in `tries` has come back empty, so a row that resolves today
 * resolves first and identically and this arm can only ever fill a blank.
 *
 * TWO OF THE FIVE CONDITIONS ARE SCOPE LIMITS, NOT GUARDS, AND BOTH ARE
 * LABELLED RATHER THAN CLAIMED — measured by neutering each one in the shipped
 * source and re-running this file's own control block. Three break BY NAME at
 * their own case (`className` -> `Admiral Shares Target Retirement Income Fund`
 * reaches VTINX; the foreign-house refusal -> `Fidelity Emerging Markets Stock
 * Index Adm` reaches VEMAX; the stand-down -> `Mutual Fund - Total Stock Market
 * Index Admiral` loses its correct VTSAX). The other two break NOTHING:
 *
 *   `!r.comparable` blocks 0 cells `className` does not already block — the two
 *   are MUTUALLY REDUNDANT, which is why they were priced TOGETHER (*a
 *   conjunction's conditions cannot be priced one at a time when two of them
 *   block the same population*). It stays because the call site would otherwise
 *   count a hedged answer built on a SUPPLIED house into `gainComp`, the
 *   owner-gated comparable half, and that population must mean what it says.
 *
 *   `ADM_TOKEN` is a COST limit whose verdict effect is UNMEASURED and is stated
 *   that way. Without it the arm would prefix a house onto every one of ~550,000
 *   unresolved names; no fixture here can construct a case where it alone
 *   decides, because a name with no class word reaches a non-Admiral class or a
 *   comparable and is refused one condition later. *An arm real in principle and
 *   inert on the data is untested machinery* — so this one is recorded as
 *   unproven rather than described as a protection. */
function admAsk(nameRaw, nameClean, iss) {
  for (const n of (nameRaw === nameClean ? [nameRaw] : [nameRaw, nameClean])) {
    if (!ADM_TOKEN.test(n)) continue;
    for (const h of ADM_HOUSES) {
      const r = resolveHolding(idx, `${h} ${n}`, iss || "");
      if (!r || r.comparable) continue;
      const rec = idx.byTicker.get(String(r.ticker).toUpperCase());
      if (!rec || !ADM_CLASS.test(rec.className || "")) continue;
      const fh = admForeignHouse(n, iss, r.series || "", h);
      if (fh) {
        const key = `${iss || ""}\u0000${nameRaw}`;
        if (!admForeignKeys.has(key))
          admForeignKeys.set(key, { house: fh, name: nameRaw, iss: iss || "", tk: r.ticker, series: r.series || "" });
        continue;
      }
      return { ...r, why: `${r.why || ""}+admclass` };
    }
  }
  return null;
}
{
  /* CONTROLS, each a case where the condition under test is the ONLY thing
   * deciding the verdict, and every one drawn FROM the store rather than
   * imagined — the record's rule is to measure a guard's blocking population
   * over the live data. */
  const must = [
    /* must SEE: the positive control, so a table that comes back without this
     * class is a failing test rather than a finding */
    ["500 Index Adm", "", "VFIAX"],
    ["Mid-Cap Index Fund Adm", "", "VIMAX"],
    ["PRIMECAP Fund Admiral Shares", "", "VPMAX"],      // `primecap` IS a manager phrase
    ["Intermediate-Term Bond Index Admiral", "", "VBILX"],  // `intermediate` likewise
    ["Windsor II Fund - Admiral Shares", "", "VWNAX"],
    /* the MOTIVATING ROW. It resolves here and is refused LATER by
     * `registrantAttested`, because VANGUARD INDEX FUNDS says nothing
     * distinctive beyond `vanguard` and the filing omits it. Pinned so the arm's
     * reach and the guard's refusal stay separately visible. */
    ["Growth Index Adm", "", "VIGAX"],
    /* the stand-down is the ONLY protection on these two */
    ["Mutual Fund - Total Stock Market Index Admiral", "The Vanguard Group", "VTSAX"],
    ["Morningstar Small-Cap Index Fund Admiral", "Vanguard", "VSMAX"],
    /* a foreign house in the ISSUER is deliberately not refused */
    ["500 Index Fund Admiral Shares", "Nuveen", "VFIAX"],
    /* must ABSTAIN: the foreign-house-in-NAME condition alone blocks these two */
    ["Fidelity Emerging Markets Stock Index Adm", "", null],
    ["American Funds 500 Index Adm", "", null],
    /* must ABSTAIN: the className condition alone blocks these. Vanguard's
     * twelve Target Retirement series register EXACTLY ONE class, `Investor
     * Shares`, so without it the page would publish VTINX/VFORX on a row whose
     * filing states Admiral — a wrong share class, and the registry says there
     * is no Admiral class of that fund to mean. */
    ["Admiral Shares Target Retirement Income Fund", "The Vanguard Group", null],
    ["Target Retirement 2040 Fund Admiral", "Fidelity", null],
    /* must ABSTAIN: the MassMutual decoy the 04:5xZ entry named. The protection
     * is the MATCHER's own leftover-token rule, not a condition of mine — `mm`
     * is unexplained, so `resolveHolding` declines and `hits` stays empty. */
    ["MM S&P 500 Index Adm", "", null],
    /* must ABSTAIN: no Admiral token at all */
    ["500 Index Fund Investor Shares", "", null],
    ["Administrative Services Fund", "", null],         // `Administrative` is not `Adm`
  ];
  for (const [n, iss, want] of must) {
    const got = admAsk(n, n, iss);
    const tk = got ? got.ticker : null;
    if (tk !== want) throw new Error(`gen-sec-tickers: ADMIRAL CONTROL — ${JSON.stringify(n)} / ${JSON.stringify(iss)} should be ${want}, got ${tk}`);
    if (got && !/\+admclass$/.test(got.why || ""))
      throw new Error(`gen-sec-tickers: ADMIRAL CONTROL — ${JSON.stringify(n)} answered without the +admclass tag, so the gain cannot be attributed`);
  }
  admForeignKeys.clear();                 // the controls must not pollute the report
  console.error(`admiral controls OK  (${must.filter((m) => m[2]).length} must-see incl. the motivating row and both stand-down cases, ${must.filter((m) => !m[2]).length} must-abstain incl. 2 foreign-house, 2 wrong-class and the MM decoy)`);
}

/* distinct (issuer, raw, clean) triples, not rows — `secAsk` is cached, so this
 * counter sees each spelling once however many plans file it */
let compOverridden = 0;

/* ---------- DOES THE FILING STATE THE CLASS THIS SYMBOL IS REGISTERED AS? ----------
 *
 * The licensing test for the precedence override below. The registry's own
 * designation for the resolved ticker, reduced to the token a filer types
 * (`Class R-2` -> `r2`, `Class 529-A` -> `529a`), must appear among the filed
 * name's tokens — adjacent PAIRS included, because `R-6` tokenises to `r` + `6`
 * and a token-equality test refused 46 rows whose class the filing states
 * perfectly well. That was a defect in my first measurement, not in the rows,
 * and it is written out here so the next reader does not rediscover it. */
function classStated(ticker, filedName) {
  const rec = idx.byTicker.get(String(ticker).toUpperCase());
  if (!rec) return false;
  const want = String(rec.className || "").toLowerCase()
    .replace(/\bclass\b|\bshares?\b/g, "").replace(/[^a-z0-9]/g, "");
  if (!want) return false;
  const tk = afToks(filedName).map((t) => t.replace(/[^a-z0-9]/g, ""));
  if (tk.includes(want)) return true;
  for (let i = 0; i + 1 < tk.length; i++) if (tk[i] + tk[i + 1] === want) return true;
  return false;
}
{
  /* controls in both directions, each a real filed spelling from the measured
   * population, so neither direction is an invention */
  for (const [tk, nm, want] of [
    ["FSNQX", "Fidelity Freedom 2030 K Fund", true],            // Class K, stated
    ["RBKTX", "American Funds Trgt Date Ret 2040 R2", true],     // Class R-2, stated as R2
    ["RNWBX", "American Funds New World Fund Class R-2", true],  // the HYPHEN case
    ["FIKFX", "Fidelity Freedom Index Retirement Inc", false],   // Investor Class, NOT stated
    ["FSNQX", "Fidelity Freedom 2030 Fund", false],              // no class token at all
  ]) {
    const got = classStated(tk, nm);
    if (got !== want) throw new Error(`gen-sec-tickers: classStated CONTROL — ${tk} / ${JSON.stringify(nm)} should be ${want}, got ${got}`);
  }
  console.error("classStated controls OK  (stated, hyphenated, absent)");
}
function secAsk(nameRaw, nameClean, iss) {
  const k = `${iss}\u0000${nameRaw}\u0000${nameClean}`;
  if (secCache.has(k)) return secCache.get(k);
  let out = null;
  /* the same order `lookupTicker` tries: the name as filed, then the cleaned
   * one. Asking only the cleaned name loses rows whose markers the registry
   * tolerates; asking only the raw one loses rows the cleaner repairs. */
  const names = nameRaw === nameClean ? [nameRaw] : [nameRaw, nameClean];
  const tries = [];
  for (const n of names) tries.push([n, iss]);
  /* then, and only then, the apostrophe-repaired spellings */
  const issX = aposExpand(iss);
  for (const n of names) {
    const nX = aposExpand(n);
    if (nX !== n || issX !== iss) tries.push([nX, issX]);
  }
  /* AND `MEFS`, WHICH IS `MFS` WITH AN INSERTED E — a filer/OCR typo, not a
   * house (2026-10-11). `deTypo` and the whole registry argument for it are at
   * module scope now; the short version is that 0 of 29,406 registry rows spell
   * MEFS and 695 spell MFS, all 303 distinct stored spellings were read with 0
   * decoys, and the token is word-anchored so `MEFSA…` cannot match.
   *
   * It lives HERE and not in `fund-er.js` deliberately: this generator applies
   * `pooledRow` PER ROW before the asserted/comparable split, so the rows of
   * this class typed as a pooled separate account, collective trust or
   * separate account are refused BY CONSTRUCTION — the stage lesson recorded
   * at 07:0xZ the same morning.
   *
   * THE DELIVERY USED TO BE A FIFTH OF THE POPULATION BECAUSE
   * `registrantAttested` REFUSED WHAT THIS ARM RESOLVED — the guard was asked
   * of `f.nameRaw`, the TYPO'd spelling, so the repair landed only where the
   * product name carried distinctive words of its own and was refused wherever
   * the house token was the only evidence. FIXED 2026-10-11: the call site asks
   * the guard of the repaired spelling as well, and the argument for why that
   * is legitimate HERE and circular for the Admiral arm is at
   * ATTESTATION_INPUTS above. */
  for (const n of names) {
    const nT = deTypo(n);
    if (nT !== n) {
      tries.push([nT, iss]);
      const nTX = aposExpand(nT);
      if (nTX !== nT) tries.push([nTX, iss]);
    }
  }
  /* and last, the issuer cell reduced to the house the registry attests */
  const issCore = houseCore(iss);
  if (issCore) for (const n of names) {
    tries.push([n, issCore]);
    const nX = aposExpand(n);
    if (nX !== n) tries.push([nX, issCore]);
    /* compose with the typo repair: a row can need BOTH, and two
     * normalisations that do not compose reach neither population (the
     * `AMF`/hyphen lesson of 04:3xZ, where a `vs.slice()` snapshot cost the
     * composition and a pin caught it). */
    const nT = deTypo(n);
    if (nT !== n) tries.push([nT, issCore]);
  }
  for (const [n, is] of tries) {
    const r = resolveHolding(idx, n, is);
    if (r) { out = r; break; }
  }
  /* AND LAST OF ALL, the houseless ADMIRAL arm. It sits after the loop rather
   * than inside `tries` for two reasons, both load-bearing: it needs conditions
   * the loop cannot express (the destination's registered className, and the
   * foreign-house refusal), and running only on `!out` is what makes it
   * ADDITIVE BY CONSTRUCTION. The cost of that position is named and measured:
   * 381 cells / 528 store rows reach a COMPARABLE above and so never arrive
   * here, even though a comparable is never shipped and those readers see a
   * blank today. Promoting them is a different claim — the matcher found the
   * fund without our house and only the CLASS is in doubt — and belongs in its
   * own measured ship. */
  if (!out) out = admAsk(nameRaw, nameClean, iss);
  /* AND LAST, THE CAPITAL GROUP ABBREVIATION ARM. Appended after `admAsk` so
   * it is additive to everything already shipped, and running only on `!out`
   * is what makes that true by construction rather than by measurement. The
   * two arms are disjoint in practice — `admAsk` requires an `Adm` class token
   * and this one requires a leading American Funds / Capital Group house run —
   * and `scripts/af-abbrev-test.mjs` asserts the overlap is 0 rather than
   * assuming it. Everything about the relation, the registry-derived family and
   * the `registrantAttested` exemption is in `lib-af-abbrev.mjs`. */
  if (!out) {
    const a = afAbbrevAsk(AF_INDEX, nameRaw) || afAbbrevAsk(AF_INDEX, nameClean);
    if (a) out = a;
  }
  /* and the Fidelity family of the same arm, appended after it for the same
   * reason: `!out` makes it additive to everything already shipped, and the two
   * families are disjoint by their house phrases */
  if (!out) {
    const a = afAbbrevAsk(FID_INDEX, nameRaw) || afAbbrevAsk(FID_INDEX, nameClean);
    if (a) out = a;
  }
  /* and the VANGUARD and JOHN HANCOCK families of the same arm (2026-11-16),
   * appended for the same reason: `!out` makes each additive to everything
   * already shipped BY CONSTRUCTION, and the four families are disjoint by
   * their house phrases — a leading run cannot abbreviate two of
   * `american funds` / `fidelity` / `vanguard` / `john hancock`, because each
   * phrase's FIRST letter is mandatory and they differ. `af-abbrev-test.mjs`
   * asserts that over all four pairs rather than assuming it, so the ORDER of
   * these four blocks cannot change an answer. */
  if (!out) {
    const a = afAbbrevAsk(VG_INDEX, nameRaw) || afAbbrevAsk(VG_INDEX, nameClean);
    if (a) out = a;
  }
  if (!out) {
    const a = afAbbrevAsk(JH_INDEX, nameRaw) || afAbbrevAsk(JH_INDEX, nameClean);
    if (a) out = a;
  }
  if (!out) {
    const a = fidSingleClassAsk(FID1_INDEX, nameRaw) || fidSingleClassAsk(FID1_INDEX, nameClean);
    if (a) out = a;
  }
  /* ---------- THE HOUSE CAN BE IN THE ISSUER CELL AND NOT IN THE NAME --------
   * 2026-11-13. `afAbbrevAsk` requires the filed name to OPEN with a run
   * abbreviating the house, and that anchor is the arm's decoy guard. But the
   * 4i has TWO cells and plenty of filers put the house in column (a) and the
   * product in column (c): issuer `Fidelity`, name `Freedom Index 2030 IPR`.
   * Measured on the live store: 117 plans / 114,953 readers publish that shape
   * with no ticker, because the arm is asked a string whose first token is
   * `freedom`.
   *
   * SO THIS IS NOT A WIDENING OF THE RELATION — IT IS THE ARGUMENT THE PAGE
   * ITSELF COMPOSES. `lookupTicker` asks `fundTickerInfo(iss + name, type)`,
   * and this record's own rule is to measure through the function the page calls
   * WITH THE ARGUMENT THE PAGE PASSES. Every guard the arm has still runs, on
   * the combined string: the leading run must abbreviate `fidelity`, every
   * remaining issuer token must be CONSUMED BY THE MATCHED SERIES NAME, the
   * destination must be in the registry-derived Fidelity family, the product
   * must abbreviate exactly ONE of its series and the class must be one that
   * series registers. A wrong answer can therefore still only ever be the wrong
   * FIDELITY fund.
   *
   * THE ISSUER CELL IS WHAT BOUNDS IT, AND THAT IS A MEASUREMENT: over all
   * 559,870 distinct (iss, name) pairs in the store, the pairs this ask answers
   * carry exactly TEN distinct issuer cells and every one of them is a Fidelity
   * spelling — `Fidelity`, `FIDELITY`, `Fidelity Advisor`, `Fidelity Freedom`,
   * `Fidelty`, `Fidelity®`, `Fidelity Advisor®`, `Fidelity:`, `Fidelity :`,
   * `Fidelity –`. A multi-word custodian cell cannot reach an answer, because
   * its own words must be absorbed by the series name: `Fidelity Management
   * Trust Company` + anything abstains on `management`. The keys it adds are
   * ENUMERATED AND PRINTED below rather than argued, because a widening is
   * licensed only when every newly reached name has been READ.
   *
   * It is asked LAST and only on `!out`, so it is additive by construction and
   * can fill a blank but never change an answer. Tagged `+iss` so the report
   * can attribute it without a second regeneration. */
  if (!out && String(iss || "").trim()) {
    const a = afAbbrevAsk(FID_INDEX, `${iss} ${nameRaw}`)
      || afAbbrevAsk(FID_INDEX, `${iss} ${nameClean}`);
    if (a) out = { ...a, why: `${a.why}+iss` };
  }
  /* ---------- AND A HEDGED REGISTRY ANSWER DOES NOT OUTRANK AN ARM THAT NAMES
   * THE STATED CLASS (2026-10-16) ----------
   *
   * Everything above runs on `!out`, which is what makes each arm additive by
   * construction — and that position has a COST this file already names for
   * `admAsk` ("381 cells / 528 store rows reach a COMPARABLE above and so never
   * arrive here") and had never measured for the abbreviation arms. Measured:
   * **311 published+served rows / 88 plans / 47,008 ppl / $154,824,314**, every
   * one of them BLANK on the page today, where `resolveHolding` answers a
   * COMPARABLE of the WRONG class and the arm would have ASSERTED the right
   * one. `American Funds Trgt Date Ret 2040 R2` hedges **AAGTX**, which the
   * registry registers as **Class A**, where the arm asserts **RBKTX**, which
   * it registers as **Class R-2** — the class the filing states.
   *
   * SO THE SWAP IS NOT A WIDENING, IT IS A PRECEDENCE: nothing new resolves.
   * A comparable is never shipped from this generator, so each of these rows
   * publishes nothing at all today; preferring the assertion can only turn a
   * blank into a symbol, never one symbol into another.
   *
   * THE LICENSING CONDITION IS THE ARM'S OWN AND IS ASSERTED, NOT ASSUMED.
   * `afAbbrevAsk` resolves a product to exactly ONE series of a
   * registry-derived family and then requires a class THAT SERIES REGISTERS,
   * read out of `sec-funds.json`; so an assertion from it carries the stated
   * class by construction. Checked over the whole population rather than
   * sampled: 311 of 311 assert a symbol whose registered `className`
   * designation appears in the filed name, 0 refused. (My first pass of that
   * check read 46 refusals and every one was a hyphen — `R-6` tokenises to `r`
   * + `6` — which is a defect in the CHECK, not in the rows.)
   *
   * It is restricted to a COMPARABLE deliberately. An ASSERTED registry answer
   * stands: that one is not hedged, the two agree on the fund, and overriding
   * it would be this generator deciding a share class against the matcher
   * rather than filling a blank.
   *
   * AND `classStated` IS NOT DECORATION — it refuses exactly ONE row of the
   * 7,332, and that row is the reason to have it. `Fidelity Freedom Index
   * Retirement Inc` reaches `FIKFX`, whose registered class is `Investor
   * Class`, by reading `Inc` as an abbreviation of it; the filing almost
   * certainly means INCOME. Same symbol as the hedge, so nothing is lost by
   * refusing, and an assertion whose class the filing never states is the
   * owner-gated wrong-share-class defect arriving by a new route. */
  if (out && out.comparable) {
    const a = afAbbrevAsk(AF_INDEX, nameRaw) || afAbbrevAsk(AF_INDEX, nameClean)
      || afAbbrevAsk(FID_INDEX, nameRaw) || afAbbrevAsk(FID_INDEX, nameClean);
    if (a && classStated(a.ticker, nameClean)) { compOverridden++; out = a; }
  }
  secCache.set(k, out);
  return out;
}

/* ---------- THE MOTIVATING ACK, PINNED BY ACK AND READ BEFORE ANY COUNT ----------
 *
 * The name-level controls above prove the arm reaches its cases. They cannot
 * prove those strings are really in the store, nor what the CALL SITE does with
 * them — and this record has twice had a pin keyed on a shared STRING match the
 * wrong ROW (the 04:4xZ Bway/H&P pin printed `must-see ok` against the external
 * control, the opposite of the defect). So the motivating filing is pinned by its
 * ack, and the per-row verdict is PRINTED so it is read and not merely counted.
 *
 * Boston Scientific Corporation, 34,105 participants, ack
 * 20260724162125NAL0023714354001 (shard 49), 53 funds at ratio 0.99: FOURTEEN
 * rows filed `<product> Adm` with an EMPTY issuer cell, typed `Mutual fund`,
 * publishing a fee and no ticker.
 *
 * ***AND THE PIN'S OWN NUMBERS ARE THE UNCOMFORTABLE RESULT: the arm reaches 13
 * of the 14 and `registrantAttested` allows TWO.*** The eleven refused are the
 * PLAIN INDEX FUNDS, whose registrant `VANGUARD INDEX FUNDS` contributes nothing
 * distinctive beyond `vanguard` — the word the filing omits, which is the whole
 * defect. `500 Index Adm` survives because the registrant's series name
 * contributes `500`, and `Cash Reserves Federal MM Adm` because `VANGUARD MONEY
 * MARKET RESERVES` contributes `reserves`. So whether a reader gets a symbol
 * turns on an accident of which Vanguard trust holds the series and whether its
 * legal name happens to repeat a word of the product — `VANGUARD VALLEY FORGE
 * FUNDS` gives {valley, forge} and `Balanced Index Adm` is refused on $682,000.
 * That is not a defect in the guard — withdrawing it is what stops `Vanguard
 * Asset Allocation Fund` publishing VALIC's VCAAX as fact — and it is the
 * honest ceiling on this arm, measured rather than hoped.
 *
 * The three pinned facts are the load-bearing ones and none of them is a row
 * COUNT, so a DOL refresh that re-files this plan cannot redden the pin for
 * nothing: the arm REACHES the motivating row, the guard REFUSES it, and the two
 * survivors are the two the registry licenses. */
{
  const ACK = "20260724162125NAL0023714354001";
  const f = `${ROOT}/data/lineups/49.json`;
  const e = existsSync(f) ? JSON.parse(readFileSync(f, "utf8"))[ACK] : null;
  if (!e || !Array.isArray(e.funds))
    throw new Error(`gen-sec-tickers: ADMIRAL MUST-SEE — the motivating ack ${ACK} is not in shard 49; re-locate it before trusting any Admiral figure`);
  let reach = 0, allow = 0;
  const verdict = [];
  for (const x of e.funds) {
    const nm = String(x.name || "");
    if (!ADM_TOKEN.test(nm)) continue;
    const r = admAsk(nm, nm, x.iss || "");
    if (!r) { verdict.push(`     ABSTAIN            ${JSON.stringify(nm)}`); continue; }
    reach++;
    const ok = registrantAttested(r.ticker, nm, x.iss || "");
    if (ok) allow++;
    verdict.push(`     ${ok ? "GAIN   " : "REFUSED"}  ${r.ticker}  ${JSON.stringify(nm).padEnd(34)} type=${JSON.stringify(x.type || "")} $${(+x.value || 0).toLocaleString()}`);
  }
  console.error(`\nADMIRAL MUST-SEE, Boston Scientific ${ACK} — arm reaches ${reach} rows, attestation allows ${allow}:`);
  for (const v of verdict) console.error(v);
  admForeignKeys.clear();                 // the pin must not pollute the report
  if (reach < 10)
    throw new Error(`gen-sec-tickers: ADMIRAL MUST-SEE — the arm reaches only ${reach} of Boston Scientific's Adm rows; it has stopped seeing the class it was built for`);
  const say = (nm) => { const r = admAsk(nm, nm, ""); return r && registrantAttested(r.ticker, nm, "") ? r.ticker : null; };
  if (say("500 Index Adm") !== "VFIAX" || say("Cash Reserves Federal MM Adm") !== "VMRXX")
    throw new Error("gen-sec-tickers: ADMIRAL MUST-SEE — the two rows the registry licenses must survive attestation");
  {
    const r = admAsk("Growth Index Adm", "Growth Index Adm", "");
    if (!r || r.ticker !== "VIGAX")
      throw new Error("gen-sec-tickers: ADMIRAL MUST-SEE — the arm must REACH the motivating row (VIGAX)");
    if (registrantAttested(r.ticker, "Growth Index Adm", ""))
      throw new Error("gen-sec-tickers: ADMIRAL MUST-SEE — `Growth Index Adm` is recorded as REFUSED by attestation; if it now passes, the guard or the registry moved and the ship's figure must be re-measured");
  }
}

const table = new Map();                 // key -> ticker  (ASSERTED only)
/* COMPARABLES SHIP, in their OWN map (owner decision #2 of 2026-11-05, and the
 * owner's "do all of them" of 2026-12-14): where the registry finds the fund
 * but the filing states no share class, the page shows the symbol WITH its
 * asterisk and NO fee. A separate map rather than a marked value, so an app.js
 * cached from before this change reads nothing from it rather than printing a
 * marker as a symbol. They pass the SAME registrant-attestation guard the
 * asserted half passes — a comparable is still a claim about which fund. */
const compTable = new Map();             // key -> ticker  (COMPARABLE)
let compUnattested = 0, compClassStated = 0;
const compGuarded = {};               // reason -> rows refused by lib-comparable-guard
const conflicts = [];
let rows = 0, already = 0, ftkHeld = 0, gainExact = 0, gainComp = 0, blank = 0;
let unattested = 0, unattestedPpl = 0;
const unattestedKeys = new Map();
let pooledRefused = 0, pooledRefusedPpl = 0, suppressed = 0;
const pooledKeys = new Set(), planPooled = new Map();
const planExact = new Map(), planComp = new Map();
/* the Admiral arm's own delivery, tracked separately so the ship's claim is
 * attributable without a second regeneration */
let admRows = 0, admDollars = 0;
const admKeys = new Set(), admAcks = new Set(), admPlans = new Map();
let afRows = 0, afDollars = 0;
const afKeys = new Set(), afAcks = new Set(), afPlans = new Map();
let fidRows = 0, fidDollars = 0;
/* the ISSUER-CELL route of the Fidelity arm, tallied apart from the name route
 * and with EVERY key retained so the report can print it for reading */
let fidIssRows = 0, fidIssDollars = 0;
const fidIssKeys = new Map(), fidIssPlans = new Map();
/* and the SOURCED FORMER-NAME route, tagged `+former` in the arm's `how`,
 * tallied and printed for the same reason */
let fidFormerRows = 0, fidFormerDollars = 0;
const fidFormerKeys = new Map(), fidFormerPlans = new Map();
const fidKeys = new Set(), fidAcks = new Set(), fidPlans = new Map();
const fidClass = new Map();
/* THE VANGUARD AND JOHN HANCOCK FAMILIES (2026-11-16), each with EVERY key
 * retained rather than counted, because *a widening is only as safe as the
 * names it newly reaches* and the discharge for that is the list being READ.
 * `wouldRefuse` is the population `attestedAnySpelling` would have blocked if
 * these two families were not exempt — measured rather than argued, the way
 * the Fidelity exemption was measured away. */
let vgRows = 0, vgDollars = 0;
const vgKeys = new Map(), vgAcks = new Set(), vgPlans = new Map();
let vgWouldRefuse = 0; const vgWouldRefuseKeys = new Set();
let jhRows = 0, jhDollars = 0;
const jhKeys = new Map(), jhAcks = new Set(), jhPlans = new Map();
let jhWouldRefuse = 0; const jhWouldRefuseKeys = new Set();
/* and the LEADING-TOKEN DIGIT REPAIR, which is a change to `houseRun` and so
 * touches ALL FOUR families: every key whose leading token carries a trailing
 * digit run is tallied and printed, whichever family answered it. */
let digitRows = 0, digitDollars = 0;
const digitKeys = new Map(), digitPlans = new Map();
let admUnattested = 0; const admUnattestedKeys = new Set();
const gains = [];
const compKeys = new Set();

for (let s = 0; s < 64; s++) {
  const file = `${ROOT}/data/lineups/${String(s).padStart(2, "0")}.json`;
  if (!existsSync(file)) continue;
  for (const [ack, e] of Object.entries(JSON.parse(readFileSync(file, "utf8")))) {
    const all = members.get(ack);
    if (!all || !e.funds || !e.funds.length) continue;
    if (all.reduce((a, m) => a + m.ppl, 0) <= 0) continue;
    if (((INDEX[ack] || 0) & 1) !== 1) continue;         // not published
    const mem = all.filter((m) => servedBy(m) === ack);  // not served
    const ppl = mem.reduce((a, m) => a + m.ppl, 0);
    if (!mem.length || ppl <= 0) continue;
    const lead = mem.slice().sort((a, b) => b.ppl - a.ppl)[0];
    /* exactly what cleanCostMarkers does, in its order */
    const funds = e.funds.map((x) => {
      const nameRaw = String(x.name || "").replace(COST_MARKER, "").trim();
      return { ...x, nameRaw, name: clean(nameRaw) };
    }).filter((x) => !ID_ONLY.test(x.name || ""));
    const total = funds.reduce((a, x) => a + (+x.value || 0), 0);
    for (const f of funds) {
      rows++;
      const r = renderRow(lead, f, "menu", total);
      if (r.tk) { already++; continue; }
      /* A FLAG THAT FLIPS IS NOT A CELL THAT CHANGES, AND NEITHER IS AN ANSWER
       * THE PAGE NEVER ASKS FOR. `renderRow` gates `lookupTicker` itself —
       *   info = tab==="menu" && !gicRow && !subtotalRow && !loanRow
       *          && !annuityRow && !contractRow ? lookupTicker(f) : null
       * — and then `tk` is overridden outright for a loan or an employer-stock
       * row. On any of those the function is either not called or its answer is
       * discarded, so a key written for them is a gain NO READER CAN SEE.
       * Found by the third seeded draw printing the row's TYPE beside the
       * answer: `Vanguard ® Target Retirement Income Fund- Investor Shares`
       * is typed `Stable value / GIC`, which trips `gicRow`, so its VTINX could
       * never have reached the page. *A count of what the predicate answers is
       * not a count of what the page prints.* */
      const fl = r.flags;
      if (fl.gicRow || fl.subtotalRow || fl.loanRow || fl.annuityRow || fl.contractRow || fl.stockRow) {
        suppressed++;
        continue;
      }
      /* the f.tk guard: renderRow would publish it the moment `info` is null,
       * so this arm must never make `info` non-null there */
      if (f.tk) { ftkHeld++; continue; }
      /* `let`, because the bare-class promotion below rebinds it. It returns a
       * NEW object rather than mutating, which matters: `secAsk` is cached. */
      let sec = secAsk(f.nameRaw, f.name, f.iss || "");
      if (!sec) { blank++; continue; }
      /* the vehicle question, asked of the name the page prints AND of the
       * filing's own type cell, before the asserted/comparable split — because
       * a pooled row is never an assertion whatever the registry says */
      if (pooledRow(f.name, f.type || "") || pooledRow(f.nameRaw, f.type || "")) {
        pooledRefused++;
        pooledRefusedPpl += ppl;
        pooledKeys.add(`${f.iss || ""}\u0000${f.nameRaw || f.name || ""}`);
        for (const m of mem) planPooled.set(`${m.ein}|${m.pn}`, m.ppl);
        continue;
      }
      const key = `${f.iss || ""}\u0000${f.nameRaw || f.name || ""}`;
      /* AFTER the vehicle question and BEFORE the asserted/comparable split: a
       * bare registered name names the un-designated class. Additive by
       * construction — it returns the original answer in every other case —
       * and `registrantAttested` below still runs on whatever it returns. */
      sec = bareClassPromote(sec);
      if (sec.comparable) {
        if (!attestedAnySpelling(sec.ticker, f.nameRaw, f.iss || "")) { compUnattested++; continue; }
        /* ONLY WHERE THE FILING STATES NO CLASS — the owner's decision covers
         * exactly that. Measured on the first regen (2026-12-14): 11,943 of
         * 49,214 comparable keys DID state a class ("Pioneer Fundamental Growth
         * Fund K" -> PIGFX, Class A) and would have shown another class's symbol
         * under the asterisk. Those stay blank. */
        if (shareClassToken(f.nameRaw) || shareClassToken(f.name)) { compClassStated++; continue; }
        /* AND WHERE THE COMPARABLE NAMES THE WRONG THING (2026-12-15): a class
         * stated anywhere in the name that differs from the symbol's class, a
         * descriptor-only registry series the filing never attributes to its
         * registrant (DFA/BlackRock emerging markets -> American Century's
         * `EMERGING MARKETS FUND`), and American Funds' Growth / Growth-and-
         * Income PORTFOLIO taking a filed `Growth Fund`. Measured on the live
         * table: 8,589 rows / 6.51M readers, read by hand. */
        const regRow = REG_BY_TK.get(String(sec.ticker).toUpperCase()) || [];
        const cgr = comparableRefusal(f.nameRaw || f.name || "", f.iss || "", regRow[0], regRow[3]);
        if (cgr) { compGuarded[cgr] = (compGuarded[cgr] || 0) + 1; continue; }
        const cprev = compTable.get(key);
        if (cprev !== undefined && cprev !== sec.ticker) conflicts.push([key, cprev, sec.ticker]);
        compTable.set(key, sec.ticker);
        gainComp++;
        compKeys.add(key);
        for (const m of mem) planComp.set(`${m.ein}|${m.pn}`, m.ppl);
        continue;
      }
      const viaAdm = /\+admclass$/.test(sec.why || "");
      /* THE CAPITAL GROUP ABBREVIATION ARM IS EXEMPT FROM `registrantAttested`,
       * and `lib-af-abbrev.mjs`'s header carries the whole argument with its
       * three whole-population measurements. In one line: that guard asks
       * whether the registrant's distinctive vocabulary appears in the FILED
       * spelling, and this arm's entire subject matter is a filed spelling that
       * abbreviates it, so the guard refutes the arm's premise rather than
       * testing it — 1,557 of the 18,802 gained rows / 456 keys, of which 960 stay
       * refused even when it is asked of the house-repaired spelling. What
       * stands in its place is stricter and is computed against the repaired
       * reading: a stated house at the LEAD, a destination inside the
       * registry-derived Capital Group family, a product abbreviating exactly
       * ONE of its series, and a class that series registers. */
      const viaAf = (sec.why || "") === "af-abbrev";
      /* THE FIDELITY FAMILY OF THAT ARM IS **NOT** EXEMPT, AND THAT IS A
       * MEASUREMENT RATHER THAN A JUDGMENT. The structural argument above
       * applies to it word for word, so I shipped the exemption first and had
       * the generator ask the guard anyway and tally the refusals it would have
       * made: **0 rows / 0 keys** of 13,183 gains. The exemption was therefore
       * licensing nothing — Fidelity's registrant names carry `fidelity` and
       * `attestedAnySpelling` accepts even the contracted `FID` — so it is
       * removed and the guard runs, which is strictly safer and one fewer
       * special case. Proven equivalent rather than argued: the two
       * generations differ by ADDED 0 / REMOVED 0 / CHANGED 0 keys. */
      /* `startsWith`, not equality, because the ISSUER-CELL ask tags its
       * answers `fid-abbrev+iss` — and a tally keyed on equality would have
       * dropped the whole new route out of the report while every figure above
       * it still moved. The two routes are also counted SEPARATELY below, so
       * the ship's claim is attributable without a second regeneration. */
      const viaFid = (sec.why || "").startsWith("fid-abbrev");
      const viaFidIss = (sec.why || "") === "fid-abbrev+iss";
      /* THE VANGUARD AND JOHN HANCOCK FAMILIES ARE EXEMPT FROM `registrantAttested`
       * FOR THE CAPITAL GROUP REASON, NOT BY ANALOGY, and the exempted population
       * is MEASURED below rather than assumed away. The guard asks whether the
       * registrant's distinctive vocabulary appears in the FILED spelling, and
       * these two families exist precisely because the filer CONTRACTED it:
       * `VANGUARD INDEX FUNDS` says nothing distinctive beyond `vanguard`, which
       * `VGD` is not — this file already records that exact refusal costing the
       * Admiral arm its plain index funds. What stands in its place is the same
       * stricter conjunction computed against the repaired reading: a stated
       * house at the LEAD, a destination inside a registry-derived family that
       * `assertFamily` holds to ONE house by band and name test, a product
       * abbreviating exactly ONE of its series, and a class THAT SERIES
       * REGISTERS. So a wrong answer can still only ever be the wrong Vanguard
       * fund or the wrong John Hancock fund. */
      const viaVg = (sec.why || "") === "vg-abbrev";
      const viaJh = (sec.why || "") === "jh-abbrev";
      /* `attestedAnySpelling`, not `registrantAttested`: the guard is asked of
       * the filing as written AND of the destination-blind typo repair, which
       * is the only one of the four candidate spellings that is both
       * non-circular and not inert. ATTESTATION_INPUTS carries the whole
       * measurement. The touchable population is exactly the rows carrying a
       * `MEFS` token, because `deTypo` is the identity everywhere else. */
      if (viaVg || viaJh) {
        /* the exemption's own price, tallied before it is taken */
        if (!attestedAnySpelling(sec.ticker, f.nameRaw, f.iss || "")) {
          if (viaVg) { vgWouldRefuse++; vgWouldRefuseKeys.add(key); }
          else { jhWouldRefuse++; jhWouldRefuseKeys.add(key); }
        }
      }
      if (!viaAf && !viaVg && !viaJh && !attestedAnySpelling(sec.ticker, f.nameRaw, f.iss || "")) {
        unattested++;
        unattestedPpl += ppl;
        if (viaAdm) { admUnattested++; admUnattestedKeys.add(key); }
        if (!unattestedKeys.has(key)) unattestedKeys.set(key, { tk: sec.ticker, iss: f.iss || "",
          name: f.nameRaw, series: sec.series || "", why: sec.why || "",
          ent: (entitiesByTicker.get(sec.ticker) || [])[0] || "" });
        continue;
      }
      gainExact++;
      for (const m of mem) planExact.set(`${m.ein}|${m.pn}`, m.ppl);
      if (viaAdm) {
        admRows++;
        admDollars += +f.value || 0;
        admKeys.add(key);
        admAcks.add(ack);
        for (const m of mem) admPlans.set(`${m.ein}|${m.pn}`, m.ppl);
      }
      if (viaAf) {
        afRows++;
        afDollars += +f.value || 0;
        afKeys.add(key);
        afAcks.add(ack);
        for (const m of mem) afPlans.set(`${m.ein}|${m.pn}`, m.ppl);
      }
      if (viaFid && String(sec.how || "").includes("+former")) {
        fidFormerRows++;
        fidFormerDollars += +f.value || 0;
        fidFormerKeys.set(key, { tk: sec.ticker, iss: f.iss || "", name: f.nameRaw,
          series: sec.series || "", cls: sec.className || "", how: sec.how || "" });
        for (const m of mem) fidFormerPlans.set(`${m.ein}|${m.pn}`, m.ppl);
      }
      if (viaFidIss) {
        fidIssRows++;
        fidIssDollars += +f.value || 0;
        fidIssKeys.set(key, { tk: sec.ticker, iss: f.iss || "", name: f.nameRaw,
          series: sec.series || "", cls: sec.className || "", how: sec.how || "" });
        for (const m of mem) fidIssPlans.set(`${m.ein}|${m.pn}`, m.ppl);
      }
      if (viaFid) {
        fidRows++;
        fidDollars += +f.value || 0;
        fidKeys.add(key);
        fidAcks.add(ack);
        for (const m of mem) fidPlans.set(`${m.ein}|${m.pn}`, m.ppl);
        const ckey = `${sec.how || "?"}:${sec.className || "?"}`;
        fidClass.set(ckey, (fidClass.get(ckey) || 0) + 1);
      }
      const famTally = (rowsInc, keysMap, acks, plans) => {
        acks.add(ack);
        for (const m of mem) plans.set(`${m.ein}|${m.pn}`, m.ppl);
        let v = keysMap.get(key);
        if (!v) keysMap.set(key, v = { tk: sec.ticker, iss: f.iss || "", name: f.nameRaw,
          series: sec.series || "", cls: sec.className || "", how: sec.how || "",
          type: f.type || "", rows: 0, ppl: 0, val: 0 });
        v.rows++; v.ppl += ppl; v.val += +f.value || 0;
        return rowsInc;
      };
      if (viaVg) {
        vgRows++; vgDollars += +f.value || 0;
        famTally(1, vgKeys, vgAcks, vgPlans);
      }
      if (viaJh) {
        jhRows++; jhDollars += +f.value || 0;
        famTally(1, jhKeys, jhAcks, jhPlans);
      }
      /* the LEADING-TOKEN DIGIT REPAIR, across whichever family answered: the
       * repair is in `houseRun`, so its population is a property of the name and
       * not of the family, and a tally keyed on one family would miss it. */
      if (viaAf || viaVg || viaJh || viaFid) {
        const lead = (afToks(f.nameRaw)[0] || "");
        if (/[a-z]\d+$/.test(lead)) {
          digitRows++; digitDollars += +f.value || 0;
          for (const m of mem) digitPlans.set(`${m.ein}|${m.pn}`, m.ppl);
          let v = digitKeys.get(key);
          if (!v) digitKeys.set(key, v = { tk: sec.ticker, iss: f.iss || "", name: f.nameRaw,
            series: sec.series || "", cls: sec.className || "", why: sec.why || "",
            type: f.type || "", rows: 0, ppl: 0, val: 0 });
          v.rows++; v.ppl += ppl; v.val += +f.value || 0;
        }
      }
      const prev = table.get(key);
      if (prev !== undefined && prev !== sec.ticker) conflicts.push([key, prev, sec.ticker]);
      table.set(key, sec.ticker);
      gains.push({ ack, sponsor: lead.sponsorName, ppl, iss: f.iss || "", name: f.nameRaw,
        nameClean: f.name, type: f.type || "", value: +f.value || 0, tk: sec.ticker,
        series: sec.series || "", cls: sec.className || "", why: sec.why || "" });
    }
  }
}

/* ONE KEY CANNOT CARRY TWO SYMBOLS. The key is the pair of raw cells and
 * `resolveHolding` is a pure function of them, so a conflict means something
 * upstream is not deterministic and the table must not be written. */
if (conflicts.length) {
  console.error(`gen-sec-tickers: ${conflicts.length} key(s) resolve to MORE THAN ONE ticker — refusing to write:`);
  for (const [k, a, b] of conflicts.slice(0, 10)) console.error(`  ${JSON.stringify(k)}: ${a} vs ${b}`);
  process.exit(1);
}
/* A key that is ALSO reached as a comparable elsewhere would mean the same two
 * cells answer two ways, which the purity argument forbids. */
const both = [...table.keys()].filter((k) => compKeys.has(k));
if (both.length) {
  console.error(`gen-sec-tickers: ${both.length} key(s) answer asserted AND comparable — refusing to write`);
  process.exit(1);
}

const sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);
const sumOf = sum;
const fig = {
  rows, already, ftkHeld, blank,
  exactRows: gainExact, exactPlans: planExact.size, exactPpl: sum(planExact),
  compRows: gainComp, compPlans: planComp.size, compPpl: sum(planComp),
  keys: table.size,
};
const report = [
  `rows examined (published + served)        ${rows.toLocaleString()}`,
  `already resolve today (untouched)         ${already.toLocaleString()}`,
  `held by the filing's own f.tk (excluded)  ${ftkHeld.toLocaleString()}`,
  `the page never asks (gic/loan/stock/...)   ${suppressed.toLocaleString()}`,
  `REFUSED, POOLED vehicle (not the fund)   ${pooledRefused.toLocaleString()} rows / ${pooledKeys.size.toLocaleString()} keys -> ${planPooled.size.toLocaleString()} plans / ${sumOf(planPooled).toLocaleString()} ppl`,
  `REFUSED, registrant unattested           ${unattested.toLocaleString()} rows / ${unattestedKeys.size.toLocaleString()} keys (participant sum, double-counted: ${unattestedPpl.toLocaleString()})`,
  `GAIN an ASSERTED symbol                   ${gainExact.toLocaleString()} rows -> ${planExact.size.toLocaleString()} plans / ${sum(planExact).toLocaleString()} ppl`,
  `gain a COMPARABLE (shipped, asterisked, no fee)  ${gainComp.toLocaleString()} rows -> ${planComp.size.toLocaleString()} plans / ${sum(planComp).toLocaleString()} ppl`,
  `still blank                               ${blank.toLocaleString()}`,
  `distinct keys written                     ${table.size.toLocaleString()}`,
  `SWAPS                                     0  (a key exists only where the page resolves nothing and f.tk is absent)`,
  `LOSSES                                    0  (the arm runs last and only fills a blank)`,
].join("\n");
console.error(report);
console.error([
  ``,
  `THE HOUSELESS ADMIRAL ARM, attributed by the +admclass tag:`,
  `  GAIN an ASSERTED symbol                 ${admRows.toLocaleString()} rows / ${admKeys.size.toLocaleString()} keys / ${admAcks.size.toLocaleString()} acks -> ${admPlans.size.toLocaleString()} plans / ${sum(admPlans).toLocaleString()} ppl / $${admDollars.toLocaleString()}`,
  `  REFUSED, registrant unattested          ${admUnattested.toLocaleString()} rows / ${admUnattestedKeys.size.toLocaleString()} keys  (the plain index funds: the registrant says nothing distinctive beyond \`vanguard\` and the filing omits it)`,
  `  REFUSED, the NAME names another house   ${admForeignKeys.size.toLocaleString()} keys`,
  ``,
  `THE CAPITAL GROUP ABBREVIATION ARM, attributed by the af-abbrev tag:`,
  `  GAIN an ASSERTED symbol                 ${afRows.toLocaleString()} rows / ${afKeys.size.toLocaleString()} keys / ${afAcks.size.toLocaleString()} acks -> ${afPlans.size.toLocaleString()} plans / ${sum(afPlans).toLocaleString()} ppl / $${afDollars.toLocaleString()}`,
  `  registry-derived family                 ${AF_FAMILY_N} registrants / ${AF_INDEX.series.size} series`,
  ``,
  `THE FIDELITY FAMILY OF THAT ARM, attributed by the fid-abbrev tag:`,
  `  GAIN an ASSERTED symbol                 ${fidRows.toLocaleString()} rows / ${fidKeys.size.toLocaleString()} keys / ${fidAcks.size.toLocaleString()} acks -> ${fidPlans.size.toLocaleString()} plans / ${sum(fidPlans).toLocaleString()} ppl / $${fidDollars.toLocaleString()}`,
  `  registry-derived family                 ${FID_FAMILY_N} registrants / ${FID_INDEX.series.size} series`,
  `  by class and route:                     ${[...fidClass].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} x${n}`).join(" · ") || "(none)"}`,
  ``,
  `  OF THOSE, the ISSUER-CELL route (+iss): the house is in column (a) and the`,
  `  product in column (c), so the arm is asked the string the PAGE composes:`,
  `    GAIN an ASSERTED symbol               ${fidIssRows.toLocaleString()} rows / ${fidIssKeys.size.toLocaleString()} keys -> ${fidIssPlans.size.toLocaleString()} plans / ${sum(fidIssPlans).toLocaleString()} ppl / $${fidIssDollars.toLocaleString()}`,
  `    distinct ISSUER cells reached         ${[...new Set([...fidIssKeys.values()].map((v) => v.iss))].map((x) => JSON.stringify(x)).join(" · ") || "(none)"}`,
  ``,
  `  AND the SOURCED FORMER-NAME route (+former): the filing states the name the`,
  `  fund carried before the issuer renamed it, which the registry does not hold:`,
  `    GAIN an ASSERTED symbol               ${fidFormerRows.toLocaleString()} rows / ${fidFormerKeys.size.toLocaleString()} keys -> ${fidFormerPlans.size.toLocaleString()} plans / ${sum(fidFormerPlans).toLocaleString()} ppl / $${fidFormerDollars.toLocaleString()}`,
  ``,
  ``,
  `THE VANGUARD FAMILY OF THAT ARM, attributed by the vg-abbrev tag:`,
  `  GAIN an ASSERTED symbol                 ${vgRows.toLocaleString()} rows / ${vgKeys.size.toLocaleString()} keys / ${vgAcks.size.toLocaleString()} acks -> ${vgPlans.size.toLocaleString()} plans / ${sum(vgPlans).toLocaleString()} ppl / $${vgDollars.toLocaleString()}`,
  `  registry-derived family                 ${VG_FAMILY_N} registrants / ${VG_INDEX.series.size} series`,
  `  attestation WOULD have refused          ${vgWouldRefuse.toLocaleString()} rows / ${vgWouldRefuseKeys.size.toLocaleString()} keys  (the exemption's measured price, not an assumption)`,
  ``,
  `THE JOHN HANCOCK FAMILY OF THAT ARM, attributed by the jh-abbrev tag:`,
  `  GAIN an ASSERTED symbol                 ${jhRows.toLocaleString()} rows / ${jhKeys.size.toLocaleString()} keys / ${jhAcks.size.toLocaleString()} acks -> ${jhPlans.size.toLocaleString()} plans / ${sum(jhPlans).toLocaleString()} ppl / $${jhDollars.toLocaleString()}`,
  `  registry-derived family                 ${JH_FAMILY_N} registrants / ${JH_INDEX.series.size} series`,
  `  attestation WOULD have refused          ${jhWouldRefuse.toLocaleString()} rows / ${jhWouldRefuseKeys.size.toLocaleString()} keys`,
  ``,
  `THE LEADING-TOKEN DIGIT REPAIR (houseRun), across ALL FOUR families:`,
  `  GAIN an ASSERTED symbol                 ${digitRows.toLocaleString()} rows / ${digitKeys.size.toLocaleString()} keys -> ${digitPlans.size.toLocaleString()} plans / ${sum(digitPlans).toLocaleString()} ppl / $${digitDollars.toLocaleString()}`,
  ``,
  `PRECEDENCE: a hedged registry answer replaced by an arm naming the STATED class`,
  `  spellings overridden                    ${compOverridden.toLocaleString()}  (distinct (iss, raw, clean) triples — \`secAsk\` is cached, so this is not a row count)`,
].join("\n"));
if (admForeignKeys.size) {
  console.error(`\nEVERY key the Admiral arm refused for a foreign house in the NAME:`);
  for (const [, a] of admForeignKeys)
    console.error(`  [${a.house}] filed=${JSON.stringify(a.name)}  iss=${JSON.stringify(a.iss)}  would have published ${a.tk} ("${a.series}")`);
}
/* EVERY KEY THE TWO NEW FAMILIES ADD, PRINTED FOR READING. *A resolver GAIN is
 * evidence the string reaches a fund, not evidence it reaches THIS fund*, so the
 * discharge for a widening is the list, not the count — and the filed TYPE is
 * printed beside each because a symbol can be right for the FUND and wrong for
 * the VEHICLE, which is how both of this project's vehicle defects were found. */
for (const [label, km] of [["VANGUARD (vg-abbrev)", vgKeys], ["JOHN HANCOCK (jh-abbrev)", jhKeys]]) {
  if (!km.size) continue;
  console.error(`\nEVERY KEY THE ${label} FAMILY ADDS — ${km.size} keys, by readers, so every newly reached name is READ:`);
  for (const [, v] of [...km].sort((a, b) => b[1].ppl - a[1].ppl))
    console.error(`  ${v.tk}  ${String(v.ppl).padStart(9)} ppl  ${String(v.rows).padStart(5)} rows  $${(v.val / 1e6).toFixed(1).padStart(9)}M  type=${JSON.stringify(String(v.type).slice(0, 22))}  iss=${JSON.stringify(v.iss)}  filed=${JSON.stringify(v.name)}  -> "${v.series}" / ${v.cls} / ${v.how}`);
}
if (digitKeys.size) {
  console.error(`\nEVERY KEY THE LEADING-TOKEN DIGIT REPAIR ADDS — ${digitKeys.size} keys, whichever family answered:`);
  for (const [, v] of [...digitKeys].sort((a, b) => b[1].ppl - a[1].ppl))
    console.error(`  [${v.why}] ${v.tk}  ${String(v.ppl).padStart(9)} ppl  ${String(v.rows).padStart(5)} rows  type=${JSON.stringify(String(v.type).slice(0, 22))}  filed=${JSON.stringify(v.name)}  -> "${v.series}" / ${v.cls}`);
}
if (fidFormerKeys.size) {
  console.error(`\nEVERY KEY THE FORMER-NAME ROUTE (+former) ADDS, so every newly reached name is READ:`);
  for (const [, v] of [...fidFormerKeys].sort((a, b) => (a[1].iss + a[1].name).localeCompare(b[1].iss + b[1].name)))
    console.error(`  ${v.tk}  iss=${JSON.stringify(v.iss)}  filed=${JSON.stringify(v.name)}  -> "${v.series}" / ${v.cls} / ${v.how}`);
}
if (fidIssKeys.size) {
  /* EVERY KEY THE ISSUER-CELL ROUTE ADDS, PRINTED FOR READING. A widening is
   * licensed only when every newly reached name has been read, and this is the
   * list that discharges it — not a count, and not a sample. */
  console.error(`\nEVERY KEY THE ISSUER-CELL ROUTE (+iss) ADDS, so every newly reached name is READ:`);
  for (const [, v] of [...fidIssKeys].sort((a, b) => (a[1].iss + a[1].name).localeCompare(b[1].iss + b[1].name)))
    console.error(`  ${v.tk}  iss=${JSON.stringify(v.iss)}  filed=${JSON.stringify(v.name)}  -> "${v.series}" / ${v.cls} / ${v.how}`);
}
if (unattestedKeys.size) {
  console.error(`\nEVERY REFUSED KEY, so the class is read and not merely counted:`);
  for (const [, u] of unattestedKeys)
    console.error(`  ${u.tk}  filed=${JSON.stringify(u.name)}  iss=${JSON.stringify(u.iss)}  reg="${u.ent}"  via ${u.why}`);
}

if (DUMP) {
  /* a SEEDED uniform draw over the gain rows — ranking would pick the biggest
   * plans, which are systematically different, and a rate needs a random draw.
   * `--why <substr>` narrows the POOL to one arm's gains, because a draw over
   * every gain cannot read a rate for the arm that just shipped: a uniform draw
   * over 4,700 rows will not reliably surface 800 of them (the 10:4xZ lesson,
   * where 30 VALIC keys needed a draw aimed at the sub-population BY NAME). */
  const pool = WHY ? gains.filter((g) => String(g.why || "").includes(WHY)) : gains;
  let h = 2166136261 >>> 0;
  for (const c of String(SEED)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rand = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
  const seen = new Set();
  if (WHY && !pool.length) throw new Error(`gen-sec-tickers: --why ${WHY} selected 0 of ${gains.length} gains — the tag moved, and an empty draw reads exactly like a clean one`);
  console.log(`\nUNIFORM DRAW of ${DUMP} gain rows, seed=${SEED} (of ${pool.length.toLocaleString()}${WHY ? ` tagged ${WHY}, from ${gains.length.toLocaleString()} total` : ""})`);
  while (seen.size < Math.min(DUMP, pool.length)) {
    const i = Math.floor(rand() * pool.length);
    if (seen.has(i)) continue;
    seen.add(i);
    const g = pool[i];
    console.log(`\n[${i}] ${g.sponsor}  (${g.ppl.toLocaleString()} ppl)  ack=${g.ack}`);
    console.log(`     filed name : ${JSON.stringify(g.name)}`);
    if (g.nameClean !== g.name) console.log(`     cleaned    : ${JSON.stringify(g.nameClean)}`);
    console.log(`     issuer     : ${JSON.stringify(g.iss)}   type: ${JSON.stringify(g.type)}   $${g.value.toLocaleString()}`);
    console.log(`     SEC answer : ${g.tk}   series "${g.series}"  class "${g.cls}"  via ${g.why}`);
  }
}

/* ---------- the asset ---------- */
/* computed here rather than at import time so a `--dump` or `--with-comparables`
 * run cannot be made to fail by a slice marker moving: the fingerprint is only
 * needed by the two modes that write or judge the asset. */
const CODE_FP = codeFingerprint().fp;
const SEC_ROWS = JSON.parse(readFileSync(`${ROOT}/sec-funds.json`, "utf8")).funds.length;
const keys = [...table.keys()].sort();
const body = keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(table.get(k))}`).join(",\n");
const compKeysSorted = [...compTable.keys()].sort();
const compBody = compKeysSorted.map((k) => `${JSON.stringify(k)}:${JSON.stringify(compTable.get(k))}`).join(",\n");
const asset = `/* wampo — GENERATED by scripts/gen-sec-tickers.mjs. DO NOT HAND-EDIT.
 *
 * The last-resort symbol table for the report's \`lookupTicker\`: the answers
 * scripts/match-sec-tickers.mjs gives for published holding names the page's
 * own chain cannot resolve, from the SEC Investment Company Series and Class
 * file (sec-funds.json, ${SEC_ROWS.toLocaleString()} series/class rows).
 *
 * ASSERTED ANSWERS ONLY. A \`comparable\` — the SEC registers several share
 * classes and the filing states none — is NOT in here: it would publish an
 * asterisked approximation on ${fig.compPlans.toLocaleString()} plans reaching ${fig.compPpl.toLocaleString()}
 * participants, which is a decision of its own.
 *
 * Key: the two raw cells the page holds, joined by NUL —
 *   (f.iss || "") + "\\u0000" + (f.nameRaw || f.name || "")
 * No normalisation on either side, so there is no browser twin to drift. A
 * spelling absent from this table resolves to nothing, which is the honest
 * status quo and never a wrong symbol.
 *
 * ${fig.keys.toLocaleString()} keys, covering ${fig.exactRows.toLocaleString()} published rows across ${fig.exactPlans.toLocaleString()} plans
 * reaching ${fig.exactPpl.toLocaleString()} participants. Swaps 0, losses 0: a key is written only
 * where the page's chain returns nothing AND the row carries no \`f.tk\`.
 */
const SEC_TICKERS = {
${body}
};
/* COMPARABLES — the registry finds the fund, the filing states no class. The
 * page renders these with the asterisk and NO expense ratio (owner decision #2,
 * 2026-11-05). ${compTable.size.toLocaleString()} keys; ${compUnattested.toLocaleString()} rows refused by the registrant-attestation guard,
 * ${compClassStated.toLocaleString()} rows refused because the filed name states a share class,
 * ${Object.entries(compGuarded).map(([k, v]) => v.toLocaleString() + " " + k).join(", ") || "0"} rows refused by lib-comparable-guard. */
const SEC_COMPARABLES = {
${compBody}
};
/* a pin the smoke test and scripts/sec-tickers-test.mjs assert, so a
 * regenerated table that lost its consumer fails a gate rather than a reader */
const SEC_TICKERS_PIN = ${JSON.stringify(keys.length ? { key: keys[0], tk: table.get(keys[0]) } : null)};
/* THE FINGERPRINT OF THE CODE THIS TABLE WAS BUILT FROM — scripts/
 * lib-sec-fingerprint.mjs, asserted by scripts/sec-tickers-stamp-test.mjs in
 * site-test. It covers apppath's slice of app.js + fund-er.js, the matcher,
 * the AF family, this generator, lib-ledger and lib-schema, and DELIBERATELY
 * NOT sec-funds.json or the lineup store: a registry refresh must never redden
 * a gate. A mismatch means a resolver or a name cleaner moved and this table
 * was not regenerated, so every key that change would add is silently
 * withheld — which is how 66 gain rows / 9,224 participants accumulated
 * unreported across five ships on 2026-10-11. */
${codeLine(CODE_FP)}
`;

/* ---------- --check: the REPORT, not a byte comparison ----------
 *
 * REWRITTEN 2026-10-11. This used to be `have === asset`, and that comparison
 * could never be a gate anywhere: the asset's own header interpolates
 * `sec-funds.json`'s row count AND four figures derived from the lineup store,
 * so it reported STALE whenever the SEC registry grew or the hourly pipeline
 * committed one more filing — with no defect present. *A check that conflates
 * three independent inputs cannot say which one moved*, and this project's
 * record is explicit that a gate reddening with nothing wrong is worse than no
 * gate.
 *
 * So the verdict is keyed on the two things that are about US:
 *   - the KEY MAP, which is what the page can resolve; and
 *   - the CODE FINGERPRINT, which is whether this table knows its own parents.
 * Header figures moving on their own are reported and are NOT a failure — they
 * are the registry and the store doing what they do.
 *
 * ADDED keys are the SILENT WITHHOLDING this whole item is about, so they are
 * priced in the project's units (rows / acks / participants / dollars) rather
 * than counted. CHANGED keys are the opposite direction and worse: a symbol the
 * page publishes that our own code would no longer write.
 *
 * It is wired into NO workflow on purpose — it walks 1,721,920 rows. The cheap
 * half of this question is `scripts/sec-tickers-stamp-test.mjs`, which asks only
 * whether the fingerprint matches and runs in 0.3s in `site-test`. */
if (CHECK) {
  const have = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  let old = null;
  if (have) {
    try { old = vm.runInNewContext(have + "\nSEC_TICKERS;"); }
    catch (e) { console.error(`gen-sec-tickers --check: the committed asset does not evaluate (${e.message}) — treating it as absent`); }
  }
  if (!old) {
    console.error("gen-sec-tickers --check: no readable committed table — run the generator");
    process.exit(1);
  }
  const added = [], removed = [], changed = [];
  for (const k of table.keys()) {
    if (!(k in old)) added.push(k);
    else if (old[k] !== table.get(k)) changed.push([k, old[k], table.get(k)]);
  }
  for (const k of Object.keys(old)) if (!table.has(k)) removed.push(k);

  /* price the ADDED keys through the gain rows that carry them, so the report
   * is in participants and not only in keys. Participants are summed over
   * DISTINCT ACKS — summing per ROW is the recorded error that once inflated a
   * class by 8x. */
  const addedSet = new Set(added);
  const aRows = gains.filter((g) => addedSet.has(`${g.iss}\u0000${g.name}`));
  const aAcks = new Map();
  let aDollars = 0;
  for (const g of aRows) { aAcks.set(g.ack, g.ppl); aDollars += g.value || 0; }
  const aPpl = [...aAcks.values()].reduce((a, b) => a + b, 0);

  const stamped = assetFingerprint(OUT);
  const stampMoved = stamped !== CODE_FP;
  const headerOnly = have !== asset && !added.length && !removed.length && !changed.length && !stampMoved;

  console.error([
    ``,
    `gen-sec-tickers --check — what a regeneration would do to the committed table`,
    `  keys committed                          ${Object.keys(old).length.toLocaleString()}`,
    `  keys a regeneration writes              ${table.size.toLocaleString()}`,
    `  ADDED   (silently withheld today)       ${added.length.toLocaleString()} keys -> ${aRows.length.toLocaleString()} rows / ${aAcks.size.toLocaleString()} acks / ${aPpl.toLocaleString()} ppl / $${aDollars.toLocaleString()}`,
    `  CHANGED (the page publishes a symbol our code would not write)  ${changed.length.toLocaleString()}`,
    `  REMOVED (no longer reachable)           ${removed.length.toLocaleString()}`,
    `  code fingerprint                        ${stampMoved ? "MOVED" : "matches"}`,
    `    stamped in the asset : ${stamped || "<none>"}`,
    `    the committed code   : ${CODE_FP}`,
  ].join("\n"));
  for (const [k, a, b] of changed.slice(0, 20)) console.error(`    CHANGED ${JSON.stringify(k)}: ${a} -> ${b}`);
  for (const k of removed.slice(0, 10)) console.error(`    REMOVED ${JSON.stringify(k)}`);
  if (added.length) {
    /* a SEEDED uniform draw, never the head of the list: ranked members are
     * systematically different and a rate needs a random draw. */
    let h = 2166136261 >>> 0;
    for (const c of String(SEED)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const rand = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
    const seen = new Set();
    console.error(`\n  UNIFORM DRAW of up to 12 ADDED keys, seed=${SEED}:`);
    while (seen.size < Math.min(12, added.length)) {
      const i = Math.floor(rand() * added.length);
      if (seen.has(i)) continue;
      seen.add(i);
      const k = added[i];
      const [iss, nm] = k.split("\u0000");
      console.error(`    ${table.get(k).padEnd(7)} iss=${JSON.stringify(iss)} name=${JSON.stringify(nm)}`);
    }
  }
  if (headerOnly) {
    console.error(`\ngen-sec-tickers --check: the key map and the code fingerprint both MATCH.`);
    console.error(`  The asset bytes differ only in header figures derived from sec-funds.json and`);
    console.error(`  the lineup store, which move on their own. NOT a failure.`);
    process.exit(0);
  }
  if (!added.length && !removed.length && !changed.length && !stampMoved) {
    console.error(`\ngen-sec-tickers: sec-tickers.js is up to date`);
    process.exit(0);
  }
  console.error(`\ngen-sec-tickers: sec-tickers.js is STALE — run \`node scripts/gen-sec-tickers.mjs\`, then`);
  console.error(`  \`node scripts/stamp-assets.mjs\`, and commit sec-tickers.js + index.html together.`);
  process.exit(1);
}
if (WITH_COMP) { console.log(report); process.exit(0); }
writeFileSync(OUT, asset);
console.error(`\ngen-sec-tickers: wrote sec-tickers.js — ${table.size.toLocaleString()} keys, ${asset.length.toLocaleString()} bytes`);
