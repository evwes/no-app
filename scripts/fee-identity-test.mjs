#!/usr/bin/env node
/* GATE for "no fee estimate without exact identity" (owner-approved build,
 * 2026-12-22).
 *
 * The page's name-pattern estimate (`fund-er.js`, "est.") may print only where
 * the row resolves to an exact, non-asterisked symbol whose sourced class, if
 * one is recorded, does not contradict the class the filing states. Anywhere
 * else it is withheld and the cell says why.
 *
 *   1. MasTec (EIN 650829355 PN 002, ack 20260629150942NAL0011863169002):
 *      fourteen `FIDELITY FREEDOM 20xx INSTL` rows, filed names copied out of
 *      the store verbatim, published 0.50% est. while the auditor's own
 *      schedule in the same filing names the Freedom INDEX series (FFOPX, the
 *      2050 class, 0.08%). All fourteen must render BLANK and withheld. If a
 *      future resolver gives these rows an exact symbol, this fails — which is
 *      the point: the filing names the Index series and that symbol would have
 *      to be the Index one before any estimate is licensed.
 *   2. A correct-exact control: an exact registered class keeps its estimate
 *      (asked with the sourced table switched OFF, so the estimate itself is
 *      what prints and a future sourcing pass cannot make this pass vacuously).
 *   3. The class-conflict arm, against a FROZEN one-entry sourced table: a
 *      filing stating R3 where the symbol's sourced class is R6 is withheld.
 *   4. A starred comparable never reaches the gate with an estimate — the
 *      chain nulls it first, which is why the gate carries no star conjunct.
 *   5. The average-ER card averages only what the table would print.
 *   6. Mutations: the gate neutered, and the conflict clause neutered, must
 *      each flip exactly their own fixtures — and the control must still hold
 *      on each mutant, so a mutant that merely broke the renderer fails.
 *
 * CI-safe: reads no store; every fixture is a literal.
 */
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { buildRenderer, composeSource } from "./apppath.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let bad = 0;
const fail = (m) => { bad++; console.log("  FAIL " + m); };
const ok = (m) => console.log("  ok   " + m);

const MASTEC = ["2010", "2015", "2020", "2025", "2030", "2035", "2040", "2045", "2050", "2055", "2060", "2065", "2070"]
  .map((y) => `FIDELITY FREEDOM ${y} INSTL`).concat(["FIDELITY FREEDOM INCOME INSTL"]);
if (MASTEC.length !== 14) throw new Error("fixture: MasTec pins 14 rows");
const EXACT = { name: "Vanguard 500 Index Fund Admiral Shares", type: "Mutual fund", tk: "VFIAX" };
const CONFLICT = { name: "MFS Value Fund R3", type: "Mutual fund", tk: "MEIKX" };
const STARRED = { name: "Vanguard Target Retirement 2050 Trust", type: "Collective trust" };

const tmp = mkdtempSync(path.join(os.tmpdir(), "feeidtest-"));
const frozenFacts = path.join(tmp, "fund-facts.js");
writeFileSync(frozenFacts, 'const FUND_FACTS = { "MEIKX": { "er": 0.44, "erAsOf": "2026-11-30", "cls": "r6" } };\n'
  + "const FUND_VEHICLES = {};\nconst FUND_VEHICLE_BANDS = {};\n");

const plan = { sponsorName: "Fixture Co", ticker: "" };
function render(R, f) {
  const row = { value: 1e6, ...f, nameRaw: f.name, name: R.clean(f.name) };
  return R.renderRow(plan, row, "menu", 1e7);
}

