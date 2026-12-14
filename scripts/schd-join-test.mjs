#!/usr/bin/env node
/* SCHEDULE D NAMES THE UNIT CLASS 4i LEAVES OUT — the gate (2026-12-14).
 *
 * Two halves, each with controls that fail by name:
 *   1. `schdClassFor` (lib-disclose, called by merge) returns a class only on an
 *      unambiguous join, and refuses each shape the first sizing's READING found
 *      wrong: the Blend letter on a plain name (GS1), a $1 match, a Select line,
 *      a vintage mismatch, a value repeated on the menu or on Schedule D.
 *   2. the PAGE (production renderRow via apppath) prints the class's own
 *      sourced figure for the owner-sent row only when `sdc` is present, and
 *      never lets it outrank a contradicting type cell.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { schdClassFor, schdClassTail } from "./lib-disclose.mjs";
import { buildRenderer } from "./apppath.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let fail = 0;
const eq = (label, got, want) => { if (got !== want) { console.error(`FAIL ${label}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); fail++; } else console.log(`ok   ${label}`); };

const simmons = { name: "Retirement 2020 Fund", type: "Collective trust", iss: "T. Rowe Price", value: 3645188 };
const cct = [{ n: "TRP RETIRE 2020 H", v: 3645188 }, { n: "TRP RETIRE 2030 H", v: 23045396 }];
eq("Simmons pin joins to H", schdClassFor(simmons, [simmons], cct).cls, "H");
eq("Blend letter refused on a plain name (GS1)", schdClassFor({ ...simmons, name: "T. Rowe Price Retirement 2020" }, null, [{ n: "TRP RET BLEND 2020 A", v: 3645188 }]).cls, undefined);
eq("a $1 match witnesses nothing", schdClassFor({ ...simmons, name: "T. Rowe Price Retirement Balanced Fund", value: 1 }, null, [{ n: "TRP RETIRE BAL G", v: 1 }]).cls, undefined);
eq("Select line refused", schdClassFor({ ...simmons, name: "TRP RET BLEND SELCT TRST 2060" }, null, [{ n: "TRP RET BLEND SELCT TRST 2060 I", v: 3645188 }]).cls, undefined);
eq("vintage mismatch refused", schdClassFor(simmons, null, [{ n: "TRP RETIRE 2025 H", v: 3645188 }]).cls, undefined);
eq("value repeated on Schedule D refused", schdClassFor(simmons, null, [...cct, { n: "TRP RETIRE 2020 A", v: 3645188 }]).cls, undefined);
eq("value repeated on the menu refused", schdClassFor(simmons, [simmons, { ...simmons, name: "Other" }], cct).cls, undefined);
eq("row stating its own class refused", schdClassFor({ ...simmons, name: "Retirement 2020 Fund Class K" }, null, cct).cls, undefined);
eq("a name ending in FUND carries no class", schdClassTail("TRP RETIREMENT 2020 FUND"), null);
eq("trailing class read", schdClassTail("T ROWE PRICE RT 2035 TRST CL K"), "K");

const R = buildRenderer({ appjs: path.join(ROOT, "app.js") });
R.setPlans([]);
const plan = { sponsorName: "Simmons Foods, Inc.", ticker: "" };
const row = (f) => R.renderRow(plan, { ...f, nameRaw: f.name, name: R.clean(f.name) }, "menu", 300000000);
const before = row(simmons);
const after = row({ ...simmons, sdc: "H", sdn: "TRP RETIRE 2020 H" });
eq("without sdc the row is not priced as a class", !!(before.erSourced && before.vehicleSchd), false);
eq("with sdc the row prints its class's sourced fee", after.erSourced ? after.erShown : null, 0.28);
eq("and says the class came from Schedule D", after.vehicleSchd, true);
const contra = row({ ...simmons, type: "Mutual fund", sdc: "H", sdn: "TRP RETIRE 2020 H" });
eq("a Mutual fund type cell still refuses the trust figure", !!contra.vehicleSchd, false);
const bogus = row({ ...simmons, sdc: "Q", sdn: "TRP RETIRE 2020 Q" });
eq("an unpublished class letter prints nothing new", !!bogus.vehicleSchd, false);
if (fail) { console.error(`${fail} failure(s)`); process.exit(1); }
console.log("schd-join-test: all pass");
