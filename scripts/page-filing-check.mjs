#!/usr/bin/env node
/* wampo — DOES THE PAGE AGREE WITH ITS OWN FILING? (owner directive 2026-12-22)
 *
 * WHY THIS EXISTS. On ONE plan — MasTec, EIN 650829355 PN 002, ack
 * 20260629150942NAL0011863169002 — the owner found four defects that every
 * check in this repo passed, because every check compares TOTALS or COUNTS and
 * none compares a page against the filing it was drawn from:
 *   (a) recordkeeper published as the OLD provider (Bank of America) though
 *       the audited notes say Schwab took over 2025-10-01 and Schedule C lists
 *       BOTH with code 15;
 *   (b) loans "not stated" though Schedule H line 1c(8) carries $20.3M;
 *   (c) fund rows with abbreviated names and no ticker;
 *   (d) a WRONG SHARE CLASS: filed "FIDELITY LOW PRICED STK FND K6" published
 *       as FLPSX (the retail class) with the retail fee under a ✓ — K6 is FLKSX.
 *
 * This is the instrument, not the fix. One pass over every plan and every
 * published fund row, through the page's OWN functions:
 *   - rows: `renderRow` sliced from app.js by scripts/apppath.mjs, tab "menu",
 *     over the page's serving rule (servedLineup, lib-ledger.mjs), exactly as
 *     scripts/fund-identity-size.mjs does;
 *   - the crawlable pages (build-seo-pages.mjs) print NO ticker and NO fee
 *     column, so finding types 1 and 2 are report-only BY CONSTRUCTION; they
 *     print the same `recordkeeper` field, so type 4 is counted on both
 *     surfaces (a page in p/ is grepped for the published name, the artifact
 *     rather than a proxy for it).
 *
 * FINDING TYPES (each counted in plans / rows / readers = distinct
 * participants of the plans that SEE the row, master-trust rows resolved
 * through their member plans):
 *   1 stated-class   the filed name states a share class (vocabulary SLICED
 *                    from match-sec-tickers.mjs CLASS_HINTS, never retyped)
 *                    and the published, NON-asterisked ticker is registered
 *                    (sec-funds.json) as a class that does not state it.
 *                    Tiers: contradicts (ticker names another class),
 *                    base-class (ticker's class field is the bare series name —
 *                    FLPSX), alias-inst-i (Institutional vs Class I — a house
 *                    may call one the other; read before believing),
 *                    unread-class (ticker class carries a word CLASS_HINTS
 *                    cannot read), not-in-registry (separate, not a mismatch).
 *                    Plus how many show a fee under a ✓ (erSourced): that
 *                    sourced fee belongs to the wrong class.
 *   2 no-ticker      shown type "Mutual fund", no ticker: all-caps abbreviated
 *                    / all-caps full / mixed-case.
 *   3 menu-vs-schH   cross-reference only: the page's own coverageBand
 *                    (lib-disclose) on an own-filing menu.
 *   4 recordkeeper   (a) Schedule C names >=2 distinct providers (by the
 *                    pipeline's own brand rule, sliced from build-data.mjs)
 *                    coded 15 or 64 — a likely change of recordkeeper;
 *                    (b) the published recordkeeper's own Schedule C rows
 *                    carry neither 15 nor 64 (auditor / consultant / broker
 *                    published as recordkeeper).
 *   5 loans          the page says loans unknown while the store says the plan
 *                    holds participant loans. The store field does not exist
 *                    yet; the check tolerates its absence and says UNMEASURED.
 *
 * CONTROLS (a control that cannot fail is decorative): `--controls` runs one
 * must-flag and one must-not-flag case per finding type through the SAME
 * classifier functions the walk uses, and exits 1 by name on any miss. The full
 * run runs the selftest first, then PINS MasTec: its FLPSX row must be a
 * stated-class finding, its K row a no-ticker finding, and the plan a
 * two-recordkeeper finding — the script throws if any is absent.
 *
 * Usage:
 *   node scripts/page-filing-check.mjs [--top N] [--json]
 *   node scripts/page-filing-check.mjs --controls   (the fast mode; NOT --selftest,
 *        which match-sec-tickers.mjs intercepts at import and exits on)
 *   node scripts/page-filing-check.mjs --history-gate   (exit 1 when any type's
 *        readers rose >5% over the previous history line; used by the workflow)
 * --json writes docs/page-filing-check.json and appends one line to
 * docs/page-filing-history.jsonl.
 */
