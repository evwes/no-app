#!/usr/bin/env node
/* wampo — TICKERS THE PAGE ASSERTS AND NOTHING HAS SOURCED (2026-12-15).
 *
 * The daily sourcing job walks `fund-worklist.json`, the top 1,000 filed fund
 * NAMES by readers, and resolves each to a ticker. Measured on 2026-12-15 over
 * every published full-form fund row through production renderRow: 54,233 rows
 * carry an ASSERTED ticker (no asterisk) and print no sourced year-to-date
 * return, and 2,880 of those tickers have no `data/fund-facts.json` entry at
 * all — 50.3M reader-slots. They are invisible to the worklist because their
 * NAMES rank below 1,000 one spelling at a time, while the TICKER they resolve
 * to is the same across hundreds of spellings.
 *
 * This lists them, ordered by reader-slots, for `fund-facts-issuer.mjs
 * --tickers-file`. It decides nothing about what a fund IS: every ticker here
 * is one the page already asserts, through the page's own resolver. Comparable
 * (asterisked) answers are excluded — owner decision #2 publishes those with
 * NO fee, so sourcing one would buy nothing a reader sees.
 *
 * A ticker already in fund-facts.json is excluded even when the page withholds
 * its figure: that withholding is the class gate refusing a filing that states
 * a different class, and re-sourcing the same symbol cannot change it.
 *
 * Order: never-sourced tickers by reader-slots, then stale ones oldest first.
 *
 * Run: node scripts/fund-ticker-gaps.mjs <out.json>
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2];
/* --new-only: the DAILY run (owner directive 2026-12-23: "monthly returns on
 * the 5th business day, new funds daily") lists only tickers with NO entry;
 * re-reading stale ones is the monthly refresh's job. */
const NEW_ONLY = process.argv.includes("--new-only");
if (!out) throw new Error("usage: fund-ticker-gaps.mjs <out.json>");

const FF = JSON.parse(readFileSync(`${ROOT}/data/fund-facts.json`, "utf8"));
const have = new Set(Object.keys(FF.funds || FF));
if (have.size < 1000) throw new Error(`fund-facts.json read ${have.size} entries — a failed read, not a small file`);

/* AND THE ONES SOURCED ONCE AND NEVER AGAIN. A ticker that enters the store
 * through this list leaves it, and the daily job refreshes only the worklist's
 * top 1,000 names and Fidelity's own funds — measured 2026-12-15, 4,686 ticker
 * entries still carried a YTD dated 2026-11-13. So an asserted ticker whose
 * YTD is more than STALE_DAYS old (or absent) is listed too, AFTER every
 * never-sourced ticker, oldest first: the cap then spends what is left of the
 * day's budget rotating through the stalest figures. */
const STALE_DAYS = 3;
const today = new Date();
const lastMonthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0)).toISOString().slice(0, 10);
const staleAsOf = (tk) => {
  const e = (FF.funds || FF)[tk] || {};
  if (!e.ytdAsOf) return "none";
  /* (until 2026-12-22 an SEC YTD was exempt here, because it outranked every
   * source; it no longer does for returns, so it ages like any other) */
  // 2026-12-22: SEC figures are no longer exempt — the owner chose "prefer
  // newest month-end", and an N-PORT YTD runs months behind by construction
  /* 2026-12-22: YTDs are MONTH-END figures now ("use YTD from the last
   * month"), so a figure is stale only when it predates the latest month-end.
   * The old "> 3 days" test listed every 11-30 figure as stale on 12-04 and
   * spent the day's 900 fetches re-reading pages that cannot have changed —
   * run 51035869331 fetched 900 and converted 14 SEC figures. */
  if (STALE_DAYS && e.ytdAsOf >= lastMonthEnd) return null;
  return e.ytdAsOf;
};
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

const GAP = new Map(); const CACHE = new Map();
let rows = 0;
for (const sh of readdirSync(`${ROOT}/data/lineups`)) {
  if (!sh.endsWith(".json")) continue;
  const S = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(S)) {
    const m = mem.get(ack); if (!m || !e || !e.confident || !Array.isArray(e.funds)) continue;
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
    const ppl = m.reduce((a, x) => a + x.participants, 0);
    for (const raw of e.funds) {
      rows++;
      const stockish = /stock|employer/i.test(String(raw.type || ""));
      const ck = [raw.iss, raw.name, raw.type, raw.ftk, raw.stk, raw.tk, raw.sdc, stockish ? m[0].sponsorName : ""].join("\u0000");
      let r = CACHE.get(ck);
      if (r === undefined) { r = R.renderRow(m[0], { ...raw, nameRaw: raw.name, name: R.clean(String(raw.name || "")) }, "menu", total) || null; CACHE.set(ck, r); }
      if (!r || !r.tk || r.star) continue;
      if (!/^[A-Z]{4,5}$/.test(r.tk)) continue;     // a symbol, not a CUSIP or a stock fragment
      const stale = have.has(r.tk) ? staleAsOf(r.tk) : null;
      if (have.has(r.tk) && (!stale || NEW_ONLY)) continue;
      const g = GAP.get(r.tk) || { tk: r.tk, rows: 0, slots: 0, ex: r.name, stale, type: String(r.shownType || raw.type || "") };
      g.rows++; g.slots += ppl; GAP.set(r.tk, g);
    }
  }
}
const missing = [...GAP.values()].filter((g) => !g.stale).sort((a, b) => b.slots - a.slots);
const stale = [...GAP.values()].filter((g) => g.stale)
  .sort((a, b) => (a.stale === "none" ? "" : a.stale).localeCompare(b.stale === "none" ? "" : b.stale) || b.slots - a.slots);
const list = [...missing, ...stale];
writeFileSync(out, JSON.stringify({ generated: new Date().toISOString(), rowsWalked: rows, tickers: list }, null, 0));
const tot = (xs) => `${xs.length} tickers / ${xs.reduce((a, g) => a + g.rows, 0)} rows / ${xs.reduce((a, g) => a + g.slots, 0).toLocaleString()} reader-slots`;
console.log(`fund-ticker-gaps: never sourced ${tot(missing)}; stale YTD (before ${lastMonthEnd}) ${tot(stale)} (walked ${rows} rows)`);
