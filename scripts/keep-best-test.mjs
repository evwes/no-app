#!/usr/bin/env node
/* keep-best-test — the keep-best rule (scripts/lib-keepbest.mjs) against the
 * six recorded re-parse-degraded acks, plus the cases it must NOT block.
 *
 * Fixtures: data/fixtures/keep-best-six.json holds, per ack, the stored entry
 * after the v218 hand repair and the entry CI's v218 run actually wrote. The
 * expected verdicts were set by READING both sides:
 *   - Belay, WD Management, St. Vincent De Paul Village, Impact Wellness: the
 *     stored side is a real 23-35 fund menu, the CI side is 2-6 statement
 *     lines. The degraded parse must be REFUSED.
 *   - Sorinex and the Hexcel master trust: the stored side is OCR of the form
 *     itself (Sorinex's sponsor name twice + `© General investments: a ee`;
 *     Hexcel's `etc.)` at $586.6M and `Othel a ccmnnenmnnnn...`). There is no
 *     menu to protect, so the non-confident parse must LAND — the hand repair
 *     that restored these two after every run was re-publishing junk.
 * Exits 1 on any failure, naming it. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { keepBestDecision, isProtectableMenu, fundShapedName, KEEP_BEST_MAX } from "./lib-keepbest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIX = JSON.parse(readFileSync(path.join(ROOT, "data/fixtures/keep-best-six.json"), "utf8")).acks;
let fail = 0, pass = 0;
const check = (name, cond, detail = "") => {
  if (cond) pass++; else { fail++; console.log(`FAIL ${name}${detail ? " — " + detail : ""}`); }
};
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---- the six ---------------------------------------------------------- */
const REFUSE = ["20261015105340NAL0003855651001", "20261012143055NAL0002707651001", "20261015150331NAL0009065457001", "20261015092401NAL0013059426001"];
const LAND = ["20251015124600NAL0006127440001", "20261006152601NAL0033914642001"];
const named = Object.keys(FIX);
if (named.length !== 6) { console.log(`FAIL fixture holds ${named.length} acks, expected 6`); process.exit(1); }
for (const ack of REFUSE) {
  const f = FIX[ack];
  check(`${f.name}: stored menu is protectable`, isProtectableMenu(f.stored));
  const d = keepBestDecision(ack, f.stored, f.storedMeta, f.degraded);
  check(`${f.name}: degraded parse (${f.degraded.funds.length} rows) is refused`, d && d.keep === true, JSON.stringify(d));
}
for (const ack of LAND) {
  const f = FIX[ack];
  check(`${f.name}: stored OCR junk is NOT protectable`, !isProtectableMenu(f.stored));
  check(`${f.name}: non-confident parse lands`, keepBestDecision(ack, f.stored, f.storedMeta, f.degraded) === null);
}

/* ---- what must still land --------------------------------------------- */
// the counter-specimen the replay over v216's real run found: same 13 holdings, renamed
{
  const all = JSON.parse(readFileSync(path.join(ROOT, "data/fixtures/keep-best-six.json"), "utf8")).counter;
  const [gAck, g] = Object.entries(all)[0];
  check(`${g.name}: a same-holdings re-read under abbreviated names LANDS`, keepBestDecision(gAck, g.stored, g.storedMeta, g.fresh) === null, JSON.stringify(keepBestDecision(gAck, g.stored, g.storedMeta, g.fresh)));
  check("abbreviated name is fund-shaped: AMFDS 2025 TRGTDTRTRMT R6", fundShapedName("AMFDS 2025 TRGTDTRTRMT R6"));
}
const belayAck = REFUSE[0], belay = FIX[belayAck];

// a genuine improvement / same-size re-parse
check("a confident parse with as many fund rows lands", keepBestDecision(belayAck, belay.stored, belay.storedMeta, clone(belay.stored)) === null);

// a deliberate junk withdrawal: the stored entry is junk, the new parse drops it
const hexAck = LAND[1];
check("JUNK WITHDRAWAL: Hexcel's 9 OCR rows -> nothing lands", keepBestDecision(hexAck, FIX[hexAck].stored, {}, { confident: false, funds: [] }) === null);

// a deliberate parser change that drops junk ROWS from a real menu (confident both sides)
{
  const junky = clone(belay.stored);
  for (const n of ["Mutual funds", "Total investments", "Pooled separate accounts", "Cash", "Other"]) junky.funds.push({ name: n, value: 1000 });
  check("dropping 5 fabricated rows from a 35-fund menu lands", keepBestDecision(belayAck, junky, {}, clone(belay.stored)) === null);
}

