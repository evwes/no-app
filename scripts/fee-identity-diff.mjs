#!/usr/bin/env node
/* THE DIFFERENTIAL for "no fee estimate without exact identity" (owner-approved
 * build, 2026-12-22).
 *
 * Two renderers from ONE store, varying ONE file: <ref>'s app.js against the
 * working tree's. Both load the same fund-er.js, sec-tickers.js and
 * fund-facts.js, so whatever the harness does oddly cancels. Every field the
 * page acts on is compared over every published+served row (the serving
 * condition is `servedLineup`, the publish gate `confident`), and ROW
 * MEMBERSHIP is identical by construction because the change touches no name —
 * asserted below, not assumed.
 *
 * WHAT MUST BE TRUE, and the script exits 1 if it is not:
 *   - every changed row is EST -> BLANK: before it printed an unsourced
 *     estimate, after it prints nothing and carries `estWithheld`
 *   - on those rows tk, star, sourced, ytd, curve, band, type and name are
 *     byte-identical
 *   - every row that KEEPS an estimate has an exact (non-asterisked) symbol
 *   - a row that did not lose its estimate changes in nothing at all
 *   - no sourced figure moves
 *
 * THE CARD. `filedAvgER` (the "Avg expense ratio est." stat) is sliced from
 * each side's app.js and evaluated over every plan's served menu, so a plan
 * whose card moves or disappears is counted rather than argued.
 *
 * ONE SURFACE: build-seo-pages.mjs prints `Fund | Value` with no fee column —
 * asserted below by reading the generator.
 *
 * Run: node scripts/fee-identity-diff.mjs [--ref HEAD] [--draw 40] [--seed 7] [--json out.json]
 */
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { buildRenderer, composeSource } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REF = arg("--ref", "HEAD");
const ONLY = arg("--ack", null);   // one served ack, for a quick read; the full run omits it
const MARKER = "estIdentityExact";
const tmp = mkdtempSync(path.join(os.tmpdir(), "feeident-"));
const headApp = path.join(tmp, "app.js");
writeFileSync(headApp, execFileSync("git", ["show", `${REF}:app.js`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }));

/* A BEFORE THAT IS SECRETLY THE AFTER READS AS A CLEAN ZERO. */
if (readFileSync(headApp, "utf8").includes(MARKER))
  throw new Error(`control FAILED: ${REF}:app.js already carries the gate — pass --ref <the commit before it>`);
if (!readFileSync(path.join(ROOT, "app.js"), "utf8").includes(MARKER))
  throw new Error("control FAILED: the working tree's app.js does not carry the gate");
let threw = false;
try { buildRenderer({ appjs: path.join(tmp, "no-such-file.js") }); } catch { threw = true; }
if (!threw) throw new Error("control FAILED: buildRenderer accepted a missing app.js path");

const seo = readFileSync(path.join(ROOT, "scripts/build-seo-pages.mjs"), "utf8");
if (/fund-er|fundER|lookupTicker|fundTickerInfo|FUND_FACTS/.test(seo))
  throw new Error("control FAILED: build-seo-pages.mjs now reads a fee or ticker resolver — the crawlable pages are a SECOND fee surface and need their own differential");

/* the card, sliced verbatim from each side and evaluated beside the prologue */
function cardFn(appjs) {
  const app = readFileSync(appjs, "utf8");
  const a = app.indexOf("  function filedAvgER(plan) {");
  const b = app.indexOf("  function curatedAvgER(plan) {", a);
  if (a < 0 || b < 0) throw new Error("card slice not found in " + appjs);
  const { src } = composeSource({ appjs });
  const tail = src.lastIndexOf("})();");
  const full = src.slice(0, tail) + app.slice(a, b) + "\n  globalThis.__filedAvgER = filedAvgER;\n" + src.slice(tail);
  const ctx = { console }; vm.createContext(ctx);
  vm.runInContext(full, ctx, { filename: "card:" + appjs });
  return ctx.__filedAvgER;
}
const CARD_B = cardFn(headApp);
const CARD_A = cardFn(path.join(ROOT, "app.js"));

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
  ret: !!r.retSourced, type: r.shownType || "", name: r.name || "", band: !!r.band,
  withheld: !!r.estWithheld, conflict: !!r.symbolClassConflict };
