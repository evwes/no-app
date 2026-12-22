#!/usr/bin/env node
/* wampo — v219 recordkeeper-change gate. No network.
 *
 *  1. `extractRkChange` (lib-4i) on MasTec's verbatim notes must read
 *     Bank of America -> Schwab effective 2025-10-01, and `extractPlanFeatures`
 *     must carry it as `rkChange` (the feature, not only the helper).
 *  2. Each positive fixture yields its stated firms; each negative yields null.
 *  3. `rkChangeShown` (lib-rkshown) decides replace / confirm / null exactly as
 *     the fixtures state, including the two refusals (prior-year notes, future
 *     effective date).
 *  4. app.js's copy of `rkChangeShown` is BYTE-IDENTICAL to lib-rkshown's
 *     (modulo the IIFE's two-space indent) — two display paths, one body.
 * Fixtures: data/fixtures/rk-change.json. */
import { readFileSync } from "node:fs";
import { extractRkChange, extractPlanFeatures } from "./lib-4i.mjs";
import { rkChangeShown } from "./lib-rkshown.mjs";

const fx = JSON.parse(readFileSync(new URL("../data/fixtures/rk-change.json", import.meta.url), "utf8"));
let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log("FAIL " + msg); } else console.log("ok   " + msg); };

// 1. MasTec
const m = extractRkChange(fx.mastec.text);
ok(m && m.toFirm === fx.mastec.expect.toFirm && m.toName === fx.mastec.expect.toName, `MasTec reads incoming ${fx.mastec.expect.toFirm} (got ${m && m.toFirm})`);
ok(m && JSON.stringify(m.fromFirms) === JSON.stringify(fx.mastec.expect.fromFirms), `MasTec outgoing ${fx.mastec.expect.fromFirms} (got ${m && m.fromFirms})`);
ok(m && m.eff === fx.mastec.expect.eff && m.effText === fx.mastec.expect.effText, `MasTec effective ${fx.mastec.expect.eff} (got ${m && m.eff})`);
ok(m && /^Effective October 1, 2025, the Plan's trustee, custodian and recordkeeper was changed from Bank of America Merrill Lynch/.test(m.quote) && /collectively, “Schwab”\)\.$/.test(m.quote), "MasTec quote is the whole sentence, verbatim");
const feat = extractPlanFeatures(fx.mastec.text, "Mastec, Inc");
ok(feat && feat.rkChange && feat.rkChange.toFirm === "Schwab", "extractPlanFeatures carries rkChange");
const shownM = rkChangeShown(fx.mastec.published, feat, undefined, "2026-12-22", 2025);
ok(shownM && shownM.mode === "replace" && shownM.name === "Schwab" && shownM.was === "Bank of America", "MasTec page: Schwab, changed from Bank of America");
// 2. positives / negatives
for (const c of fx.positive) {
  const r = extractRkChange(c.text);
  ok(r && r.toFirm === c.toFirm && (!c.fromFirms || JSON.stringify(r.fromFirms) === JSON.stringify(c.fromFirms)) &&
    (!c.eff || r.eff === c.eff) && (!c.toName || r.toName === c.toName) && (!c.to || r.to === c.to) && (!c.quote || r.quote === c.quote), `positive: ${c.why} (got ${r && r.toFirm} / ${r && r.fromFirms} / ${r && r.toName})`);
}
for (const c of fx.negative) {
  const r = extractRkChange(c.text);
  ok(r === null, `negative: ${c.why}${r ? ` (got ${r.from} -> ${r.to})` : ""}`);
}
// 3. display decision
for (const c of fx.shown) {
  const r = rkChangeShown(c.provider, { rkChange: m }, c.featFb || undefined, c.today, c.planYear);
  const good = c.mode === null ? r === null : r && r.mode === c.mode && r.name === c.name && (!c.was || r.was === c.was) && (!c.when || r.when === c.when);
  ok(good, `shown: ${c.why} (got ${r ? r.mode + " " + r.name : "null"})`);
}
// 4. twin
const body = (src, indent) => {
  const a = src.indexOf("/* RKCHANGE-SHOWN BEGIN */"), b = src.indexOf("/* RKCHANGE-SHOWN END */");
  if (a < 0 || b < 0) throw new Error("RKCHANGE-SHOWN markers missing");
  return src.slice(a, b).split("\n").map((l) => (indent ? l.replace(/^ {2}/, "") : l)).join("\n").trim();
};
ok(body(readFileSync(new URL("../app.js", import.meta.url), "utf8"), true) === body(readFileSync(new URL("./lib-rkshown.mjs", import.meta.url), "utf8"), false),
  "app.js rkChangeShown is byte-identical to lib-rkshown.mjs");
if (fail) { console.log(`\n${fail} FAILED`); process.exit(1); }
console.log("\nrk-change-test: all green");
