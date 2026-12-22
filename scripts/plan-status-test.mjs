#!/usr/bin/env node
/* wampo — plan-change detection pins (2026-12-22). lib-plan-status.mjs is the
 * rule; this test holds it to filed cases and to its wiring:
 *  1. continuationLinks links Lifepoint and Worldwide Machinery and REFUSES
 *     the PEO/pooled-plan line-4 shapes (ADP TotalSource, Principal EASE);
 *     each refusal condition has a case where it is the ONLY protection.
 *  2. endedStatus reads VMware as final with a 5b transfer to Broadcom.
 *  3. rkApplied replaces MasTec's published Bank of America with Schwab and
 *     inherits every rkChangeShown refusal (confirm, featFb, future date).
 *  4. build-data.mjs reads the EXACT extract columns, writes the seven fields
 *     to plans-all and the detail shard, and publishes rkPub; app.js and
 *     build-seo-pages render them. */
import { readFileSync } from "node:fs";
import { continuationLinks, continuityOk, endedStatus, rkApplied, packXfer, unpackXfer, fmtEin } from "./lib-plan-status.mjs";

const fx = JSON.parse(readFileSync(new URL("../data/fixtures/plan-status.json", import.meta.url), "utf8"));
let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log("FAIL " + msg); } else console.log("ok   " + msg); };

// 1
for (const c of fx.continuation) {
  const L = continuationLinks([c.older, c.newer]);
  ok((L.succ.get(c.older.key) === c.newer.key) === c.link && (L.pred.get(c.newer.key) === c.older.key) === c.link, `continuation ${c.link ? "LINKS" : "refuses"}: ${c.why}`);
}
const lp = fx.continuation[0];
const only = (mut, msg) => { const L = continuationLinks(mut); ok(L.succ.size === 0, `refusal is load-bearing alone: ${msg}`); };
only([lp.older, { ...lp.newer, priorEin: "" }], "no line-4 EIN, no link (assets alone never link)");
only([lp.older, { ...lp.newer, priorPn: "002" }], "line 4 names a different PN");
only([lp.older, { ...lp.newer, assetsBOY: Math.round(lp.older.assetsEOY * 1.0102) }], "assets 1.02% apart");
only([{ ...lp.older, pyb: "2025-01" }, lp.newer], "older row's plan year is not earlier");
only([{ ...lp.older, assetsEOY: 0 }, { ...lp.newer, assetsBOY: 0 }], "both sides $0 is not continuity");
only([lp.older, lp.newer, { ...lp.newer, key: "999999999|001", ein: "999999999" }], "two newer rows claim one older row (ambiguous)");
ok(continuityOk(lp.older, { ...lp.newer, assetsBOY: Math.round(lp.older.assetsEOY * 1.0099) }), "assets 0.99% apart still continuous (boundary)");
ok(continuationLinks([lp.older, { ...lp.newer, priorPn: "" }]).succ.size === 1, "a blank line 4d falls back to the newer filing's own PN");
// 2
for (const c of fx.ended) {
  const s = endedStatus(c.row);
  ok(c.kind === null ? s === null : s && s.kind === c.kind && (!c.toEin || s.to.some((t) => t.ein === c.toEin)), `ended: ${c.why} (got ${s && s.kind})`);
}
const rt = unpackXfer(packXfer([{ name: "A\tB\nC", ein: "20-3387670", pn: "1" }, { name: "X", ein: "", pn: "" }]));
ok(rt.length === 2 && rt[0].name === "A B C" && rt[0].ein === "203387670" && rt[0].pn === "001", "packXfer strips separators and normalises EIN/PN");
ok(fmtEin("43097814") === "04-3097814", "fmtEin restores a leading zero");
// 3
const mastec = { rkChange: { from: "Bank of America Merrill Lynch", to: "Schwab Retirement Plan Services, Inc. and Charles Schwab Trust Bank",
  toFirm: "Schwab", toName: "Schwab", fromFirms: ["Bank of America"], eff: "2025-10-01", effText: "October 1, 2025", quote: "q" } };
let a = rkApplied("Bank of America", mastec, undefined, "2026-12-22", 2025);
ok(a && a.rk === "Schwab" && a.from === "Bank of America", "MasTec: published Bank of America -> Schwab");
ok(rkApplied("Schwab", mastec, undefined, "2026-12-22", 2025) === null, "already the incoming firm: no move (confirm mode)");
ok(rkApplied("Bank of America", mastec, 2024, "2026-12-22", 2025) === null, "notes from a prior year's filing never move it");
ok(rkApplied("Bank of America", mastec, undefined, "2025-09-30", 2025) === null, "a change effective after today never moves it");
ok(rkApplied("Bank of America", mastec, undefined, "2026-12-22", 2026) === null, "a change dated before the plan year never moves it");
ok(rkApplied("Kpmg Llp", mastec, undefined, "2026-12-22", 2025) === null, "a published name that is NEITHER firm never moves");
// 4
const bd = readFileSync(new URL("./build-data.mjs", import.meta.url), "utf8");
for (const col of ['"FINAL_FILING_IND"', '"LAST_RPT_SPONS_EIN"', '"LAST_RPT_PLAN_NUM"', '"SF_FINAL_FILING_IND"', '"SF_LAST_RPT_SPONS_EIN"', '"SF_LAST_RPT_PLAN_NUM"',
  '"RES_TERM_PLAN_ADPT_IND"', '"SF_RES_TERM_PLAN_ADPT_IND"', 'PLAN_TRANSFER_NAME', 'F_SCH_H_PART1_', 'F_5500_SF_PART7_'])
  ok(bd.includes(col), `build-data reads ${col}`);
