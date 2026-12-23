#!/usr/bin/env node
/* wampo — THE DIFFERENTIAL for the merge-time ticker decision (2026-12-22,
 * scripts/lib-ticker-decision.mjs).
 *
 * BEFORE = HEAD's app.js over the committed store, AFTER = the working tree's
 * app.js over the SAME rows with `tkd` added by the decider the merge runs.
 * Everything else is held fixed: one fund-er.js, one sec-tickers.js, one
 * fund-facts.js, one store. Both through the page's own renderRow
 * (scripts/apppath.mjs), tab "menu", over every published+served row, the
 * sourced-figure override applied as app.js applies it.
 *
 * Compared per row: membership, symbol, asterisk, fee and its provenance
 * (none / est / sourced), YTD, shown type. Readers = distinct participants of
 * the plans that SEE the row (a master-trust row through its member plans).
 *
 * CONTROLS, each able to fail:
 *   - a BEFORE pointed at a missing app.js must THROW (a before that is
 *     silently the after reads as a clean zero);
 *   - AFTER rendered WITHOUT `tkd` must equal BEFORE on every row (the
 *     fallback is today's page, by construction — asserted, not argued);
 *   - the motivating rows must be present and must move as pinned.
 *
 * THE SECOND SURFACE: build-seo-pages.mjs prints `Fund | Value` with no ticker
 * and no fee; asserted below (it must not read a resolver or `tkd`).
 *
 * ALSO MEASURED: how much of the OLD chain stays live — rows whose published
 * symbol still comes from the fallback — and which sec-tickers.js keys a
 * decision makes dead (every published row on that key is decided).
 *
 * Usage: node scripts/ticker-decision-diff.mjs [--json out.json] [--draw N]
 */
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { pageDecider, formatDecision } from "./lib-ticker-decision.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DRAW = +arg("--draw", 40);
const tmp = mkdtempSync(path.join(os.tmpdir(), "tkd-diff-"));
const headApp = path.join(tmp, "app.js");
/* `--base <ref>`: the page BEFORE the change (default HEAD; once the change is
 * committed, pass the branch it is measured against). */
const BASE = arg("--base", "HEAD");
writeFileSync(headApp, execFileSync("git", ["show", `${BASE}:app.js`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }));
const workApp = path.join(ROOT, "app.js");
if (readFileSync(headApp, "utf8") === readFileSync(workApp, "utf8"))
  throw new Error("control FAILED: the BASE app.js equals the working tree's — this differential would read a clean zero");

let threw = false;
try { buildRenderer({ appjs: path.join(tmp, "no-such-app.js") }); } catch { threw = true; }
if (!threw) throw new Error("control FAILED: buildRenderer accepted a missing app.js path");

const BEFORE = buildRenderer({ appjs: headApp });
const AFTER = buildRenderer({ appjs: workApp });
const NOSEC = buildRenderer({ appjs: headApp, secTickers: false });   // which rows lean on sec-tickers.js
const decide = await pageDecider();

const seo = readFileSync(path.join(ROOT, "scripts/build-seo-pages.mjs"), "utf8");
if (/fund-er|lookupTicker|fundTickerInfo|\btkd\b|\bstk\b|\bftk\b/.test(seo))
  throw new Error("control FAILED: build-seo-pages.mjs now reads a resolver or a stored ticker — it is a SECOND surface and needs its own differential");

/* the sourced table exactly as the page holds it (the generated asset) */
const ffCtx = {}; vm.createContext(ffCtx);
vm.runInContext(readFileSync(path.join(ROOT, "fund-facts.js"), "utf8") + "\nglobalThis.__ff = FUND_FACTS;", ffCtx);
const FF = ffCtx.__ff;
if (!FF || !FF.FXAIX) throw new Error("control FAILED: fund-facts.js did not yield FUND_FACTS with FXAIX");
const secCtx = {}; vm.createContext(secCtx);
vm.runInContext(readFileSync(path.join(ROOT, "sec-tickers.js"), "utf8") + "\nglobalThis.__s = [SEC_TICKERS, typeof SEC_COMPARABLES === 'object' ? SEC_COMPARABLES : {}];", secCtx);
const [SEC_T, SEC_C] = secCtx.__s;

const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const d = loadPlans();
const planRows = d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") }));
for (const R of [BEFORE, AFTER, NOSEC]) R.setPlans(planRows);
const members = new Map(); const ppl = new Map();
for (const row of d.rows) {
  const p = { ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"), ein: d.get(row, "ein"), pn: d.get(row, "pn"),
    participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0,
    sponsorName: String(d.get(row, "sponsorName") || "").trim(), ticker: d.get(row, "ticker") };
  ppl.set(`${p.ein}|${p.pn}`, p.participants);
  const s = servedLineup(p, lidx);
  if (!s.ack) continue;
  if (!members.has(s.ack)) members.set(s.ack, []);
  members.get(s.ack).push(p);
}

