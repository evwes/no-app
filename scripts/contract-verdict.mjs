#!/usr/bin/env node
/* wampo — MEASURE EVERY GOAL IN docs/contract.json AND GIVE IT A VERDICT.
 *
 * The daily cycle runs this FIRST (owner directive 2026-12-18). It replaces
 * "nothing worth shipping" with a verdict per goal, so a quiet day says WHY:
 *
 *   met          the acceptance condition holds
 *   progressing  not met, and the metric improved against the last recorded run
 *   stalled      not met, and no improvement across the last STALL_RUNS runs —
 *                the cycle must question the diagnosis, the source or the
 *                check, and record what it concludes as a hypothesis
 *   blocked      not met, and the contract names an external dependency
 *   unmeasured   no instrument produced a number — itself a finding
 *   new          not met, too little history to judge progress
 *
 * Each run appends one line to docs/contract-history.jsonl (date + metrics),
 * which is what lets "stalled" be detected rather than asserted.
 *
 * Usage: node scripts/contract-verdict.mjs [--fast] [--no-record] [--json]
 *   --fast       skip the 5-minute fund-gap walk (fund_figures reads unmeasured)
 *   --no-record  do not append to the history
 */
import { readFileSync, appendFileSync, existsSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildLedger, score } from "./lib-ledger.mjs";
import { loadPlans } from "./lib-schema.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const FAST = argv.includes("--fast");
const STALL_RUNS = 3;
const C = JSON.parse(readFileSync(`${ROOT}/docs/contract.json`, "utf8"));
const HIST = `${ROOT}/docs/contract-history.jsonl`;
const today = new Date().toISOString().slice(0, 10);
const days = (d) => Math.round((Date.parse(today) - Date.parse(d)) / 86400000);
const SELFTEST = argv.includes("--selftest");
const m = {};
const why = {};
const tryM = (k, f) => { if (SELFTEST) { m[k] = null; return; } try { m[k] = f(); } catch (e) { m[k] = null; why[k] = String(e.message || e).slice(0, 160); } };

/* searchable: every universe plan is in the boot list the search reads */
tryM("plans.unlisted", () => {
  const d = loadPlans();
  const list = JSON.parse(readFileSync(`${ROOT}/plans-list.json`, "utf8"));
  if (!list.count) throw new Error("plans-list.json has no count");
  return d.rows.length - list.count;
});

/* plan_fields: the field ledger's one scalar */
tryM("ledger.overall", () => +score(buildLedger()).overall.toFixed(4));

/* fund_figures: printed tickers with no figure, after removing rows that are
 * company stock by name (a HEURISTIC, reported as such) */
tryM("funds.unexplainedSlots", () => {
  if (FAST) throw new Error("--fast: fund-gap walk skipped");
  const out = path.join(mkdtempSync(path.join(os.tmpdir(), "wampo-contract-")), "gaps.json");
  execFileSync("node", [`${ROOT}/scripts/fund-ticker-gaps.mjs`, out], { stdio: "pipe", maxBuffer: 1 << 26, timeout: 1500000 });
  const g = JSON.parse(readFileSync(out, "utf8")).tickers.filter((x) => x.stale === null);
  /* company stock has no fund fee or return: judged by the page's own row
   * TYPE first (a "Leidos Common Stock Fund" row is typed company stock),
   * and by the name only where no type was recorded */
  const stockish = (x) => /company stock|employer (?:stock|securit)|common stock/i.test(x.type || "")
    || (!x.type && /stock|common|\binc\b|corp|plc|company|class a$|shares$/i.test(x.ex) && !/fund|portfolio|index|etf|trust/i.test(x.ex));
  const left = g.filter((x) => !stockish(x));
  m["funds.neverSourced"] = g.length;
  return left.reduce((a, x) => a + x.slots, 0);
});

/* fund_identity: no daily instrument yet — reported, not invented */
tryM("funds.namelessShare", () => {
  if (FAST) throw new Error("--fast: fund-identity walk skipped");
  const r = JSON.parse(execFileSync("node", [`${ROOT}/scripts/fund-identity-size.mjs`, "--json"], { encoding: "utf8", maxBuffer: 1 << 26, timeout: 2400000 }));
  // the price measure is kept as a tracked number; the goal measures naming
  m["funds.untickeredShare"] = r.untickeredShare;
  return r.namelessShare;
});

