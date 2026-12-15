#!/usr/bin/env node
/* THE DIFFERENTIAL for the stated-Institutional correction (owner decision #3).
 *
 * Two renderers from ONE store, varying ONE file: HEAD's app.js against the
 * working tree's. Both load the same fund-er.js, sec-tickers.js and
 * fund-facts.js, so whatever the harness does oddly cancels. Every field the
 * page acts on is compared — tk, star, er (the estimate), erShown (what
 * prints), whether it is sourced, shownType, name — over every
 * published+served row, and ROW MEMBERSHIP is identical by construction
 * because the change touches no name (asserted below, not assumed).
 *
 * WHAT MUST BE TRUE, and the script fails if it is not:
 *   - every changed symbol is one of the seven read pairs, in that direction
 *   - no asterisk moves, no shown type moves, no name moves
 *   - no ESTIMATED fee survives on a corrected row
 *   - a row whose symbol did not change changes in nothing at all
 *
 * ONE SURFACE: build-seo-pages.mjs prints `Fund | Value` with no ticker and no
 * fee column, so the crawlable pages cannot show this — asserted below by
 * reading the generator rather than remembered.
 *
 * Run: node scripts/stated-class-diff.mjs [--ref HEAD] [--draw 40] [--seed 7]
 */
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { STATED_INST_FIX, STATED_X_FIX } from "./lib-disclose.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REF = arg("--ref", "HEAD");
/* --x: the Dodge & Cox Class X slice (2026-12-15). Its marker and its
 * narrowing are its own: the X correction fires only on a name carrying a
 * standalone X, which the Institutional narrowing below would skip entirely. */
const MODE_X = process.argv.includes("--x");
const MARKER = MODE_X ? "STATED_X_FIX" : "statedInstitutionalFix";
const NARROW = MODE_X ? /\bx\b/i : /inst|\bi\b|\|/i;
const tmp = mkdtempSync(path.join(os.tmpdir(), "statedcls-"));
const headApp = path.join(tmp, "app.js");
writeFileSync(headApp, execFileSync("git", ["show", `${REF}:app.js`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }));

/* A BEFORE THAT IS SECRETLY THE AFTER READS AS A CLEAN ZERO. */
if (readFileSync(headApp, "utf8").includes(MARKER))
  throw new Error(`control FAILED: ${REF}:app.js already carries the correction — pass --ref <the commit before it>`);
if (!readFileSync(path.join(ROOT, "app.js"), "utf8").includes(MARKER))
  throw new Error("control FAILED: the working tree's app.js does not carry the correction");
let threw = false;
try { buildRenderer({ appjs: path.join(tmp, "no-such-file.js") }); } catch { threw = true; }
if (!threw) throw new Error("control FAILED: buildRenderer accepted a missing app.js path");

/* the crawlable surface really has no ticker or fee column */
const seo = readFileSync(path.join(ROOT, "scripts/build-seo-pages.mjs"), "utf8");
if (/fund-er|lookupTicker|fundTickerInfo/.test(seo))
  throw new Error("control FAILED: build-seo-pages.mjs now reads a resolver — the crawlable pages are a SECOND surface and need their own differential");

const BEFORE = buildRenderer({ appjs: headApp });
const AFTER = buildRenderer({ appjs: path.join(ROOT, "app.js") });
const d = loadPlans();
for (const R of [BEFORE, AFTER]) R.setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));
const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const members = new Map();
for (const row of d.rows) {
  const p = { ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"),
    ein: d.get(row, "ein"), pn: d.get(row, "pn"),
    participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0,
    sponsorName: String(d.get(row, "sponsorName") || "").trim(), ticker: d.get(row, "ticker") };
  const s = servedLineup(p, lidx);
  if (!s.ack) continue;
  if (!members.has(s.ack)) members.set(s.ack, []);
  members.get(s.ack).push(p);
}

const cell = (r) => !r ? null : { tk: r.tk || null, star: !!r.star, er: r.er == null ? null : r.er,
  erShown: r.erShown == null ? null : r.erShown, sourced: !!r.erSourced, ytd: !!r.ytdSourced,
  ret: !!r.retSourced, type: r.shownType || "", name: r.name || "", band: !!r.band };
