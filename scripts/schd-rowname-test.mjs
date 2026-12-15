#!/usr/bin/env node
/* GATE: Schedule D names a 4i row that names no fund (2026-12-15).
 * The join (`schdNameFor`) answers only on one exact-dollar match; the page
 * shows the name only where the row names no fund or only its trustee
 * (`isTrusteeOnlyName`), and never feeds it to the ticker or fee resolvers. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { schdNameFor, isTrusteeOnlyName, planScheduleDMenu } from "./lib-disclose.mjs";
import { buildRenderer } from "./apppath.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let fail = 0;
const eq = (l, g, w) => { if (JSON.stringify(g) !== JSON.stringify(w)) { console.log(`FAIL ${l}: got ${JSON.stringify(g)} want ${JSON.stringify(w)}`); fail++; } else console.log(`ok   ${l}`); };
for (const n of ["Fidelity Management Trust Company", "Associated Trust Company, N.A.", "Invesco Trust Co.", "Vanguard Fiduciary Trust Company"]) eq(`trustee-only: ${n}`, isTrusteeOnlyName(n), true);
for (const n of ["Putnam Fiduciary Trust Company Stable Value Fund", "Great Gray Trust Co Small Cap Growth S", "Wellington Trust NA CIF II Growth 2", "Reliance Total Trust Co Stable Value Fund"]) eq(`names a fund: ${n}`, isTrusteeOnlyName(n), false);
const sd = [[814504929, "FID CONTRA POOL CL F", "C"], [486423, "TIAA REAL ESTATE", "P"], [5000, "SMALL LINE", "C"], [777, "DUP A", "C"]];
const row = { name: "Fidelity Management Trust Company", value: 814504929, type: "" };
eq("one exact match names the row", schdNameFor(row, [row], sd), { name: "FID CONTRA POOL CL F", code: "C" });
eq("pooled account keeps its code", schdNameFor({ name: "Real Estate", value: 486423 }, null, sd), { name: "TIAA REAL ESTATE", code: "P" });
eq("under $10,000 witnesses nothing", schdNameFor({ name: "x", value: 5000 }, null, sd), null);
eq("two Schedule D lines at the value: refused", schdNameFor(row, null, [...sd, [814504929, "OTHER", "C"]]), null);
eq("two menu rows at the value: refused", schdNameFor(row, [row, { ...row, name: "y" }], sd), null);
const R = buildRenderer({ appjs: path.join(ROOT, "app.js") }); R.setPlans([]);
const plan = { sponsorName: "Test Co", ticker: "" };
const r1 = R.renderRow(plan, { ...row, nameRaw: row.name, name: R.clean(row.name), sdName: "FID CONTRA POOL CL F", sdCode: "C" }, "menu", 1e9);
eq("page shows the Schedule D name on a trustee-only row", [r1.name, r1.sdNamed], ["FID CONTRA POOL CL F", true]);
const named = { name: "Putnam Fiduciary Trust Company Stable Value Fund", value: 103660188 };
const r2 = R.renderRow(plan, { ...named, nameRaw: named.name, name: R.clean(named.name), sdName: "PUTNAM STABLE VALUE FUND", sdCode: "C" }, "menu", 1e9);
eq("page keeps the filed name on a row that already names a fund", r2.sdNamed, false);
const r3 = R.renderRow(plan, { ...row, nameRaw: row.name, name: R.clean(row.name) }, "menu", 1e9);
eq("no stamp, no change", r3.sdNamed, false);
eq("the stamp moves no ticker or fee", [r1.tk, r1.erShown], [r3.tk, r3.erShown]);
// THE PLAN'S OWN SCHEDULE D LIST: names always, amounts only when they reconcile
const L3 = [[400, "FUND A", "C"], [300, "FUND B", "P"], [200, "FUND C", "C"]];
const ok = planScheduleDMenu(L3, 1000, false, false);
eq("amounts that reconcile are shown, largest first", [ok.amountsOk, ok.rows.map((r) => r.name)], [true, ["FUND A", "FUND B", "FUND C"]]);
eq("a pooled account is marked", ok.rows[1].pooled, true);
eq("a total over 102% of assets: names only", planScheduleDMenu(L3, 800, false, false).amountsOk, false);
eq("a line larger than the plan: names only", planScheduleDMenu([[5000, "BIG", "C"], [1, "X", "C"], [1, "Y", "C"]], 4000, false, false).amountsOk, false);
eq("all-zero amounts: names only", planScheduleDMenu([[0, "A", "C"], [0, "B", "C"], [0, "C", "C"]], 1000, false, false).amountsOk, false);
eq("$0 at year end: no list", planScheduleDMenu(L3, 0, false, true), null);
eq("fewer than three named lines: no list", planScheduleDMenu(L3.slice(0, 2), 1000, false, false), null);
eq("a plan with its own shown list: no list", planScheduleDMenu(L3, 1000, true, false), null);

if (fail) { console.log(`schd-rowname-test: ${fail} FAILURE(S)`); process.exit(1); }
console.log("schd-rowname-test: all pass");