import { readFileSync, readdirSync, existsSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { norm } from "./match-sec-tickers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const TOP = Number(argv[argv.indexOf("--top") + 1]) || 12;

/* ------------------------------------------------------------------------
 * SLICED VOCABULARIES — taken as source text from the files that own them.
 * ---------------------------------------------------------------------- */
function sliceArray(file, head, what) {
  const src = readFileSync(path.join(ROOT, file), "utf8");
  const a = src.indexOf(head);
  if (a < 0) throw new Error(`page-filing-check: ${what} not found in ${file} (${head})`);
  const b = src.indexOf("\n];", a);
  if (b < 0) throw new Error(`page-filing-check: end of ${what} not found in ${file}`);
  return new Function(`return ${src.slice(a + head.length - 1, b + 3).replace(/;$/, "")};`)();
}
const CLASS_HINTS = sliceArray("scripts/match-sec-tickers.mjs", "const CLASS_HINTS = [", "CLASS_HINTS");
if (CLASS_HINTS.length < 20 || !CLASS_HINTS.some(([k]) => k === "k6") || !CLASS_HINTS.some(([k]) => k === "admiral"))
  throw new Error(`page-filing-check: CLASS_HINTS slice looks wrong (${CLASS_HINTS.length} entries)`);
const RK_BRANDS = sliceArray("scripts/build-data.mjs", "const RK_BRANDS = [", "RK_BRANDS");
const RK_ALIASES = (() => {
  const src = readFileSync(path.join(ROOT, "scripts/build-data.mjs"), "utf8");
  const m = src.match(/const RK_ALIASES = (\[\[.*?\]\]);/);
  if (!m) throw new Error("page-filing-check: RK_ALIASES not found in build-data.mjs");
  return new Function(`return ${m[1]};`)();
})();
if (!RK_BRANDS.some(([, b]) => b === "Bank of America") || !RK_BRANDS.some(([, b]) => b === "Schwab"))
  throw new Error("page-filing-check: RK_BRANDS slice looks wrong");
/* build-data.mjs's brandOf, the display rule that produced `recordkeeper`. */
export function brandOf(name) {
  for (const [re, brand] of RK_BRANDS) if (re.test(name)) return brand;
  for (const [re, brand] of RK_ALIASES) if (re.test(name)) return brand;
  return String(name || "").toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).slice(0, 40);
}

export const hintsOf = (s) => { const t = norm(s); return CLASS_HINTS.filter(([, re]) => re.test(t)).map(([k]) => k); };

/* ------------------------------------------------------------------------
 * THE SEC REGISTRY — ticker -> { series, cls, hints }
 *
 * The TICKER side is read with one addition the filed side does not get: a
 * registry class written "<x> Class" ("Large-Cap Growth Fund-I Class", T. Rowe
 * Price's form) is also read as "Class <x>", because CLASS_HINTS only knows the
 * class-first order and without this every T. Rowe I class reads as no class.
 * The vocabulary itself is untouched; only the registry string is re-spelled.
 * ---------------------------------------------------------------------- */
let REG = null, SERIES = null;
const tickerHints = (cls) => [...new Set([...hintsOf(cls), ...hintsOf(String(cls).replace(/\b([a-z0-9]{1,2})\s+class\b/gi, "class $1"))])];
export function registry() {
  if (REG) return REG;
  const j = JSON.parse(readFileSync(path.join(ROOT, "sec-funds.json"), "utf8"));
  if (!Array.isArray(j.funds) || j.funds.length < 10000) throw new Error("page-filing-check: sec-funds.json has no .funds array");
  REG = new Map(); SERIES = new Map();
  for (const [series, tk, , cls] of j.funds) {
    if (!tk || REG.has(tk)) continue;
    const e = { tk, series, cls: String(cls || ""), hints: tickerHints(cls || "") };
    REG.set(tk, e);
    if (!SERIES.has(series)) SERIES.set(series, []); SERIES.get(series).push(e);
  }
  return REG;
}
/* WHICH TICKER WOULD STATE THE FILED CLASS? Same series first; then a SIBLING
 * series whose name holds every token of this one's plus the class token —
 * Fidelity registers K6 as its own series ("Fidelity Low-Priced Stock K6
 * Fund", FLKSX) beside the base fund, so a same-series search alone would call
 * MasTec's K6 "unregistered". Cached per (series, hint). */
const RIGHT = new Map();
const seriesTokens = (series) => norm(String(series.split(" :: ")[1] || series)).split(" ").filter((w) => w && w !== "fund" && w !== "funds");
export function rightTickersFor(tk, hints) {
  const reg = registry().get(tk); if (!reg) return [];
  const ck = reg.series + "\u0000" + hints.join("/");
  if (RIGHT.has(ck)) return RIGHT.get(ck);
  let out = SERIES.get(reg.series).filter((e) => e.tk !== tk && e.hints.some((h) => hints.includes(h))).map((e) => e.tk);
  if (!out.length) {
    const base = seriesTokens(reg.series);
    for (const [series, es] of SERIES) {
      if (series === reg.series) continue;
      const t = new Set(seriesTokens(series));
      if (t.size !== base.length + 1 || !base.every((w) => t.has(w))) continue;
      for (const e of es) if (e.hints.some((h) => hints.includes(h))) out.push(e.tk);
    }
  }
  out = [...new Set(out)].slice(0, 4);
  RIGHT.set(ck, out);
  return out;
}

