#!/usr/bin/env node
/* wampo — DOES THE PARTICIPANT LOANS ROW STATE WHAT THE FORM STATES?
 *
 * Owner-reported 2026-12-22 on MasTec (EIN 650829355 PN 002, ack
 * 20260629150942NAL0011863169002): the page read "Participant Loans — Not
 * stated in the audited notes" while that filing's Schedule H line 1c(8)
 * reports participant loans of $20,260,287 at year end. The row was fed ONLY
 * by the notes extractor, and prep did not ingest the form's own figure.
 * Measured that day: 36,126 plans / 24,495,736 readers showed loans as unknown
 * over a positive form amount (26,974 of them short-form filers told "Not
 * collected" over a line 10g amount the short form DOES collect).
 *
 * THREE HALVES:
 *  1. THE PAGE — the row block is SLICED from app.js (never retyped) and fed
 *     crafted plans: a positive amount is stated with its line, a ZERO or
 *     ABSENT amount leaves the row exactly as the notes left it (a plan can
 *     permit loans with none outstanding, so zero is never "not offered").
 *     A mutant that treats zero as an amount must fail by name.
 *  2. THE INGEST — build-data.mjs must read the EXACT columns. Line 1c(7)
 *     `OTHER_LOANS_EOY_AMT` sits beside 1c(8) in the extract, so a loose
 *     pattern reads the wrong loans; and an SF amount under a "No" box (2) is
 *     a contradiction the page must not carry.
 *  3. THE STORE PIN — MasTec's detail entry, when it carries the field, must
 *     read 20,260,287. A store written before the ingest carries no
 *     `loansEOY` anywhere, which is reported, not failed: the data lands on
 *     the next prep run.
 */
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const ROOT = new URL("..", import.meta.url).pathname;
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? "ok  " : "FAIL"} ${msg}`); if (!cond) fails++; };

function build(src) {
  const cut = (h, t) => {
    const a = src.indexOf(h); const b = a < 0 ? -1 : src.indexOf(t, a);
    if (a < 0 || b < 0) throw new Error(`loans-row-test: slice not found: ${h.slice(0, 50)}`);
    return src.slice(a, b + t.length);
  };
  const code = [
    cut("  function esc(s) {", "\n  }\n"),
    cut("  function money(m) {", "\n  }\n"),
    cut("  function whyUnknown(plan) {", "\n  }\n"),
    "function block(plan){ const rows=[]; const why=whyUnknown(plan);",
    cut("    const ff = plan.filedFeatures || {};\n    if (ff.eligibility)", "    // ESPPs are IRC"),
    "return rows.find((r) => /Participant Loans/.test(r)) || null; }\nblock;",
  ].join("\n");
  return vm.runInNewContext(code, {});
}
const text = (s) => String(s).replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();

const appSrc = readFileSync(`${ROOT}/app.js`, "utf8");
const cases = [
  ["MasTec: notes silent, form $20,260,287",
    { isSF: false, filedFeatures: { vesting: "x" }, loansEOY: 20260287 },
    "Participant Loans ✓ Loans outstanding — $20.3M at year end (Schedule H line 1c(8))"],
  ["notes say permitted, form amount appended",
    { isSF: false, filedFeatures: { loans: true }, loansEOY: 20260287 },
    "Participant Loans ✓ Permitted — $20.3M outstanding at year end (Schedule H line 1c(8))"],
  ["short form line 10g",
    { isSF: true, loansEOY: 36105 },
    "Participant Loans ✓ Loans outstanding — $36K at year end (Form 5500-SF line 10g)"],
  ["ZERO amount leaves the notes' unknown untouched (never 'not offered')",
    { isSF: false, filedFeatures: { vesting: "x" }, loansEOY: 0 },
    "Participant Loans — Not stated in the audited notes"],
  ["ABSENT amount (detail not loaded) leaves the row untouched",
    { isSF: false, filedFeatures: { vesting: "x" } },
    "Participant Loans — Not stated in the audited notes"],
  ["short form, no amount: unchanged",
    { isSF: true, loansEOY: 0 },
    "Participant Loans — Not collected — DOL short-form filing"],
  ["notes say permitted, zero amount: unchanged",
    { isSF: false, filedFeatures: { loans: true }, loansEOY: 0 },
    "Participant Loans ✓ Permitted"],
];
const run = (fn, label) => cases.map(([name, plan, want]) => {
  const got = text(fn(plan));
  return { name, pass: got === want, got, want, label };
});

console.log("== 1. the page (sliced from app.js)");
for (const r of run(build(appSrc))) ok(r.pass, `${r.name}${r.pass ? "" : `\n       got:  ${r.got}\n       want: ${r.want}`}`);
for (const r of run(build(appSrc))) ok(!/not offered/i.test(r.got), `never "not offered": ${r.name}`);

// negative control: a mutant that reads ZERO as an amount must fail BY NAME on the zero cases
{
  const anchor = "const loanAmt = plan.loansEOY > 0";
  ok(appSrc.includes(anchor), "mutation anchor present");
  const mutant = build(appSrc.replace(anchor, "const loanAmt = plan.loansEOY >= 0"));
  const failed = run(mutant).filter((r) => !r.pass).map((r) => r.name);
  ok(failed.length === 3 && failed.every((n) => /ZERO|no amount|zero amount/.test(n)),
    `negative control: zero-as-amount mutant fails exactly the 3 zero cases (failed: ${failed.join("; ") || "none"})`);
}

console.log("== 2. the ingest (build-data.mjs)");
{
  const bd = readFileSync(`${ROOT}/scripts/build-data.mjs`, "utf8");
  ok(/loansEOY: colIndex\(H, \["PARTCP_LOANS_EOY_AMT"\]\)/.test(bd), "Sch H reads PARTCP_LOANS_EOY_AMT (line 1c(8)) by exact name, no regex fallback");
  ok(/loansEOY: colIndex\(H, \["SF_PARTCP_LOANS_EOY_AMT"\]\)/.test(bd), "SF reads SF_PARTCP_LOANS_EOY_AMT (line 10g) by exact name");
  ok(/String\(r\[col\.loansInd\]\)\.trim\(\) === "2"/.test(bd), "SF amount under a 'No' box is not carried");
  const fieldsLine = (bd.match(/const FIELDS = \[[\s\S]*?\];/) || [""])[0];
  const detailLine = (bd.match(/const DETAIL_FIELDS = \[[\s\S]*?\];/) || [""])[0];
  // appended after the last pre-existing field; later fields (plan status,
  // 2026-12-22) are appended after it, which is still never mid-list
  ok(/"cctCls", "loansEOY"[\],]/.test(fieldsLine), "loansEOY is APPENDED to plans-all FIELDS (positional file: never inserted mid-list)");
  ok(/"loansEOY"/.test(detailLine), "loansEOY ships in the detail shard");
}

console.log("== 3. the store pin (MasTec 650829355|002)");
{
  const key = "650829355|002";
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const f = `${ROOT}/data/plans/${String(h % 64).padStart(2, "0")}.json`;
  if (!existsSync(f)) { ok(false, `detail shard missing: ${f}`); }
  else {
    const shard = JSON.parse(readFileSync(f, "utf8"));
    const e = shard[key];
    ok(!!e, `MasTec present in ${f.slice(ROOT.length)}`);
    const anyCarries = Object.values(shard).some((x) => x && x.loansEOY);
    if (!anyCarries) console.log("note: this store predates the loans ingest (no entry in the shard carries loansEOY) — the pin binds after the next prep run");
    else if (e && e.ack !== "20260629150942NAL0011863169002") console.log(`note: MasTec's newest filing is now ${e.ack}; the pinned figure belongs to 20260629150942NAL0011863169002 and is not asserted`);
    else ok(e && e.loansEOY === 20260287, `MasTec loansEOY = 20,260,287 (got ${e && e.loansEOY})`);
  }
}

if (fails) { console.error(`\nloans-row-test: ${fails} failure(s)`); process.exit(1); }
console.log("\nloans-row-test: all checks passed");
