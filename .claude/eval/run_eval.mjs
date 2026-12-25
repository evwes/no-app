#!/usr/bin/env node
/* wampo RSI EVAL — the deterministic ratchet (2026-12-16).
 *
 * Runs the PRODUCTION parser (lib-4i parse4i + extractPlanFeatures, called
 * with the arguments fetch-4i passes) over the cached pdftotext of every
 * golden filing, decides each field's state with the PAGE's own rules
 * (lib-ledger's cells; fetch-4i's isConfident, sliced from the shipped file,
 * never retyped), and scores it against .claude/eval/golden_set.json.
 *
 * Metrics:
 *   Precision     definitive answers that are correct / definitive answers made
 *   Coverage      correct definitive answers / fields the golden set says are knowable
 *   Quote %       produced quotes that occur verbatim in the filing AND contain a golden anchor
 *   Reconcile %   fund-list fields whose publish/withhold decision is right
 *   Holdbacks     definitive answers given where the golden set says withheld/partial/absent
 *
 * THE RATCHET. Known failures live in baseline.json. The run FAILS (exit 1)
 * on any failure NOT in the baseline — a regression, a new false positive, a
 * new holdback violation. A baseline entry that now passes is reported so it
 * can be removed (`--write-baseline`), which only ever tightens the bar.
 *
 * Run: node .claude/eval/run_eval.mjs [--ocr] [--json out.json] [--write-baseline]
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse4i, extractPlanFeatures } from "../../scripts/lib-4i.mjs";
import { matchCell, vestingCell, contributionsCell, custodianCell } from "../../scripts/lib-ledger.mjs";
import { loadPlans } from "../../scripts/lib-schema.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const argv = process.argv.slice(2);
const flag = (k) => argv.includes(k);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };

/* fetch-4i's publish band, SLICED from the shipped file: fetch-4i runs on
 * import, so it cannot be imported, and a retyped copy is how a harness
 * silently stops measuring what production does. */
const f4 = readFileSync(path.join(ROOT, "scripts/fetch-4i.mjs"), "utf8");
const icS = f4.indexOf("function isConfident(parsed) {");
const icE = f4.indexOf("\n}\n", icS);
if (icS < 0 || icE < 0) throw new Error("run_eval: isConfident moved in fetch-4i.mjs — re-slice it, never retype it");
const isConfident = new Function(`${f4.slice(icS, icE + 2)}; return isConfident;`)();

const golden = JSON.parse(readFileSync(path.join(HERE, "golden_set.json"), "utf8"));
const baseFile = path.join(HERE, "baseline.json");
const baseline = existsSync(baseFile) ? new Set(JSON.parse(readFileSync(baseFile, "utf8")).failures) : new Set();

