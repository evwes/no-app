#!/usr/bin/env node
/* THE FILING STATES PLAIN INSTITUTIONAL AND THE PAGE PUBLISHES A RETAIL CLASS.
 *
 * Owner decision #3 of 2026-11-05: on this population, CORRECT THE SYMBOL and
 * WITHDRAW THE FEE. This script is the measurement that population is defined
 * by, and it exists as a tracked file because the 2026-10-11 sizer was not one
 * and had to be rebuilt.
 *
 * WHAT IT ASKS, per published+served row, through PRODUCTION's renderRow with
 * tab "menu" and the argument the page passes (issuer INCLUDED):
 *
 *   1. the page ASSERTS a symbol (tk, and NOT star — a comparable is already
 *      hedged and is the separate owner-gated question)
 *   2. the FILED name states the BARE institutional class, with every other
 *      tier of that class refused (Plus / Select / Inst+ / Pls)
 *   3. the registry classes the PUBLISHED symbol as something else
 *   4. the SAME SERIES registers exactly ONE bare-institutional class, under a
 *      different ticker — the correction target
 *
 * THE REFUTED ROUTE IS BUILT IN AS REFUSALS. The first run of this measurement
 * (2026-10-11, 3,196 rows / 9,434,798 ppl / $58.8B) was WRONG BY 328,374 PEOPLE
 * AND $8.4B and invented a second direction, because its filed-name filter
 * refused `plus` and not `Pls`, `Select` or `Inst+`, and its target was "the
 * first className containing institutional" — order-dependent on the several
 * series registering Institutional, Plus AND Select. *A screen for a stated
 * share class must refuse every OTHER tier of the same class, or the rows it
 * admits are rows whose named TARGET is wrong.* Hence `otherTier`, applied to
 * BOTH sides, and a target that must be UNIQUE or the row abstains.
 *
 * `shareClassToken` is IMPORTED from lib-disclose, never restated: it is the
 * same definition the page's own sourced-figure gate (app.js:4948) and the
 * publish gate (fund-facts-class-screen.mjs) answer from, and this record
 * carries seven cases of a shipped predicate re-typed from memory.
 *
 * THE INVERSE DIRECTION IS MEASURED, NOT ASSUMED. The parent class is
 * owner-gated precisely because it errs both ways; this slice's whole licence
 * is that it does not, so the opposite screen runs in the same walk and its
 * count is printed beside the headline rather than quoted from the record.
 *
 * Run: node scripts/stated-class-size.mjs [--limit N] [--json <out>]
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { shareClassToken } from "./lib-disclose.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };

/* ---- THE REGISTRY -------------------------------------------------------
 * [seriesKey, ticker, kind, className]. A REGISTRY COLUMN IS NOT UNIFORM —
 * this record's own rule — so assert what is in it rather than what it is
 * called, and print the shape. */
const REG = JSON.parse(readFileSync(`${ROOT}/sec-funds.json`, "utf8")).funds;
if (!Array.isArray(REG) || REG.length < 20000) throw new Error(`registry read ${REG && REG.length} rows — a failed read, not a small file`);
const SERIES = new Map();            // seriesKey -> [{tk, cls, clsName}]
const BY_TK = new Map();             // TICKER -> [{series, cls, clsName}]
for (const row of REG) {
  if (!Array.isArray(row) || row.length < 4) continue;
  const [series, tk, , clsName] = row;
  if (!tk || !series) continue;
  const T = String(tk).toUpperCase().trim();
  if (!/^[A-Z]{4,5}$/.test(T)) continue;
  const cls = shareClassToken(clsName);
  const rec = { series: String(series), tk: T, cls, clsName: String(clsName || "") };
  if (!SERIES.has(rec.series)) SERIES.set(rec.series, []);
  SERIES.get(rec.series).push(rec);
  if (!BY_TK.has(T)) BY_TK.set(T, []);
  BY_TK.get(T).push(rec);
}
if (BY_TK.size < 10000) throw new Error(`only ${BY_TK.size} tickers indexed — the registry columns are not where this expects them`);

/* ---- THE TIER REFUSAL, the thing the refuted run did not have -----------
 * Institutional PLUS and Institutional SELECT are DIFFERENT CLASSES from bare
 * Institutional, and `shareClassToken` collapses them: its last arm matches
 * `institutional` ANYWHERE, so "Vanguard Instl Index Plus" reads as `inst`.
 * That collapse is correct for the token's own job and fatal for this one. */
