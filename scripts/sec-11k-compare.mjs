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
  sameYear: 0, agree: 0, partial: 0, disagree: 0, otherYear: 0, scaled: 0, aggCredited: 0, splitCredited: 0, rescue: [], rows: [] };
res.generated = new Date().toISOString();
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
  /* AN 11-K STATED IN THOUSANDS. CACI's tags carry $4,293,233 for a plan
   * whose Schedule H says $4,494,183,000, so every value is compared 1,000x
   * small and our correct menu read as 15% agreement. Scaled only when the
   * holdings total is ~1/1000 of the plan's assets AND not ~1x of them. */
  const rA = p.assetsEOY ? x.holdingsTotal / p.assetsEOY : NaN;
  const scale = Math.abs(rA * 1000 - 1) <= 0.15 && Math.abs(rA - 1) > 0.15 ? 1000 : 1;
  if (scale !== 1) { res.scaled++; row.scaled = scale; row.k11Total = x.holdingsTotal * scale; }
  const hv = x.holdings.map((h) => Math.abs(h.v) * scale);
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
  /* AN N-WAY SPLIT UNDER A SHARED LABEL THAT NAMES OUR ROW (2026-12-27).
   * The pair matcher above sums at most TWO rows, so a white-label fund the
   * 11-K itemizes by manager (S&P Global: `T. Rowe Price | Large Cap U.S.
   * Equity Fund` + Winslow + Columbia = our `Large Cap U.S. Equity Fund`) or
   * employer stock tagged in three pools (Old Republic) read as a miss with
   * every dollar present. Credited ONLY when (1) the unmatched 11-K rows
   * carrying one `|`-segment S number >= 2, (2) every distinctive word of S
   * is in our row's name — so `Large Value Stock Fund` cannot credit `Large
   * Core Stock Fund` — and (3) they sum to that ONE unmatched row within the
   * tighter 0.1% / $1,000. A row we label a subtotal or total is never credited
   * (CVS's `Stable Value Fund Subtotal` is our defect, not a split), nor a
   * row naming no fund (Everus's `Registered Investment Company FIDELITY`:
   * S `Mutual Funds` has no distinctive word in it). Counted separately as
   * splitCredited, never folded silently into agree. */
  const STOPW = new Set(["fund", "funds", "the", "and", "of", "inc", "co", "securities", "stock", "stocks", "common", "shares", "class", "a", "an", "in"]);
  const words = (t) => String(t || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  const segsOf = (d) => String(d || "").split("|").map((z) => z.trim()).filter(Boolean);
  const okFund0 = funds.filter((f) => (+f.value || 0) > 0);
  okFund0.forEach((f, k) => {
    if (used[k] || /\b(sub)?total\b/i.test(String(f.name || ""))) return;
    const nameW = new Set(words(f.name));
    const groups = new Map();
    hv.forEach((v, i) => {
      if (hit[i]) return;
      for (const sg of new Set(segsOf(x.holdings[i].d))) {
        const dw = words(sg).filter((w) => !STOPW.has(w));
        if (!dw.length || !dw.every((w) => nameW.has(w))) continue;
        const key = sg.toLowerCase();
        (groups.get(key) || groups.set(key, []).get(key)).push(i);
      }
    });
    for (const [sg, idx] of groups) {
      if (idx.length < 2 || idx.some((i) => hit[i])) continue;
      // tighter than `near`: a true split reconciles to rounding. Renasant's
      // `Growth Advantage R6` is the direct holding plus model-account slices
      // that sum 0.16% off our row, which is not a split we can vouch for.
      if (Math.abs(idx.reduce((a, i) => a + hv[i], 0) - ours[k]) > Math.max(1000, ours[k] * 0.001)) continue;
      idx.forEach((i) => { hit[i] = true; }); used[k] = true;
      row.splitCredited = (row.splitCredited || 0) + idx.length; (row.splitLabels ||= []).push(sg);
      break;
    }
  });
  if (row.splitCredited) res.splitCredited++;
  /* A MANAGED-ACCOUNT OR BROKERAGE TOTAL AGAINST ITS ITEMIZED CONTENTS.
   * We publish such a window as one row ("Managed account holdings (559
   * positions)", "Self-Directed Brokerage Account"); the 11-K tags every stock
   * inside it, so AmEx / Danaher / Fortive read as disagreements with every
   * dollar present. Credited ONLY when the unmatched 11-K holdings that are
   * INDIVIDUAL SECURITIES (not a fund, trust, account or contract, and not the
   * sponsor's own stock) are >= 97% of the 11-K's unmatched value AND fit
   * inside the unmatched aggregate rows (+3%). The 11-K itemizes only PART of
   * a window (Danaher: $970M of stocks against our $1.47B), so "sums to" is
   * the wrong test and credited nothing; "is all securities, and fits" is
   * what an itemized window looks like from outside. That
   * keeps a MISLABEL a miss: Old Republic's "managed account" is its employer
   * securities and Ameriprise's is Voya target-date trusts, and neither is
   * credited. Counted separately, never folded silently into agree. */
  const AGG = /^(managed account holdings|participant brokerage holdings|self[- ]directed brokerage)/i;
  const FUNDISH = /\b(fund|funds|trust|index|portfolio|collective|separate|account|target|lifepath|stable|guaranteed|annuity|contract|insurance|employer|series)\b/i;
  const sp = String(p.sponsorName || "").toLowerCase().replace(/^the\s+/, "").split(/[^a-z0-9&]+/).find((w) => w.length >= 3) || "\u0000";
  const okFund = funds.filter((f) => (+f.value || 0) > 0);
  const aggUn = okFund.reduce((a, f, k) => a + (!used[k] && AGG.test(String(f.name || "")) ? +f.value : 0), 0);
  if (aggUn > 0) {
    const idx = hv.map((v, i) => i).filter((i) => !hit[i] && !FUNDISH.test(x.holdings[i].d) && !x.holdings[i].d.toLowerCase().includes(sp));
    const secSum = idx.reduce((a, i) => a + hv[i], 0);
    const allUn = hv.reduce((a, v, i) => a + (hit[i] ? 0 : v), 0);
    if (secSum > 0 && secSum >= 0.97 * allUn && secSum <= 1.03 * aggUn) {
      idx.forEach((i) => { hit[i] = true; });
      row.aggCredited = Math.round(secSum); res.aggCredited++;
    }
  }
  const matched = hv.reduce((acc, v, i) => acc + (hit[i] ? v : 0), 0);
  const kept = hv.reduce((a, v) => a + v, 0) || 1;
  row.matchedShare = +(matched / kept).toFixed(3);
  if (row.matchedShare >= 0.9) res.agree++; else if (row.matchedShare >= 0.5) res.partial++; else res.disagree++;
  res.rows.push(row);
}
/* PINS — the two instrument corrections must fire where they should and NOT
 * where the miss is ours. A pin that cannot be found throws, so a renamed or
 * re-joined plan fails loudly instead of passing as an empty check. */