/* a registry class string that carries SOME class word CLASS_HINTS cannot read */
const CLASSISH = /\bclass\b|\bshares?\b|\bservice\b|\badvisor\b|\badministrative\b|\bretail\b|\bpremium\b|\bselect\b|\b[a-z]-?\d\b/i;
/* The institutional FAMILY. `Instl Prem` norms to "institutional prem", which
 * the premium arm does not read, so a filing saying Institutional Premium reads
 * bare `institutional` against FFOPX's `institutional premium`; and some houses
 * call Class I "Institutional". A disagreement INSIDE this family is reported
 * as its own tier, never as a contradiction. */
const INST_FAMILY = new Set(["institutional", "institutional premium", "institutional select", "i"]);

/* FINDING TYPE 1 — the classifier the walk and the controls share. */
export function statedClassVerdict(filedName, tk, star) {
  if (!tk || star) return null;
  const hf = hintsOf(filedName);
  if (!hf.length) return null;
  const reg = registry().get(tk);
  if (!reg) return { tier: "not-in-registry", filed: hf, tkCls: null, right: [] };
  if (reg.hints.some((h) => hf.includes(h))) return null;
  const right = rightTickersFor(tk, hf);
  const reg2 = right.length ? "" : "-unregistered";
  if (reg.hints.length) {
    if (hf.some((h) => INST_FAMILY.has(h)) && reg.hints.some((h) => INST_FAMILY.has(h)))
      return { tier: "institutional-family", filed: hf, tkCls: reg.cls, right };
    return { tier: "contradicts" + reg2, filed: hf, tkCls: reg.cls, right };
  }
  const seriesName = String(reg.series.split(" :: ")[1] || "");
  if (reg.cls.toLowerCase() === seriesName.toLowerCase() || !CLASSISH.test(reg.cls))
    return { tier: "base-class" + reg2, filed: hf, tkCls: reg.cls, right };
  return { tier: "unread-class", filed: hf, tkCls: reg.cls, right };
}

/* FINDING TYPE 2. "Abbreviated" is measured against the REGISTRY's own
 * vocabulary rather than an abbreviation list: a filed token (after the
 * matcher's norm, which already expands the common abbreviations) that appears
 * in no SEC series or class name is a truncation the matcher cannot read —
 * INFLT, PROT, MGRS, GWTH. A list would only know the spellings its author met. */
let VOCAB = null;
function vocab() {
  if (VOCAB) return VOCAB;
  VOCAB = new Set();
  for (const [tk, e] of registry()) { for (const w of norm(e.series + " " + e.cls).split(" ")) VOCAB.add(w); VOCAB.add(tk.toLowerCase()); }
  return VOCAB;
}
export function abbreviatedTokens(name) {
  return norm(name).split(" ").filter((w) => /^[a-z]{2,}$/.test(w) && !vocab().has(w));
}
export function noTickerKind(name, r) {
  if (!r || r.tk || r.shownType !== "Mutual fund") return null;
  const n = String(name || "");
  if (/[A-Z]/.test(n) && !/[a-z]/.test(n)) return abbreviatedTokens(n).length ? "allcaps-abbreviated" : "allcaps-full";
  return "mixed-case";
}

/* FINDING TYPE 4 — over one plan's Schedule C provider rows {n, c}. Codes per
 * docs/form5500-instructions-2025.txt (Sch C service codes): 15 recordkeeping
 * and information management, 64 recordkeeping fees. */
const ADMIN_ADJ = new Set(["12", "13", "14", "18", "19", "21", "24", "25", "37", "38", "60", "65"]);
export function rkVerdict(providers, published) {
  const out = [];
  if (!Array.isArray(providers) || !providers.length) return out;
  const codes = (p) => String(p.c || "").split(/\s+/).filter(Boolean);
  const rk = providers.filter((p) => codes(p).some((c) => c === "15" || c === "64"));
  const brands = [...new Set(rk.map((p) => brandOf(p.n)))];
  if (brands.length >= 2) out.push({ kind: "multi-rk", brands, publishedIsFirst: published && brandOf(rk[0].n) === published });
  if (published) {
    const mine = providers.filter((p) => brandOf(p.n) === published);
    if (mine.length && !mine.some((p) => codes(p).some((c) => c === "15" || c === "64"))) {
      const cs = [...new Set(mine.flatMap(codes))];
      /* ADMINISTRATION-ADJACENT codes (claims processing, contract / plan
       * administrator, custodial, trustee, loan processing, participant
       * communication, sub-TA, account maintenance) are services a
       * recordkeeper routinely files under, so a provider carrying one of
       * these is a WEAKER finding than one carrying only investment, advisory,
       * audit, legal or brokerage codes — reported as its own kind. */
      const adjacent = cs.some((c) => ADMIN_ADJ.has(c));
      out.push({ kind: adjacent ? "published-admin-adjacent" : "published-not-rk", codes: cs.join(" ") || "(none)" });
    }
  }
  return out;
}

