#!/usr/bin/env node
/* wampo — COMPARE THE 11-K's TAGGED SCHEDULE OF ASSETS WITH WHAT WE PUBLISH.
 *
 * Reads data/sec-11k-schedules.json (scripts/sec_11k_xbrl.py) and joins each
 * 11-K plan to a wampo plan:
 *   1. EIN + plan number stated in the 11-K's own text, else
 *   2. EIN (stated, or the filer's) + net assets within 3% of the plan's
 *      Schedule H year-end assets, when exactly one plan qualifies.
 * A schedule is USABLE only when it is not a master-trust interest, has >= 3
 * holdings, and its holdings sum to 0.85-1.15x its net assets (IBM's tags
 * subtotal rows beside their contents and reads 1.71 — not usable as rows).
 *
 * For each usable, joined plan it reports, against the plan's OWN parsed
 * lineup for the same plan year: how much of the 11-K's value is matched by a
 * wampo row of the same value (within 0.5% or $1,000). For a plan whose menu
 * we withhold, it lists the 11-K holdings as a rescue candidate. Writes
 * nothing to the store; prints, and with --json writes docs/sec-11k-compare.json.
 *
 * Usage: node scripts/sec-11k-compare.mjs [--json] [--show N]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { buildLedger, loadLineups } from "./lib-ledger.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const argv = process.argv.slice(2);
const SHOW = Number(argv[argv.indexOf("--show") + 1]) || 12;
const S = JSON.parse(readFileSync(`${ROOT}data/sec-11k-schedules.json`, "utf8"));
const IDX = JSON.parse(readFileSync(`${ROOT}data/sec-11k-index.json`, "utf8"));
if (!Array.isArray(S.plans) || S.plans.length < 50) throw new Error(`sec-11k-schedules.json holds ${S.plans && S.plans.length} plans — a failed read`);

const L = buildLedger();
const lineups = loadLineups();
const e9 = (x) => String(x || "").replace(/\D/g, "").padStart(9, "0");
const byKey = new Map(), byEin = new Map();
for (const p of L.plans) {
  byKey.set(`${e9(p.ein)}|${String(p.pn).padStart(3, "0")}`, p);
  (byEin.get(e9(p.ein)) || byEin.set(e9(p.ein), []).get(e9(p.ein))).push(p);
}

const res = { joined: 0, how: { einpn: 0, assets: 0 }, unjoined: 0, masterTrust: 0, notFlat: 0, few: 0, usable: 0,
  sameYear: 0, agree: 0, partial: 0, disagree: 0, otherYear: 0, rescue: [], rows: [] };
const seen = new Set();
for (const x of S.plans) {
  let p = null;
  const ein = x.ein ? e9(x.ein) : e9((IDX.filers[String(x.cik)] || {}).ein);
  if (x.ein && x.pn) { p = byKey.get(`${e9(x.ein)}|${x.pn}`) || null; if (p) res.how.einpn++; }
  if (!p && x.netAssets) {
    const c = (byEin.get(ein) || []).filter((q) => q.assetsEOY && Math.abs(q.assetsEOY / x.netAssets - 1) <= 0.03);
    if (c.length === 1) { p = c[0]; res.how.assets++; }
  }
  if (!p) { res.unjoined++; continue; }
  const k = `${p.ein}|${p.pn}`; if (seen.has(k)) continue; seen.add(k);
  res.joined++;
  if (x.masterTrust && x.nHoldings < 3) { res.masterTrust++; continue; }
  if (x.nHoldings < 3) { res.few++; continue; }
  if (!(x.sumRatio >= 0.85 && x.sumRatio <= 1.15)) { res.notFlat++; continue; }
  res.usable++;
  const state = p.cells.lineup.state;
  const own = p.ack ? lineups.get(p.ack) : null;
  const yr = own && own.planYear ? String(own.planYear) : null;
  const y11 = String(x.asOf || "").slice(0, 4);
  const funds = own && Array.isArray(own.funds) ? own.funds : [];
  const row = { plan: k, name: p.sponsorName, ppl: p.ppl, state, ourYear: yr, k11Year: y11, nK: x.nHoldings, nOurs: funds.length,
    url: x.url, k11Total: x.holdingsTotal, oursTotal: funds.reduce((a, f) => a + (+f.value || 0), 0) };
  if (state !== "published") {
    row.top = x.holdings.slice(0, 8).map((h) => [Math.round(h.v), h.d.slice(0, 80)]);
    res.rescue.push(row); continue;
  }
  if (yr !== y11) { res.otherYear++; continue; }
  res.sameYear++;
  /* A holding matches a row of the same value, or the SUM OF TWO rows on the
   * other side: a filer may split one holding across two tagged rows
   * (McDonald's company stock: COM TWO + COM THREE = our single row), or we
   * may list two where the 11-K tags one. Each row is used once. */
  const ours = funds.map((f) => +f.value || 0).filter((v) => v > 0);
  const used = new Array(ours.length).fill(false);
  const near = (a, b) => Math.abs(a - b) <= Math.max(1000, b * 0.005);
  const hv = x.holdings.map((h) => Math.abs(h.v));
  const hit = new Array(hv.length).fill(false);
  hv.forEach((v, i) => { const j = ours.findIndex((w, k) => !used[k] && near(w, v)); if (j >= 0) { used[j] = true; hit[i] = true; } });
  hv.forEach((v, i) => {
    if (hit[i]) return;
    for (let a = 0; a < ours.length && !hit[i]; a++) { if (used[a]) continue;
      for (let b = a + 1; b < ours.length; b++) if (!used[b] && near(ours[a] + ours[b], v)) { used[a] = used[b] = true; hit[i] = true; break; } }
  });
  ours.forEach((w, k) => {
    if (used[k]) return;
    for (let a = 0; a < hv.length; a++) { if (hit[a]) continue;
      for (let b = a + 1; b < hv.length; b++) if (!hit[b] && near(hv[a] + hv[b], w)) { hit[a] = hit[b] = true; used[k] = true; return; } }
  });
  const matched = hv.reduce((acc, v, i) => acc + (hit[i] ? v : 0), 0);
  const kept = x.holdings.reduce((a, h) => a + Math.abs(h.v), 0) || 1;
  row.matchedShare = +(matched / kept).toFixed(3);
  if (row.matchedShare >= 0.9) res.agree++; else if (row.matchedShare >= 0.5) res.partial++; else res.disagree++;
  res.rows.push(row);
}
const ppl = (xs) => Math.round(xs.reduce((a, r) => a + r.ppl, 0)).toLocaleString();
console.log(`11-K plans read: ${S.plans.length}; joined to wampo ${res.joined} (EIN+PN ${res.how.einpn}, EIN+assets ${res.how.assets}), unjoined ${res.unjoined}`);
console.log(`  not usable as rows: master-trust interest ${res.masterTrust}, <3 holdings ${res.few}, subtotals tagged (sum not ~net assets) ${res.notFlat}`);
console.log(`  usable ${res.usable}: same plan year as our parse ${res.sameYear} (agree >=90% of value ${res.agree}, partial ${res.partial}, disagree ${res.disagree}); different year ${res.otherYear}`);
console.log(`  RESCUE candidates (we withhold or lack a menu; the 11-K has a flat schedule): ${res.rescue.length} plans / ${ppl(res.rescue)} participants`);
for (const r of res.rescue.sort((a, b) => b.ppl - a.ppl).slice(0, SHOW)) {
  console.log(`\n  ${r.name} ${r.plan} — ${Math.round(r.ppl).toLocaleString()} ppl, ours ${r.state} (${r.nOurs} rows, ${r.ourYear}), 11-K ${r.nK} holdings ${r.k11Year}`);
  for (const [v, d] of r.top) console.log(`      ${v.toLocaleString().padStart(15)}  ${d}`);
}
const dis = res.rows.filter((r) => r.matchedShare < 0.5).sort((a, b) => b.ppl - a.ppl);
if (dis.length) { console.log("\n  largest DISAGREEMENTS (published menu, same year, <50% of 11-K value matched):"); for (const r of dis.slice(0, SHOW)) console.log(`    ${r.name} ${r.plan} ${Math.round(r.ppl).toLocaleString()} ppl matched ${r.matchedShare} ours ${r.nOurs} rows $${Math.round(r.oursTotal).toLocaleString()} vs 11-K ${r.nK} $${Math.round(r.k11Total).toLocaleString()}  ${r.url}`); }
if (argv.includes("--json")) writeFileSync(`${ROOT}docs/sec-11k-compare.json`, JSON.stringify(res, null, 1) + "\n");
