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
 * `--add-from <gaps.json>` (owner directive 2026-12-17) ALSO creates entries
 * for tickers the page already ASSERTS and nothing has ever sourced — the
 * `stale: null` rows of scripts/fund-ticker-gaps.mjs — where the SEC has a
 * figure. It adds no ticker the page does not already print: the symbol is
 * the page's claim, and this only attaches the SEC's dated figure to it. The
 * name is the SEC registry's own fund + class name (sec-funds.json), exactly
 * as fund-facts-issuer.mjs names a symbol-sourced entry; a ticker with no
 * registry name, or with neither a YTD nor an exact in-bound fee, is skipped.
 *
 * Usage: node scripts/fund-facts-sec.mjs [--dry] [--add-from <gaps.json>]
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

/* The registry's own name, built exactly as fund-facts-issuer.mjs builds it. */
const REG_NAME = new Map();
for (const r of JSON.parse(readFileSync("sec-funds.json", "utf8")).funds || []) {
  if (!Array.isArray(r) || !r[1]) continue;
  const T = String(r[1]).toUpperCase(); if (REG_NAME.has(T)) continue;
  const fund = String(r[0] || "").split("::").pop().trim(), cls = String(r[3] || "").trim();
  REG_NAME.set(T, cls && !cls.toLowerCase().includes(fund.toLowerCase()) && !fund.toLowerCase().includes(cls.toLowerCase()) ? `${fund} — ${cls}` : (cls.length > fund.length ? cls : fund));
}
if (REG_NAME.size < 10000) throw new Error(`sec-funds.json gave ${REG_NAME.size} names — a failed read`);

const added = { tried: 0, created: 0, noSec: 0, noName: 0, nothing: 0 };
/* A MERGED class's successor must be an entry (the checker requires it). Where
 * it is not one yet, create it exactly as an asserted ticker is created. */
const wantSucc = [...new Set(Object.values(funds).map((e) => e && e.successor).filter((t) => t && !funds[t]))];
const ai = process.argv.indexOf("--add-from");
if (ai > 0 || wantSucc.length) {
  const gaps = (ai > 0 ? JSON.parse(readFileSync(process.argv[ai + 1], "utf8")).tickers : []);
  if (!Array.isArray(gaps)) throw new Error("--add-from: no `tickers` array — wrong file");
  for (const t of wantSucc) gaps.push({ tk: t, stale: null });
  for (const g of gaps) {
    if (g.stale !== null) continue;               /* only never-sourced */
    const tk = String(g.tk).toUpperCase();
    if (funds[tk]) continue;
    added.tried++;
    const s = SEC.tickers[tk];
    if (!s) { added.noSec++; continue; }
    const name = REG_NAME.get(tk);
    if (!name || name.trim().length < 3) { added.noName++; continue; }
    const r = s.ret, f = s.fee;
    const ytdOk = r && typeof r.ytd === "number" && Math.abs(r.ytd) < 200 && r.through && r.through <= today && r.url;
    const feeOk = f && f.exact && typeof f.net === "number" && f.net >= 0 && f.net <= FEE_MAX && f.asOf && f.asOf <= today && f.url;
    if (!ytdOk && !feeOk) { added.nothing++; continue; }
    funds[tk] = { name, updated: today, source: s.classUrl,
      note: wantSucc.includes(tk)
        ? "Created from SEC data (N-PORT / prospectus Risk/Return) as the successor class of a merged fund (see the entry naming it); name from the SEC registry."
        : "Created from SEC data (N-PORT / prospectus Risk/Return) for a ticker the page already prints; name from the SEC registry." };
    added.created++;
  }
  console.log(`fund-facts-sec --add-from: ${added.tried} never-sourced tickers — created ${added.created}, ` +
    `no SEC record ${added.noSec}, no registry name ${added.noName}, no usable figure ${added.nothing}`);
}

const n = { ytdSet: 0, ytdKept: 0, feeSet: 0, feeSame: 0, feeHeld: 0, feeRounded: 0, feeBound: 0, noSec: 0 };
const held = [];
for (const [tk, ent] of Object.entries(funds)) {
  const s = SEC.tickers[tk];
  if (!s) { n.noSec++; continue; }
  const r = s.ret;
  if (r && typeof r.ytd === "number" && Math.abs(r.ytd) < 200 && r.through && r.through <= today && r.url) {
    if (mayReplace(ent.ytdAsOf, ent.ytdSource, r.through, r.url, true)) {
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
