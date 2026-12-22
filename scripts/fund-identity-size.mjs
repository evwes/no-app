#!/usr/bin/env node
/* wampo — HOW MUCH OF A READER'S FUND MENU DOES THE PAGE ACTUALLY IDENTIFY?
 *
 * The contract's `fund_identity` goal (docs/contract.json, 2026-12-18) had no
 * instrument. This is it. Over every SERVED, confident menu (the page's own
 * serving rule, servedLineup), each row is rendered through the page's own
 * renderRow and counted IDENTIFIED when the page names the vehicle:
 *   - a ticker (exact or asterisked comparable), or
 *   - a collective trust's own sourced class (FUND_VEHICLES) or family range.
 * Rows nothing can identify by nature are left out of the denominator:
 * participant loans, brokerage windows (self-directed accounts), and rows the
 * page itself drops. Each row is weighted by its share of its menu's value
 * times the plan's participants, so the figure is "share of a typical
 * reader's menu dollars the page cannot name".
 *
 * Usage: node scripts/fund-identity-size.mjs [--json] [--top N]
 *   prints the share, a breakdown by the row's shown TYPE, and the largest
 *   unidentified rows by reader-dollars.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { isGenericTypeName } from "./lib-4i.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const TOP = Number(argv[argv.indexOf("--top") + 1]) || 15;
const TYPE = argv.includes("--type") ? new RegExp(argv[argv.indexOf("--type") + 1], "i") : null;

const R = buildRenderer({ appjs: path.join(ROOT, "app.js") });
const d = loadPlans();
R.setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));
const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const mem = new Map();
for (const row of d.rows) {
  const p = { ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"),
    participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0,
    sponsorName: String(d.get(row, "sponsorName") || ""), ticker: d.get(row, "ticker") };
  const s = servedLineup(p, lidx); if (!s.ack) continue;
  if (!mem.has(s.ack)) mem.set(s.ack, []); mem.get(s.ack).push(p);
}
if (mem.size < 1000) throw new Error(`only ${mem.size} served menus — servedLineup is not being asked correctly`);

const NATURE = /loan|brokerage|self[- ]?directed|sdba|personal choice|pcra/i;
let idW = 0, unW = 0, natW = 0, rows = 0;
/* NAMELESS (owner decision 2026-12-22, "measure by name"): the contract's
 * fund_identity goal is about whether a row NAMES a fund, not whether it is
 * priced. A row is nameless when the page shows it as naming no specific fund,
 * or its filed name is a bare category ("Mutual funds", "Common collective
 * trusts"). Managed-account aggregates name what they are and are not counted.
 * Same denominator as the price measure, which is still printed. */
let namelessW = 0;
const NAMELESS_TYPE = /names no specific fund/i;
const byType = new Map(), byName = new Map();
const CACHE = new Map();
for (const sh of readdirSync(`${ROOT}/data/lineups`)) {
  if (!sh.endsWith(".json")) continue;
  const S = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(S)) {
    const m = mem.get(ack); if (!m || !e || !e.confident || !Array.isArray(e.funds)) continue;
    const total = e.funds.reduce((a, f) => a + Math.max(0, +f.value || 0), 0);
    if (!(total > 0)) continue;
    const ppl = m.reduce((a, x) => a + x.participants, 0);
    for (const raw of e.funds) {
      const v = Math.max(0, +raw.value || 0); if (!v) continue;
      const ck = [raw.iss, raw.name, raw.type, raw.ftk, raw.stk, raw.tk, raw.sdc, raw.sma ? 1 : 0, m[0].sponsorName].join("\u0000");
      let r = CACHE.get(ck);
      if (r === undefined) { r = R.renderRow(m[0], { ...raw, nameRaw: raw.name, name: R.clean(String(raw.name || "")) }, "menu", total) || null; CACHE.set(ck, r); }
      if (!r) continue;                        // the page drops the row
      rows++;
      const w = ppl * (v / total);
      const type = String(r.shownType || raw.type || "—");
      if (NATURE.test(String(raw.name || "")) || NATURE.test(type)) { natW += w; continue; }
      if (NAMELESS_TYPE.test(type) || isGenericTypeName(String(raw.name || "").trim()) || isGenericTypeName(String(r.name || "").trim())) namelessW += w;
      const identified = !!r.tk || !!r.vehicleCls || !!r.band
        || !!(r.erSourced && r.erSourced.cls) || !!(r.ytdSourced && r.ytdSourced.cls);
      const t = byType.get(type) || { id: 0, un: 0 };
      if (identified) { idW += w; t.id += w; } else {
        unW += w; t.un += w;
        const k = String(r.name || raw.name || "").slice(0, 70);
        const n = byName.get(k) || { w: 0, rows: 0, type }; n.w += w; n.rows++; byName.set(k, n);
      }
      byType.set(type, t);
    }
  }
}
const share = unW / (idW + unW);
const nameless = namelessW / (idW + unW);
const res = { rows, namelessShare: +nameless.toFixed(4), untickeredShare: +share.toFixed(4), identifiedW: Math.round(idW), unidentifiedW: Math.round(unW), excludedByNatureW: Math.round(natW) };
if (argv.includes("--json")) { console.log(JSON.stringify(res)); process.exit(0); }
console.log(`fund-identity: ${rows.toLocaleString()} published rows; reader-dollars UNIDENTIFIED ${(share * 100).toFixed(2)}% ` +
  `(loans / brokerage windows left out: ${(natW / (idW + unW + natW) * 100).toFixed(1)}% of all)`);
console.log(`fund-identity: rows naming NO specific fund (nameless or a bare category): ${(nameless * 100).toFixed(2)}% of reader-dollars`);
console.log("\n  by shown type (share of all identifiable reader-dollars):");
for (const [t, x] of [...byType].sort((a, b) => (b[1].un + b[1].id) - (a[1].un + a[1].id)).slice(0, 12))
  console.log(`    ${t.slice(0, 34).padEnd(34)} unidentified ${(x.un / (idW + unW) * 100).toFixed(2).padStart(6)}%   identified ${(x.id / (idW + unW) * 100).toFixed(2).padStart(6)}%`);
console.log(`\n  largest unidentified names (reader-weighted):`);
for (const [k, x] of [...byName].filter(([, x]) => !TYPE || TYPE.test(x.type)).sort((a, b) => b[1].w - a[1].w).slice(0, TOP))
  console.log(`    ${(x.w / (idW + unW) * 100).toFixed(2).padStart(5)}%  ${String(x.rows).padStart(5)} rows  [${x.type.slice(0, 18)}] ${k}`);
