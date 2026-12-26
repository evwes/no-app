#!/usr/bin/env node
/* wampo — a MERGED share class shows its successor's figures, labelled
 * (2026-12-17). FIVFX merged in 2025 into the Retail Class of Fidelity Advisor
 * International Capital Appreciation Fund (FICQX); data/fund-facts.json records
 * `successor` with the SEC proxy that states it. This pins:
 *   1. a filed name resolving to FIVFX renders FIVFX, mergedInto FICQX, and
 *      FICQX's own sourced YTD;
 *   2. an unmerged row (VFIAX) is untouched — mergedInto null;
 *   3. the checker REFUSES each broken successor shape, by name.
 * Usage: node scripts/fund-merged-test.mjs */
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRenderer } from "./apppath.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let bad = 0;
const say = (ok, msg) => { console.log(`  ${ok ? "ok  " : "FAIL"}  ${msg}`); if (!ok) bad++; };

const R = buildRenderer({ appjs: path.join(ROOT, "app.js") });
const plan = { ein: "000000000", pn: "001", assets: 1e8 };
const row = (name, iss) => R.renderRow(plan, { name: R.clean(name), nameRaw: name, iss, type: "Mutual fund", value: 1e6 }, "menu", 1e8);

const facts = JSON.parse(readFileSync(path.join(ROOT, "data", "fund-facts.json"), "utf8")).funds;
const m = row("International Capital Appreciation Fund", "Fidelity");
say(m.tk === "FIVFX", `merged row keeps the filed ticker FIVFX (got ${m.tk})`);
say(m.mergedInto === "FICQX", `merged row names its successor FICQX (got ${m.mergedInto})`);
say(!!(m.ytdSourced && m.ytdSourced.ytd === facts.FICQX.ytd), `merged row prints FICQX's own YTD ${facts.FICQX.ytd} (got ${m.ytdSourced && m.ytdSourced.ytd})`);
/* 2026-12-26: the Fidelity Advisor reorganizations into Select Portfolios and
 * the Fidelity-branded funds (SEC notice per family in statusSource). The
 * motivating row, by its filed spelling: the page printed FIKHX — a symbol
 * Fidelity no longer lists — with no figure at all. */
/* carried out of the store (data/lineups/54.json, ack
 * 20260805091937NAL0002775328001) with its merge-decided `tkd`, because the
 * symbol is decided at merge and a synthetic name alone never reaches it */
const z = R.renderRow(plan, { name: R.clean("Fidelity Advisor T echnology Fund (Z)"), nameRaw: "Fidelity Advisor T echnology Fund (Z)",
  type: "", value: 25424, stk: "FIKHX", tkd: "FIKHX:s" }, "menu", 1e8);
say(z.tk === "FIKHX" && z.mergedInto === "FFOTX", `Advisor Technology Z keeps FIKHX and names FFOTX (got ${z.tk}, ${z.mergedInto})`);
say(!!(z.ytdSourced && z.ytdSourced.ytd === facts.FFOTX.ytd), `FIKHX row prints FFOTX's own YTD ${facts.FFOTX.ytd} (got ${z.ytdSourced && z.ytdSourced.ytd})`);
const lq = row("MassMutual US Government Money Market Fund", "");
say(lq.tk === "MKSXX" && lq.liquidated === true, `liquidated fund is labelled (${lq.tk}, liquidated=${lq.liquidated})`);
say(lq.erShown == null, `liquidated fund shows no fee — the pattern estimate is withdrawn (got ${lq.erShown})`);
/* every merged entry must reach the browser as {into}, its successor shipped */
const asset = readFileSync(path.join(ROOT, "fund-facts.js"), "utf8");
for (const [tk, e] of Object.entries(facts)) if (e.successor) {
  say(asset.includes(`"${tk}":{"into":"${e.successor}"}`) && new RegExp(`"${e.successor}":\\{"(er|ytd)`).test(asset),
    `${tk} ships as {into: ${e.successor}} and ${e.successor} ships with a figure`);
}
const c = row("Vanguard 500 Index Admiral", "");
say(c.tk === "VFIAX" && c.mergedInto === null, `control: an unmerged row has no successor (${c.tk}, ${c.mergedInto})`);

const doc = JSON.parse(readFileSync(path.join(ROOT, "data", "fund-facts.json"), "utf8"));
const tmp = path.join(os.tmpdir(), "wampo-merged-test.json");
for (const [label, mut] of [
  ["successor not an entry", (e) => { e.successor = "ZZZZZ"; }],
  ["successor is itself", (e) => { e.successor = "FIVFX"; }],
  ["entry with a successor carries its own ytd", (e) => { e.ytd = 1; e.ytdAsOf = "2026-07-31"; e.ytdSource = "https://www.sec.gov/x"; }],
  ["successor without a merged/renamed status", (e) => { delete e.status; }],
]) {
  const d = JSON.parse(JSON.stringify(doc)); mut(d.funds.FIVFX); writeFileSync(tmp, JSON.stringify(d));
  let refused = false;
  try { execFileSync("node", [path.join(ROOT, "scripts", "fund-facts-check.mjs"), tmp], { maxBuffer: 1 << 28, stdio: "pipe" }); } catch { refused = true; }
  say(refused, `checker refuses: ${label}`);
}
console.log(bad ? `fund-merged-test: ${bad} FAILURE(S)` : "fund-merged-test: OK");
process.exit(bad ? 1 : 0);
