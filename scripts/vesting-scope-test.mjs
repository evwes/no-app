#!/usr/bin/env node
/* wampo — v221: THE MONEY A VESTING RULE IS FOR, THE SECOND MATCH TIER, AND
 * WHICH SAFE HARBOR. Pins the 2026-12-23 integrity-draw classes against the
 * PRODUCTION extractor (`extractPlanFeatures`) with sentences lifted verbatim
 * from the filings that were read (docs/accuracy-log.md 2026-12-25).
 *
 * WHY A TEXT FIXTURE AND NOT ONLY A PARSER-GATE SPECIMEN: NW Ohio Orthopedics
 * (341963354|001) files its notes as SCANNED pages, so production reads them
 * through OCR and `parser-gate`'s live pdftotext specimen can never see them.
 * The sentences below are the OCR text of pages 35-36, read by hand.
 *
 * Every positive case has a COUNTER-case asserting what must not move. The
 * counters were each a real failure of an earlier draft of this ship (Cadence
 * gained a false "Immediate", Nationwide Children's a ceiling read as a rate;
 * Smithbucklin's misread-head control lives in parser-gate), so each is known
 * to be able to fail.
 *
 *   node scripts/vesting-scope-test.mjs        exit 0 green, 1 on any failure
 */
import { extractPlanFeatures, vestScopePhrase, vestImmObjects } from "./lib-4i.mjs";

