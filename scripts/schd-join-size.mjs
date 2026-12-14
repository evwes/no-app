#!/usr/bin/env node
/* SCHEDULE D NAMES THE UNIT CLASS THAT LINE 4i LEAVES OUT — sizing the join.
 *
 * Owner-sent case, 2026-12-14: Simmons Foods (750995574|002) files its T. Rowe
 * Price target-date trusts on 4i as bare `Retirement 2020 Fund`, typed
 * Collective trust, so the page shows a band or a blank. Its Schedule D Part I
 * lists the same holding as `TRP RETIRE 2020 H` at $3,645,188 — the 4i row's
 * value to the dollar. The class letter is FILED, on the same return, beside
 * the identical dollar figure; the pipeline read it (build-data `scanSchD`
 * keeps `cctNamed`) and never joined it to the rows.
 *
 * THE JOIN THIS SIZES, and every condition the page will apply:
 *   1. the row is on a published + served menu, served by the plan's OWN ack
 *      (a trust-served menu's Schedule D lives on the trust filing — v1 skips)
 *   2. the page prints no SOURCED fee for it today (erSourced/vehicle absent)
 *   3. exactly ONE code-C Schedule D row on that ack carries the row's value,
 *      rounded to the dollar, and exactly one 4i row on the menu carries it
 *   4. the Schedule D name ends in a class token: one letter, a letter+digit,
 *      or a Roman I-IV
 *   5. every 4-digit vintage in one name is in the other (same set)
 *   6. the row's own name states no class (shareClassToken null)
 *   7. `vehicleKeyFor(name + " Class " + token, iss, type)` resolves to a key
 *      that IS in FUND_VEHICLES — the existing family guards, house checks and
 *      class-published gate all still run; this only supplies the letter.
 *
 * Run: node scripts/schd-join-size.mjs <schd-csv-dir...>
 *   (DOL F_SCH_D_PART1_<year>_Latest.csv extracts, e.g. /tmp/schd/d2025)
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";
import { loadPlans } from "./lib-schema.mjs";
import { servedLineup } from "./lib-ledger.mjs";
import { shareClassToken } from "./lib-disclose.mjs";
import { schdClassFor } from "./lib-disclose.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirs = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!dirs.length) throw new Error("usage: schd-join-size.mjs <dir-with-F_SCH_D_PART1-csv> ...");

/* ---- Schedule D, code C only, ack -> [{n, v}] --------------------------- */
function parseCsvLine(s) {
  const out = []; let cur = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur); return out;
}
const SCHD = new Map();
let schdRows = 0;
for (const d of dirs) {
  const f = readdirSync(d).find((x) => /\.csv$/i.test(x) && !/layout/i.test(x));
  if (!f) throw new Error(`no csv in ${d}`);
  const lines = readFileSync(path.join(d, f), "utf8").split(/\r?\n/);
  const H = parseCsvLine(lines[0]);
  const ia = H.indexOf("ACK_ID"), inm = H.indexOf("DFE_P1_ENTITY_NAME"), ic = H.indexOf("DFE_P1_ENTITY_CODE"), iv = H.indexOf("DFE_P1_PLAN_INT_EOY_AMT");
  if ([ia, inm, ic, iv].includes(-1)) throw new Error(`${f}: header ${H.join(",")} lacks a needed column`);
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const r = parseCsvLine(lines[i]);
    if (String(r[ic]).trim().toUpperCase() !== "C") continue;
    const v = Math.round(Number(String(r[iv]).replace(/[^0-9.-]/g, "")) || 0);
    if (v <= 0) continue;
    const n = String(r[inm] || "").replace(/\s+/g, " ").trim();
    if (!n) continue;
    if (!SCHD.has(r[ia])) SCHD.set(r[ia], []);
    SCHD.get(r[ia]).push({ n, v });
    schdRows++;
  }
}
if (schdRows < 100000) throw new Error(`only ${schdRows} code-C rows read — a failed read, not a small extract`);
console.log(`Schedule D code-C rows: ${schdRows} across ${SCHD.size} acks`);

/* ---- population --------------------------------------------------------- */
const R = buildRenderer({ appjs: path.join(ROOT, "app.js") });
const d = loadPlans();
R.setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));
const lidx = JSON.parse(readFileSync(`${ROOT}/lineups-index.json`, "utf8")).plans;
const members = new Map();
for (const row of d.rows) {
  const p = { ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"), ein: d.get(row, "ein"), pn: d.get(row, "pn"),
    participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0,
    sponsorName: String(d.get(row, "sponsorName") || "").trim(), ticker: d.get(row, "ticker") };
  const s = servedLineup(p, lidx);
  if (!s.ack) continue;
  if (!members.has(s.ack)) members.set(s.ack, []);
  members.get(s.ack).push(p);
}
const VK = R.fns.vehicleKeyFor, FV = R.fns.FUND_VEHICLES;
if (typeof VK !== "function" || !FV || typeof FV !== "object") throw new Error("renderer exposes no vehicleKeyFor / FUND_VEHICLES");

