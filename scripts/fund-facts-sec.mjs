#!/usr/bin/env node
/* wampo — PROMOTE SEC FIGURES INTO fund-facts.json (owner directive 2026-12-16).
 *
 * Reads data/sec-fund-data.json (written by scripts/sec_fund_source.py from the
 * SEC's prospectus Risk/Return and Form N-PORT data sets) and, for every
 * EXISTING ticker entry, makes the SEC figure the published one:
 *
 *   YTD  — the N-PORT calendar YTD through its month-end, linked to the N-PORT
 *          filing. The owner chose "always show SEC figure", so it replaces a
 *          fresher Schwab/issuer figure; the page labels it with its date.
 *   fee  — the prospectus expense ratio, ONLY where the bulk data set kept the
 *          filer's full precision (`exact`), and inside the checker's bound.
 *          Where an exact SEC fee DISAGREES with the figure we already publish
 *          by more than 0.05 points it is HELD, not promoted, and listed in
 *          data/sec-fee-review.json for a person to read: both are receipts,
 *          and a disagreement is a question, never a coin toss.
 *
 * Precedence goes through `mayReplace`, the one rule every writer shares, so
 * this script cannot disagree with the nightly refresh about what outranks
 * what. It never creates an entry, changes a key, or touches `vehicles`.
 *
 * Usage: node scripts/fund-facts-sec.mjs [--dry]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { mayReplace } from "./fund-facts-fidelity.mjs";

const DRY = process.argv.includes("--dry");
const FILE = "data/fund-facts.json";
const SEC = JSON.parse(readFileSync("data/sec-fund-data.json", "utf8"));
const doc = JSON.parse(readFileSync(FILE, "utf8"));
const funds = doc.funds;
const today = new Date().toISOString().slice(0, 10);
const FEE_MAX = 3;          /* the checker's bound; a filer who tagged 0.99 as a ratio reads 99% */
const HOLD_GAP = 0.05;

const n = { ytdSet: 0, ytdKept: 0, feeSet: 0, feeSame: 0, feeHeld: 0, feeRounded: 0, feeBound: 0, noSec: 0 };
const held = [];
for (const [tk, ent] of Object.entries(funds)) {
  const s = SEC.tickers[tk];
  if (!s) { n.noSec++; continue; }
  const r = s.ret;
  if (r && typeof r.ytd === "number" && Math.abs(r.ytd) < 200 && r.through && r.through <= today && r.url) {
    if (mayReplace(ent.ytdAsOf, ent.ytdSource, r.through, r.url)) {
      if (ent.ytd !== r.ytd || ent.ytdAsOf !== r.through || ent.ytdSource !== r.url) {
        ent.ytd = r.ytd; ent.ytdAsOf = r.through; ent.ytdSource = r.url; ent.updated = today; n.ytdSet++;
      }
    } else n.ytdKept++;
  }
  const f = s.fee;
  if (!f) continue;
  if (!f.exact) { n.feeRounded++; continue; }
  if (!(typeof f.net === "number" && f.net >= 0 && f.net <= FEE_MAX) || !f.asOf || f.asOf > today) { n.feeBound++; continue; }
  if (typeof ent.er === "number" && Math.abs(ent.er - f.net) > HOLD_GAP + 1e-9 && !/sec\.gov/.test(String(ent.erSource || ""))) {
    n.feeHeld++;
    held.push({ ticker: tk, sec: f.net, secAsOf: f.asOf, secUrl: f.url, published: ent.er, publishedAsOf: ent.erAsOf, publishedSource: ent.erSource });
    continue;
  }
  if (ent.er === f.net && ent.erSource === f.url) { n.feeSame++; continue; }
  if (mayReplace(ent.erAsOf, ent.erSource, f.asOf, f.url)) {
    ent.er = f.net; ent.erAsOf = f.asOf; ent.erSource = f.url; ent.updated = today; n.feeSet++;
  }
}
console.log(`fund-facts-sec: ${Object.keys(funds).length.toLocaleString()} entries — ` +
  `YTD set from N-PORT ${n.ytdSet.toLocaleString()} (kept ${n.ytdKept}), ` +
  `fee set from the prospectus ${n.feeSet.toLocaleString()} (already SEC ${n.feeSame}), ` +
  `HELD for disagreement ${n.feeHeld}, refused as rounded ${n.feeRounded.toLocaleString()}, out of bound ${n.feeBound}, no SEC record ${n.noSec.toLocaleString()}`);
if (!DRY) {
  writeFileSync(FILE, JSON.stringify(doc, null, 1) + "\n");
  writeFileSync("data/sec-fee-review.json", JSON.stringify({ generated: today, why: "an exact SEC prospectus fee disagreeing with the published figure by more than " + HOLD_GAP + " points — held, not promoted; read both receipts", held }, null, 1) + "\n");
}