/* FINDING TYPE 5 */
export const LOAN_FIELDS = ["loansEOY", "partLoansEOY", "loans"];
export function loansVerdict(loanAmt, features) {
  if (loanAmt == null) return null;                 // unmeasured, not clean
  return (+loanAmt > 0) && !(features && features.loans) ? "page-unknown-filed-positive" : null;
}

/* ------------------------------------------------------------------------
 * SELFTEST — one must-flag and one must-not-flag per type.
 * ---------------------------------------------------------------------- */
export async function selftest() {
  const fails = [];
  const want = (name, got, ok) => { if (!ok) fails.push(`${name}: got ${JSON.stringify(got)}`); };
  const { coverageBand } = await import("./lib-disclose.mjs");
  let v = statedClassVerdict("FIDELITY LOW PRICED STK FND K6", "FLPSX", false);
  want("1+ MasTec K6 shown as FLPSX must flag base-class and name FLKSX", v, v && v.tier === "base-class" && v.right.includes("FLKSX"));
  v = statedClassVerdict("FIDELITY LOW PRICED STK FND K6", "FLKSX", false);
  want("1- K6 shown as FLKSX must NOT flag", v, v === null);
  v = statedClassVerdict("MFS GROWTH R6", "MFEKX", false);
  want("1- R6 shown as MFEKX (R6) must NOT flag", v, v === null);
  v = statedClassVerdict("FIDELITY LOW PRICED STK FND K6", "FLPSX", true);
  want("1- an asterisked comparable must NOT flag", v, v === null);
  v = statedClassVerdict("Vanguard Total Bond Market Index Adm", "VBMFX", false);
  want("1+ Admiral shown as VBMFX (Investor) must flag contradicts", v, v && v.tier === "contradicts");
  v = statedClassVerdict("Vanguard Total Bond Market Index Adm", "VBTLX", false);
  want("1- Admiral shown as VBTLX must NOT flag", v, v === null);
  v = statedClassVerdict("Fidelity 500 Index Institutional", "FXAIX", false);
  want("1 FXAIX is its series' ONLY class: must read base-class-unregistered, not base-class", v, v && v.tier === "base-class-unregistered");
  v = statedClassVerdict("Fidelity Freedom Index 2050 Instl Prem", "FFOPX", false);
  want("1- Instl Prem shown as Institutional Premium must NOT read contradicts", v, !v || v.tier === "institutional-family");
  v = statedClassVerdict("T ROWE PRICE INSTL LG CP GRWTH", "TRLGX", false);
  want("1- an '-I Class' registry string must be read as class I (institutional-family, not unread)", v, !v || v.tier === "institutional-family");

  let k = noTickerKind("VANG IS TL STK MK IP", { tk: null, shownType: "Mutual fund" });
  want("2+ all-caps abbreviated no-ticker must flag", k, k === "allcaps-abbreviated");
  k = noTickerKind("BLACKROCK TOTAL RETURN K", { tk: null, shownType: "Mutual fund" });
  want("2+ all-caps full no-ticker must flag", k, k === "allcaps-full");
  k = noTickerKind("BLACKROCK TOTAL RETURN K", { tk: "MPHQX", shownType: "Mutual fund" });
  want("2- a row with a ticker must NOT flag", k, k === null);
  k = noTickerKind("Some Collective Trust", { tk: null, shownType: "Collective trust" });
  want("2- a non-mutual-fund row must NOT flag", k, k === null);

  let b = coverageBand(40, 100, false);
  want("3+ a 40% menu must band severe-under", b, b && b.kind === "under" && b.severe);
  b = coverageBand(99, 100, false);
  want("3- a 99% menu must NOT band", b, b === null);

  const mastecSchC = [{ n: "MERRILL LYNCH,PIERCE,FENNER & SMITH", c: "15 52 60 62 71 72" }, { n: "BDO", c: "50" },
    { n: "SCHWAB RETIREMENT PLAN SERVICES,INC", c: "15 50 64" }, { n: "CHARLES SCHWAB & CO., INC.", c: "33 50 59 70" }];
  let r = rkVerdict(mastecSchC, "Bank of America");
  want("4a+ MasTec's Schedule C must flag multi-rk", r, r.some((x) => x.kind === "multi-rk" && x.brands.length === 2));
  r = rkVerdict([{ n: "FIDELITY INVESTMENTS INSTITUTIONAL", c: "15 64" }, { n: "FIDELITY MANAGEMENT TRUST", c: "15" }], "Fidelity");
  want("4a- two rows of ONE brand must NOT flag multi-rk", r, !r.some((x) => x.kind === "multi-rk"));
  r = rkVerdict([{ n: "KPMG LLP", c: "10 50" }, { n: "EMPOWER", c: "15" }], "Kpmg Llp");
  want("4b+ an auditor published as recordkeeper must flag", r, r.some((x) => x.kind === "published-not-rk"));
  r = rkVerdict([{ n: "KPMG LLP", c: "10 50" }, { n: "EMPOWER", c: "15" }], "Empower");
  want("4b- a code-15 recordkeeper must NOT flag", r, !r.some((x) => /^published/.test(x.kind)));
  r = rkVerdict([{ n: "ALIGHT FINANCIAL SOLUTIONS", c: "26 50 13 38" }], "Alight");
  want("4b' a code-13 administrator must read admin-adjacent, not not-rk", r, r.length === 1 && r[0].kind === "published-admin-adjacent");

  let l = loansVerdict(20300000, {});
  want("5+ filed loans with page-unknown must flag", l, l === "page-unknown-filed-positive");
  l = loansVerdict(20300000, { loans: "permitted" });
  want("5- page states loans must NOT flag", l, l === null);
  l = loansVerdict(undefined, {});
  want("5- an absent field must read UNMEASURED (null), never clean-by-zero", l, l === null);

  /* the mutation control: the vocabulary must be load-bearing — strip k6 from
   * the filed name and the MasTec case must stop flagging. */
  v = statedClassVerdict("FIDELITY LOW PRICED STK FND", "FLPSX", false);
  want("1 mutation: without its class word the MasTec row must NOT flag", v, v === null);
  return fails;
}