const CACHE = new Map();
const CHANGED = [];
const otherDiff = [];
let rows = 0, same = 0, memb = 0, skipped = 0;
for (const sh of readdirSync(`${ROOT}/data/lineups`).sort()) {
  if (!sh.endsWith(".json")) continue;
  const shard = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(shard)) {
    const mem = members.get(ack);
    if (!mem || !e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const lead = mem[0];
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
    const ppl = mem.reduce((a, m) => a + m.participants, 0);
    for (const raw of e.funds) {
      const nameRaw = String(raw.name || "");
      /* NARROWED BY CONSTRUCTION, not by sampling. `classFixed` is non-null
       * only when shareClassToken(cleaned name) is "inst", which needs an
       * institutional word, a class letter I, or the trailing column bar that
       * cleaning repairs INTO an I. A row with none of the three renders
       * through expressions that are textually identical on both sides. */
      rows++;
      if (!NARROW.test(nameRaw)) { skipped++; continue; }
      const fB = { ...raw, nameRaw, name: BEFORE.clean(nameRaw) };
      const fA = { ...raw, nameRaw, name: AFTER.clean(nameRaw) };
      if (fB.name !== fA.name) memb++;
      const stockish = /company stock|employer (security|stock)/i.test(String(raw.type || "") + " " + fB.name);
      const ck = [raw.iss || "", nameRaw, raw.type || "", raw.ftk || "", raw.stk || "", raw.tk || "", raw.cit ? 1 : 0, stockish ? lead.sponsorName : ""].join("\u0000");
      let v = CACHE.get(ck);
      if (v === undefined) {
        const b = cell(BEFORE.renderRow(lead, fB, "menu", total));
        const a = cell(AFTER.renderRow(lead, fA, "menu", total));
        v = { b, a, diff: JSON.stringify(b) !== JSON.stringify(a) };
        CACHE.set(ck, v);
      }
      if (!v.diff) { same++; continue; }
      const rec = { ack, sponsor: lead.sponsorName, ppl, nameRaw, type: String(raw.type || ""), iss: String(raw.iss || ""), value: +raw.value || 0, b: v.b, a: v.a };
      const pairOk = v.b && v.a && v.b.tk && v.a.tk && (STATED_INST_FIX[String(v.b.tk).toUpperCase()] === v.a.tk || STATED_X_FIX[String(v.b.tk).toUpperCase()] === v.a.tk);
      if (pairOk) CHANGED.push(rec); else otherDiff.push(rec);
    }
  }
}

const readers = (list) => { const s = new Map(); for (const r of list) s.set(r.ack, r.ppl); return [...s.values()].reduce((a, b) => a + b, 0); };
const plans = (list) => new Set(list.map((r) => r.ack)).size;
console.log(`walked ${rows.toLocaleString()} published+served rows; ${skipped.toLocaleString()} cannot be reached by construction, ${(rows - skipped).toLocaleString()} rendered through both sides (${CACHE.size.toLocaleString()} distinct); ${same.toLocaleString()} identical on every field`);
console.log(`names cleaned differently by the two sides: ${memb} (must be 0 — the change touches no name)`);

let fail = 0;
if (memb) fail++;
if (otherDiff.length) {
  fail++;
  console.log(`\n*** ${otherDiff.length} rows differ OUTSIDE the seven pairs — the change reaches something it must not ***`);
  for (const r of otherDiff.slice(0, 15)) console.log(`   ${r.nameRaw.slice(0, 50)}  ${JSON.stringify(r.b)} -> ${JSON.stringify(r.a)}`);
}
const starMoved = CHANGED.filter((r) => r.b.star !== r.a.star).length;
const typeMoved = CHANGED.filter((r) => r.b.type !== r.a.type).length;
const nameMoved = CHANGED.filter((r) => r.b.name !== r.a.name).length;
const estSurvives = CHANGED.filter((r) => r.a.erShown != null && !r.a.sourced).length;
if (starMoved || typeMoved || nameMoved || estSurvives) fail++;