const strip = (c) => { if (!c) return c; const { erShown, withheld, conflict, ...rest } = c; return rest; };
const isEst = (c) => c && c.erShown != null && !c.sourced;
const CACHE = new Map();
const WITHDRAWN = [], KEPT = [], other = [];
let rows = 0, same = 0, memb = 0;
const card = { plans: 0, gone: 0, moved: 0, same: 0, appeared: 0, goneReaders: 0, movedReaders: 0, examples: [] };
for (const sh of readdirSync(`${ROOT}/data/lineups`).sort()) {
  if (!sh.endsWith(".json")) continue;
  const shard = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(shard)) {
    if (ONLY && ack !== ONLY) continue;
    const mem = members.get(ack);
    if (!mem || !e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const lead = mem[0];
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
    const ppl = mem.reduce((a, m) => a + m.participants, 0);
    const cardFunds = [];
    for (const raw of e.funds) {
      const nameRaw = String(raw.name || "");
      rows++;
      const fB = { ...raw, nameRaw, name: BEFORE.clean(nameRaw) };
      const fA = { ...raw, nameRaw, name: AFTER.clean(nameRaw) };
      if (fB.name !== fA.name) memb++;
      cardFunds.push({ ...fA, value: +raw.value || 0 });
      const stockish = /company stock|employer (security|stock)/i.test(String(raw.type || "") + " " + fB.name);
      const ck = [raw.iss || "", nameRaw, raw.type || "", raw.ftk || "", raw.stk || "", raw.tk || "", raw.cit ? 1 : 0,
        raw.sdc || "", raw.sdName || "", raw.sdCode || "", stockish ? lead.sponsorName + "\u0000" + (lead.ticker || "") : ""].join("\u0000");
      let v = CACHE.get(ck);
      if (v === undefined) {
        const b = cell(BEFORE.renderRow(lead, fB, "menu", total));
        const a = cell(AFTER.renderRow(lead, fA, "menu", total));
        v = { b, a, diff: JSON.stringify(strip(b)) !== JSON.stringify(strip(a)) || (b && a && b.erShown !== a.erShown) };
        CACHE.set(ck, v);
      }
      const rec = () => ({ ack, sponsor: lead.sponsorName, ppl, nameRaw, type: String(raw.type || ""), iss: String(raw.iss || ""), value: +raw.value || 0, b: v.b, a: v.a });
      if (!v.diff) { same++; if (isEst(v.a)) KEPT.push(rec()); continue; }
      const shapeOk = isEst(v.b) && v.a && v.a.erShown == null && v.a.withheld
        && JSON.stringify(strip(v.b)) === JSON.stringify(strip(v.a));
      (shapeOk ? WITHDRAWN : other).push(rec());
    }
    /* the card, both sides, over the same funds the table renders */
    const pB = { filedLineup: { funds: cardFunds } }, pA = { filedLineup: { funds: cardFunds } };
    const cb = CARD_B(pB), ca = CARD_A(pA);
    if (ONLY) console.log("card before", JSON.stringify(cb), "after", JSON.stringify(ca));
    card.plans++;
    if (!cb && !ca) card.same++;
    else if (cb && !ca) { card.gone++; card.goneReaders += ppl; if (card.examples.length < 12) card.examples.push(`${lead.sponsorName}: ${cb.er.toFixed(2)}% (${cb.matched}/${cb.of}) -> —`); }
    else if (!cb && ca) card.appeared++;
    else if (Math.abs(cb.er - ca.er) > 0.005 || cb.matched !== ca.matched) { card.moved++; card.movedReaders += ppl; if (card.examples.length < 12) card.examples.push(`${lead.sponsorName}: ${cb.er.toFixed(2)}% (${cb.matched}/${cb.of}) -> ${ca.er.toFixed(2)}% (${ca.matched}/${ca.of})`); }
    else card.same++;
  }
}

const readers = (list) => { const s = new Map(); for (const r of list) s.set(r.ack, r.ppl); return [...s.values()].reduce((a, b) => a + b, 0); };
const plans = (list) => new Set(list.map((r) => r.ack)).size;
const usd = (list) => list.reduce((a, r) => a + r.value, 0);
const line = (L) => `${L.length.toLocaleString()} rows / ${plans(L).toLocaleString()} plans / ${readers(L).toLocaleString()} readers / $${Math.round(usd(L)).toLocaleString()}`;
console.log(`walked ${rows.toLocaleString()} published+served rows (${CACHE.size.toLocaleString()} distinct); ${same.toLocaleString()} identical on every field`);
console.log(`names cleaned differently by the two sides: ${memb} (must be 0 — the change touches no name)`);

