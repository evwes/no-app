/* wampo — ONE TICKER RESOLVER, DECIDED AT MERGE TIME (owner-approved build,
 * 2026-12-22, item 3 of the accuracy plan).
 *
 * THE PROBLEM. A row's symbol was decided by THREE paths that could disagree:
 * the merge-time `stk`/`ftk` (this file's SEC matcher, match-sec-tickers.mjs),
 * app.js's `lookupTicker` pattern chain (fund-er.js), and the exact-key
 * `sec-tickers.js` table that goes stale whenever a name changes. The page asked
 * them in a fixed ORDER and published the first answer, so a pattern that ignores
 * the class word beat the registry that reads it: `Fidelity Contrafund Class K`
 * published FCNTX (the retail class) with FCNTX's sourced fee under a check mark
 * while `stk` already said FCNKX; `Vanguard 500 Index Fund Investor Shares`
 * published VFIAX, the Admiral class. scripts/page-filing-check.mjs measured
 * 5,595 + 2,097 such rows on 2026-12-22.
 *
 * THE DESIGN. The merge asks every source ONCE, reconciles them under one rule,
 * and stores the decision on the row as `tkd`; the page DISPLAYS it and no longer
 * resolves a symbol where one exists. The stored form is one short string —
 *
 *     "<TICKER>:<src>"        an exact answer
 *     "<TICKER>*:<src>"       a comparable (asterisk, NO fee — owner decision #2)
 *     ":<src>"                the decision is NO symbol (a vetoed answer)
 *
 * with `src` one of
 *     f  the symbol the FILING prints (`ftk`) — the filer's own claim, first
 *     p  the page's pattern chain (fund-er.js), which the guard accepted
 *     s  the SEC registry matcher (`resolveHolding`), exact
 *     x  the SEC matcher, reached through the row's v219 evidence
 *        (`series` restricting the family, or `fullName`)
 *     c  a CORRECTION to the class the filing states, the only registered one
 *     g  the GUARD refused every exact candidate: demoted to a comparable, or
 *        to nothing where no candidate survives
 *
 * The share CLASS is not stored: it is the registry's, keyed by the symbol, and
 * a second copy would be a second thing to drift. Sixteen bytes on the rows that
 * carry a symbol, against ~40 for the object form.
 *
 * THE STATED-CLASS GUARD. When the filed name states a share class, the
 * published EXACT symbol must be registered as that class — never another class
 * exact. The predicate is `statedClassVerdict`, and it is the SAME function
 * page-filing-check.mjs measures with (it imports it from here). That is named
 * rather than hidden: a check measuring its own guard falls by construction, so
 * the independent witness for this ship is the seeded draw read by hand
 * (scripts/ticker-decision-diff.mjs), not the check's fall.
 *
 *   tiers that REFUSE an exact answer — the stated class IS registered for
 *     this fund and the symbol is another: `contradicts` (VFIAX, Admiral, for
 *     an Investor filing where VFINX exists) and `base-class` (FLPSX for a K6
 *     filing where FLKSX exists).
 *   tiers that do NOT: `institutional-family` (a house may call Class I
 *     "Institutional"; read before believing), `unread-class`,
 *     `not-in-registry`, and both `-unregistered` tiers (the series registers
 *     no class the filing could mean — FXAIX for "Fidelity 500 Index
 *     Institutional", the series' only class; VTTHX for the merged-away
 *     `Vanguard Institutional Target Retirement 2035 Fund`).
 *
 * WHAT A REFUSAL BECOMES. If exactly ONE registered symbol states the filed
 * class (same series, or the K6-style sibling series) it is the answer, `c`;
 * otherwise the refused symbol is kept behind an asterisk, `g` — the fund is
 * right, the class is not known, and a comparable publishes no fee. A
 * correction is NEVER drawn for an institutional-family class word: the
 * registry-wide version of that rule found 43 pairs and 36 were false
 * (app.js STATED_INST_FIX's comment carries every one), so those rows get the
 * asterisk and the seven read pairs keep doing the correcting.
 *
 * v219 EVIDENCE. `series` (e.g. "Fidelity Freedom Index Target Date Series",
 * the twin schedule's subtotal heading) RESTRICTS the family: its words not
 * already in the filed name are added to the query, and an answer is taken
 * only if its registered series carries every one of them. `fullName` (the
 * auditor's full name from the twin schedule) is asked only where the filed
 * name resolves to nothing exact, and only if it states NO class the filed name
 * states differently — a full name must never launder a class the filing
 * contradicts. Every answer reached either way is still judged by the guard
 * against the FILED name.
 *
 * PURE: no I/O beyond reading sec-funds.json once; the caller passes the SEC
 * index and the page's own chain. The merge (merge-4i.mjs) and the
 * differential (ticker-decision-diff.mjs) call `createDecider` identically.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { norm } from "./match-sec-tickers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* CLASS_HINTS is SLICED from match-sec-tickers.mjs as source text, never
 * retyped — the matcher and the guard read class words with one vocabulary. */
