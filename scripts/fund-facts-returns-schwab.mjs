#!/usr/bin/env node
/* wampo — TRAILING RETURNS (1/3/5/10 year) for tickers that have none.
 *
 * Source: schwab.wallst.com mutual-fund performance page, table "Monthly
 * Pre-Tax Returns as of <month end>", the fund's own row WITHOUT sales load.
 * NOT the "Daily Total Returns" table: measured 2026-12-21, around December
 * distributions its figures for equity funds disagreed with Vanguard's own by
 * 1.5-4 points (VINIX YTD 4.04 vs 7.83), while the month-end table matched
 * Vanguard to the hundredth. It fills only entries already in
 * data/fund-facts.json that carry no trailing figure, or one this same source
 * wrote earlier. It never creates an entry and never touches er or ytd.
 *
 * Run: node scripts/fund-facts-returns-schwab.mjs <list.json> [--limit N] [--dry]
 *      list.json = {"tickers":[{"tk":"VINIX"},...]} in priority order
 */
import { readFileSync, writeFileSync } from "node:fs";
import { mayReplace } from "./fund-facts-fidelity.mjs";

const FILE = new URL("../data/fund-facts.json", import.meta.url);
const list = process.argv[2];
if (!list) throw new Error("usage: fund-facts-returns-schwab.mjs <list.json> [--limit N] [--dry]");
const li = process.argv.indexOf("--limit");
const LIMIT = li > 0 ? +process.argv[li + 1] : 1000;
const DRY = process.argv.includes("--dry");
const url = (t) => `https://www.schwab.wallst.com/schwab/Prospect/research/mutualfunds/performance.asp?symbol=${t}`;
const COLS = ["m3", "r1y", "r3y", "r5y", "r10y", "incept"];
const BOUND = { r1y: [-95, 200], r3y: [-70, 120], r5y: [-60, 100], r10y: [-50, 80] };

const text = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;?/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ");

export function parse(page, tk) {
  const m = /Monthly Pre-Tax Returns as of (\d{2})\/(\d{2})\/(\d{4}) Actual Returns Average Annual Returns Description 3 Month 1 Year 3 Year 5 Year 10 Year Inception (\d{2})\/(\d{4}) (\S+) \d (?:Fund Performance \(without load\) (?:\d )?)?((?:(?:[-+]?[\d,.]+%|--|N\/A) ){6})/.exec(text(page));
  if (!m || m[6].toUpperCase() !== tk) return null;
  const vals = m[7].trim().split(" ");
  const out = { asOf: `${m[3]}-${m[1]}-${m[2]}`, inception: `${m[5]}-${m[4]}-01` };
  COLS.forEach((c, i) => {
    if (!BOUND[c] || !/%$/.test(vals[i])) return;
    const v = +vals[i].replace(/[%+,]/g, "");
    if (v >= BOUND[c][0] && v <= BOUND[c][1]) out[c] = v;
  });
  return out;
}

const doc = JSON.parse(readFileSync(FILE, "utf8"));
const today = new Date().toISOString().slice(0, 10);
const tickers = JSON.parse(readFileSync(list, "utf8")).tickers.map((g) => g.tk)
  .filter((t) => doc.funds[t] && /^[A-Z]{4}X$/.test(t)).slice(0, LIMIT);
const n = { tried: 0, wrote: 0, noTable: 0, noFigure: 0, http: 0 };
for (const tk of tickers) {
  n.tried++;
  try {
    const r = await fetch(url(tk), { headers: { "User-Agent": "wampo-fund-facts/1.0" }, signal: AbortSignal.timeout(25000) });
    if (!r.ok) { n.http++; continue; }
    const p = parse(await r.text(), tk);
    if (!p) { n.noTable++; continue; }
    if (p.asOf > today) { n.noFigure++; continue; }
    const ent = doc.funds[tk];
    let wrote = 0;
    for (const k of Object.keys(BOUND)) {
      if (p[k] == null) continue;
      if ((Date.parse(p.asOf) - Date.parse(ent.inception || p.inception)) / 31557600000 + 0.1 < +k.slice(1, -1)) continue;
      if (ent[k] != null && !mayReplace(ent[`${k}AsOf`], ent[`${k}Source`], p.asOf, url(tk), true)) continue;
      ent[k] = p[k]; ent[`${k}AsOf`] = p.asOf; ent[`${k}Source`] = url(tk);
      ent.returnBasis = "annualised"; wrote++;
    }
    if (wrote) { ent.updated = today; n.wrote++; } else n.noFigure++;
  } catch { n.http++; }
  if (!DRY && n.tried % 100 === 0) writeFileSync(FILE, JSON.stringify(doc, null, 1) + "\n");
  await new Promise((s) => setTimeout(s, 400));
}
if (n.tried && !n.wrote) console.log("WARNING: nothing written — check the page layout");
if (!DRY && n.wrote) { doc.generated = today; writeFileSync(FILE, JSON.stringify(doc, null, 1) + "\n"); }
console.log(JSON.stringify(n));