let fail = 0;
if (memb) fail++;
if (other.length) {
  fail++;
  console.log(`\n*** ${other.length} rows changed in a way that is NOT est -> blank ***`);
  for (const r of other.slice(0, 20)) console.log(`   ${r.nameRaw.slice(0, 50)}  ${JSON.stringify(r.b)} -> ${JSON.stringify(r.a)}`);
}
const keptBad = KEPT.filter((r) => !r.a.tk || r.a.star || r.a.conflict);
if (keptBad.length) { fail++; console.log(`\n*** ${keptBad.length} rows KEEP an estimate without an exact symbol ***`); }
if (card.appeared) { fail++; console.log(`\n*** ${card.appeared} plans GAIN an average-ER card — the gate can only remove ***`); }

const byWhy = new Map();
for (const r of WITHDRAWN) {
  const t = r.type.toLowerCase();
  const k = r.a.conflict ? "exact symbol, filed class contradicts it"
    : r.a.star ? "asterisked comparable"
    : !t ? "no symbol, type blank" : /mutual|registered/.test(t) ? "no symbol, typed mutual fund"
    : /collective|pooled|separate|common/.test(t) ? "no symbol, typed pooled / trust"
    : /cash|money/.test(t) ? "no symbol, typed cash / money market"
    : /stable|gic|guarant/.test(t) ? "no symbol, typed stable value" : "no symbol, typed " + r.type;
  if (!byWhy.has(k)) byWhy.set(k, []);
  byWhy.get(k).push(r);
}
console.log(`\n=== EST -> BLANK (withdrawn): ${line(WITHDRAWN)} ===`);
for (const [k, L] of [...byWhy].sort((a, b) => b[1].length - a[1].length)) console.log(`   ${k.padEnd(44)} ${line(L)}`);
const at35 = WITHDRAWN.filter((r) => r.b.erShown === 0.35);
console.log(`   of which exactly 0.35 (the generic guarantee / stable-value figure): ${line(at35)}`);
console.log(`\n=== EST KEPT (exact symbol, no sourced figure): ${line(KEPT)} ===`);
const kt = new Map(); for (const r of KEPT) kt.set(r.a.tk, (kt.get(r.a.tk) || 0) + 1);
console.log("   " + [...kt].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([t, n]) => `${t}×${n}`).join(" "));
console.log(`\n=== AVERAGE-ER CARD over ${card.plans.toLocaleString()} served plans ===`);
console.log(`   disappears: ${card.gone.toLocaleString()} plans / ${card.goneReaders.toLocaleString()} readers;  moves: ${card.moved.toLocaleString()} plans / ${card.movedReaders.toLocaleString()} readers;  unchanged: ${card.same.toLocaleString()};  appears: ${card.appeared} (must be 0)`);
for (const x of card.examples) console.log("     " + x);

/* ---- THE SEEDED UNIFORM DRAW, to be READ, each row's filed TYPE printed ---- */
let seed = Number(arg("--seed", "7"));
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const draw = (pool0, n, title) => {
  const pool = pool0.slice(); const N = Math.min(n, pool.length);
  console.log(`\n=== SEEDED UNIFORM DRAW of ${N} ${title} (seed ${arg("--seed", "7")}) — read each ===`);
  for (let i = 0; i < N; i++) {
    const j = i + Math.floor(rnd() * (pool.length - i)); [pool[i], pool[j]] = [pool[j], pool[i]];
    const r = pool[i];
    console.log(`  ${String(r.b.erShown).padStart(5)} -> ${r.a.erShown == null ? "—" : r.a.erShown}  tk=${r.a.tk || "-"}${r.a.star ? "*" : ""}${r.a.conflict ? " CONFLICT" : ""}  type="${r.type}"  iss="${r.iss.slice(0, 24)}"  ${r.nameRaw}  [${r.sponsor.slice(0, 28)}, ${r.ppl}]`);
  }
};
draw(WITHDRAWN, Number(arg("--draw", "40")), "WITHDRAWN rows");
draw(KEPT, 15, "KEPT rows");
const out = arg("--json", null);
if (out) writeFileSync(out, JSON.stringify({ withdrawn: WITHDRAWN, kept: KEPT, other }, null, 0));
if (fail) { console.log(`\nfee-identity-diff: FAILED ${fail} invariant(s)`); process.exit(1); }
console.log(`\nfee-identity-diff: ok — every change is est -> blank, every kept estimate has an exact symbol, and nothing else moved`);