function sliceArray(file, head, what) {
  const src = readFileSync(path.join(ROOT, file), "utf8");
  const a = src.indexOf(head);
  if (a < 0) throw new Error(`lib-ticker-decision: ${what} not found in ${file} (${head})`);
  const b = src.indexOf("\n];", a);
  if (b < 0) throw new Error(`lib-ticker-decision: end of ${what} not found in ${file}`);
  return new Function(`return ${src.slice(a + head.length - 1, b + 3).replace(/;$/, "")};`)();
}
export const CLASS_HINTS = sliceArray("scripts/match-sec-tickers.mjs", "const CLASS_HINTS = [", "CLASS_HINTS");
if (CLASS_HINTS.length < 20 || !CLASS_HINTS.some(([k]) => k === "k6") || !CLASS_HINTS.some(([k]) => k === "admiral"))
  throw new Error(`lib-ticker-decision: CLASS_HINTS slice looks wrong (${CLASS_HINTS.length} entries)`);

export const hintsOf = (s) => { const t = norm(s); return CLASS_HINTS.filter(([, re]) => re.test(t)).map(([k]) => k); };

/* THE SEC REGISTRY — ticker -> { series, cls, hints }. A registry class written
 * "<x> Class" (T. Rowe Price's "Large-Cap Growth Fund-I Class") is also read as
 * "Class <x>", because CLASS_HINTS only knows the class-first order. */
let REG = null, SERIES = null;
const tickerHints = (cls) => [...new Set([...hintsOf(cls), ...hintsOf(String(cls).replace(/\b([a-z0-9]{1,2})\s+class\b/gi, "class $1"))])];
export function registry(file = path.join(ROOT, "sec-funds.json")) {
  if (REG) return REG;
  const j = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(j.funds) || j.funds.length < 10000) throw new Error("lib-ticker-decision: sec-funds.json has no .funds array");
  REG = new Map(); SERIES = new Map();
  for (const [series, tk, , cls] of j.funds) {
    if (!tk || REG.has(tk)) continue;
    const e = { tk, series, cls: String(cls || ""), hints: tickerHints(cls || "") };
    REG.set(tk, e);
    if (!SERIES.has(series)) SERIES.set(series, []); SERIES.get(series).push(e);
  }
  return REG;
}
export const seriesOf = (series) => { registry(); return SERIES.get(series) || []; };

/* WHICH TICKER WOULD STATE THE FILED CLASS? Same series first; then a SIBLING
 * series whose name holds every token of this one's plus one more — Fidelity
 * registers K6 as its own series ("Fidelity Low-Priced Stock K6 Fund", FLKSX)
 * beside the base fund. */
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
      /* the ONE extra token must itself be a class word (`k6`): `Vanguard
       * Mid-Cap Growth INDEX Fund` is one token longer than `Vanguard Mid-Cap
       * Growth Fund` and is a different fund, which an unconstrained sibling
       * rule offered as the Admiral class of the active one (VMGRX -> VMGMX). */
      const extra = [...t].find((w) => !base.includes(w));
      if (!extra || !hintsOf(extra).length) continue;
      for (const e of es) if (e.hints.some((h) => hints.includes(h))) out.push(e.tk);
    }
  }
  out = [...new Set(out)].slice(0, 4);
  RIGHT.set(ck, out);
  return out;
}

const CLASSISH = /\bclass\b|\bshares?\b|\bservice\b|\badvisor\b|\badministrative\b|\bretail\b|\bpremium\b|\bselect\b|\b[a-z]-?\d\b/i;
/* The institutional FAMILY: a disagreement inside it is its own tier, never a
 * contradiction — `Instl Prem` norms to "institutional prem", and some houses
 * call Class I "Institutional". */
export const INST_FAMILY = new Set(["institutional", "institutional premium", "institutional select", "i"]);

