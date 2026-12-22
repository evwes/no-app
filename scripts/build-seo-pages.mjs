/* wampo — static plan pages for search engines (the growth engine).
 * Generates real, crawlable URLs for the largest plans: everything a
 * "[employer] 401k match/fees/funds" searcher wants, inline in the HTML,
 * no JS required. Runs in the merge job after the data lands; output is
 * committed with the data (p/, sitemap.xml, robots.txt).
 *
 * Honesty rules carry over verbatim: only filed facts render; extracted
 * formulas appear WITH their verbatim filing quotes; absent fields say
 * "not stated in the public filings" — never a guess. Filenames are
 * EIN-PN (stable forever, no orphans when a sponsor renames). */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { matchQuoteOk, vestingQuoteOk, quoteTrim, accelerationOnlyVesting, terminationOnlyVesting } from "./lib-quote.mjs";
import { coverageBand, filedUnit, cleanFiledName, isParticipantLoanRow, isNamelessFundRow, hasNoFundIdentity, isLoanDescriptionRow, isLoanAnswerRow, isLoanMaturityRow, isLoanVocabularyRow, isLoanAccountRow, isDateHeaderRow, isDirectionCaptionRow, isOfficeListRow, isPageBreakCaptionRow, isLabelOnlyName, isSentenceRow, isNonIssuerCell, captionFiledType, trustShareBound, trustScheduleDMenu, isForfeitureAccountRow } from "./lib-disclose.mjs";
import { isGenericTypeName } from "./lib-4i.mjs";
import { rkChangeShown } from "./lib-rkshown.mjs";
import { fmtEin, unpackXfer } from "./lib-plan-status.mjs";

const BASE = "https://evwes.github.io/no-app"; // becomes the custom domain when DNS lands
/* THE CLICKWRAP GATE (2026-12-16): the same gate.js the explorer loads, stamped
 * with its content hash so a changed gate is not served from a stale cache. */
const GATE_V = createHash("sha256").update(readFileSync("gate.js")).digest("hex").slice(0, 8);
const TOP_N = 5000;

const d = JSON.parse(readFileSync("plans-all.json", "utf8"));
const F = Object.fromEntries(d.fields.map((f, i) => [f, i]));
const g = (r, f) => r[F[f]];
const index = JSON.parse(readFileSync("lineups-index.json", "utf8")).plans;
const trusts = Object.fromEntries(JSON.parse(readFileSync("mtias.json", "utf8")).trusts.map((t) => [t.ack, t]));
let pctl = null;
try { pctl = JSON.parse(readFileSync("fee-percentiles.json", "utf8")); } catch { /* comparison omitted */ }

const shardOf = (k) => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 64; };
const shardCache = {};
const shardGet = (dir, ack) => {
  const sid = String(shardOf(ack)).padStart(2, "0");
  const key = dir + sid;
  if (!(key in shardCache)) {
    try { shardCache[key] = JSON.parse(readFileSync(`data/${dir}/${sid}.json`, "utf8")); }
    catch { shardCache[key] = {}; }
  }
  return shardCache[key][ack];
};

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const titleCase = (s) => String(s || "").toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const titlePlanName = (s) => titleCase(s).replace(/401\(K\)/gi, "401(k)").replace(/403\(B\)/gi, "403(b)")
  .replace(/\b(Llc|Llp|Esop|Ira|Us|Usa)\b/g, (m) => m.toUpperCase());
const usd = (v) => "$" + Math.round(v).toLocaleString("en-US");
const usdB = (v) => v >= 1e9 ? "$" + (v / 1e9).toFixed(1) + " billion" : v >= 1e6 ? "$" + (v / 1e6).toFixed(0) + " million" : usd(v);

const SERVICE_CODES = { 10: "Accounting / audit", 11: "Actuarial", 12: "Claims processing", 13: "Contract administrator",
  14: "Plan administrator", 15: "Recordkeeping", 16: "Consulting (general)", 17: "Consulting (pension)",
  18: "Custodial (non-securities)", 19: "Custodial (securities)", 20: "Trustee (individual)", 21: "Trustee (bank/trust co.)",
  22: "Insurance agent / broker", 23: "Insurance services", 24: "Trustee (discretionary)", 25: "Trustee (directed)",
  26: "Investment advisory (participants)", 27: "Investment advisory (plan)", 28: "Investment management", 29: "Legal",
  30: "Employee (plan)", 31: "Named fiduciary", 32: "Real estate brokerage", 33: "Securities brokerage",
  34: "Valuation / appraisal", 35: "Employee (sponsor)", 36: "Copying / duplicating", 37: "Participant loan processing",
  38: "Participant communication", 40: "Foreign entity", 49: "Other services", 50: "Direct payment from plan",
  51: "Inv. mgmt fees (paid directly)", 52: "Inv. mgmt fees (paid indirectly)", 53: "Insurance brokerage commissions",
  54: "Sales loads", 55: "Other commissions", 56: "Non-monetary compensation", 57: "Redemption fees",
  58: "Product termination fees", 59: "Shareholder servicing fees", 60: "Sub-transfer agency fees",
  61: "Finders' / placement fees", 62: "Float revenue", 63: "12b-1 distribution fees", 64: "Recordkeeping fees",
  65: "Account maintenance fees", 66: "Insurance M&E charge", 67: "Other insurance wrap fees", 68: "Soft-dollar commissions",
  70: "Consulting fees", 71: "Securities brokerage fees", 72: "Other investment fees", 73: "Other insurance fees", 99: "Other fees" };