function otherTier(s) {
  const n = " " + String(s || "").toLowerCase().replace(/[‐-―]/g, "-") + " ";
  return /\bplus\b|\bpls\b|\bselect\b|\bsel\b|\+/.test(n);
}
/* The bare class, on either side: the token says `inst` AND no other tier word
 * appears anywhere in the string. */
const bareInst = (s) => shareClassToken(s) === "inst" && !otherTier(s);

/* ---- PREDICATE CONTROLS, ABOVE THE WALK ---------------------------------
 * This record's rule: put a sliced predicate's own controls above the loop that
 * uses it, and a control that cannot fail is decorative. Each must-refuse names
 * the tier it refuses. */
const MUST_KEEP = [
  "Vanguard Small Cap Index I",                      // the CohnReznick pin, row 1
  "Vanguard Total Intl Stock Index Instl",           // the CohnReznick pin, row 2
  "Vanguard Total Bond Market Index Inst",           // the CohnReznick pin, row 3
  "Institutional Shares",                            // the registry's own spelling
  "DODGE & COX STOCK FUND - INSTITUTIONAL",
  "Vanguard Mid Cap Index Fund Institutional Shares",
];
const MUST_REFUSE = [
  ["Vanguard Instl Index Plus", "Institutional PLUS is a different class"],
  ["Vanguard Institutional Index Fund Institutional Plus Shares", "Institutional Plus, spelled in full"],
  ["Institutional Select Shares", "Institutional SELECT is a different class"],
  ["Vanguard Total Bond Market Index Inst Pls", "Pls — the abbreviation the refuted run admitted"],
  ["Vanguard 500 Index Fund Inst+", "Inst+ — the plus as a symbol"],
  ["Vanguard Total Stock Market Index Admiral", "Admiral is not institutional at all"],
];
let cfail = 0;
for (const s of MUST_KEEP) if (!bareInst(s)) { console.error(`CONTROL FAILED (must keep): ${s} -> token=${shareClassToken(s)} tier=${otherTier(s)}`); cfail++; }
for (const [s, why] of MUST_REFUSE) if (bareInst(s)) { console.error(`CONTROL FAILED (must refuse, ${why}): ${s}`); cfail++; }
if (cfail) throw new Error(`${cfail} predicate control(s) failed — the measurement below would be the refuted run again`);
console.log(`predicate controls: ${MUST_KEEP.length} must-keep and ${MUST_REFUSE.length} must-refuse all pass`);

/* ---- THE CORRECTION TARGET ----------------------------------------------
 * The bare-institutional sibling of the series the published symbol belongs
 * to. It must be UNIQUE, and a ticker registered in more than one series
 * abstains: the pair column has to mean something. */
function correctionFor(tk) {
  const recs = BY_TK.get(String(tk).toUpperCase());
  if (!recs || !recs.length) return { why: "ticker not in registry" };
  const series = new Set(recs.map((r) => r.series));
  if (series.size !== 1) return { why: "ticker registered in several series" };
  const pub = recs[0];
  if (!pub.cls) return { why: "registry states no class for the published symbol" };
  if (bareInst(pub.clsName)) return { why: "published symbol IS the bare institutional class" };
  const sibs = (SERIES.get(pub.series) || []).filter((r) => bareInst(r.clsName) && r.tk !== pub.tk);
  const uniq = [...new Set(sibs.map((r) => r.tk))];
  if (uniq.length === 0) return { why: "series registers no bare institutional class", pub };
  if (uniq.length > 1) return { why: `series registers ${uniq.length} bare institutional tickers`, pub };
  return { pub, target: sibs.find((r) => r.tk === uniq[0]) };
}

/* ---- THE POPULATION: published AND served -------------------------------- */
const R = buildRenderer({ appjs: path.join(ROOT, "app.js") });
const d = loadPlans();
R.setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));
const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const members = new Map();
for (const row of d.rows) {
  const p = { ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"),
    ein: d.get(row, "ein"), pn: d.get(row, "pn"),
    participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0,
    sponsorName: String(d.get(row, "sponsorName") || "").trim(), ticker: d.get(row, "ticker") };
  const s = servedLineup(p, lidx);
  if (!s.ack) continue;
  if (!members.has(s.ack)) members.set(s.ack, []);
  members.get(s.ack).push(p);
}
if (members.size < 1000) throw new Error(`only ${members.size} served acks — servedLineup is not being asked correctly`);