const shown = (r) => {
  if (!r) return null;
  return { tk: r.tk ? String(r.tk) : "", star: !!r.star, er: r.erShown != null ? +r.erShown : null,
    erSrc: r.erShown == null ? "none" : r.erSourced ? "sourced" : "est",
    ytd: r.ytdSourced ? r.ytdSourced.ytd : null, type: r.shownType || "" };
};
const same = (a, b) => (!a && !b) || (a && b && a.tk === b.tk && a.star === b.star && a.er === b.er && a.erSrc === b.erSrc && a.ytd === b.ytd && a.type === b.type);
const fmt = (s) => s ? `${s.tk || "—"}${s.star ? "*" : ""} ${s.er == null ? "—" : s.er + (s.erSrc === "sourced" ? "✓" : "e")}` : "(no row)";

/* PARTS: `--part i/n` walks shards where shardIndex % n === i and writes its
 * raw state to `--state FILE`; `--combine F1 F2 …` merges states and reports.
 * `--tkd-dir DIR` reads each row's `tkd` from a decided copy of the store
 * (row-aligned with data/lineups, written by the same decider) instead of
 * deciding again. Default: one process, decide inline, report. */
const [PI, PN] = String(arg("--part", "0/1")).split("/").map(Number);
const TKD_DIR = arg("--tkd-dir", null);
const COMBINE = process.argv.includes("--combine") ? process.argv.slice(process.argv.indexOf("--combine") + 1).filter((x) => !x.startsWith("--")) : null;

const st = { cat: {}, rows: 0, membB: 0, membA: 0, fallbackMismatch: 0, decidedRows: 0, liveFallbackTk: 0, liveFallbackRows: 0,
  secKeyRows: {}, draw: [], pins: {}, renders: 0, decisions: 0 };
const bump = (k, ctx) => {
  const C = st.cat[k] || (st.cat[k] = { rows: 0, plans: {}, value: 0, groups: {} });
  C.rows++; C.value += ctx.value;
  for (const q of ctx.mem) C.plans[`${q.ein}|${q.pn}`] = 1;
  const g = `${ctx.b ? fmt(ctx.b) : "-"} -> ${ctx.a ? fmt(ctx.a) : "-"}  ${JSON.stringify(ctx.name)}${ctx.iss ? ` [${ctx.iss}]` : ""} {${ctx.tkd}}`;
  C.groups[g] = (C.groups[g] || 0) + 1;
};
const PIN_NAMES = new Set(["Fidelity Contrafund Class K", "Vanguard 500 Index Fund Investor Shares", "FID GOVT MMKT K6", "MFS Value R3", "Vanguard 500 Index Inv", "Fidelity Blue Chip Growth K6", "FIDELITY LOW PRICED STK FND K6"]);

