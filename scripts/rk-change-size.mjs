#!/usr/bin/env node
/* wampo — size the RECORDKEEPER-CHANGE class (2026-12-22, MasTec).
 *
 * The published recordkeeper is the highest-scoring Schedule C item-2 row
 * (`build-data.mjs` scanSchC: platform brand 2e15 + code 15 1e15 + comp). When
 * a plan CHANGES recordkeeper during the year, both the outgoing and incoming
 * firm file item-2 rows coded 15, and compensation decides — so a late-year
 * change publishes the OUTGOING provider. MasTec: Merrill $990,513 beats
 * Schwab $15,550, and the notes say Schwab took over 2025-10-01.
 *
 * Step 1 (no download): plans whose item-2 rows name >= 2 DISTINCT providers
 * coded 15 or 64. Read from `data/fees/NN.json`, which carries every item-2
 * row with its codes (cap 12 per ack, filed order = descending comp). That
 * store is filled by the same loop as the recordkeeper map, but the condition
 * here is not one that loop filters on — the only loss is the 12-row cap.
 *
 * Step 2 (`--notes`): of those, how many audited notes carry a recordkeeper
 * CHANGE sentence, read through the SHIPPED extractor `extractRkChange` in
 * lib-4i (never a re-typed copy), over the cached corpus (`--download` fills
 * it). Reports what the extractor says and how many agree with the published
 * name.
 *
 *   node scripts/rk-change-size.mjs [--notes] [--download] [--list N]
 */
import { readFileSync, readdirSync } from "node:fs";
import { loadPlans } from "./lib-schema.mjs";

const args = process.argv.slice(2);
const NOTES = args.includes("--notes");
const DOWNLOAD = args.includes("--download");
const LIST = +(args[args.indexOf("--list") + 1] || 0) || 0;

const BRANDS = [
  [/FIDELITY|\bFID(?:ELITY)?\s+INV|\bFIIOC\b|\bFMR\b/i, "Fidelity"], [/VANGUARD/i, "Vanguard"], [/EMPOWER|GREAT[- ]WEST/i, "Empower"],
  [/ALIGHT|HEWITT/i, "Alight"], [/VOYA|ING LIFE/i, "Voya"], [/SCHWAB/i, "Schwab"],
  [/T\.?\s*ROWE|TROWE/i, "T. Rowe Price"], [/PRINCIPAL/i, "Principal"],
  [/MERRILL|BANK OF AMERICA|BOFA/i, "Bank of America"], [/TRANSAMERICA/i, "Transamerica"],
  [/JOHN HANCOCK/i, "John Hancock"], [/PRUDENTIAL/i, "Prudential"], [/TIAA/i, "TIAA"],
  [/\bADP\b/i, "ADP"], [/PAYCHEX/i, "Paychex"], [/ASCENSUS/i, "Ascensus"],
  [/NATIONWIDE/i, "Nationwide"], [/MILLIMAN/i, "Milliman"], [/CONDUENT/i, "Conduent"],
  [/NORTHWEST PLAN|NWPS/i, "NWPS"], [/LINCOLN/i, "Lincoln Financial"],
  [/MASS\s*MUTUAL|MASSMUTUAL/i, "MassMutual"], [/VESTWELL/i, "Vestwell"],
  [/MORGAN STANLEY/i, "Morgan Stanley"], [/WELLS FARGO/i, "Wells Fargo"], [/AMERICAN FUNDS|CAPITAL GROUP/i, "Capital Group"],
];
const firm = (n) => {
  for (const [re, b] of BRANDS) if (re.test(n)) return b;
  return String(n).toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\b(INC|LLC|CO|CORP|COMPANY|THE|LP|NA|N A|LTD)\b/g, "").trim().split(/\s+/).slice(0, 2).join(" ");
};
const rkCoded = (c) => /(^|\D)(15|64)(\D|$)/.test(c || "");

const fees = new Map();
for (const f of readdirSync("data/fees")) {
  if (!/^\d+\.json$/.test(f)) continue;
  for (const [ack, v] of Object.entries(JSON.parse(readFileSync(`data/fees/${f}`, "utf8")))) fees.set(ack, v);
}
const P = loadPlans();
let plansN = 0, readers = 0;
const cls = [];
for (const r of P.rows) {
  if (P.get(r, "sf")) continue;
  const ack = P.get(r, "ack");
  const own = fees.get(ack);
  const rows = (own && own.p && own.p.length ? own.p : (fees.get(P.get(r, "mtiaAck")) || {}).p) || [];
  const firms = new Map();
  for (const x of rows) if (rkCoded(x.c)) { const k = firm(x.n); firms.set(k, (firms.get(k) || 0) + (x.d || 0)); }
  if (firms.size < 2) continue;
  plansN++; readers += +P.get(r, "participants") || 0;
  cls.push({ ack, ein: P.get(r, "ein"), pn: P.get(r, "pn"), name: P.get(r, "sponsorName"), parts: +P.get(r, "participants") || 0,
    rk: P.get(r, "recordkeeper"), py: P.get(r, "planYear"), firms: [...firms.keys()] });
}
console.log(`full-form plans with >=2 distinct providers coded 15/64 on Schedule C item 2: ${plansN} plans / ${readers.toLocaleString()} participants`);
if (!cls.some((c) => c.ein === "650829355" && c.pn === "002")) throw new Error("control: MasTec 650829355|002 must be in the class");
cls.sort((a, b) => b.parts - a.parts);
for (const c of cls.slice(0, LIST)) console.log(`  ${c.parts}\t${c.name}\tpublished=${c.rk}\tcoded=${c.firms.join(" | ")}\t${c.ack}`);

