/* wampo — which tickers need their 1/3/5/10-year returns (re)sourced.
 *
 * Trailing returns are MONTH-END figures, so an entry is current once its
 * r1yAsOf is the latest completed month-end. Lists every ticker entry in
 * data/fund-facts.json that has a YTD (i.e. is a real, sourced fund) but whose
 * trailing figures are missing or older than that month-end, stalest first,
 * in the {tickers:[{tk}]} shape fund-facts-returns-schwab.mjs reads.
 *
 * Run: node scripts/fund-trailing-gaps.mjs <out.json> */
import { readFileSync, writeFileSync } from "node:fs";
const out = process.argv[2];
if (!out) throw new Error("usage: fund-trailing-gaps.mjs <out.json>");
const facts = JSON.parse(readFileSync(new URL("../data/fund-facts.json", import.meta.url), "utf8"));
const funds = facts.funds || {};
const now = new Date();
const lastMonthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)).toISOString().slice(0, 10);
const rows = [];
for (const [tk, e] of Object.entries(funds)) {
  if (e.ytd == null || e.status) continue;            // unsourced, merged or closed
  const asOf = e.r1yAsOf || "";
  if (asOf >= lastMonthEnd) continue;
  rows.push({ tk, asOf });
}
rows.sort((a, b) => a.asOf.localeCompare(b.asOf) || a.tk.localeCompare(b.tk));
writeFileSync(out, JSON.stringify({ lastMonthEnd, tickers: rows }) + "\n");
console.log(`trailing-return gaps: ${rows.length} tickers older than ${lastMonthEnd} (missing ${rows.filter((r) => !r.asOf).length})`);