const fields = ["finalFiling", "termRes", "priorEin", "priorPn", "xferTo", "succKey", "predKey"];
const fl = bd.slice(bd.indexOf("const FIELDS = ["), bd.indexOf("];", bd.indexOf("const FIELDS = [")));
const dl = bd.slice(bd.indexOf("const DETAIL_FIELDS = ["), bd.indexOf("];", bd.indexOf("const DETAIL_FIELDS = [")));
ok(fields.every((f) => fl.includes(`"${f}"`)) && fields.every((f) => dl.includes(`"${f}"`)), "the seven fields are in plans-all FIELDS and DETAIL_FIELDS");
ok(/rkPub\.get\(p\.ack\) \|\| "", p\.ticker/.test(bd), "the plans-all recordkeeper column is the post-rkChange name");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
ok(/function planStatusHtml\(plan\)/.test(app) && /\$\{planStatusHtml\(plan\)\}/.test(app) && fields.every((f) => app.includes(`"${f}"`)), "app.js loads the fields and renders planStatusHtml");
ok(/plan number|PN/.test(app) && /which also counts spinoffs/.test(app) && !/merged into this plan/i.test(app.slice(app.indexOf("function planStatusHtml"), app.indexOf("const detailShardCache"))),
  "the report never calls a 5b transfer a merger");
const seo = readFileSync(new URL("./build-seo-pages.mjs", import.meta.url), "utf8");
ok(/from "\.\/lib-plan-status\.mjs"/.test(seo) && /\["Plan status"/.test(seo), "build-seo-pages prints the plan status row");
// 5. OWNER DECISION 2026-12-22: the OLDER listing of a linked pair is removed
const Lr = continuationLinks([lp.older, lp.newer]);
ok(Lr.succ.has("270500485|001") && !Lr.succ.has("201538254|001"), "Lifepoint: the OLDER row 270500485|001 is the one removed, never the newer");
ok(/if \(removed\[`\$\{p\.ein\}\|\$\{p\.pn\}`\]\) continue;/.test(bd), "build-data skips removed rows when writing plans-all / plans-list / detail");
ok(/for \(const \[oldK, newK\] of cont\.succ\)/.test(bd) && !/kod|sameName|continuation-unstated/i.test(bd.slice(bd.indexOf("const removed = {}"), bd.indexOf("const rowsOut = []"))),
  "only the strict rule's links are removed (the weaker same-name class is not)");
ok(/for \(let hop = 0; cont\.succ\.has\(to\)/.test(bd), "a chain A -> B -> C maps A to C, never to a removed B");
ok(bd.includes('writeFileSync("data/plans/continuations.json"'), "the removal is written to data/plans/continuations.json (committed with data/plans)");
const pf = app.slice(app.indexOf("function planStatusHtml"), app.indexOf("const detailShardCache"));
ok(!/link\(plan\.predKey/.test(pf) && /plan\.predName/.test(pf), "the newer report names the removed listing as text and never links to it");
ok(/function continuationRedirect\(raw\)/.test(app) && app.includes('fetch("data/plans/continuations.json"') && (app.match(/continuationRedirect\((?:m|hm)\[1\]\)/g) || []).length === 2,
  "app.js sends an old #plan= link to the successor, on boot and on hashchange");
ok(/data\/plans\/continuations\.json/.test(seo) && /movedPages\+\+/.test(seo) && /http-equiv="refresh"/.test(seo), "build-seo-pages rewrites an old published page to point at the successor");
let cmap = null;
try { cmap = JSON.parse(readFileSync(new URL("../data/plans/continuations.json", import.meta.url), "utf8")); } catch { /* written by the next prep */ }
if (cmap) {
  ok(cmap.removed && cmap.removed["270500485|001"] && cmap.removed["270500485|001"].to === "201538254|001", "the committed map removes Lifepoint 270500485|001 -> 201538254|001");
  const pa = JSON.parse(readFileSync(new URL("../plans-all.json", import.meta.url), "utf8"));
  const ie = pa.fields.indexOf("ein"), ip = pa.fields.indexOf("pn");
  const keys = new Set(pa.plans.map((r) => r[ie] + "|" + r[ip]));
  ok(!keys.has("270500485|001") && keys.has("201538254|001"), "plans-all lists Lifepoint once, under the newer EIN");
  ok(Object.keys(cmap.removed).every((k) => !keys.has(k)), `no removed listing is still in plans-all (${Object.keys(cmap.removed).length} mapped)`);
  ok(Object.values(cmap.removed).every((e) => keys.has(e.to)), "every removed listing maps to a successor that IS listed (chains resolved to their last link)");
} else console.log("note data/plans/continuations.json not written yet — the store-side pins bind after the next prep");
if (fail) { console.log(`\n${fail} FAILED`); process.exit(1); }
console.log("\nplan-status-test: all green");