const PIN = { ack: "20260916095957NAL0008017522001", name: "Retirement 2020 Fund", key: "t-rowe-price::retirement-2020-trust-class-h" };
let pinSeen = null;
const why = new Map(); const bump = (k) => why.set(k, (why.get(k) || 0) + 1);
const HIT = []; const fam = new Map();
let rows = 0, ownServed = 0, withSchd = 0;
for (const sh of readdirSync(`${ROOT}/data/lineups`).sort()) {
  if (!sh.endsWith(".json")) continue;
  const shard = JSON.parse(readFileSync(`${ROOT}/data/lineups/${sh}`, "utf8"));
  for (const [ack, e] of Object.entries(shard)) {
    const mem = members.get(ack);
    if (!mem || !e || !e.confident || !Array.isArray(e.funds) || !e.funds.length) continue;
    const own = mem.filter((m) => m.ack === ack);
    if (!own.length) continue;
    ownServed++;
    const cct = SCHD.get(ack);
    if (cct) withSchd++;
    const lead = own[0];
    const total = e.funds.reduce((a, f) => a + (+f.value || 0), 0);
    const ppl = mem.reduce((a, m) => a + m.participants, 0);
    for (const raw of e.funds) {
      rows++;
      if (!cct) continue;
      const f = { ...raw, nameRaw: String(raw.name || ""), name: R.clean(String(raw.name || "")) };
      const j = schdClassFor(f, e.funds, cct);
      if (!j.cls) { bump(j.why); continue; }
      const r0 = R.renderRow(lead, f, "menu", total);
      if (!r0) { bump("row not rendered"); continue; }
      if (r0.erSourced || r0.ytdSourced) { bump("already sourced"); continue; }
      const key = VK(f.nameRaw + " Class " + j.cls, f.iss, f.type);
      if (!key) { bump("class letter resolves no vehicle key"); continue; }
      if (!FV[key]) { bump("key not class-published"); continue; }
      /* THE PAGE, not the resolver: render the row as merge will stamp it. */
      const r1 = R.renderRow(lead, { ...f, sdc: j.cls, sdn: j.schd }, "menu", total);
      if (!r1 || !r1.vehicleSchd || r1.erShown == null) { bump("PAGE DISAGREES with the resolver"); continue; }
      const hit = { ack, sponsor: lead.sponsorName, ppl, name: f.nameRaw, schd: j.schd, cls: j.cls, key, er: FV[key].er, value: +f.value, band: !!r0.band, erShown: r0.erShown };
      HIT.push(hit);
      const fk = key.split("::")[0];
      const a = fam.get(fk) || { rows: 0, acks: new Set(), ppl: 0 };
      a.rows++; if (!a.acks.has(ack)) { a.acks.add(ack); a.ppl += ppl; } fam.set(fk, a);
      if (ack === PIN.ack && f.nameRaw === PIN.name) pinSeen = key;
    }
  }
}
console.log(`rows on own-served confident menus: ${rows}; menus ${ownServed}, of which ${withSchd} carry code-C Schedule D rows`);
if (pinSeen !== PIN.key) throw new Error(`PIN FAILED: Simmons ${PIN.name} resolved ${pinSeen} — expected ${PIN.key}`);
console.log(`pin ok: Simmons ${PIN.name} -> ${pinSeen}`);
const acks = new Set(HIT.map((h) => h.ack));
const ppl = [...acks].reduce((a, k) => a + HIT.find((h) => h.ack === k).ppl, 0);
console.log(`\nGAIN: ${HIT.length} rows / ${acks.size} menus / ${ppl.toLocaleString()} readers gain an EXACT sourced class figure`);
console.log(`  of which previously showing a band: ${HIT.filter((h) => h.band).length}; previously showing an estimate: ${HIT.filter((h) => !h.band && h.erShown != null).length}`);
for (const [k, a] of [...fam].sort((x, y) => y[1].ppl - x[1].ppl)) console.log(`  ${k.padEnd(18)} ${String(a.rows).padStart(6)} rows ${String(a.acks.size).padStart(5)} menus ${a.ppl.toLocaleString().padStart(11)} readers`);
console.log("\nrefusals:");
for (const [k, n] of [...why].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(8)}  ${k}`);
// seeded sample to READ
let s = 20261214; const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32);
const pick = [...HIT.filter((h) => !h.key.startsWith("t-rowe")).slice(0, 12), ...[...HIT].sort(() => rnd() - 0.5).slice(0, 45)];
console.log("\nseeded sample (read each):");
for (const h of pick) console.log(`  ${h.sponsor.slice(0, 28).padEnd(28)} | ${h.name.slice(0, 40).padEnd(40)} | SchD "${h.schd}" -> ${h.cls} | ${h.key} ${h.er}% | $${h.value.toLocaleString()}`);