/* ------------------------------------------------------------------------
 * THE WALK
 * ---------------------------------------------------------------------- */
const MASTEC = { key: "650829355|002", ack: "20260629150942NAL0011863169002" };

async function walk() {
  const t0 = Date.now();
  const { buildRenderer } = await import("./apppath.mjs");
  const { loadPlans } = await import("./lib-schema.mjs");
  const { servedLineup } = await import("./lib-ledger.mjs");
  const { coverageBand } = await import("./lib-disclose.mjs");
  const R = buildRenderer({ appjs: path.join(ROOT, "app.js") });
  const d = loadPlans(path.join(ROOT, "plans-all.json"));
  R.setPlans(d.rows.map((r) => ({ sponsorName: d.get(r, "sponsorName"), ticker: d.get(r, "ticker") })));
  const lidx = JSON.parse(readFileSync(path.join(ROOT, "lineups-index.json"), "utf8")).plans;
  const loanField = LOAN_FIELDS.find((f) => d.fields.includes(f)) || null;

  const plans = [], mem = new Map(), byOwnAck = new Map();
  for (const row of d.rows) {
    const p = { key: d.get(row, "ein") + "|" + d.get(row, "pn"), ein: d.get(row, "ein"), pn: d.get(row, "pn"),
      ack: d.get(row, "ack"), mtiaAck: d.get(row, "mtiaAck"), sf: +d.get(row, "sf") || 0,
      participants: +d.get(row, "partEOY") || +d.get(row, "participants") || 0,
      sponsorName: String(d.get(row, "sponsorName") || ""), ticker: d.get(row, "ticker"),
      recordkeeper: d.get(row, "recordkeeper") || "", assetsEOY: +d.get(row, "assetsEOY") || 0,
      loanAmt: loanField ? d.get(row, loanField) : undefined };
    p.served = servedLineup(p, lidx);
    plans.push(p);
    if (p.served.ack) { if (!mem.has(p.served.ack)) mem.set(p.served.ack, []); mem.get(p.served.ack).push(p); }
    if (p.ack) { if (!byOwnAck.has(p.ack)) byOwnAck.set(p.ack, []); byOwnAck.get(p.ack).push(p); }
  }
  if (mem.size < 1000) throw new Error(`only ${mem.size} served menus — servedLineup is not being asked correctly`);

  /* finding accumulators: type -> { rows, plans:Set(key), readersByPlan:Map, ex:Map(label -> {...}) } */
  const T = new Map();
  const bucket = (name) => { if (!T.has(name)) T.set(name, { rows: 0, plans: new Map(), ex: new Map(), extra: {} }); return T.get(name); };
  const hit = (name, ps, exKey, exInfo, w = 0) => {
    const b = bucket(name); b.rows++;
    for (const p of ps) b.plans.set(p.key, p.participants);
    const e = b.ex.get(exKey) || { ...exInfo, rows: 0, w: 0, plans: new Set() };
    e.rows++; e.w += w; for (const p of ps) e.plans.add(p.key); b.ex.set(exKey, e);
  };

  const CACHE = new Map();
  const NATURE = /loan|brokerage|self[- ]?directed|sdba|personal choice|pcra/i;
  const pins = { flpsx: null, noTicker: false };
  let rowsSeen = 0, menus = 0;
  const featuresOf = new Map();
  for (const sh of readdirSync(path.join(ROOT, "data/lineups")).sort()) {
    if (!sh.endsWith(".json")) continue;
    const S = JSON.parse(readFileSync(path.join(ROOT, "data/lineups", sh), "utf8"));
    for (const [ack, e] of Object.entries(S)) {
      if (e && byOwnAck.has(ack)) featuresOf.set(ack, e.features || null);
      const m = mem.get(ack);
      if (!m || !e || !e.confident || !Array.isArray(e.funds)) continue;
      const total = e.funds.reduce((a, f) => a + Math.max(0, +f.value || 0), 0);
      if (!(total > 0)) continue;
      menus++;
      if (menus % 5000 === 0) process.stderr.write(`  ${menus} menus, ${rowsSeen} rows, ${CACHE.size} renders, ${Math.round((Date.now() - t0) / 1000)}s\n`);
      /* type 3 — the page's own band, on an OWN-filing menu (fromTrust -> null) */
      for (const p of m) {
        const band = coverageBand(total, p.assetsEOY, p.served.from === "trust");
        if (band) hit(band.severe ? "3 menu-vs-schH: severe (<50%)" : `3 menu-vs-schH: ${band.kind}`, [p], p.key,
          { plan: p.sponsorName, ack, pct: Math.round(band.pct) + "%", readers: p.participants }, p.participants);
      }
      const ppl = m.reduce((a, x) => a + x.participants, 0);
      for (const raw of e.funds) {
        const v = Math.max(0, +raw.value || 0); if (!v) continue;
        /* THE CACHE KEY OMITS THE PLAN, and that is measured rather than
         * assumed: the sliced row block reads `plan` only inside the
         * employer-stock arm (stockSymbolOk / tkResolved). So a row is cached
         * on its own fields, and a row the block calls `stockRow` is
         * re-rendered under a key carrying the sponsor. Keying every row on
         * the sponsor (as fund-identity-size does) makes the cache per-plan and
         * the walk ~3x slower. */
        const ck = [raw.iss, raw.name, raw.type, raw.ftk, raw.stk, raw.tk, raw.cit ? 1 : 0, raw.sdc, raw.sdName, raw.sdCode,
          v >= 10000 ? 1 : 0].join("\u0000");
        const render = () => {
          const out = R.renderRow(m[0], { ...raw, nameRaw: raw.name, name: R.clean(String(raw.name || "")) }, "menu", total);
          return out ? { tk: out.tk || null, star: !!out.star, shownType: String(out.shownType || ""), name: out.name,
            erShown: out.erShown, erSourced: !!out.erSourced, stock: !!(out.flags && out.flags.stockRow) } : null;
        };
        let r = CACHE.get(ck);
        if (r === undefined) { r = render(); CACHE.set(ck, r); }
        if (r && r.stock) {
          const sk = ck + "\u0000" + m[0].sponsorName + "\u0000" + m[0].ticker;
          let rs = CACHE.get(sk);
          if (rs === undefined) { rs = render(); CACHE.set(sk, rs); }
          r = rs;
        }
        if (!r) continue;
        rowsSeen++;
        const filed = String(raw.name || "");
        const w = ppl * (v / total);
        if (NATURE.test(filed) || NATURE.test(r.shownType)) continue;
        /* MasTec's K6 row: before the 2026-12-22 K6 fix it must be a base-class
         * FLPSX finding naming FLKSX; after it, it must publish FLKSX unflagged.
         * Either state proves the check reaches this row; anything else fails. */
        if (ack === MASTEC.ack && /LOW PRICED STK FND K6/i.test(filed)) pins.k6tk = r.tk || null;
        const sc = r.stock || /stock/i.test(r.shownType) && /company|employer/i.test(r.shownType) ? null : statedClassVerdict(filed, r.tk, r.star);
        if (sc) {
          const label = `1 stated-class: ${sc.tier}`;
          hit(label, m, `${filed} -> ${r.tk}`, { filed, tk: r.tk, tkCls: sc.tkCls, filedCls: sc.filed.join("/"), right: sc.right.length ? "stated class is " + sc.right.join("/") : undefined, er: r.erShown != null ? r.erShown + "%" + (r.erSourced ? " ✓" : "") : undefined }, w);
          const b = bucket(label); b.extra.sourcedRows = (b.extra.sourcedRows || 0) + (r.erSourced ? 1 : 0);
          b.extra.dollars = (b.extra.dollars || 0) + v;
          if (ack === MASTEC.ack && r.tk === "FLPSX") pins.flpsx = sc.tier + " -> " + sc.right.join("/");
        }
        const nk = noTickerKind(filed, r);
        if (nk) {
          hit(`2 no-ticker: ${nk}`, m, filed.slice(0, 70), { filed: filed.slice(0, 70) }, w);
          if (ack === MASTEC.ack && filed === "BLACKROCK TOTAL RETURN K") pins.noTicker = nk;
        }
      }
    }
  }

  /* type 4 — Schedule C, read from the fee shards (keyed by ack) */
  const pagesDir = path.join(ROOT, "p");
  const hasPage = (p) => existsSync(path.join(pagesDir, `${p.ein}-${p.pn}.html`));
  const fees = new Map();
  for (const sh of readdirSync(path.join(ROOT, "data/fees"))) {
    if (!sh.endsWith(".json")) continue;
    for (const [ack, e] of Object.entries(JSON.parse(readFileSync(path.join(ROOT, "data/fees", sh), "utf8")))) if (e && Array.isArray(e.p)) fees.set(ack, e.p);
  }
  let mastecRk = null, loanUnknownPlans = 0, loanUnknownReaders = 0, rkPagesChecked = 0, rkPagesAgree = 0;
  for (const p of plans) {
    const prov = fees.get(p.ack) || (p.mtiaAck ? fees.get(p.mtiaAck) : null);
    if (prov && !p.sf) {
      for (const f of rkVerdict(prov, p.recordkeeper)) {
        const label = f.kind === "multi-rk" ? "4 recordkeeper: >=2 providers coded 15/64"
          : f.kind === "published-not-rk" ? "4 recordkeeper: published provider carries no 15/64 and no admin code"
          : "4 recordkeeper: published provider carries no 15/64, only admin-adjacent codes";
        const page = hasPage(p);
        if (page) {
          rkPagesChecked++;
          const html = readFileSync(path.join(pagesDir, `${p.ein}-${p.pn}.html`), "utf8");
          const esc = p.recordkeeper.replace(/&/g, "&amp;");
          if (html.includes(esc)) rkPagesAgree++;
        }
        hit(label, [p], p.key, { plan: p.sponsorName, key: p.key, published: p.recordkeeper || "(none)",
          detail: f.kind === "multi-rk" ? f.brands.join(" + ") + (f.publishedIsFirst ? " (published = highest-paid)" : "") : `codes ${f.codes}`,
          crawlable: page ? "crawlable page" : undefined, readers: p.participants }, p.participants);
        if (f.kind === "multi-rk") { const b = bucket(label); b.extra.publishedIsHighestPaid = (b.extra.publishedIsHighestPaid || 0) + (f.publishedIsFirst ? 1 : 0); }
        if (p.key === MASTEC.key && f.kind === "multi-rk") mastecRk = f.brands;
      }
    }
    /* type 5 */
    const ff = featuresOf.get(p.ack) || null;
    if (!(ff && ff.loans)) { loanUnknownPlans++; loanUnknownReaders += p.participants; }
    const lv = loansVerdict(p.loanAmt, ff);
    if (lv) hit("5 loans: page unknown, filing states loans", [p], p.key, { plan: p.sponsorName, key: p.key, loans: p.loanAmt, readers: p.participants }, p.participants);
  }

  /* PINS — the motivating case must be found, or the walk is broken */
  const pinFail = [];
  const k6Fixed = pins.k6tk === "FLKSX" && !pins.flpsx;
  if (!k6Fixed && (!pins.flpsx || !/^base-class -> .*FLKSX/.test(pins.flpsx))) pinFail.push(`MasTec FLPSX (filed K6) is NOT a base-class finding naming FLKSX (got ${pins.flpsx}; row ticker ${pins.k6tk})`);
  if (!pins.noTicker) pinFail.push("MasTec 'BLACKROCK TOTAL RETURN K' is NOT a no-ticker finding");
  if (!mastecRk) pinFail.push("MasTec is NOT a >=2-recordkeeper finding");
  if (pinFail.length) throw new Error("page-filing-check PIN FAILED:\n  " + pinFail.join("\n  "));

  const counts = {};
  const types = [...T.keys()].sort();
  const report = { d: new Date().toISOString().slice(0, 10), generated: new Date().toISOString(),
    universe: { plans: plans.length, servedMenus: menus, renderedRows: rowsSeen, distinctRenders: CACHE.size },
    surfaces: { report: "app.js renderRow (tab menu) over servedLineup", crawlable: "build-seo-pages prints no ticker/fee column — types 1-2 report-only; type 4 checked on p/ pages" },
    loans: loanField ? { field: loanField } : { field: null, unmeasured: true, pageUnknownPlans: loanUnknownPlans, pageUnknownReaders: loanUnknownReaders },
    pins: { mastecFLPSX: pins.flpsx, mastecNoTicker: pins.noTicker, mastecRecordkeepers: mastecRk },
    recordkeeperPages: { checked: rkPagesChecked, printPublishedName: rkPagesAgree },
    types: {} };
  for (const t of types) {
    const b = T.get(t);
    const readers = [...b.plans.values()].reduce((a, x) => a + x, 0);
    counts[t] = { plans: b.plans.size, rows: b.rows, readers };
    const ex = [...b.ex.values()].map((e) => ({ ...e, plans: e.plans.size, w: Math.round(e.w) }))
      .sort((a, b2) => (b2.w - a.w) || (b2.plans - a.plans)).slice(0, TOP);
    report.types[t] = { ...counts[t], ...b.extra, examples: ex };
  }
  report.counts = counts;
  report.runtimeSec = Math.round((Date.now() - t0) / 1000);
  return report;
}