const decodeServices = (codeStr) => {
  const seen = [];
  for (const c of String(codeStr || "").match(/\d{2}/g) || []) {
    const label = SERVICE_CODES[+c];
    if (label && !seen.includes(label)) seen.push(label);
  }
  return seen;
};

const peerNote = (participants, adminRaw) => {
  if (!pctl || !(participants > 0)) return "";
  const c = pctl.cohorts.find((x) => participants >= x.min && (x.max == null || participants < x.max));
  if (!c || !c.n) return "";
  if (!(adminRaw > 0)) {
    return `No administrative expenses were charged to plan assets in this filing — costs were either paid by
      the employer or netted inside fund expense ratios. ${(100 * c.zeroShare).toFixed(0)}% of plans with
      ${c.label} also report $0.`;
  }
  const perHead = adminRaw / participants;
  let r;
  if (perHead <= c.p[0]) r = c.qs[0];
  else if (perHead >= c.p[c.p.length - 1]) r = c.qs[c.qs.length - 1];
  else { let i = 0; while (perHead > c.p[i + 1]) i++; const span = c.p[i + 1] - c.p[i]; r = c.qs[i] + (span > 0 ? (perHead - c.p[i]) / span : 0) * (c.qs[i + 1] - c.qs[i]); }
  const cheaper = r <= 0.5;
  const pct = Math.round(100 * (cheaper ? 1 - r : r));
  return `${usd(perHead)} per participant — ${cheaper ? "lower" : "higher"} than ≈${pct}% of comparable plans
    (${c.label}; median ≈ ${usd(c.p[3])}/participant). Same Schedule H line compared across all filings;
    fund expense ratios are separate.`;
};

const CSS = `body{font-family:Georgia,serif;max-width:720px;margin:0 auto;padding:24px 18px 60px;color:#222;line-height:1.6}
h1{font-size:26px;line-height:1.25;margin:8px 0}h2{font-size:18px;margin:26px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{text-align:left;padding:4px 8px 4px 0;vertical-align:top;border-bottom:1px solid #eee}
.num{text-align:right;font-variant-numeric:tabular-nums}.muted{color:#666;font-size:13px}blockquote{margin:6px 0;padding:6px 12px;border-left:3px solid #ccc;color:#444;font-size:14px;font-style:italic}
a{color:#1a4d8f}.facts td:first-child{color:#666;width:45%}`;

const nStat = (label) => `<span class="muted">not stated in the public filings</span>`;