function run(appjs, label) {
  const R = buildRenderer({ appjs });                         // real assets
  const N = buildRenderer({ appjs, fundfacts: frozenFacts }); // frozen one-entry sourced table
  const X = buildRenderer({ appjs, fundfacts: false });       // no sourced table at all
  const out = {};
  /* 1 */
  const mastec = MASTEC.map((n) => render(R, { name: n, type: "Mutual fund" }));
  out.mastecBlank = mastec.filter((r) => r.erShown == null && r.estWithheld && !r.tk && r.er != null).length;
  out.mastecEst = mastec.filter((r) => r.erShown != null).length;
  /* 2 */
  const ex = render(X, { name: EXACT.name, type: EXACT.type });
  out.exactKept = ex.tk === EXACT.tk && !ex.star && ex.er != null && ex.erShown === ex.er && !ex.estWithheld;
  /* 3 */
  const cf = render(N, { name: CONFLICT.name, type: CONFLICT.type });
  out.conflictTk = cf.tk;
  out.conflictBlank = cf.tk === CONFLICT.tk && cf.er != null && cf.erShown == null && cf.estWithheld && cf.symbolClassConflict;
  /* 4 */
  const st = render(R, { name: STARRED.name, type: STARRED.type });
  out.starNoEst = !(st.star && !st.erSourced && st.erShown != null);
  out.starIsStar = !!st.star;
  /* 5: the card, sliced from this app.js */
  const app = readFileSync(appjs, "utf8");
  const a = app.indexOf("  function filedAvgER(plan) {"), b = app.indexOf("  function curatedAvgER(plan) {", a);
  const { src } = composeSource({ appjs, fundfacts: false });
  const tail = src.lastIndexOf("})();");
  const ctx = { console }; vm.createContext(ctx);
  vm.runInContext(src.slice(0, tail) + app.slice(a, b) + "\n  globalThis.__card = filedAvgER;\n" + src.slice(tail), ctx);
  const cardOnly = ctx.__card({ filedLineup: { funds: MASTEC.map((n) => ({ name: n, type: "Mutual fund", value: 1e6 })) } });
  const cardMixed = ctx.__card({ filedLineup: { funds: [{ name: EXACT.name, type: EXACT.type, value: 3e6 }, { name: MASTEC[8], type: "Mutual fund", value: 1e6 }] } });
  out.cardNoFreedom = cardOnly == null;
  out.cardExactOnly = !!cardMixed && cardMixed.matched === 1 && Math.abs(cardMixed.er - ex.er) < 1e-9;
  return out;
}

console.log("fee-identity-test: the shipped app.js");
const live = run(path.join(ROOT, "app.js"), "live");
live.mastecBlank === 14 ? ok("MasTec: all 14 Freedom INSTL rows withheld and blank") : fail(`MasTec: ${live.mastecBlank} of 14 withheld, ${live.mastecEst} still print a fee`);
live.exactKept ? ok(`exact control: ${EXACT.tk} keeps its estimate`) : fail("exact control: an exact registered class lost its estimate");
live.conflictBlank ? ok(`class conflict: ${CONFLICT.name} -> ${CONFLICT.tk} (sourced r6) withheld`) : fail(`class conflict not withheld (tk=${live.conflictTk})`);
live.starIsStar ? (live.starNoEst ? ok("a starred comparable carries no estimate (the chain nulls it before the gate)") : fail("a starred comparable printed an estimate")) : fail("fixture: the starred control no longer resolves a comparable — re-pick it");
live.cardNoFreedom ? ok("card: a menu of only unconfirmed rows publishes no average") : fail("card averaged the MasTec Freedom guesses");
live.cardExactOnly ? ok("card: a mixed menu averages only the exact row") : fail("card did not average exactly the exact row");

/* 6: mutations, each anchored on its own line */
const app = readFileSync(path.join(ROOT, "app.js"), "utf8");
const MUT = [
  { name: "gate neutered", from: "(liquidated || estWithheld ? null : er)", to: "(liquidated ? null : er)", flips: ["mastecBlank"] },
  { name: "conflict clause neutered", from: "const estIdentityExact = !!(tk && !symbolClassConflict);", to: "const estIdentityExact = !!(tk);", flips: ["conflictBlank"] },
  { name: "card gate neutered", from: "const er = !idOk || (f.cit", to: "const er = (f.cit", flips: ["cardNoFreedom"] },
];
for (const m of MUT) {
  if (app.split(m.from).length !== 2) { fail(`mutation "${m.name}": anchor must occur exactly once`); continue; }
  const p = path.join(tmp, "app-" + m.name.replace(/\W+/g, "-") + ".js");
  writeFileSync(p, app.replace(m.from, () => m.to));
  const r = run(p, m.name);
  const flipped = m.flips.every((k) => k === "mastecBlank" ? r.mastecBlank === 0 : r[k] === false);
  const controlHolds = r.exactKept;
  flipped && controlHolds ? ok(`mutation "${m.name}" flips its fixture and the exact control still holds`)
    : fail(`mutation "${m.name}": flipped=${flipped} control=${controlHolds} — the fixture cannot see the arm it pins`);
}
if (bad) { console.log(`fee-identity-test: ${bad} failure(s)`); process.exit(1); }
console.log("fee-identity-test: ok");