function printReport(rep) {
  console.log(`page-filing-check ${rep.d}: ${rep.universe.plans.toLocaleString()} plans, ${rep.universe.servedMenus.toLocaleString()} served menus, ` +
    `${rep.universe.renderedRows.toLocaleString()} rendered rows (${rep.universe.distinctRenders.toLocaleString()} distinct renders), ${rep.runtimeSec}s`);
  console.log(`pins: MasTec FLPSX -> ${rep.pins.mastecFLPSX}; 'BLACKROCK TOTAL RETURN K' -> ${rep.pins.mastecNoTicker}; recordkeepers ${rep.pins.mastecRecordkeepers.join(" + ")}`);
  for (const [t, x] of Object.entries(rep.types)) {
    console.log(`\n${t}: ${x.plans.toLocaleString()} plans / ${x.rows.toLocaleString()} rows / ${x.readers.toLocaleString()} readers` +
      (x.sourcedRows != null ? ` — ${x.sourcedRows.toLocaleString()} rows show a fee under ✓` : "") +
      (x.publishedIsHighestPaid != null ? ` — published name is the highest-paid of them on ${x.publishedIsHighestPaid.toLocaleString()}` : "") +
      (x.dollars ? ` — $${(x.dollars / 1e9).toFixed(2)}B` : ""));
    for (const e of x.examples) {
      const { rows, plans, w, ...rest } = e;
      const rowType = /^[12] /.test(t);
      console.log(rowType
        ? `    ${String(rows).padStart(5)} rows ${String(plans).padStart(5)} plans ${String(w).padStart(8)} reader-$-wt  ${Object.values(rest).filter((v) => v !== undefined).join(" | ")}`
        : `    ${Object.values(rest).filter((v) => v !== undefined).join(" | ")}`);
    }
  }
  if (rep.loans.unmeasured) console.log(`\n5 loans: UNMEASURED — plans-all.json carries none of ${LOAN_FIELDS.join("/")}. ` +
    `The page says loans unknown on ${rep.loans.pageUnknownPlans.toLocaleString()} plans / ${rep.loans.pageUnknownReaders.toLocaleString()} readers; ` +
    `how many of those FILED a loan balance cannot be said until Schedule H 1c(8) reaches the store.`);
  console.log(`\nrecordkeeper findings with a crawlable page: ${rep.recordkeeperPages.checked}, of which the page prints the published name: ${rep.recordkeeperPages.printPublishedName}`);
}