mkdirSync("p", { recursive: true });
const urls = [];
let written = 0;
for (const r of d.plans.slice(0, TOP_N)) {
  const ein = String(g(r, "ein")), pn = String(g(r, "pn"));
  const company = titleCase(g(r, "sponsorName"));
  const planName = titlePlanName(g(r, "planName"));
  const ack = g(r, "ack"), mtia = g(r, "mtiaAck");
  const bits = index[ack] || 0;
  let entry = shardGet("lineups", ack);
  let lineupVia = "";
  if ((!entry || !entry.confident || !entry.funds || !entry.funds.length) && mtia && (index[mtia] || 0) & 1) {
    const t = shardGet("lineups", mtia);
    if (t && t.funds && t.funds.length) { entry = { ...t, features: entry && entry.features }; lineupVia = trusts[mtia] ? titleCase(trusts[mtia].name) : "its master trust"; }
  }
  const ff = (entry && entry.features) || {};
  const fee = g(r, "sf") ? null : shardGet("fees", ack);
  const participants = g(r, "participants") || 0, assets = g(r, "assetsEOY") || 0;
  const adminRaw = g(r, "adminExpenses") || 0;
  const planYear = g(r, "planYear");
  const funds = entry && entry.confident && entry.funds ? entry.funds.slice(0, 12) : null;
  /* THE TRUST'S OWN SCHEDULE D, ON THE CRAWLABLE SURFACE TOO. The report and
   * these pages are TWO DISPLAY PATHS, and this record carries four instances
   * of a fix reaching one of them and being described as reaching readers --
   * the largest being that these pages had never run `cleanFiledName` at all.
   * So the predicate is the SAME function app.js twins, asked with the facts
   * this generator has: `funds` is non-null only for a confident lineup, and a
   * $0 year-end filing is the wound-down case the gate excludes. */
  const trustMenuSeo = trustScheduleDMenu(mtia ? trusts[mtia] : null, !!(funds && funds.length), assets === 0);
  /* WHICH YEAR'S MENU IS THIS? The page opens by asserting "Everything below
   * comes from the plan's own Form 5500 filing (plan year N)", and "everything
   * below" includes the fund table. For 54 pages / 919,537 participants that
   * sentence is FALSE: v41's fallback serves the menu from the plan's
   * next-newest filing when the newest one has no readable schedule, and the
   * REPORT prints `lu.source` saying so while this generator never read it.
   * Lowe's (318,750 participants), Elevance (94,689), Meta (84,993) and Cisco
   * (72,556) all state one plan year over a menu from another.
   *
   * FIFTH INSTANCE of the two-display-paths divergence, and the first that is
   * a false CLAIM rather than an omission — the others dropped a field, this
   * one asserts a year that is wrong for what sits under it. Found by
   * enumerating the fields each surface reads instead of waiting for the sixth.
   *
   * The FEATURE fallback beside it (`entry.featFb`) has been disclosed
   * carefully since the note below was written; the LINEUP fallback had no
   * equivalent. It covers 12 of the 54 by accident and says nothing about the
   * menu even there, because it is a sentence about match and vesting. */
  /* TWO WORDINGS, and my first draft matched one of them. The store carries
   * ten distinct `source` strings in two families: the ordinary
   * "…, plan year YYYY filing" (60,474 rows) and the FALLBACK
   * "…from the plan's YYYY filing — <cause>" (971 rows, eight cause variants).
   * The regex matched only the first, so the note fired on 26 pages and missed
   * all 55 fallbacks — Lowe's, Meta, Cisco, Elevance: the entire population
   * this was written for. Caught by reconciling 26 against a predicted 54
   * rather than accepting the smaller number.
   *
   * And the fallback family states its OWN cause after the em dash, which the
   * report prints verbatim. Use that instead of inventing one: eight variants
   * say different things ("has no readable…", "reports…", "carries…") and a
   * single hand-written clause would be wrong for most of them. */
  const luSrc = String((entry && entry.source) || "");
  const luM = /(?:plan year (\d{4}) filing|from the plan's (\d{4}) filing)/i.exec(luSrc);
  const luYear = luM && String(luM[1] || luM[2]) !== String(planYear) ? (luM[1] || luM[2]) : null;
  const luCause = luYear && luSrc.includes(" — ") ? luSrc.split(" — ").slice(1).join(" — ").trim() : "";
  /* Coverage is judged on the FILED lineup, not the twelve rows shown — the
   * claim being qualified is what the plan's schedule itemises, and the
   * twelve-row cap is disclosed separately below the table. */
  const lineupTotal = funds ? entry.funds.reduce((s, f) => s + (f.value || 0), 0) : 0;
  const cov = funds ? coverageBand(lineupTotal, assets, !!lineupVia) : null;
  /* HOW MUCH OF THIS PLAN IS EVEN IN THE TRUST. `coverageBand` returns null for
   * a trust lineup and its comment says why: the trust's MENU against one
   * plan's assets is a meaningless pair. This is the other pair — the trust's
   * OWN Schedule H total against this plan's own, both whole-entity filed
   * figures — which licenses an UPPER BOUND, because a shared trust can hold at
   * most all of it. Mutually exclusive with `cov` by construction, asserted in
   * no-identity-test. lib-disclose.mjs carries the distribution and the 90% cut. */
  const tShare = funds && lineupVia ? trustShareBound(trusts[mtia] ? trusts[mtia].assetsEOY : 0, assets) : null;
  /* The unit of account the filing declared. `usd()` below prints every value
   * to the dollar; where the schedule was filed in thousands or millions those
   * trailing zeros are scaling, not digits, and the reader is owed that. Judged
   * on the FILED entry (the flag the parser set), not on the twelve rows shown. */
  const unit = funds ? filedUnit(entry) : null;
  const planType = /2L|2M/.test(g(r, "codes") || "") ? "403(b)" : "401(k)";

  /* Only a sentence that actually states the match may appear under the match
   * heading. Before this guard reached the generator, 615 of the 5,000 pages
   * printed "Match formula, as filed" over whatever the extractor had stored —
   * 269 of them over a sentence containing no number at all ("They may select
   * from among several funds in which to invest their ... matching
   * contributions"), and others over vesting schedules and accounting
   * boilerplate. The rule already existed in app.js and only there. */
  const matchQuote = matchQuoteOk(ff.matchText, !!ff.match) ? quoteTrim(ff.matchText) : null;

  /* AND THE VESTING QUOTE IS SOMETIMES THE ACCELERATION CLAUSE RATHER THAN THE
   * SCHEDULE. Gated on `!ff.vesting` — where a label exists the schedule
   * already reaches the reader through the facts table above, and the qualifier
   * would describe a page that is not showing the quote as its whole answer.
   * lib-quote.mjs carries the measurement and the three refusals. */
  const vestQuote = quoteTrim(ff.vestingText);
  const vestAccelOnly = !ff.vesting && accelerationOnlyVesting(vestQuote);
  /* The plan-termination counterfactual, qualified on the same condition and
   * AFTER the acceleration one: a sentence can be both (Republic Of Tea, 147
   * readers, states death/disability acceleration AND the sponsor's right to
   * terminate), and the acceleration wording is the accurate one there because
   * the sentence's real content is the accelerating events. One qualifier per
   * quote, and the precedence is stated identically in app.js. */
  const vestTermOnly = !ff.vesting && !vestAccelOnly && terminationOnlyVesting(vestQuote);

  /* QUALIFIERS THE REPORT APPLIES AND THIS PAGE DID NOT. Enumerated on
   * 2026-09-10 by diffing every field name app.js renders against the ones
   * this generator does, after three separate divergences were found by
   * accident in one day. Most asymmetry is legitimate — a summary omits
   * detail — so only the qualifiers that change what a claim already on the
   * page MEANS are ported:
   *
   *  - `nec`: 116 pages / 961,064 participants said "Employer match: not
   *    stated in the public filings" while the filing plainly states a
   *    NONELECTIVE contribution instead. Boeing's page read as though we did
   *    not know, against $1.42 BILLION a year of employer money; Duke $300M,
   *    Washington University $161M. Universities and 403(b) plans commonly
   *    give a flat percentage rather than a match, so "no match" is true and
   *    leaves precisely the wrong impression.
   *  - discretionary with no employer money: 13 pages / 136,377 participants
   *    printed "Discretionary" for a year in which nothing was contributed.
   *  - `nonPartDirected`: 44 pages / 303,660 participants showed a holdings
   *    table as the participant menu when the filing says part of it is
   *    employer-directed.
   *
   * NOT ported: `frozen`. 51 pages carry it, but Honeywell is flagged frozen
   * — "contributions have been discontinued" — beside $235.7M of employer
   * contributions in the same filing. The flag and the cash flow contradict
   * each other, so it is either over-triggering or means "closed to new
   * entrants". Propagating a warning that cannot be verified would be the
   * same error as publishing a formula we had not read. Left for a session
   * that can open the filings. */
  const employerMoney = g(r, "contribEmployer") || 0;
  const matchNoneThisYear = ff.match && /discretionary/i.test(ff.match) && employerMoney === 0;

  // v219: the same predicate the report uses (lib-rkshown.mjs); featFb is read
  // off the plan's OWN entry, since a trust substitution above keeps only features
  const ownEntry = shardGet("lineups", ack);
  const rkShown = rkChangeShown(g(r, "recordkeeper"), ff, ownEntry && ownEntry.featFb, new Date().toISOString(), planYear);
  /* plan status from the form (lib-plan-status.mjs; the report's
   * planStatusHtml says the same, with links). Text only here. */
  const statusBits = [];
  if (g(r, "predKey")) statusBits.push(`previously filed under EIN ${fmtEin(String(g(r, "predKey")).split("|")[0])}${g(r, "predName") ? ` as ${g(r, "predName")}` : ""} (Form 5500 line 4); the older listing is the same plan and is not listed separately`);
  else if (g(r, "priorEin")) statusBits.push(`line 4 says the last return/report was filed under EIN ${fmtEin(g(r, "priorEin"))}`);
  if (g(r, "succKey")) statusBits.push(`continued under a new EIN, ${fmtEin(String(g(r, "succKey")).split("|")[0])} — figures here are from the older filing`);
  if (+g(r, "finalFiling")) statusBits.push("marked as the final return/report (Part I, line B)");
  const xto = unpackXfer(g(r, "xferTo"));
  if (xto.length) statusBits.push(`assets and/or liabilities transferred to ${xto.map((t) => `${t.name}${t.ein ? ` (EIN ${fmtEin(t.ein)}${t.pn ? `, PN ${t.pn}` : ""})` : ""}`).join("; ")} (line 5b, which also counts spinoffs)`);
  if (+g(r, "termRes")) statusBits.push("a resolution to terminate the plan was adopted during this or a prior plan year");
  const facts = [
    ["Plan year filed", planYear],
    ...(statusBits.length ? [["Plan status", esc(statusBits.join("; ").replace(/^./, (c) => c.toUpperCase()))]] : []),
    ["Participants", participants.toLocaleString("en-US")],
    ["Plan assets", usdB(assets)],
    ["Recordkeeper", rkShown
      ? `${esc(rkShown.name)} — ${rkShown.mode === "replace" ? "changed from" : "took over from"} ${esc(rkShown.was)}${esc(rkShown.when)}, per the audited notes${rkShown.quote ? `<details><summary>quote</summary><blockquote>“${esc(rkShown.quote)}”</blockquote></details>` : ""}`
      : g(r, "recordkeeper") ? esc(g(r, "recordkeeper")) : nStat()],
    ["Employer match", ff.match ? esc(ff.match) + (matchNoneThisYear ? " — <strong>none made this plan year</strong>" : "")
      : matchQuote ? "See the filed formula below"
      : ff.nec ? `No match stated — this plan makes a <strong>nonelective contribution</strong> instead (below)`
      : (g(r, "shr") || "").includes("D") ? "Safe-harbor design (Schedule R)" : nStat()],
    ...(ff.nec ? [["Employer nonelective contribution", esc(ff.nec)]] : []),
    ["Vesting", ff.vesting ? esc(ff.vesting) : nStat()],
    ["Roth option", ff.roth ? "Yes (per the filing)" : nStat()],
    /* 2K IS NAMED HERE FOR THE SAME REASON THE REPORT NAMES IT, and the
     * precedent is the row directly below: auto-enrollment already falls back
     * to the characteristic code when the notes are silent. Code 2K is 401(m),
     * covering a match AND/OR after-tax employee contributions, so this can
     * never read "Yes" — the disjunction is the claim. Saying so is a fact
     * about the filing where `not stated in the public filings` is a fact
     * about us, and this surface had no 2K statement anywhere to reconcile it
     * with (the report contradicted itself; this page merely under-reported).
     * A rule that labels a row on one surface and not the other is worse than
     * either answer, which is why both moved together. */
    ["After-tax contributions", ff.afterTax ? "Yes (per the filing)"
      : /2K/.test(g(r, "codes") || "")
        ? `<span class="muted">not separately stated — Form 5500 code 2K covers a match, after-tax contributions, or both</span>`
        : nStat()],
    ["Auto-enrollment", ff.autoEnroll ? esc(String(ff.autoEnroll === true ? "Yes (per the filing)" : ff.autoEnroll)) : /2S/.test(g(r, "codes") || "") ? "Yes (Form 5500 code 2S)" : nStat()],
  ];

  /* This table's only columns are Fund and Value — there is no type column to
   * carry the qualifier the report shows, so a participant-loan row would read
   * as a fund a member could pick. 18 pages / 282,081 participants on the v188
   * store. Say it in the name instead; the value stays, so the money is still
   * accounted for (the report's treatment, and v181's before it). */
  /* THE ISSUER WAS BEING THROWN AWAY ON EVERY STATIC PAGE — 16,572 rows /
   * 2,229 pages / 27,249,112 participants on the v188 store. The 4i identity
   * column is a filed fact and the report has printed it before the name since
   * v126, so `VANGUARD · INSTITUTIONAL 500 INDEX TRUST` rendered here as
   * `Institutional 500 Index Trust`, attributed to nobody. That is the same
   * two-display-paths divergence as the filed-name cleaner (2026-09-27) and
   * the false-precision note, found the same way: by asking what this surface
   * does with a field rather than assuming it does what the report does.
   *
   * It also decides the line below it. A row named `Mutual Fund Shares` whose
   * issuer reads `Vanguard Target Retirement 2030` is a NAMED holding in the
   * report and was a nameless one here — so the report's issuer exclusion
   * could not simply be copied over. Printing the issuer is what makes one
   * shared rule honest on both surfaces. */
  const fundRows = funds ? funds.map((f) => {
    const nm = cleanFiledName(f.name);
    const iss = String(f.iss || "").replace(/\*+/g, "").trim();
    /* ...or a Schedule H participant-direction CAPTION, which
     * `isNamelessFundRow` cannot reach because a caption is not a vehicle
     * type. Same no-issuer gate, same reason. lib-disclose.mjs. */
    /* ...or a page break's own caption / the page-carry subtotal that travels
     * with it, which neither the vehicle-type test nor the direction-caption
     * test can reach. lib-disclose.mjs. */
    /* THE ISSUER GATE TESTS ITS OWN PREMISE — 2026-10-04, and this surface
     * must match app.js's, whose comment carries the measurement: an issuer
     * that is ITSELF generic ("Investments measured at NAV", a Schedule H
     * caption) cannot make `issuer · name` read as a named holding. 20 rows /
     * 245,810 participants / $51.0B, led by 3M's $18.4B at 74.7% of its menu. */
    const issGeneric = (n) => isGenericTypeName(n) || hasNoFundIdentity(n);
    /* the NAME half is widened by `isLabelOnlyName` and the ISSUER half is not,
     * matching app.js exactly. It is INJECTED into `isNamelessFundRow` so that
     * function's employer-stock early return guards it: Altria's bare `Shares`
     * carries ticker MO on $1,456,691,207 and is typed `Company stock`.
     * lib-disclose.mjs carries the measurement — 152 rows / 132 plans /
     * 1,232,895 participants / $42,859,386,021 across 43 names, all read. */
    const nameGeneric = (n) => issGeneric(n) || isLabelOnlyName(n) || isSentenceRow(n);
    const nameless = (!iss || issGeneric(iss)) && (isNamelessFundRow(f, nm, nameGeneric) || isDirectionCaptionRow(nm) || isOfficeListRow(nm) || isPageBreakCaptionRow(nm));
    /* a wrapped loan DESCRIPTION's continuation line, which names nothing at
     * all — `at rates of interest ranging from 4.25% to`. This page has no
     * type column, so the report's qualifier cannot be copied across: the row
     * has to say what it IS in the only cell it has. The filed fragment is
     * dropped rather than qualified because it is an artefact of our parse,
     * not something the filing calls this holding. */
    const descLoan = isLoanDescriptionRow(nm);
    const label = descLoan ? "Participant loans — not a menu choice"
      /* A DANGLING PREPOSITION IS NOT AN ISSUER — 2026-10-04. This surface
       * composes the same `issuer · name` attribution the report does, so it
       * suppresses the same seven furniture strings. lib-disclose.mjs carries
       * the measurement: 422 rows / 167,240 participants, 259 of them
       * publishing a ticker, which is the proof the NAME is a real fund. */
      : (iss && !isNonIssuerCell(iss) ? titleCase(iss) + " · " : "") + titleCase(nm)
      /* `isLoanAccountRow` is the FIFTH member of this family (2026-10-09) and
       * joins the same disjunct app.js's `loanRow` puts it in: the custodian's
       * country roll-up caption welded onto the plan's loan asset, and the
       * recordkeeper's loan accounting sub-account. lib-disclose.mjs carries
       * the measurement and the four filings that supply the label. */
      + (isParticipantLoanRow(nm) || isLoanAnswerRow(nm) || isLoanMaturityRow(nm) || isLoanVocabularyRow(nm) || isLoanAccountRow(nm) ? " — participant loans, not a menu choice" : "")
      /* THE ATTACHMENT'S OWN DATE HEADER — 2026-10-10. A TWO-CELL test, so the
       * row's VALUE is passed, and it goes BEFORE the nameless phrase for the
       * reason app.js's `shownType` puts it before `namelessRow`: "names no
       * specific fund" is true of `December` and says nothing about the
       * $312,024 beside it, which is a welded day and year rather than money.
       * This page prints the value in the next column with no type cell to
       * qualify it, so the row has to say what it IS in the only cell it has —
       * the same reasoning as the loan description and the caption above.
       * lib-disclose.mjs carries the measurement: 62 rows / 62 plans / 47,749
       * participants, and the amount TRACKS THE FILING YEAR, which is what
       * makes it a date rather than a holding. */
      + (isDateHeaderRow(nm, f.value) ? " — a date from the filing's table, not a holding" : "")
      /* THE PLAN'S OWN FORFEITURE OR EXPENSE ACCOUNT — 2026-10-12, and it goes
       * BEFORE the nameless phrase because the weaker claim is the true one: a
       * forfeiture account is a REAL unallocated plan asset, so "names no
       * specific fund" would be FALSE of it, while "not a menu choice" is
       * exactly right. Same disjunct reasoning as the loan family above, and
       * the same label. lib-disclose.mjs carries the measurement, the two
       * share-class populations it refuted, and why the witness is a
       * closed-world residue rather than the published fee — a fee-keyed gate
       * is unaskable HERE, this file having no resolver and no fee column, and
       * a rule that labels a row on one surface and not the other is worse
       * than either answer. */
      + (isForfeitureAccountRow(nm) ? " — a plan forfeiture or expense account, not a menu choice" : "")
      + (nameless ? " — the filing names no specific fund" : "");
    /* A SCHEDULE H ASSET-CLASS CAPTION, WHOSE ONLY PROTECTION ON THE REPORT IS A
     * COLUMN THIS PAGE DOES NOT HAVE — 2026-10-09. 70 rows / 54 pages / 801,791
     * participants / $26,711,989,748. Verizon's `INTEREST-BEARING CASH (CASH &
     * CASH EQUIVALENT)` is the row `isNamelessFundRow`'s own control pins as
     * must-NOT-fire BECAUSE it is typed `Cash / short-term`; here the table is
     * `<th>Fund</th><th>Value</th>` and that cell is nowhere, so the page
     * asserts the caption is a fund. Same reasoning and same remedy as the loan
     * description twenty lines above: the row has to say what it IS in the only
     * cell it has. lib-disclose.mjs carries the measurement and why the label is
     * the filed TYPE rather than "names no specific fund" — Altria's `Shares` is
     * employer stock whose issuer we dropped and Williams College's `Real Estate`
     * is the TIAA Real Estate Account, so for those the nameless claim is false.
     *
     * LAST IN THE CHAIN, like app.js's `shownType` fallback: a row already
     * carrying the loan or nameless phrase has been described, and a second
     * descriptor is the same phrase twice. Measured: 0 of the 70 overlap either. */
    /* THE ISSUER GATE IS `issGeneric`, NOT "an issuer is printed" — the same
     * disjunct the `nameless` line above uses, because the question is whether
     * the row already NAMES something and an issuer reading `Investments
     * measured at NAV` does not. The two spellings agree on all 88 rows of the
     * live population (0 carry a present-but-generic issuer), so this is
     * consistency with the sibling arm rather than a measured difference. */
    const capType = nameless || descLoan ? "" : captionFiledType(f, nm, !!(iss && !issGeneric(iss)));
    const labelOut = label + (capType ? ` — asset type as filed: ${capType}` : "");
    return `<tr><td>${esc(labelOut)}</td><td class="num">${usd(f.value || 0)}</td></tr>`;
  }).join("") : "";
  const provRows = fee && fee.p ? fee.p.slice(0, 6).map((p) =>
    `<tr><td>${esc(titleCase(p.n))}</td><td>${esc(decodeServices(p.c).slice(0, 3).join(", ") || "—")}</td><td class="num">${usd(p.d || 0)}</td></tr>`).join("") : "";
  const peers = peerNote(participants, adminRaw);
  /* The app builds plan.id as `ein|pn|ticker` with NO punctuation in the EIN.
   * Writing a dashed EIN here made every "Open the interactive report" link on
   * all 5,062 published pages resolve to nothing — the app matched the id
   * exactly and silently fell back to the homepage. The app now resolves these
   * tolerantly too, so already-indexed pages work, but the generator must emit
   * the real id. */
  const deepLink = `${BASE}/#plan=${encodeURIComponent(ein + "|" + pn + "|" + (g(r, "ticker") || ""))}`;
  const url = `${BASE}/p/${ein}-${pn}.html`;
  const desc = `${company} ${planType}: ${participants.toLocaleString("en-US")} participants, ` +
    `${usdB(assets)} in assets${ff.match ? `, employer match ${ff.match}` : ""}. From the plan's own Form 5500 filing.`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(company)} ${planType} — match, funds &amp; fees | wampo</title>
<meta name="description" content="${esc(desc.slice(0, 300))}">
<link rel="canonical" href="${url}">
<style>${CSS}</style>
<script src="${BASE}/gate.js?v=${GATE_V}" data-base="${BASE}"></script>
</head>
<body>
<p class="muted"><a href="${BASE}/">wampo</a> › plan filings</p>
<h1>${esc(company)} — ${esc(planName)}</h1>
<p class="muted">Everything below comes from the plan's own Form 5500 filing (plan year ${planYear},
DOL EFAST2 public data). Fields the filing doesn't state are shown as not stated — never guessed.
<a href="${deepLink}">Open the interactive report</a>.</p>
${/* Say only what we know. This sentence used to offer "withdrawn from the
    EFAST2 document bucket" as the leading explanation. We do not know that,
    and for the population where the pipeline made the same presumption a
    random 20-ack probe fetched the filings successfully 20 times out of 20 —
    they were published and downloadable the whole time. What IS true, and all
    that is true, is that the newest copy yielded no readable audit notes. The
    interactive report was corrected to this wording already; this generator
    kept the old copy. A hedged disjunction is not a licence to lead with the
    half we cannot support. */""}${entry && entry.featFb ? `<p class="muted"><strong>Note:</strong> the ${planYear} filing's public copy
carries no readable audit notes, so the plan-feature details below — match, vesting, Roth — are quoted from this
plan's ${entry.featFb} filing. A formula can change between plan years, so verify against your plan documents.
Participants, assets and fees are from the ${planYear} filing.</p>` : ""}
<h2>Plan facts</h2>
<table class="facts">${facts.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table>
${matchQuote ? `<h2>Match formula, as filed</h2><blockquote>${esc(matchQuote)}</blockquote>`
  : ff.match ? "" : `<h2>Match formula, as filed</h2><p class="muted">The audited notes attached to this filing state no match formula. Check the plan's summary plan description.</p>`}
${ff.nec ? `<h2>Employer nonelective contribution, as filed</h2>
<p>This plan contributes <strong>${esc(ff.nec)}</strong> regardless of what a participant puts in — separate from any matching contribution.</p>
${ff.necText ? `<blockquote>${esc(ff.necText)}</blockquote>` : ""}` : ""}
${vestingQuoteOk(ff.vestingText) ? `<h2>Vesting, as filed</h2><blockquote>${esc(vestQuote)}</blockquote>${vestAccelOnly ? `
<p class="muted"><strong>This says when vesting is accelerated, not how it is earned.</strong> The sentence above gives the events that make a participant fully vested regardless of service. It does not say how employer money vests for a participant who leaves before then — check the plan's summary plan description.</p>` : ""}${vestTermOnly ? `
<p class="muted"><strong>This says what happens if the plan ends, not how vesting is earned.</strong> Federal law (IRC §411(d)(3)) requires full vesting when a plan terminates or employer contributions permanently cease, so the sentence above is true of every plan and says nothing particular about this one. It does not state how employer money vests for a participant who leaves while the plan continues — check the plan's summary plan description.</p>` : ""}` : ""}
${funds ? `<h2>Fund lineup${lineupVia ? ` (via ${esc(lineupVia)})` : ""} — top holdings</h2>
${/* THE NEWLINE LIVES INSIDE THE CONDITIONAL, and the block six lines down
     already says why: an unconditionally emitted newline adds a blank line to
     every page that has a fund table. My first draft put it outside and the
     regenerated diff came back at 4,892 pages against 54 predicted. The warning
     was written in the same function, by me, about the same mistake. An
     implausible number reporting on the harness, the seventh instance. */""
  }${luYear ? `<p class="muted"><strong>Note: these holdings are from the ${luYear} filing, not the ${planYear} one.</strong>${luCause ? ` ${esc(luCause.charAt(0).toUpperCase() + luCause.slice(1))}${/[.!?]$/.test(luCause) ? "" : "."}` : ""} A plan's investment menu can change between years, so verify against your current statement. Participants, assets and fees above are from the ${planYear} filing.</p>\n` : ""}${!lineupVia && ff.nonPartDirected ? `<p class="muted"><strong>Part of these holdings is employer-directed.</strong> The filing states some of this plan's assets are not participant-directed, and those holdings are listed here alongside the menu — so a holding's share of the table is not a share of what participants chose.</p>${ff.nonPartDirectedText ? `<blockquote>${esc(ff.nonPartDirectedText)}</blockquote>` : ""}` : ""}
${cov ? `<p class="muted">${cov.kind === "under"
  ? `<strong>This lineup is not all of the plan.</strong> Its schedule of assets itemises ${usdB(lineupTotal)} across ${entry.funds.length} holdings, about ${cov.pct.toFixed(0)}% of the ${usdB(assets)} the plan reports on its Schedule H. The rest is money the filing accounts for that the schedule does not itemise.`
  : `<strong>These holdings exceed the plan's reported assets.</strong> They total ${usdB(lineupTotal)} against ${usdB(assets)} reported on Schedule H — about ${cov.pct.toFixed(0)}%. Treat the table as unreconciled.`}</p>` : ""}${tShare ? `
<p class="muted"><strong>${tShare.severe ? "Most of this plan is invested outside this trust." : "Part of this plan is invested outside this trust."}</strong> The whole trust holds ${usdB(trusts[mtia].assetsEOY)} against the ${usdB(assets)} this plan reports on its Schedule H, so <strong>at most ${tShare.pctText}</strong> of the plan is invested through it. The holdings above are the trust's, shared with every member plan.</p>` : ""}
${/* the note carries its OWN trailing newline: emitting one unconditionally added
     a blank line to all 4,733 pages that have a fund table, which is harmless to
     a reader and destroys the before/after diff this change has to be judged by */
  unit ? `<p class="muted"><strong>Values below are exact only to the nearest ${unit.money}.</strong>
This filing prints its schedule of assets in ${unit.word}, so every figure here is scaled up from the
filing's own — the trailing zeros are its rounding, not digits it reported. Two holdings less than
${unit.money} apart are not distinguishable in this filing.</p>\n` : ""}<table><tr><th>Fund</th><th class="num">Value</th></tr>${fundRows}</table>
${entry.funds.length > 12 ? `<p class="muted">${entry.funds.length - 12} more holdings in the interactive report.</p>` : ""}` : ""}
${trustMenuSeo ? `<h2>Funds held by the master trust</h2>
<p>This plan's money is pooled in <strong>${esc(titleCase(trusts[mtia].name))}</strong>. That trust files no
fund-by-fund schedule of assets, but it does report its <strong>collective trust interests on Schedule D</strong>,
and those are the funds below. <strong>The amounts are the trust's, not this plan's</strong> \u2014 every member plan
shares them, so no per-plan or per-participant balance is public for these funds.${trustMenuSeo.share != null
  ? ` They account for <strong>${(trustMenuSeo.share * 100).toFixed(1)}%</strong> of the trust's ${usdB(trustMenuSeo.trustAssets)}; the rest is held in vehicles the trust does not itemise in its filing.`
  : ""}</p>
<table><tr><th>Fund (as filed on Schedule D)</th><th class="num">Held by the trust</th></tr>${trustMenuSeo.rows
  .map((f) => `<tr><td>${esc(titleCase(f.name))}</td><td class="num">${f.value > 0 ? usd(f.value) : "\u2014"}</td></tr>`).join("")}</table>
` : ""}${adminRaw > 0 || peers ? `<h2>Plan fees</h2>
${adminRaw > 0 ? `<p>Administrative expenses paid from plan assets: <strong>${usd(adminRaw)}</strong>.</p>` : ""}
${peers ? `<p>${peers}</p>` : ""}` : ""}
${provRows ? `<h2>Service providers (Schedule C, as filed)</h2>
<table><tr><th>Provider</th><th>Services</th><th class="num">Paid by plan</th></tr>${provRows}</table>` : ""}
<p class="muted">EIN ${ein.slice(0, 2)}-${ein.slice(2)} · Plan ${pn} · Source: Form 5500 (DOL EFAST2).
Impersonal data compiled from public regulatory filings — not financial, investment, tax or legal advice, and
never a recommendation to buy, sell or hold any investment. Plan data from U.S. Department of Labor Form 5500
filings; fund identification from SEC registrations. Filings typically reflect a prior plan year — verify details
against your plan's own documents, including its 404(a)(5) fee disclosure.
<a href="${BASE}/about.html">Methodology</a> · <a href="${BASE}/terms.html">Terms</a> · <a href="${BASE}/privacy.html">Privacy</a>.</p>
</body>
</html>`;
  writeFileSync(`p/${ein}-${pn}.html`, html);
  urls.push(url);
  written++;
}

/* REMOVED OLDER LISTINGS (owner decision 2026-12-22). Prep drops the older
 * row of a line-4 EIN continuation and maps it in data/plans/continuations.json.
 * A page already published for that row would otherwise stay committed, frozen
 * and silently wrong (the generator only writes pages for rows it has), so it
 * is REWRITTEN as a short page naming the successor and redirecting to it. Only
 * pages that already exist are touched: a URL never published is not a URL a
 * reader can hold. Not in the sitemap; noindex, canonical to the successor. */
let movedPages = 0;
{
  let cm = null;
  try { cm = JSON.parse(readFileSync("data/plans/continuations.json", "utf8")); } catch { /* none yet */ }
  const pageSet = new Set(urls);
  for (const [oldK, e] of Object.entries((cm && cm.removed) || {})) {
    const [oe, op] = oldK.split("|"), [ne, np] = String(e.to).split("|");
    const file = `p/${oe}-${op}.html`;
    if (!existsSync(file)) continue;
    const succUrl = `${BASE}/p/${ne}-${np}.html`;
    const target = pageSet.has(succUrl) ? succUrl : `${BASE}/#plan=${encodeURIComponent(e.to)}`;
    writeFileSync(file, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<title>${esc(e.sponsor)} — continued under EIN ${fmtEin(ne)}</title>
<link rel="canonical" href="${esc(target)}"><meta http-equiv="refresh" content="0; url=${esc(target)}">
<style>${CSS}</style></head><body>
<h1>${esc(e.sponsor)}${e.plan ? ` — ${esc(titlePlanName(e.plan))}` : ""}</h1>
<p>This plan's newer Form 5500 states on line 4 that it was previously filed under EIN ${fmtEin(oe)}, plan ${esc(op)},
and begins its year with the assets this listing's plan year ${esc(String(e.planYear))} filing ended with. The two are
the same plan, so it is now listed once, under EIN ${fmtEin(ne)}: <a href="${esc(target)}">open the current listing</a>.</p>
</body></html>`);
    movedPages++;
  }
}

writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${BASE}/</loc></url>
<url><loc>${BASE}/about.html</loc></url>
${urls.map((u) => `<url><loc>${u}</loc></url>`).join("\n")}
</urlset>`);
writeFileSync("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);
console.log(`wrote ${written} static plan pages + sitemap.xml (${urls.length + 2} URLs) + robots.txt; ${movedPages} published pages of REMOVED older listings rewritten to point at their successor`);
