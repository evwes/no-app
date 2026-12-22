#!/usr/bin/env node
/* keep-best-replay — what would the keep-best rule (scripts/lib-keepbest.mjs)
 * do if THIS parser re-read the cached corpus text of every filing, against
 * the committed store?
 *
 * Every ack it would KEEP is a filing where today's parse of the cached text
 * is worse than what the store holds. Each one is one of two things, and only
 * reading tells them apart: the cached text is a different READ from the one
 * the store came from (the rule's purpose — notably every OCR-served entry,
 * since the corpus is text-only), or the parser now deliberately REFUSES what
 * the store holds (the rule's risk, bounded by its expiry). Every protectable
 * menu it would let LAND is printed too, so a junk withdrawal can be seen to
 * pass. The corpus carries no PDF byte counts, so every decision here takes
 * the UNPROVEN path — the worst case for blocking a deliberate change.
 *
 * Usage: node scripts/keep-best-replay.mjs   (CORPUS_DIR=/tmp/wampo-corpus)
 *        SPECIMENS_ONLY=1 restricts to docs/defect-specimens.json + ACKS=a,b,...
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { loadPlans } from "./lib-schema.mjs";
import { parse4i } from "./lib-4i.mjs";
import { keepBestDecision, isProtectableMenu, menuShape } from "./lib-keepbest.mjs";

const DIR = process.env.CORPUS_DIR || "/tmp/wampo-corpus";
const shardOf = (a) => { let h = 0; for (const c of a) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 64; };
const store = {};
for (let i = 0; i < 64; i++) Object.assign(store, JSON.parse(readFileSync(`data/lineups/${String(i).padStart(2, "0")}.json`, "utf8")));
const status = JSON.parse(readFileSync("lineups-status.json", "utf8")).plans;
const P = loadPlans();
const byAck = P.byAck();
const trustByAck = new Map((JSON.parse(readFileSync("mtias.json", "utf8")).trusts || []).map((t) => [t.ack, t]));
/* same predicate as fetch-4i's isConfident */
const isConfident = (p) => !!(p && p.found && Array.isArray(p.funds)) && p.funds.length >= 3 && (p.ratio || 0) > 0.45 && (p.ratio || 0) < 1.6 &&
  (p.funds.length >= 5 || ((p.ratio || 0) > 0.7 && (p.ratio || 0) < 1.3)) && !p.stmt && !p.trustPtr;

let only = null;
if (process.env.SPECIMENS_ONLY) {
  only = new Set(JSON.parse(readFileSync("docs/defect-specimens.json", "utf8")).specimens.map((s) => s.ack));
  for (const a of (process.env.ACKS || "").split(",").filter(Boolean)) only.add(a);
}
const files = only ? [...only].map((a) => `${a}.txt`).filter((f) => existsSync(path.join(DIR, f))) : readdirSync(DIR).filter((f) => f.endsWith(".txt"));

let n = 0, storedConf = 0, protectable = 0, same = 0;
const keep = [], keepOcr = [], land = [];
for (const f of files) {
  const ack = f.replace(/\.txt$/, "");
  const row = byAck.get(ack), tr = row ? null : trustByAck.get(ack);
  if (!row && !tr) continue;
  const stored = store[ack];
  if (!stored || !stored.confident || !stored.funds || !stored.funds.length) continue;
  if (stored.fb) continue; // the corpus text is the newest filing; a fallback-served entry is a different document
  const assets = row ? (+P.get(row, "assetsEOY") || 0) : (+tr.assetsEOY || 0);
  if (!assets) continue;
  const sponsor = row ? String(P.get(row, "sponsorName") || "") : String(tr.name || "");
  const codes = row ? String(P.get(row, "codes") || "") : "";
  let p;
  try { p = parse4i(readFileSync(path.join(DIR, f), "utf8"), assets, sponsor, codes); } catch { continue; }
  n++; storedConf++;
  if (isProtectableMenu(stored)) protectable++;
  const fresh = { confident: isConfident(p), funds: p.found ? p.funds : [], coverageRatio: +(p.ratio || 0).toFixed(2), ...(p.found ? {} : { error: "no-section" }) };
  const d = keepBestDecision(ack, stored, status[ack], fresh);
  const tag = `${sponsor.trim().slice(0, 40)} [${ack}] stored ${stored.funds.length}r cov ${stored.coverageRatio}${stored.ocr ? " OCR" : ""} -> ${fresh.funds.length}r cov ${fresh.coverageRatio} ok=${fresh.confident}`;
  if (d && d.keep) (stored.ocr ? keepOcr : keep).push(`${tag} | ${d.why}\n      stored: ${stored.funds.slice(0, 4).map((x) => x.name).join(" ; ")}\n      fresh:  ${fresh.funds.slice(0, 4).map((x) => x.name).join(" ; ")}`);
  else if (!fresh.confident) land.push(`${tag} | stored shape ${JSON.stringify(menuShape(stored))}\n      stored: ${stored.funds.slice(0, 4).map((x) => x.name).join(" ; ")}`);
  else same++;
}
console.log(`keep-best replay over ${files.length} corpus texts: ${storedConf} with a confident stored entry, ${protectable} protectable`);
console.log(`  fresh parse acceptable (lands normally): ${same}`);
console.log(`  WOULD KEEP, stored entry text-read: ${keep.length}`);
for (const l of keep) console.log("    " + l);
console.log(`  WOULD KEEP, stored entry OCR-read (corpus has no OCR text): ${keepOcr.length}`);
for (const l of keepOcr.slice(0, Number(process.env.SHOW_OCR || 15))) console.log("    " + l);
console.log(`  confident -> not, LETS LAND (stored not a protectable menu): ${land.length}`);
for (const l of land.slice(0, Number(process.env.SHOW_LAND || 40))) console.log("    " + l);
