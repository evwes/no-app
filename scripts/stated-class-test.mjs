#!/usr/bin/env node
/* GATE for `statedInstitutionalFix` (owner decision #3, shipped 2026-12-11).
 *
 * 1. Fixtures, each a filed name read out of the store: must-correct, and a
 *    must-refuse PER REFUSAL where that refusal is the ONLY thing protecting
 *    the case (a case protected by two conditions proves neither).
 * 2. The browser twin in app.js answers identically on every fixture.
 * 3. The call site: the row block withdraws the estimate on a corrected row
 *    and never corrects a starred row or one carrying a filed symbol.
 * 4. One mutation per refusal, anchored on its own line, each required to flip
 *    exactly its own fixture — with a control that an unrelated case still
 *    answers correctly, so a mutant that merely broke the predicate fails.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { statedInstitutionalFix, STATED_INST_FIX, shareClassToken } from "./lib-disclose.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let bad = 0;
const fail = (m) => { bad++; console.log("  FAIL " + m); };

/* [published symbol, filed name, filed type, expected] */
const KEEP = [
  ["VSMAX", "Vanguard Small Cap Index I", "Mutual fund", "VSCIX"],                       // CohnReznick
  ["VTIAX", "Vanguard Total Intl Stock Index Instl", "Mutual fund", "VTSNX"],            // CohnReznick
  ["VBTLX", "Vanguard Total Bond Market Index Inst", "", "VBTIX"],                       // CohnReznick, blank type
  ["VBTLX", "Vanguard Total Bond Market Index Fund: Inst'l Shr", "Mutual fund", "VBTIX"],
  ["VIMAX", "Vanguard Mid-Cap Index Fund Institutional Shares", "Mutual fund", "VMCIX"], // TJX
  ["VSMAX", "Vanguard Small Cap Index Institutional Fund", "Mutual fund", "VSCIX"],      // TJX
  ["VBTLX", "Vanguard Ttl Bd Mkt Idx Inst", "Mutual fund", "VBTIX"],                     // Darden
  ["VIMAX", "Mid Cap Index Instl", "", "VMCIX"],                                         // Justworks
  ["VEXAX", "VANGUARD EXTENDED MKT IDX INST", "Mutual fund", "VIEIX"],
  ["VTSAX", "Vanguard Total Stock Market Index Fund Institutional Shares", "Mutual fund", "VITSX"],
  ["OAKIX", "Oakmark International Fund Class Institutional", "Mutual fund", "OANIX"],
  ["OAKIX", "Oakmark Intl Inst", "", "OANIX"],
  // Dodge & Cox Class X (2026-12-15), spellings read off the store
  ["DODIX", "Dodge & Cox Income X", "Mutual fund", "DOXIX"],
  ["DODGX", "Dodge & Cox Stock Fund Class X", "Mutual fund", "DOXGX"],
  ["DODGX", "DODGE & COX STOCK X MUTUAL FUND SHARES", "Mutual fund", "DOXGX"],
  ["DODFX", "Dodge & Cox Intl Stock X Fund", "", "DOXFX"],
  ["DODIX", "Dodge & Cox Income Fund - Cl X", "Mutual fund", "DOXIX"],
];
/* each refused by exactly ONE condition, named */
const REFUSE = [
  ["tier",    "VBTLX", "Vanguard Total Bond Market Index Inst Pls", "Mutual fund"],
  ["tier",    "VTSAX", "Vanguard Total Stock Market Index Institutional Plus", "Mutual fund"],
  ["other",   "VSMAX", "Vanguard Small Cap Index Admiral Instl", "Mutual fund"],
  ["symbol",  "VBTLX", "Vanguard Total Bond Market Index (VBTLX) Inst", "Mutual fund"],
  ["leading", "VTSAX", "Vanguard Institutional Total Stock Market Index Fund Institutional", "Mutual fund"],
  ["anchor",  "VBTLX", "Vanguard Total Bond Market Inst", "Mutual fund"],
  ["type",    "VBTLX", "Vanguard Total Bond Market Index Inst", "Collective trust"],
  /* the anchor alone would pass this one (an inst word follows "Index"), so the
   * token test is its ONLY protection: the class the name states is R6 */
  ["noclass", "VBTLX", "Vanguard Total Bond Market Index Inst Class R6", "Mutual fund"],
  ["pair",    "VFIAX", "Vanguard 500 Index Inst", "Mutual fund"],
  // Class X: a pooled vehicle, an unstated class, and a stated Class I all keep the I symbol
  ["xtype",   "DODGX", "Dodge & Cox Stock Fund Class X", "Pooled separate account"],
  ["xstated", "DODGX", "Dodge & Cox Stock Fund", "Mutual fund"],
  ["xstated", "DODIX", "Dodge & Cox Income Fund Class I", "Mutual fund"],
];

console.log("1. fixtures");
for (const [tk, n, t, want] of KEEP) if (statedInstitutionalFix(tk, n, t) !== want) fail(`must correct ${tk} "${n}" -> ${want}, got ${statedInstitutionalFix(tk, n, t)}`);
for (const [why, tk, n, t] of REFUSE) if (statedInstitutionalFix(tk, n, t) !== null) fail(`must refuse (${why}) ${tk} "${n}", got ${statedInstitutionalFix(tk, n, t)}`);
if (Object.keys(STATED_INST_FIX).length !== 7) fail(`the read list is seven pairs; it now holds ${Object.keys(STATED_INST_FIX).length} — a pair may be added only after its filed names are READ, and this count updated with it`);
for (const [a, b] of Object.entries(STATED_INST_FIX)) if (a === b || STATED_INST_FIX[b]) fail(`pair ${a}->${b} is circular or chained`);