const PINS = [
  ["541345888|002", (r) => r.scaled === 1000, "CACI's thousands-stated 11-K is rescaled"],
  ["591995548|004", (r) => r.aggCredited > 0, "Danaher's managed-account total is credited"],
  /* Old Republic's employer stock must NOT be credited as itemized
   * securities (it is not a managed account); since 2026-12-27 it IS credited
   * as an N-way split of its own EMPLOYER SECURITIES label, which is what the
   * three tagged pools are. Until then this pin asserted it stayed a miss. */
  ["362678171|002", (r) => !r.aggCredited && r.splitCredited === 3, "Old Republic's three EMPLOYER SECURITIES pools are a split, not itemized securities"],
  ["131026995|002", (r) => r.splitCredited >= 3, "S&P Global's manager-itemized white-label funds are credited as splits"],
  // NEGATIVE: each of these is OUR miss and must stay one
  // CVS is held today by the sum tolerance; the subtotal refusal is INERT on
  // the current data (measured 2026-12-27 by mutation), kept as a refusal.
  ["050494040|017", (r) => !r.splitCredited, "CVS's `Stable Value Fund Subtotal` row is never credited as a split"],
  // the ONLY case the distinctive-word rule protects: five different stable-
  // value funds share their wrap issuer's label `Lincoln Financial Group,
  // BVW0010G`, and without the rule they credit against one of our rows
  ["410518860|002", (r) => !r.splitCredited, "Travelers' wrap-issuer label is not a split of one fund"],
  ["510275712|001", (r) => !r.splitCredited && r.matchedShare < 0.9, "BMO's lone `Non-Lendable Fund H` row names no vintage and stays a miss"],
  ["991952207|001", (r) => !r.splitCredited, "Everus's nameless `Registered Investment Company FIDELITY` row is not credited"],
  ["640220550|004", (r) => !r.splitCredited, "Renasant's Growth Advantage slices sum 0.16% off our row and are not credited"],
  /* v220 split Ameriprise's Voya Target Solution trusts out of the managed-
   * account fold, so they now match the 11-K row for row and only real
   * securities are credited: it must AGREE. (Until v220 this pin asserted it
   * stayed a miss, which described the defect rather than the rule.) */
  ["133180631|001", (r) => r.matchedShare >= 0.9, "Ameriprise agrees once its trusts are their own rows (v220)"],
  // SCE's unmatched 11-K holdings are SEPARATE MANAGED ACCOUNTS (fund-shaped),
  // so its managed-account rows must not be credited against them
  ["951240335|002", (r) => !r.aggCredited, "SCE's separately managed accounts are not credited as itemized securities"],
];
for (const [k, ok, what] of PINS) {
  const r = res.rows.find((z) => z.plan === k);
  if (!r) throw new Error(`pin ${k} (${what}) is not among the same-year rows`);
  if (!ok(r)) throw new Error(`pin FAILED: ${what} — ${JSON.stringify({ k, ms: r.matchedShare, scaled: r.scaled, agg: r.aggCredited, split: r.splitCredited })}`);
}
console.log(`  pins: ${PINS.length} hold`);
const ppl = (xs) => Math.round(xs.reduce((a, r) => a + r.ppl, 0)).toLocaleString();
console.log(`11-K plans read: ${S.plans.length}; joined to wampo ${res.joined} (EIN+PN ${res.how.einpn}, EIN+assets ${res.how.assets}), unjoined ${res.unjoined}`);
console.log(`  not usable as rows: master-trust interest ${res.masterTrust}, <3 holdings ${res.few}, subtotals tagged (sum not ~net assets) ${res.notFlat}`);
console.log(`  usable ${res.usable}: same plan year as our parse ${res.sameYear} (agree >=90% of value ${res.agree}, partial ${res.partial}, disagree ${res.disagree}); different year ${res.otherYear}`);
console.log(`  instrument: ${res.scaled} schedule(s) stated in thousands rescaled; ${res.aggCredited} managed-account/brokerage total(s) credited against itemized securities; ${res.splitCredited} plan(s) credited an N-way split under a shared label naming our row`);
console.log(`  RESCUE candidates (we withhold or lack a menu; the 11-K has a flat schedule): ${res.rescue.length} plans / ${ppl(res.rescue)} participants`);
for (const r of res.rescue.sort((a, b) => b.ppl - a.ppl).slice(0, SHOW)) {
  console.log(`\n  ${r.name} ${r.plan} — ${Math.round(r.ppl).toLocaleString()} ppl, ours ${r.state} (${r.nOurs} rows, ${r.ourYear}), 11-K ${r.nK} holdings ${r.k11Year}`);
  for (const [v, d] of r.top) console.log(`      ${v.toLocaleString().padStart(15)}  ${d}`);
}
const dis = res.rows.filter((r) => r.matchedShare < 0.5).sort((a, b) => b.ppl - a.ppl);
if (dis.length) { console.log("\n  largest DISAGREEMENTS (published menu, same year, <50% of 11-K value matched):"); for (const r of dis.slice(0, SHOW)) console.log(`    ${r.name} ${r.plan} ${Math.round(r.ppl).toLocaleString()} ppl matched ${r.matchedShare} ours ${r.nOurs} rows $${Math.round(r.oursTotal).toLocaleString()} vs 11-K ${r.nK} $${Math.round(r.k11Total).toLocaleString()}  ${r.url}`); }
writeFileSync(`${ROOT}docs/sec-11k-compare.json`, JSON.stringify(res, null, 1) + "\n");