/* WHAT CLASS DOES THE FILED NAME STATE, *given the fund this symbol belongs
 * to*? `hintsOf` reads words, and two words are not class words in context:
 *   - a class word the REGISTERED SERIES NAME itself carries is the fund's
 *     name. `Vanguard Institutional Index Plus` is the Institutional Index
 *     Fund's Plus class (VIIIX, correct), not an "Institutional" class
 *     statement — read naively the guard refused 11+17+11+9+... rows of a
 *     right answer with its sourced fee (page-filing-check's own top
 *     "contradicts" finding, 38,737 reader-weight). Counted, not tested for
 *     presence: `Vanguard Institutional Index Fund Institutional Shares` says
 *     it twice and still states the Institutional class.
 *   - `Plus` / `Pls`, `Select`, `Prem(ium)` AFTER an institutional word name the
 *     TIER (`Total Bond Market Idx Inst Pls` is Institutional Plus, VBMPX), but
 *     only where the series name does not carry the word itself — `Western
 *     Asset Core Plus Bond Institutional` states plain Institutional. */
export function filedHints(filedName, reg) {
  let hf = hintsOf(filedName);
  /* `INV GR` / `Inv Grade` is INVESTMENT GRADE, not the Investor class
   * (`VANGUARD INT TERM INV GR AD` is VFIDX, Admiral; `Loomis Sayles Inv Grade
   * Bd N`). Dropped only when no other `inv`/`investor` word remains. */
  if (hf.includes("investor")) {
    const raw = String(filedName).toLowerCase();
    const graded = raw.replace(/\binv(?:estment)?[-\s.]*gr(?:ade|d)?\b/g, " ");
    if (graded !== raw && !/\binv(?:estor)?\b/.test(graded)) hf = hf.filter((h) => h !== "investor");
  }
  if (!reg) return hf;
  const toks = norm(filedName).split(" ");
  const stoks = norm(String(reg.series).split(" :: ").pop()).split(" ");
  const net = (re) => toks.filter((w) => re.test(w)).length - stoks.filter((w) => re.test(w)).length;
  const instWords = toks.filter((w) => w === "institutional").length;
  if (hf.includes("institutional") && net(/^institutional$/) <= 0) hf = hf.filter((h) => h !== "institutional");
  if (instWords) {
    const tier = net(/^(?:plus|pls)$/) > 0 ? "institutional plus" : net(/^(?:select|sel)$/) > 0 ? "institutional select"
      : net(/^(?:prem|premium)$/) > 0 ? "institutional premium" : null;
    if (tier) hf = [...hf.filter((h) => h !== "institutional"), tier];
  }
  /* A HOUSE RENAME, read and recorded rather than inferred: the TIAA-CREF FUNDS
   * registrant (Nuveen) renamed its Institutional class R6 and added a NEW
   * Class I, so a filing's `Inst` is the R6 class — `TLXIX - TIAA-CREF
   * Lifecycle Index 2045 Fund Inst` prints the R6 symbol itself (app.js
   * STATED_INST_FIX's comment). Only where the series registers an R6 class
   * and NO class named institutional, so a fund that still has one is read as
   * written. Without it the matcher's `Class I` (TLHHX for `Nuveen Lifecycle
   * Index 2030 Inst`) is accepted inside the institutional family. */
  if (hf.includes("institutional") && /^TIAA-CREF FUNDS ::/.test(reg.series)) {
    const cls = seriesOf(reg.series);
    if (cls.some((e) => e.hints.includes("r6")) && !cls.some((e) => e.hints.includes("institutional")))
      hf = hf.map((h) => (h === "institutional" ? "r6" : h));
  }
  return [...new Set(hf)];
}