/* ticker_correctness (owner directive 2026-12-22): fund rows whose published
 * EXACT ticker is a different share class than the one the filing states, as
 * counted daily by scripts/page-filing-check.mjs (docs/page-filing-check.json,
 * committed by .github/workflows/page-filing-check.yml). Only the tiers where
 * the stated class IS registered count — the "-unregistered" tiers are weaker
 * evidence and are tracked, not scored. A report older than 3 days is a dead
 * instrument, so the metric reads unmeasured rather than stale. */
tryM("tickers.wrongClassRows", () => {
  const r = JSON.parse(readFileSync(`${ROOT}/docs/page-filing-check.json`, "utf8"));
  const age = (Date.now() - Date.parse(r.generated)) / 86400000;
  if (!(age <= 3)) throw new Error(`page-filing-check report is ${age.toFixed(1)} days old`);
  const t = r.types || {};
  const rows = (k) => (t[k] && t[k].rows) || 0;
  m["tickers.wrongClassReaders"] = ((t["1 stated-class: base-class"] || {}).readers || 0) + ((t["1 stated-class: contradicts"] || {}).readers || 0);
  return rows("1 stated-class: base-class") + rows("1 stated-class: contradicts");
});

/* independent_agreement: the 11-K cross-check's last result */
tryM("k11.agreeShare", () => {
  const r = JSON.parse(readFileSync(`${ROOT}/docs/sec-11k-compare.json`, "utf8"));
  if (!r.sameYear) throw new Error("sec-11k-compare.json has no same-year plans");
  // re-run daily by page-filing-check.yml; an old file is a stopped job, not a score
  const age = (Date.now() - Date.parse(r.generated)) / 86400000;
  if (!(age <= 3)) throw new Error(`sec-11k-compare.json is ${isNaN(age) ? "undated" : age.toFixed(1) + " days old"}`);
  m["k11.disagree"] = r.disagree; m["k11.rescue"] = (r.rescue || []).length;
  return +(r.agree / r.sameYear).toFixed(4);
});

/* accuracy_findings: the audit's HIGH count on the newest coverage line */
tryM("audit.high", () => {
  const lines = readFileSync(`${ROOT}/docs/coverage-history.jsonl`, "utf8").trim().split("\n");
  const last = JSON.parse(lines[lines.length - 1]);
  if (typeof last.high !== "number") throw new Error("newest coverage line has no `high`");
  return last.high;
});

/* fresh_returns: age of the newest SEC-sourced YTD */
tryM("freshness.secReturnAgeDays", () => {
  const f = JSON.parse(readFileSync(`${ROOT}/data/fund-facts.json`, "utf8")).funds;
  const ds = Object.values(f).filter((e) => /sec\.gov/.test(String(e.ytdSource || "")) && e.ytdAsOf).map((e) => e.ytdAsOf).sort();
  if (ds.length < 1000) throw new Error(`only ${ds.length} SEC-sourced YTDs — a failed read`);
  return days(ds[ds.length - 1]);
});