const norm = (s) => String(s || "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
let store = null;
const storeRow = (einpn) => {
  if (!store) { const d = loadPlans(); store = { d, by: new Map(d.rows.map((r) => [`${d.get(r, "ein")}|${d.get(r, "pn")}`, r])) }; }
  const r = store.by.get(einpn);
  return r ? { recordkeeper: store.d.get(r, "recordkeeper") || "" } : null;
};

const M = { made: 0, correct: 0, knowable: 0, quotes: 0, quotesOk: 0, recon: 0, reconOk: 0, holdback: 0 };
const failures = [];
const fail = (g, field, kind, detail) => failures.push({ key: `${g.id}:${field}:${kind}`, detail });

for (const g of golden.filings) {
  if (g.ocr && !flag("--ocr")) { console.log(`skip  ${g.id} (read through OCR in production; --ocr to include)`); continue; }
  const tf = path.join(HERE, "text", `${g.ack}.txt.gz`);
  if (!existsSync(tf)) throw new Error(`${g.id}: no cached text — run node .claude/eval/fetch_text.mjs`);
  const text = gunzipSync(readFileSync(tf)).toString("utf8");
  const ntext = norm(text);
  const parsed = parse4i(text, g.assetsEOY, g.sponsor, g.codes);
  const ft = extractPlanFeatures(text, g.sponsor || "") || {};
  const plan = { sf: false, codes: g.codes, ...(storeRow(g.einpn) || {}) };
  const funds = Array.isArray(parsed.funds) ? parsed.funds : [];

  /* what the page would SAY for each field: [state, value, quote] */
  const said = {
    recordkeeper: (() => { const c = custodianCell(plan); return [c.state, c.value, null]; })(),
    match: (() => { const c = matchCell(plan, ft); return [c.state, c.state === "published" ? c.value : null, ft.matchText || null]; })(),
    vesting: (() => { const c = vestingCell(plan, ft); return [c.state, c.state === "published" ? c.value : null, ft.vestingText || null]; })(),
    roth: [ft.roth ? "published" : contributionsCell(plan, ft).state, ft.roth ? true : null, ft.rothText || null],
    afterTax: [ft.afterTax ? "published" : contributionsCell(plan, ft).state, ft.afterTax ? true : null, ft.afterTaxText || null],
    loans: [ft.loans ? "published" : "absent", ft.loans ? true : null, ft.loansText || null],
    brokerage: (() => { const y = /2R/.test(g.codes) || funds.some((f) => /brokerage/i.test(String(f.type || ""))) || !!ft.sdbaBrand; return [y ? "published" : "not_stated", y ? true : null, null]; })(),
    fundList: [isConfident(parsed) ? "published" : "withheld", funds, null],
  };

  for (const [field, want] of Object.entries(g.fields)) {
    const [state, value, quote] = said[field] || ["absent", null, null];
    const definitive = state === "published";
    if (definitive) M.made++;
    if (field === "fundList") {
      M.recon++;
      const okState = (want.state === "published") === definitive;
      let ok = okState;
      if (!okState) fail(g, field, want.state === "published" ? "withheld-wrongly" : "published-wrongly", `page would ${definitive ? "publish" : "withhold"} ${funds.length} rows`);
      if (okState && definitive) {
        const sum = funds.reduce((a, f) => a + (+f.value || 0), 0);
        if (want.n != null && funds.length !== want.n) { ok = false; fail(g, field, "row-count", `${funds.length} rows, expected ${want.n}`); }
        if (want.sum != null && sum !== want.sum) { ok = false; fail(g, field, "sum", `${sum}, expected ${want.sum}`); }
        for (const nm of want.must_include || []) if (!funds.some((f) => norm(f.name) === norm(nm))) { ok = false; fail(g, field, "missing-row", nm); }
      }
      if (ok) M.reconOk++;
      if (want.state === "published") { M.knowable++; if (ok && definitive) M.correct++; }
      else if (definitive) M.holdback++;
      continue;
    }
    if (want.state === "published") {
      M.knowable++;
      if (!definitive) { fail(g, field, "miss", `page says ${state}`); continue; }
      const accept = (want.value_accept || []).map((v) => (typeof v === "string" ? norm(v) : v));
      const got = typeof value === "string" ? norm(value) : value;
      if (!accept.includes(got)) { fail(g, field, "wrong-value", `${JSON.stringify(value)} not in ${JSON.stringify(want.value_accept)}`); continue; }
      if (want.quote_anchors && want.quote_anchors.length) {
        M.quotes++;
        const q = norm(quote);
        let grounded = !!q && ntext.includes(q);
        /* v221: a vesting TABLE is published in the parser's documented
         * rendering, "Vesting schedule as filed — 2 yr: 20%, …", optionally
         * after the verbatim sentence that states a second rule. That
         * rendering is not a substring of any filing by construction, so it is
         * grounded when its verbatim prefix IS in the filing and every
         * percentage it renders appears there — never by the rendering itself. */
        const tq = !grounded && q && /^(.*?)\s*(?:…\s*)?vesting schedule as filed — (.+)$/.exec(q);
        if (tq) {
          const pre = tq[1].replace(/…\s*$/, "").trim();
          const pcts = [...tq[2].matchAll(/(\d{1,3})%/g)].map((x) => x[1]);
          grounded = (!pre || ntext.includes(pre)) && pcts.length > 0
            && pcts.every((n) => new RegExp(`(?:^|[^\\d.])${n} ?%?(?:[^\\d]|$)`).test(ntext));
        }
        /* v222: a quote that EXCERPTS two sentences joins them with " … " (a
         * plan with a safe-harbor match AND a discretionary one quotes both).
         * Grounded only when EVERY piece is verbatim in the filing — the join
         * itself is the only thing that is not. */
        if (!grounded && q && q.includes("…")) {
          const pieces = q.split("…").map((x) => x.trim()).filter((x) => x.length);
          grounded = pieces.length > 1 && pieces.every((x) => x.length >= 20 && ntext.includes(x));
        }
        const anchored = !!q && want.quote_anchors.some((a) => q.includes(norm(a)));
        if (!grounded) { fail(g, field, "quote-not-in-filing", String(quote).slice(0, 120)); continue; }
        if (!anchored) { fail(g, field, "quote-wrong-sentence", String(quote).slice(0, 120)); continue; }
        M.quotesOk++;
      }
      M.correct++;
    } else if (definitive) {
      M.holdback++;
      fail(g, field, "holdback-violation", `golden says ${want.state}; page says ${JSON.stringify(value)}`);
    }
  }
}

const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");
const precision = M.made ? M.correct / M.made : 1;
console.log("\nwampo RSI eval");
console.log(`  Precision     ${pct(M.correct, M.made)}   (${M.correct}/${M.made} definitive answers correct)`);
console.log(`  Coverage      ${pct(M.correct, M.knowable)}   (${M.correct}/${M.knowable} knowable fields answered correctly)`);
console.log(`  Quote %       ${pct(M.quotesOk, M.quotes)}   (${M.quotesOk}/${M.quotes} quotes verbatim AND from the right sentence)`);
console.log(`  Reconcile %   ${pct(M.reconOk, M.recon)}   (${M.reconOk}/${M.recon} fund lists published/withheld correctly)`);
console.log(`  Holdbacks     ${M.holdback} violation(s)`);

const now = failures.map((f) => f.key);
const fresh = failures.filter((f) => !baseline.has(f.key));
const fixed = [...baseline].filter((k) => !now.includes(k));
console.log(`\n  failures: ${failures.length} (${failures.length - fresh.length} known in baseline, ${fresh.length} NEW)`);
for (const f of failures) console.log(`    ${baseline.has(f.key) ? "known" : "NEW  "}  ${f.key}  — ${f.detail}`);
if (fixed.length) { console.log(`\n  RATCHET: ${fixed.length} baseline failure(s) now pass — tighten with --write-baseline:`); for (const k of fixed) console.log(`    fixed  ${k}`); }

if (opt("--json")) writeFileSync(opt("--json"), JSON.stringify({ metrics: M, precision, failures, fixed }, null, 1));
if (flag("--write-baseline")) {
  writeFileSync(baseFile, JSON.stringify({ _note: "Known failures. Only ever SHRINK this list: a key may be added only with an owner-visible reason in .claude/learnings.md.", failures: now.sort() }, null, 1) + "\n");
  console.log(`\n  baseline written: ${now.length} known failure(s)`);
  process.exit(0);
}
if (fresh.length) { console.log(`\nrun_eval: FAIL — ${fresh.length} failure(s) not in the baseline`); process.exit(1); }
console.log("\nrun_eval: OK — no failure beyond the known baseline");