/* THE STATED-CLASS VERDICT — shared with page-filing-check.mjs (finding type 1). */
export function statedClassVerdict(filedName, tk, star) {
  if (!tk || star) return null;
  if (!hintsOf(filedName).length) return null;
  const reg = registry().get(tk);
  if (!reg) return { tier: "not-in-registry", filed: hintsOf(filedName), tkCls: null, right: [] };
  const hf = filedHints(filedName, reg);
  if (!hf.length) return null;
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

/* The tiers that refuse an EXACT symbol: the stated class IS REGISTERED for
 * this fund and the symbol is another one. `contradicts-unregistered` was in
 * this set in the first draft and the differential refuted it: of 5,403 rows it
 * hedged, ~4,700 were `Vanguard Institutional Target Retirement 20xx` on the
 * Target Retirement fund those funds merged into (the series registers only
 * Investor shares, so "Institutional" is the old FUND name, not a class), ~380
 * were Victory Pioneer `R6` on the class the registry still calls `K`, and most
 * of the rest were a neighbouring row's class word glued onto a one-class
 * fund. A stated class the series does not register is no evidence that the
 * symbol is the WRONG class — the reason `base-class-unregistered` never
 * refused either. */
export const REFUSING_TIERS = new Set(["contradicts", "base-class"]);
export function guardRefuses(filedName, tk) {
  const v = statedClassVerdict(filedName, tk, false);
  return v && REFUSING_TIERS.has(v.tier) ? v : null;
}

/* the words of a v219 `series` heading that restrict the family: drop the
 * heading's generic words and anything the filed name already says. */
const SERIES_GENERIC = new Set(["target", "date", "series", "fund", "funds", "the", "of", "and", "portfolio", "portfolios", "collection", "suite", "lifecycle", "retirement"]);
export function seriesWords(series, filedName) {
  if (!series) return [];
  const have = new Set(norm(filedName).split(" "));
  return [...new Set(norm(series).split(" "))].filter((w) => w.length >= 3 && !SERIES_GENERIC.has(w) && !have.has(w) && !/^\d+$/.test(w));
}

/* parse / format the stored decision */
export function formatDecision(d) { return d ? `${d.tk || ""}${d.tk && d.comparable ? "*" : ""}:${d.src}` : null; }
export function parseDecision(s) {
  if (typeof s !== "string") return null;
  const i = s.lastIndexOf(":"); if (i < 0) return null;
  const t = s.slice(0, i), src = s.slice(i + 1);
  return { tk: t.replace(/\*$/, "") || null, comparable: /\*$/.test(t), src };
}

/* THE DECIDER.
 *   idx          match-sec-tickers.mjs buildIndex("sec-funds.json")
 *   resolveHolding
 *   chain(f)     the page's pattern answer for a row with NO stored fields —
 *                {tk, comparable} | null, the statedInstitutionalFix applied as
 *                renderRow applies it (the merge builds it from app.js through
 *                scripts/apppath.mjs, so it is the page's chain, not a copy)
 *   pooled(f)    fund-er.js's pooledVehicleRow over both name spellings
 * returns decide(row) -> { tk, comparable, src } | null (null = no decision,
 * the page keeps its fallback chain for that row). */
export function createDecider({ idx, resolveHolding, chain, pooled }) {
  registry();
  const typeAdmits = (type) => { const t = String(type || "").trim(); return t === "" || /^mutual fund/i.test(t); };
  const exactSec = (name, iss) => { const r = resolveHolding(idx, name, iss || ""); return r && !r.comparable ? r : null; };

  function secAnswer(row) {
    const name = String(row.name || ""), iss = String(row.iss || "");
    let r = null, via = "s";
    /* series FIRST when present: it is the stronger evidence about the family,
     * and an answer outside it is the error it exists to prevent. */
    const sw = seriesWords(row.series, name);
    if (sw.length) {
      const q = resolveHolding(idx, `${name} ${sw.join(" ")}`, iss);
      const ok = q && sw.every((w) => norm(q.series || "").split(" ").includes(w));
      if (ok) { r = q; via = "x"; }
      else return null;                     // the family is stated and nothing in it answers
    }
    if (!r) r = resolveHolding(idx, name, iss);
    if ((!r || r.comparable) && row.fullName) {
      const hf = hintsOf(name), hF = hintsOf(row.fullName);
      const launders = hF.length && hf.length && !hF.every((h) => hf.includes(h));
      if (!launders) {
        const q = exactSec(row.fullName, iss);
        /* where the FILED name states a class, the full name's answer must
         * state it too: `ISHARES S&P 500 INDEX FD INSTL` with the full name
         * `iShares S&P 500 Index Fund` resolves to WFSPX, the registry's only
         * (K) class — the matcher's own rule refuses exactly that on the filed
         * name, and a classless full name must not route around it. */
        /* Keyed on the shared verdict, not on bare presence of a class word: a
         * one-class fund whose NAME carries the word (FSPSX, CSRIX `Institutional
         * Realty Shares`) is `base-class-unregistered` or no statement at all,
         * and is taken; `contradicts-unregistered` (WFSPX's `Class K Shares`)
         * and `contradicts` (`Ret 2045 Inv` -> the I class, TRIKX) are not. */
        const v = q ? statedClassVerdict(name, q.ticker, false) : null;
        if (q && (!v || v.tier === "base-class-unregistered" || v.tier === "institutional-family" && positive(name, q.ticker))) { r = q; via = "x"; }
        /* a full-name answer the guard WILL refuse still names the fund, and
         * the guard then corrects it to the FILED class (`VICTORY SYCAM
         * ESTABLISH VAL R6` / full `... Value A` -> VEVRX). Only the refusing
         * tiers: a `contradicts-unregistered` answer would be accepted. */
        else if (q && v && REFUSING_TIERS.has(v.tier) && (!r || r.comparable)) { r = q; via = "x"; }
      }
    }
    /* A COMPARABLE INSIDE THE INSTITUTIONAL FAMILY WITH EXACTLY ONE MEMBER.
     * `FIDELITY FREEDOM INDEX 2050 INSTL` is ambiguous to the matcher (it reads
     * bare `institutional` and the series registers `Institutional Premium`),
     * so it returns the INVESTOR class behind an asterisk. When the filed class
     * word is bare institutional and the matched series registers exactly ONE
     * institutional-family class, that class is the one the filing names. */
    if (r && r.comparable && registry().get(r.ticker)) {
      const hf = hintsOf(name);
      if (hf.length === 1 && hf[0] === "institutional") {
        /* the registry's own series key for the answer (the matcher reports
         * only the right half of `TRUST :: Series`) */
        const fam = seriesOf(registry().get(r.ticker).series).filter((e) => e.hints.some((h) => INST_FAMILY.has(h)));
        /* ...and that one member must be NAMED Institutional. A bare `Class I`
         * is not evidence: JPMorgan renamed Institutional to Class L and Select
         * to Class I (`JPMorgan Mid Cap Value Instl` is not JMVSX), Nuveen
         * renamed it R6. Fidelity Freedom Index's Institutional Premium is. */
        const es = fam.length === 1 && fam[0].hints.some((h) => h !== "i" && INST_FAMILY.has(h)) ? fam : [];
        if (es.length === 1) return { ticker: es[0].tk, comparable: false, via: via === "x" ? "x" : "s", series: r.series, why: "inst-family-single" };
      }
    }
    return r ? { ticker: r.ticker, comparable: !!r.comparable, via, series: r.series, why: String(r.why || "") } : null;
  }

  /* POSITIVE: the symbol's registered class STATES the filed class (a hint
   * in common, read in the fund's context). Distinct from merely not being
   * refused: `institutional` against a registry `Class I` is accepted (a house
   * may mean either) but is not positive — Nuveen renamed its Institutional
   * class R6, so `Nuveen Lifecycle Index 2030 Inst` is TLHIX and the registry's
   * `Class I`, TLHHX, is another class. */
  const positive = (name, tk) => {
    const reg = registry().get(tk); if (!reg) return false;
    const hf = filedHints(name, reg);
    return hf.length > 0 && reg.hints.some((h) => hf.includes(h));
  };
  /* the asset CATEGORY the parser writes for a money-market row is not a
   * vehicle (merge-4i's filed-symbol comment measured it: 63 of 63 such rows
   * were correctly-named funds), so it may take a class CORRECTION */
  const correctable = (type) => typeAdmits(type) || /^cash \/ short-term$|^money market/i.test(String(type || "").trim());
  const trustIssuer = (iss) => /\btrust\b|\bfiduciary\b/i.test(String(iss || ""));

  return function decide(row) {
    const name = String(row.name || "");
    if (typeof row.ftk === "string" && row.ftk) return { tk: row.ftk, comparable: false, src: "f" };
    const P = chain(row);
    const S = typeAdmits(row.type) && !pooled(row) ? secAnswer(row) : null;
    const refused = (tk) => !!guardRefuses(name, tk);
    const Pe = P && P.tk && !P.comparable ? P.tk : null;
    const Se = S && !S.comparable ? S.ticker : null;
    const PeOk = Pe && !refused(Pe), SeOk = Se && !refused(Se);
    /* the matcher's own class reader also counts as positive: it selected the
     * class BY a class word (`why` ends `+class` — it reads a bare trailing
     * `K` on the raw upper-case string, which CLASS_HINTS does not) */
    const SePos = SeOk && (positive(name, Se) || /\+class$/.test(S.why || ""));

    /* 1. both sources answer exactly and the guard accepts both. Where they
     *    differ, the one whose registered class STATES the filed class wins;
     *    otherwise the page's answer stands (nothing to prefer one on —
     *    `Vanguard Total Stock Market Index Fund Institutional Shares` is VITSX
     *    by class, and the SEC's VITNX is the Institutional Total Stock Market
     *    Index FUND, accepted only vacuously). */
    if (PeOk && SeOk) {
      if (Pe === Se) return { tk: Pe, comparable: false, src: S.via };     // the registry confirms the page
      if (SePos && !positive(name, Pe)) return { tk: Se, comparable: false, src: S.via };
      return { tk: Pe, comparable: false, src: "p" };
    }
    /* 2. one exact answer the guard accepts */
    if (PeOk) return { tk: Pe, comparable: false, src: "p" };
    /* the page's exact answer was REFUSED: the SEC answer replaces it only on
     * a POSITIVE class match — `Total Stock Market Index Inst.` refused VTSAX
     * (Admiral) and the SEC's VITNX, another FUND, was accepted vacuously. */
    if (SeOk && Pe && !PeOk && !SePos) { /* fall through to the correction / hedge of Pe */ }
    else if (SeOk) {
      /* over a page COMPARABLE the registry wins only on a POSITIVE class
       * match — a comparable is the page saying the class is unknown or the
       * vehicle uncertain, and a single-class registry series (iShares S&P 500
       * Index lists only K) is no evidence about either. Behind a trust-company
       * issuer the vehicle stays uncertain, so the right CLASS is shown hedged. */
      if (P && P.tk && P.comparable) {
        if (!SePos) return { tk: P.tk, comparable: true, src: "p" };
        return trustIssuer(row.iss) ? { tk: Se, comparable: true, src: S.via } : { tk: Se, comparable: false, src: S.via };
      }
      return { tk: Se, comparable: false, src: S.via };
    }
    /* 3. an exact answer the guard REFUSED: correct to the one registered
     *    class the filing states, or hedge it. */
    const bad = Pe || Se;
    if (bad) {
      const v = guardRefuses(name, bad);
      const instWord = v.filed.some((h) => INST_FAMILY.has(h));
      const right = !instWord && !pooled(row) && correctable(row.type) ? v.right : [];
      if (right.length === 1 && !refused(right[0])) return { tk: right[0], comparable: false, src: "c" };
      return { tk: bad, comparable: true, src: "g" };
    }
    /* 4. a page comparable stands as the page's answer (already hedged). */
    if (P && P.tk && P.comparable) return { tk: P.tk, comparable: true, src: "p" };
    /* 5. nothing exact anywhere: no decision. The page keeps its fallback
     *    (sec-tickers.js's comparables live there, behind
     *    lib-comparable-guard.mjs, which this file does not re-implement). */
    return null;
  };
}

/* THE DECIDER THE MERGE RUNS, built once: the SEC index plus the PAGE's own
 * chain sliced from app.js through scripts/apppath.mjs with NO generated table
 * and NO stored field, so it is the pattern answer alone. `opts` passes
 * through to buildRenderer (the differential pins app.js / fund-er.js). */
export async function pageDecider(opts = {}) {
  const { buildIndex, resolveHolding } = await import("./match-sec-tickers.mjs");
  const { buildRenderer } = await import("./apppath.mjs");
  const idx = opts.idx || buildIndex(path.join(ROOT, "sec-funds.json"));
  const R = buildRenderer({ ...opts.renderer, secTickers: false, fundfacts: false });
  const { lookupTicker, statedInstitutionalFix, pooledVehicleRow, cleanFiledName } = R.fns;
  if (typeof pooledVehicleRow !== "function" || typeof statedInstitutionalFix !== "function")
    throw new Error("lib-ticker-decision: the page's pooledVehicleRow / statedInstitutionalFix did not load");
  const chain = (row) => {
    const nameRaw = String(row.name || "");
    const f = { name: cleanFiledName(nameRaw), nameRaw, iss: row.iss, type: row.type };
    const info = lookupTicker(f);
    if (!info || !info.tk) return null;
    if (info.comparable) return { tk: info.tk, comparable: true };
    return { tk: statedInstitutionalFix(info.tk, f.name, f.type) || info.tk, comparable: false };
  };
  const pooled = (row) => {
    const nameRaw = String(row.name || "");
    return !!(pooledVehicleRow(cleanFiledName(nameRaw), row.type || "") || pooledVehicleRow(nameRaw, row.type || ""));
  };
  return createDecider({ idx, resolveHolding, chain, pooled });
}
