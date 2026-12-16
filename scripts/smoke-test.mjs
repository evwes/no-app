/* wampo — deploy smoke test. Boots the site exactly as a visitor would and
 * asserts the four plan archetypes render: a big full-form plan with filed
 * features, a master-trust plan whose lineup comes from the trust, a
 * short-form filer (which must EXPLAIN its gaps, not just show dashes), and a
 * FILED-IN-AGGREGATE plan whose own filing reports investments in one line
 * (MetLife's class) — that page must say so rather than leave a blank a
 * reader would take for "nothing was filed".
 * Specimen plans are picked from the shipped data at runtime so the test
 * never goes stale as filings roll over. Run: node scripts/smoke-test.mjs
 * (requires playwright; serves the repo root on :8901). */
import { readFileSync } from "fs";
import { spawn } from "child_process";
import vm from "node:vm";
import { chromium } from "playwright";
/* the SHIPPED Schedule D menu rule, so the specimen selection below applies
 * the same condition the render applies instead of restating its floor */
import { trustScheduleDMenu } from "./lib-disclose.mjs";
import { acceptTos, TOS_VERSION } from "./lib-tos.mjs";

const PORT = 8901;
const fail = (msg) => { console.error("SMOKE FAIL: " + msg); process.exit(1); };

// pick specimens from the data
const d = JSON.parse(readFileSync("plans-all.json", "utf8"));
const F = d.fields; const ix = Object.fromEntries(F.map((f, i) => [f, i]));
const g = (r, f) => r[ix[f]];
const idx = JSON.parse(readFileSync("lineups-index.json", "utf8")).plans;
/* `mtias.json`'s `trusts` is keyed by ARRAY INDEX, not by ack -- a lookup by
 * ack returns undefined and reads as "this trust has no Schedule D list",
 * which would quietly restore the very bug this selection fixes. */
const TRUSTS = Object.values(JSON.parse(readFileSync("mtias.json", "utf8")).trusts || {});
const dash = (ein) => String(ein).slice(0, 2) + "-" + String(ein).slice(2);
const id = (r) => `${dash(g(r, "ein"))}|${g(r, "pn")}|${g(r, "ticker") || ""}`;

const byAssets = [...d.plans].sort((a, b) => (g(b, "assetsEOY") || 0) - (g(a, "assetsEOY") || 0));
const fullPlan = byAssets.find((r) => !g(r, "sf") && ((idx[g(r, "ack")] || 0) & 5) === 5);
const trustPlan = byAssets.find((r) => !g(r, "sf") && g(r, "mtiaAck") && ((idx[g(r, "mtiaAck")] || 0) & 1) && !((idx[g(r, "ack")] || 0) & 1));
/* Prefer a short-form specimen that CARRIES 2K and reports employer money, so
 * the 401(m) assertion below is actually exercised: a $0-employer plan returns
 * from the earlier "NONE FILED" branch and never renders the SF card. Falls
 * back to any SF filer so the test still runs on a store without one. */
const sf2k = byAssets.find((r) => g(r, "sf") && /2K/.test(String(g(r, "codes") || "")) &&
  (g(r, "contribEmployer") || 0) > 0);
const sfPlan = sf2k || byAssets.find((r) => g(r, "sf"));
/* plans-index.json is ROW-aligned to plans-all, unlike the ack-keyed
 * lineups-index the three picks above use. Bit 4096 = the filing reports
 * investments in aggregate (dx=stmt). */
const bootBits = JSON.parse(readFileSync("plans-index.json", "utf8")).bits;
if (bootBits.length !== d.plans.length)
  fail(`plans-index.json is not row-aligned to plans-all (${bootBits.length} vs ${d.plans.length})`);
const rowOf = new Map(d.plans.map((r, i) => [r, i]));
const aggPlan = byAssets.find((r) =>
  !g(r, "sf") && ((bootBits[rowOf.get(r)] || 0) & 4096) && (g(r, "assetsEOY") || 0) > 0);
if (!fullPlan || !trustPlan || !sfPlan) fail("could not pick specimen plans from data");
if (!aggPlan) fail("could not pick a filed-in-aggregate specimen — no live plan carries bit 4096");
/* PARTICIPANT LOANS, 2026-09-28. 482 published menus carry a row named `LOAN
 * FUND` / `Loans` / `Participant Loans` — a plan ASSET that Schedule H line 4i
 * correctly reports, but not something a participant can pick off a menu.
 * app.js types and tints it. The specimen is chosen by a PROPERTY IT HAS (its
 * lineup shard carries a loan-named row) rather than by a remembered ack,
 * because addressing a control by a recalled identifier has read as a control
 * FAILING twice on this record. */
const LOAN_FIND = /^(?:participant[- ]?)?loans?\b|^notes? receivable from participants?\b/i;
const shardOf = (a) => { let h = 0; for (const c of a) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(h % 64).padStart(2, "0"); };
const loanPlan = byAssets.find((r) => {
  const ack = g(r, "ack");
  if (!ack || g(r, "sf") || !((idx[ack] || 0) & 1)) return false;
  try {
    const e = JSON.parse(readFileSync(`data/lineups/${shardOf(ack)}.json`, "utf8"))[ack];
    return !!(e && (e.funds || []).some((f) => LOAN_FIND.test(String(f.name || "").trim())));
  } catch { return false; }
});
if (!loanPlan) fail("could not pick a participant-loan specimen — no published menu carries a loan row");
/* bit 65536: the plan's own rows say its money is an interest in a master
 * trust we could not link. Six plans, 75,808 participants - small, but they
 * were being told something false about their filing, so the page they get
 * instead has to be checked. */
/* TWO populations carry 65536 and they get DIFFERENT endings, so pick one of
 * each. Testing only the larger would leave the other wording unexercised -
 * and the larger one flipped from unlinked to linked the moment bit 131072
 * shipped, which is exactly how a specimen silently stops covering a case. */
const trustUnlinkedPlan = byAssets.find((r) =>
  !g(r, "sf") && ((bootBits[rowOf.get(r)] || 0) & 65536) && !((bootBits[rowOf.get(r)] || 0) & 131072));
/* BIT 131072 IS NO LONGER SUFFICIENT TO REACH THAT PARAGRAPH, and on
 * 2026-11-04 that turned this test red against a page that was RIGHT.
 *
 * The bit means "trust-held, no fund list, and the trust's own return is opaque
 * too", and it was written before `trustScheduleDMenu` shipped (2026-10-02) --
 * which gives a plan its TRUST's Schedule D fund list, a SECOND source of a
 * menu that the bit knows nothing about. The specimen drifted onto Verizon
 * Savings Plan For Management Employees, whose `VERIZON MASTER SAVINGS TRUST`
 * carries a 15-fund Schedule D list, so app.js renders that table and returns
 * BEFORE the "no fund list can be shown" paragraph. The page is MORE
 * informative than this test expected, and the test failed it.
 *
 * So the selection must apply the same condition the RENDER applies, and it
 * asks the SHIPPED predicate rather than restating the floor -- a transcribed
 * copy of a rule measures the transcription, and `TRUST_MENU_MIN_FUNDS` has
 * moved before. A specimen must carry the bit AND have no usable Schedule D
 * list, or it cannot reach the branch under test. */
const trustOpaquePlan = byAssets.find((r) => {
  if (g(r, "sf") || !((bootBits[rowOf.get(r)] || 0) & 131072)) return false;
  const ack = g(r, "mtiaAck");
  const trust = ack ? TRUSTS.find((t) => t.ack === ack) : null;
  return !trustScheduleDMenu(trust, false, false);
});
if (!trustUnlinkedPlan) fail("could not pick a trust-held-but-UNLINKED specimen — no live plan carries 65536 without 131072");
if (!trustOpaquePlan) fail("could not pick a trust-linked-but-OPAQUE specimen — no live plan carries bit 131072");
/* THE COMPARABLE CEILING, 2026-10-10. `app.js:4073` is
 * `star ? info.er : (noPublicPrice ? null : fundERRow(f))` — the comparable
 * branch takes the registered fund's expense ratio UNCONDITIONALLY, so a
 * collective trust with no published fee of its own publishes a retail one.
 * Measured: 45,067 published+served rows / 6,959 plans / 34,282,495
 * participants / $1.46T (Bank of America's `INSTITUTIONAL 500 INDEX TRUST`
 * VFIAX* 0.04 on $12.4B; Microsoft's `Fidelity Growth Company Pool Class S`
 * FDGRX* 0.61 on $8.2B).
 *
 * That is CORRECT, and it is correct only because of one paragraph: the page
 * says the holding has no published expense ratio, that the number is the
 * registered equivalent's, and that the trust class is normally CHEAPER so the
 * figure is a CEILING rather than the plan's price. Withdraw or weaken that
 * sentence and 34.3M participants are reading a retail fee as their trust's
 * cost with nothing to say otherwise — so it is the largest disclosure
 * dependency on this record, and nothing tested it until now.
 *
 * Chosen by a PROPERTY THE PLAN HAS (its published shard carries a row whose
 * own filed type is the one `noPublicPrice` reads) rather than by a remembered
 * ack, for the reason the loan specimen above gives. The page assertion then
 * re-derives whether a star actually rendered, so this cannot pass vacuously
 * if the resolver stops reaching the family. */
const NPP_FIND = (f) => !!(f.cit || /collective trust|pooled separate/i.test(String(f.type || "")));
const comparablePlan = byAssets.find((r) => {
  const ack = g(r, "ack");
  if (!ack || g(r, "sf") || !((idx[ack] || 0) & 1)) return false;
  try {
    const e = JSON.parse(readFileSync(`data/lineups/${shardOf(ack)}.json`, "utf8"))[ack];
    return !!(e && (e.funds || []).some(NPP_FIND));
  } catch { return false; }
});
if (!comparablePlan) fail("could not pick a comparable-fee specimen — no published menu carries a collective-trust row");