const HIT = [];                      // the class
const WHY = new Map();               // abstention reason -> count
let rows = 0, asserted = 0, filedBare = 0, inverse = 0, inverseRows = [];
const CACHE = new Map();
const PINNED = new Set(["20251114144752NAL0001553859001"]);
const pinSeen = [];

for (const sh of readdirSync(`${ROOT}/data/lineups`).sort()) {
  if (!sh.endsWith(".json")) continue;
  const shard = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(shard)) {
    const mem = members.get(ack);
    if (!mem || !e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const lead = mem[0];
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
    const ppl = mem.reduce((a, m) => a + m.participants, 0);
    for (const raw of e.funds) {
      const f = { ...raw, nameRaw: String(raw.name || ""), name: R.clean(String(raw.name || "")) };
      /* VERDICT CACHE. The resolver's answer depends on the row's own cells,
       * not on the plan, EXCEPT for employer stock (the sponsor's ticker) —
       * and those rows are typed as stock, so the type is in the key and the
       * sponsor is added for them. Without this the walk renders 1.8M rows
       * where a few hundred thousand are distinct. */
      const stockish = /company stock|employer (security|stock)/i.test(String(f.type || "") + " " + f.name);
      const ck = String(f.iss || "") + "\u0000" + f.nameRaw + "\u0000" + String(f.type || "") + "\u0000" + String(f.ftk || "") + "\u0000" + String(f.stk || "") + "\u0000" + String(f.tk || "") + (stockish ? "\u0000" + lead.sponsorName : "");
      let r = CACHE.get(ck);
      if (r === undefined) { r = R.renderRow(lead, f, "menu", total); CACHE.set(ck, r); }
      rows++;
      if (!r || !r.tk || r.star) continue;
      asserted++;
      const filed = r.nameClean;
      /* THE INVERSE DIRECTION, in the same walk: the filing states a RETAIL
       * class and the page publishes the bare institutional one. */
      const ftok = shareClassToken(filed);
      const pubRecs = BY_TK.get(String(r.tk).toUpperCase());
      if (ftok && ftok !== "inst" && !otherTier(filed) && pubRecs && pubRecs.length
          && new Set(pubRecs.map((x) => x.series)).size === 1 && bareInst(pubRecs[0].clsName)) {
        inverse++;
        if (inverseRows.length < 20) inverseRows.push({ ack, filed, tk: r.tk, ppl, value: +f.value || 0, ftok });
      }
      if (!bareInst(filed)) continue;
      filedBare++;
      const c = correctionFor(r.tk);
      if (!c.target) { WHY.set(c.why, (WHY.get(c.why) || 0) + 1); continue; }
      HIT.push({ ack, ein: lead.ein, pn: lead.pn, sponsor: lead.sponsorName, ppl,
        filed, nameRaw: f.nameRaw, type: String(f.type || ""), iss: String(f.iss || ""),
        value: +f.value || 0, pct: total ? ((+f.value || 0) / total) * 100 : null,
        tk: r.tk, pubCls: c.pub.clsName, target: c.target.tk, targetCls: c.target.clsName,
        series: c.pub.series, er: r.er, erShown: r.erShown,
        sourced: !!r.erSourced, band: !!r.band });
      if (PINNED.has(ack)) pinSeen.push(`${f.nameRaw} -> ${r.tk} (should be ${c.target.tk})`);
    }
  }
}

/* ---- THE PIN MUST FIRE -------------------------------------------------- */
if (pinSeen.length < 3) {
  console.error(`\n*** PIN FAILED: the CohnReznick ack ${[...PINNED][0]} contributed ${pinSeen.length} rows, expected 3 ***`);
  console.error(`    a count that omits its own motivating case looks exactly like a count that includes it`);
  process.exitCode = 1;
} else {
  console.log(`pin: CohnReznick contributes ${pinSeen.length} rows — ${pinSeen.join("; ")}`);
}