if (!COMBINE) {
  const rcache = new Map(), dcache = new Map();
  const shards = readdirSync(`${ROOT}/data/lineups`).filter((x) => x.endsWith(".json")).sort();
  shards.forEach((sh, si) => {
    if (si % PN !== PI) return;
    const shard = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
    const tshard = TKD_DIR ? JSON.parse(readFileSync(`${TKD_DIR}/${sh}`, "utf8")) : null;
    process.stderr.write(`${sh} rows=${st.rows} renders=${rcache.size} ${new Date().toISOString().slice(11, 19)}\n`);
    for (const [ack, e] of Object.entries(shard)) {
      const mem = members.get(ack);
      if (!mem || !e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
      const tfunds = tshard ? tshard[ack].funds : null;
      if (tfunds && tfunds.length !== e.funds.length) throw new Error(`--tkd-dir is not row-aligned with data/lineups at ${ack}`);
      const lead = mem[0];
      const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
      e.funds.forEach((raw0, j) => {
        st.rows++;
        let tkd, raw = raw0;
        if (tfunds) {
          if (tfunds[j].name !== raw0.name) throw new Error(`--tkd-dir row ${j} of ${ack} names a different fund`);
          /* the decided copy is the WHOLE row as the next merge writes it
           * (stk/ftk recomputed by today's matcher), so BOTH sides read it:
           * BEFORE = that merge without the decision, AFTER = with it. */
          raw = tfunds[j];
          tkd = raw.tkd || null;
        } else {
          const dk = JSON.stringify([raw.name, raw.iss, raw.type, raw.ftk, raw.series, raw.fullName]);
          tkd = dcache.get(dk);
          if (tkd === undefined) { tkd = formatDecision(decide(raw)); dcache.set(dk, tkd); }
        }
        const { value: _v, tkd: _t, ...rest } = raw;
        const ck = JSON.stringify([rest, (+raw.value || 0) >= 10000, lead.sponsorName, lead.ticker, tkd]);
        let res = rcache.get(ck);
        if (!res) {
          const nameRaw = String(raw.name || "");
          const mk = (R, withTkd) => { const f = { ...raw, nameRaw, name: R.clean(nameRaw) }; delete f.tkd; if (withTkd && tkd) f.tkd = tkd; return R.renderRow(lead, f, "menu", total); };
          res = { b: shown(mk(BEFORE, false)), a: shown(mk(AFTER, true)), a0: shown(mk(AFTER, false)), n: shown(mk(NOSEC, false)) };
          rcache.set(ck, res);
        }
        const { b, a, a0, n } = res;
        if (b) st.membB++;
        if (a) st.membA++;
        if (!same(b, a0)) { st.fallbackMismatch++; if (st.fallbackMismatch <= 5) console.log(`FALLBACK MISMATCH ${fmt(b)} vs ${fmt(a0)} ${JSON.stringify(raw.name)}`); }
        if (tkd) st.decidedRows++;
        else { if (a) st.liveFallbackRows++; if (a && a.tk) st.liveFallbackTk++; }
        /* the sec-tickers.js arm: BEFORE's symbol differs from the no-table render */
        if (b && n && b.tk && (b.tk !== n.tk || b.star !== n.star)) {
          const key = `${raw.iss || ""}\u0000${raw.name || ""}`;
          const K = st.secKeyRows[key] || (st.secKeyRows[key] = { rows: 0, decided: 0, decidedSame: 0 });
          K.rows++;
          if (tkd) { K.decided++; if (a && a.tk === b.tk && a.star === b.star) K.decidedSame++; }
        }
        if (PIN_NAMES.has(raw.name) && !st.pins[raw.name]) st.pins[raw.name] = { b, a, tkd };
        if (same(b, a)) return;
        const ctx = { b, a, mem, value: +raw.value || 0, name: raw.name, iss: raw.iss || "", tkd };
        const bt = b ? b.tk : "", at = a ? a.tk : "";
        let symK;
        if (!b || !a) symK = "membership";
        else if (!bt && at) symK = "symbol GAINED";
        else if (bt && !at) symK = "symbol LOST";
        else if (bt !== at) symK = "symbol SWITCHED";
        else if (b.star !== a.star) symK = b.star ? "asterisk REMOVED (comparable -> exact)" : "asterisk ADDED (exact -> comparable)";
        else symK = "symbol same";
        const feeK = (!b || !a) ? "" : (b.erSrc === a.erSrc && b.er === a.er) ? "fee same"
          : `fee ${b.erSrc}->${a.erSrc}${b.erSrc === a.erSrc ? " (different value)" : ""}`;
        bump(`${symK} | ${feeK}`, ctx);
        bump(`[sym] ${symK}`, ctx);
        if (feeK) bump(`[fee] ${feeK}`, ctx);
        st.draw.push({ ack, type: raw.type || "", value: +raw.value || 0, name: raw.name, iss: raw.iss || "", b, a, tkd });
      });
    }
  });
  st.renders = rcache.size; st.decisions = dcache.size;
  const sf = arg("--state", null);
  if (PN > 1 || sf) {
    if (!sf) throw new Error("--part needs --state FILE");
    writeFileSync(sf, JSON.stringify(st));
    console.log(`part ${PI}/${PN}: ${st.rows} rows -> ${sf}`);
    process.exit(st.fallbackMismatch ? 1 : 0);
  }
} else {
  for (const f of COMBINE) {
    const p = JSON.parse(readFileSync(f, "utf8"));
    for (const k of ["rows", "membB", "membA", "fallbackMismatch", "decidedRows", "liveFallbackTk", "liveFallbackRows", "renders", "decisions"]) st[k] += p[k];
    for (const [k, C] of Object.entries(p.cat)) {
      const T = st.cat[k] || (st.cat[k] = { rows: 0, plans: {}, value: 0, groups: {} });
      T.rows += C.rows; T.value += C.value; Object.assign(T.plans, C.plans);
      for (const [g, n] of Object.entries(C.groups)) T.groups[g] = (T.groups[g] || 0) + n;
    }
    for (const [k, K] of Object.entries(p.secKeyRows)) {
      const T = st.secKeyRows[k] || (st.secKeyRows[k] = { rows: 0, decided: 0, decidedSame: 0 });
      T.rows += K.rows; T.decided += K.decided; T.decidedSame += K.decidedSame;
    }
    st.draw.push(...p.draw);
    for (const [k, v] of Object.entries(p.pins)) if (!st.pins[k]) st.pins[k] = v;
  }
}

const readersOf = (plans) => Object.keys(plans).reduce((s, k) => s + (ppl.get(k) || 0), 0);
console.log(`rendered ${st.rows.toLocaleString()} served rows (${st.renders.toLocaleString()} distinct renders)`);
console.log(`row membership: before ${st.membB.toLocaleString()}, after ${st.membA.toLocaleString()}${st.membB === st.membA ? "  (identical)" : "  *** MEMBERSHIP MOVED ***"}`);
console.log(`fallback control (AFTER without tkd == BEFORE): ${st.fallbackMismatch} mismatches${st.fallbackMismatch ? "  *** FAILED ***" : "  (holds)"}`);
if (st.fallbackMismatch || st.membB !== st.membA) process.exitCode = 1;
console.log(`decided rows: ${st.decidedRows.toLocaleString()} of ${st.rows.toLocaleString()} (${(100 * st.decidedRows / st.rows).toFixed(1)}%); undecided rows still PUBLISHING a symbol from the fallback chain: ${st.liveFallbackTk.toLocaleString()} of ${st.liveFallbackRows.toLocaleString()} undecided rendered rows`);
let sk = 0, skDead = 0, skSame = 0, skRows = 0, skRowsDecided = 0;
for (const K of Object.values(st.secKeyRows)) { sk++; skRows += K.rows; skRowsDecided += K.decided; if (K.decided === K.rows) { skDead++; if (K.decidedSame === K.rows) skSame++; } }
console.log(`sec-tickers.js: ${sk.toLocaleString()} keys decide the published symbol on ${skRows.toLocaleString()} served rows today; ${skDead.toLocaleString()} of those keys (${sk ? (100 * skDead / sk).toFixed(1) : 0}%) are DEAD under the decision (every row decided), ${skSame.toLocaleString()} with the identical answer; rows decided ${skRowsDecided.toLocaleString()} of ${skRows.toLocaleString()}`);
const tbl = Object.keys(SEC_T).length + Object.keys(SEC_C).length;
console.log(`  (the table holds ${tbl.toLocaleString()} keys in all; the other ${(tbl - sk).toLocaleString()} decide no served row's symbol today — already dead or shadowed by an earlier arm)`);

console.log(`\nPINS:`);
for (const [n, p] of Object.entries(st.pins)) console.log(`  ${JSON.stringify(n).padEnd(45)} ${fmt(p.b)} -> ${fmt(p.a)}  {${p.tkd}}`);

const out = {};
for (const [k, C] of Object.entries(st.cat).sort()) {
  const r = readersOf(C.plans);
  out[k] = { rows: C.rows, plans: Object.keys(C.plans).length, readers: r, value: Math.round(C.value) };
  console.log(`\n${k}: ${C.rows.toLocaleString()} rows / ${out[k].plans.toLocaleString()} plans / ${r.toLocaleString()} readers / $${Math.round(C.value).toLocaleString()}`);
  if (k.startsWith("[")) continue;
  for (const [g, nr] of Object.entries(C.groups).sort((x, y) => y[1] - x[1]).slice(0, +arg("--groups", 12)))
    console.log(`    ${String(nr).padStart(5)}  ${g}`);
}

/* A SEEDED UNIFORM DRAW THAT PRINTS EACH ROW'S FILED TYPE. mulberry32. */
let seed = 20261222;
const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const draw = st.draw;
draw.sort((x, y) => (x.ack + x.name < y.ack + y.name ? -1 : 1));      // order-independent of how parts were split
for (let i = draw.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [draw[i], draw[j]] = [draw[j], draw[i]]; }
console.log(`\nSEEDED DRAW (${Math.min(DRAW, draw.length)} of ${draw.length} moved rows), filed type printed:`);
for (const x of draw.slice(0, DRAW))
  console.log(`  ${x.ack} type=${JSON.stringify(x.type).padEnd(16)} ${fmt(x.b).padEnd(16)} -> ${fmt(x.a).padEnd(16)} {${x.tkd}} $${Math.round(x.value).toLocaleString()} ${JSON.stringify(x.name)}${x.iss ? ` [${x.iss}]` : ""}`);
const jo = arg("--json", null);
if (jo) writeFileSync(jo, JSON.stringify({ rows: st.rows, decidedRows: st.decidedRows, liveFallbackTk: st.liveFallbackTk, fallbackMismatch: st.fallbackMismatch,
  membB: st.membB, membA: st.membA, secKeys: { sk, skDead, skSame, skRows, skRowsDecided, tbl }, categories: out }, null, 1));
