#!/usr/bin/env node
/* wampo — THE DIFFERENTIAL for the Fidelity K6 remap (fund-er.js FID_K6_FUND,
 * 2026-12-22, the MasTec report: `FIDELITY LOW PRICED STK FND K6` published as
 * FLPSX, the retail fund, with FLPSX's sourced 0.59% under a check mark).
 *
 * BEFORE = HEAD's fund-er.js, AFTER = the working tree's, both through the
 * page's own renderRow (scripts/apppath.mjs) over every published+served row,
 * with the sourced-figure override applied as app.js applies it. Row
 * membership, the asterisk, the symbol, the fee and its provenance, the YTD
 * and the shown TYPE are all compared.
 *
 * ONE SURFACE: build-seo-pages.mjs prints `Fund | Value` with no ticker and no
 * fee, asserted below rather than assumed.
 *
 * Usage: node scripts/fid-k6-diff.mjs */
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(path.join(os.tmpdir(), "fidk6-"));
const headFunder = path.join(tmp, "fund-er.js");
writeFileSync(headFunder, execFileSync("git", ["show", "HEAD:fund-er.js"], { cwd: ROOT, encoding: "utf8" }));

/* THE PIN THAT MAKES A SILENT NO-DIFFERENCE IMPOSSIBLE: a "before" that is
 * secretly the "after" reads as a clean zero. Point it at a missing path and
 * require a THROW. */
let threw = false;
try { buildRenderer({ appjs: path.join(ROOT, "app.js"), funder: path.join(tmp, "no-such-file.js") }); }
catch { threw = true; }
if (!threw) throw new Error("control FAILED: buildRenderer accepted a missing funder path, so the BEFORE side cannot be trusted");

const BEFORE = buildRenderer({ appjs: path.join(ROOT, "app.js"), funder: headFunder });
const AFTER = buildRenderer({ appjs: path.join(ROOT, "app.js"), funder: path.join(ROOT, "fund-er.js") });

const FACTS = JSON.parse(readFileSync(`${ROOT}/data/fund-facts.json`, "utf8"));
const byTicker = new Map(Object.entries(FACTS.funds).map(([tk, e]) => [tk.toUpperCase(), e]));
for (const t of ["FLKSX", "FLPSX", "FTKFX", "FTBFX"]) if (!byTicker.has(t))
  throw new Error(`control FAILED: ${t} is not sourced, so the fee half of this differential cannot be measured`);
const seo = readFileSync(path.join(ROOT, "scripts/build-seo-pages.mjs"), "utf8");
if (/fund-er|lookupTicker|fundTickerInfo/.test(seo))
  throw new Error("control FAILED: build-seo-pages.mjs now reads a resolver — the crawlable pages are a SECOND surface and need their own differential");

const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const d = loadPlans();
for (const R of [BEFORE, AFTER]) R.setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));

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
const ppl = new Map();
for (const row of d.rows) ppl.set(`${d.get(row, "ein")}|${d.get(row, "pn")}`, +d.get(row, "partEOY") || +d.get(row, "participants") || 0);

/* the cell a reader sees, with the sourced override applied as app.js applies
 * it: a comparable publishes neither figure, and a sourced figure outranks the
 * pattern estimate. */
const shown = (r) => {
  if (!r) return { tk: "(no row)", er: null, ytd: null, star: false };
  const bare = r.tk ? String(r.tk).replace(/\*$/, "").toUpperCase() : null;
  const sf = (!r.star && bare) ? byTicker.get(bare) : null;
  return {
    tk: (r.tk || "") + (r.star ? "*" : ""),
    er: r.star ? null : (sf && sf.er != null ? sf.er : r.er),
    erSourced: !!(sf && sf.er != null),
    ytd: (sf && sf.ytd != null) ? sf.ytd : null,
    star: !!r.star, type: r.shownType || "",
  };
};

/* NARROWED BY A PROPERTY OF THE CHANGE: the remap fires only where
 * FID_K6_RE (`\bk[- ]?6\b`, case-insensitive) matches the RAW filed name, so a
 * name without it cannot move BY CONSTRUCTION. Gates the render. */
const CAN_MOVE = (s) => /\bk[- ]?6\b/i.test(s);

const drawPool = [];
let rows = 0, considered = 0, membershipB = 0, membershipA = 0;
const moved = new Map();     // key -> { before, after, rows, value, plans:Set }
let movedOutsideClass = 0;