/* Step 2 asks the SHIPPED path twice: `extractPlanFeatures` (so a filing
 * whose only feature would be rkChange is counted as production counts it —
 * not attached) and `rkChangeShown`, the page's own decision. `--corpus`
 * widens the population from the two-coded-rows class to every cached plan
 * filing, because the page change is not limited to that class. */
const CORPUS_ALL = args.includes("--corpus");
if (NOTES || CORPUS_ALL) {
  const { ensure, read, cachedAcks } = await import("./lib-filingtext.mjs");
  const { extractPlanFeatures, extractRkChange } = await import("./lib-4i.mjs");
  const { rkChangeShown } = await import("./lib-rkshown.mjs");
  let pop = cls;
  if (CORPUS_ALL) {
    const have = cachedAcks();
    pop = P.rows.filter((r) => !P.get(r, "sf") && have.has(P.get(r, "ack"))).map((r) => ({ ack: P.get(r, "ack"), ein: P.get(r, "ein"), pn: P.get(r, "pn"),
      name: P.get(r, "sponsorName"), parts: +P.get(r, "participants") || 0, rk: P.get(r, "recordkeeper"), py: P.get(r, "planYear") }));
  } else await ensure(pop.map((c) => c.ack), { download: DOWNLOAD, concurrency: 8 });
  const today = new Date().toISOString();
  const B = { text: [0, 0], change: [0, 0], replace: [0, 0], confirm: [0, 0], neither: [0, 0], future: [0, 0], predates: [0, 0] };
  const add = (k, c) => { B[k][0]++; B[k][1] += c.parts; };
  const rows = { replace: [], neither: [], confirm: [] };
  for (const c of pop) {
    const t = read(c.ack);
    if (!t) continue;
    add("text", c);
    // EXACT pre-filter: rkChange is attached only where extractRkChange fires,
    // so the expensive whole-feature pass runs only on those filings
    if (!extractRkChange(t)) continue;
    let ff;
    try { ff = extractPlanFeatures(t, c.name || ""); } catch { continue; }
    const ch = ff && ff.rkChange;
    if (!ch) continue;
    add("change", c);
    const sh = rkChangeShown(c.rk, ff, undefined, today, c.py);
    const line = `  ${c.parts}\t${c.name}\tpublished=${c.rk || "(none)"}\tnotes: ${ch.from} -> ${ch.to} [${ch.toName}] eff=${ch.eff || "?"}\t${c.ack}\n      "${ch.quote.slice(0, 240)}"`;
    if (ch.eff && ch.eff > today.slice(0, ch.eff.length)) { add("future", c); continue; }
    if (!sh && c.rk && ch.eff && +ch.eff.slice(0, 4) < +c.py && ((ch.fromFirms || []).includes(c.rk))) { add("predates", c); rows.neither.push([c.parts, line + "  [PREDATES plan year]"]); continue; }
    if (!sh) { add("neither", c); rows.neither.push([c.parts, line]); continue; }
    add(sh.mode, c); rows[sh.mode].push([c.parts, line]);
  }
  const f = (k) => `${B[k][0]} plans / ${B[k][1].toLocaleString()} participants`;
  console.log(`\n${CORPUS_ALL ? "ALL cached full-form plan filings" : "the class"}: texts readable ${f("text")}`);
  console.log(`  notes state a recordkeeper change (attached as rkChange): ${f("change")}`);
  console.log(`    page REPLACES the published name (published = outgoing firm): ${f("replace")}`);
  console.log(`    page CONFIRMS it (published = incoming firm), note added:      ${f("confirm")}`);
  console.log(`    published is NEITHER firm — untouched:                        ${f("neither")}`);
  console.log(`    effective date still in the future — untouched:               ${f("future")}`);
  console.log(`    published = outgoing but the change PREDATES the plan year — refused: ${f("predates")}`);
  for (const k of ["replace", "neither", "confirm"]) {
    console.log(`\n--- ${k} (largest ${LIST || 25}) ---`);
    for (const [, l] of rows[k].sort((a, b) => b[0] - a[0]).slice(0, LIST || 25)) console.log(l);
  }
}
