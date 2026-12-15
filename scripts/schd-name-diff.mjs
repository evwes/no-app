#!/usr/bin/env node
/* THE SCHEDULE D ROW-NAME JOIN, through both renderers (2026-12-15).
 *
 * Stamps every published+served row exactly as merge will (`schdNameFor` over
 * the filing's own Schedule D C/P lines, read here from the DOL extracts
 * because data/schd is a prep artifact), then renders each row with HEAD's
 * app.js and the working tree's. Reports every row whose NAME, TYPE, TICKER
 * or FEE moved, and fails if anything but name/type moved.
 *
 * Run: node scripts/schd-name-diff.mjs <schd-csv-dir...>
 */
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { schdNameFor } from "./lib-disclose.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirs = process.argv.slice(2);
if (!dirs.length) throw new Error("usage: schd-name-diff.mjs <dir-with-F_SCH_D_PART1-csv> ...");
const parse = (s) => { const o = []; let c = "", q = false; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ",") { o.push(c); c = ""; } else c += ch; } o.push(c); return o; };
const SD = new Map();
for (const d of dirs) {
  const f = readdirSync(d).find((x) => /\.csv$/i.test(x) && !/layout/i.test(x));
  const L = readFileSync(path.join(d, f), "utf8").split(/\r?\n/); const H = parse(L[0]);
  const ia = H.indexOf("ACK_ID"), inm = H.indexOf("DFE_P1_ENTITY_NAME"), ic = H.indexOf("DFE_P1_ENTITY_CODE"), iv = H.indexOf("DFE_P1_PLAN_INT_EOY_AMT");
  for (let i = 1; i < L.length; i++) { if (!L[i]) continue; const r = parse(L[i]); const code = (r[ic] || "").trim().toUpperCase();
    if (code !== "C" && code !== "P") continue; const nm = String(r[inm] || "").replace(/\s+/g, " ").trim(); if (!nm) continue;
    if (!SD.has(r[ia])) SD.set(r[ia], []); const a = SD.get(r[ia]); if (a.length < 80) a.push([Math.round(+String(r[iv]).replace(/[^0-9.-]/g, "") || 0), nm, code]); }
}
if (SD.size < 50000) throw new Error(`only ${SD.size} filings read from Schedule D — a failed read`);

const tmp = mkdtempSync(path.join(os.tmpdir(), "schdname-"));
const headApp = path.join(tmp, "app.js");
writeFileSync(headApp, execFileSync("git", ["show", "HEAD:app.js"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }));
if (readFileSync(headApp, "utf8").includes("sdNamed")) throw new Error("control FAILED: HEAD's app.js already carries the join");
if (!readFileSync(path.join(ROOT, "app.js"), "utf8").includes("sdNamed")) throw new Error("control FAILED: the working tree's app.js lacks the join");
const B = buildRenderer({ appjs: headApp }), A = buildRenderer({ appjs: path.join(ROOT, "app.js") });
const d = loadPlans();
const sp = d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") }));
B.setPlans(sp); A.setPlans(sp);
const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const mem = new Map();
for (const row of d.rows) { const p = { ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"), participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0, sponsorName: String(d.get(row, "sponsorName") || ""), ticker: d.get(row, "ticker") };
  const s = servedLineup(p, lidx); if (!s.ack) continue; if (!mem.has(s.ack)) mem.set(s.ack, []); mem.get(s.ack).push(p); }
let stamped = 0, named = 0, other = 0; const acks = {}; const ex = [], bad = [];
for (const sh of readdirSync(`${ROOT}/data/lineups`).sort()) {
  if (!sh.endsWith(".json")) continue;
  const S = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(S)) {
    const m = mem.get(ack); const sd = SD.get(ack); if (!m || !e.confident || !e.funds || !sd) continue;
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0); const ppl = m.reduce((a, x) => a + x.participants, 0);
    for (const raw of e.funds) {
      const j = schdNameFor(raw, e.funds, sd); if (!j) continue; stamped++;
      const f0 = { ...raw, nameRaw: raw.name, name: B.clean(raw.name) };
      const f1 = { ...raw, sdName: j.name, sdCode: j.code, nameRaw: raw.name, name: A.clean(raw.name) };
      const b = B.renderRow(m[0], f0, "menu", total), a = A.renderRow(m[0], f1, "menu", total);
      if (!b || !a) continue;
      const moved = ["tk", "star", "er", "erShown"].filter((k) => String(b[k]) !== String(a[k]));
      if (moved.length) { other++; if (bad.length < 10) bad.push(`${moved.join(",")} moved on "${raw.name}"`); continue; }
      if (a.name === b.name && a.shownType === b.shownType && !(a.sdNamed)) continue;
      named++; acks[ack] = ppl;
      if (ex.length < 40) ex.push(`${String(b.shownType).slice(0, 22).padEnd(22)} "${String(raw.name).slice(0, 44)}"  ->  "${j.name}" [${j.code}]  $${Math.round(+raw.value).toLocaleString()}`);
    }
  }
}
console.log(`stamped ${stamped} rows; the page now NAMES ${named} rows on ${Object.keys(acks).length} menus / ${Object.values(acks).reduce((a, b) => a + b, 0).toLocaleString()} readers`);
for (const x of ex) console.log("  " + x);
if (other) { console.log(`FAIL: ticker or fee moved on ${other} rows`); for (const x of bad) console.log("  " + x); process.exit(1); }
console.log("schd-name-diff: ok — only names and types moved");