for (const sh of readdirSync(`${ROOT}/data/lineups`).sort()) {
  if (!sh.endsWith(".json")) continue;
  const shard = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(shard)) {
    const mem = members.get(ack);
    if (!mem || !e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const lead = mem[0];
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
    for (const raw of e.funds) {
      rows++;
      const nameRaw = String(raw.name || "");
      const iss = String(raw.iss || "").trim();
      if (!CAN_MOVE(`${iss} ${nameRaw}`)) continue;
      considered++;
      const fB = { ...raw, nameRaw, name: BEFORE.clean(nameRaw) };
      const fA = { ...raw, nameRaw, name: AFTER.clean(nameRaw) };
      const rB = BEFORE.renderRow(lead, fB, "menu", total);
      const rA = AFTER.renderRow(lead, fA, "menu", total);
      if (rB) membershipB++;
      if (rA) membershipA++;
      const b = shown(rB), a = shown(rA);
      if (b.tk === a.tk && b.er === a.er && b.ytd === a.ytd && b.star === a.star && b.type === a.type) continue;
      const K6 = { FLPSX: "FLKSX", FDGRX: "FGKFX", FBGRX: "FBCGX", FPURX: "FPKFX", FBALX: "FBKFX", FDIVX: "FKIDX", FTBFX: "FTKFX", FCNTX: "FLCNX", FOCPX: "FOKFX" };
      if (K6[b.tk] !== a.tk) { movedOutsideClass++; console.log(`OTHER: ${b.tk}${b.star ? "*" : ""} -> ${a.tk}${a.star ? "*" : ""}  er ${b.er}->${a.er}  ${JSON.stringify(nameRaw)} [${iss}] type=${raw.type || ""}`); }
      const key = `${iss}\u0000${nameRaw}\u0000${b.tk}->${a.tk}|${b.er}->${a.er}|${b.ytd}->${a.ytd}`;
      if (!moved.has(key)) moved.set(key, { iss, nameRaw, b, a, rows: 0, value: 0, plans: new Set() });
      const M = moved.get(key);
      M.rows++; M.value += +raw.value || 0;
      drawPool.push({ ack, nameRaw, iss, type: raw.type || "", value: +raw.value || 0, b, a });
      for (const q of mem) M.plans.add(`${q.ein}|${q.pn}`);
    }
  }
}

/* DISCHARGE THE NARROWING: the motivating spellings must be inside it. */
for (const p of ["FIDELITY LOW PRICED STK FND K6", "Fidelity Total Bond K6", "FID BLUE CHIP GR K6", "Fidelity Low-Priced Stock K 6", "Fidelity Total bond K-6 Fund"])
  if (!CAN_MOVE(p)) throw new Error(`narrowing is NOT a superset: it excludes ${JSON.stringify(p)}`);

const allPlans = new Set();
let movedRows = 0, movedValue = 0;
for (const M of moved.values()) { movedRows += M.rows; movedValue += M.value; for (const k of M.plans) allPlans.add(k); }
const readers = [...allPlans].reduce((a, k) => a + (ppl.get(k) || 0), 0);

console.log(`rendered ${rows.toLocaleString()} served rows; ${considered.toLocaleString()} could move by construction`);
console.log(`row membership: before ${membershipB.toLocaleString()}, after ${membershipA.toLocaleString()}` +
  (membershipB === membershipA ? "  (identical, as a change touching no name must be)" : "  *** MEMBERSHIP MOVED ***"));
if (membershipB !== membershipA) process.exitCode = 1;
console.log(`\n${moved.size} distinct (issuer, filed name, change) group(s) move:\n`);
for (const M of [...moved.values()].sort((a, b) => b.rows - a.rows)) {
  console.log(`  ${String(M.rows).padStart(4)} rows  ${String(M.plans.size).padStart(4)} plans  $${Math.round(M.value).toLocaleString().padStart(15)}  ` +
    `tk ${M.b.tk || "—"}->${M.a.tk || "—"}  er ${M.b.er ?? "—"}${M.b.erSourced ? "✓" : ""}->${M.a.er ?? "—"}${M.a.erSourced ? "✓" : ""}  ` +
    `ytd ${M.b.ytd ?? "—"}->${M.a.ytd ?? "—"}  ${JSON.stringify(M.nameRaw)}${M.iss ? ` [${M.iss}]` : ""}`);
}
console.log(`\nTOTAL: ${movedRows} rows / ${allPlans.size} plans / ${readers.toLocaleString()} readers / $${Math.round(movedValue).toLocaleString()}`);
console.log(`rows moving to anything other than retail->K6: ${movedOutsideClass}` +
  (movedOutsideClass ? "   *** READ THESE ***" : "   (none — the change is exactly its class)"));

/* A SEEDED UNIFORM DRAW THAT PRINTS EACH ROW'S FILED TYPE, the reading
 * CLAUDE.md requires before a ship: counts and fixtures read clean on a
 * vehicle defect, a printed type cell does not. mulberry32, seed 20261222. */
let seed = 20261222;
const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pool = drawPool.slice();
for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const tmpv = pool[i]; pool[i] = pool[j]; pool[j] = tmpv; }
console.log(`\nSEEDED DRAW (25 of ${pool.length} moved rows), filed type printed:`);
for (const x of pool.slice(0, 25))
  console.log(`  ${x.ack}  type=${JSON.stringify(x.type).padEnd(14)} ${x.b.tk}->${x.a.tk}  er ${x.b.er}->${x.a.er}  $${Math.round(x.value).toLocaleString().padStart(12)}  ${JSON.stringify(x.nameRaw)}${x.iss ? ` [${x.iss}]` : ""}`);