/* the workflow's red: any type whose readers rose >5% over the previous line */
function historyGate() {
  const f = path.join(ROOT, "docs/page-filing-history.jsonl");
  if (!existsSync(f)) { console.log("history-gate: no history yet"); return 0; }
  const lines = readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  if (lines.length < 2) { console.log("history-gate: one line, nothing to compare"); return 0; }
  const [prev, cur] = lines.slice(-2);
  let bad = 0;
  for (const [t, c] of Object.entries(cur.counts)) {
    const p = prev.counts[t];
    if (!p) { console.log(`history-gate: NEW type ${t}: ${c.readers} readers`); continue; }
    const rise = p.readers ? (c.readers - p.readers) / p.readers : (c.readers > 0 ? 1 : 0);
    const flag = rise > 0.05;
    if (flag) bad++;
    console.log(`history-gate: ${flag ? "RISE" : "ok  "} ${t}: ${p.readers} -> ${c.readers} (${(rise * 100).toFixed(1)}%)`);
  }
  return bad ? 1 : 0;
}

/* ------------------------------------------------------------------------ */
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (argv.includes("--history-gate")) process.exit(historyGate());
  const fails = await selftest();
  if (fails.length) { console.error("page-filing-check SELFTEST FAILED:\n  " + fails.join("\n  ")); process.exit(1); }
  if (argv.includes("--controls")) { console.log("page-filing-check selftest: all controls fire and all negatives hold"); process.exit(0); }
  const rep = await walk();
  printReport(rep);
  if (argv.includes("--json")) {
    writeFileSync(path.join(ROOT, "docs/page-filing-check.json"), JSON.stringify(rep, null, 1) + "\n");
    appendFileSync(path.join(ROOT, "docs/page-filing-history.jsonl"), JSON.stringify({ d: rep.d, counts: rep.counts }) + "\n");
    console.log("\nwrote docs/page-filing-check.json and appended docs/page-filing-history.jsonl");
  }
}