const server = spawn("python3", ["-m", "http.server", String(PORT)], { stdio: "ignore" });
try {
  // CHROMIUM_PATH: run against a system chromium when the pinned Playwright
  // version's own browser download isn't present (e.g. the CCR sandbox)
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await acceptTos(await browser.newPage());
  page.on("pageerror", (e) => fail("page JS error: " + e.message));

  /* THE CLICKWRAP GATE (2026-12-16): a fresh visitor meets it, cannot pass
   * without ticking the box, and is remembered after agreeing; the Terms and
   * Privacy pages themselves are never gated. Asked on its own browser page
   * WITHOUT acceptTos, because every other check here pre-accepts. */
  {
    const fresh = await browser.newPage();
    await fresh.goto(`http://localhost:${PORT}/`);
    await fresh.waitForSelector(".tos-gate", { timeout: 15000 }).catch(() => fail("gate: a fresh visitor was not shown the Terms gate"));
    if (!(await fresh.$eval("#tosGateGo", (b) => b.disabled).catch(() => false))) fail("gate: Continue is enabled before the box is ticked");
    if (!/not financial or investment advice/.test(await fresh.$eval(".tos-card", (c) => c.innerText).catch(() => "")))
      fail("gate: the agreement does not state 'not financial or investment advice'");
    await fresh.click("#tosGateBox"); await fresh.click("#tosGateGo");
    if (await fresh.$(".tos-gate")) fail("gate: still shown after agreeing");
    const v = await fresh.evaluate(() => { try { return localStorage.getItem("wampo.tosAccepted"); } catch (e) { return null; } });
    if (v !== TOS_VERSION) fail(`gate: agreement stored as ${JSON.stringify(v)}, expected the Terms version ${TOS_VERSION}`);
    await fresh.reload(); await fresh.waitForTimeout(800);
    if (await fresh.$(".tos-gate")) fail("gate: shown again after agreeing and reloading");
    const terms = await browser.newPage();
    for (const pth of ["terms.html", "privacy.html"]) {
      await terms.goto(`http://localhost:${PORT}/${pth}`); await terms.waitForTimeout(500);
      if (await terms.$(".tos-gate")) fail(`gate: ${pth} is gated — a visitor must be able to read what they agree to`);
    }
    await fresh.close(); await terms.close();
    console.log("  gate: shown to a fresh visitor, blocked until ticked, remembered, terms/privacy ungated");
  }

  const openPlan = async (r, label) => {
    await page.goto(`http://localhost:${PORT}/#plan=${encodeURIComponent(id(r))}`);
    await page.waitForFunction(() => /\d{4,}/.test((document.getElementById("statPlans") || {}).textContent?.replace(/,/g, "") || ""), { timeout: 45000 });
    // imitate a real visitor: some headless environments (CCR sandbox) freeze
    // the renderer ~1s after load absent user activation — timers stop and
    // in-flight response bodies never reach page JS, so on-demand shard
    // fetches stall forever without this
    await page.mouse.click(2, 2);
    await page.waitForTimeout(2500);
    const txt = await page.evaluate(() => (document.querySelector(".detail-clamp") || {}).innerText || "");
    if (!txt) fail(`${label}: report did not render (id ${id(r)})`);
    if (/\bundefined\b|\bNaN\b|\[object /.test(txt)) fail(`${label}: leaked undefined/NaN into the page`);
    // the on-demand fee fetch must have settled — a stuck placeholder means
    // the async data-layer rebuild orphaned the fetch (deep-link race)
    if (txt.includes("Loading the provider fee table")) fail(`${label}: fee table never resolved (deep-link race)`);
    if (!txt.includes("PLAN FEATURES")) fail(`${label}: features panel missing`);
    if (!txt.includes("ESPP")) fail(`${label}: ESPP status row missing`);
    return txt;
  };

  const t1 = await openPlan(fullPlan, "full-form");
  if (!/FORM 5500 AUDIT NOTES|FUND HOLDINGS|INVESTMENT OPTIONS/.test(t1)) fail("full-form: no filed content section rendered");

  const t2 = await openPlan(trustPlan, "master-trust");
  if (!/trust/i.test(t2)) fail("master-trust: no trust-sourced content or explanation");

  const t3 = await openPlan(sfPlan, "short-form");
  if (!/short[- ]form|SHORT-FORM|doesn't collect|DOL/i.test(t3)) fail("short-form: page does not explain the SF gap");
  /* The filed fact, not just the list of things the DOL does not collect.
   * Code 2K is on line 8a of the form itself, so it exists for short-form
   * filers by law and there is no excuse for withholding it. */
  if (sf2k && !/401\(m\) arrangement \(code 2K\)/.test(t3))
    fail("short-form: page does not report the filing's own 401(m) code — the generic SF sentence is shadowing it");

  /* FILED IN AGGREGATE. The plan filed a schedule; it just reports one line
   * instead of a fund list. Suppressing the menu is right — publishing a
   * "participant-directed investments" row at 99.5% of the plan would be the
   * v105 dominant-row shape — but suppressing it SILENTLY would read as "no
   * schedule was filed", which is false and is the exact confusion the
   * standing rule forbids. */
  /* TRUST-HELD BUT UNLINKED. The filing is fine and we read it; the fund
   * detail is in the trust's separate return. The page must not blame this
   * filing, which is exactly what the document-shape sentence used to do. */
  const t5 = await openPlan(trustUnlinkedPlan, "trust-held-unlinked");
  /* Every plan in this population carries a Schedule D trust NAME, so the page
   * must print that name rather than the generic "we could not match this plan
   * to that return". Asserting the generic sentence is what let a regression
   * that removed the name pass unnoticed: the weaker claim was still true. */
  const t5Name = g(trustUnlinkedPlan, "mtiaName");
  const t5flat = t5.replace(/\s+/g, " ");
  if (t5Name) {
    /* Schedule D gives the trust's name, so the page must NAME it. */
    if (!t5.includes(t5Name))
      fail(`trust-held-unlinked: page does not name the trust (${t5Name}) — the generic sentence is shadowing the specific one`);
    if (!/not a gap in our reading of the filing/i.test(t5flat))
      fail("trust-held-unlinked (named): page does not clear our reading of the plan's own filing");
  } else {
    if (!/interest in a master trust/i.test(t5))
      fail("trust-held-unlinked: page does not say the assets are an interest in a master trust");
    if (!/plan's own filing was read without trouble/i.test(t5flat))
      fail("trust-held-unlinked: page no longer clears the plan's own filing of the gap");
    if (!/we could not match this plan to that return/i.test(t5flat))
      fail("trust-held-unlinked: page does not say we failed to MATCH the plan to a trust return");
  }
  /* Applies to BOTH shapes: the document-shape sentence blames the filing and
   * is false for every plan in this population. */
  if (/could not read it — that's our gap|pages are not present in the public copy/i.test(t5))
    fail("trust-held-unlinked: the false document-shape sentence is still being rendered");

  /* LINKED but the trust's own return is opaque. The page must NOT say we
   * failed to match a trust we did match - that would be a second false
   * claim replacing the first. */
  const t6 = await openPlan(trustOpaquePlan, "trust-linked-opaque");
  if (!/interest in a master trust/i.test(t6))
    fail("trust-linked-opaque: page does not say the assets are an interest in a master trust");
  if (!/that return does not publish a fund-by-fund list we can read either/i.test(t6.replace(/\s+/g, " ")))
    fail("trust-linked-opaque: page does not say it is the TRUST's return that lacks a readable fund list");
  if (/we could not match this plan to that return/i.test(t6.replace(/\s+/g, " ")))
    fail("trust-linked-opaque: page claims we could not match a trust we DID match");

  /* A loan row must READ as a loan: labelled, and carrying no expense ratio.
   * The predicate lives once, in app.js; this asserts the RENDER instead of a
   * second copy of the rule — and it asserts it on the page, because a
   * store-side count called a live regression an improvement earlier today. */
  const tL = await openPlan(loanPlan, "participant-loan");
  const loanCells = await page.evaluate(() => [...document.querySelectorAll("tr")]
    .map((tr) => [...tr.querySelectorAll("td")].map((x) => x.innerText.replace(/\s+/g, " ").trim()))
    .filter((td) => td.length >= 5 && /^(?:participant[- ]?)?loans?\b|^notes? receivable from participants?\b/i.test(td[0]))
    .map((td) => ({ name: td[0], type: td[1], er: td[2] })));
  if (!loanCells.length) fail("participant-loan: specimen rendered no loan row at all");
  for (const c of loanCells) {
    if (!/not a menu choice/i.test(c.type))
      fail(`participant-loan: ${JSON.stringify(c.name)} renders type ${JSON.stringify(c.type)} — it is a plan asset, not a menu choice`);
    if (c.er !== "\u2014")
      fail(`participant-loan: ${JSON.stringify(c.name)} publishes an expense ratio (${JSON.stringify(c.er)}) — a loan has none`);
  }

  /* A STARRED FEE MUST CARRY ITS CEILING. Asserted on the PAGE and in both
   * directions: the starred rows are counted first, so if the resolver stops
   * reaching this family the test FAILS as unexercised rather than passing with
   * nothing to check — the shape that let a `-6-` arm sit inert and a
   * hand-built fixture bless a false zero. */
  const tC = await openPlan(comparablePlan, "comparable-ceiling");
  const starCells = await page.evaluate(() => [...document.querySelectorAll(".fund-ticker")]
    .map((x) => x.innerText.trim()).filter((s) => s.endsWith("*")));
  if (!starCells.length)
    fail("comparable-ceiling: specimen rendered no asterisked ticker — the specimen no longer exercises the comparable branch");
  /* THE FEE IS WITHDRAWN FROM A COMPARABLE (2026-11-13), so the check that
   * mattered is no longer about WORDING at all: assert on the PAGE that a
   * starred row's expense-ratio cell is empty. The three greps this replaces
   * all described the old claim — that the printed figure was "a ceiling, not
   * the plan's price" — and a grep for that sentence would now force the note
   * to describe a number the page does not show. The row-level assertion
   * below cannot be satisfied by prose, which is the whole point: the earlier
   * version passed for weeks while the cell beside the asterisk carried a
   * registered fund's fee on a collective trust. */
  const starFees = await page.evaluate(() => [...document.querySelectorAll("tr")]
    .filter((tr) => [...tr.querySelectorAll(".fund-ticker")].some((x) => x.innerText.trim().endsWith("*")))
    .map((tr) => {
      const td = [...tr.querySelectorAll("td")].map((x) => x.innerText.replace(/\s+/g, " ").trim());
      return { name: td[0], er: td[2] };
    }));
  if (!starFees.length)
    fail("comparable-ceiling: no starred ROW was readable — the row-level assertion is unexercised");
  for (const c of starFees) {
    if (c.er !== "\u2014" && c.er !== "")
      fail(`comparable-ceiling: starred row ${JSON.stringify(c.name)} still publishes an expense ratio (${JSON.stringify(c.er)}) — a comparable is symbol only`);
  }
  const cFlat = tC.replace(/\s+/g, " ");
  if (!/publish no fee or return/i.test(cFlat))
    fail("comparable-ceiling: the note no longer states that NO fee or return is published for a comparable");
  if (!/normally\s*cheaper/i.test(cFlat))
    fail("comparable-ceiling: the comparable note no longer states the DIRECTION (the trust class is normally cheaper)");

  const t4 = await openPlan(aggPlan, "filed-in-aggregate");
  if (!/in aggregate/i.test(t4))
    fail("filed-in-aggregate: page does not explain that the FILING reports investments in aggregate");
  if (!/That's how\s+the plan filed, not a gap in our reading of it/i.test(t4.replace(/\s+/g, " ")))
    fail("filed-in-aggregate: the explanation no longer distinguishes the filing's choice from our gap");

  /* The match-quote guard exists twice — scripts/lib-quote.mjs for the static
   * pages, a twin inside app.js for the interactive report — because one is a
   * module and the other is a plain browser script. It has already drifted
   * between two homes once, and the static pages published a false heading on
   * 615 pages for as long as it did. Run the BROWSER copy, in the real page,
   * against the same pinned filings the module's --selftest uses. */
  const cases = JSON.parse(readFileSync("docs/quote-guard-cases.json", "utf8")).cases;
  const verdicts = await page.evaluate((cs) => {
    if (typeof window.__wampoMatchQuoteOk !== "function") return null;
    return cs.map((c) => window.__wampoMatchQuoteOk(c.text, c.hasFormula));
  }, cases);
  if (!verdicts) fail("app.js no longer exposes __wampoMatchQuoteOk — the guard cannot be cross-checked");
  const drift = cases.map((c, i) => [c, verdicts[i]]).filter(([c, got]) => got !== c.expect);
  if (drift.length) {
    for (const [c, got] of drift) console.error(`  app.js guard: expected ${c.expect}, got ${got} — ${c.why}`);
    fail(`match-quote guard in app.js disagrees with docs/quote-guard-cases.json on ${drift.length} of ${cases.length} filings`);
  }

  /* Same drift protection for the VESTING quote guard, which has the same two
   * homes and the same disease: 41 plans / 226,729 participants published a
   * loan limit, a withdrawal rule or raw form-table text under "Employer-money
   * vesting". The browser twin is SLICED verbatim from scripts/lib-quote.mjs,
   * so a disagreement here means the slice was edited by hand. */
  const vCases = JSON.parse(readFileSync("docs/quote-guard-cases.json", "utf8")).vestingCases || [];
  if (!vCases.length) fail("docs/quote-guard-cases.json carries no vestingCases — the vesting twin is unchecked");
  const vVerdicts = await page.evaluate((cs) => {
    if (typeof window.__wampoVestingQuoteOk !== "function") return null;
    return cs.map((c) => window.__wampoVestingQuoteOk(c.text));
  }, vCases);
  if (!vVerdicts) fail("app.js no longer exposes __wampoVestingQuoteOk — the guard cannot be cross-checked");
  const vDrift = vCases.map((c, i) => [c, vVerdicts?.[i]]).filter(([c, got]) => got !== c.expect);
  if (vDrift.length) {
    for (const [c, got] of vDrift) console.error(`  app.js vesting guard: expected ${c.expect}, got ${got} — ${c.why}`);
    fail(`vesting-quote guard in app.js disagrees with docs/quote-guard-cases.json on ${vDrift.length} of ${vCases.length} filings`);
  }

  /* And the ACCELERATION-ONLY qualifier, which decides whether a published
   * vesting quote carries the sentence saying it states when vesting is
   * accelerated rather than how it is earned. 59 plans / 51,205 participants
   * publish such a quote as their WHOLE vesting answer. Same two homes, same
   * slice, so a disagreement here means app.js was hand-edited. */
  const aCases = JSON.parse(readFileSync("docs/quote-guard-cases.json", "utf8")).accelCases || [];
  if (!aCases.length) fail("docs/quote-guard-cases.json carries no accelCases — the acceleration twin is unchecked");
  const aGot = await page.evaluate((cs) => {
    if (typeof window.__wampoAccelOnly !== "function") return null;
    return cs.map((c) => window.__wampoAccelOnly(c.text));
  }, aCases);
  if (!aGot) fail("app.js no longer exposes __wampoAccelOnly — the qualifier cannot be cross-checked");
  const aDrift = aCases.map((c, i) => [c, aGot?.[i]]).filter(([c, got]) => got !== c.expect);
  if (aDrift.length) {
    for (const [c, got] of aDrift) console.error(`  app.js accel qualifier: expected ${c.expect}, got ${got} — ${c.why}`);
    fail(`acceleration qualifier in app.js disagrees with docs/quote-guard-cases.json on ${aDrift.length} of ${aCases.length} cases`);
  }

  /* And the same for the quote TRIM, which has the same two homes as the two
   * guards above and is the thing that decides a published quote's FIRST
   * CHARACTER. Lithia Motors (30,021 participants) published its match quote
   * with the Schedule-H column bar still on the front. The browser copy is
   * SLICED verbatim from scripts/lib-quote.mjs, so a disagreement here means
   * the slice was edited by hand. The fixtures carry the refusals too: a comma
   * is NOT debris (it is the inside of `$23,000`) and neither is a bullet. */
  const tCases = JSON.parse(readFileSync("docs/quote-guard-cases.json", "utf8")).trimCases || [];
  if (!tCases.length) fail("docs/quote-guard-cases.json carries no trimCases — the quote trim is unchecked");
  const tGot = await page.evaluate((cs) => {
    if (typeof window.__wampoQuoteTrim !== "function") return null;
    return cs.map((c) => window.__wampoQuoteTrim(c.text));
  }, tCases);
  if (!tGot) fail("app.js no longer exposes __wampoQuoteTrim — the quote trim cannot be cross-checked");
  const tDrift = tCases.map((c, i) => [c, tGot[i]]).filter(([c, got]) => got !== c.expect);
  if (tDrift.length) {
    for (const [c, got] of tDrift) console.error(`  app.js quoteTrim: ${c.why}\n    want ${JSON.stringify(c.expect.slice(0, 100))}\n    got  ${JSON.stringify(String(got).slice(0, 100))}`);
    fail(`quote trim in app.js disagrees with docs/quote-guard-cases.json on ${tDrift.length} of ${tCases.length} fixtures`);
  }

  /* Same drift protection for the coverage band: scripts/lib-disclose.mjs is
   * canonical, app.js carries a twin because it is a plain browser script.
   * Run the BROWSER copy against the module's own boundary cases. */
  const { coverageBand, frozenClaimOk, cleanFiledName, isParticipantLoanRow, isLoanDescriptionRow,
    isAnnuityContractRow, annuityFeeIsGuaranteeOnly, isCollectiveTrustName, isLoanVocabularyRow, isLoanAccountRow, isLoanAnswerRow, isLoanMaturityRow,
    isForfeitureAccountRow,
    isDirectionCaptionRow,
    isOfficeListRow, isPageBreakCaptionRow,
    isInvestmentContractRow, isMistypedStockRow, isBankDepositRow,
    mistypedStockFeeIsGuaranteeOnly, issuerPricedER, leadingHouse,
    employerStockSymbolOk, sponsorNameKey, trustScheduleDMenu,
    GUARANTEE_PRICED_WORDS } = await import("./lib-disclose.mjs");
  const frozCases = [
    [true, "The Plan was terminated effective December 31, 2023.", "Capital Region Medical"],
    [true, "As amended on December 31, 2024, the Plan was frozen and all participants of the Plan became fully vested.", "Hanes Companies, Inc."],
    [true, "As of December 31, 2024, the Hanes Retirement Plan was frozen.", "Leggett & Platt, Incorporated"],
    [true, "The Solar Energy World 401k plan was frozen to new contributions as of January 31, 2025.", "Comcast Corporation"],
    [true, "A participant will become 100 percent vested in the event the Company permanently discontinues contributions to the Plan.", "Honeywell International Inc"],
    [true, "As of January 1, 2025, the Plan was frozen, and employees became eligible to participate in the Cayuga Health 401(k).", "Cayuga Medical Associates"],
    [true, "", "Anyone"],
    [false, "The Plan was terminated effective July 31, 2024.", "Macatawa Bank"],
  ];
  const frozGot = await page.evaluate((cs) => {
    if (typeof window.__wampoFrozenClaimOk !== "function") return null;
    return cs.map(([f, t, sp]) => window.__wampoFrozenClaimOk(f, t, sp));
  }, frozCases);
  if (!frozGot) fail("app.js no longer exposes __wampoFrozenClaimOk — the frozen guard cannot be cross-checked");
  const frozDrift = frozCases.filter(([f, t, sp], i) => frozenClaimOk(f, t, sp) !== frozGot[i]);
  if (frozDrift.length) fail(`frozen guard in app.js disagrees with scripts/lib-disclose.mjs on ${frozDrift.length} of ${frozCases.length} cases`);

  const covCases = [[95, 100, false], [100, 100, false], [949, 1000, false], [950, 1000, false],
    [1050, 1000, false], [1051, 1000, false], [3491, 5291, false], [400, 1000, false],
    [1000, 1000, true], [0, 1000, false], [1000, 0, false]];
  const covGot = await page.evaluate((cs) => {
    if (typeof window.__wampoCoverageBand !== "function") return null;
    return cs.map(([t, a, tr]) => { const r = window.__wampoCoverageBand(t, a, tr); return r ? `${r.kind}:${r.severe}` : null; });
  }, covCases);
  if (!covGot) fail("app.js no longer exposes __wampoCoverageBand — the coverage band cannot be cross-checked");
  const covDrift = covCases.filter(([t, a, tr], i) => {
    const r = coverageBand(t, a, tr);
    return (r ? `${r.kind}:${r.severe}` : null) !== covGot[i];
  });
  if (covDrift.length) fail(`coverage band in app.js disagrees with scripts/lib-disclose.mjs on ${covDrift.length} of ${covCases.length} cases`);

  /* THE FILED-NAME CLEANER, tethered 2026-09-27. The static pages rendered the
   * RAW stored name for their whole existence — 2,790 rows on pages serving
   * 9,689,129 participants showed what a report reader never saw — so
   * build-seo-pages now calls scripts/lib-disclose.mjs's copy. app.js keeps its
   * own because it is a plain browser script, and THIS is what stops the two
   * drifting: every case below is a real filed name from the store, plus the
   * three controls that must come back UNCHANGED. */
  const nameCases = [
    /* 2026-10-04, THE SELF-REPEAT COLLAPSE. Checked before adding, for the
     * reason this comment keeps being written: not one case below reaches the
     * collapse, so the twin would agree whether or not it carried it. The
     * first four must COLLAPSE — ADP's all-caps second column, a doubling
     * whose second copy carries the share class, a doubling with a trailing
     * noun, and an exact one — and the last three must come back WHOLE,
     * because they are two DIFFERENT members of one series and not a copy. */
    "Northern Trust S&P 500 Index Fund NORTHERN TRUST S&P 500 INDEX FUND",
    "T. Rowe Price Retirement 2045 Fund T. Rowe Price Retirement 2045 Fund-I Class",
    "Vanguard Real Estate Index Admiral Vanguard Real Estate Index Admiral Fund",
    "Vanguard Target Retirement 2045 Vanguard Target Retirement 2045",
    "Mfo Depot Lifepath 2030 Mfo Depot Lifepath 2045",
    "BR LifePath Index 2050 W BR Life Path Index 2055 W",
    "Alerus Mmkt Alerus Mmkt",
    /* 2026-09-30, the TRAILING PLUS MARKER. Checked before adding, for the
     * reason this comment keeps being written: not one case below reaches
     * either plus arm, so the twin would agree whether or not it carried
     * them. The first four must STRIP; the last five must come back WHOLE,
     * because their plus is part of the name — `INST+` is Institutional PLUS,
     * a different share class from `-INST`, and `iShares TR 20+` is the 20+
     * Year Treasury ETF. `… Idx | +e` also tests the ORDER: it must recover
     * its share class as `… Idx I`, not end at a bare bar. */
    "Vanguard Extended Market Idx | +e",
    "Vngrd Wlsly Inc Adml +",
    "Fidelity 500 Index +a",
    "LgCap S&P 500 Index Sep Acct+",
    "VANGUARD EXT MKT INDX-INST+",
    "VANGUARD TOT BD MKT IDX-INS+",
    "iShares TR 20+",
    "Target Date 2065+",
    "GOVERNMENT NAT MTG AS REMIC PT SOFR30A+",
    /* THE TWO NOISE SCREENS, 2026-09-29. Added for the same reason as
     * everything below: not one existing case reaches `bwNoise` or the two
     * new furniture participles, so the twin would agree whether or not it
     * carried them. All six must be KEPT WHOLE, and every one of them is a
     * string the arm STRIPPED before this change — a share-count column, the
     * OCR'd N/A column in two spellings, an OCR'd measurement basis, and two
     * prose continuations that were publishing as holdings named after a
     * relative pronoun. */
    "Mutual Fund 99,566.045 shs",
    "Mutual fund NIA NIA 233,946 dy",
    "Mutual Fund nla nla nla 945",
    "Investments measure at NAV",
    "Mutual Fund that invests at least 80% of",
    "Mutual Fund investing in the domestic",
    /* THE TRUSTEE'S CORPORATE STYLE, 2026-10-03. Added for the same reason:
     * no case above reaches the entity arm, so the browser twin would agree
     * whether or not it carried it. The first two must STRIP to the fund; the
     * last two must come back WHOLE, and those are the ones a previous version
     * of this arm got wrong — each leaves a remainder with no house in it. */
    "State Street Bank & Trust Company SSGA S+P 500 INDEX SER A",
    "Nationwide Trust Company, FSB Vanguard Target Retirement 2030",
    "JP Morgan Investment Management Large Cap Growth",
    "Geode Capital Management Trust Company Fidelity Investments",
    /* the unit-count arm, 2026-10-04: no case above reaches it, so the twin
     * would agree whether or not it carried it. The last two must come back
     * WHOLE -- a bare four-digit number is a vintage. */
    "BlackRock MSCI ACWI Ex-US IMI Index, 92,383,792 units",
    "Blackrock Lifepath NL Ret 2055, 20,630,878 units",
    "Mfo Depot Lifepath 2030 Unit",
    "Lifestyle Fund Aggressive Portfolio (3897 units)",
    /* 2026-09-29, added for the reason every previous cycle's were: not one
     * case above reaches the `investments` caption or the initial guard, so
     * the twin would agree whether or not it carried them. */
    "Investments Vanguard Bond Index Fund",
    "INVESTMENT CO OF AMERICA Class R-4",
    "Registered Investment Company T. Rowe Price Overseas",
    "Investments using NAV (CCT funds)",
    "MUTUAL FUNDS SHARES / UNITS Fidelity 500 Index",
    /* 2026-09-29, the LEADING SINGLE QUOTE. Checked before adding, for the
     * reason this comment keeps being written: NOT ONE of the 27 cases above
     * leads with a quote of any kind, so the twin agreed whether or not it
     * carried this arm. The last two must come back WHOLE — a balanced
     * double-quoted term, and a remainder of one word. */
    "‘Vanguard 500 Index Fund Admiral Shares",
    "'VANGUARD EXPLORER ADM",
    "‘TIAA Access Lifecycle 2050 T'4",
    "\"Brokerage\" Account",
    "‘Uncoln",
    "Mutual Funds, at Fair Value Schwab S&P 500 Index",
    "MUTUAL FUNDS SHARES I UNITS Vanguard 500 Index Admiral Fund",
    "Money market fund - Vanguard Federal Money Market Fund",
    "POOLED SEPARATE ACCOUNT, AT FAIR VALUE TIAA Real Estate",
    "922908371 VANGUARD EXT MKT INDX-INST+",
    "AB Global Fixed Income Collective Trust",
    "T Rowe Price Blue Chip Growth - Class |",
    "JP Morgan JP Morgan Mid Cap Growth Fund",
    "Fidelity 500 Index \u00ab",
    "V an gu ard Targe t Re tire m e nt 2045 Tru st II",
    /* the comma family, 2026-09-28 */
    "Mutual Fund, Freedom Index 2030",
    "Pooled Separate Account, TIAA Real Estate",
    "Money market fund, Fidelity Govt Money Market Fund",
    "Mutual Fund, The Growth Fund of America",
    /* TYPE_SUFFIX must not leave a dangling fragment, 2026-09-28 */
    "Shares of registered investment companies",
    "Vanguard Institutional Index Fund Mutual Fund",
    /* TYPE_SUFFIX widened 2026-09-28, and these six exist because the negative
     * control FAILED TO FAIL without them: drifting the twin's DANGLING_TAIL
     * from case-sensitive to `/i` left every one of the cases above green, so
     * the tether was decorative for the newest rule in it. Each of these
     * reaches an arm the older cases cannot.
     *   - a trailing ` funds` on `collective trust`, and the bare
     *     `separate account`: the two vocabulary gaps;
     *   - `Common and Collective Trust Fund`, which the space-less
     *     `common/collective` arm could only cut the tail off;
     *   - `Global A …`, where a trailing share-class `A` must NOT read as an
     *     article — the case-sensitivity the drift test flips;
     *   - `… Fund of mutual fund`, which the dangling guard must now REFUSE
     *     to strip where the old code produced `… Fund of`;
     *   - `Korn Ferry Master Trust`, which must never be stripped at all. */
    "PIMCO RealPath Blend 2030 Collective Trust Funds",
    "BLACKROCK SP 500 IDX (IS) Separate Account",
    "Retirement 2055 Common and Collective Trust Fund",
    "Global A Pooled separate accounts",
    "Fidelity 500 Index Fund of mutual fund",
    "Korn Ferry Master Trust",
    /* the leading-parenthetical family, 2026-09-28 */
    "Mutual funds (continued) Dodge & Cox International Stock Fund",
    "MUTUAL FUNDS (Continued) FID FREEDOM 2060 K",
    "Mutual Funds (at fair value) American Century Value Fund",
    "Stable Value Fund (i)",
    "Mutual Funds (TIAA-CREF, not certified) CREF Stock R1",
    /* the bare-whitespace family, 2026-09-28 */
    "Registered Investment Company Vanguard Inter-Term Bnd Index Fd Adm",
    "Common/Collective Trust Prin LifeTime Hybr 2035 CIT Z",
    "Registered Investment Company PGIM Ttl Ret Bond R2 Fund",
    "Registered Investment Company Am Fds EuroPacific Grth R6 Fd",
    "Pooled Separate Accounts Prin LgCp S&P 500 Index SA-Z",
    /* the page-break `(continued)` family in the NAME column, 2026-09-28 —
     * captions the earlier arm cannot reach because they open with a firm, a
     * heading or a model portfolio rather than a vehicle type. The last two
     * are the ARTICLE cases, which the shared remainder screen refused until
     * it was told to look past a leading `the`. */
    "Fidelity Management Trust Company (continued) VANG SM CP IDX IS PL",
    "Exchange Traded Funds: (continued) iShares U.S. Home Construction ETF",
    "Stock (Continued) Wingstop Inc",
    "John Hancock sub-accounts (continued) The Growth Fund of America",
    "Renasant Growth Model Fund - (Continued) The Hartford Dividend and Growth Fund",
    /* controls: a real name whose vehicle word is part of it, a bare type that
     * must stay visible to the generic-name audit, and a real quoted class */
    "Index Fund invested in stocks included in the S&P 500",
    "Mutual funds",
    "Stable Value Fund",
    /* controls for the arm above: a caption with NOTHING after it, and one
     * whose remainder is a bare share class. Neither may be cut — a strip that
     * leaves a dangling fragment is the defect this record shipped a fix for
     * once already ("Shares of"). */
    "Common/Collective Trust Funds (Continued)",
    "Common/Collective Trust Funds (Continued) Class R6",
    /* THE DOUBLED SHARE CLASS, 2026-09-30, added because NOT ONE of the 67
     * cases above reaches the new arm — the tether agreed whether or not
     * app.js carried it, the decorative-control failure this record has now
     * paid for three times. Six must-STRIP: */
    "Class K Fidelity Contrafund Class K",
    "Class R-6 EuroPacific Growth Fund Class R-6",
    "R6 American Funds Wash Mutual R6",
    "Class K6 Fidelity Contrafund Class K6",
    "Class IS ClearBridge Small Cap Growth fund, Class IS",
    "R6 Hartford Balanced Inc-R6",
    /* …and seven must-KEEP, one per way the arm can be wrong. The first two
     * are the class-first STYLE, where the lead is the ONLY statement of the
     * class and stripping destroys it. The next two state two DIFFERENT
     * classes, where nothing says which is wrong — and the second of them is
     * the row that FOUND this defect (Innovative Employee Solutions, 5,856
     * ppl), deliberately pinned on the refused side. Then the three generic
     * remainders, where the letter is a real designation of the employer's
     * own stock: QuikTrip files the first at $3,535,256,080 and Moog the
     * second at $369,929,005. The last is the reason the bare single-letter
     * head needs the word "Class" in front of it — an initial is not a
     * share class. */
    "Class R6 Fidelity Global ex U.S. Index Fund",
    "Class R6 American Funds 2040 Target Date Retirement Fund",
    "Class R1 Macquarie Mid Cap Growth R6",
    "II Class R1 Blackrock LifePath Index 2030 Fund S",
    "Class E Common Stock",
    "Class B Common Stock",
    "T. Rowe Price Retirement 2030 Fund Class R",
    /* THE UNCLOSED PARENTHETICAL, 2026-09-30, added because NOT ONE of the 74
     * cases above carries an unbalanced bracket — the tether agreed whether or
     * not app.js carried this arm, which is the decorative-control failure
     * this record has now paid for four times. Six must-STRIP, every one a
     * real stored name: the row that found it, two State Street securities-
     * lending rows cut at a share count, a TIAA Access row cut mid-description,
     * a bracket with nothing in it at all, and the LVIP rename note. */
    "Charles Schwab Institutional – Personal Choice Retirement Account (comprising of common st",
    "State Street Global All Cap Equity Ex-U.S. Index Securities Lending Series Fund Class X (2",
    "Vanguard FTSE Social Index Fund Admiral Shares (2,176.30",
    "TIAA Access DFA Emerging Markets Portfolio Fund (Invested primarily in foreign equity secu",
    "FID INSTL CASH US GOVT FD (",
    "LVIP Macquarie Diversified Income Fund (WAS DELAWARE",
    /* …and ten must-KEEP. The first four are the OCR'D LETTER OR DIGIT family,
     * where the `(` sits INSIDE a word and the real name is what FOLLOWS it —
     * `Real (state` is Real ESTATE, `206(` is 2060 — refused by the SPACE
     * condition. The next four carry substantive content inside the bracket
     * and are refused by the HEAD-LONGER condition, two of them on that
     * condition ALONE (Eversource's ESOP note and a TIAA Access row whose
     * description is simply longer than its name — the SAME family as a
     * must-strip above, which is the honest shape of this rule: it is
     * conservative, not clairvoyant). The last two are the three-word floor,
     * `Security-backed (` on that condition ALONE, so a strip can never leave
     * a fragment. EACH CONDITION HAS A PIN OF ITS OWN — the first draft of
     * this block had none for two of the three, so two thirds of the negative
     * control could not fail. */
    "Vanguard Real (state Index Admiral",
    "American Funds 206( Target Date R6",
    "John Hancock Trust Com(any",
    "Alger SmallCapFocusClassASSS(MutualFund",
    "Eversource Common Shares Fund (including the ESOP allocated Eversource Energy Common Share",
    "TIAA Access Nuveen Small-Cap Equity Fund (invested in small-cap domestic equity securities",
    "PSA (investing in American Funds 2065 - TD",
    "Fund Non-Lending (Tier III Northern Trust S&P 500 Index Fund Non-Lending",
    "Security-backed (",
    "Gia (Including Frozen Reserve",
    /* A CONTROL CHARACTER WHERE A SPACE BELONGS, 2026-10-01. Added because
     * NOT ONE of the 84 cases above carries a control character — checked, so
     * the twin would have agreed whether or not it carried this arm, which is
     * the decorative-control failure this record has now paid for five times.
     * All seven are stored names. The first three are the live shape at 0x03;
     * the fourth is the same defect at 0x02, which is why the rule is the
     * CHARACTER CLASS and not the +29 story; the fifth has the character at
     * BOTH ends, so the collapse and the trim are both exercised; and the
     * last two are the COMPOSITION, where the restored space hands a trailing
     * vehicle caption to `TYPE_SUFFIX`, which could not see it before. */
    "Vanguard\u0003Target\u0003Ret\u00032065",
    "Fidelity\u0003Investments\u0003Money\u0003Market",
    "T.\u0003Rowe Price Sml Cap Value Fund\u0003",
    "Vanguard Target Retirement Fund\u00022050",
    "\u0003Money\u0003Market \u0003\u0003\u0003\u0003\u0003",
    "Putnam Large Cap Value IA Collective Trust\u0003",
    "Vanguard Target Retirement Fund\u00022035 Mutual funds",
    /* A PAGE-BREAK CAPTION LEADING THE NAME, 2026-10-01. Added because NOT ONE
     * of the 103 cases above reaches either new arm — checked, not assumed, so
     * the tether would have agreed whether or not app.js carried them: the
     * decorative-control failure this record has now paid for six times.
     *
     * Ten must-STRIP, every one a stored name: the four spellings the whole
     * population uses (`Continued`, `continued`, `(Continuation)`, `Cont'd`),
     * a bare page reference and a parenthesised one, the two rows whose
     * separator is a dash (which are the participant-loan prose the strip
     * hands to a guard that was blind to it), and TWO carrying their own
     * vehicle caption in front — `Mutual Funds, at Fair Value - Continued …`
     * is why this arm sits AFTER the leading-dash re-run rather than before
     * it, because TYPE_PREFIX leaves the dash behind and the anchor then
     * fails.
     *
     * Then five must-KEEP, and each pins a different condition:
     *   `Continued from page 10`   — the page reference is the WHOLE string,
     *       so the remainder is empty. This is the BACKTRACKING pin: written
     *       as one regex with the reference optional, the engine gives it back
     *       and publishes `from page 10` as the holding's name.
     *   `Continued Balance Brought Forward` — the carried-forward refusal.
     *       Stripping leaves a non-name standing as the name on 52.8% of a
     *       plan's menu; it is TYPED instead.
     *   `Continued Total Intl Stock Index Adm` — the shared remainder screen,
     *       and a NAMED COST: `Total` is furniture, so this real fund keeps
     *       its caption. Refusing a repair is the safe direction.
     *   `NYL INSURANCE IPG GRP ANNUITY CONT.` — why a bare `Cont.` is not in
     *       the vocabulary: that abbreviation is CONTRACT.
     *   `PAYROLL MADE EASY, INC DBA CONTINUUM RETIREMENT SAVINGS PLAN` — why
     *       the rule is anchored and asks for a word boundary. */
    "continued Vanguard Target Retirement Fund 2045",
    "Continued Fidelity Freedom Index 2030 Fund Investor Class",
    "(Continuation) PIMCO RealPath Blend 2055 INST",
    "Cont'd Vanguard Energy Index Fund",
    "Continued from previous page Principal LifeTime Hybrid 2035 Fund",
    "(continued from previous page) Yourpath Ishares 2035 Growth",
    "continued- Loans Participants Interest rates ranging from 10.00% to 10.50% with various m",
    "continued - Loans Participants Interest rates ranging from 8.00% to 9.50% with various m",
    "Mutual Funds, at Fair Value - Continued Vanguard Target Retirement 2040 Fund",
    "Pooled Separate Accounts, at Fair Value - Continued JH Multimanager 2035 Lifetime Fund",
    "Continued from page 10",
    "Continued Balance Brought Forward",
    "Continued Total Intl Stock Index Adm",
    "NYL INSURANCE IPG GRP ANNUITY CONT.",
    "PAYROLL MADE EASY, INC DBA CONTINUUM RETIREMENT SAVINGS PLAN",
    /* …and three more must-KEEP that exist only because the per-condition
     * control said the conditions they test were UNTESTED. Two are stored
     * rows of the TRAILING-caption class, which is a different item and must
     * come back untouched: without the `^` anchor the rule strips from a
     * caption in the MIDDLE of the string and types a real fund as a caption.
     * The third is CRAFTED and labelled so — no stored row is a bare page
     * reference with nothing after it, so the backtracking hazard has no
     * filed witness, and this is the only pin in the block that is not a
     * filed name. */
    "Co-op Stable Asset Fund (continued)",
    "Common/Collective Trust Funds (Continued) T. Rowe Price Retire 2030 Trust Fund",
    "Continued from previous page",
    /* THE FRACTIONAL LEADING COUNT — 2026-10-11. The hand-maintained twin and
     * the module both have to carry the optional `(?:\.\d+)?`, and before this
     * ship NEITHER did; a drift here means one copy strips a collective
     * trust's unit count and the other publishes it as part of the name. Two
     * must-strip cases (a bare type caption and a real fund the count was
     * hiding) and the two vintage decoys the anchor exists for. */
    "1,341.08 Common/Collective Trust",
    "118,732.04 Fidelity Freedom 2035 K6",
    "2045.00 Target Date Fund",
    "1,341.08 Trust",
  ];
  const nameGot = await page.evaluate((cs) => {
    if (typeof window.__wampoCleanFiledName !== "function") return null;
    return cs.map((n) => window.__wampoCleanFiledName(n));
  }, nameCases);
  if (!nameGot) fail("app.js no longer exposes __wampoCleanFiledName — the filed-name cleaner cannot be cross-checked");

  /* THE GENERIC-NAME PREDICATE, tethered 2026-09-28, and this one is GENERATED
   * rather than hand-twinned. lib-4i derives GENERIC_TYPE_ANY from
   * GENERIC_TYPE_NAME by two asserted string replacements, so it is a DERIVED
   * pattern; app.js carries the COMPILED source written in by a script. That
   * removes the transcription risk and leaves exactly one risk in its place —
   * that the derivation in lib-4i changes and the generated copy is not
   * regenerated. This is the check for that, and it is why the copy may be
   * generated at all.
   *
   * The cases are the ones v188 pinned as decoys plus the real funds that must
   * survive: a strip that removes only non-identifying wrappers cannot reach a
   * name that identifies something. */
  const { isGenericTypeName } = await import("./lib-4i.mjs");
  const genCases = ["Mutual funds", "Mutual Fund Shares", "Registered Investment Company",
    "Common collective trust", "Shares of registered investment companies",
    "Sub-total: Registered Investment Companies", "DESCRIPTION: POOLED SEPARATE ACCOUNT",
    "Mutual fund shares", "Pooled separate accounts", "Guaranteed investment contract",
    /* THE DERIVED ARMS, and these are the whole point. My first draft of this
     * tether was GREEN when the v187 `commingled` arm was deleted from the
     * generated copy, because not one case exercised it — a check that cannot
     * fail is decorative, which this record has paid for before. GENERIC_TYPE_ANY
     * differs from GENERIC_TYPE_NAME in exactly two ways and both are pinned
     * here: v137's PLURALISATION (`trusts`, `collective trust funds`) and
     * v187's EXTRAS (`commingled … funds`, `pooled separate account funds`). */
    "Commingled funds", "Commingled trust funds", "Commingled investment funds",
    "Pooled separate account funds", "Collective trust funds", "Common collective trusts",
    /* v189's DESPACED arm, and these exist because the tether did NOT fail when
     * that arm was added: not one of the cases above reaches it, so the check
     * was decorative for the newest rule in it. A kerned font sprays spaces
     * through an asset-class label and the vocabulary sees a string no arm
     * matches; the comparison strips the spaces from both sides. Removing the
     * arm from the generated twin must fail HERE. */
    "M utual Fund", "Mutua l Fund", "Regi s tered i nves tment compa ni es",
    "Colle ctive Trust", "Registered Investm ent Com pany", "Group Annuity C ontrac t",
    /* v197's TWO ARMS, pinned for the same reason the v189 cases were and this
     * time with the reason MEASURED: of the 64 probes in the generator exactly
     * two reach these arms and NEITHER changes verdict, so the tether would
     * have been decorative for the newest rules in it. Arm A is one edit from
     * the vocabulary's own enumerated language; arm B is a leading `Plan`. */
    "Registered invesmtent company", "Mutuai Fund", "Mututal Fund", "Matual Funds",
    "Guranteed Investment Contract", "Pooled Seperate Account", "Common/Coliective Trust",
    "Commen Stock", "Collectve Trust Funds", "Registered Investmnet Companies",
    "TUTUAL FUNDS", "Group Annuity Contact", "Plans Master Trust",
    "Plan's Interest in Master Trust", "Plan Assets",
    /* must NOT be generic — real funds, including v188's pinned controls */
    "Fidelity 500 Index Fund", "Vanguard Target Retirement 2030",
    "AMERICAN FUNDS BLANC MUTUAL FUND", "Mutual of America MUTUAL FUND",
    "Separate Account A, at fair value", "Fidelity Government Money Market Fund",
    "Vanguard tax-Managed Balanced Fund Admiral Shares Registered Investment Company",
    /* v197's must-KEEPs, and these ARE the safety argument. `Truist` is a BANK
     * one edit from `trust`, refused by the ten-letter floor. `Common Stock B`
     * and `Class E Common Stock` are real employer-stock designations (QuikTrip
     * files the latter at $3,535,256,080), refused by the single-character last
     * token. `Plan Loan Default Fund` is a real TIAA fund and stands for the
     * 155 of 160 leading-plan names arm B leaves alone; the four funds and two
     * firms after it stand for the 3,296-row leading-word population that a
     * general one-word strip would have destroyed. */
    "Truist", "Tru ist", "Common Stock B", "Class E Common Stock",
    "Plan Loan Default Fund", "Plan Fidelity 500 Index",
    "Target Retirement 2035 Trust", "American Mutual Fund", "INVESCO QQQ TRUST",
    "iShares Gold Trust", "Northern Trust", "Wilmington Trust"];
  const genGot = await page.evaluate((cs) => {
    if (typeof window.__wampoGenericName !== "function") return null;
    return cs.map((n) => window.__wampoGenericName(n));
  }, genCases);
  if (!genGot) fail("app.js no longer exposes __wampoGenericName — the generated generic-name twin cannot be cross-checked");
  const genDrift = genCases.filter((n, i) => isGenericTypeName(n) !== genGot[i]);
  if (genDrift.length) {
    for (const n of genDrift) console.error(`  ${JSON.stringify(n)}  app.js=${genGot[genCases.indexOf(n)]}  lib-4i=${isGenericTypeName(n)}`);
    fail(`the generated generic-name twin in app.js disagrees with scripts/lib-4i.mjs on ${genDrift.length} of ${genCases.length} names — regenerate it`);
  }
  /* THE SPLIT IS DERIVED, NOT TYPED. It was `slice(0, 22)` / `slice(22)`, and
   * a hardcoded boundary in a two-sided pin list is a rule waiting to be
   * asserted BACKWARDS: insert a must-FLAG case below the line and it is
   * pinned as a real fund, which passes until the arm that should catch it is
   * added. v197 added fifteen cases above the line and twelve below, so the
   * numbers would have had to move by hand in the same commit. Anchored on the
   * first must-KEEP name instead, and asserted — if that name is renamed the
   * test says so rather than silently pinning everything one way. */
  const genKeepFrom = genCases.indexOf("Fidelity 500 Index Fund");
  if (genKeepFrom < 1) fail("smoke-test: the generic-name must-KEEP anchor is gone from genCases — the two halves of the pin list can no longer be told apart");
  for (const n of genCases.slice(0, genKeepFrom))
    if (!isGenericTypeName(n)) fail(`generic-name predicate no longer recognises an asset-class label: ${JSON.stringify(n)}`);
  for (const n of genCases.slice(genKeepFrom))
    if (isGenericTypeName(n)) fail(`generic-name predicate now calls a REAL FUND generic: ${JSON.stringify(n)}`);

  /* AND THE ROW DECISION, which is the half the name test cannot see. Whether
   * a row is "nameless" is the generic-name question MINUS four exclusions —
   * employer stock, participant loans, a filed subtotal, a brokerage window —
   * and each of those is the difference between a true qualifier and a false
   * one. The rule is canonical in lib-disclose and extracted verbatim into
   * app.js; the static generator imports it directly, so these three surfaces
   * cannot disagree without this failing.
   *
   * Every case below is chosen to exercise ONE arm, and the last two are the
   * pair that matters most: the same name, generic on its own, excluded by the
   * type in one row and not the other. */
  const rowCases = [
    { name: "Mutual funds", type: "Mutual fund" },
    { name: "Common/collective trust funds", type: "" },
    { name: "Sub-total: Registered Investment Companies", type: "" },
    { name: "Registered Investment Companies", type: "Mutual fund" },
    { name: "Fidelity 500 Index Fund", type: "Mutual fund" },
    { name: "Vanguard Target Retirement 2030", type: "Mutual fund" },
    { name: "COMMON STOCK", type: "Employer security" },
    { name: "Company stock fund", type: "" },
    { name: "Participant loans", type: "" },
    { name: "Notes receivable from participants", type: "" },
    { name: "Self-Directed Brokerage Account", type: "" },
    { name: "BrokerageLink", type: "" },
    { name: "Mutual funds", type: "Subtotal (not a holding)" },
    { name: "Mutual funds", type: "Brokerage window" },
  ];
  const { isNamelessFundRow } = await import("./lib-disclose.mjs");
  const rowGot = await page.evaluate((cs) => {
    if (typeof window.__wampoNamelessRow !== "function" || typeof window.__wampoGenericName !== "function") return null;
    return cs.map((r) => window.__wampoNamelessRow(r, r.name, window.__wampoGenericName));
  }, rowCases);
  if (!rowGot) fail("app.js no longer exposes __wampoNamelessRow — the nameless-row twin cannot be cross-checked");
  const rowDrift = rowCases.filter((r, i) => isNamelessFundRow(r, r.name, isGenericTypeName) !== rowGot[i]);
  if (rowDrift.length) {
    for (const r of rowDrift) console.error(`  ${JSON.stringify(r)}  app.js=${rowGot[rowCases.indexOf(r)]}  lib-disclose=${isNamelessFundRow(r, r.name, isGenericTypeName)}`);
    fail(`the nameless-row twin in app.js disagrees with scripts/lib-disclose.mjs on ${rowDrift.length} of ${rowCases.length} rows — regenerate it`);
  }
  for (const r of rowCases.slice(0, 4))
    if (!isNamelessFundRow(r, r.name, isGenericTypeName)) fail(`nameless-row rule no longer flags a filing that names no fund: ${JSON.stringify(r)}`);
  for (const r of rowCases.slice(4))
    if (isNamelessFundRow(r, r.name, isGenericTypeName)) fail(`nameless-row rule would tell a reader "no specific fund" about a row that IS identified: ${JSON.stringify(r)}`);

  /* `money()`'s K FLOOR, tethered the day it shipped (2026-10-04). The old
   * last branch printed "$0K" for every amount under $500 — a nonzero amount
   * rendered as zero on 16,497 published holding rows (8,103 plans /
   * 8,069,421 participants), 1,810 average-balance cells and 185 plan-asset
   * cells. The argument is in MILLIONS.
   *
   * The pins run in BOTH directions and the boundary is the point: nothing at
   * or above the K floor may move, because this formatter is called at 25
   * sites and a shift there would be a site-wide change rather than a fix. */
  const moneyCases = [
    [null, "—", "null stays an em dash"],
    [0, "$0", "exactly zero: honest, and no longer dressed as a K figure"],
    [2 / 1e6, "$2", "Fisher Sand & Gravel files three holdings at $2"],
    [34 / 1e6, "$34", "FedEx's Cash Reserves Federal Money Market row"],
    [307 / 1e6, "$307", "Caring Professionals' real average balance, 4,806 balances agreeing with 4,806 participants"],
    [485 / 1e6, "$485", "Kennedys CMK's Fidelity Index row"],
    [499 / 1e6, "$499", "the last dollar below the K floor"],
    [500 / 1e6, "$1K", "THE BOUNDARY — must still round up, exactly as before"],
    [501 / 1e6, "$1K", "and just above it"],
    [1234 / 1e6, "$1K", "unchanged inside the K branch"],
    [0.5, "$500K", "unchanged inside the K branch"],
    [2.03, "$2.0M", "unchanged in the M branch"],
    [1500, "$1.5B", "unchanged in the B branch"],
    [2e6, "$2.00T", "unchanged in the T branch"],
    [-307 / 1e6, "\u2212$307", "the sign survives the new branch"],
  ];
  const moneyGot = await page.evaluate((cs) => {
    if (typeof window.__wampoMoney !== "function") return null;
    return cs.map(([m]) => window.__wampoMoney(m));
  }, moneyCases);
  if (!moneyGot) fail("app.js no longer exposes __wampoMoney — the money formatter cannot be checked");
  const moneyBad = moneyCases.filter(([, want], i) => moneyGot[i] !== want);
  if (moneyBad.length) {
    for (const [m, want, why] of moneyBad) console.error(`  money(${m}) = ${JSON.stringify(moneyGot[moneyCases.findIndex((c) => c[0] === m)])}, want ${JSON.stringify(want)}  (${why})`);
    fail(`the money formatter disagrees with its pins on ${moneyBad.length} of ${moneyCases.length} cases`);
  }

  /* `isLabelOnlyName`, tethered THE DAY IT SHIPPED (2026-10-04). A name built
   * entirely of type-label words: 146 rows / 126 plans / 1,082,596 participants
   * / $42,720,304,532, measured through both renderers. Canonical in
   * lib-disclose.mjs, SLICED VERBATIM into app.js, so the two surfaces are held
   * together the way the filed-name cleaner and quoteTrim are.
   *
   * The first six MUST come back true and the rest false. Every must-KEEP is a
   * case where ONE condition is the only protection — `Separate Account A` is
   * lib-4i's own v188 pin (Four Seasons publishes it at 91.5% of its menu) and
   * only the single capital spares it; `Fund 2030` only the digits; `New York
   * registry shares` only the place name. A case protected twice proves
   * nothing, which is why they were chosen by measuring each condition's
   * blocking population separately. */
  const lblCases = [
    "Registered investment company funds", "Registed Investment Co.",
    "Registered investment companies (page 166)", "Common Collective Trusts (Pages 165-166)",
    "companies", "accounts", "shares of",
    "Separate Account A", "The Investment Company of America", "New York registry shares",
    "Fund 2030", "SEPARATE ACCOUNT II", "Pooled Separate Acct ia", "Investment in",
    "Mutual funds - U.S", "Vanguard Total Stock Market Index Fund", "Common Stock Fund",
    "Corporate Stocks (Pages 56-155)", "Managed Account Holdings (985 Positions)",
  ];
  const { isLabelOnlyName } = await import("./lib-disclose.mjs");
  const lblGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLabelOnly !== "function") return null;
    return cs.map((n) => window.__wampoLabelOnly(n));
  }, lblCases);
  if (!lblGot) fail("app.js no longer exposes __wampoLabelOnly — the label-only twin cannot be cross-checked");
  const lblDrift = lblCases.filter((n, i) => isLabelOnlyName(n) !== lblGot[i]);
  if (lblDrift.length) {
    for (const n of lblDrift) console.error(`  ${JSON.stringify(n)}  app.js=${lblGot[lblCases.indexOf(n)]}  lib-disclose=${isLabelOnlyName(n)}`);
    fail(`the label-only twin in app.js disagrees with scripts/lib-disclose.mjs on ${lblDrift.length} of ${lblCases.length} names — re-slice it`);
  }
  for (const n of lblCases.slice(0, 7))
    if (!isLabelOnlyName(n)) fail(`the label-only arm went INERT on a live published row: ${JSON.stringify(n)}`);
  for (const n of lblCases.slice(7))
    if (isLabelOnlyName(n)) fail(`the label-only arm would tell a reader "no specific fund" about a name that identifies something: ${JSON.stringify(n)}`);

  /* A SENTENCE IS NOT A NAME, tethered 2026-10-04. Same arrangement as the
   * label-only tether above and for the same reason: the predicate lives twice,
   * canonical in lib-disclose for the crawlable pages and sliced into app.js
   * for the report, so the browser copy is cross-checked against the source on
   * every frontend push.
   *
   * The must-KEEP half carries three rows the register's EARLIER screen for
   * this class matched wrongly — `IS` is the Institutional Shares abbreviation,
   * and Cigna's row is $3.4B in front of 91,385 readers. If this tether ever
   * reports drift on those three, the browser is qualifying real funds. */
  const sentCases = [
    "Separately managed account which includes: Corporate Common Stocks, Registered Investment",
    "Loan Repayments are included", "Repayments are Included Yes",
    "repayments are included : X", "Consists of short term investments",
    "consisting of Cash, Money Market and", "are Included",
    "The accompanying notes are an integral part of this schedule. LERNER CORPORATION",
    "BLACKROCK SP 500 IDX (IS)", "VANG FTSE SOC IDX IS", "VANG IS TL STK MK IP",
    "American Funds The Income Fund of America R6", "Holdings in Transition",
    "Hold Co A Stock Fund", "Income Fund", "Vanguard Institutional Index Fund",
    "Separately Managed Account", "Contains Fund",
  ];
  const SENT_TRUE = 8;   /* the first N must be reached; the rest must be kept */
  const { isSentenceRow } = await import("./lib-disclose.mjs");
  const sentGot = await page.evaluate((cs) => {
    if (typeof window.__wampoSentenceRow !== "function") return null;
    return cs.map((n) => window.__wampoSentenceRow(n));
  }, sentCases);
  if (!sentGot) fail("app.js no longer exposes __wampoSentenceRow — the sentence twin cannot be cross-checked");
  const sentDrift = sentCases.filter((n, i) => isSentenceRow(n) !== sentGot[i]);
  if (sentDrift.length) {
    for (const n of sentDrift) console.error(`  ${JSON.stringify(n)}  app.js=${sentGot[sentCases.indexOf(n)]}  lib-disclose=${isSentenceRow(n)}`);
    fail(`the sentence twin in app.js disagrees with scripts/lib-disclose.mjs on ${sentDrift.length} of ${sentCases.length} names — re-slice it`);
  }
  for (const n of sentCases.slice(0, SENT_TRUE))
    if (!isSentenceRow(n)) fail(`the sentence arm went INERT on a live published row: ${JSON.stringify(n)}`);
  for (const n of sentCases.slice(SENT_TRUE))
    if (isSentenceRow(n)) fail(`the sentence arm would tell a reader "no specific fund" about a name that identifies something: ${JSON.stringify(n)}`);

  /* A DANGLING PREPOSITION IS NOT AN ISSUER, tethered 2026-10-04. Same
   * arrangement and same reason as the two tethers above.
   *
   * The must-KEEP half is weighted toward the `N.A.` family deliberately:
   * `Alerus Financial, N.A.` alone is 274 rows, and three of the kept strings
   * were false positives of this change's own first screen, which read a
   * trailing capital `A` as the article and so counted a SHARE CLASS, a SERIES
   * letter and a separate-account DESIGNATION. If this tether ever reports
   * drift on those, the browser is deleting real trustee attributions. */
  const issCases = [
    "Shares of", "SHARES OF", "Investments in shares of", "Shares in",
    "Investments in", "Investment in", "Interests in", "Units of", "Holdings in",
    "Alerus Financial, N.A.", "Wilmington Trust, N.A.", "John Hancock U.S.A.",
    "JPMorgan Chase Bank, N.A.", "Voya Retirement Insurance and", "Capital Bank and",
    "The Vanguard Group of", "Leidos Stable Value, A", "SSGA S+P 500 INDEX SER A",
    "Corebridge Separate Account A", "Shares of registered investment companies",
    "Investments measured at NAV", "Shares", "Investments", "Dodge & Cox",
    "Fidelity Management Trust Company Interest in",
  ];
  const ISS_TRUE = 9;   /* the first N must be suppressed; the rest must be kept */
  const { isNonIssuerCell } = await import("./lib-disclose.mjs");
  const issGot = await page.evaluate((cs) => {
    if (typeof window.__wampoNonIssuer !== "function") return null;
    return cs.map((n) => window.__wampoNonIssuer(n));
  }, issCases);
  if (!issGot) fail("app.js no longer exposes __wampoNonIssuer — the non-issuer twin cannot be cross-checked");
  const issDrift = issCases.filter((n, i) => isNonIssuerCell(n) !== issGot[i]);
  if (issDrift.length) {
    for (const n of issDrift) console.error(`  ${JSON.stringify(n)}  app.js=${issGot[issCases.indexOf(n)]}  lib-disclose=${isNonIssuerCell(n)}`);
    fail(`the non-issuer twin in app.js disagrees with scripts/lib-disclose.mjs on ${issDrift.length} of ${issCases.length} strings — re-slice it`);
  }
  for (const n of issCases.slice(0, ISS_TRUE))
    if (!isNonIssuerCell(n)) fail(`the non-issuer arm went INERT on a live published issuer: ${JSON.stringify(n)}`);
  for (const n of issCases.slice(ISS_TRUE))
    if (isNonIssuerCell(n)) fail(`the non-issuer arm would delete an issuer attribution that names an entity: ${JSON.stringify(n)}`);

  /* A SCHEDULE H ASSET-CLASS CAPTION, tethered 2026-10-04. Same arrangement as
   * the tethers above, and this one matters more than most: the predicate is
   * now SLICED by gen-generic-twin rather than hand-written, and the reason it
   * is sliced is that four twins before it were hand-written INTO the generated
   * block and would have been deleted by the next regeneration. This tether is
   * what turns that into a red test instead of a silent loss. */
  const shCapCases = [
    "CORPORATE STOCK - COMMON", "CORPORATE STOCKS - COMMON", "CORPORATE STOCKS COMMON",
    "Corporate stock - common", "Government Bond", "PARTNERSHIP/JOINT VENTURE INTEREST",
    "OTHER INVESTMENTS", "CASH", "Real Estate", "Corporate Stock : Common",
    "SECURITIES", "CASH/CASH EQUIVALENTS",
    "INTEREST IN CCT", "CCTs", "CORP. DEBT INSTR. - PREFERRED",
    "CORP DEBT INSTRUMENTS; ALL OTHER", "Real Estate Secs",
    /* the WITHDRAWAL-TERMS disjunct, 2026-10-12 — reachable ONLY through it,
     * so the pair above stays green if a regeneration loses it */
    "Fully Benefit-Responsive Investment Contract", "Benefit Responsive",
    "Non Benefit-Responsive Investment Contracts",
    /* and the MEASUREMENT-BASIS disjunct, 2026-10-12 — likewise reachable only
     * through it, so neither pair above can see it go missing */
    "At contract value", "Investment Contract", "(at contract value)",
    "Real Estate Securities Fund", "US Bond Index", "OTHER ASSETS", "Employer Common Stock",
    "Total Bond", "Stable Value", "Government Bond A", "Investment Company of America",
    "Fidelity Government", "Cash Surrender Value", "General Account", "Loans",
    "Vanguard Institutional Index Plus", "Principal Real Estate Securities Fund",
    "General Motors Common Stock", "Costco Wholesale Corp", "CIT Group Inc",
    "Voya Stable Value Fund 20 CIT", "Sec Lending Collateral Fund",
    /* the `respons` requirement is the ONLY protection for the first two
     * (`Security Benefit` is an insurance HOUSE, `Fully Benefit` a name cut
     * off mid-phrase); the third is a REAL holding, 655 rows / $3.19B, held
     * by the absence of `traditional` from WD_WORD */
    "Security Benefit", "Fully Benefit", "TIAA Traditional Benefit Responsive",
    "Galliard Benefit Responsive Fund",
    /* the measurement-basis disjunct's own refusals. The first two are names WE
     * CUT and each is a measured SINGLE-protection case — `Company Investment -
     * contract value` is the second half of `New York Life Insurance Company
     * Investment - contract value` ($8,137,434, proved by the adjacent row at
     * the identical value) and is held by the absence of `company`; `Contract —
     * shares` lost its product name to the `— shares` column artifact
     * ($47,346,040, Brown University) and is held by the absence of `shares`.
     * The last two are real product CLASSES rather than a basis, 67 and 77 rows
     * carrying $1.24B and $2.13B. */
    "Company Investment - contract value", "Contract \u2014 shares",
    "Guaranteed Investment Contracts", "Annuity Contracts",
  ];
  const SHCAP_TRUE = 23;   /* the first N must be reached; the rest must be kept */
  const { isScheduleHCaption } = await import("./lib-disclose.mjs");
  const shCapGot = await page.evaluate((cs) => {
    if (typeof window.__wampoCaption !== "function") return null;
    return cs.map((n) => window.__wampoCaption(n));
  }, shCapCases);
  if (!shCapGot) fail("app.js no longer exposes __wampoCaption — the caption twin cannot be cross-checked");
  const shCapDrift = shCapCases.filter((n, i) => isScheduleHCaption(n) !== shCapGot[i]);
  if (shCapDrift.length) {
    for (const n of shCapDrift) console.error(`  ${JSON.stringify(n)}  app.js=${shCapGot[shCapCases.indexOf(n)]}  lib-disclose=${isScheduleHCaption(n)}`);
    fail(`the caption twin in app.js disagrees with scripts/lib-disclose.mjs on ${shCapDrift.length} of ${shCapCases.length} names — re-run node scripts/gen-generic-twin.mjs`);
  }
  for (const n of shCapCases.slice(0, SHCAP_TRUE))
    if (!isScheduleHCaption(n)) fail(`the caption arm went INERT on a live published name: ${JSON.stringify(n)}`);
  for (const n of shCapCases.slice(SHCAP_TRUE))
    if (isScheduleHCaption(n)) fail(`the caption arm would qualify a name that identifies a fund: ${JSON.stringify(n)}`);
  /* and the COMPOSITIONS, which the generator used to emit as the bare
   * `isGenericTypeName`: a regeneration that lost `hasNoFundIdentity` from the
   * issuer gate would be invisible to every tether above, because each checks
   * its own predicate and none checks the gate they are composed into. */
  const gateGot = await page.evaluate(() => {
    if (typeof window.__wampoGenericName !== "function") return null;
    return ["shares", "E.I.N. 23-", "Mutual funds", "Fidelity 500 Index Fund"].map((n) => window.__wampoGenericName(n));
  });
  if (!gateGot) fail("app.js no longer exposes __wampoGenericName — the issuer gate cannot be cross-checked");
  if (!gateGot[0] || !gateGot[1]) fail("the ISSUER GATE in app.js no longer includes hasNoFundIdentity — it has been regenerated as the bare isGenericTypeName");
  if (!gateGot[2]) fail("the ISSUER GATE in app.js no longer includes isGenericTypeName");
  if (gateGot[3]) fail("the ISSUER GATE in app.js qualifies a real fund");

  /* HOW MUCH OF THIS PLAN IS EVEN IN THE TRUST, tethered 2026-10-04. Same
   * arrangement as the tethers above. The pairs are the REAL filed figures of
   * plans the page actually serves a trust menu to, plus the two boundaries
   * that decide whether anything is said at all.
   *
   * The pctText cases exist because a bound of 0.0227% rendered with
   * toFixed(0) prints "0%" — the identical false claim to money()'s "$0K" for
   * a nonzero amount, fixed four hours before this function was written. */
  const tsCases = [
    [3929147, 962220199],        // Idex — under 1%, must not print 0%
    [90805305, 4883162000],      // Halliburton — 1.9%, one decimal
    [202046429, 4922356402],     // International Paper — 4.1%
    [10088757000, 11809161000],  // Kroger, 411,922 readers — 85%
    [14599872000, 16707501000],  // PepsiCo — 87%
    [1000, 1000],                // the trust IS the plan — must be null
    [1100, 1000],                // shared trust larger than the plan — null
    [900, 1000],                 // exactly 90% — null, the cut is inclusive
    [0, 1000],                   // no trust assets — null
  ];
  const { trustShareBound } = await import("./lib-disclose.mjs");
  const tsGot = await page.evaluate((cs) => {
    if (typeof window.__wampoTrustShare !== "function") return null;
    return cs.map(([t, p]) => { const r = window.__wampoTrustShare(t, p); return r ? [r.pctText, r.severe] : null; });
  }, tsCases);
  if (!tsGot) fail("app.js no longer exposes __wampoTrustShare — the trust-bound twin cannot be cross-checked");
  for (let i = 0; i < tsCases.length; i++) {
    const [t, p] = tsCases[i];
    const mine = trustShareBound(t, p);
    const want = mine ? [mine.pctText, mine.severe] : null;
    const got = tsGot[i];
    const same = JSON.stringify(want) === JSON.stringify(got);
    if (!same) fail(`the trust-bound twin in app.js disagrees with lib-disclose on (${t}, ${p}): app.js=${JSON.stringify(got)} lib-disclose=${JSON.stringify(want)} — re-slice it`);
  }
  if (trustShareBound(1000, 1000) !== null) fail("the trust bound would be published where the trust IS the plan");
  if (!trustShareBound(3929147, 962220199)) fail("the trust-bound arm went INERT on Idex's real filed pair");
  if (trustShareBound(3929147, 962220199).pctText === "0%") fail('the trust bound prints "0%" for a real nonzero share — the formatter floor is a published claim');

  /* THE PARTICIPANT-LOAN PREDICATE, tethered 2026-09-28. It lives twice —
   * canonical in scripts/lib-disclose.mjs for the crawlable pages, twinned in
   * app.js for the report — so the two are held together the way the filed-name
   * cleaner is. Eight of these are REAL FUNDS whose names contain "loan" and
   * must come back false, including J&J's `Loans Secured By Mtges-Resid.`,
   * which my own first measurement of this class wrongly counted as a loan. */
  const loanCases = ["LOAN FUND", "Loan Fund", "Loans", "Loan", "Participant Loans",
    "Notes Receivable from Participants", "Loan Fund (4.25% - 9.5%)", "Loans to Participants",
    "LOAN FUND, 4.25%-9.50%", "Participant note",
    /* THE POSSESSIVE, 2026-10-01 — 1,234 rows, the largest shape in the class,
     * and the only thing that had been stopping them was an apostrophe. */
    "Participant's Loan Account", "Participants Loans", "Participants\u2019 loans",
    "PARTICIPANT'S LOAN", "Participants' Loans",
    "Bank Loan Fund", "Floating Rate Loan Fund", "Senior Loan Portfolio",
    "Loans Secured By Mtges-Resid.", "Loomis Sayles Core Plus Bond",
    "Invesco Senior Loan ETF", "Loan Participation Fund", "Eaton Vance Floating Rate",
    /* the anchor is what the possessive must not loosen: a real fund may carry
     * the possessive's own words and must still open with something else */
    "Participating Mortgage Trust", "Nuveen Preferred Securities Loan Fund"];
  const loanGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLoanRow !== "function") return null;
    return cs.map((n) => window.__wampoLoanRow(n));
  }, loanCases);
  if (!loanGot) fail("app.js no longer exposes __wampoLoanRow — the participant-loan predicate cannot be cross-checked");
  const loanDrift = loanCases.filter((n, i) => isParticipantLoanRow(n) !== loanGot[i]);
  if (loanDrift.length) {
    for (const n of loanDrift) console.error(`  ${JSON.stringify(n)}  app.js=${loanGot[loanCases.indexOf(n)]}  module=${isParticipantLoanRow(n)}`);
    fail(`the participant-loan predicate in app.js disagrees with scripts/lib-disclose.mjs on ${loanDrift.length} of ${loanCases.length} names`);
  }
  for (const n of loanCases.slice(0, 15))
    if (!isParticipantLoanRow(n)) fail(`participant-loan predicate no longer recognises a loan row: ${JSON.stringify(n)}`);
  for (const n of loanCases.slice(15))
    if (isParticipantLoanRow(n)) fail(`participant-loan predicate now damages a REAL FUND: ${JSON.stringify(n)}`);

  /* THE LOAN-DESCRIPTION PREDICATE, tethered the same way. It is the rule for
   * rows whose name is the CONTINUATION LINE of a wrapped loan description and
   * never says "loan" at all — Nissan's `at rates of interest ranging from
   * 4.25% to` at $63,385,312, Dollar General's `from 3.21% to`.
   *
   * Nine of these must come back FALSE and that half is where the cost lives,
   * because this rule REPLACES the displayed name rather than only qualifying
   * it. Two of the nine are Griswold Industries' rows, which my own draft
   * accepted: `Interest Rate of 0.15% to 0.62% (Maturing in 2023) Principal`
   * is a Principal Guaranteed Interest Account crediting rate, and the strip
   * vocabulary was deleting the house name because it listed `principal` for
   * the phrase `principal residence`. Reading the accepted names is what
   * caught it; no count could have. */
  const descCases = [
    "at rates of interest ranging from 4.25% to", "from 3.21% to", "Rates from 4.25% to",
    "3.25% to 9.50% with maturities ranging until 2035", "4.25% to 9.50% (cost $0)",
    "INTEREST RATES BETWEEN 4.25% AND 9.50% ANNUALLY",
    "Promissory notes* Varying maturity dates with interest rates ranging from 4.25% to",
    "rates ranging from 4.25 to 9.50 percent", "Interest-bearing at 4.25 - 9.5%, maturing through November 2030",
    /* 2026-09-30: the residue is a loan word CUT MID-TOKEN by the column width.
     * Aimbridge Parent's is `per an`; Hyatt's `various mat`; Intercos America's
     * `Col`; Metro CU's OCR-split `Inte re st`. Every one a proper prefix of a
     * word this rule already strips, so the arm needs no new vocabulary. */
    "Plan participants Notes with interest rates ranging from 3.25% to 10.50%, with various mat",
    "Bear interest at 5.0\u20149.50% at varying maturity dates",
    "by vested interest, various terms, interest rates of 3.25% to 8.50%; maturities through Ap",
    "62 Participants Notes - interest rates of 4.25% - 9.50%; Maturities from 2025 to 2029; Col",
    "Inte re st from 4.25% to",
    /* `of` JOINS THE DANGLING-RANGE ARM, 2026-10-01. The three must-KEEPs below
     * — `Fixed rate of 3.00%` and its siblings — are the whole reason it went
     * there and not into the connective alternation, which needs no second
     * number and would have RENAMED three ordinary crediting rates. */
    "rates of 4.25% to", "Interest rates of 4.25% to", "at rates of 5.25% \u2013",
    "participants secured by vested balances, 4.25% to 9.50% fixed interest, maturing in 1\u20135 ye",
    /* must stay real, from here down */
    /* the prefix arm must not reach a house or vehicle word that arrived WHOLE:
     * `Stearns` and `Columbia` are the named risks, and what refuses them is
     * that the rest of the name survives the strip intact. */
    "Bear Stearns High Yield 4.25% to 9.50%",
    "Columbia Short Term Bond rates ranging from 4.25% to 9.50%",
    "State Street Global Wrap 4.25% to 9.50%",
    "MetLife, Contract #1071020 rates 4.25% to 9.50%",
    "GUARANTEED LONG TERM FUND General Account (CONTRACT INTEREST RATE: 1/1-6/30 Contract PRIAC",
    "General Account (interest at 3.05%)", "Short term investment fund (interest rate 4.4393%)",
    "Fixed annuity at 1.41% interest rate -0", "Interest rate 1.75%",
    "(Interest rates up to 5.56%; maturing 2024 - 2030) Morley Stable Value VI Fund",
    "Interest Rate of 0.15% to 0.62% (Maturing in 2023) Principal",
    "Interest Rate of 4.18% to 5.89% (Maturing in 2024) Principal",
    "Fixed rate of 3.00%", "Guaranteed rate of 2.25%",
    "Stable Value Fund crediting rate of 3.11%",
    "Bank Loan Fund", "Fidelity 500 Index Fund"];
  const descGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLoanDescRow !== "function") return null;
    return cs.map((n) => window.__wampoLoanDescRow(n));
  }, descCases);
  if (!descGot) fail("app.js no longer exposes __wampoLoanDescRow — the loan-description predicate cannot be cross-checked");
  const descDrift = descCases.filter((n, i) => isLoanDescriptionRow(n) !== descGot[i]);
  if (descDrift.length) {
    for (const n of descDrift) console.error(`  ${JSON.stringify(n)}  app.js=${descGot[descCases.indexOf(n)]}  module=${isLoanDescriptionRow(n)}`);
    fail(`the loan-description predicate in app.js disagrees with scripts/lib-disclose.mjs on ${descDrift.length} of ${descCases.length} names`);
  }
  for (const n of descCases.slice(0, 18))
    if (!isLoanDescriptionRow(n)) fail(`loan-description predicate no longer recognises a wrapped loan description: ${JSON.stringify(n)}`);
  for (const n of descCases.slice(18))
    if (isLoanDescriptionRow(n)) fail(`loan-description predicate would RENAME a real holding "Participant loans": ${JSON.stringify(n)}`);

  /* THE LOAN-VOCABULARY PREDICATE, tethered the same way, 2026-10-01. It is the
   * fourth member of the family and the one `LOAN_ROW`'s anchor cannot reach:
   * the name is nothing but loan words but opens with an ordinary adjective,
   * so `OUTSTANDING LOAN BALANCE` sits outside the anchored arm BY
   * CONSTRUCTION. It adds NO vocabulary — `fund`, `trust`, `portfolio` and
   * `etf` are absent from the strip list, which is what refuses every real
   * holding below without a fund name being enumerated.
   *
   * Thirteen of these must come back FALSE and they are the safety argument in
   * two kinds: real funds whose names contain "loan" (`Bank Loan Fund`,
   * `Invesco Senior Loan ETF`, J&J's `LOANS SECURED BY MTGES-RESID.`), and
   * REAL BOND HOLDINGS whose names contain "note" — `Note @ 1.500% Maturing
   * 2/15/2030` and `Note 3.150% due 03/15/2027` are Treasury and corporate
   * notes that empty the residue exactly as a loan line does. A first draft
   * asking only for a loan-OR-note word caught 37 of them, which is why
   * `note` needs a participant/receivable marker and `loan` does not. */
  const vocabCases = [
    /* must FLAG */
    "OUTSTANDING LOAN BALANCE", "Outstanding Plan Loans", "Outstanding participants' loans",
    "Loans to Plan Participants", "Loans with", "LOANS OUTSTANDING",
    "Loan Balance", "Participant Plan Loans", "Notes from participants",
    "Participants' Notes", "Interest on loans", "Notes rec. with",
    /* must KEEP */
    "Bank Loan Fund", "Floating Rate Loan Fund", "Senior Loan Portfolio",
    "Loan Participation Fund", "Invesco Senior Loan ETF",
    "LOANS SECURED BY MTGES-RESID.", "Freddie Mac Whole Loan Securities Trust",
    "FEDERAL HOME LOAN BANK OF BOSTON", "VOLKSWAGEN AUTO LOAN ENHANCED TRUST",
    "Note @ 1.500% Maturing 2/15/2030", "Note 3.150% due 03/15/2027",
    "Secured Notes",
    /* an empty residue with NO loan word at all: the loan-word condition is
     * load-bearing and this is the case that fails when it is dropped */
    "Interest rate 1.75%"];
  const vocabGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLoanVocabRow !== "function") return null;
    return cs.map((n) => window.__wampoLoanVocabRow(n));
  }, vocabCases);
  if (!vocabGot) fail("app.js no longer exposes __wampoLoanVocabRow — the loan-vocabulary predicate cannot be cross-checked");
  const vocabDrift = vocabCases.filter((n, i) => isLoanVocabularyRow(n) !== vocabGot[i]);
  if (vocabDrift.length) {
    for (const n of vocabDrift) console.error(`  ${JSON.stringify(n)}  app.js=${vocabGot[vocabCases.indexOf(n)]}  module=${isLoanVocabularyRow(n)}`);
    fail(`the loan-vocabulary predicate in app.js disagrees with scripts/lib-disclose.mjs on ${vocabDrift.length} of ${vocabCases.length} names`);
  }
  for (const n of vocabCases.slice(0, 12))
    if (!isLoanVocabularyRow(n)) fail(`loan-vocabulary predicate no longer recognises a loan row: ${JSON.stringify(n)}`);
  for (const n of vocabCases.slice(12))
    if (isLoanVocabularyRow(n)) fail(`loan-vocabulary predicate would tell a reader a REAL HOLDING is a participant loan: ${JSON.stringify(n)}`);

  /* THE LOAN ACCOUNTING LINE, tethered the same way — 2026-10-09. NOT ONE of
   * the `vocabCases` above reaches either of its arms: every string here that
   * must flag is one `isLoanVocabularyRow` refuses, which is why the rule
   * exists at all. So the probes come from the live store — both ARM A routes
   * (the custodian's `&&&` delimiter, and the bare country/currency caption
   * that is Kohl's only route), the account nouns each necessary for a named
   * handful of rows, and the ONE measured single-protection case for the
   * parenthesis refusal (`Interest Account (Loan Collateral)`, MetLife's real
   * fixed interest account, 351 participants). */
  const acctCases = [
    /* must FLAG */
    "Other United States - USD &&&KROGER LOAN ASSET",
    "United States - USD KOHL'S LOAN ACCOUNT",
    "United States - USD &&&HD SUPPLY LOAN ASSET",
    "MCDONALD'S LOAN ASSETS McDonald’s Loan Asset&&& (4.25-9.50%, 2024-2029)",
    "PLAN LOAN ASSET", "LOAN ASSET", "Plan Loan Default Fund", "Loan Collateral Fund",
    "LOAN ESCROW FUND", "EMPLOYEE LOANS", "PLDF# Plan Loan Default Fund",
    "Pooled Loan Default Fund", "Loans Issued at", "Other - Loan Reserve",
    /* must KEEP */
    "Interest Account (Loan Collateral)", "Bank Loan Fund", "Invesco Senior Loan ETF",
    "Collateralized Loan Obligation", "LOANS SECURED BY MTGES-RESID.",
    "FEDERAL HOME LOAN BANK OF BOSTON", "BEACH POINT LOAN FUND LTD",
    "United States - USD &&&MFO INVESCO SENIOR LOAN FUND",
    "Fidelity VIP ContraFund Portfolio (includes loan collateral fund)",
    "VALIC Loan Collateral Fund"];
  const acctGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLoanAccountRow !== "function") return null;
    return cs.map((n) => window.__wampoLoanAccountRow(n));
  }, acctCases);
  if (!acctGot) fail("app.js no longer exposes __wampoLoanAccountRow — the loan-account predicate cannot be cross-checked");
  const acctDrift = acctCases.filter((n, i) => isLoanAccountRow(n) !== acctGot[i]);
  if (acctDrift.length) {
    for (const n of acctDrift) console.error(`  ${JSON.stringify(n)}  app.js=${acctGot[acctCases.indexOf(n)]}  module=${isLoanAccountRow(n)}`);
    fail(`the loan-account predicate in app.js disagrees with scripts/lib-disclose.mjs on ${acctDrift.length} of ${acctCases.length} names`);
  }
  for (const n of acctCases.slice(0, 14))
    if (!isLoanAccountRow(n)) fail(`loan-account predicate no longer recognises a loan accounting line: ${JSON.stringify(n)}`);
  for (const n of acctCases.slice(14))
    if (isLoanAccountRow(n)) fail(`loan-account predicate would tell a reader a REAL HOLDING is a participant loan: ${JSON.stringify(n)}`);

  /* THE FORFEITURE / EXPENSE ACCOUNT TWIN, cross-checked in the BROWSER against
   * lib-disclose's own export (2026-10-12). `forfeit-acct-test.mjs` asserts the
   * canonical rule and the slice the generator writes; THIS is the only check
   * that the copy app.js actually SHIPS still agrees, which is the gap the
   * generator cannot close — it regenerates before it compares, so a committed
   * app.js edited by hand after a generation would pass there and fail here.
   * The must-KEEP half is the load-bearing one: each of those rows is a real
   * vehicle carrying its forfeiture sub-balance, and two of them publish a fee
   * or VMFXX. */
  const forfCases = [
    /* must FIRE */
    "Master Expense Account 4", "Fees paid by participants", "Nonvested forfeited accounts",
    "12(b)(1) Fee Account", "Unallocated Forfeitures", "Forfeiture Account", "FORFEITURES",
    "Forfeitures in suspense", "Expense Budget Account", "Audit and accounting",
    "Administrative deductions", "PLAN FORFEITURE ACCOUNT",
    /* must KEEP */
    "Key Guaranteed Portfolio Fund (including forfeiture $708,522)",
    "Vanguard Federal MMKT Fund - Forfeitures", "AIG Government Money Market Forfeiture",
    "Gov Money Market Forfeiture", "Guaranteed Long-Term Account - forfeitures/asset holding",
    "Forfeiture Holding Account Empower Trust Company, LLC", "MUTUAL FUND - FORFEITURES",
    "FORFEITURE/ASSET HOLDING ACCOUNT", "Forfeiture Cash Account", "General Account",
    "Large Cap Growth Fund II Fee Class R1", "PIMCO Total Return Fund Administrative Class",
    "Fidelity 500 Index Fund"];
  const forfGot = await page.evaluate((cs) => {
    if (typeof window.__wampoForfeitureAccountRow !== "function") return null;
    return cs.map((n) => window.__wampoForfeitureAccountRow(n));
  }, forfCases);
  if (!forfGot) fail("app.js no longer exposes __wampoForfeitureAccountRow — the forfeiture-account predicate cannot be cross-checked");
  const forfDrift = forfCases.filter((n, i) => isForfeitureAccountRow(n) !== forfGot[i]);
  if (forfDrift.length) {
    for (const n of forfDrift) console.error(`  ${JSON.stringify(n)}  app.js=${forfGot[forfCases.indexOf(n)]}  module=${isForfeitureAccountRow(n)}`);
    fail(`the forfeiture-account predicate in app.js disagrees with scripts/lib-disclose.mjs on ${forfDrift.length} of ${forfCases.length} names`);
  }
  /* and it must DECIDE rather than agree by being inert on both sides — the
   * recorded trap that a broken arm and an inert arm read the same zero. */
  for (const n of forfCases.slice(0, 12))
    if (!isForfeitureAccountRow(n)) fail(`forfeiture-account predicate no longer recognises a plan bookkeeping account: ${JSON.stringify(n)}`);
  for (const n of forfCases.slice(12))
    if (isForfeitureAccountRow(n)) fail(`forfeiture-account predicate would tell a reader a REAL HOLDING is a plan expense account: ${JSON.stringify(n)}`);

  /* THE ANNUITY-CONTRACT PREDICATE, tethered the same way, 2026-09-29. It is a
   * TWO-CELL rule — the filed NAME against the stored TYPE — so every case here
   * carries both, and passing a bare string would silently test nothing.
   *
   * Eight of the fourteen must come back FALSE and that half is the whole
   * safety argument, in three kinds:
   *   - the type is already honest or MORE specific (`Stable value / GIC`,
   *     `Collective trust`, `Cash / short-term`, blank) and must not be
   *     flattened to "Annuity contract";
   *   - the name does NOT say "annuity contract", so a real registered fund is
   *     never reached — `TIAA Traditional Annuity` and `Vanguard Variable
   *     Annuity Balanced Portfolio` contain the word "annuity" and must be
   *     KEPT, which is what makes the two-word phrase load-bearing rather than
   *     decorative;
   *   - `Schwab Government Money Market Portfolio` is the series of the ONE
   *     SEC registrant (SCHWAB ANNUITY PORTFOLIOS) whose name contains
   *     "annuity" at all, pinned so the single real collision stays visible.
   *
   * Two of the must-FLAG cases are deliberately fund-shaped — `Group Annuity
   * Contract PRIAC Guaranteed Income Fund` and the Lincoln Multi-Fund VA row
   * naming American Funds Global Growth. Both END in something that reads like
   * a fund and neither is one: the holding is the contract, and the filing says
   * so in its own words. */
  const annuityCases = [
    /* must FLAG */
    { name: "Traditional Fixed Annuity Contracts - Non-Fully Benefit Responsive", type: "Mutual fund" },
    { name: "TIAA Traditional Annuity Contract - Nonbenefit-Responsive", type: "Mutual fund" },
    { name: "Group annuity contract - TIAA Traditional Annuity", type: "Mutual fund" },
    { name: "Variable Annuity Contracts CREF", type: "Mutual fund" },
    { name: "Group Annuity Contract PRIAC Guaranteed Income Fund", type: "Mutual fund" },
    { name: "Lincoln Financial Multi-Fund Group Variable Annuity Contract American Funds Global Growth", type: "Mutual fund" },
    /* must stay as filed, from here down */
    { name: "TIAA Traditional Annuity Contract - Fully Benefit-Responsive", type: "Stable value / GIC" },
    { name: "MetLife Group Annuity Contract", type: "Collective trust" },
    { name: ". GROUP ANNUITY CONTRACT Mutual of America", type: "Cash / short-term" },
    { name: "Fidelity VIP Contrafund Portfolio GROUP ANNUITY CONTRACT", type: "" },
    { name: "TIAA Traditional Annuity", type: "Mutual fund" },
    { name: "Vanguard Variable Annuity Balanced Portfolio", type: "Mutual fund" },
    { name: "Schwab Government Money Market Portfolio", type: "Mutual fund" },
    { name: "Fidelity 500 Index Fund", type: "Mutual fund" }];
  const annGot = await page.evaluate((cs) => {
    if (typeof window.__wampoAnnuityRow !== "function") return null;
    return cs.map((r) => window.__wampoAnnuityRow(r, r.name));
  }, annuityCases);
  if (!annGot) fail("app.js no longer exposes __wampoAnnuityRow — the annuity-contract predicate cannot be cross-checked");
  const annDrift = annuityCases.filter((r, i) => isAnnuityContractRow(r, r.name) !== annGot[i]);
  if (annDrift.length) {
    for (const r of annDrift) console.error(`  ${JSON.stringify(r)}  app.js=${annGot[annuityCases.indexOf(r)]}  module=${isAnnuityContractRow(r, r.name)}`);
    fail(`the annuity-contract predicate in app.js disagrees with scripts/lib-disclose.mjs on ${annDrift.length} of ${annuityCases.length} rows — regenerate it`);
  }
  for (const r of annuityCases.slice(0, 6))
    if (!isAnnuityContractRow(r, r.name)) fail(`annuity-contract rule no longer catches an insurance contract typed a mutual fund: ${JSON.stringify(r)}`);
  for (const r of annuityCases.slice(6))
    if (isAnnuityContractRow(r, r.name)) fail(`annuity-contract rule would retype a row whose filed type is honest, or a real fund: ${JSON.stringify(r)}`);

  /* THE LOAN-REPAYMENT ANSWER LINE, tethered the same way, 2026-09-30. Six must
   * FLAG — three the restored v195 phrase, three the remnant v194 left in the
   * store — and eight must be KEPT. The must-keeps are why both arms are
   * anchored on the WHOLE name: `Included Value Fund` and `Yes Bank Ltd` open
   * with the remnant words, `Bank Loan Fund` and `Loan Repayment (Interest)`
   * are not answer lines, and `Participant loans` / `Loan Fund` are already
   * typed by `LOAN_ROW` and must not be claimed twice. */
  /* WIDENED 02:5xZ: the first ten must FLAG. `Repayments are …` is the same
   * answer line with its leading `Loan` on the ROW ABOVE, which happens
   * whenever the layout gives each fragment its own value — Kentucky Rebuild
   * publishes `Included:` and `Repayments are` as two rows with two figures.
   * The `are` is what keeps the loan-DESCRIPTION family out, so the
   * `repayment schedules through …` case below is a must-KEEP and not an
   * oversight: it is a separate queued item. */
  const loanAnsCases = [
    "Loan Repayments are included:", "Loan Repayments are Included Yes", "included",
    "Included", "Yes", "included:",
    "Repayments are Included", "Repayments are", "repayments are included: X",
    "Repayments are Included Yes",
    "Loan Repayment (Interest)", "Participant loans", "Loan Fund",
    "Included Value Fund", "Yes Bank Ltd", "Bank Loan Fund",
    "Fidelity 500 Index Fund", "Loans to participants",
    "repayment schedules through August 2029 with interest rates ranging from 2.88% to",
    "Repayment Holdings Ltd"];
  const loanAnsGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLoanAnswerRow !== "function") return null;
    return cs.map((n) => window.__wampoLoanAnswerRow(n));
  }, loanAnsCases);
  if (!loanAnsGot) fail("app.js no longer exposes __wampoLoanAnswerRow — the loan-answer predicate cannot be cross-checked");
  const loanAnsDrift = loanAnsCases.filter((n, i) => isLoanAnswerRow(n) !== loanAnsGot[i]);
  if (loanAnsDrift.length) {
    for (const n of loanAnsDrift) console.error(`  ${JSON.stringify(n)}  app.js=${loanAnsGot[loanAnsCases.indexOf(n)]}  module=${isLoanAnswerRow(n)}`);
    fail(`the loan-answer predicate in app.js disagrees with scripts/lib-disclose.mjs on ${loanAnsDrift.length} of ${loanAnsCases.length} names`);
  }
  for (const n of loanAnsCases.slice(0, 10))
    if (!isLoanAnswerRow(n)) fail(`loan-answer rule no longer types a recordkeeper answer line, so it reads as a fund: ${JSON.stringify(n)}`);
  for (const n of loanAnsCases.slice(10))
    if (isLoanAnswerRow(n)) fail(`loan-answer rule would claim a real fund or an already-typed loan row: ${JSON.stringify(n)}`);

  /* THE SCHEDULE H PARTICIPANT-DIRECTION CAPTION, 2026-09-30 (14:4xZ). The
   * first ten must FLAG — every one is a real published name from the class,
   * Microsoft's own row among them. The last eight must be KEPT, and they are
   * the whole safety argument: `Participant-Directed Brokerage Accounts` and
   * its siblings are a REAL self-directed window (174 rows / 851,690 ppl),
   * refused because the tail vocabulary is POSITIVE and `brokerage` is not in
   * it; `Directed Share Program` and `Participant Loans` are not the caption
   * at all; and a real fund's name is never the bare caption. */
  const dirCases = [
    "Participant-directed", "participant directed", "PARTICIPANT DIRECTED",
    "Participant Directed", "Participant-directed investments",
    "Participant Directed Investments", "Participant Directed Account",
    "Participant Directed Accounts", "Nonparticipant Directed",
    "Non-Participant Directed",
    "Participant-Directed Brokerage Accounts", "Participant Directed Brokerage Account",
    "participant directed brokerage accounts", "Participant-Directed Brokerage Account",
    "Directed Share Program", "Participant Loans",
    "Participant Directed Retirement Fund", "Vanguard 500 Index Fund",
  ];
  const dirGot = await page.evaluate((cs) => {
    if (typeof window.__wampoDirectionCaptionRow !== "function") return null;
    return cs.map((n) => window.__wampoDirectionCaptionRow(n));
  }, dirCases);
  if (!dirGot) fail("app.js no longer exposes __wampoDirectionCaptionRow — the direction-caption predicate cannot be cross-checked");
  const dirDrift = dirCases.filter((n, i) => isDirectionCaptionRow(n) !== dirGot[i]);
  if (dirDrift.length) {
    for (const n of dirDrift) console.error(`  ${JSON.stringify(n)}  app.js=${dirGot[dirCases.indexOf(n)]}  module=${isDirectionCaptionRow(n)}`);
    fail(`the direction-caption predicate in app.js disagrees with scripts/lib-disclose.mjs on ${dirDrift.length} of ${dirCases.length} names`);
  }
  for (const n of dirCases.slice(0, 10))
    if (!isDirectionCaptionRow(n)) fail(`direction-caption rule no longer types a Schedule H caption, so it reads as a fund: ${JSON.stringify(n)}`);
  for (const n of dirCases.slice(10))
    if (isDirectionCaptionRow(n)) fail(`direction-caption rule would claim a real brokerage window or a real fund: ${JSON.stringify(n)}`);

  /* THE AUDIT FIRM'S OFFICE LIST, tethered the same way, 2026-09-30 (16:3xZ).
   * The first four must FLAG: the whole seven-row population is ONE string, so
   * the real case is pinned verbatim and the other three are the same shape in
   * other states, proving the rule is not a memorised string.
   * The last eight must be KEPT, and they are the safety argument. ONE
   * `City, State ZIP` group is not enough -- a single address can sit inside a
   * real filed name, and this record already carries General Motors publishing
   * `One Kennedy Square` beside `Ernst & Young LLP`. A state name with no ZIP
   * is ordinary inside a fund or sponsor name (`Kansas City Southern`), and a
   * bare pair of ZIPs with no state cannot reach the rule at all. */
  const offCases = [
    "Boca Raton, Florida 33431 Fort Myers, Florida 33907 Naples, Florida 34108 Orlando, Florida",
    "Austin, Texas 78701 Dallas, Texas 75201",
    "Chicago, Illinois 60601  Milwaukee, Wisconsin 53202  Detroit, Michigan 48226",
    "New York, New York 10017 Stamford, Connecticut 06901",
    // must KEEP -- one group only, or no ZIP, or no state
    "Boca Raton, Florida 33431",
    "Ernst & Young LLP, One Kennedy Square, Detroit, Michigan 48226",
    "Kansas City Southern Industries Common Stock",
    "Virginia National Financial Common Stock",
    "New York Life Insurance Company Guaranteed Interest Account",
    "Washington Mutual Investors Fund Class R-6",
    "Vanguard 500 Index Fund Admiral Shares",
    "T. Rowe Price Retirement 2030 Trust F",
    "Colonial Trust of Richmond, Virginia and Baltimore, Maryland Common Fund",
  ];
  const offGot = await page.evaluate((cs) => {
    if (typeof window.__wampoOfficeListRow !== "function") return null;
    return cs.map((n) => window.__wampoOfficeListRow(n));
  }, offCases);
  if (!offGot) fail("app.js no longer exposes __wampoOfficeListRow — the office-list predicate cannot be cross-checked");
  const offDrift = offCases.filter((n, i) => isOfficeListRow(n) !== offGot[i]);
  if (offDrift.length) {
    for (const n of offDrift) console.error(`  ${JSON.stringify(n)}  app.js=${offGot[offCases.indexOf(n)]}  module=${isOfficeListRow(n)}`);
    fail(`the office-list predicate in app.js disagrees with scripts/lib-disclose.mjs on ${offDrift.length} of ${offCases.length} names`);
  }
  for (const n of offCases.slice(0, 4))
    if (!isOfficeListRow(n)) fail(`office-list rule no longer types an audit firm's office list, so it reads as a fund: ${JSON.stringify(n)}`);
  for (const n of offCases.slice(4))
    if (isOfficeListRow(n)) fail(`office-list rule would claim a real fund or a single filed address: ${JSON.stringify(n)}`);

  /* THE BARE MATURITY DATE, tethered the same way, 2026-09-30 (07:3xZ). The
   * first eight must FLAG — every one is a real published name from the class,
   * including the three whose filings were read (Kodak, Baylor Scott & White,
   * TotalEnergies) and the trailing-punctuation shapes the wrap leaves behind.
   * The last nine must be KEPT, and they are the whole safety argument: a
   * target-date VINTAGE is a year with words in front of it, and a bare year
   * with no month is deliberately outside the rule because `2065` alone is a
   * vintage far more often than a maturity. */
  const loanMatCases = [
    "November 2029", "December 2034", "March, 2032)", "October 2054).",
    "December-30", "June 2031", "Sept. 2028", "(August 2049)",
    "Target Retirement 2030", "Fidelity Freedom 2035", "LifePath Index 2040",
    "2065", "Class 2029", "May Department Stores Common Stock",
    "American Funds 2030 Target Date R6", "T. Rowe Price Retirement 2035",
    "Maturities through November 2039"];
  const loanMatGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLoanMaturityRow !== "function") return null;
    return cs.map((n) => window.__wampoLoanMaturityRow(n));
  }, loanMatCases);
  if (!loanMatGot) fail("app.js no longer exposes __wampoLoanMaturityRow — the maturity-date predicate cannot be cross-checked");
  const loanMatDrift = loanMatCases.filter((n, i) => isLoanMaturityRow(n) !== loanMatGot[i]);
  if (loanMatDrift.length) {
    for (const n of loanMatDrift) console.error(`  ${JSON.stringify(n)}  app.js=${loanMatGot[loanMatCases.indexOf(n)]}  module=${isLoanMaturityRow(n)}`);
    fail(`the maturity-date predicate in app.js disagrees with scripts/lib-disclose.mjs on ${loanMatDrift.length} of ${loanMatCases.length} names`);
  }
  for (const n of loanMatCases.slice(0, 8))
    if (!isLoanMaturityRow(n)) fail(`maturity-date rule no longer types a wrapped loan row, so it reads as a fund: ${JSON.stringify(n)}`);
  for (const n of loanMatCases.slice(8))
    if (isLoanMaturityRow(n)) fail(`maturity-date rule would claim a real fund or a target-date vintage: ${JSON.stringify(n)}`);

  /* THE PAGE-BREAK CAPTION ROW, tethered the same way, 2026-10-01. The first
   * TEN must FLAG. Nine are stored published names out of the twelve-row
   * population — three carrying a continuation word and SIX that carry none,
   * which is the whole reason the caption word is not required: nine of the
   * twelve say only the carry line, and requiring one would leave the largest
   * row in the family published as a holding. That row is `Balance Brought
   * Forward` at 88.2% of Leonardo DRS's menu ($1,135,067,959), and `BALANCES
   * CARRIED FORWARD` is the row inside the Entergy master trust that no
   * plan-keyed count could see (16,567 member participants).
   *
   * The last ELEVEN must be KEPT, and they are the safety argument. A real
   * fund may carry `Forward` at the end of its name (`BNY Mellon Currency
   * Forward Fund`); `NYL INSURANCE IPG GRP ANNUITY CONT.` is why a bare
   * `Cont.` is not in the vocabulary; `CONTINUUM` is why the lead is bounded;
   * a stripped remainder that IS a real fund must not then be typed a caption;
   * and the last three are the pins the per-condition control named — the two
   * TRAILING-caption rows that the `^` anchor refuses, and a real fund name
   * ending in the carry words that the two-token lead cap refuses. */
  const capCases = [
    "(continued)", "Continued from page 10", "Continued Balance Brought Forward",
    "Balance Brought Forward", "Balance brought forward", "Balance carried forward",
    "Balance carried forward from page 15", "Assets- Brought Forward",
    "BALANCES CARRIED FORWARD",
    // …and one CRAFTED, labelled: a bare page reference with nothing after it
    // has no stored witness, and it is what makes the two-step page-reference
    // strip testable — written as one regex the engine backtracks and
    // publishes `from previous page` as the holding's name.
    "Continued from previous page",
    // must KEEP
    "NYL INSURANCE IPG GRP ANNUITY CONT.",
    "PAYROLL MADE EASY, INC DBA CONTINUUM RETIREMENT SAVINGS PLAN",
    "BNY Mellon Currency Forward Fund",
    "Vanguard Target Retirement Fund 2045",
    "Continued Total Intl Stock Index Adm",
    "Fidelity Freedom Index 2030 Fund Investor Class",
    "PIMCO RealPath Blend 2055 INST",
    "Loans Participants Interest rates ranging from 10.00% to 10.50% with various m",
    // …and three the per-condition control named: two stored rows of the
    // TRAILING-caption class, which the `^` anchor is what refuses, and a real
    // fund name with the carry words at the end, which the two-token lead cap
    // on CARRIED_FORWARD is what refuses.
    "Co-op Stable Asset Fund (continued)",
    "Trust Company Fidelity Managed Income Portfolio (continued)",
    "Vanguard Total Bond Market Index Fund Admiral Shares Brought Forward",
  ];
  const capGot = await page.evaluate((cs) => {
    if (typeof window.__wampoPageBreakCaptionRow !== "function") return null;
    return cs.map((n) => window.__wampoPageBreakCaptionRow(n));
  }, capCases);
  if (!capGot) fail("app.js no longer exposes __wampoPageBreakCaptionRow — the page-break caption predicate cannot be cross-checked");
  const capDrift = capCases.filter((n, i) => isPageBreakCaptionRow(n) !== capGot[i]);
  if (capDrift.length) {
    for (const n of capDrift) console.error(`  ${JSON.stringify(n)}  app.js=${capGot[capCases.indexOf(n)]}  module=${isPageBreakCaptionRow(n)}`);
    fail(`the page-break caption predicate in app.js disagrees with scripts/lib-disclose.mjs on ${capDrift.length} of ${capCases.length} names`);
  }
  for (const n of capCases.slice(0, 10))
    if (!isPageBreakCaptionRow(n)) fail(`page-break caption rule no longer types a page-carry line, so it reads as a fund: ${JSON.stringify(n)}`);
  for (const n of capCases.slice(10))
    if (isPageBreakCaptionRow(n)) fail(`page-break caption rule would claim a real fund or contract: ${JSON.stringify(n)}`);

  /* THE COLLECTIVE-TRUST NAME RULE, tethered the same way, 2026-09-30. The
   * must-KEEP half is the whole reason the vocabulary is narrow: `American
   * Funds American High-Income Trust` is a REGISTERED fund whose name ends in
   * that word, `Trust Class` is Neuberger Berman's own retail share-class
   * name, `CIT Group` is a lender, and a registrant's SERIES trust puts the
   * trust words at the front. A bare terminal `Trust` reaches 201 rows
   * dominated by the American Funds family, so it is deliberately not matched.
   *
   * THE TWO HALVES ARE NAMED ARRAYS AS OF 2026-10-11 and were a single list
   * dispatched by `slice(0, 6)` before. That is the shape `parser-gate.mjs`
   * passed for two months on: a positional dispatch silently reassigns an
   * existing case to the other half the moment a case is inserted, so adding
   * one here used to mean editing a magic number in two places. */
  const citFlag = [
    "BlackRock Lifepath Index 2035 CIT",
    "Vanguard Group Target Retirement 2050 Trust II",
    "Invesco Stable Value Trust V",
    "Common/Colle ctive Trust Invesco Stable Value Trust I",
    "Voya Stable Value Fund 20 CIT",
    "Target Retirement Income Trust II",
    /* the flexPATH PLATFORM arm, 2026-10-11, and each of these three is the
     * SINGLE PROTECTION for one piece of the pattern, drawn from the store:
     * the first is the motivating row and the only reason for the arm at all
     * (a CIT whose name states no vehicle phrase); the second is the only
     * reason for the optional separator (61 rows); the third is the only
     * reason the leading anchor is a lookbehind rather than `\b`, since `_`
     * is a word character and leaves no boundary in front of the brand. */
    "flexPATH Index Moderate 2045 Fund R1",
    "FLEX PATH IDX AGG 2035 R1",
    "Transamerica Financial Life Ins Co _FLEXPATH MODERATE 2045 RET ACCT"];
  const citKeep = [
    "American Funds American High-Income Trust",
    "American Funds American High-Income Trust Class R-6",
    "Neuberger Berman Genesis Fund Trust Class",
    "Target Retirement 2035 Trust",
    "SPDR Series Trust",
    "AIM Counselor Series Trust Fund",
    "MFS Series Trust II - MFS Growth Fund",
    "CIT Group Inc",
    "Fidelity 500 Index Fund",
    /* the flexPATH arm must NOT become a bare-brand rule: 35 of the 29,406
     * rows of `sec-funds.json` carry `flex` as a word, and these three are
     * REGISTERED funds. The last one is the shape no boundary rule can be
     * relied on for — there is no boundary between `flex` and `ible`. */
    "Fidelity Flex Government Money Market Fund",
    "Fidelity Flex International Index Fund",
    "Janus Henderson Flexible Bond Fund",
    "Pathway Core Bond Fund"];
  const citCases = citFlag.concat(citKeep);
  const citGot = await page.evaluate((cs) => {
    if (typeof window.__wampoCitName !== "function") return null;
    return cs.map((n) => window.__wampoCitName(n));
  }, citCases);
  if (!citGot) fail("app.js no longer exposes __wampoCitName — the collective-trust name predicate cannot be cross-checked");
  const citDrift = citCases.filter((n, i) => isCollectiveTrustName(n) !== citGot[i]);
  if (citDrift.length) {
    for (const n of citDrift) console.error(`  ${JSON.stringify(n)}  app.js=${citGot[citCases.indexOf(n)]}  module=${isCollectiveTrustName(n)}`);
    fail(`the collective-trust name predicate in app.js disagrees with scripts/lib-disclose.mjs on ${citDrift.length} of ${citCases.length} names`);
  }
  for (const n of citFlag)
    if (!isCollectiveTrustName(n)) fail(`collective-trust rule no longer catches a CIT unit class or platform, so a retail fee publishes on it: ${JSON.stringify(n)}`);
  for (const n of citKeep)
    if (isCollectiveTrustName(n)) fail(`collective-trust rule would withdraw the fee of a REGISTERED fund or a series trust: ${JSON.stringify(n)}`);

  /* THE GUARANTEE-ONLY FEE RULE, tethered the same way, 2026-09-29. It needed
   * its own cases for the fifth cycle running: NOT ONE case above reaches it,
   * because the rule above reads the TYPE cell first and this one never reads
   * a type at all — so without these the twin would agree whether or not it
   * carried the rule, the decorative-guard failure this record has caught at
   * v189, v190, v191 and v192.
   *
   * Eight of the fourteen must come back FALSE, in two kinds, and that half is
   * the whole safety argument:
   *   - four name a REAL insurance-dedicated fund held THROUGH a group annuity
   *     contract. Their published fee (0.06 / 0.2 / 0.65 / 0.1) comes from the
   *     fund's own name and must survive; the strip is a NO-OP on every one of
   *     them, because none contains a guarantee word at all;
   *   - four never say "annuity contract", so the gate is shut before the
   *     strip is reached. `Guaranteed Income Fund`, `Key Guaranteed Portfolio
   *     Fund` and `Principal Stable Value Preferred Fund` are pinned precisely
   *     because they WOULD be stripped to nothing if the gate ever came off —
   *     they are the cost of widening this rule, sitting in the test.
   *
   * Both copies are given the bare fee TABLE, which is what app.js passes at
   * the call site, so the two sides are comparable without reconstructing
   * `fundERFiled` here. */
  const erCtx = vm.createContext({ console });
  vm.runInContext(readFileSync("fund-er.js", "utf8")
    + "\nglobalThis.__FUND_ER = FUND_ER;", erCtx);
  const tableER = erCtx.fundER;
  if (typeof tableER !== "function") fail("fund-er.js no longer defines fundER — the guarantee-only fee rule cannot be cross-checked");

  /* THE STRIP MUST COVER EVERY WORDING THE PRICER PRICES A GUARANTEE ON —
   * 2026-10-02, and this is the prevention for a defect that cost 24 rows.
   *
   * `annuityFeeIsGuaranteeOnly` works by removing the words `fund-er.js`
   * prices a guarantee on and asking the SAME table again, so the two patterns
   * are halves of one rule living in two files. They had drifted on the
   * commonest spelling of one of them: the strip read `\bsa?gic\b` = {sgic,
   * sagic} while the pricer reads `\b(?:sa)?gic\b` = {gic, sagic}, so a row
   * named `GIC METLIFE CONTRACT #GAC 32226` kept the generic 0.35 the gate
   * exists to withhold. Not nested in either direction, so neither file's
   * author could have seen it by reading their own.
   *
   * SO THE WITNESSES ARE DERIVED FROM THE PRICER'S OWN SOURCE, never typed: a
   * typed probe list is the vocabulary this gate already replaced once, and it
   * would go stale the next time `fund-er.js` widens. The entry is located by
   * BEHAVIOUR — the one FUND_ER row whose pattern matches the bare word
   * `guaranteed` — and its alternatives are expanded to literals. It FAILS
   * CLOSED: an alternative the tiny expander cannot reduce is a failure naming
   * itself, not a silent skip.
   *
   * NEGATIVE CONTROL: this fires on HEAD. With the old `\bsa?gic\b` the
   * witness `gic` survives the strip and the check fails by name — it is not a
   * guard that has only ever been seen passing.
   *
   * WHAT IT CANNOT SEE, named: `fund-er.js` also matches through its own
   * ABBREVIATION EXPANSION, so `Stable Val` prices while the literal
   * `\bstable value\b` cannot remove it (the 1-row residual recorded at
   * `isInvestmentContractRow`). A comparison of two patterns is blind to a
   * third mechanism, and this check claims only the pattern level. */
  const erTable = erCtx.__FUND_ER;
  if (!Array.isArray(erTable)) fail("fund-er.js no longer exposes FUND_ER as an array — the strip/pricer cross-check cannot run");
  else {
    /* NOT `instanceof RegExp`: fund-er.js is evaluated in a vm context with its
     * OWN intrinsics, so `instanceof` is FALSE for every one of the 159 entries
     * and the filter would select nothing. The first draft of this check did
     * exactly that — it fails CLOSED (the "exactly one" test below rejects 0),
     * so it would have broken the smoke test rather than passing quietly, but
     * it would have been wrong for a reason about the harness and not about the
     * patterns. *A cross-context type test measures the context.* */
    const isRe = (x) => x && typeof x.test === "function" && typeof x.source === "string";
    const guarEntries = erTable.filter(([re]) => isRe(re) && re.test("guaranteed"));
    if (guarEntries.length !== 1)
      fail(`expected exactly one FUND_ER entry pricing the bare word "guaranteed", found ${guarEntries.length}`
        + " — the strip/pricer cross-check can no longer identify the guarantee fallback by behaviour");
    else {
      /* literals, \b, and the two optional-group forms the pricer uses */
      const witnessesOf = (alt) => {
        const bare = alt.replace(/\\b/g, "");
        const m = bare.match(/^\(\?:([a-z ]+)\)\?(.*)$/i) || bare.match(/^([a-z])\?(.*)$/i);
        const ws = m ? [m[2], m[1] + m[2]] : [bare];
        for (const w of ws)
          if (!/^[a-z0-9 ]+$/i.test(w)) return null;      // fail closed
        return ws;
      };
      let checked = 0;
      for (const alt of guarEntries[0][0].source.split("|")) {
        const ws = witnessesOf(alt);
        if (!ws) {
          fail(`the guarantee fallback in fund-er.js has an alternative this check cannot reduce to a literal`
            + ` witness: ${JSON.stringify(alt)} — extend the expander rather than dropping the check, or the`
            + " strip and the pricer can drift again (2026-10-02)");
          continue;
        }
        for (const w of ws) {
          checked++;
          const rest = w.replace(GUARANTEE_PRICED_WORDS, " ").replace(/\s+/g, " ").trim();
          if (rest !== "")
            fail(`GUARANTEE_PRICED_WORDS does not remove ${JSON.stringify(w)}, which fund-er.js prices as a`
              + ` guarantee (leaves ${JSON.stringify(rest)}). The fee gate strips the guarantee words and asks the`
              + " same table again, so a wording the pricer knows and the strip does not makes the gate REFUSE"
              + " the rows it was written for — 24 of them on 2026-10-02.");
        }
      }
      console.log(`  strip/pricer cross-check: ${checked} witnesses derived from fund-er.js's guarantee fallback`);
    }
    /* AND THE OTHER DIRECTION: THE STRIP MUST NOT REACH INSIDE A WORD.
     *
     * `fund-er.js` shipped `gic\b` with no LEADING boundary and priced 5,604
     * rows / 7,324,367 participants as guaranteed investment contracts because
     * their names say "strateGIC" (fixed 2026-09-29). The strip is the same
     * pattern in the other file, and the same slip here is worse in kind: it
     * would delete `gic` out of a real fund's name, leave a remainder that
     * cannot price, and WITHDRAW a correct fee. This cannot be pinned as a
     * gate verdict in the tether below — measured, every `strategic` row now
     * prices at null, so the gate answers true on them for an unrelated reason
     * — so it is asserted on the pattern, where it can actually fail. */
    for (const w of ["strategic", "Vanguard Strategic Equity Fund", "logic", "magic", "tragic",
      "Strategic Advisers Core Income"]) {
      if (w.replace(GUARANTEE_PRICED_WORDS, " ") !== w)
        fail(`GUARANTEE_PRICED_WORDS reaches inside a word: it changes ${JSON.stringify(w)}.`
          + " The gic arm needs its LEADING word boundary — without it the strip deletes `gic` from a real"
          + " fund's name and the gate WITHDRAWS a correct fee, which is fund-er.js's own 2026-09-29 defect"
          + " (5,604 rows) in the opposite direction.");
    }
  }
  const guarFeeCases = [
    /* must SUPPRESS the fee */
    "Guaranteed Annuity Contract", "Guaranteed annuity contract - contract value",
    "Group Annuity Contract Lincoln Stable Value Account",
    "Group fixed annuity contracts Empower Select Guaranteed Fund",
    "SAGIC Group Annuity Contract 21016", "Annuity Contracts TIAA Stable Value",
    /* 2026-10-01: the gate now reads all three contract wordings, and these
     * five exist because NOT ONE of the six above says `investment` or
     * `insurance` contract — every one is an ANNUITY contract, so the tether
     * would have agreed whether or not the gate was widened. The first is the
     * drawn row (Bob Evans, 15,749 ppl, 15.9% of its menu); the last is the
     * sharpest boundary case on the list, because `Key Guaranteed Portfolio
     * Fund` sits six lines below it as a must-KEEP — the SAME fund name, and
     * the filing's own word `contract` is the whole difference. */
    "Unallocated investment contract - Guaranteed Income Fund",
    "Fully benefit-responsive investment contract Principal Fixed Income Guaranteed Option",
    "Guaranteed insurance contract",
    "Investment Contract With Insurance Company Lincoln Financial Group Stable Value Account",
    "Fully benefit-responsive investment contract Key Guaranteed Portfolio Fund",
    /* 2026-10-02: the gate now reads the filing's own WORD rather than a list
     * of the wordings it appears in, and these ten exist because NOT ONE of
     * the 21 probes above reaches that arm — every one says `annuity`,
     * `investment` or `insurance` contract, so the tether would have agreed
     * whether or not the vocabulary was replaced (measured, not assumed; and
     * 0 of the 21 change verdict under the widening). `TIAA Stable Value
     * Contract` is the drawn row (Walsh University, 690 ppl). `Key Guaranteed
     * Portfolio Fund, at contract value` is the sharpest boundary case here,
     * because `Key Guaranteed Portfolio Fund` sits below as a must-KEEP and
     * the filing's own word `contract` is the whole difference.
     * `Guaranteed Investement Contract` and `GUARANTEED INVESTMNT CONTRACT`
     * are two of SEVEN misspellings of `investment` the population carries,
     * which is the measured reason a vocabulary was the wrong shape.
     * `Contract BlackRock Russell 1000 Growth CIT` is the one real fund in the
     * whole widened population: the PREDICATE flags it and app.js's call site
     * KEEPS it via `!tk`, as it already does for `isBankDepositRow`, so a
     * must-SUPPRESS here is the predicate's answer and not what a reader sees. */
    "TIAA Stable Value Contract - Fully Benefit-Responsive",
    "Guaranteed Income Contract", "Guaranteed Interest Balance Contract",
    "Key Guaranteed Portfolio Fund, at contract value",
    "Guaranteed Investement Contract", "GUARANTEED INVESTMNT CONTRACT",
    "Stable value contract", "Lincoln Stable Value (at contract value)",
    "Change in contract value versus fair value in Morley Stable Value Fund",
    "Contract BlackRock Russell 1000 Growth CIT",
    /* 2026-10-02 (05:5xZ): the strip's gic arm now covers the BARE `GIC`, and
     * these seven exist because NOT ONE of the 21 probes above reaches that
     * arm and 0 of the 37 change verdict under it — measured, not assumed, so
     * without them the tether would agree whether or not the arm was widened
     * (the decorative-guard failure caught at v189-v192 and in both of the
     * last two ships). `SAGIC Group Annuity Contract 21016` above is the
     * must-SUPPRESS that keeps the OPTIONAL GROUP load-bearing: a leading
     * `s`/`sa` kills the leading word boundary, so a bare `\bgic\b` would not
     * reach it and its control fails by name.
     *
     * All seven are real store rows, the whole class read: an insurer's
     * guaranteed investment contract carrying its own contract number.
     * `Guaranteed income contract (GIC)` spells the thing out AND abbreviates
     * it; `MetLife Managed GIC (contract value)` is the one typed `Mutual
     * fund`; `GIC Contract GA 29022, 2.65% Yield` is a `Separate Account` row
     * after the TYPE_PREFIX strip, i.e. the form the gate actually receives. */
    "GIC METLIFE CONTRACT #GAC 32226", "GIC PRUDENTIAL CONTRACT #GA-63216",
    "GIC UNITED OF OMAHA INS CONTRACT #SDGA-30315",
    "Guaranteed income contract (GIC)", "MetLife Managed GIC (contract value)",
    "GIC Contract GA 29022, 2.65% Yield", "Guaranteed Insurance Contracts GIC 39356E",
    /* must KEEP the fee, from here down */
    /* …and these two carry the contract words AND name a real fund, so the
     * strip leaves something that still prices and the rule stands down. They
     * are the escape hatch the investment-contract TYPE rule already relies on,
     * asked of the FEE rule for the first time. */
    "Fully benefit responsive investment contract Dodge & Cox Income Fund",
    "Investment contract Fidelity 500 Index Fund",
    "Vanguard VIF Real Estate Index Portfolio GROUP ANNUITY CONTRACT",
    "Mutual of America Group Annuity Contract Equity Index Fund",
    "Neuberger Berman AMT Sustainable Equity Portfolio GROUP ANNUITY CONTRACT",
    "MoA US Government Money Market Fund GROUP ANNUITY CONTRACT",
    "Guaranteed Income Fund", "Key Guaranteed Portfolio Fund",
    "Principal Stable Value Preferred Fund", "Fidelity 500 Index Fund",
    /* must KEEP — 2026-10-02: the population 2026-09-29 refused the bare word
     * FOR, and precisely what the residue test absorbs. Each is a real fund
     * wearing a `contract` caption our parse welded on, and each still prices
     * once the guarantee words come out, so the SECOND condition — not the
     * first — is this gate's safety. */
    "at contract value Fidelity 500 Index", "Contract Fidelity International Index",
    "Contract Vanguard Value Index Fund Adm", "Contract T. Rowe Price Retirement 2045 Fund",
    "at contract value JPMorgan Large Cap Growth Fund",
    /* must KEEP — 2026-10-02 (05:5xZ): a REAL FUND wearing a GIC caption. The
     * widened arm removes `GIC` and the remainder still prices, so the gate
     * stands down: the second condition is this gate's safety for the gic
     * wording exactly as it is for every other one. It is CRAFTED and said to
     * be, because the live store holds no such row — of the 114 rows the gate
     * reaches inside the `gic` population, 24 lose a fabricated fee and the
     * other 90 were already publishing none.
     *
     * The gic arm's OTHER condition — the LEADING word boundary, without which
     * the strip would eat `gic` out of `strategic` and destroy a real fund's
     * name, which is the 5,604-row defect `fund-er.js` shipped on 2026-09-29
     * seen from the strip side — CANNOT be pinned as a gate verdict here:
     * measured, every `strategic` row prices at null since that fix, so the
     * gate answers true on them for an unrelated reason and the pin would
     * assert nothing. It is asserted directly as a pattern witness in the
     * strip/pricer cross-check above instead. */
    "GIC Contract Fidelity 500 Index Fund",
    /* must KEEP — and this marks the line that must NOT be crossed. Its RAW
     * filed name says `contract`; the unclosed-parenthetical strip took the
     * word off the end, so the CLEANED name the gate reads does not. A row
     * whose name says only `guaranteed` is the owner-gated stable-value item,
     * and widening a NAME condition must never reach it. */
    "Guaranteed Income Fund - Empower Annuity Insurance Company"];
  const guarGot = await page.evaluate((cs) => {
    if (typeof window.__wampoGuaranteeOnlyFee !== "function") return null;
    return cs.map((n) => window.__wampoGuaranteeOnlyFee(n));
  }, guarFeeCases);
  if (!guarGot) fail("app.js no longer exposes __wampoGuaranteeOnlyFee — the guarantee-only fee rule cannot be cross-checked");
  const guarDrift = guarFeeCases.filter((n, i) => annuityFeeIsGuaranteeOnly(n, tableER) !== guarGot[i]);
  if (guarDrift.length) {
    for (const n of guarDrift) console.error(`  ${JSON.stringify(n)}  app.js=${guarGot[guarFeeCases.indexOf(n)]}  module=${annuityFeeIsGuaranteeOnly(n, tableER)}`);
    fail(`the guarantee-only fee rule in app.js disagrees with scripts/lib-disclose.mjs on ${guarDrift.length} of ${guarFeeCases.length} names — regenerate it`);
  }
  for (const n of guarFeeCases.slice(0, 28))
    if (!annuityFeeIsGuaranteeOnly(n, tableER)) fail(`guarantee-only fee rule no longer suppresses a fabricated annuity fee: ${JSON.stringify(n)}`);
  for (const n of guarFeeCases.slice(28))
    if (annuityFeeIsGuaranteeOnly(n, tableER)) fail(`guarantee-only fee rule would withdraw a fee a fund's own name supports: ${JSON.stringify(n)}`);

  /* THE INVESTMENT-CONTRACT PREDICATE, tethered the same way, 2026-09-29. It
   * needed its OWN cases for the sixth cycle running: not one case above
   * reaches it, because every annuity case's name says `annuity contract` and
   * none says `investment contract` or `insurance contract`, so without these
   * the twin would agree whether or not it carried the rule — the
   * decorative-guard failure caught at v189, v190, v191 and v192.
   *
   * Eleven of the eighteen must come back FALSE, in three kinds, and that half
   * is the entire safety argument:
   *   - THREE name a real registered fund behind a welded caption
   *     (`investment contract Dodge & Cox Income Fund Class X` -> DODIX,
   *     `Investment Contract American Funds Europacific GR R6` -> RERGX,
   *     `... American Funds The Bond Fund of America`, which resolves to NO
   *     ticker and is priced by name — it is why the identity probe needs both
   *     halves and why a ticker-only test would delete a real fund's fee);
   *   - THREE say a contract and are typed something already honest or more
   *     specific, so the gate must stay shut on the type;
   *   - FIVE never say either phrase. `at contract value Fidelity 500 Index`,
   *     `Contract Vanguard Value Index Fund Adm` and `Lincoln Stable Value (at
   *     contract value)` are pinned precisely because they are the cost of
   *     widening the vocabulary to the bare word `contract`: a measurement
   *     basis is not a vehicle, and 103 distinct published names carry the
   *     word that way. They are the price of that widening, sitting in the
   *     test.
   *
   * The identity probe is built HERE from fund-er.js, mirroring what app.js's
   * `namesAFund` passes at the call site, so the two sides are comparable. */
  const namesAFund = (n) => tableER(n) != null || !!erCtx.fundTickerInfo(n);
  if (typeof erCtx.fundTickerInfo !== "function") fail("fund-er.js no longer defines fundTickerInfo — the investment-contract rule cannot be cross-checked");
  const contractCases = [
    /* must FLAG — typed `Mutual fund`, and the filing names a contract */
    { name: "Fully benefit responsive investment contracts American General Life Insurance", type: "Mutual fund" },
    { name: "Unallocated Insurance Contracts", type: "Mutual fund" },
    { name: "Investment contract - Empower Guaranteed Income Fund", type: "Mutual fund" },
    { name: "Investment Contracts with Insurance Companies", type: "Mutual fund" },
    { name: "Unallocated investment contract - Key Guaranteed Portfolio Fund", type: "Mutual fund" },
    { name: "Investment Contract with Insurance Company Great-West Funds", type: "Mutual fund" },
    { name: "Insurance contracts", type: "Mutual fund" },
    /* must KEEP, from here down */
    { name: "investment contract Dodge & Cox Income Fund Class X", type: "Mutual fund" },
    { name: "Investment Contract American Funds Europacific GR R6", type: "Mutual fund" },
    { name: "Responsive Investment Contract American Funds The Bond Fund of America", type: "Mutual fund" },
    { name: "Unallocated Insurance Contracts", type: "Stable value / GIC" },
    { name: "Investment contract - Lincoln Stable Value Account", type: "Collective trust" },
    { name: "Fully Benefit-Responsive Investment Contract VALIC", type: "" },
    /* the BLANK type cell, pinned a second time from the live store because the
     * relaxation is tempting and its price is now measured: dropping the
     * `^mutual fund` gate reaches 823 published+served rows, 683 of them /
     * 1,213,651 ppl gaining this label, and it moves the TYPE CELL ALONE — the
     * fee gate is asked `(f.name, fundER)` and already covers every one of
     * them, so 0 publish a fee or a ticker. `Fully Benefit-Responsive
     * Investment Contract` is the largest member at 67 rows. Filling an empty
     * cell from a claim the NAME COLUMN already prints is the owner's call to
     * make, against app.js's recorded position that a blank is honest; until
     * then this must stay a refusal, and it reddens CI if it stops being one.
     * The full reading is in gen-generic-twin.mjs beside the same pin. */
    { name: "Fully Benefit-Responsive Investment Contract", type: "" },
    { name: "Fidelity 500 Index Fund", type: "Mutual fund" },
    { name: "at contract value Fidelity 500 Index", type: "Mutual fund" },
    { name: "Contract Vanguard Value Index Fund Adm", type: "Mutual fund" },
    { name: "Lincoln Stable Value (at contract value)", type: "Mutual fund" },
    { name: "Group Annuity Contract PRIAC Guaranteed Income Fund", type: "Mutual fund" },
  ];
  const conGot = await page.evaluate((cs) => {
    if (typeof window.__wampoInvestmentContractRow !== "function") return null;
    return cs.map((r) => window.__wampoInvestmentContractRow(r));
  }, contractCases);
  if (!conGot) fail("app.js no longer exposes __wampoInvestmentContractRow — the investment-contract predicate cannot be cross-checked");
  const conDrift = contractCases.filter((r, i) => isInvestmentContractRow(r, r.name, namesAFund) !== conGot[i]);
  if (conDrift.length) {
    for (const r of conDrift) console.error(`  ${JSON.stringify(r)}  app.js=${conGot[contractCases.indexOf(r)]}  module=${isInvestmentContractRow(r, r.name, namesAFund)}`);
    fail(`the investment-contract rule in app.js disagrees with scripts/lib-disclose.mjs on ${conDrift.length} of ${contractCases.length} rows — regenerate it`);
  }
  for (const r of contractCases.slice(0, 7))
    if (!isInvestmentContractRow(r, r.name, namesAFund)) fail(`investment-contract rule no longer types a contract the filing names: ${JSON.stringify(r)}`);
  for (const r of contractCases.slice(7))
    if (isInvestmentContractRow(r, r.name, namesAFund)) fail(`investment-contract rule would retype a row it must leave alone: ${JSON.stringify(r)}`);

  /* AN FDIC-INSURED BANK DEPOSIT HAS NO EXPENSE RATIO, tethered the same way,
   * 2026-10-01. It needs its OWN cases for the same reason every sibling did:
   * not one case above carries deposit-account wording, so without these the
   * twin would agree whether or not it carried the rule.
   *
   * This tethers the NAME test only. The rule's other half is `!tk` at the call
   * site — the ticker the page has already resolved — so the three rows that weld
   * a real fund onto a deposit caption are DEPOSIT ROWS by name, correctly true
   * here, and keep their fee because they resolve. What must come back FALSE is
   * the row that is not a deposit at all: an ordinary money-market FUND, which
   * charges a real expense ratio, and a CERTIFICATE of deposit inside a fund's
   * name. Both arms of the vocabulary are pinned and negative-controlled
   * separately. */
  /* THE CASES ARE ROWS AS OF 2026-10-02, NOT NAMES, and that is the whole
   * point of the change they tether: the predicate reads the ISSUER cell as
   * well as the name, because a filing splits one deposit PROGRAM's name
   * across the two cells at an arbitrary point — `{Schwab Bank Savings} Money
   * Market / Cash Equivalent` (36 rows, 27,542 readers) carried the program in
   * the issuer and nothing but a category in the name. Every case below was a
   * bare string before, so NOT ONE of them reached the issuer half or the
   * money-market-account conjunction, and both arms could have been inert with
   * the table still green. One case per condition, in both directions. */
  const depCases = [
    /* ARM 1 — the word `deposit` as a NOUN, which subsumes the `deposit
     * account` / `bank deposit` pair it replaced. The first seven are the
     * removed arms' own cases, kept so the subsumption is tested and not
     * asserted. */
    { name: "Money Market Deposit Account" }, { name: "MONEY MARKET DEPOSIT ACCOUNT" },
    { name: "Money market deposit account" }, { name: "Money Market Deposit Acct" },
    { name: "Money Market-Type Deposit Account" }, { name: "Money Market Deposit Accounts" },
    { name: "Deposit Accts" },
    { name: "Wells Fargo Bank, N.A.-Bank Deposit Sweep" },
    { name: "Wells Fargo Expanded Bank Deposit" },
    { name: "TD Bank Institutional Money Market Deposit Account" },
    { name: "Demand deposit account" },
    { name: "Raymond James bank deposit program Money Market" },
    /* ...and the wordings the pair could not reach: no `account` after the
     * noun, the plural, a certificate of deposit, and the one misspelling the
     * store actually carries */
    { name: "Money Market Deposit" }, { name: "Money Market Deposits" },
    { name: "Certificates of deposit and money market" },
    { iss: "DB&T FDIC-Insured Investment Account", name: "Money Market Depsoit Account" },
    /* ARM 2 — a savings ACCOUNT is a deposit */
    { name: "Wells Fargo Savings Account" },
    { iss: "Schwab", name: "Money market account - Bank savings account" },
    /* ARM 3 — the deposit PROGRAM idiom, in the issuer cell, in the name, and
     * split across the two */
    { iss: "SCHWAB BANK SAVINGS", name: "Money Market / Cash Equivalent" },
    { iss: "Schwab Bank", name: "Savings Money Market Fund" },
    { iss: "", name: "MMKT - Schwab Bank Savings" },
    { iss: "Charles Schwab Trust Bank", name: "Schwab Bank Money Market Savings" },
    { iss: "MONEY MARKET DEPOSIT ACCOUNT", name: "Money Market / Cash Equivalent" },
    /* ...and arm 3 THROUGH THE CONTROL-CHARACTER NORMALISATION. One live row
     * files the issuer as `Schwab\u0003Bank\u0003Savings`: 0x03 is the broken
     * font's space and `\s` does not match it, so without the normalisation
     * this row alone escapes the program's own name. */
    { iss: "Schwab\u0003Bank\u0003Savings", name: "Money market fund" },
    /* ARM 4 — the CONJUNCTION, a bank's money market account */
    { iss: "El Dorado Savings Bank", name: "Short-Term Money Market Account" },
    { iss: "", name: "Paragon Bank Money Market Account 86" },
    /* a welded fund is still a deposit row BY NAME — the `!tk` half at the call
     * site is what keeps its fee, not this predicate */
    { name: "Money Market Deposit Account VANGUARD FEDERAL MONEY MARKET INV" },
    { name: "Banc Master Deposit Account A 4 shares 4 Vanguard 500 Index Admiral" },
    /* AN EXPECTATION THAT MOVED ON PURPOSE, 2026-10-02: this case sat in the
     * must-FALSE half, pinned as "a CERTIFICATE of deposit inside a fund's
     * name". A certificate of deposit IS a bank deposit and charges no fund
     * expenses, so the widened noun arm calls it one — and that is the right
     * answer, not a regression. It joins the welded pair above because the
     * `Vanguard 500 Index Admiral` tail resolves VFIAX and `!tk` is what keeps
     * its fee. Priced before moving it: across the whole published store the
     * change withdraws a fee from 0 rows that publish a ticker, and the three
     * live CD rows that do lose one are aggregates — `Certificates of deposit
     * and money market` (6,346 readers), `Matrix Money Markets and
     * Certificates of Deposit`, `Interest-bearing cash (include money market
     * accounts & certificates of deposits) FID GOVT` — none a fund. */
    { name: "Fidelity Certificate of Deposit Portfolio Vanguard 500 Index Admiral" },
    /* must come back FALSE from here down: not deposits at all */
    { name: "Vanguard Federal Money Market Fund" },
    { name: "Fidelity Government Money Market Fund" },
    { name: "Schwab Value Advantage Money Fund Investor Shares" },
    /* ...a money market ACCOUNT with no bank anywhere: arm 4's whole reason for
     * being a conjunction. `CREF Money Market Account` is a variable-annuity
     * account with a real expense ratio and 197,268 readers; asked without the
     * bank word this family alone would lose 189 rows / 486,616 participants
     * of fees that are not fabricated. */
    { name: "CREF Money Market Account" }, { iss: "TIAA-CREF", name: "Money Market Account R2" },
    { name: "Vanguard Prime Money Market Account" },
    { name: "Prudential Government Money Market Account" },
    /* ...the word `savings` inside a PLAN's own name (42,915 readers), and a
     * TRUSTEE bank in the issuer cell holding a real registered fund — the
     * 1,585-row trap that is why a bare `bank` can never be the rule */
    { iss: "BlackRock", name: "P&G Savings Short-Term Invested Unitized Account (money market fund)" },
    { iss: "Charles Schwab Trust Bank", name: "Schwab S&P 500 Index Fund" },
    { iss: "Capital Bank and Trust Company", name: "American Funds 2030 Target Date Retirement Fund" },
    /* ...and `deposit` inside a longer word */
    { name: "SPDR S&P 500 Depository Receipt" },
    { name: "ACWI (All Country World Index) ex USA Investable Market Index and in depository receipts" }];
  const DEP_TRUE = 29;   // index of the first case that must come back FALSE
  const depGot = await page.evaluate((cs) => {
    if (typeof window.__wampoBankDepositRow !== "function") return null;
    return cs.map((f) => window.__wampoBankDepositRow(f));
  }, depCases);
  if (!depGot) fail("app.js no longer exposes __wampoBankDepositRow — the bank-deposit fee rule cannot be cross-checked");
  const depMod = depCases.map((f) => isBankDepositRow(f, f.name || ""));
  const depDrift = depCases.filter((f, i) => depMod[i] !== depGot[i]);
  if (depDrift.length) {
    for (const f of depDrift) {
      const i = depCases.indexOf(f);
      console.error(`  ${JSON.stringify(f)}  app.js=${depGot[i]}  module=${depMod[i]}`);
    }
    fail(`the bank-deposit fee rule in app.js disagrees with scripts/lib-disclose.mjs on ${depDrift.length} of ${depCases.length} rows — regenerate it with scripts/gen-generic-twin.mjs`);
  }
  for (const f of depCases.slice(0, DEP_TRUE))
    if (!isBankDepositRow(f, f.name || "")) fail(`bank-deposit rule no longer recognises an FDIC-insured deposit: ${JSON.stringify(f)}`);
  for (const f of depCases.slice(DEP_TRUE))
    if (isBankDepositRow(f, f.name || "")) fail(`bank-deposit rule would call a real fund a bank deposit: ${JSON.stringify(f)}`);

  /* THE TRUST'S SCHEDULE D FUND LIST, tethered the same way, 2026-10-02 -- and
   * it needs its OWN cases for the eighth cycle running: every case above is a
   * row NAME and this function reads a TRUST RECORD, so not one of them reaches
   * it, and without these the twin would agree whether or not it carried the
   * rule. The SHARE is tethered as well as the gate, because the share is the
   * section's honesty: PSEG's list is $2,006,425,398 of a $4,417,985,729 trust,
   * so a drifted copy that mis-states 45.4% publishes a false claim about how
   * much of the trust the reader is being shown. */
  const tdPseg = [{ n: "VFTC INSTITUTIONAL 500 INDEX TRUST", v: 1216710409 },
    { n: "VANGUARD FID TR CO RET 2050 TR INST", v: 120938037 },
    { n: "VANGUARD FID TR CO TGT RET 2045 TR", v: 102505829 }];
  const tdCases = [
    /* [trust, hasOwnMenu, zeroEOY, expected row count] */
    [{ assetsEOY: 4417985729, cct: tdPseg }, false, false, 3],
    [{ assetsEOY: 4417985729, cct: tdPseg }, true, false, 0],
    [{ assetsEOY: 4417985729, cct: tdPseg }, false, true, 0],
    [{ assetsEOY: 11400000000, cct: [{ n: "ONE FUND", v: 11400000000 }] }, false, false, 0],
    /* exactly TWO: the only case that tests the floor itself -- with 3 and 1
     * alone, drifting the floor to 2 changes no verdict and this tether passes
     * while testing nothing */
    [{ assetsEOY: 1e9, cct: [{ n: "A", v: 6e8 }, { n: "B", v: 3e8 }] }, false, false, 0],
    [{ assetsEOY: 1e9, cct: [] }, false, false, 0],
    [null, false, false, 0],
  ];
  const tdGot = await page.evaluate((cs) => {
    if (typeof window.__wampoTrustScheduleDMenu !== "function") return null;
    return cs.map((c) => {
      const m = window.__wampoTrustScheduleDMenu(c[0], c[1], c[2]);
      return m ? { n: m.rows.length, share: m.share, total: m.total } : null;
    });
  }, tdCases);
  if (!tdGot) fail("app.js no longer exposes __wampoTrustScheduleDMenu — the trust Schedule D fund list cannot be cross-checked");
  for (let i = 0; i < tdCases.length; i++) {
    const lib = trustScheduleDMenu(tdCases[i][0], tdCases[i][1], tdCases[i][2]);
    const want = tdCases[i][3];
    const libN = lib ? lib.rows.length : 0, gotN = tdGot[i] ? tdGot[i].n : 0;
    if (libN !== gotN || (lib && tdGot[i] && lib.share !== tdGot[i].share))
      fail(`the trust Schedule D rule in app.js disagrees with scripts/lib-disclose.mjs on case ${i} (app.js=${JSON.stringify(tdGot[i])} module=${JSON.stringify(lib && { n: libN, share: lib.share })}) — regenerate it`);
    if (libN !== want) fail(`trust Schedule D rule moved on case ${i}: want ${want} rows, got ${libN}`);
  }
  {
    const m = trustScheduleDMenu({ assetsEOY: 4417985729, cct: tdPseg }, false, false);
    if (!m || Math.abs(m.share - 1440154275 / 4417985729) > 1e-12)
      fail(`trust Schedule D share is no longer the filed ratio: ${m && m.share}`);
  }

  /* THE MISTYPED-EMPLOYER-STOCK PREDICATE, tethered the same way, 2026-09-29.
   * It needed its OWN cases for the seventh cycle running: every case above is
   * typed `Mutual fund` and this rule gates on `Company stock`, so not one of
   * them reaches it and without these the twin would agree whether or not it
   * carried the rule.
   *
   * THIRTEEN OF THE TWENTY-TWO MUST COME BACK FALSE, in three kinds, and that
   * half is the entire safety argument:
   *   - SEVEN are REAL employer stock whose name happens to carry a word that
   *     also describes a portfolio. `JOHNSON CONTROLS INTERNATIONAL`,
   *     `Oceaneering International, Inc.`, `Titan International, Inc.`,
   *     `S&P GLOBAL INC`, `Dine Brands Global, Inc.`, `Freedom Bank Unitized
   *     Stock` and Charles Schwab's own `Schwab 401(k) Equity Unit Fund` are
   *     exactly why `equity`, `international`, `global`, `real estate`,
   *     `value` and a bare `freedom` are NOT in the vocabulary. They are the
   *     price of a wider list, sitting in the test.
   *   - THREE say company/employer stock in the NAME, where the shipped name
   *     arm of `stockRow` must go on deciding and this rule must stand aside —
   *     which is what keeps `Fidelity Leveraged Company Stock Fund`, a real
   *     registered fund, behaving exactly as it did.
   *   - THREE are not typed employer stock at all, so the gate is shut.
   *
   * `EQ/Common Stock Index` is pinned on the FLAG side deliberately: it is
   * Equitable's S&P 500 separate account, it says `Common Stock` and not
   * `company stock`, and 24 published rows of it were tagged with their
   * sponsor's symbol. */
  const stockCases = [
    /* must FLAG — a maturity vintage, a tracked index or an asset class */
    { name: "Target Retirement Date Fund 2045", type: "Company stock" },
    { name: "Non-US Equity Index Fund", type: "Company stock" },
    { name: "Non-US Equity Blend Fund", type: "Company stock" },
    { name: "US Equity Small/Midcap Index Fund", type: "Company stock" },
    { name: "Fidelity Freedom 2040 Fund Class K", type: "Company stock" },
    { name: "American Funds 2050 Target", type: "Company stock" },
    { name: "Vanguard Total Bond Market Index Fund", type: "Company stock" },
    { name: "NOV Stable Value Fund", type: "Company stock" },
    { name: "EQ/Common Stock Index", type: "Employer security" },
    /* must KEEP, from here down */
    { name: "JOHNSON CONTROLS INTERNATIONAL", type: "Company stock" },
    { name: "Freedom Bank Unitized Stock", type: "Company stock" },
    { name: "Schwab 401(k) Equity Unit Fund", type: "Company stock" },
    { name: "S&P GLOBAL INC", type: "Company stock" },
    { name: "Dine Brands Global, Inc.", type: "Company stock" },
    { name: "Oceaneering International, Inc.", type: "Company stock" },
    { name: "Titan International, Inc.", type: "Company stock" },
    { name: "Fidelity Leveraged Company Stock Fund", type: "Company stock" },
    { name: "Marriott International, Inc. Common Stock Fund", type: "Company stock" },
    { name: "Employer Security Knight Stock", type: "Company stock" },
    { name: "Vanguard Target Retirement 2045 Fund", type: "Mutual fund" },
    { name: "Fidelity 500 Index Fund", type: "" },
    { name: "US Equity S&P 500 Index Fund", type: "Collective trust" },
  ];
  const stkGot = await page.evaluate((cs) => {
    if (typeof window.__wampoMistypedStockRow !== "function") return null;
    return cs.map((r) => window.__wampoMistypedStockRow(r));
  }, stockCases);
  if (!stkGot) fail("app.js no longer exposes __wampoMistypedStockRow — the mistyped-employer-stock predicate cannot be cross-checked");
  const stkDrift = stockCases.filter((r, i) => isMistypedStockRow(r, r.name) !== stkGot[i]);
  if (stkDrift.length) {
    for (const r of stkDrift) console.error(`  ${JSON.stringify(r)}  app.js=${stkGot[stockCases.indexOf(r)]}  module=${isMistypedStockRow(r, r.name)}`);
    fail(`the mistyped-employer-stock rule in app.js disagrees with scripts/lib-disclose.mjs on ${stkDrift.length} of ${stockCases.length} rows — regenerate it`);
  }
  for (const r of stockCases.slice(0, 9))
    if (!isMistypedStockRow(r, r.name)) fail(`mistyped-employer-stock rule no longer withdraws the claim from a pooled fund: ${JSON.stringify(r)}`);
  for (const r of stockCases.slice(9))
    if (isMistypedStockRow(r, r.name)) fail(`mistyped-employer-stock rule would withdraw a claim it must leave alone: ${JSON.stringify(r)}`);

  /* ...and its FEE half, which is a separate function over the same rows and
   * therefore needs separate cases: not one row above reaches it, because it
   * reads no type at all. Seven of the thirteen must come back FALSE, and
   * three of those carry a guarantee word AND still name a fund — that is
   * where the cost of this rule being wrong lands, and all three are real
   * published names rather than invented ones. */
  const stockFeeCases = [
    /* must SUPPRESS — the guarantee is the only thing that priced the row */
    "NOV Stable Value Fund", "Lincoln Stable Value Fund",
    "Principal Fixed Income Guaranteed Option", "Fixed Income Guarantee Option",
    "Managed Income Portfolio", "Principal Stable Value Preferred Fund",
    /* must KEEP — a guarantee word is present and the remainder names a fund */
    "TRP BLUE CHIP GR T2 Stable value",
    "Vanguard Total Bond Market Index Admiral 1TRSV-A T. Rowe Price Stable Value Common Trst A",
    "PIMCO INCOME INSTL $35.42 GUARANTEED INCOME FUND",
    /* must KEEP — no guarantee word at all, so the rule must be INERT */
    "Vanguard 500 Index Admiral", "Fidelity 500 Index Fund",
    "Vanguard Total Bond Market Index Fund", "Target Retirement Date Fund 2045",
  ];
  const stkFeeGot = await page.evaluate((cs) => {
    if (typeof window.__wampoMistypedStockGuaranteeFee !== "function") return null;
    return cs.map((n) => window.__wampoMistypedStockGuaranteeFee(n));
  }, stockFeeCases);
  if (!stkFeeGot) fail("app.js no longer exposes __wampoMistypedStockGuaranteeFee — the mistyped-stock fee rule cannot be cross-checked");
  const stkFeeDrift = stockFeeCases.filter((n, i) => mistypedStockFeeIsGuaranteeOnly(n, tableER) !== stkFeeGot[i]);
  if (stkFeeDrift.length) {
    for (const n of stkFeeDrift) console.error(`  ${JSON.stringify(n)}  app.js=${stkFeeGot[stockFeeCases.indexOf(n)]}  module=${mistypedStockFeeIsGuaranteeOnly(n, tableER)}`);
    fail(`the mistyped-stock fee rule in app.js disagrees with scripts/lib-disclose.mjs on ${stkFeeDrift.length} of ${stockFeeCases.length} names — regenerate it`);
  }
  for (const n of stockFeeCases.slice(0, 6))
    if (!mistypedStockFeeIsGuaranteeOnly(n, tableER)) fail(`mistyped-stock fee rule would publish a fabricated guarantee fee: ${JSON.stringify(n)}`);
  for (const n of stockFeeCases.slice(6))
    if (mistypedStockFeeIsGuaranteeOnly(n, tableER)) fail(`mistyped-stock fee rule would withdraw a fee a fund's own name supports: ${JSON.stringify(n)}`);

  /* THE ISSUER-PRICED FEE RULE, tethered the same way, 2026-09-29. It needed
   * its OWN cases, and this time the reason is structural rather than merely
   * habitual: NOT ONE probe anywhere above this line passes an ISSUER at all,
   * so a probe set reused from them could not reach this arm in principle. A
   * control that cannot fail is decorative — caught at v189, v190, v191, v192
   * and twice since.
   *
   * The must-REFUSE half is the whole safety argument, and every case in it was
   * READ out of the store: three where the issuer's own house arm answers by
   * itself, five where a SECOND HOUSE leads the filed name while a
   * house-anchored arm ignores it, one where the trustee's corporate form
   * supplied a pattern's VEHICLE word and published the collective-trust price
   * for a registered fund, and two where a caption in the identity cell fires
   * fund-er.js's generic guarantee fallback — the exact 0.35% this record
   * withdrew from 89 rows and from 34 before that.
   * `{Vanguard} Wellington Fund` is in the must-PRICE half on purpose: it is a
   * REAL Vanguard fund whose name carries its SUB-ADVISER, and it is 274 of the
   * 282 rows a house vocabulary would wrongly flag. */
  const issuerFeeCases = [
    /* must PRICE — the identity column supplies the house and nothing else */
    ["Retirement 2030 Active Fund", "T. Rowe Price", 0.55],
    ["Explorer Value Fund Investor Shares", "Vanguard", 0.3],
    ["Europac Growth R6", "American Funds", 0.46],
    ["2040 Target Date Retirement Fund", "American Funds", 0.32],
    ["The Growth Fund of America", "American Funds", 0.3],
    ["Advisor Total Bond Z", "Fidelity", 0.45],
    ["International Stock Fund", "Dodge & Cox", 0.62],
    ["Wellington Fund", "Vanguard", 0.17],
    /* must REFUSE from here */
    ["American Century Small Cap Growth R6", "American Funds", null],
    ["DODGE & COX GLOBAL BOND - I", "American Funds Plans", null],
    ["Schwab Fundamental International", "Dimensional Fund Advisors", null],
    ["MFS Mid Cap Value R6", "T. Rowe Price", null],
    ["AB Large Cap Growth I", "JP Morgan", null],
    ["American Century Equity Income", "JPMorgan", null],
    ["Parnassus Equity Income Inst", "T. Rowe Price", null],
    ["Western Asset Core Plus Bond Fund", "JP Morgan", null],
    ["Class R6 PGIM New World Fund Class R6", "American Funds", null],
    ["Vanguard Retirement Target 2045", "Fidelity Management Trust Company", null],
    ["UNALLOCATED INSURANCE CONTRACTS", "GUARANTEED INTEREST OPTION", null],
    ["Traditional", "Guaranteed Annuity Contracts TIAA", null],
    ["Fidelity 500 Index Fund", "", null],
  ];
  const issFeeGot = await page.evaluate((cs) => {
    if (typeof window.__wampoIssuerPricedER !== "function") return null;
    return cs.map(([n, iss]) => window.__wampoIssuerPricedER(n, iss));
  }, issuerFeeCases.map(([n, iss]) => [n, iss]));
  if (!issFeeGot) fail("app.js no longer exposes __wampoIssuerPricedER — the issuer-priced fee rule cannot be cross-checked");
  const issFeeDrift = issuerFeeCases.filter(([n, iss], i) => {
    const lib = issuerPricedER(tableER, n, iss);
    return (lib == null ? null : lib) !== (issFeeGot[i] == null ? null : issFeeGot[i]);
  });
  if (issFeeDrift.length) {
    for (const [n, iss] of issFeeDrift) {
      const i = issuerFeeCases.findIndex((c) => c[0] === n && c[1] === iss);
      console.error(`  {${iss}} ${JSON.stringify(n)}  app.js=${issFeeGot[i]}  module=${issuerPricedER(tableER, n, iss)}`);
    }
    fail(`the issuer-priced fee rule in app.js disagrees with scripts/lib-disclose.mjs on ${issFeeDrift.length} of ${issuerFeeCases.length} cases — regenerate it`);
  }
  for (const [n, iss, want] of issuerFeeCases) {
    const got = issuerPricedER(tableER, n, iss);
    if ((got == null ? null : got) !== want)
      fail(`issuer-priced fee rule moved: {${iss}} ${JSON.stringify(n)} want=${want} got=${got}`);
  }

  /* THE EMPLOYER-STOCK PROVENANCE RULE, tethered 2026-10-01. `tk` is
   * `stockRow ? (stockSymbolOk ? plan.ticker : null) : ...`, so where this
   * predicate is wrong the page does not print a blank — it prints the WRONG
   * COMPANY'S SYMBOL as fact. It needed its own cases for the tenth cycle
   * running, and here the reason is structural: not one probe above this line
   * passes a SPONSOR NAME or a TICKER, so none of them could reach this arm in
   * principle. A control that cannot fail is decorative.
   *
   * The must-PUBLISH half is the whole safety argument and every case in it was
   * READ out of the live store: the two short forms (`IFF`, `FBIN`), the two
   * acronyms (`UPC` skipping an interior word, `CFSI` including the corporate
   * form's initial), the OCR'd Toyota caption whose only content token is the
   * sponsor's, IBM's own 149,818-participant row carrying arbitrary prose about
   * the fund, Schwab's row corroborated by its sponsor's SECOND token, and
   * `MCDONALD'S CORPORATION`, which fails unless the apostrophe is DELETED
   * rather than spaced.
   *
   * The GE spin-off appears on BOTH sides on purpose: `GE Vernova` at GE
   * Vernova's own filer must publish GEV, and `GE Vernova Common Stock` in
   * General Electric's plan must NOT publish GE — one pair, two verdicts, and
   * no single arm separates them. */
  const espIdx = [["uber technologies", ["UBER"]], ["murphy oil", ["MUR"]],
    ["murphy usa", ["MUSA"]], ["coca cola", ["KO"]],
    ["keysight technologies", ["KEYS"]], ["agilent technologies", ["A"]]];
  const espCases = [
    /* [name, issuer, sponsor, ticker, curated public name, may publish] */
    /* must WITHDRAW — the row names a different, identifiable company */
    ["INTERNATIONAL BUSINESS MACHS", "", "Bank Of America Corporation", "BAC", "Bank of America", false],
    ["EXXON MOBIL CORP", "", "Bank Of America Corporation", "BAC", "Bank of America", false],
    ["The J.M. Smucker Company", "", "The Procter & Gamble Company", "PG", "Procter & Gamble", false],
    ["LXP INDUSTRIAL TRUST", "", "American Express Company And Its Participating Subsidiaries", "AXP", "American Express", false],
    ["ONEOK, Inc.", "", "One Gas, Inc.", "OGS", "", false],
    ["FORD MOTOR COMPANY", "", "Cleveland-Cliffs Inc.", "CLF", "", false],
    ["Emerson Stock Fund", "", "Esco Technologies Inc.", "ESE", "", false],
    /* must WITHDRAW — the row names no company at all */
    ["Master Trust", "", "Fedex Corporation", "FDX", "FedEx", false],
    ["MFS International Equity Fund Class 3A", "", "H&R Block Management, Llc", "HRB", "", false],
    ["Cash on hand", "", "Arrow Financial Corporation", "AROW", "", false],
    ["Corporate Stocks (other than Employer Securities)", "", "Crane Nxt, Co.", "CXT", "", false],
    /* must WITHDRAW — the GE spin-off, printed wrong in BOTH directions */
    ["GE Vernova Common Stock", "GE Vernova Inc.", "General Electric Company", "GE", "GE Aerospace", false],
    ["GE Common Stock", "", "Ropcor, Inc.", "GEV", "GE Vernova", false],
    /* must WITHDRAW — the contradiction arm, where a shared industry or family
     * word satisfies corroboration and the row still names another sponsor */
    ["Uber Technologies Inc", "", "Agilent Technologies, Inc.", "A", "", false],
    ["Keysight Technologies Inc", "", "Agilent Technologies, Inc.", "A", "", false],
    ["Murphy USA Stock Fund 1", "", "Murphy Oil Corporation", "MUR", "", false],
    ["Murphy Oil Corporation", "", "Murphy Usa Inc.", "MUSA", "", false],
    ["The Coca Cola Company", "", "Coca-Cola Consolidated, Inc.", "COKE", "", false],
    /* must PUBLISH — the row names the sponsor */
    ["Walmart Inc. Equity Securities", "", "Walmart Inc.", "WMT", "Walmart", true],
    ["Common and preferred stocks BANK OF AMERICA CORPORATION", "", "Bank Of America Corporation", "BAC", "Bank of America", true],
    ["International Business Machines Corporation - Managed by Independent Fiduciary - State Str", "", "International Business Machines Corporation", "IBM", "IBM", true],
    ["Investment in PPG Industries, Inc.", "", "Ppg Industries, Inc.", "PPG", "", true],
    ["Interest-bearing cash within the Cintas Corporation", "", "Cintas Corporation", "CTAS", "", true],
    ["Schwab Ameritrade Converted Equity Unit Fund", "", "The Charles Schwab Corporation", "SCHW", "Charles Schwab", true],
    ["MCDONALD'S CORPORATION", "", "Mcdonalds Corporation And Subsidiaries", "MCD", "McDonald's", true],
    ["GE Vernova", "", "Ropcor, Inc.", "GEV", "GE Vernova", true],
    /* must PUBLISH — a short form that is the whole identification */
    ["IFF Common Stock", "", "International Flavors & Fragrances Inc.", "IFF", "", true],
    ["FBIN STOCK", "", "Fortune Brands Innovations, Inc.", "FBIN", "", true],
    ["UPC Common Stock", "", "Union Pacific Railroad Company", "UNP", "Union Pacific", true],
    ["CFSI ESOP", "", "Community Financial System, Inc", "CBU", "", true],
    ["EZ Corp", "", "Ezcorp, Inc.", "EZPW", "", true],
    /* must PUBLISH — a bare employer-stock caption claims nothing */
    ["COMMON STOCK", "", "Pepsico, Inc.", "PEP", "PepsiCo", true],
    ["EMPLOYER RELATED SECURITIES", "", "Verizon Communications Inc.", "VZ", "Verizon", true],
    ["Common Stock, $.01 par value per share", "", "Sei Investments Company", "SEIC", "", true],
    ["C OM PA N Y ST OC K TOYOTA ADR FUND", "", "Toyota Motor North America, Inc", "TM", "Toyota", true],
  ];
  const espIdxMap = new Map(espIdx.map(([k, v]) => [k, new Set(v)]));
  const espGot = await page.evaluate(([cs, pairs]) => {
    if (typeof window.__wampoEmployerStockSymbolOk !== "function") return null;
    const idx = new Map(pairs.map(([k, v]) => [k, new Set(v)]));
    return cs.map(([n, iss, sp, tk, pub]) =>
      window.__wampoEmployerStockSymbolOk(n, iss, sp, tk, pub, idx));
  }, [espCases.map(([n, iss, sp, tk, pub]) => [n, iss, sp, tk, pub]), espIdx]);
  if (!espGot) fail("app.js no longer exposes __wampoEmployerStockSymbolOk — the employer-stock provenance rule cannot be cross-checked");
  const espDrift = espCases.filter(([n, iss, sp, tk, pub], i) =>
    employerStockSymbolOk(n, iss, sp, tk, pub, espIdxMap) !== espGot[i]);
  if (espDrift.length) {
    for (const c of espDrift) {
      const i = espCases.indexOf(c);
      console.error(`  ${JSON.stringify(c[0])} {${c[2]}/${c[3]}}  app.js=${espGot[i]}  module=${employerStockSymbolOk(c[0], c[1], c[2], c[3], c[4], espIdxMap)}`);
    }
    fail(`the employer-stock provenance rule in app.js disagrees with scripts/lib-disclose.mjs on ${espDrift.length} of ${espCases.length} cases — regenerate it`);
  }
  for (const [n, iss, sp, tk, pub, want] of espCases) {
    const got = employerStockSymbolOk(n, iss, sp, tk, pub, espIdxMap);
    if (got !== want)
      fail(`employer-stock provenance rule moved: ${JSON.stringify(n)} {${sp}/${tk}} want=${want} got=${got}`);
  }
  /* the KEY BUILDER too: the browser builds its index with it and the
   * contradiction arm looks names up in that index, so a drifted key makes the
   * arm inert while every count above stays still */
  const espKeys = ["Uber Technologies Inc", "Murphy Usa Inc.", "Coca-Cola Consolidated, Inc.",
    "Mcdonalds Corporation And Subsidiaries", "The Charles Schwab Corporation", "Ropcor, Inc."];
  const espKeyGot = await page.evaluate((ks) => {
    if (typeof window.__wampoSponsorNameKey !== "function") return null;
    return ks.map((k) => window.__wampoSponsorNameKey(k));
  }, espKeys);
  if (!espKeyGot) fail("app.js no longer exposes __wampoSponsorNameKey — the sponsor index key cannot be cross-checked");
  const espKeyDrift = espKeys.filter((k, i) => sponsorNameKey(k) !== espKeyGot[i]);
  if (espKeyDrift.length) {
    for (const k of espKeyDrift) console.error(`  ${JSON.stringify(k)}  app.js=${espKeyGot[espKeys.indexOf(k)]}  module=${sponsorNameKey(k)}`);
    fail(`the sponsor index key in app.js disagrees with scripts/lib-disclose.mjs on ${espKeyDrift.length} of ${espKeys.length} names — regenerate it`);
  }

  /* THE LEADING HOUSE, tethered 2026-09-30. `lookupTicker` prepends the 4i
   * IDENTITY cell and tries that string FIRST, so a contradicting issuer does
   * not merely fill a blank — it OVERRIDES, and `{Fidelity} Vanguard Total Bond
   * Market Institutional` published FTBFX, Fidelity's own Total Bond Fund, as
   * fact. `leadingHouse` is what lets the two sides be compared.
   *
   * Every case was READ out of the store. The must-DETECT half is the four
   * shapes that actually occur: the house alone, a TRUSTEE's full corporate
   * name, the filer's own misspelling, and a party-in-interest marker welded on.
   * The must-be-NULL half is the whole safety argument, because a null on the
   * NAME side means no contradiction and the issuer arm keeps firing:
   * `Wellington Admiral Fund` is the recorded false positive — a REAL Vanguard
   * fund carrying its SUB-ADVISER — and it is safe here only because the test
   * is anchored `^`, which is exactly the property this pins. A trustee or
   * platform that is not a fund house (Empower, Great Gray, Matrix) must also
   * read null, or the guard would block a correct answer for every plan on that
   * platform. Omissions from the list are additive and harmless: an unknown
   * house reads null, no contradiction is found, and nothing changes. */
  const houseCases = [
    /* must DETECT */
    ["Fidelity Management Trust Company", "fidelity"],
    ["Charles Schwab Trust Bank", "schwab"],
    ["T. Rowe Price", "t rowe price"],
    ["TIAA-Cref Vanguard Target Retire Income TIAA-Cref", "tiaa"],
    ["Vangaurd Target Retirement 2020 Inv", "vanguard"],
    ["JP Morgan", "jpmorgan"],
    ["American Funds Plans", "american funds"],
    ["Fidelity**", "fidelity"],
    ["The Hartford Balanced Income", "hartford"],
    /* must be NULL — nothing may be read as a house from here.
     * The first two are THE ANCHOR CONTROL and they are here because the
     * negative control for this block found the anchoring untested: dropping
     * the `^` was caught by nothing until a case existed where a real house
     * sits INSIDE the string and a non-house leads it. Great Gray is a real
     * trustee of Vanguard-branded collective trusts, so the string occurs. */
    ["Great Gray Trust Company Vanguard Target Retirement 2030 Trust", null],
    ["Sentinel Benefits Fidelity 500 Index Pool", null],
    ["Wellington Admiral Fund", null],
    ["Empower Trust Company, LLC", null],
    ["Great Gray Trust Company", null],
    ["Matrix Trust Company", null],
    ["Principal Trust Company", "principal"],
    ["Retirement 2030 Active Fund", null],
    ["", null],
  ];
  const houseGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLeadingHouse !== "function") return null;
    return cs.map((s) => window.__wampoLeadingHouse(s));
  }, houseCases.map(([s]) => s));
  if (!houseGot) fail("app.js no longer exposes __wampoLeadingHouse — the leading-house test cannot be cross-checked");
  const houseDrift = houseCases.filter(([s], i) => (leadingHouse(s) || null) !== (houseGot[i] || null));
  if (houseDrift.length) {
    for (const [s] of houseDrift) {
      const i = houseCases.findIndex((c) => c[0] === s);
      console.error(`  ${JSON.stringify(s)}  app.js=${houseGot[i]}  module=${leadingHouse(s)}`);
    }
    fail(`the leading-house test in app.js disagrees with scripts/lib-disclose.mjs on ${houseDrift.length} of ${houseCases.length} cases`);
  }
  for (const [s, want] of houseCases) {
    const got = leadingHouse(s) || null;
    if (got !== want) fail(`leading-house test moved: ${JSON.stringify(s)} want=${want} got=${got}`);
  }

  /* THE FILED SYMBOL MUST OUTRANK THE PATTERN TABLE, 2026-10-01. `ftk` is
   * written by merge-4i from the SEC's own series/class file where the FILING
   * prints the ticker; its three conditions and their per-condition negative
   * controls live in scripts/match-sec-tickers.mjs, so what needs guarding HERE
   * is only the ORDER — `lookupTicker` must consult the field before
   * `fund-er.js`, because the point of the field is that it CORRECTS a
   * published answer rather than filling a blank.
   *
   * EACH CASE IS A PAIR AND THE PAIR IS ITS OWN NEGATIVE CONTROL: the same name
   * with the field and without it. The `without` half must come back DIFFERENT,
   * which is what proves the `with` half is testing precedence and not merely
   * that a string was echoed. Move the branch below the fund-er attempts and
   * every `with` fails by name; delete the pattern table's answer and every
   * `without` fails. */
  const ftCases = [
    ["VITSX - Vanguard Total Stock Market Index Inst.", "VITSX", "VTSAX"],
    ["VBMPX Vanguard Ttl Bd Mkt Idx InstPl", "VBMPX", "VBTLX"],
    ["MEIJX - MFS Value Fund Cl R4", "MEIJX", "MEIKX"],
    ["DOXGX - Dodge & Cox Stock Fund", "DOXGX", "DODGX"],
  ];
  const ftGot = await page.evaluate((cs) => {
    if (typeof window.__wampoLookupTicker !== "function") return null;
    return cs.map(([n]) => [window.__wampoLookupTicker({ name: n, nameRaw: n, ftk: n.slice(0, 5) }),
                            window.__wampoLookupTicker({ name: n, nameRaw: n })]);
  }, ftCases);
  if (!ftGot) fail("app.js no longer exposes __wampoLookupTicker — the filed-symbol precedence cannot be checked");
  for (let i = 0; i < ftCases.length; i++) {
    const [n, want, wantBare] = ftCases[i];
    const [withF, without] = ftGot[i];
    if (!withF || withF.tk !== want || withF.comparable)
      fail(`filed symbol not preferred: ${JSON.stringify(n)} want ${want} asserted, got ${JSON.stringify(withF)}`);
    if (!without || without.tk !== wantBare)
      fail(`filed-symbol control weakened: ${JSON.stringify(n)} without the field should answer ${wantBare}, got ${JSON.stringify(without)} — the pair no longer tests precedence`);
  }

  const nameDrift = nameCases.filter((n, i) => cleanFiledName(n) !== nameGot[i]);
  if (nameDrift.length) {
    for (const n of nameDrift) console.error(`  ${JSON.stringify(n)}\n    app.js: ${JSON.stringify(nameGot[nameCases.indexOf(n)])}\n    module: ${JSON.stringify(cleanFiledName(n))}`);
    fail(`filed-name cleaner in app.js disagrees with scripts/lib-disclose.mjs on ${nameDrift.length} of ${nameCases.length} filed names`);
  }
  for (const [n, want] of [["Index Fund invested in stocks included in the S&P 500", "Index Fund invested in stocks included in the S&P 500"],
    ["Mutual funds", "Mutual funds"], ["Stable Value Fund", "Stable Value Fund"],
    /* the comma arm's own screen: a measurement BASIS, a bare CLASS designation,
     * a unit PRICE, and the bare-whitespace family it deliberately leaves alone */
    ["Guaranteed investment contract, at contract value", "Guaranteed investment contract, at contract value"],
    ["Stable Value Fund, Class M", "Stable Value Fund, Class M"],
    ["Mutual Funds, @ $688.090000", "Mutual Funds, @ $688.090000"],
    ["Stable Value Fund Fee Class R1", "Stable Value Fund Fee Class R1"],
    /* and a real fund whose name opens with "The" — the first draft of the
     * screen flagged this one, which is why `the` is not in it */
    ["Mutual Fund, The Growth Fund of America", "The Growth Fund of America"],
    /* the bare-whitespace arm's own screen, every entry a suspect that was READ:
     * a class designation, a bare code (the v188 Affinity Plus DECOY, which
     * survives only because the comma comes off before `A` is judged), a
     * furniture opener, a GIC's contract NUMBER, a parenthetical that IS the
     * description, a designation-only four-token remainder, and an issuer that
     * stands alone nowhere */
    ["Mutual Fund Shares", "Mutual Fund Shares"],
    ["Separate Account A, at fair value", "Separate Account A, at fair value"],
    ["Money Market Funds Value of Interest in", "Money Market Funds Value of Interest in"],
    ["GUARANTEED INVESTMENT CONTRACT GA 29013 DTD 04/28/11", "GUARANTEED INVESTMENT CONTRACT GA 29013 DTD 04/28/11"],
    ["Stable Value Fund (Group Annuity Contract), at contract value", "Stable Value Fund (Group Annuity Contract), at contract value"],
    ["Stable Value Fund Class 25 - I", "Stable Value Fund Class 25 - I"],
    ["Stable Value Fund Standard Insurance Company", "Stable Value Fund Standard Insurance Company"],
    /* the two noise screens, 2026-09-29 — each of these was STRIPPED before
     * the change and must now be kept whole. The first two are what the
     * four-token floor had been standing in front of without being a screen
     * about either shape; the last two were live on the page as holdings
     * named after a relative pronoun. */
    ["Mutual Fund 99,566.045 shs", "Mutual Fund 99,566.045 shs"],
    /* TWO OF THOSE PINS MOVED 2026-10-01 AND THE JUSTIFICATION MATTERS, because
     * updating a control is how a regression gets normalised. They were written
     * to assert that the CAPTION is not stripped and the DEBRIS left standing as
     * the holding's name — `Mutual fund NIA NIA 233,946 dy` must never become
     * `NIA NIA 233,946 dy`. That intent is untouched and is now pinned directly,
     * two lines below. What changed is the opposite half: the OCR'd N/A column is
     * stripped and the caption KEPT, so the reader sees `Mutual fund` beside an
     * issuer cell that names the fund, rather than a column header the filer left
     * blank. The pin's intent is satisfied more fully than before, not relaxed. */
    ["Mutual fund NIA NIA 233,946 dy", "Mutual fund"],
    ["Mutual Fund nla nla nla 945", "Mutual Fund"],
    /* The danger the two pins above were written for, asserted on its own so it
     * cannot be lost when a later arm moves them again — and pinned at the value
     * HEAD already produced rather than the one I expected. The N/A tail arm is
     * TRAILING-anchored, so a debris-LED name never reaches it; what this string
     * actually exercises is the pre-existing caption and leading-count arms, and
     * their answer is untouched by this change (verified against HEAD). Two
     * stored names lead with the debris, so the shape is real. */
    ["NIA NIA 233,946 dy Mutual fund", "NIA 233,946 dy"],
    ["Investments measure at NAV", "Investments measure at NAV"],
    ["Mutual Fund that invests at least 80% of", "Mutual Fund that invests at least 80% of"],
    ["Mutual Fund investing in the domestic", "Mutual Fund investing in the domestic"],
    /* and the screens must not reach a real name. The seven-digit lead is
     * the case that DISCRIMINATES (`code` already refuses six or fewer); the
     * four-digit VINTAGE beside it is pinned because my first draft of this
     * screen was written believing it was at risk, and it never was. */
    ["Registered Investment Company Vanguard Institutional Index Fund", "Vanguard Institutional Index Fund"],
    ["Mutual Fund 1234567 Retirement Trust Select", "Mutual Fund 1234567 Retirement Trust Select"],
    ["Mutual Fund 2045 Retirement Trust Select", "Mutual Fund 2045 Retirement Trust Select"],
    /* BACKTRACKING. `Common/Collective Trust Funds (Continued) …` matched the
     * arm's optional `(?: funds?)?`, failed the `(?=[A-Za-z0-9])` lookahead on
     * `(`, and the engine gave the optional group back — satisfying the anchor
     * one word early and making `Funds` the remainder's first token. 4 rows on
     * the v188 store, found by reading a regenerated PAGE, not by any count. */
    ["Common/Collective Trust Funds (Continued) T. Rowe Price Retire 2030 Trust Fund", "Common/Collective Trust Funds (Continued) T. Rowe Price Retire 2030 Trust Fund"],
    ["Mutual Funds Trust Growth Fund Investor", "Mutual Funds Trust Growth Fund Investor"],
    ["Index Fund account T. Rowe Price Retirement Balanced I", "Index Fund account T. Rowe Price Retirement Balanced I"],
    /* A DANGLING REMAINDER IS WORSE THAN THE NAME IT REPLACED. TYPE_SUFFIX was
     * cutting `Shares of registered investment companies` to "Shares of" — a
     * holding named after a preposition, 70 rows / 63 plans / 94,634 ppl of
     * such fragments on the v188 store, about half of them this arm's doing.
     * The guard asks whether ANY identifying token survives, not whether the
     * last one does: the first draft asked the last, and `Vanguard
     * Institutional Index Fund Mutual Fund` stopped stripping because `fund`
     * is furniture and nearly every fund name ends in it. Both directions are
     * pinned here for that reason. */
    ["Shares of registered investment companies", "Shares of registered investment companies"],
    ["Shares of mutual funds", "Shares of mutual funds"],
    ["Units of mutual funds", "Units of mutual funds"],
    ["Vanguard Institutional Index Fund Mutual Fund", "Vanguard Institutional Index Fund"],
    ["Harbor Capital Appreciation Registered Investment Company", "Harbor Capital Appreciation"],
    ["Dodge & Cox Income Fund Mutual Fund", "Dodge & Cox Income Fund"],
    /* THE LEADING-PARENTHETICAL ARM, and every control here came out of reading
     * all 125 distinct members rather than out of a guess. The strippable half
     * is page furniture in front of a real fund name; the refused half either
     * IS the parenthetical (strip it and a bare vehicle type is all that is
     * left) or carries information the remainder never repeats — the HOUSE in
     * `(TIAA-CREF, not certified)`, a vehicle designation in `(Stable Value
     * Fund)` and `(Group Annuity Contract)`. That is why the arm allowlists
     * what may be stripped instead of blocklisting what may not. */
    ["Mutual funds (continued) Dodge & Cox International Stock Fund", "Dodge & Cox International Stock Fund"],
    ["MUTUAL FUNDS (Continued) FID FREEDOM 2060 K", "FID FREEDOM 2060 K"],
    ["Mutual Funds (at fair value) American Century Value Fund", "American Century Value Fund"],
    ["Mutual Funds (Certified) Fidelity Advisor New Insights Z", "Fidelity Advisor New Insights Z"],
    ["Collective Investment Trust (Net Asset Value Practical Expedient) Fidelity Managed Income", "Fidelity Managed Income"],
    ["Stable Value Fund (i)", "Stable Value Fund (i)"],
    ["Stable Value Fund (at fair value)", "Stable Value Fund (at fair value)"],
    ["Stable Value Fund (Class R1)", "Stable Value Fund (Class R1)"],
    ["Stable Value Fund (75 BPS)", "Stable Value Fund (75 BPS)"],
    ["Collective investment trusts (NAV)", "Collective investment trusts (NAV)"],
    ["Money Market Fund (GMZXX)", "Money Market Fund (GMZXX)"],
    ["Stable Value Fund (Group Annuity Contract), at contract value", "Stable Value Fund (Group Annuity Contract), at contract value"],
    ["Mutual Funds (TIAA-CREF, not certified) CREF Stock R1", "Mutual Funds (TIAA-CREF, not certified) CREF Stock R1"],
    ["Collective Investment Trust (Stable Value Fund) - Federated Capital Preservation Fund", "Collective Investment Trust (Stable Value Fund) - Federated Capital Preservation Fund"],
    /* and the three the typed house list of the previous cycle would have missed */
    ["Registered Investment Company PGIM Ttl Ret Bond R2 Fund", "PGIM Ttl Ret Bond R2 Fund"],
    ["Registered Investment Company Am Fds EuroPacific Grth R6 Fd", "Am Fds EuroPacific Grth R6 Fd"],
    ["Registered Investment Company JP Morgan Large Cap Growth Fd", "JP Morgan Large Cap Growth Fd"],
    /* 2026-09-29: `Investments` PLURAL is a caption; the bare SINGULAR is the
     * first word of real funds and must never be stripped. The must-KEEPs
     * below are the exact rows a singular arm would have destroyed, each one
     * a ticker this store publishes today. */
    ["Investments Vanguard Bond Index Fund", "Vanguard Bond Index Fund"],
    ["Investments American Funds EuroPacific Growth Fund", "American Funds EuroPacific Growth Fund"],
    ["Investments Walmart Inc. Equity Securities", "Walmart Inc. Equity Securities"],
    ["INVESTMENT CO OF AMERICA Class R-4", "INVESTMENT CO OF AMERICA Class R-4"],
    ["Investment Grade Bond Fund - Class A", "Investment Grade Bond Fund - Class A"],
    /* an INITIAL is not a share-class code — the period is the discriminator */
    ["Registered Investment Company T. Rowe Price Overseas", "T. Rowe Price Overseas"],
    ["Common/Collective Trust T. Rowe Price BC Gr Tr CI T2", "T. Rowe Price BC Gr Tr CI T2"],
    /* …and the remainder must still NAME something: two participles caught by
     * reading the whole-store diff, which the counts called clean */
    ["Investments using NAV (CCT funds)", "Investments using NAV (CCT funds)"],
    ["Investments valued at NAV Morley Stable Value", "Investments valued at NAV Morley Stable Value"],
    /* A LEADING SINGLE QUOTE IS OCR NOISE, 2026-09-29. The strip is anchored
     * `^`, which is what lets the third case keep its INTERIOR apostrophe —
     * and is why the balanced-quote test beside it stays on double quotes
     * only. The last two are that test and the two-word floor doing their
     * jobs: a balanced quoted term the filer meant, and a remainder that is
     * one word and therefore names nothing on its own. */
    ["‘Vanguard 500 Index Fund Admiral Shares", "Vanguard 500 Index Fund Admiral Shares"],
    ["'VANGUARD EXPLORER ADM", "VANGUARD EXPLORER ADM"],
    ["‘TIAA Access Lifecycle 2050 T'4", "TIAA Access Lifecycle 2050 T'4"],
    ["‘American Funds New Perspective R6", "American Funds New Perspective R6"],
    ["\"Brokerage\" Account", "\"Brokerage\" Account"],
    ["‘Uncoln", "‘Uncoln"],
    /* A TRAILING PLUS IS A FOOTNOTE MARKER — EXCEPT WHEN IT IS THE NAME,
     * 2026-09-30. The first three strip it. The fourth is the ORDER test: with
     * the plus stripped after the column-bar repair it ended at a bare bar, so
     * the expectation here is the recovered share class. The no-space arm needs
     * a vehicle noun in front, which is why the fifth strips and the last four
     * are kept WHOLE: `INST+` is Institutional PLUS, a different and cheaper
     * class than `-INST`; `iShares TR 20+` is the 20+ Year Treasury ETF; and a
     * store-wide "does the remainder stand alone?" test said 388 of 388 were
     * safe, which was false unanimity — a stem stands alone because ANOTHER row
     * carries the same damage. */
    ["Vngrd Wlsly Inc Adml +", "Vngrd Wlsly Inc Adml"],
    ["Fidelity 500 Index +a", "Fidelity 500 Index"],
    ["American Funds Amer Mutual R6 +k", "American Funds Amer Mutual R6"],
    ["Vanguard Extended Market Idx | +e", "Vanguard Extended Market Idx I"],
    ["LgCap S&P 500 Index Sep Acct+", "LgCap S&P 500 Index Sep Acct"],
    ["VANGUARD EXT MKT INDX-INST+", "VANGUARD EXT MKT INDX-INST+"],
    ["VANGUARD TOT BD MKT IDX-INS+", "VANGUARD TOT BD MKT IDX-INS+"],
    ["iShares TR 20+", "iShares TR 20+"],
    ["Target Date 2065+", "Target Date 2065+"],
    /* AN UNCLOSED PARENTHETICAL IS A TRUNCATION, 2026-09-30. A filer does not
     * open a bracket and never close it, so the unbalanced `(` is evidence
     * about OUR read — the column width cut the parenthetical. The first six
     * strip. The last seven are the two structural conditions doing their
     * jobs, and each is a family the NAIVE rule damaged: a SPACE must precede
     * the bracket, because an unclosed `(` is often an OCR'd letter or digit
     * with the real name AFTER it (`Real (state` is Real ESTATE, `206(` is
     * 2060); the surviving HEAD must be longer than the tail it drops, because
     * a bracket can carry the whole fund; and three words must survive, so a
     * strip can never leave a fragment. EACH CONDITION HAS A PIN THAT ONLY IT
     * REFUSES — `206(` and `Com(any` for the space, Eversource and the TIAA
     * Access row for head-longer, `Security-backed (` for the floor — because
     * the first draft had none for two of them and a control that cannot fail
     * is decorative. */
    ["Charles Schwab Institutional – Personal Choice Retirement Account (comprising of common st", "Charles Schwab Institutional – Personal Choice Retirement Account"],
    ["State Street Global All Cap Equity Ex-U.S. Index Securities Lending Series Fund Class X (2", "State Street Global All Cap Equity Ex-U.S. Index Securities Lending Series Fund Class X"],
    ["Vanguard FTSE Social Index Fund Admiral Shares (2,176.30", "Vanguard FTSE Social Index Fund Admiral Shares"],
    ["TIAA Access DFA Emerging Markets Portfolio Fund (Invested primarily in foreign equity secu", "TIAA Access DFA Emerging Markets Portfolio Fund"],
    ["FID INSTL CASH US GOVT FD (", "FID INSTL CASH US GOVT FD"],
    ["LVIP Macquarie Diversified Income Fund (WAS DELAWARE", "LVIP Macquarie Diversified Income Fund"],
    ["Vanguard Real (state Index Admiral", "Vanguard Real (state Index Admiral"],
    ["American Funds 206( Target Date R6", "American Funds 206( Target Date R6"],
    ["John Hancock Trust Com(any", "John Hancock Trust Com(any"],
    ["Alger SmallCapFocusClassASSS(MutualFund", "Alger SmallCapFocusClassASSS(MutualFund"],
    ["Eversource Common Shares Fund (including the ESOP allocated Eversource Energy Common Share", "Eversource Common Shares Fund (including the ESOP allocated Eversource Energy Common Share"],
    ["TIAA Access Nuveen Small-Cap Equity Fund (invested in small-cap domestic equity securities", "TIAA Access Nuveen Small-Cap Equity Fund (invested in small-cap domestic equity securities"],
    ["PSA (investing in American Funds 2065 - TD", "PSA (investing in American Funds 2065 - TD"],
    ["Fund Non-Lending (Tier III Northern Trust S&P 500 Index Fund Non-Lending", "Fund Non-Lending (Tier III Northern Trust S&P 500 Index Fund Non-Lending"],
    ["Security-backed (", "Security-backed ("],
    ["Gia (Including Frozen Reserve", "Gia (Including Frozen Reserve"],
    /* A CONTROL CHARACTER WHERE A SPACE BELONGS, 2026-10-01. The browser
     * renders nothing for one, so the reader sees `VanguardTargetRet2065`.
     * The arm is the character CLASS and makes no claim about what produced
     * it: 0x03 is the +29 image of a space and 0x02 is a different shift of
     * the same defect, and both are repaired the same way. The last two
     * expectations are the COMPOSITION rather than this arm alone — once the
     * trailing control character is a space, `TYPE_SUFFIX` sees a vehicle
     * caption it could not see before, and that is pinned so a later change
     * to either arm has to look at both. The MEASURED cost is in the same
     * family and is named here: `Royce<0x03>Pennsylvania<0x03>Mutual<0x03>Fund`
     * loses a `Mutual Fund` that is genuinely part of the fund's name, which
     * is `TYPE_SUFFIX`'s standing behaviour reaching a newly legible name and
     * not a new rule — it costs no ticker and no fee. */
    ["Vanguard\u0003Target\u0003Ret\u00032065", "Vanguard Target Ret 2065"],
    ["Fidelity\u0003Investments\u0003Money\u0003Market", "Fidelity Investments Money Market"],
    ["T.\u0003Rowe Price Sml Cap Value Fund\u0003", "T. Rowe Price Sml Cap Value Fund"],
    ["Vanguard Target Retirement Fund\u00022050", "Vanguard Target Retirement Fund 2050"],
    ["\u0003Money\u0003Market \u0003\u0003\u0003\u0003\u0003", "Money Market"],
    ["Putnam Large Cap Value IA Collective Trust\u0003", "Putnam Large Cap Value IA"],
    ["Vanguard Target Retirement Fund\u00022035 Mutual funds", "Vanguard Target Retirement Fund 2035"],
    ["Royce\u0003Pennsylvania\u0003Mutual\u0003Fund", "Royce Pennsylvania"],
    /* A PAGE-BREAK CAPTION LEADING THE NAME, 2026-10-01. Ten must-STRIP and
     * five must-KEEP, the reasoning for each in the nameCases block above.
     * The last two must-strips are the PLACEMENT pin: the caption arrives
     * behind its own vehicle prefix, TYPE_PREFIX removes the prefix and leaves
     * the dash, and the arm therefore has to run AFTER the leading-dash
     * re-run — it ran before, and those two rows were refused with everything
     * else passing. `Continued from page 10` is the BACKTRACKING pin and
     * `Continued Balance Brought Forward` the carried-forward refusal; both
     * must come back UNCHANGED here, because they are typed rather than
     * stripped (see the caption-row block below). */
    ["continued Vanguard Target Retirement Fund 2045", "Vanguard Target Retirement Fund 2045"],
    ["Continued Fidelity Freedom Index 2030 Fund Investor Class", "Fidelity Freedom Index 2030 Fund Investor Class"],
    ["(Continuation) PIMCO RealPath Blend 2055 INST", "PIMCO RealPath Blend 2055 INST"],
    ["Cont'd Vanguard Energy Index Fund", "Vanguard Energy Index Fund"],
    ["Continued from previous page Principal LifeTime Hybrid 2035 Fund", "Principal LifeTime Hybrid 2035 Fund"],
    ["(continued from previous page) Yourpath Ishares 2035 Growth", "Yourpath Ishares 2035 Growth"],
    ["continued- Loans Participants Interest rates ranging from 10.00% to 10.50% with various m", "Loans Participants Interest rates ranging from 10.00% to 10.50% with various m"],
    ["continued - Loans Participants Interest rates ranging from 8.00% to 9.50% with various m", "Loans Participants Interest rates ranging from 8.00% to 9.50% with various m"],
    ["Mutual Funds, at Fair Value - Continued Vanguard Target Retirement 2040 Fund", "Vanguard Target Retirement 2040 Fund"],
    ["Pooled Separate Accounts, at Fair Value - Continued JH Multimanager 2035 Lifetime Fund", "JH Multimanager 2035 Lifetime Fund"],
    ["Continued from page 10", "Continued from page 10"],
    ["Continued Balance Brought Forward", "Continued Balance Brought Forward"],
    ["Continued Total Intl Stock Index Adm", "Continued Total Intl Stock Index Adm"],
    ["NYL INSURANCE IPG GRP ANNUITY CONT.", "NYL INSURANCE IPG GRP ANNUITY CONT."],
    ["PAYROLL MADE EASY, INC DBA CONTINUUM RETIREMENT SAVINGS PLAN", "PAYROLL MADE EASY, INC DBA CONTINUUM RETIREMENT SAVINGS PLAN"],
    ["Co-op Stable Asset Fund (continued)", "Co-op Stable Asset Fund (continued)"],
    ["Common/Collective Trust Funds (Continued) T. Rowe Price Retire 2030 Trust Fund", "Common/Collective Trust Funds (Continued) T. Rowe Price Retire 2030 Trust Fund"],
    ["Continued from previous page", "Continued from previous page"],
    /* THE TRAILING FOOTNOTE MARKER IS GREEDY as of 2026-10-03. Both live cases
     * are pinned by their real filed names, and the reason the first was worth
     * fixing is that a LONE surviving marker reads as a share class: the page
     * published `… Common Class Q(2)`, which is indistinguishable from a
     * designation. */
    ["Procter & Gamble Savings Plan – Russell 2000 Index SMA(2)(4)", "Procter & Gamble Savings Plan – Russell 2000 Index SMA"],
    ["T. Rowe Price Stable Value Common Class Q(2)(3)", "T. Rowe Price Stable Value Common Class Q"],
    /* one marker still goes, as it always did -- the greedy change must not be
     * mistaken for the arm's whole job */
    ["Vanguard Institutional Index Fund(1)", "Vanguard Institutional Index Fund"],
    /* three go too: the quantifier is `+`, not a second pass */
    ["Some Index Fund(1)(2)(3)", "Some Index Fund"],
    /* AND THE MUST-NOT-STRIP SIDE, which is the whole risk of a greedy
     * quantifier: a parenthesised number that is NOT trailing is untouched,
     * and a vintage year is not a marker (two digits max is what keeps
     * `(2030)` safe, and this control says so by example). */
    ["Vanguard Target Retirement (2030) Fund", "Vanguard Target Retirement (2030) Fund"],
    ["T. Rowe Price Retirement 2035 Trust (Class A)", "T. Rowe Price Retirement 2035 Trust (Class A)"],
    /* THE 4i COLUMN RULE, 2026-10-03. A bar with the TYPE column's own label
     * behind it is the table's rule, not a glyph in the name, so it becomes a
     * SPACE and the tail is left to TYPE_SUFFIX. Both of the two largest live
     * cases are pinned by their real filed names. */
    ["T.Rowe Blue Chip Growth | Fund", "T.Rowe Blue Chip Growth Fund"],
    ["Principal LargeCap Growth | Separate Account-Z", "Principal LargeCap Growth Separate Account-Z"],
    /* JOIN, NOT TRUNCATE, is what these two assert: 87 of the 126 live tails
     * are the single word `Fund`, which is the FUND'S OWN last word, and four
     * more carry `Separate Account-Z` where `-Z` is the share class. A control
     * that cut at the bar would pass a truncating implementation. */
    ["DFA US Targeted Value | Fund", "DFA US Targeted Value Fund"],
    /* A DOUBLED BAR IS THE ROMAN NUMERAL II, NOT A COLUMN RULE, and these two
     * are the controls that say so. The first draft of this arm accepted `\|+`
     * and published `Vanguard Windsor Fund` (VWNDX) where Lacroix Precision
     * Optics' filing says Windsor **II** (VWNFX) -- a DIFFERENT FUND. Both are
     * left exactly as filed: a visible bar is an artifact a reader can see,
     * where a wrong fund name reads as knowledge. */
    /* THE `want` HERE LOST ITS LEADING COUNT ON 2026-10-11 AND THE BAR IS WHAT
     * THIS PIN ASSERTS. The leading-count arm took an INTEGER count only, so
     * this fractional one was unreachable and the `want` carried the count by
     * accident rather than by assertion. Settled by MEASUREMENT against
     * origin/main's own `cleanFiledName` rather than by argument: the integer
     * sibling added below ALREADY cleans to `shares Vanguard Windsor || Fund`
     * there, so a leading-`shares` remainder is the shipped behaviour of this
     * arm and not something the fraction introduced. Both rows still keep
     * `||`, which is the numeral and the only thing this pin was written for.
     * The leading unit NOUN is named residue with its own arm still unbuilt. */
    ["9,186.596 shares Vanguard Windsor || Fund", "shares Vanguard Windsor || Fund"],
    ["9,186 shares Vanguard Windsor || Fund", "shares Vanguard Windsor || Fund"],
    ["Principal SmallCap Value || Separate Account-Z", "Principal SmallCap Value || Separate Account-Z"],
    /* a head ENDING in a designation word keeps the letter reading, because
     * that is what the trailing-bar arm already does on the 293 rows of that
     * shape it can reach -- otherwise this cleans to a dangling `… Class`. */
    ["Fidelity Advisor Strategic Income Fund Class | Mutual fund", "Fidelity Advisor Strategic Income Fund Class I"],
    /* AND THE MUST-NOT-FIRE SIDE. A trailing bar with NOTHING behind it is the
     * other arm's, and must still read as the letter -- 1,737 rows depend on
     * it, among them real bare-`I` classes like the Vanguard CIT series. */
    ["THE VANGUARD TARGET RETIRE 2045 TRUST |", "THE VANGUARD TARGET RETIRE 2045 TRUST I"],
    /* a bar with ordinary words behind it is not a type label and is left
     * exactly as filed: no vocabulary match, no repair, no invention. */
    ["Vanguard Emerging Markets Stock Index | Shares", "Vanguard Emerging Markets Stock Index | Shares"],
    /* THE TRUSTEE'S CORPORATE STYLE, 2026-10-03. 2,798 rows / 432 plans /
     * 1,410,427 participants. Target Corporation's four rows are 495,482 of
     * them; Helen of Troy's menu witnesses the strip inside one plan by
     * publishing `FID FDM IDX 2035 IPR` bare beside the prefixed 2045. */
    ["State Street Bank & Trust Company SSGA S+P 500 INDEX SER A", "SSGA S+P 500 INDEX SER A"],
    ["Fidelity Management Trust Company FID FDM IDX 2045 IPR", "FID FDM IDX 2045 IPR"],
    ["Nationwide Trust Company, FSB Vanguard Target Retirement 2030", "Vanguard Target Retirement 2030"],
    ["Fidelity 500 Index Fund Fidelity Management Trust Company", "Fidelity 500 Index Fund"],
    /* AND THE MUST-NOT-FIRE SIDE, which is where this arm's value is. A
     * previous version was REVERTED for dropping 23 fees, and every one left a
     * remainder with no house in it. D.R. Horton (17,416 ppl) must keep its
     * 0.44, Bread Financial (9,012) its nine correct tickers, and Blue Cross
     * Blue Shield (8,058) its 0.05 -- the last because `Fidelity Investments`
     * passes a house test and still names no fund. */
    ["JP Morgan Investment Management Large Cap Growth", "JP Morgan Investment Management Large Cap Growth"],
    ["Target Retirement 2035 Trust I Vanguard Fiduciary Trust Company", "Target Retirement 2035 Trust I Vanguard Fiduciary Trust Company"],
    ["Geode Capital Management Trust Company Fidelity Investments", "Geode Capital Management Trust Company Fidelity Investments"],
    /* a sub-advised name legitimately carries two firms, and a CIT's own
     * vehicle words are not a corporate style. `GQG Partners … Collective
     * Investment Trust` was tried here first and is NOT a control for this
     * arm: a pre-existing type-suffix arm already strips those three words,
     * so the expectation was wrong rather than the code -- which is exactly
     * what a HEAD-vs-new comparison says and a hand-written `want` cannot. */
    ["Principal/BlackRock S&P 500 Index Fund", "Principal/BlackRock S&P 500 Index Fund"],
    ["Vanguard Institutional Index Fund Group Trust", "Vanguard Institutional Index Fund Group Trust"],
    /* the regression only the PAGE found: this row is itself a welded name, so
     * removing the trailing entity left `Vanguard Fiduciary` on $70,452,841 --
     * a word no fund is named after. It is left exactly as filed. */
    ["Vanguard Fiduciary Vanguard Retirement Savings Trust Company", "Vanguard Fiduciary Vanguard Retirement Savings Trust Company"],
    /* A UNIT COUNT PUBLISHED INSIDE A FUND NAME, 2026-10-04. The shipped
     * share-count line was one NOUN short: 310 rows / 28 plans / 491,936
     * participants / $11.66B, JPMorgan Chase's own plan (300,272 ppl) and
     * thirteen Ford Motor rows among them. */
    ["BlackRock MSCI ACWI Ex-US IMI Index, 92,383,792 units", "BlackRock MSCI ACWI Ex-US IMI Index"],
    ["Blackrock Lifepath NL Ret 2055, 20,630,878 units", "Blackrock Lifepath NL Ret 2055"],
    /* AND THE DIGIT FLOOR, which is the only reason this is safe: a BARE
     * four-digit number before the noun is a target-date VINTAGE, live on nine
     * rows / $376,844,450 (HD Supply's seven-rung ladder). A `\\d{4,}` form
     * would publish all seven as `Mfo Depot Lifepath`. */
    ["Mfo Depot Lifepath 2030 Unit", "Mfo Depot Lifepath 2030 Unit"],
    ["Mfo Depot Lifepath 2045 Unit", "Mfo Depot Lifepath 2045 Unit"],
    ["Vanguard Institutional Index Trust Class K Units", "Vanguard Institutional Index Trust Class K Units"]]) {
    if (cleanFiledName(n) !== want) fail(`the filed-name cleaner now damages a control: ${JSON.stringify(n)} -> ${JSON.stringify(cleanFiledName(n))}`);
  }

  await browser.close();
  console.log("SMOKE OK — full-form, master-trust, short-form, filed-in-aggregate and both trust-held pages all render honestly");
} finally {
  server.kill();
}