// a fair-value-note caption table (v205's Cisco shape) withdrawn by the parser
// on the SAME read lands at once; on a stored entry with no `rd` it expires
{
  const cisco = { ack: "X", confident: true, coverageRatio: 1.0, rd: { b: 500000, t: 80000 },
    funds: ["International funds", "Money market funds", "Fixed income funds", "Domestic equity funds", "Balanced funds", "Target date funds", "Stable value funds", "Self-directed brokerage accounts", "Company stock fund"].map((name) => ({ name, value: 1e7 })) };
  const fresh = { confident: false, funds: [], dx: "noregion", rd: { b: 500000, t: 80000 } };
  check("SAME READ: a parser-judged withdrawal of a caption menu lands", keepBestDecision("X", cisco, {}, fresh) === null);
  const noRd = clone(cisco); delete noRd.rd;
  const k1 = keepBestDecision("X", noRd, {}, fresh);
  check("UNPROVEN read: first encounter keeps", k1 && k1.keep && k1.n === 1, JSON.stringify(k1));
  const kN = keepBestDecision("X", noRd, { kb: KEEP_BEST_MAX }, fresh);
  check(`UNPROVEN read: after ${KEEP_BEST_MAX} keeps it EXPIRES and the new parse lands`, kN && kN.keep === false && kN.expired, JSON.stringify(kN));
}

// a PROVEN different read keeps without expiry
{
  const st = clone(belay.stored); st.rd = { b: 2943099, t: 99577 };
  const fr = clone(belay.degraded); fr.rd = { b: 2943099, t: 41000 };
  const d = keepBestDecision(belayAck, st, { kb: 10 }, fr);
  check("PROVEN different read: kept even past the cap", d && d.keep === true, JSON.stringify(d));
  const same = clone(belay.degraded); same.rd = { b: 2943099, t: 99577 };
  check("negative control: same bytes + same text -> the worse parse LANDS (parser's judgment)", keepBestDecision(belayAck, st, {}, same) === null);
  const ocr = clone(same); ocr.ocr = 1;
  const d2 = keepBestDecision(belayAck, st, {}, ocr);
  check("OCR on the new side makes the read incomparable -> keep (expiring)", d2 && d2.keep && !/read differs/.test(d2.why), JSON.stringify(d2));
}

// a DIFFERENT FILING is not this rule (Corning class)
{
  const st = clone(belay.stored); st.fb = 2024; st.fbAck = "20250101000000NAL0000000000001";
  check("stored from a prior-year filing, new from the newest: not decided here", keepBestDecision(belayAck, st, {}, clone(belay.degraded)) === null);
  const fr = clone(belay.degraded); fr.featFb = 2024; fr.fbAck = "20250101000000NAL0000000000001";
  check("a features-only rescue's fbAck does not change the lineup's document", keepBestDecision(belayAck, belay.stored, {}, fr)?.keep === true);
}

// an extraction failure on a real menu is kept (run #604's shape)
check("pdftotext failure on a stored menu is kept", keepBestDecision(belayAck, belay.stored, {}, { confident: false, error: "pdftotext", funds: [] })?.keep === true);
// confident but half the fund rows gone
{
  const half = clone(belay.stored); half.funds = half.funds.slice(0, 10);
  check("confident new parse with 10 of 35 fund rows is kept", keepBestDecision(belayAck, belay.stored, {}, half)?.keep === true);
  const most = clone(belay.stored); most.funds = most.funds.slice(0, 20);
  check("confident new parse with 20 of 35 fund rows lands (not < 50%)", keepBestDecision(belayAck, belay.stored, {}, most) === null);
}
check("KEEP_BEST_4I=0 disables", keepBestDecision(belayAck, belay.stored, {}, clone(belay.degraded), { disabled: true }) === null);
check("no stored entry: nothing to keep", keepBestDecision(belayAck, null, {}, clone(belay.degraded)) === null);
{
  const nc = clone(belay.stored); nc.confident = false;
  check("non-confident stored entry is never protected", keepBestDecision(belayAck, nc, {}, clone(belay.degraded)) === null);
}

/* ---- the row judge itself --------------------------------------------- */
for (const n of ["Vanguard Target Retirement 2055 Fund", "Fid Fdm Idx 2035 Prm", "John Hancock Lifestyle Blend Growth Portfolio", "Self-Directed Brokerage Account"]) check(`fund-shaped: ${n}`, fundShapedName(n));
for (const n of ["etc.)", "Othel a ccmnnenmnnnnnnnnnnunnnennnnnnnnnnnnnnenne | A0(15) |", "@ Total non", "Mutual funds", "Pooled separate accounts", "Cash", "Total investments"]) check(`not fund-shaped: ${n}`, !fundShapedName(n));

console.log(`keep-best-test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