const hadFee = CHANGED.filter((r) => r.b.erShown != null);
const blank = CHANGED.filter((r) => r.b.erShown != null && r.a.erShown == null);
const nowSourced = CHANGED.filter((r) => r.a.sourced);
const gainedFee = CHANGED.filter((r) => r.b.erShown == null && r.a.erShown != null);
const srcMoved = nowSourced.filter((r) => r.b.erShown != null && r.b.erShown !== r.a.erShown);
console.log(`\n=== SYMBOL CORRECTED: ${CHANGED.length.toLocaleString()} rows / ${plans(CHANGED).toLocaleString()} plans / ${readers(CHANGED).toLocaleString()} readers / $${Math.round(CHANGED.reduce((a, r) => a + r.value, 0)).toLocaleString()} ===`);
const byPair = new Map();
for (const r of CHANGED) { const k = `${r.b.tk} -> ${r.a.tk}`; byPair.set(k, (byPair.get(k) || 0) + 1); }
for (const [k, n] of [...byPair].sort((a, b) => b[1] - a[1])) console.log(`   ${k}  ${n}`);
console.log(`  asterisks moved ${starMoved}   shown types moved ${typeMoved}   names moved ${nameMoved}   (each must be 0)`);
console.log(`\n=== THE FEE CELL on those rows ===`);
console.log(`  published a fee before: ${hadFee.length.toLocaleString()} rows / ${readers(hadFee).toLocaleString()} readers`);
console.log(`  -> BLANK now (estimate withdrawn, corrected symbol not sourced): ${blank.length.toLocaleString()} rows / ${readers(blank).toLocaleString()} readers`);
console.log(`  -> the corrected symbol's own SOURCED fee now prints: ${nowSourced.length.toLocaleString()} rows / ${readers(nowSourced).toLocaleString()} readers`);
console.log(`       of which the printed number moved: ${srcMoved.length.toLocaleString()};  fee where there was none: ${gainedFee.length.toLocaleString()} rows / ${readers(gainedFee).toLocaleString()} readers`);
console.log(`  an ESTIMATE surviving on a corrected row: ${estSurvives} (must be 0)`);
const mv = new Map();
for (const r of nowSourced) { const k = `${r.a.tk}: ${r.b.erShown == null ? "—" : r.b.erShown} -> ${r.a.erShown}`; mv.set(k, (mv.get(k) || 0) + 1); }
for (const [k, n] of [...mv].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`     ${String(n).padStart(4)}x ${k}`);
console.log(`  YTD cell: had ${CHANGED.filter((r) => r.b.ytd).length}, has ${CHANGED.filter((r) => r.a.ytd).length};  trailing curve: had ${CHANGED.filter((r) => r.b.ret).length}, has ${CHANGED.filter((r) => r.a.ret).length}`);

/* ---- THE SEEDED UNIFORM DRAW, to be READ, each row's filed TYPE printed ---- */
let seed = Number(arg("--seed", "7"));
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const N = Math.min(Number(arg("--draw", "40")), CHANGED.length);
const pool = CHANGED.slice();
console.log(`\n=== SEEDED UNIFORM DRAW of ${N} corrected rows (seed ${arg("--seed", "7")}) — read each ===`);
for (let i = 0; i < N; i++) {
  const j = i + Math.floor(rnd() * (pool.length - i)); [pool[i], pool[j]] = [pool[j], pool[i]];
  const r = pool[i];
  console.log(`  ${r.b.tk}->${r.a.tk}  fee ${r.b.erShown == null ? "—" : r.b.erShown} -> ${r.a.erShown == null ? "—" : r.a.erShown + (r.a.sourced ? "✓" : "")}  type="${r.type}"  iss="${r.iss.slice(0, 22)}"  ${r.nameRaw}`);
}
const out = arg("--json", null);
if (out) writeFileSync(out, JSON.stringify({ changed: CHANGED, other: otherDiff }, null, 1));
if (fail) { console.log(`\nstated-class-diff: FAILED ${fail} invariant(s)`); process.exit(1); }
console.log(`\nstated-class-diff: ok — every change is one of the seven read pairs and nothing else moved`);