const plans = new Set(HIT.map((h) => `${h.ein}|${h.pn}`));
const acks = new Set(HIT.map((h) => h.ack));
const ppl = [...acks].reduce((a, k) => a + (HIT.find((h) => h.ack === k).ppl), 0);
const value = HIT.reduce((a, h) => a + h.value, 0);
const withFee = HIT.filter((h) => h.erShown != null);
const feePpl = [...new Set(withFee.map((h) => h.ack))].reduce((a, k) => a + (HIT.find((h) => h.ack === k).ppl), 0);

console.log(`\n=== THE CLASS ===`);
console.log(`  walked ${rows.toLocaleString()} published+served rows; ${asserted.toLocaleString()} assert a symbol (not starred)`);
console.log(`  ${filedBare.toLocaleString()} of those state the BARE institutional class in the filed name`);
console.log(`  -> ${HIT.length.toLocaleString()} rows / ${plans.size.toLocaleString()} plans / ${ppl.toLocaleString()} readers / $${value.toLocaleString()}`);
console.log(`     publish a symbol the registry classes otherwise, with a UNIQUE bare-institutional sibling to correct to`);
console.log(`  of which ${withFee.length.toLocaleString()} rows / ${feePpl.toLocaleString()} readers also publish a FEE (the withdrawal population)`);
console.log(`     sourced figures among them: ${HIT.filter((h) => h.sourced).length}   banded: ${HIT.filter((h) => h.band).length}`);
console.log(`\n  INVERSE DIRECTION (filing states a retail class, page publishes bare institutional): ${inverse.toLocaleString()} rows`);
if (inverse) for (const i of inverseRows.slice(0, 10)) console.log(`     [${i.ftok}] ${i.filed.slice(0, 58)} -> ${i.tk}  ${i.ppl.toLocaleString()} ppl`);

console.log(`\n  ABSTENTIONS among the ${filedBare.toLocaleString()} bare-institutional rows:`);
for (const [w, n] of [...WHY].sort((a, b) => b[1] - a[1])) console.log(`     ${String(n).padStart(6)}  ${w}`);

const pairs = new Map();
for (const h of HIT) {
  const k = `${h.tk}\u0000${h.target}`;
  const g = pairs.get(k) || { rows: 0, ppl: 0, value: 0, acks: new Set(), pubCls: h.pubCls, targetCls: h.targetCls };
  g.rows++; g.value += h.value;
  if (!g.acks.has(h.ack)) { g.acks.add(h.ack); g.ppl += h.ppl; }
  pairs.set(k, g);
}
console.log(`\n  BY SYMBOL PAIR — ${pairs.size} distinct corrections:`);
for (const [k, g] of [...pairs].sort((a, b) => b[1].rows - a[1].rows).slice(0, Number(arg("--limit", "25")))) {
  const [from, to] = k.split("\u0000");
  console.log(`     ${from} -> ${to}  ${String(g.rows).padStart(4)} rows  ${g.ppl.toLocaleString().padStart(10)} ppl  $${Math.round(g.value / 1e6).toLocaleString()}M   [${g.pubCls}] -> [${g.targetCls}]`);
}

console.log(`\n  LARGEST ROWS BY READERS:`);
for (const h of [...HIT].sort((a, b) => b.ppl - a.ppl).slice(0, 12)) {
  console.log(`     ${h.ppl.toLocaleString().padStart(9)} ppl  ${h.sponsor.slice(0, 30).padEnd(30)} ${h.tk}->${h.target}  er ${h.erShown == null ? "—" : h.erShown}  type="${h.type.slice(0, 18)}"  ${h.nameRaw.slice(0, 48)}`);
}

const out = arg("--json", null);
if (out) {
  writeFileSync(out, JSON.stringify({ generated: new Date().toISOString(),
    rows: HIT.length, plans: plans.size, readers: ppl, value,
    feeRows: withFee.length, feeReaders: feePpl, inverse,
    pairs: [...pairs].map(([k, g]) => ({ from: k.split("\u0000")[0], to: k.split("\u0000")[1],
      rows: g.rows, readers: g.ppl, value: g.value, pubCls: g.pubCls, targetCls: g.targetCls })),
    hits: HIT }, null, 1) + "\n");
  console.log(`\nwrote ${out}`);
}