console.log("2. the browser twin");
const lib = readFileSync(path.join(ROOT, "scripts/lib-disclose.mjs"), "utf8");
const app = readFileSync(path.join(ROOT, "app.js"), "utf8");
const cut = (src, a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`cannot slice ${a}`); return src.slice(i, j + b.length); };
const twin = cut(app, "const SHARE_CLASS_ALIAS = {", "return to;\n  }\n");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(twin + "\nthis.f = statedInstitutionalFix; this.s = shareClassToken;", ctx);
for (const [tk, n, t] of [...KEEP, ...REFUSE.map((r) => r.slice(1))]) {
  if (ctx.f(tk, n, t) !== statedInstitutionalFix(tk, n, t)) fail(`TWIN DRIFT on ${tk} "${n}": app.js ${ctx.f(tk, n, t)} vs lib ${statedInstitutionalFix(tk, n, t)} — re-run node scripts/gen-generic-twin.mjs`);
  if (ctx.s(n) !== shareClassToken(n)) fail(`TWIN DRIFT (token) on "${n}"`);
}

console.log("3. the call site");
const site = [
  /* 2026-12-22: on a row the MERGE decided (`tkd`, lib-ticker-decision.mjs) the
   * decision is final — the merge already applied this correction to the
   * chain it reconciles — so the call site runs only on an UNDECIDED row, and a
   * decided row whose symbol MOVED withdraws the estimate the same way. */
  [/const classFixed = info && info\.decided\s*\?\s*\(info\.moved && !star && !stockRow && !loanRow \? info\.tk : null\)\s*:\s*!star && !stockRow && !loanRow && info && !f\.ftk && tkdAt < 0\s*\?\s*statedInstitutionalFix\(tkResolved, f\.name, f\.type\) : null;/, "the correction is gated on !star, !stockRow, !loanRow and !f.ftk, on undecided rows only"],
  [/const tk = classFixed \|\| tkResolved;/, "the corrected symbol is what the row publishes"],
  [/: star \? null\s*: classFixed \? null\s*: info && info\.er != null/, "the pattern estimate is withdrawn on a corrected row"],
];
for (const [re, what] of site) if (!re.test(app)) fail(`app.js call site: ${what}`);

console.log("4. mutations");
const libFn = cut(lib, "export const SHARE_CLASS_ALIAS = ", "return to;\n}\n").replace(/^export /gm, "");
const MUT = [
  ["tier",    `if (/\\bplus\\b|\\bpls\\b|\\bselect\\b|\\bsel\\b|\\+|\\bprem(?:ier|ium)?\\b/.test(n)) return null;`],
  ["other",   `if (/\\b(?:admiral|adm|investor|inv|signal|etf|retail|trust|cit|collective)\\b/.test(n)) return null;`],
  ["symbol",  `if (/\\b(?!index\\b)[a-z]{4}x\\b/.test(n)) return null;`],
  ["leading", `if (/\\b(?:institutional|instl?|inst'l)\\s+(?:total|index|extended|small|mid|developed)/.test(n)) return null;`],
  ["anchor",  `if (!/\\b(?:index|idx|indx|ind|international|intl|int'l)\\b.*\\b(?:institutional|instl?|instit|inst'l|i)\\b/.test(n)) return null;`],
  ["type",    `if (t && !/^mutual fund$/i.test(t)) return null;`],
  ["noclass", `if (shareClassToken(name) !== "inst") return null;`],
  ["xtype",   `if (ty && !/^mutual fund$/i.test(ty)) return null;`],
];
for (const [why, line] of MUT) {
  if (libFn.split(line).length !== 2) { fail(`mutation "${why}": its line occurs ${libFn.split(line).length - 1} times in the predicate, expected 1`); continue; }
  const c = {}; vm.createContext(c);
  vm.runInContext(libFn.replace(line, "") + "\nthis.f = statedInstitutionalFix;", c);
  const mine = REFUSE.filter((r) => r[0] === why);
  const flipped = mine.filter(([, tk, n, t]) => c.f(tk, n, t) !== null);
  if (!flipped.length) fail(`mutation "${why}" flipped none of its own fixtures — the refusal is not load-bearing for them`);
  const others = REFUSE.filter((r) => r[0] !== why && r[0] !== "pair").filter(([, tk, n, t]) => c.f(tk, n, t) !== null);
  if (others.length) fail(`mutation "${why}" also flipped ${others.map((r) => r[0]).join(",")} — those fixtures are not protected by their own refusal alone`);
  const [tk, n, t, want] = KEEP[0];
  if (c.f(tk, n, t) !== want) fail(`mutation "${why}" broke the predicate outright (control case no longer corrects)`);
}

if (bad) { console.log(`\nstated-class-test: ${bad} failure(s)`); process.exit(1); }
console.log(`\nstated-class-test: ok — ${KEEP.length} corrections, ${REFUSE.length} refusals, twin agrees, call site intact, ${MUT.length} mutations each load-bearing by name`);