let failed = 0;
const check = (label, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : `\n       got  ${JSON.stringify(got)}\n       want ${JSON.stringify(want)}`}`);
};
const ff = (text, sponsor = "") => extractPlanFeatures(text, sponsor) || {};

/* ---- 1. the motivating sentences, through the production extractor ---- */
const NWO = `Employer contributions The Company has elected to make safe harbor matching contributions for the 2025 and 2024 plan years, equal to 100% of a participants’ first 3% deferred and 50% of additional deferrals up to a maximum matching contribution of 4%. The Company may also make other matching or discretionary profit sharing contributions to the Plan.
Vesting Participants are immediately vested in their contributions plus actual earnings thereon. Vesting in the Company safe harbor matching contribution portion of their accounts plus actual earnings thereon is also immediately vested. Any Company matching or profit sharing contributions made are vested based on years of continuous service. A participant is 100% vested after six years of credited service.`;
const nwo = ff(NWO, "Northwest Ohio Orthopedics And Sports Medicine, Inc.");
check("NW Ohio: the second tier is stated, bounded by the MATCH cap as filed",
  nwo.match, "100% of the first 3% of pay + 50% of additional deferrals (max match 4% of pay)");
// v224 moved this: the narrowed label now says the rest differs, and the quote
// carries the other money's own sentence (read: "Any Company matching or profit
// sharing contributions made are vested based on years of continuous service")
check("NW Ohio: 'Immediate' is narrowed to the safe-harbor match it quotes",
  nwo.vesting, "Immediate (safe harbor matching contributions); other employer contributions vest as quoted");
check("NW Ohio (v224): the quote carries the other money's schedule sentence",
  /vested based on years of continuous service/.test(nwo.vestingText || ""), true);
// v224: the VERB form and the adopting-employer schedule (Capital One, Paychex PEP)
const CAP1 = `Vesting Participant contributions and the Company’s basic safe-harbor non-elective contributions vest immediately, along with earnings on those contributions. The Company’s matching contributions plus actual earnings thereon vest after two years of service. Forfeited Accounts Excess forfeited balances are used to reduce future Company contributions.`;
check("v224 Capital One: 'X contributions vest immediately' names its money; the match's two years are quoted",
  ff(CAP1, "Capital One Financial Corporation").vesting, "Immediate (basic safe-harbor non-elective contributions); other employer contributions vest as quoted");
const PAY = `Vesting - Participants are immediately vested in their own contributions and any traditional safe harbor contributions made by their employer, plus actual earnings thereon. Other employer contributions made on behalf of participants, and earnings thereon, vest in accordance with the schedule specified in each employer’s adoption agreement.`;
check("v224 Paychex PEP: 'the schedule specified in each employer's adoption agreement' is another rule",
  ff(PAY, "Paychex Retirement Llc").vesting, "Immediate (traditional safe harbor contributions); other employer contributions vest as quoted");
// COUNTER (v224): a rule a CHANGE replaced is not another current rule (Blacksky)
const BSK = `Vesting - Participants are immediately 100% vested in their own contributions, employer matching contributions, employer nonelective contributions, and actual earnings thereon. Prior to the amendment, vesting in employer nonelective contributions was based on years of credited service, as defined in the Plan document.`;
check("v224 counter: Blacksky's pre-amendment rule adds no 'vest as quoted'",
  /vest as quoted/.test(ff(BSK).vesting || ""), false);
// COUNTER (v224): a sponsor NAMED a credit union is not a union group (Redstone)
const RFCU = `6 Redstone Federal Credit Union Employees’ Vesting Participants are vested immediately in their contributions and the Credit Union’s contributions plus actual earnings thereon. Certain union-represented employees of affiliates are excluded.`;
check("v224 counter: 'Credit Union' is a name, not a union scope", ff(RFCU, "Redstone Federal Credit Union").vesting, "Immediate");

// COUNTER: the same safe-harbor sentence with NO second scheduled source is the
// whole answer and must stay plain "Immediate"
const SH_ONLY = `Vesting Participants are immediately vested in their contributions plus actual earnings thereon. Vesting in the Company safe harbor matching contribution portion of their accounts plus actual earnings thereon is also immediately vested.`;
check("counter: safe-harbor-only plan keeps plain Immediate", ff(SH_ONLY).vesting, "Immediate");

// COUNTER: an immediate claim that ALSO names employer money generally is not
// narrowed even when another sentence states a schedule
const GENERIC = `Vesting Participants are immediately vested in their contributions and in safe harbor matching contributions and employer contributions plus actual earnings thereon. Discretionary contributions made before 2010 vested based on years of credited service.`;
check("counter: an object that also names employer money generally is never narrowed",
  ff(GENERIC).vesting, "Immediate");

const COSTCO = `(d) Vesting Participants are immediately vested in their deferral contributions and in certain other contributions as defined in the Plan document. Effective for participants employed on or after August 1, 2024, employer contributions are 100% vested and nonforfeitable. (e) Forfeitures The Plan provides that forfeited amounts are used to reduce employer contributions.`;
check("Costco: cohort-scoped 'vested and nonforfeitable' is published WITH its cohort",
  ff(COSTCO, "Costco Wholesale Corporation").vesting, "Immediate (participants employed on or after August 1, 2024)");

// COUNTER: Cadence Bank — the nonforfeitable clause belongs to EMPLOYEE money
const CADENCE = `(f) Vesting The employee deferral accounts are 100% vested and non-forfeitable at all times, and employer contributions have a one-year vesting period.`;
check("counter: Cadence's employee-money 'nonforfeitable' publishes no label",
  ff(CADENCE, "Cadence Bank").vesting || null, null);
// COUNTER: a CONDITIONED nonforfeitable claim is a schedule, not Immediate
const COND = `Vesting Employer contributions are 100% vested and nonforfeitable after three years of credited service.`;
check("counter: 'nonforfeitable after three years' is never Immediate",
  /^Immediate/.test(ff(COND).vesting || ""), false);

const CENCORA_M = `The Company contributes to the Plan for each participating employee an amount equal to 100% of the participant’s contributions up to 3% and 50% on the next 2% of the participant’s eligible contributions.`;
check("Cencora: the typographic apostrophe no longer hides the formula",
  ff(CENCORA_M, "Cencora, Inc.").match, "100% of the first 3% of pay + 50% of the next 2%");
// COUNTER: a rate that is a CEILING, and a match paid into another plan
const CEILING = `Children’s contributes an amount up to 50% of the participant’s contribution up to the first 3% of the participant’s compensation; however, the contributions that Children’s makes are deposited to a separate plan, the Nationwide Children’s Hospital, Inc. Defined Contribution Plan.`;
check("counter: 'an amount UP TO 50%' paid to a SEPARATE plan is not a formula",
  ff(CEILING).match || null, null);

const FEDEX = `The Company will match 200.0% on the first 2.0% of eligible earnings contributed and 100.0% on the next 4.0% of eligible compensation contributed on each participant’s combined pretax, catch-up, Roth, and/or Roth catch-up contributions.`;
check("FedEx: 'and 100.0% ON THE NEXT 4.0%' is a second tier",
  ff(FEDEX).match, "200% of the first 2% of pay + 100% of the next 4%");
// COUNTER: an "additional" PROFIT-SHARING rate is not a match tier
const CCRR = `The Organization matched 100 percent of the first 2 percent of eligible compensation contributed by the participant and contributed 3 percent of eligible compensation as an additional profit sharing contribution.`;
check("counter: 'contributed 3 percent … as an additional profit sharing contribution' adds no tier",
  ff(CCRR).match, "100% of the first 2% of pay");

/* ---- 2. the helpers, one case per refusal ---- */
check("scope: Omnicom's match lead-in", vestScopePhrase("Participants vest in any employer matching contributions according to the following schedule, as adopted by each participating company"), "employer matching");
check("scope: Cencora's discretionary lead-in", vestScopePhrase("The vesting of the Company’s discretionary contributions, if any, is based on a graded schedule as follows"), "discretionary");
check("scope: a generic lead-in names no specific source", vestScopePhrase("Participants become vested in Employer contributions, plus actual earnings thereon, based upon years of service as follows"), null);
check("scope: money named by what it is NOT is refused", vestScopePhrase("Employer matching and discretionary non-elective profit- sharing contributions in excess of Safe Harbor contributions are subject to a vesting schedule"), null);
const q = vestImmObjects("Participants are immediately vested in their contributions, their employer safe harbor matching contributions, and their employer safe harbor nonelective contributions plus actual earnings thereon.");
check("objects: Questec's list keeps both safe-harbor sources and drops employee money", q && q.phrase, "employer safe harbor matching and employer safe harbor nonelective");
check("objects: a generic employer object is flagged generic", (vestImmObjects("Participants are immediately vested in their contributions and the Company's matching contributions and the Company contributions.") || {}).generic, true);

console.log(failed ? `\nvesting-scope-test: ${failed} FAILED` : "\nvesting-scope-test: all green");
process.exit(failed ? 1 : 0);