/* delivered: Pages built main's HEAD (needs gh; unmeasured without it) */
tryM("site.deployedHead", () => {
  const head = execFileSync("git", ["rev-parse", "origin/main"], { cwd: ROOT, encoding: "utf8" }).trim();
  const runs = JSON.parse(execFileSync("gh", ["api", `repos/evwes/no-app/actions/runs?head_sha=${head}&per_page=20`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  const pages = runs.workflow_runs.find((r) => r.name === "pages build and deployment");
  if (!pages) throw new Error(`no Pages run on main HEAD ${head.slice(0, 8)} yet`);
  return pages.conclusion === "success" ? 1 : 0;
});

/* blocked goals: their numbers are stated facts until the blocker moves */
if (!SELFTEST) m["cit.blockedFamilies"] = 2;
m["sf.menuPlans"] = 0;

const hist = existsSync(HIST) ? readFileSync(HIST, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
const better = (g, a, b) => (g.direction === "up" ? a > b : a < b);
function judge(g, v, prev) {
  const a = g.acceptance || {};
  const met = v != null && (a.min == null || v >= a.min) && (a.max == null || v <= a.max);
  if (v == null) return "unmeasured";
  if (met) return "met";
  if (g.blocked_by) return "blocked";
  if (prev.length === 0) return "new";
  const back = prev[Math.max(0, prev.length - STALL_RUNS)];
  if (better(g, v, prev[prev.length - 1]) || better(g, v, back)) return "progressing";
  return prev.length >= STALL_RUNS ? "stalled" : "new";
}
if (argv.includes("--selftest")) {
  const up = { direction: "up", acceptance: { min: 0.9 } }, down = { direction: "down", acceptance: { max: 10 } };
  const cases = [
    [up, 0.95, [], "met"], [up, null, [0.5], "unmeasured"], [{ ...up, blocked_by: "x" }, 0.5, [0.5, 0.5, 0.5], "blocked"],
    [up, 0.5, [], "new"], [up, 0.6, [0.5], "progressing"], [up, 0.5, [0.5, 0.5, 0.5], "stalled"],
    [up, 0.5, [0.4, 0.5, 0.5], "progressing"], [up, 0.5, [0.5, 0.5], "new"], [up, 0.49, [0.5, 0.5, 0.5], "stalled"],
    [down, 50, [60, 55, 50], "progressing"], [down, 50, [50, 52, 50], "stalled"], [down, 50, [50, 50, 50], "stalled"], [down, 40, [50, 50, 50], "progressing"],
    [up, 0.5, [0.4, 0.45, 0.5], "progressing"], [up, 0.5, [0.5, 0.6, 0.5], "stalled"],
  ];
  let bad = 0;
  for (const [g, v, prev, want] of cases) { const got = judge(g, v, prev); if (got !== want) { bad++; console.log(`  FAIL ${JSON.stringify([g.direction, v, prev])} -> ${got}, want ${want}`); } }
  console.log(bad ? `contract-verdict selftest: ${bad} FAILURE(S)` : `contract-verdict selftest: ${cases.length} cases OK`);
  process.exit(bad ? 1 : 0);
}
const verdicts = C.goals.map((g) => {
  const v = m[g.metric];
  const a = g.acceptance || {};
  const prev = hist.map((h) => h.m && h.m[g.metric]).filter((x) => x != null);
  const verdict = judge(g, v, prev);
  return { id: g.id, metric: g.metric, value: v, acceptance: a, verdict, proposed: !!g.proposed,
    reason: v == null ? why[g.metric] : verdict === "blocked" ? g.blocked_by : null };
});

if (!argv.includes("--no-record")) appendFileSync(HIST, JSON.stringify({ d: today, m }) + "\n");
if (argv.includes("--json")) { console.log(JSON.stringify({ d: today, verdicts, m }, null, 1)); process.exit(0); }

const fmt = (v) => (v == null ? "—" : typeof v === "number" && v < 1 && v > 0 ? (v * 100).toFixed(2) + "%" : Number(v).toLocaleString());
const acc = (a) => [a.min != null ? `>= ${fmt(a.min)}` : null, a.max != null ? `<= ${fmt(a.max)}` : null].filter(Boolean).join(" ");
console.log(`wampo CONTRACT VERDICT — ${today}\n`);
for (const v of verdicts) {
  console.log(`  ${v.verdict.toUpperCase().padEnd(11)} ${v.id.padEnd(22)} ${fmt(v.value).padStart(12)}  (accept ${acc(v.acceptance)}${v.proposed ? ", proposed" : ""})`);
  if (v.reason) console.log(`              ${v.reason}`);
}
const stalled = verdicts.filter((v) => v.verdict === "stalled");
const open = verdicts.filter((v) => !["met", "blocked"].includes(v.verdict));
console.log(`\n  ${verdicts.filter((v) => v.verdict === "met").length} met, ${open.length} open, ${verdicts.filter((v) => v.verdict === "blocked").length} blocked`);
if (stalled.length) console.log(`  STALLED: ${stalled.map((v) => v.id).join(", ")} — question the diagnosis, the source or the check; record the conclusion in contract.json's hypotheses.`);
if (m["k11.disagree"]) console.log(`  11-K: ${m["k11.disagree"]} plans disagree with the SEC's tagged schedule; ${m["k11.rescue"]} rescue candidates.`);
