/* wampo — parser for "Schedule H, line 4i — Schedule of Assets" sections
 * extracted from Form 5500 filing PDFs (pdftotext -layout output).
 * Shared by fetch-4i.mjs (production) and local test harnesses. */

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
/* v201: the vesting QUOTE fallback asks the SHIPPED DISPLAY GUARD whether the
 * sentence it is about to store would ever reach a reader. `lib-quote.mjs`
 * imports nothing, so this cannot cycle, and the guard is pure. */
/* v203 adds `accelerationOnlyVesting`, the same guard the two display surfaces
 * use to qualify an acceleration-only quote — so the label gate and the
 * reader-facing sentence are one predicate and cannot contradict each other. */
import { vestingQuoteOk, matchQuoteOk, rateInMatchPosition, accelerationOnlyVesting, AV_TRIGGER, terminationOnlyVesting } from "./lib-quote.mjs";
import { futureEffectiveGrant, catchupMandateRefusal, planYearEnd } from "./lib-effective-date.mjs";

// Bump to invalidate previously parsed lineups.json entries and force a reparse.
export const PARSER_VERSION = 223;
/* v223: the text immediately BEFORE a percentage that marks it as an
 * auto-enrollment ESCALATION STEP or CEILING rather than the default
 * ("increased by 1 percent", "until the percentage equals 10%", "up to a
 * maximum contribution rate of 6%", "auto escalate 1%"). A bare "by" is NOT
 * enough: "compensation is reduced by 4 percent" states Fresenius's default.
 * Shared with audit-data's `autoenroll-not-default` count. */
export const AE_NOT_DEFAULT = /(?:\b(?:increas|escalat|rais)\w*[^%.]{0,30}?\bby|\bescalat\w*|\bmaximum\b[^%.]{0,30}|\bmax\.?|\bcap(?:ped)?(?: at| of)?|\buntil\b[^%.]{0,40}|\breach(?:es|ed)?|\bup to\b[^%.]{0,30}|\bnot to exceed|\bno more than|\blimit(?:ed)? (?:of|to))\s*(?:an? )?(?:additional )?$/i;

/* v207: THE QUOTE'S OWN WORDS CAN DENY WHAT THE FLAG ASSERTS, and 76 plans /
 * 175,656 readers were published that way — `afterTax: true` or `roth: true`
 * sitting one key away from `afterTaxText: "After-tax contributions are not
 * permitted by the Plan."`, rendered as "✓ Available" and, on the crawlable
 * pages, "Yes (per the filing)". The store carried its own refutation, so this
 * needed no new source: `scripts/tax-flag-contradiction.mjs` enumerates it.
 *
 * THIS IS A WITHDRAWAL, AND IT IS KEYED ON THE QUOTE THE ARMS ALREADY CHOSE,
 * not on the filing text. That is deliberate and it is what makes the blast
 * radius knowable: the arms are untouched, so no row that does not already
 * publish a flag can be affected, and the only rows that can move are ones
 * whose own displayed evidence contradicts their own displayed claim.
 *
 * NINE REFUSALS, each a shape that reached the first version of the screen and
 * is NOT a denial of the contribution type. They were found by reading all 81
 * candidates, which refuted most of that version's count — its largest member
 * was Dick's Sporting Goods, 64,943 readers, on "The Plan does not accept a
 * rollover of after-tax contributions", which denies a ROLLOVER of after-tax
 * money coming in and says nothing about whether the plan offers after-tax.
 * Two of the nine point the OPPOSITE way to the defect: a loan or note taken
 * FROM after-tax money presupposes that money exists, and a "prior to May 1,
 * 2025" prohibition since lifted may make the flag correct rather than wrong.
 *
 * CO-OCCURRENCE IS NOT GOVERNANCE, which is why the test is per CLAUSE:
 * "Participants may make after-tax contributions; loans are not permitted"
 * carries the subject and a negation and means the opposite of a denial. */
const TAX_SUBJECT = {
  afterTax: /\bafter[\s-]?tax\b|\bpost[\s-]?tax\b|\bnon-?deductible\b/i,
  /* `Roth` INSIDE `Non-Roth` IS NOT THE SUBJECT, and excluding it here rather
   * than letting the veto fire anyway is the difference between reaching the
   * right answer and reaching it for the wrong reason. BMO's clause DOES deny
   * something — non-Roth after-tax — so a subject that matches the hyphenated
   * form makes the veto report a Roth denial that the sentence never states.
   * With the lookbehind, BMO falls to `rothOnlyInNonRoth` below, which says
   * what is actually true of it: the flag is unsupported, not contradicted. */
  roth: /(?<!\bnon-?\s?)\broth\b/i,
};
const TAX_NEGATION = new RegExp([
  String.raw`\b(?:are|is|was|were)\s+not\s+(?:permitted|allowed|available|offered|accepted|made)\b`,
  /* an INTERVENING ADVERB and the PAST TENSE are the same class, and both were
   * found by diffing the screen against an independent one: "does not CURRENTLY
   * permit participants to make after-tax contributions" and "During 2025, the
   * Plan DID not permit Roth elective deferrals". `elect` is deliberately NOT
   * in the verb list — it reaches auto-enrolment language, where the negation
   * governs the EMPLOYEE's election and not the plan's terms. */
  String.raw`\b(?:does|do|did)\s+not\s+(?:\w+ly\s+)?(?:allow|permit|provide|offer|accept)\b`,
  String.raw`\bnot\s+permitted\s+to\s+make\b`,
  String.raw`\bmay\s+not\s+(?:make|elect|contribute)\b`,
  String.raw`\bcannot\s+(?:make|elect|contribute)\b`,
  String.raw`\bno\s+(?:after[\s-]?tax|roth|post[\s-]?tax)\b`,
  String.raw`\b(?:ineligible|not\s+eligible)\s+to\s+make\b`,
  String.raw`\bis\s+not\s+a\s+feature\b`,
].join("|"), "i");
/* THE GATE EARNED THESE FOUR, and it is the reason it exists: run exhaustively
 * over all 4,349 after-tax flags it refused the ship and named 41 withdrawals,
 * of which five were wrong. Each is a shape my hand enumeration could not see,
 * because it measured only the SERVED subset and these sit on superseded or
 * unserved entries — a predicate is judged over the whole population it will
 * run on, not over the rows a reader happens to see today. */
const TAX_DENIAL_REFUSALS = [
  ["rollover-only", /\broll(?:over|ing)?s?\b|\btransfers?\s+(?:of|from)\b/i],
  ["loan-or-withdrawal-source", /\bloans?\b|\bnotes?\b|\bborrow\w*\b|\bwithdrawals?\b|\bdistributions?\b|\bhardship\b/i],
  /* `employees WORKING IN` joins this list from Here North America, whose
   * denial is scoped to "employees working in the United States" — whether that
   * is effectively plan-wide is not settled by the sentence, and a withdrawal
   * must be certain. */
  ["subset-population", /\bemployees\s+of\b|\bemployees\s+\w+ing\s+(?:in|at)\b|\bhighly\s+compensated\b|\bunion\b|\bbargaining\b|\bfacility\b|\blocation\b|\bdivision\b|\bemployed\s+at\b|\beligible\s+for\s+the\b/i],
  /* AN AUDIT FINDING IS NOT A PLAN TERM. The Associated General Contractors
   * filing stores "During our audit, we noted three instances where deferral
   * and discretionary match contributions were calculated incorrectly: … one
   * participant elected for no Roth contribution from bonus check …" — the
   * `no roth` negation is one participant's own election inside a payroll
   * error, and the plan's Roth feature is not in question.
   *
   * THE CLAUSE SPLIT IS WHY THIS NEEDS BOTH HALVES OF THE VOCABULARY: the
   * colon after "calculated incorrectly:" splits the audit framing away from
   * the sentence that carries the negation, so a refusal keyed only on "we
   * noted" / "during our audit" sits in the wrong clause and the finding still
   * fires. `was noted that` and `one participant` are the tokens the DENYING
   * clause actually carries — and a single participant's own election is never
   * a statement of the plan's terms. */
  ["audit-finding", /\bwe\s+noted\b|\bduring\s+our\s+audit\b|\binstances\s+where\b|\bcalculated\s+incorrectly\b|\bin\s+error\b|\bwas\s+noted\s+that\b|\bone\s+participant\b/i],
  ["temporal-prior", /\bprior\s+to\b|\beffective\s+(?:as\s+of\s+)?\w+\s+\d{1,2},?\s+\d{4}\b|\buntil\b|\bbeginning\b/i],
  ["zero-activity", /\bthere\s+(?:were|was)\s+no\b|\bno\s+such\s+contributions\s+were\b|\bno\s+\w+\s+contributions\s+were\s+made\b/i],
  ["ambiguous-referent", /^\s*it\s+(?:is|was)\s+not\b/i],
  ["limit-not-denial", /\bnot\s+(?:permitted|allowed|eligible)\s+to\s+exceed\b|\bnot\s+(?:permitted|allowed)\s+in\s+excess\s+of\b|\bmay\s+not\s+exceed\b|\bare\s+limited\s+to\b/i],
  ["combining-restriction", /\bsame\s+plan\s+year\b|\bsimultaneous\w*\b|\bconcurrent\w*\b/i],
  ["roth-ira-not-designated", /\broth\s+ira\b/i],
  /* A LIMIT ON HOW MUCH, phrased as a cap on a combined figure. Washington Gas
   * Light (1,318 readers): "Employees may not contribute more than 50% of their
   * total base compensation in pre-tax and after-tax contributions" — the
   * negation caps a percentage and presupposes both types. */
  ["limit-more-than", /\bnot\s+(?:contribute|defer|elect|make)\s+more\s+than\b|\bnot\s+exceed\b/i],
  /* A SUBSET NAMED WITH `SUCH`, which carries no group noun for the
   * subset-population vocabulary to match: "Such employees are not eligible to
   * make pre-tax elective contributions or Roth contributions to the Plan." */
  ["subset-such", /\bsuch\s+(?:employees|participants|individuals|persons)\b/i],
];
/* TWO MORE REFUSALS THAT NEED THE FIELD, so they cannot be clause-only regexes.
 *
 * EXCEPT-FOR-THE-SUBJECT. Fellers and Labcon file "Except for Roth
 * contributions, the Plan does not allow for after-tax contributions." For the
 * AFTER-TAX arm that is a real denial and withdraws correctly; for the ROTH arm
 * the subject is carved OUT of the denial, i.e. AFFIRMED, and withdrawing it
 * would have published the opposite of the sentence. The same quote is right
 * for one arm and wrong for the other, which no clause-only test can express.
 *
 * THE NEGATION'S OBJECT IS THE OTHER TAX TYPE. Cleary Gottlieb (2,482 + 618)
 * files "...after-tax contributions if employed in a foreign jurisdiction that
 * does not permit PRE-TAX contributions..." — the negation governs a foreign
 * jurisdiction's law and its object is pre-tax, while the sentence AFFIRMS
 * after-tax. The test is span-local and subject-aware: the other type appears
 * within ~45 characters after the negation and the field's own subject does
 * NOT. That is what keeps the real target "The Plan does not permit Roth or
 * after-tax contributions" (Culver Stockton) intact — there the subject IS
 * inside the negated object. */
const TAX_OTHER_TYPE = {
  afterTax: /\bpre-?\s?tax\b|\bbefore-?\s?tax\b|\broth\b/i,
  roth: /\bpre-?\s?tax\b|\bbefore-?\s?tax\b|\bafter-?\s?tax\b|\bpost-?\s?tax\b/i,
};
const EXCEPT_FOR = {
  afterTax: /\bexcept\s+(?:for\s+)?(?:the\s+)?(?:\w+\s+){0,2}?(?:after-?\s?tax|post-?\s?tax)\b/i,
  roth: /\bexcept\s+(?:for\s+)?(?:the\s+)?(?:\w+\s+){0,2}?roth\b/i,
};
const NEG_HEAD = /\b(?:not\s+(?:permit|allow|accept|offer|provide)\w*|(?:does|do|did)\s+not\s+(?:\w+ly\s+)?(?:permit|allow|accept|offer|provide)\w*)\s+/gi;
const negatesOtherTypeOnly = (clause, field) => {
  const other = TAX_OTHER_TYPE[field], subj = TAX_SUBJECT[field];
  NEG_HEAD.lastIndex = 0;
  let sawAny = false;
  for (let m; (m = NEG_HEAD.exec(clause)); ) {
    const span = clause.slice(m.index + m[0].length, m.index + m[0].length + 45);
    sawAny = true;
    if (subj.test(span)) return false;        /* the subject IS what is denied */
    if (!other.test(span)) return false;      /* object is neither type — not this shape */
  }
  return sawAny;
};
/* the clause that denies the flag, or null. Exported so the screen that
 * enumerated this class measures the PARSER's predicate and not a copy of it —
 * one re-implementation of a shipped lookup once published 65% false findings
 * into a watched metric. */
/* A CLAUSE THAT AFFIRMS THE SUBJECT AND THEN CARVES OUT A GROUP IS AMBIGUOUS,
 * AND AMBIGUITY MUST NOT WITHDRAW. The New York Times files "Basic and
 * additional contributions may be made on a Before-Tax, After-Tax, or Roth
 * basis, provided, however, IAMAW Employees may not make contributions on an
 * After-Tax basis." — commas only, so it is ONE clause that both grants and
 * restricts, and the flag is CORRECT.
 *
 * THE TEST IS DIRECTIONAL, and that is what makes it safe: the affirmation must
 * REACH FORWARD to the subject. "No after-tax contributions may be made to the
 * Plan." also contains `may be made`, but its subject sits BEFORE the phrase and
 * nothing follows it, so that real denial is untouched — as is Uew Intermediate's
 * "The plan allows for discretionary nonelective and matching contributions …,
 * however, no after-tax employee contributions are permitted", where the
 * affirmation is about EMPLOYER money and never reaches the tax subject. */
const TAX_AFFIRM = /\bmay\s+be\s+made\b|\bmay\s+(?:make|elect|contribute|designate)\b|\bare\s+(?:allowed|permitted|eligible)\s+to\b|\bpermits\s+participants\b/gi;
const affirmsSubjectForward = (clause, subj) => {
  TAX_AFFIRM.lastIndex = 0;
  for (let m; (m = TAX_AFFIRM.exec(clause)); )
    if (subj.test(clause.slice(m.index + m[0].length, m.index + m[0].length + 70))) return true;
  return false;
};

export function taxFlagDenialClause(quote, field) {
  const subj = TAX_SUBJECT[field];
  if (!subj) throw new Error(`taxFlagDenialClause: unknown field ${field}`);
  for (const c of String(quote || "").split(/[.;:]/)) {
    if (!subj.test(c) || !TAX_NEGATION.test(c)) continue;
    if (TAX_DENIAL_REFUSALS.some(([, re]) => re.test(c))) continue;
    if (affirmsSubjectForward(c, subj)) continue;
    if (EXCEPT_FOR[field].test(c)) continue;
    if (negatesOtherTypeOnly(c, field)) continue;
    return c.trim();
  }
  return null;
}
/* AND "ROTH" INSIDE "NON-ROTH" IS NOT ROTH. BMO Financial (29,119 readers, the
 * largest member of the roth arm) files "Non-Roth after-tax contributions by
 * participants are not permitted." Arm 1 matches `\broth\b` inside `Non-Roth`
 * — the hyphen is a word boundary — and publishes designated Roth as available
 * on a sentence that denies non-Roth AFTER-TAX and says nothing whatever about
 * Roth. That flag is UNSUPPORTED rather than contradicted, which is a weaker
 * claim than the veto above makes and so gets its own test: the quote's only
 * occurrences of "roth" must ALL be inside "non-roth". A quote that says both
 * keeps its flag. */
export const rothOnlyInNonRoth = (q) =>
  /\broth\b/i.test(String(q || "")) &&
  !/\broth\b/i.test(String(q || "").replace(/\bnon-?\s?roth\b/gi, " "));
/* v138: the displayed row cap, and what it cuts. parseRows kept the largest
 * 80 rows and totalValue kept every row, so confidence judged the whole
 * schedule while the page showed a prefix of it — with no trace that
 * anything was missing. Measured on the v137 store: 386 published lineups
 * sit exactly at 80 rows; 12 plans / 481,363 participants / $27.6B have
 * >=15% of the plan in rows the site never showed (Boeing 217,061 ppl: 21%
 * = $15.5B; Goldman Sachs 61% = $7.75B; Marriott 17%; NXP 39%), and the
 * page's own coverage sentence told those readers the schedule "does not
 * itemise" the rest — it does. The cap stays (trustee statements run to
 * thousands of per-security rows) but is wider, and the cut is RECORDED:
 * `cut: {n, v}` = rows dropped and their value, so the page can say so. */
export const ROW_CAP = 120;
function cutTail(rows) {
  if (!rows || rows.length <= ROW_CAP) return null;
  let v = 0;
  for (let i = ROW_CAP; i < rows.length; i++) v += rows[i].value || 0;
  return { n: rows.length - ROW_CAP, v };
}

/* v209 — THE SPONSOR'S OWN NAME IS AN EMPLOYER-MONEY NOUN.
 *
 * Corporate furniture that identifies no particular employer, so a sponsor
 * token drawn from it would match any filing. Lifted verbatim out of
 * `parseRows`' local `GENERIC` (which now references this Set, same tokens,
 * same object) rather than retyped, because this project has paid twice for a
 * construction that was reproduced from memory instead of shared.
 */
export const SPONSOR_GENERIC = new Set(["inc", "incorporated", "corp", "corporation", "company", "companies", "llc", "llp", "ltd", "group", "holdings", "holding", "the", "and", "trust", "master", "savings", "plan", "plans", "usa"]);

/* …AND A SPONSOR NAME CAN CONTAIN AN EMPLOYEE-MONEY WORD, WHICH IS THE WHOLE
 * HAZARD OF THIS MECHANISM. `Enbridge Employee Services, Inc.` yields the
 * token `employee`, and then "immediately vested in their employee
 * contributions" would read as a statement about EMPLOYER money and publish a
 * false `Immediate` — the exact error the scope gate exists to prevent, let in
 * through the back door. *A token added to a closed vocabulary multiplies with
 * every token already in it.*
 *
 * DERIVED FROM THE LIVE SPONSOR NAMES, NOT FROM IMAGINATION. Measured over all
 * 71,484 full-form plans: 193 plans / 288,738 readers carry one of these among
 * their first three tokens, led by `employee` (65 plans / 108,543 readers),
 * `supplemental` (1 / 43,977 — Board Of Trustees Of Supplemental Income Trust
 * Fund), `employees` (39 / 40,825, e.g. Boeing Employees Credit Union, which is
 * a DIFFERENT filer from The Boeing Co.) and `workers` (22 / 35,882). The cost
 * of refusing them is that those plans cannot use this route; the cost of not
 * refusing them is a wrong answer about whose money vests.
 *
 * NOTE WHAT IS DELIBERATELY *NOT* HERE: `safe`, `harbor`, `profit`, `sharing`,
 * `discretionary`, `matching` and `nonelective` all appear in sponsor names too
 * (41 plans / 32,480 readers for `harbor` alone) and every one of them makes a
 * contribution phrase EMPLOYER money, which `employerMoney`'s own arms already
 * accept. Excluding them would cost correct answers to buy nothing.
 */
export const SPONSOR_EMPLOYEE_WORD = new Set(["employee", "employees", "participant", "participants",
  "member", "members", "voluntary", "elective", "deferral", "deferrals", "salary", "personal",
  "individual", "worker", "workers", "staff", "roth", "supplemental", "mandatory", "pretax",
  "aftertax", "rollover", "catchup"]);

/**
 * A pattern matching "<this sponsor's own name> contributions", or null when
 * the sponsor name yields no usable token.
 *
 * WHY THIS IS NEEDED AT ALL. The immediate-vesting scope gate asks whether a
 * sentence covers EMPLOYER money, and it asks with a closed list of generic
 * nouns — matching / employer / company / corporation / bank / partnership /
 * association / non-elective / profit-sharing / plan sponsor. A filer who
 * writes the employer's actual NAME satisfies none of them:
 *
 *   Boeing (209,633 readers)      "Member contributions, BOEING'S CONTRIBUTIONS,
 *                                  and earnings on those contributions are
 *                                  immediately vested."
 *   U. of Rochester (47,731)      "…their account balance, which includes
 *                                  voluntary contributions, UNIVERSITY
 *                                  CONTRIBUTIONS, and actual earnings…"
 *   Vanderbilt (21,526)           "…their contributions and the UNIVERSITY'S
 *                                  CONTRIBUTIONS plus actual earnings thereon."
 *
 * Every one of those plans vests employer money immediately, says so in one
 * sentence under a `Vesting` heading, and showed the reader nothing. The class
 * is dominated by universities, colleges, hospitals and schools, because an
 * institution's employer noun IS its institution type and the gate's list
 * holds only the commercial ones.
 *
 * It is keyed on THIS PLAN'S sponsor, which is what keeps it from being a
 * widening of the gate: "University contributions" is admitted in a filing
 * whose sponsor is a university and nowhere else. A word match, never a
 * substring — v151 paid for that rule here already, where `national` was
 * matching INTERnational.
 */
/* A sentence that does NOT state a plan-wide rule, so a sponsor name appearing
 * somewhere inside it does not say whose money vests when. Two shapes, each
 * measured on a filing that was READ:
 *
 *  TWO CLAIMS IN ONE SENTENCE — one immediate, one conditioned. The Lutheran
 *    University Association (2,110 readers) joints its two halves with
 *    "however", not "except", so the contrast vocabulary is as load-bearing
 *    here as the service vocabulary. Full case at the call site.
 *
 *  A HIRE-DATE COHORT — "Participants who were hired PRIOR TO January 1, 2019
 *    are immediately vested in the College's contributions" is TRUE and is not
 *    the plan's rule. Ithaca College (3,698 readers) states in the very next
 *    sentence that "Participants hired ON OR AFTER January 1, 2019 will be
 *    100% vested in the College's contribution AFTER COMPLETION OF AT LEAST
 *    1,000 HOURS EACH ANNIVERSARY YEAR", which after seven years is most of
 *    the staff. `hireSplitLabel` would append "(varies by hire date per the
 *    filing)" and that does not rescue it: the headline word the reader sees
 *    is still "Immediate". Measured over all 260 gains, exactly TWO carry a
 *    hire clause — Ithaca and Lutheran — and READING BOTH shows both must be
 *    refused, so this arm costs 5,808 readers of answers that would have been
 *    wrong and nothing that would have been right.
 */
export const SPONSOR_TWO_CLAIM = /\b(?:years?|months?)\s+of\s+(?:vesting |credited |continuous |eligibility )?(?:service|employment)\b|\bcomplet\w+|\banniversar\w+|\bvesting schedule\b|\bhowever\b|\bwhereas\b|\bexcept\b|\bother than\b|\bunless\b|\bprovided that\b|\bsubject to\b|\b(?:hired?|employed|enrolled)\b[^.]{0,60}?\b(?:before|after|on or after|on or before|prior to|or later|or earlier)\b/i;

/* ---- v221: WHICH MONEY A VESTING RULE IS FOR ------------------------------
 * The integrity draw of 2026-12-23 read 10 plans and found the vesting label
 * wrong on 3 the same way: the label was ONE money source's rule, published
 * unscoped under "Employer-money vesting".
 *   Omnicom      (58,233)  the PRIOR-EMPLOYER profit-sharing table; the match
 *                          vests 0/40/100 at 2/3 years
 *   Cencora      (21,967)  the DISCRETIONARY contribution table; the match is
 *                          immediately vested
 *   NW Ohio Ortho   (202)  "Immediate", quoting the SAFE-HARBOR match; other
 *                          matching / profit-sharing money vests over six years
 * Whataburger already publishes the right shape — "3-year cliff (non safe
 * harbor matching and profit-sharing contributions)" — because its quote names
 * the money. These helpers read the money a clause names so the table readers
 * and the immediate loop can say the same thing. They only ever ADD a scope or
 * a second scoped rule: a label that was true stays true, and nothing here can
 * withdraw a label or a quote. `docs/accuracy-log.md` 2026-12-25. */
export const VEST_SRC_MATCH = /\bmatch(?:ing|ed)?\b/i;
export const VEST_SRC_OTHER = /\bbonus\b|\bESOP\b|\bprofit[- ]?sharing\b|\bnon[- ]{0,2}elective\b|\bnonelective\b|\bdiscretionary\b|\bprior[- ]employer\b|\bsafe[- ]?harbor\b|\bQNECs?\b|\bQMACs?\b|\bqualified non[- ]?elective\b|\btransition(?:al)?\b|\bpredecessor\b|\bprevailing[- ]wage\b|\bage[- ]weighted\b|\bmoney purchase\b/i;
const VEST_GENERIC_ER = /\b(?:employer|company|corporation|sponsor|bank|partnership|association|organization|university|college|hospital|firm)\b/i;
const VEST_EE_ONLY = /^(?:(?:their|his or her|his|her|its|the participant['’]?s?|participant|employee|own|elective|salary|deferral|voluntary|rollover|pre-?tax|after-?tax|roth|catch-?up)\s*)+$/i;
const vestTidy = (x) => String(x)
  .replace(/^(?:\s*(?:the|their|any|all|each|his or her|his|her|its|in|of|for|such|vesting|vested)\s+)+/i, "")
  .replace(/\b(?:company|employer|plan sponsor|sponsor)['’]s\s+/gi, "")
  .replace(/(\w)-\s+(\w)/g, "$1$2")
  .replace(/\s{2,}/g, " ").trim();
/** The money a lead-in clause names — "Participants vest in PRIOR EMPLOYER
 * PROFIT SHARING contributions according to the following schedule" -> "prior
 * employer profit sharing". Null when the clause names no SPECIFIC source
 * ("Company contributions vest as follows" covers employer money generally). */
export function vestScopePhrase(lead) {
  const x = String(lead || "").replace(/\s+/g, " ").trim();
  const cands = [];
  for (const m of x.matchAll(/\b(?:in|of|for)\s+((?:[A-Za-z’'\-]+\s+){0,7}?)(?:contributions?|accounts?|portion)\b/gi)) cands.push(m[1]);
  for (const m of x.matchAll(/(?:^|[.;:]\s*)((?:[A-Za-z’'\-]+\s+){1,7}?)(?:contributions?|accounts?)(?:,? plus [^.;]{0,40}?)?\s+(?:vest|are vested|is vested|shall vest|will vest|become vested|are subject to)/gi)) cands.push(m[1]);
  /* v224: "In the event the Company MAKES A discretionary, non-elective
   * contribution …, vesting in the contribution … is based on years of
   * continuous service as follows:" (Martin Resource) names the money as the
   * object of the sponsor's verb, and the table's own "in the contribution"
   * is a bare pronoun-noun. Read last, so the two shapes above still win. */
  if (!cands.length) for (const m of x.matchAll(/\b(?:makes?|made|making|provides?)\s+(?:an?\s+|any\s+)?((?:[A-Za-z’'\-]+,?\s+){1,5}?)contributions?\b/gi)) cands.push(m[1].replace(/,/g, ""));
  for (const c of cands.reverse()) {
    const ph = vestTidy(c);
    if (!ph || ph.length > 60) continue;
    // "contributions IN EXCESS OF safe harbor contributions" names the money by
    // what it is NOT — the phrase would invert the scope
    if (/\b(?:excess|other than|except|instead|of)\b/i.test(ph)) continue;
    if (!VEST_SRC_OTHER.test(ph) && !VEST_SRC_MATCH.test(ph)) continue;
    return ph;
  }
  return null;
}
/** The OBJECT of an immediate-vesting claim, as the list of sources it names.
 * "…immediately vested in their contributions, their employer safe harbor
 * matching contributions, and their employer safe harbor nonelective
 * contributions plus actual earnings thereon" -> {phrase: "employer safe
 * harbor matching and employer safe harbor nonelective", generic: false}.
 * `generic` is true when the object also names employer money WITHOUT a source
 * ("…and the Company contributions") or the whole account — then the claim
 * covers employer money broadly and must not be narrowed. */
export function vestImmObjects(s) {
  const x = String(s || "").replace(/\s+/g, " ");
  let obj = null;
  const m1 = x.match(/(?:immediately(?: and fully| 100 ?%| fully)? vested|vested immediately|(?:100 ?%|fully) vested(?: at all times| immediately)?)\s+in\s+([^.;]{0,220})/i);
  if (m1) obj = m1[1];
  else {
    const m2 = x.match(/((?:[A-Za-z’'\-]+\s+){1,7}?(?:contributions?|accounts?))(?:,? plus[^.]{0,40}?)?\s+(?:are|is|shall be|will be)\s+(?:also\s+)?(?:always |immediately |100 ?% |fully ){1,3}vested\b/i)
      // "VESTING IN the Company safe harbor matching contribution portion of
      // their accounts … is also immediately vested" (NW Ohio Orthopedics)
      || x.match(/\bvesting in\s+([^.;]{0,170}?)\s+(?:is|are)\s+(?:also\s+)?(?:immediate(?:ly vested)?|(?:100 ?%|fully) vested)\b/i)
      /* v224: the VERB form — "Participant contributions and the Company's
       * basic safe-harbor non-elective contributions VEST IMMEDIATELY"
       * (Capital One, whose match vests after two years) */
      || x.match(/((?:[A-Za-z’'\-]+\s+){1,9}?(?:contributions?|accounts?))(?:,? (?:plus|along with)[^.]{0,40}?)?\s+vests?\s+(?:immediately|(?:100 ?%|fully)(?: and immediately)?)\b/i);
    if (m2) obj = m2[1];
  }
  if (!obj) return null;
  // a "Vesting" HEADING glued to the subject (Capital One) is not part of it
  obj = obj.replace(/^\s*[Vv]esting\s*[-–—:]?\s+(?=[A-Z])/, "");
  const except = /\b(?:except|other than|with the exception of)\b/i.test(obj);
  obj = obj.split(/\b(?:vest\w*|are|is|become|subject|after|upon|based|according|which|except|other than|with the exception|but|however|while|whereas|regardless|once|when|if|unless|until|as defined|as described)\b/i)[0];
  const items = obj.split(/,|;|\band\b|\bas well as\b|\bplus\b/i).map((y) => y.trim()).filter(Boolean)
    .filter((y) => !/^(?:actual |related |any )?(?:earnings|income|investment|gains?|losses?)/i.test(y));
  const named = [], generic = [];
  for (const it of items) {
    const ph = vestTidy(it.replace(/\s*\b(?:contributions?|accounts?|portion|sub-?accounts?)\b.*$/i, "")
      .replace(/\s+\b(?:that|which|who|made|for|under|from|by|on|in|to)\b.*$/i, "").replace(/\s*\(.*$/, ""));
    if (!ph) continue;
    if (VEST_SRC_OTHER.test(ph) || VEST_SRC_MATCH.test(ph)) { named.push(ph); continue; }
    if (VEST_EE_ONLY.test(ph)) continue;
    if (VEST_GENERIC_ER.test(ph) || /^(?:plan |entire |total )?(?:account|balance)s?$|^all\b/i.test(ph)) generic.push(ph);
  }
  if (!named.length) return null;
  const phrase = [...new Set(named)].join(" and ");
  return { phrase, generic: generic.length > 0, except };
}
/* A sentence stating a SCHEDULE for employer money: the evidence that an
 * immediate rule for one named source is not the whole answer. */
/* the cohort or effective date an immediate rule is scoped to (Costco) */
export const NF_COHORT = /\b((?:participants|employees|members)\s+(?:who\s+(?:were|are)\s+)?(?:hired|employed|first employed|rehired|enrolled)(?:\s+on\s+or)?\s+(?:after|before|prior to)\s+(?:[A-Z][a-z]+\s+\d{1,2},\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}))/i;
export const NF_EFFECTIVE = /^\s*(?:effective|beginning|as of|starting)\s+((?:[A-Z][a-z]+\s+\d{1,2},\s+)?\d{4})/i;
export const NF_ER_SUBJ = /\b(?:employer|company|corporation|sponsor|bank|matching|match|safe[- ]?harbor|non[- ]?elective|nonelective|profit[- ]?sharing|all (?:of (?:their|the) )?(?:plan )?(?:contributions|accounts)|interest in the plan|entire account|account balances?|all (?:company|employer) contributions)\b/i;
export const VEST_OTHER_SCHED = /\byears? of (?:vesting |credited |continuous )?service\b|\bafter (?:the )?(?:completion of |completing )?(?:\w{3,5}|\d) (?:full |plan |or more )?years?\b|\bvesting schedule\b|\bfollowing schedule\b|\bschedule (?:below|as follows)\b|\bgraded\b|\bcliff\b|\d{1,2} ?(?:%|percent) (?:vested )?(?:after|for each|per year|each year)\b|\bratabl[ey]\b/i;

/* ---- THE WHOLE ACCOUNT IS NOT "ALL CONTRIBUTIONS" ------------------------
 * v211. The immediate-vesting loop's employer-scope gate asks whether a
 * sentence covers EMPLOYER money, and every arm it has keys on a money NOUN:
 * "matching/employer/company … contributions", "… accounts", "safe harbor
 * contributions", "all plan accounts", "all contributions", or (v209) the
 * sponsor's own name in front of "contributions". A filer who says the
 * PARTICIPANT'S WHOLE ACCOUNT is vested satisfies none of them:
 *
 *   "Each participant shall at all times have a 100% vested interest in the
 *    BALANCE OF THEIR ACCOUNT."                        Lowe's,     289,398
 *   "Participants are fully vested in PLAN ACCOUNTS at all times."
 *                                                      Microsoft,  184,329
 *   "Participants in the Plan are at all times fully vested in THEIR ACCOUNT
 *    BALANCE, including employee contributions, prior IBM contributions …"
 *                                                      IBM,        144,897
 *   "The value of the PARTICIPANT'S ACCOUNT, including the Company's matching
 *    portion, is fully vested at all times."           ABM,         87,551
 *   "… are immediately 100 percent vested in THEIR ENTIRE ACCOUNT BALANCE."
 *                                                      U.S. Bancorp, 85,667
 *
 * `strictGate` wants the word "all" before "plan accounts"; `employerMoney`
 * and the v209 sponsor arm want the word "contributions"; `universal` wants
 * "all contributions". So all five of those plans published NOTHING — not a
 * label and not a quote, because the scope gate's `continue` runs ahead of
 * every quote fallback in that loop.
 *
 * AND THE SCOPE CLAIM IS SOUND RATHER THAN CONVENIENT: a participant's
 * ACCOUNT holds whatever the plan credits to them, employer money included,
 * so a full-vesting claim about the account covers employer money BY
 * CONSTRUCTION in a way a claim about "their contributions" never does. That
 * asymmetry is the whole reason this gate is right to refuse Charter's
 * "immediately vested in their voluntary contributions": employee money is
 * vested by law and says nothing about the employer's.
 *
 * WHICH IS WHY THE ACCOUNT NOUN ITSELF HAS TO BE UN-NARROWED, and that is the
 * one refusal reading the filings earned rather than reasoning. An auditor
 * narrows the account the same way:
 *   "… fully and immediately vested in their ELECTIVE DEFERRAL AND ROLLOVER
 *    ACCOUNTS"                                      St. Luke's Health, 750
 *   "… 100% vested in amounts credited to their MANDATORY, VOLUNTARY, AND
 *    ROLLOVER ACCOUNTS"                  Methodist Hospitals of Dallas, 17,325
 *   "The EMPLOYEE DEFERRAL ACCOUNTS are 100% vested … at all times, and
 *    employer contributions have a ONE-YEAR VESTING PERIOD."  Cadence, 7,885
 * Cadence is why the test is PER ACCOUNT MENTION rather than "no employer word
 * anywhere in the sentence": that sentence names employer money precisely to
 * say it is NOT immediately vested, so a sentence-wide employer test admits it
 * and publishes the opposite of what the filing says. Every account mention
 * must be employee-narrowed for the refusal to fire, and an employer word
 * inside the SAME narrowing window makes the mention count as un-narrowed —
 * Strata Oncology's "salary deferral, rollover, and SAFE-HARBOR accounts" is
 * employer money by statute (IRC 401(k)(12)) and must keep its answer.
 * All seventeen members of the refusal were read; sixteen are unambiguous and
 * the seventeenth (The Bridge, 489 readers, "rollover accounts AND
 * discretionary non-elective contributions") is a deliberate over-refusal,
 * because its employer money is named as a CONTRIBUTION and not as an account.
 *
 * NO TRAILING `\b` AFTER THE ALTERNATION IN WA_FULL. `%` is a non-word
 * character, so `100%` followed by a space has no boundary between them —
 * lib-quote's `AV_FULL` carries this same note, and the first cut of this
 * predicate walked into it anyway and read Lowe's "100% vested interest" as a
 * MISS, hiding the largest member of the class. */
const WA_FULL = /\b100\s?%|\b100\s+percent\b|\bone\s+hundred\s+percent\b|\bfully\b/i;
/* The claim must be UNCONDITIONAL. Without this marker "a participant is 100%
 * vested in their account after three years" matches the object test below and
 * would be read as immediate. */
const WA_ALWAYS = /\bat all times\b|\balways\b|\bimmediate(?:ly)?\b|\bat any time\b/i;
/* the vested OBJECT is the account, in either word order — "vested in Plan
 * accounts" / "vested interest in the balance of their account" forward, and
 * "the value of the participant's account … is fully vested" reversed */
const WA_FWD = /\bvested\b[^.]{0,45}?\b(?:in|interest in|of|to)\b[^.]{0,45}?\baccounts?\b/i;
const WA_REV = /\baccounts?\b[^.]{0,90}?\b(?:is|are|remain|remains|shall be|will be|be)\b[^.]{0,35}?\bvested\b/i;
const WA_EMP_NARROW = /\b(?:elective|salary\s+(?:reduction|deferral)|defer(?:ral|red)|pre-?\s?tax|after-?\s?tax|post-?\s?tax|roth|rollover|voluntary|mandatory|employee|participant'?s?\s+own|their\s+own)\b/i;
const WA_EMPLOYER_NARROW = /\b(?:employer|company|corporation|matching|match|non-?elective|nonelective|profit[- ]sharing|discretionary|plan\s+sponsor|safe[\s-]*harbor)\b/i;
/* the account narrowed by a clause AFTER it: NYU Langone (50,458) writes
 * "fully vested in their account balance FOR CONTRIBUTIONS THEY MAKE", which
 * no preceding-window test can see and which is the largest single refusal */
const WA_EMP_MAKES = /\baccounts?\b[^.]{0,25}?\b(?:for|attributable\s+to|consisting\s+of|from)\b[^.]{0,45}?\bcontributions?\s+(?:they|he|she|the\s+participant)\s+(?:make|makes|made)\b/i;
/* AND THE TWO ARMS THE DIFFERENTIAL EARNED, which is the part of this change
 * that was NOT reasoned out in advance. The first run RELABELLED four plans
 * from a true multi-year employer schedule to `Immediate` — the worst failure
 * shape there is, because it withdraws a correct answer and publishes its
 * opposite — and every one of the four was a full-vest claim scoped to the
 * PARTICIPANT'S OWN money with the word "account" appearing incidentally:
 *
 *   WAS "A participant becomes fully vested in Company contributions and
 *        related earnings upon the earlier of: (1) six years of service or
 *        (2) attainment of age 65."                     <- the plan's rule
 *   WOULD HAVE BECOME "A participant is immediately fully vested with respect
 *        to THE PORTION OF THEIR ACCOUNT ATTRIBUTABLE TO PARTICIPANT
 *        CONTRIBUTIONS and related earnings."
 *                 Legacy Funeral 1,084 / Retail Concepts 501 / LBC Houston 295
 *   WOULD HAVE BECOME "ALL PARTICIPANT CONTRIBUTIONS and earnings thereon
 *        ALLOCATED TO THE ACCOUNTS of participants under the Plan are fully
 *        vested and nonforfeitable at all times."     Morgan Lewis 5,179
 *
 * Neither is reachable by a window around the account noun: in the first the
 * narrowing is a trailing `attributable to` phrase, and in the second the
 * account is merely where the contributions were PUT. Both arms are
 * unconditional — no employer-money escape — because a sentence scoping its
 * claim to one money type is not made plan-wide by naming another type
 * elsewhere in the same window, and measured over the 1,411 narrowed plans the
 * escape would have admitted nothing these arms should let through.
 * `participant's` is deliberately NOT employee-narrowing on its own: "the value
 * of the PARTICIPANT'S ACCOUNT" (ABM, 87,551) is the whole account, and only
 * "the participant's OWN contributions" narrows it. */
/* ONE vocabulary, used by three arms, because three hand-kept copies of an
 * employee-money word list is three things to diverge — and the first cut DID
 * diverge: `rollover` without the plural let Ditsch USA through on
 * "attributable to his or her contributions (including ROLLOVERS)", over a
 * filing whose employer money vests at 20% per period of service. */
const WA_EMP_CLASS = "participant|employee|elective|voluntary|mandatory|salary(?:\\s+(?:reduction|deferral))?"
  + "|pre-?\\s?tax|after-?\\s?tax|post-?\\s?tax|roth|defer(?:ral|rals|red)|rollovers?"
  + "|(?:their|his|her|its)(?:\\s+or\\s+(?:his|her))?\\s+own";
/* and the POSSESSIVE form, which is employee money without naming a type:
 * "attributable to HIS OR HER CONTRIBUTIONS", "the portion of THEIR
 * CONTRIBUTIONS". Kept separate from the list above because it must be
 * followed by the word `contributions` to mean anything — bare "their" in
 * "their account balance" is the WHOLE account and is the commonest positive. */
const WA_EMP_POSS = "(?:the\\s+)?(?:participant'?s?|his|her|their|its)(?:\\s+or\\s+(?:his|her))?\\s+(?:own\\s+)?contributions?";
const WA_ATTRIB = new RegExp("\\b(?:attributable\\s+to|resulting\\s+from|derived\\s+from|consisting\\s+of|that\\s+represents?|representing)\\b"
  + `[^.]{0,45}?(?:\\b(?:${WA_EMP_CLASS})\\b|${WA_EMP_POSS})`, "i");
const WA_EMP_ALLOC = new RegExp(`\\b(?:${WA_EMP_CLASS})\\s+contributions?\\b`
  + "[^.]{0,70}?\\b(?:allocated|credited|contributed|deposited)\\s+to\\b[^.]{0,45}?\\baccounts?\\b", "i");
/* the account noun followed IMMEDIATELY by the money type it holds. Grant-
 * Blackford Mental Health (194) files "the participant's ACCOUNT IN SALARY
 * REDUCTION CONTRIBUTIONS are fully vested immediately", where the narrowing
 * is a bare `in` — too dangerous as a connector in the windowed arms above
 * ("vested in their accounts in the Plan"), and safe here because the type
 * word must follow the noun directly. */
const WA_ACCT_OF = new RegExp(`\\baccounts?\\s+(?:in|of|from)\\s+(?:the\\s+)?(?:${WA_EMP_CLASS})(?:\\s+\\w+){0,2}\\s+contributions?\\b`, "i");

/* A CLAIM ABOUT A SUBSET, OR ABOUT AN ACCOUNT THE SENTENCE DOES NOT NAME.
 * Also earned by reading the differential's quote moves rather than reasoned
 * out: the two-pass guard stops the arm displacing a quote where a LABEL
 * already exists, and these are the displacements on plans with no label,
 * where the arm sets both. Three were not plan-wide claims at all:
 *   "As a result, AFFECTED PARTICIPANTS immediately became 100% vested in
 *    their accounts."                                     Re/Max, 761
 *     — and the quote it displaced states the plan's REAL rule, a ratable
 *       three-year schedule on discretionary employer money for later hires.
 *   "If made, participants are always 100% vested in THESE CONTRIBUTION
 *    ACCOUNTS."                      Ageless Men's Health 721 / MTX Group 420
 *     — a demonstrative with its referent in an earlier sentence, so the
 *       sentence alone cannot say what is vested, and a quote that cannot be
 *       read on its own is not evidence.
 *   "Each participant's interest in ALL OTHER ACCOUNTS is at all times fully
 *    vested and nonforfeitable."                          Murata, 793
 *     — "all other" presupposes accounts that are NOT.
 * `eligible` is deliberately absent: "eligible participants" is how most
 * filings say "everyone the plan covers", and excluding it would cost correct
 * answers to buy nothing. */
/* NOTE ON THE SOURCE OF THIS LINE: it was first written through a Python
 * heredoc with a NON-RAW string, so every \b became a literal BACKSPACE and
 * the whole refusal matched nothing while READING as present — this record's
 * own trap, met on the one arm whose job is to stop a false label. Caught by
 * the slice probe in vesting-wholeaccount-test.mjs refusing to run, not by any
 * count: a regex carrying invisible control characters fires on nothing and
 * looks exactly like a guard. */
const WA_SUBSET = /\b(?:affected|impacted|such|these|those|certain)\s+(?:participants?|employees?|contributions?|accounts?)\b|\ball\s+other\s+accounts?\b/i;

/** True when every account the sentence names is narrowed to EMPLOYEE money. */
export function employeeScopedAccount(s) {
  const x = String(s || "");
  if (WA_EMP_MAKES.test(x) || WA_ATTRIB.test(x) || WA_EMP_ALLOC.test(x) || WA_ACCT_OF.test(x)) return true;
  let any = false;
  for (const m of x.matchAll(/\baccounts?\b/gi)) {
    any = true;
    const w = x.slice(Math.max(0, m.index - 38), m.index);
    if (!WA_EMP_NARROW.test(w) || WA_EMPLOYER_NARROW.test(w)) return false;
  }
  return any;
}

/**
 * True when `s` states that the participant's WHOLE ACCOUNT is fully vested,
 * unconditionally. A scope claim only — the caller still decides the label.
 */
export function wholeAccountVested(s) {
  const x = String(s || "");
  return WA_FULL.test(x) && WA_ALWAYS.test(x) && (WA_FWD.test(x) || WA_REV.test(x))
    && !WA_SUBSET.test(x) && !employeeScopedAccount(x);
}

/* ---- v214: A CLOSED VOCABULARY AGAINST AN OPEN CLASS ---------------------
 * THE MEASUREMENT THAT PRODUCED THIS ARM, AND WHY IT IS NOT AN EIGHTH
 * DISJUNCT. `scripts/vesting-gate-census.mjs` decomposed the 2,868 plans /
 * 5,386,454 readers whose only vesting sentences the scope gate refuses. 73%
 * of it — 1,802 plans / 3,960,684 readers — is the gate being RIGHT: the
 * sentence scopes vesting to the participant's own money, which is vested by
 * law, and half of that is plans reporting no employer contribution at all,
 * where the field is moot rather than missing. That population must not move
 * and does not.
 *
 * The remainder is one CAUSE in many SPELLINGS, and the census earned that
 * finding the hard way: THREE successive readings of its largest "gate right"
 * bucket each found real gate defects inside it, and the second reading found
 * four MORE after the first three had been reclassified —
 *   Stanford          44,011  "immediately vested in their ACCOUNTS"
 *                             (an always-word and no fullness word, so
 *                              `wholeAccountVested`'s `WA_FULL` refuses it)
 *   Cohesity + 241    209,547 "fully (100%) vested in their ACCOUNT BALANCES"
 *                             (one auditor template across 242 plans: a
 *                              fullness word and no always-word — the MIRROR
 *                              of Stanford, so the conjunction is too strong
 *                              in BOTH directions)
 *   Jones Lang LaSalle 48,832 "ALL AMOUNTS CONTRIBUTED to the Plan are
 *                              immediately 100% vested" (`universal` keys on
 *                              the literal "all contributions")
 *   Procter & Gamble  42,915  "The QNECs are immediately 100% vested"
 *                             (a QNEC is employer money BY STATUTE, IRC
 *                              401(k)(12); arm 1 spells out `non-elective`)
 *   Harvard           39,413  "100% vested in their ACCUMULATIONS"
 *   McKinsey          35,552  "CONTRIBUTIONS are 100% vested at all times"
 *                             (the auditor's bare defined term)
 *   Electrical Ind.   32,016  "a fully vested, nonforfeitable INTEREST IN his
 *                              (or her) account"
 *   Entertainment Ind. 31,362 "immediate vested and nonforfeitable RIGHTS TO
 *                              their accounts at all times"
 *   TECO Energy        5,416  "fully vested immediately in THE CONTRIBUTIONS
 *                              OF THE COMPANY" (arm 1 requires the employer
 *                              noun BEFORE the money noun — a class also has
 *                              an ORDER)
 *   MPD Inc              312  "the COMPANYS contributions" (no apostrophe)
 *
 * Every pass found another spelling. *A count keyed on a VOCABULARY measures
 * the vocabulary*, so eight more disjuncts would buy the eight filings above
 * and leave the ninth spelling for the next cycle. This arm therefore asks the
 * question the other way round, with NO noun list at all: does the sentence
 * make an UNCONDITIONAL full-or-immediate vesting claim whose OBJECT is not
 * narrowed to the participant's own money?
 *
 * IT IS A SUPERSET OF THE EXISTING GATE'S QUESTION AND A SUBSET OF ITS
 * ADMISSIONS, BY CONSTRUCTION: the caller keys it on all four existing arms
 * being FALSE (`mine(x) && !everythingBefore(x)`) and on `waPass === 1`, which
 * runs only when pass 0 settled no label. So no sentence any plan publishes
 * today can reach it.
 *
 * `employeeScopedAccount` — the SHIPPED v211 refusal — is reused rather than
 * retyped, and the object test extends it to the contribution nouns, because
 * "vested in their contributions" is the DOMINANT CORRECT refusal (the largest
 * single member of the whole bucket is Teamster-UPS, 451,730 readers, whose
 * notes describe pre-tax, after-tax, voluntary, catch-up and rollover money
 * and NO employer contribution at all) and must stay refused. */
const UV_OBJ = /\bvest\w*\b[^.]{0,45}?\b(?:in|to|of|interest\s+in|rights?\s+to|with\s+respect\s+to)\s+([^.]{0,80})/i;
/* THE FORM WORDS ARE v214's ADDITION TO THIS LIST, AND THE CENSUS FIXTURE
 * PREDICTED THEM BEFORE THIS ARM EXISTED. Its `refuse` list records TWO members
 * as "employee-money-only-FORM-WORD", logged as the only false positives of the
 * bound that it could not explain by any other cause: Arrow Financial (867)
 * "immediately vested in their 401(k) CONTRIBUTIONS" and Tampa Bay Performing
 * Arts (635) "immediately fully vested in their CATCH-UP contributions". The
 * ranked reading then produced the big one — Henry Schein (10,297), "(d)
 * Vesting Participants are immediately vested in their 401(k) Contributions
 * plus actual earnings thereon", which `IMMED` matches, so it would have
 * published a FALSE `Immediate` over an elective-deferral sentence. A 401(k)
 * contribution IS the participant's deferral; the gate exists for exactly this
 * sentence. *A count keyed on a VOCABULARY measures the vocabulary* — and the
 * vocabulary that was missing is the one the FORM uses rather than the one
 * prose uses.
 *   It does not cost the plans that list a deferral type BESIDE employer money:
 * Schwan's (11,139) files "their 401(k), rollover, safe harbor matching,
 * voluntary matching, merger accounts, and discretionary contributions" and
 * keeps its answer, because `UV_OBJ_EMPLOYER` is tested FIRST and a sentence
 * naming both pots is a claim about both. */
const UV_OBJ_EMPLOYEE = /\b(?:their|his|her|participant'?s?|employees?'?)\s+(?:own\s+)?(?:\w+\s+){0,2}contributions?\b|\b(?:elective|deferral|deferrals|salary|pre-?\s?tax|after-?\s?tax|post-?\s?tax|roth|rollover|rollovers|voluntary|mandatory|individual|personal|employee|participant)\b|\b401\s?\(?k\)?\b|\b403\s?\(?b\)?\b|\b457\s?\(?[bf]\)?\b|\bcatch-?\s?up\b/i;
/* THE PLURAL AND THE APOSTROPHE-LESS POSSESSIVE ARE PART OF THIS LIST, and the
 * gate test is what found that out: Conservation International (675) files
 * "vested immediately in their contributions and THE PLAN SPONSORS
 * CONTRIBUTIONS", and `\bsponsor\b` cannot match "Sponsors" because the
 * trailing `s` eats the word boundary. The same defeat applies to Medical
 * Mutual of Ohio's "the COMPANYS contributions" and MPD Inc's "the Companys
 * contributions" — the missing-apostrophe class this arm exists to reach — and
 * to Apple Central's (5,887) "Safe harbor and discretionary MATCHES are 100 %
 * vested immediately", where the money noun is the plural of `match`.
 * *A class also has a NUMBER*, and this list is the fourth place in this file
 * where that has cost a correct answer. `companie` is spelled separately
 * because the plural of `company` is not `companys`. */
const UV_OBJ_EMPLOYER = /\b(?:employer|company|companie|corporation|matching|match|non-?elective|nonelective|profit[- ]sharing|discretionary|safe[\s-]*harbor|QNEC|QMAC|sponsor)(?:s|es|'s|s'|’s|s’)?\b/i;
/* …and the OBJECT IS THE ACCOUNT, which is a POSITIVE identification of
 * employer money and not merely the absence of an employee one. v211's own
 * argument, and it is sound rather than convenient: a participant's ACCOUNT
 * holds whatever the plan credits to them, employer money included, so a
 * full-vesting claim about the account covers employer money BY CONSTRUCTION
 * in a way a claim about "their contributions" never does. That asymmetry is
 * the whole reason the gate is right to refuse "immediately vested in their
 * voluntary contributions". Every employee-NARROWED account is already refused
 * above by the shipped `employeeScopedAccount`, so what reaches here is the
 * un-narrowed account.
 *   THE CONTROL IS WHAT FOUND THIS. The first cut asked `wholeAccountVested`
 * for this disjunct and Stanford (44,011) — the arm's own largest motivating
 * case — came back `employerNamed: false`, because that predicate REQUIRES the
 * fullness word this arm exists to stop requiring. *A control that cannot fail
 * is decorative*; this one failed by name on the member the brief names first. */
const UV_OBJ_ACCT = /\baccounts?\b/i;
/* UNCONDITIONAL, and this is the pair of words `wholeAccountVested` requires
 * TOGETHER. `WA_FULL && WA_ALWAYS` is why Stanford and the 242-plan Cohesity
 * template are both refused, and the conjunction was earned for a real reason
 * — lib-4i's own note says that without the always-word "a participant is 100%
 * vested in their account AFTER THREE YEARS" reads as immediate. So the
 * disjunction here is paid for by a DIRECT unconditionality test instead: the
 * refusals below veto a service condition, an entry/age/event trigger, a
 * schedule, a carve-out and a cohort, which is what the always-word was
 * standing in for. */
const UV_UNCOND = /\b(?:100\s?%|100\s+percent|one\s+hundred\s+percent|fully|full)\b[^.]{0,40}?\bvest|\bvest\w*\s+(?:100\s?%|100\s+percent)|\b(?:immediate(?:ly)?|always|at all times)\b[^.]{0,45}?\bvest|\bvest\w*\b[^.]{0,45}?\b(?:at all times|immediate(?:ly)?|always)\b/i;
/* FOUR REFUSALS EARNED BY READING MEMBERS OF A SEEDED DRAW, not by imagining
 * what could go wrong — the first draw of 25 was 21/25 by plans and only 47%
 * BY READERS, because one 10,478-reader member was a false positive, so they
 * are priced rather than guessed.
 *  CONTRACT — Community Foundation of Northwest Indiana (10,478, the single
 *    largest false positive): "The individual owner of the contract is fully
 *    vested in the contract or account." That is the 403(b) REGULATORY
 *    CRITERIA quoted out of the regulation, not this plan's rule. The PLURAL
 *    is load-bearing: OCLC (1,007) files the same class as "The individual
 *    OWNERS of the CONTRACTS are fully vested in the contracts and/or
 *    accounts", which the first cut of this refusal missed — *a fix for one
 *    phrasing of a class is not a fix for the class*, met inside one cycle on
 *    the one arm whose job is to stop a false label.
 *  FORFEIT — a forfeiture sentence stating that a vesting condition EXISTS is
 *    the strongest possible evidence against an immediate reading: Rolls-Royce
 *    (992) files "Participants that terminate employment PRIOR TO BEING FULLY
 *    VESTED in the annual discretionary 3% contributions, FORFEIT this portion
 *    of their account." Mercy University (2,381) is the other direction, "As
 *    contributions are fully vested, there are no forfeitures in the Plan" — a
 *    forfeiture-ACCOUNTING sentence, which `vRank` already demotes in the
 *    selection, the parser agreeing it is weak evidence.
 *  OCR_LADDER — TakeCare Insurance (196) carries a REAL Years/Percent ladder
 *    whose OCR mangled every anchor ("years ofservice", "Vestins", "t00%"), so
 *    neither the service arm nor a percent arm reaches it. Keyed on the
 *    digits-and-percent DENSITY rather than on any spelling, because the
 *    spellings are what the OCR destroyed. *A service test keyed on a
 *    correctly spelled unit is defeated by the filings' own typos.*
 *  WOUND_UP — the plan has wound up, so "participants became fully vested" is
 *    its own HISTORY and not its rule. FOUR of the second draw's eight false
 *    positives were this, including its largest (McDermott, 11,425, "All
 *    terminated employees … were fully vested in their account balances at the
 *    Closing Date"). Anchored on the PAST PARTICIPLE beside the vest word and
 *    never on the mere presence of a date, because present-tense "are fully
 *    vested" IS the class itself and must survive. */
const UV_CONTRACT_BOILER = /\bindividual\s+owners?\s+of\s+the\s+contracts?\b|\blegally\s+enforceable\s+against\s+the\s+insurer\b/i;
/* THE "BEFORE FULL VESTING" ARM IS v214's, AND IT WAS EARNED BY READING THE
 * SECOND-LARGEST MEMBER OF THE RANKED DRAW. The census's version read only
 * "prior to", and Brown University (12,566) files
 *   "employment terminates BEFORE THE DATE OF FULL VESTING, the contracts or
 *    certificates issued to the University for a participant are returned to
 *    the Plan Sponsor and amended to provide for a transfer of ownership in the
 *    VESTED AMOUNT of the account, if any, to the participant"
 * — a forfeiture-and-transfer MECHANIC whose every clause presupposes that a
 * vesting schedule exists, and whose "date of full vesting" is what made
 * `UV_UNCOND` fire. *A fix for one phrasing of a class is not a fix for the
 * class*, and here the phrasing is one preposition. (This is also the filing
 * the v209 comment twenty lines up already names as auditor boilerplate that
 * must not become a quote; it is the same sentence reaching the gate from the
 * other side.) */
const UV_FORFEIT = /\bno\s+forfeitures?\b|\bthere\s+(?:are|were)\s+no\s+forfeit|\b(?:prior\s+to|before)\s+(?:the\s+(?:date\s+of\s+)?)?(?:being\s+|becoming\s+)?(?:\w+\s+){0,2}vest\w*|\bforfeit\w*\b[^.]{0,40}?\bnon-?vest|\bnon-?vest\w*\b[^.]{0,40}?\bforfeit|\b(?:not|never)\s+(?:\w+\s+){0,2}vest(?:ed)?\b/i;
/* A DISTRIBUTION RULE IS NOT A VESTING RULE, and the phrase that defeats every
 * structural test is "the VESTED VALUE of his account" — a NOUN PHRASE naming
 * whatever happens to be vested, not a claim that anything is. Princeton
 * (15,468) files
 *   "Withdrawals and Distributions If the employment of any participant is
 *    terminated, or if such employee retires or resigns, the participant is
 *    ENTITLED TO RECEIVE THE FULL VESTED VALUE of his account."
 * and `UV_UNCOND`'s `full … vest` arm reads it as a full-vesting claim.
 *
 * A COPULA REQUIREMENT WOULD BE THE OBVIOUS FIX AND IS WRONG BY MEASUREMENT:
 * the arm's third-largest correct member is attributive in exactly the same
 * way — the Electrical Industry plan (32,016) files "Each participant HAS A
 * FULLY VESTED, nonforfeitable INTEREST IN his (or her) account", and Lowe's
 * v211 fixture is "a 100% VESTED INTEREST IN the balance of their account". So
 * the discriminator is not the grammar of the vest phrase but the verb that
 * GOVERNS it: a payment or distribution verb means the sentence is about when
 * money moves, which is a different question from when it is earned.
 *
 * Princeton is also the case that shows why a LABEL cannot be taken from the
 * best sentence a filing offers: its OTHER selected sentence, "Participants are
 * fully vested in the Plan when they begin making contributions", is a true
 * immediate claim — and `vestSentences` is SORTED, so which one the loop
 * reaches first is not this arm's choice. *Blocking a wrong ANSWER must never
 * suppress the honest EVIDENCE*, and the converse: admitting the wrong sentence
 * costs the right one its turn. */
const UV_DISTRIB = /\b(?:entitled\s+to\s+(?:receive|a\s+distribution)|shall\s+(?:receive|be\s+paid)|will\s+(?:receive|be\s+paid)|may\s+receive|receives?|paid|payable|distribut\w+)\b[^.]{0,40}?\b(?:full\s+|fully\s+|100\s?%\s*)?vested\b/i;

/* ---- FOUR REFUSALS FROM THE RANKED READING OF THE arm's OWN OUTPUT -------
 * These were found by printing the arm's largest members and reading them, not
 * by screening, and the first of the four is the only member read anywhere in
 * this pass that would have produced a FALSE LABEL at scale.
 *
 * SCHEDULE — CommonSpirit Health (41,166) files
 *   "Vesting Mergers and acquisitions have resulted in A VARIETY OF VESTING
 *    SCHEDULES, RANGING FROM 100% fully vested immediately TO A THREE- TO
 *    SIX-YEAR GRADED SCHEDULE."
 * `IMMED` matches "fully vested immediately" inside it, and `IMMED` is enough
 * on its own at the end of the loop — so admitting this sentence at the gate
 * publishes `Immediate` for a plan that says in the same breath that its
 * schedules RANGE up to six-year graded. **`SPONSOR_TWO_CLAIM` does not catch
 * it, and the reason is one character:** that predicate carries
 * `\bvesting schedule\b` and this filing writes SCHEDULES, so the trailing
 * `\b` fails on the plural. *A fix for one phrasing of a class is not a fix
 * for the class* — and the class also has a NUMBER.
 *   The honest reading of this plan is the one the store already has: no label
 * and the sentence as evidence that the answer VARIES, which is v212's
 * quote-keep class and is what the census fixture pinned it as.
 *
 * HARDSHIP — Carnegie Mellon (19,279 + 6,411 on two plans) files, inside a
 * sentence about who may take a HARDSHIP WITHDRAWAL, "(b) employees who meet
 * all of the following: ARE FULLY VESTED; are 59½ years of age or older; and
 * have a condition of hardship as outlined in the Plan document." Being fully
 * vested is an ELIGIBILITY CRITERION there, not a claim that anyone is. The
 * loop's own `offTopic` test already treats `\bhardship` as not-about-vesting
 * for the QUOTE, so refusing it here is this file agreeing with itself rather
 * than a new judgment — and it has to be refused HERE because `offTopic` gates
 * only the end-of-loop quote write, never the label.
 *
 * DEMONSTRATIVE — Griffon Corporation (6,332): "The participants are fully
 * vested in THESE FUNDS at all times." v211 already refused this exact shape
 * and wrote down why — "a demonstrative with its referent in an earlier
 * sentence, so the sentence alone cannot say what is vested, and a quote that
 * cannot be read on its own is not evidence" — but its `WA_SUBSET` noun list
 * is participants / employees / contributions / accounts and the word here is
 * FUNDS. `WA_SUBSET` is NOT widened: it is v211's shipped predicate and
 * touching it would move labels on plans that publish today. *A guard right
 * for one arm is not a widening of its neighbour.*
 *
 * OWN — Nomura Securities (4,997): "Participants are fully vested at all times
 * in CONTRIBUTIONS MADE ON THEIR OWN BEHALF." The possessive follows the money
 * noun instead of preceding it, so `UV_OBJ_EMPLOYEE`'s windowed arm cannot see
 * it — the positional blindness `UV_OBJ` has by construction, arriving on the
 * employee side this time. `their own` is already an employee-money marker in
 * `WA_EMP_CLASS`, so this is the shipped vocabulary applied where it belongs. */
/* ---- TWO MORE, AND THE FIRST ONE IS A FINDING ABOUT A SHIPPED PREDICATE ---
 * PLAN_TERM — IBEW Local 5 (3,525) files "PLAN TERMINATION If the Plan WAS TO
 * BE TERMINATED, all participants WOULD BECOME fully vested in their
 * retirement benefits." That is the §411(d)(3) counterfactual, which this
 * record condemns in terms, and THREE separate guards miss it:
 *   `terminationOnlyVesting` returns FALSE, because its own past-tense
 *     EXEMPTION (`TV_PAST`) fires on the SUBJUNCTIVE "was to be terminated" and
 *     so switches the refusal off. *A refusal's own exemption can neutralise
 *     it*, and the exemption is right for what it was written for — a plan that
 *     HAS wound up is stating its history — but "was to be terminated" is a
 *     hypothetical, not a history. Measured, not reasoned: the predicate was
 *     called on the sentence.
 *   `UV_WOUND_UP` misses it by THREE CHARACTERS — its window is 45 and the gap
 *     from "was" to "vested" here is 52.
 *   the loop's own `planTermCond` misses it because its arms want "the plan
 *     WAS TERMINATED" adjacent, and this filing writes "was TO BE terminated".
 * So the arm carries its own test, keyed on the PLAN ending rather than on
 * tense or on an adjacency, and `termination of employment` — the ordinary
 * vesting trigger — cannot match it. This is NOT a fix to `lib-quote`: the
 * display qualifier shipped today and changing `TV_PAST` would move its
 * population, which is a different ship. Recorded there for whoever takes it.
 *
 * OCR WELD — FirstBank Holding (4,377) selects
 *   "stock in the ESOP account to cash and transfer this cash to the 401(k)
 *    savings arrangement por7on of the Plan in ac- Par7cipants become fully
 *    vested in discre7onary contribu- cordance with the par7cipant's
 *    investment direc7ons."
 * Two newspaper columns welded mid-word, and `vestingQuoteOk` ACCEPTS it — so
 * this is a quote-quality defect in the oracle as well, noted and not fixed
 * here. The signature is a DIGIT SUBSTITUTED FOR THE "ti" LIGATURE, which is a
 * property of the filing's text layer and makes every sentence in it
 * unreliable. Keyed on that rather than on the weld, because the weld has no
 * reliable spelling. The arm that does it is `UV_GLYPH`, below — this entry's
 * own first cut was `[a-z]7[a-z]`, and the second seeded draw produced a
 * filing that writes `te1mination`, so the digit is not a constant either; the
 * `7`-only version was REPLACED rather than kept beside the general one.
 *   IT MUST NOT BE KEYED ON THE *SPACE* SUBSTITUTION, which is the same damage
 * with a different glyph: Yale (26,186) reads "Ves ng A par cipant is
 * immediately vested in 100 percent of their contribu ons, the university core
 * and matching contribu ons" — damaged identically, perfectly readable, and
 * CORRECT. *A witness that a row is DAMAGED is not a witness to WHICH SIDE the
 * damage is on.* */
/* THE LIGATURE-DROP SPELLING IS A DEDICATED DISJUNCT, found in the WITHHELD
 * bucket rather than the absent one. Invisible Technologies (321) files "In the
 * event of plan TERMINA ON, par cipants will become 100 percent vested in their
 * accounts" — the PDF dropped every "ti", so `plan\s+termination` cannot match
 * and neither can the loop's own `planTermCond`. It CANNOT be handled by
 * `UV_GLYPH`, which keys on a SUBSTITUTED character: this damage substitutes a
 * SPACE, and the Yale control forbids refusing on that, because Yale's "Ves ng
 * A par cipant is immediately vested in … the university core and matching
 * contribu ons" is damaged identically and CORRECT. So the phrase is spelled
 * both ways, and its blast radius is the phrase. */
const UV_PLAN_TERM = /\bplan\s+termina(?:t\w*|\s*on\b)|\bpartial\s+(?:plan\s+)?termina(?:t\w*|\s*on\b)|\btermina(?:tion|\s*on)\s+of\s+the\s+plan\b|\bthe\s+plan\s+(?:is|was|were|be|being|should\s+be|shall\s+be|would\s+be)\s+(?:to\s+be\s+)?terminat\w+|\bterminat\w+\s+the\s+plan\b|\bplan['’]s\s+terminat/i;
/* ---- THREE FROM THE SEEDED DRAW, which is the half of the reading that
 * estimates a RATE rather than bounding the harm. *RANK to pick what to READ;
 * draw RANDOMLY to estimate a RATE* — and these three are small filings that
 * the ranked reading could not have shown me.
 *
 * NOT_VESTED — "a participant who is NOT FULLY VESTED in the Plan" (Novation,
 *   8) and "Participant accounts that are NOT FULLY VESTED at the time of
 *   termination may result in forfeitures" (Honolulu Community Action, 378).
 *   Both are FORFEITURE sentences, so `UV_FORFEIT` is the right home — and its
 *   existing arms want the single word `nonvested`, where these write the
 *   NEGATION AS TWO WORDS. *A class also has a SPACE*, recorded eleven times
 *   in this project and met again. A sentence that contemplates a participant
 *   who is not fully vested is the strongest available evidence that a vesting
 *   condition exists.
 *
 * HOURS — Bradford Preparatory School (198) files "Participants are one
 *   hundred percent vested AFTER 1,000 HOURS OF CREDITED SERVICE." A service
 *   condition, and `SPONSOR_TWO_CLAIM`'s service arm is spelled
 *   `(?:years?|months?)\s+of\s+…service`, so an HOURS threshold passes
 *   straight through it. lib-quote's `TV_OTHER_CONTENT` already carries
 *   `hours of service`, so the vocabulary existed in the repo and not in the
 *   predicate this arm consults. *A fix for one phrasing of a class is not a
 *   fix for the class* — and the class also has a UNIT.
 *
 * AUDIT — NuWay Alliance (293) files "As all participant's accounts are fully
 *   vested, MANAGEMENT CONCLUDED THAT NO ADJUSTMENT TO THE ACCOMPANYING
 *   FINANCIAL STATEMENTS was required." The embedded claim is true, and the
 *   sentence is an auditor's MATERIALITY conclusion rather than a description
 *   of the plan — its captured object is "the accompanying financial
 *   statements was required", which is the object test telling on itself. */
/* ONE ARM FOR BOTH SPELLINGS OF THE SERVICE CONDITION, rather than two with
 * the second dead. The second draw produced Otterbein University (1,261),
 * "A participant is 100 percent vested AFTER 3 OF CREDITED SERVICE" — a
 * three-year cliff whose word "years" the PDF text layer DROPPED, so neither
 * `SPONSOR_TWO_CLAIM`'s `(?:years?|months?)\s+of\s+…service` nor an hours
 * threshold can see it. Keying on the SERVICE MEASURE's own name reaches both
 * it and Bradford's hours, so they are one condition: *a condition unreachable
 * by construction reads as a guard and is dead code*, and an hours-only arm
 * beside this one would be exactly that. */
/* THE MODIFIER IS GENERALISED, and that is a THIRD spelling of this same class
 * found by reading the withheld half: Trustmark (1,251 + 1,206) files
 * "Participants become 100 percent vested in the remainder of their account
 * balances GRADUATED OVER SIX YEARS OF PLAN SERVICE" — and
 * `SPONSOR_TWO_CLAIM`'s service arm spells its modifier
 * `(vesting |credited |continuous |eligibility )?`, so "years of PLAN service"
 * matches none of the four and the whole sentence reads as unconditional. A
 * sentence that measures anything in YEARS OF <anything> SERVICE is stating a
 * service condition whatever the adjective is. */
const UV_SERVICE = /\byears?\s+of\s+(?:\w+\s+){0,2}service\b|\b(?:credited|vesting|continuous|eligibility)\s+service\b|\bhours\s+of\s+(?:credited\s+|vesting\s+|continuous\s+|eligibility\s+)?(?:service|employment)\b|\bservice\s+(?:requirement|condition)\b/i;
const UV_AUDIT_BOILER = /\baccompanying\s+financial\s+statements\b|\bmanagement\s+(?:has\s+)?conclude[ds]?\b/i;
/* ---- A BROKEN FONT ENCODING MAKES EVERY WORD IN THE SENTENCE UNRELIABLE,
 * AND TWO OF THE SECOND DRAW'S FOUR DEFECTS ARE EMPLOYEE-MONEY CLAIMS LET
 * THROUGH BY ONE GLYPH — which is the precise harm this gate exists to
 * prevent. G & G Organization (394) and LECS (358) both file
 *   "ParƟicipants are immediately vested in their elecƟive contribuƟions
 *    plus earnings thereon."
 * — "their ELECTIVE CONTRIBUTIONS", the textbook correct refusal, and
 * `UV_OBJ_EMPLOYEE` cannot read either word because the font mapped the "ti"
 * ligature to U+019F. A plan whose text layer does this has no sentence this
 * arm can trust.
 *   TWO SUBSTITUTION ALPHABETS, BOTH MEASURED, AND THE SECOND OF THEM REPLACES
 * THE `7`-ONLY ARM WRITTEN AN HOUR EARLIER: FirstBank wrote `por7on`, and Jack
 * Schmitt Family of Dealerships (228) writes "In the event of Plan TE1MINATION
 * … each respective PA1TICIPANT's account … will become fully vested" — the
 * §411(d)(3) counterfactual, whose plan-termination word `UV_PLAN_TERM`
 * cannot match for the same reason. *A fix for one phrasing of a class is not a
 * fix for the class*, and here the phrasing is one digit.
 *   IT MUST NOT MATCH TYPOGRAPHIC PUNCTUATION. A naive "non-ASCII between two
 * letters" test fires on `Company’s`, `Organization’s` and
 * `Laboratory’s` — the apostrophe that the arm's CORRECT members are full
 * of, including Argonne and Purdue in this very draw. So the letter class is
 * Latin Extended-A/B, where the substituted glyphs live, and nothing else. */
const UV_GLYPH = /[A-Za-z][0-9Ā-ɏ][A-Za-z]/;
const UV_SCHEDULE = /\bgrad(?:ed|uat\w+)\b|\bvesting\s+schedules\b|\brang(?:ing|e)\s+(?:from|of)\b|\bvar(?:y|ies|iety|ious)\b|\bratably\b|\bcliff\b/i;
const UV_HARDSHIP = /\bhardship\b|\b59\s?(?:½|1\/2)\b/i;
/* THESE TWO ARE THE SOLE PROTECTION FOR *NO* PLAN IN THE HALF THAT SHIPS, and
 * that is measured rather than assumed — `vesting-arm-conditions.mjs` prices
 * every condition of this predicate over the live population every run, and
 * reports `UV_DEMONSTRATIVE` blocking 2 sentences always beside
 * `SPONSOR_TWO_CLAIM` and `UV_AUDIT_BOILER` blocking 1 always beside
 * `UV_PLAN_TERM`. They are KEPT rather than deleted because each is
 * load-bearing for the OTHER half of this predicate — Griffon's "these funds"
 * and NuWay's materiality conclusion are both `employerNamed: false`, which the
 * gate refuses anyway, so deleting them would silently re-open two defects that
 * were READ the moment anyone ships that half. *A 0 in leave-one-out can be a
 * property of today's data rather than of the construction* — and here it is a
 * property of which half consumes the predicate, which is a third thing again.
 * The other fifteen conditions are each the sole protection for at least one
 * plan in the shipping half. */
const UV_DEMONSTRATIVE = /\b(?:these|those|such|the\s+foregoing)\s+(?:\w+\s+){0,1}(?:funds?|amounts?|monies|moneys|sources?|types?|accounts?|contributions?)\b/i;
const UV_OWN = /\b(?:their|his|her|its)(?:\s+or\s+(?:his|her))?\s+own\b/i;
const UV_WOUND_UP = /\b(?:became|were|was|has\s+been|have\s+been|had\s+been|remains?|remained)\b[^.]{0,45}?\bvest\w+|\bvest\w+[^.]{0,30}?\b(?:at\s+the\s+)?closing\s+date\b|\bplan['’]s\s+termination\b|\bceased\s+contributions\b|\bplan\s+is\s+frozen\b|\bno\s+impact\s+to\s+the\s+operations\b/i;
const uvOcrLadder = (s) => ((s.match(/\b\d{1,3}\s?(?:%|percent)/gi) || []).length >= 3)
  || /\bvest\w*\s+percenta/i.test(s) || /\byears?\s*of\s*vest/i.test(s);

/**
 * The scope gate's question asked without a noun vocabulary: `s` makes an
 * unconditional full-or-immediate vesting claim whose object is NOT narrowed
 * to the participant's own money.
 *
 * Returns `null` when the sentence does not qualify, otherwise
 * `{ obj, employerNamed }` — `employerNamed` true when the object POSITIVELY
 * names employer money or the un-narrowed whole account, false when it merely
 * FAILS the employee test. The caller must treat those differently: *when a
 * class is a semantic judgment, do not screen for the ABSENCE of the good
 * case; require the PRESENCE of the bad one*, and an object that merely lacks
 * an employee word is exactly such an absence.
 */
export function unnarrowedFullVesting(s) {
  const x = String(s || "");
  if (!UV_UNCOND.test(x)) return null;
  if (SPONSOR_TWO_CLAIM.test(x)) return null;        // two claims, or a service condition
  if (employeeScopedAccount(x)) return null;         // the SHIPPED v211 refusal
  if (AV_TRIGGER.test(x)) return null;               // an acceleration trigger is not a schedule
  /* …and the §411(d)(3) PLAN-TERMINATION counterfactual, asked through the
   * predicate that SHIPPED on the display side today rather than through a
   * second vocabulary — the same reuse v203 made of `accelerationOnlyVesting`,
   * and for the same reason: a second list here is a second thing to drift. It
   * is strictly stronger than the census's own `isTerm`, which had no
   * terminating-PERSON arm and no past-tense arm. */
  if (terminationOnlyVesting(x)) return null;
  if (UV_CONTRACT_BOILER.test(x)) return null;
  if (UV_FORFEIT.test(x)) return null;
  if (UV_DISTRIB.test(x)) return null;
  if (uvOcrLadder(x)) return null;
  if (UV_WOUND_UP.test(x)) return null;
  if (UV_SCHEDULE.test(x)) return null;
  if (UV_HARDSHIP.test(x)) return null;
  if (UV_PLAN_TERM.test(x)) return null;
  if (UV_GLYPH.test(x)) return null;
  if (UV_SERVICE.test(x)) return null;
  if (UV_AUDIT_BOILER.test(x)) return null;
  const m = x.match(UV_OBJ);
  if (!m) return null;
  const obj = m[1];
  if (UV_DEMONSTRATIVE.test(obj)) return null;
  if (UV_OWN.test(obj)) return null;
  if (!UV_OBJ_EMPLOYER.test(obj) && UV_OBJ_EMPLOYEE.test(obj)) return null;
  return { obj, employerNamed: UV_OBJ_EMPLOYER.test(obj) || UV_OBJ_ACCT.test(obj) };
}

/* ---- v215: THE EMPLOYER IS NAMED BY ITS ROLE, AND THE GATE'S NOUN LIST IS AN
 * ENUMERATION OF SIX ROLES ---------------------------------------------------
 *
 * THE MEASUREMENT. `scripts/vesting-gated-read.mjs` dumps the 2,401 plans /
 * 4,729,690 readers whose only vesting sentences the scope gate refuses, and a
 * seeded draw of 40 put EIGHT of them on one shape:
 *   "Participants are vested immediately in their contributions and the
 *    ORGANIZATION'S CONTRIBUTIONS plus actual earnings thereon."
 * — an unambiguous employer-money immediate-vesting statement, refused because
 * `employerMoney`'s first arm enumerates `matching|employer|company|
 * corporation|bank|partnership|association|non-elective|profit-sharing|plan
 * sponsor|sponsor` and the auditor wrote `Organization`. *A fix for one
 * phrasing of a class is not a fix for the class*, and the class also has a
 * ROLE NOUN: an audited note names the plan sponsor as the Organization, the
 * Firm, the Hospital, the Agency, the University, the College, the School, the
 * Laboratory, the Museum, the Credit Union. `sponsorMoneyRe` cannot reach them
 * either — it wants the sponsor's own NAME in the sentence, and these say the
 * role instead.
 *
 * THE VOCABULARY IS ENUMERATED FROM THE DATA, NOT FROM IMAGINATION. Every
 * possessive noun phrase sitting beside `contributions` in a gated candidate
 * was tallied (44 distinct), and the list below is exactly those with a
 * SOLE-REACH plan in that population — eleven more were written down first and
 * dropped at 0 plans each (`district`, `church`, `authority`, `library`,
 * `clinic`, `practice`, `cooperative`, plus the four the shipped arm already
 * carries), because *a condition unreachable on the data reads as a guard and
 * is dead code*.
 *
 * FIVE CANDIDATE POSSESSORS WERE READ AND REFUSED, and the refusals are the
 * part worth keeping:
 *   `union`   — all five members are CREDIT UNIONS, where the Credit Union IS
 *               the employer. A bare `union` token would also read "the
 *               Union's contributions" in a Taft-Hartley plan, where the money
 *               comes from signatory EMPLOYERS and the union is not the
 *               sponsor. `credit union` is the measured case; the general one
 *               is a different claim. 4,173 readers, all kept by the narrower
 *               token.
 *   `plan`    — "Vesting in the PLAN'S contribution is based on years of
 *               service" means the employer's money in all three members, but
 *               "the Plan's contributions" can equally name the total
 *               contributions MADE TO the plan, which includes the
 *               participant's own. 3 plans / 1,323 readers, refused.
 *   `management`, `administrator`, `house` — one plan each (858, 463, 745
 *               readers). Every one is the SPONSOR'S OWN NAME wearing a role
 *               word ("MidPen Management's Contributions", "Unity House's
 *               discretionary contribution"), so the general repair for them is
 *               `sponsorMoneyRe`'s `IMMED` gating and not a noun. Refused;
 *               2,066 readers, below any floor.
 *
 * AND TWO WHOLE ARMS WERE BUILT, MEASURED AT 54,862 READERS AND REFUSED ON
 * THIS PROJECT'S OWN RECORD. A `QNEC|QMAC` arm (3 plans / 43,506, Procter &
 * Gamble's "The QNECs are immediately 100% vested to the employees") and a
 * `prevailing wage contributions` arm (9 plans / 11,356) both name employer
 * money by statute — and v214's entry already records the harm: Day &
 * Zimmermann's notes say "employer matching and profit sharing contributions
 * vest GRADUALLY OVER A FIVE-YEAR PERIOD" and an arm firing on its QNEC and
 * prevailing-wage sentence published `Immediate`. A QNEC is a CORRECTIVE pot
 * and prevailing-wage money is a DAVIS-BACON pot; neither is the plan's general
 * employer money, so "this pot vests immediately" says nothing about the match.
 * Safe-harbor money — which the shipped arm does accept — is the opposite case:
 * under IRC 401(k)(12) it IS the plan's employer money and is 100% vested by
 * statute. *Co-occurrence of employer money and a vesting claim is not
 * governance of the employer money the reader is asking about.*
 *
 * Returns `{ kind }` or null. A SCOPE claim only: it says the sentence names
 * employer money, never that the claim is immediate — the caller's `IMMED`
 * test and the nine guards between the gate and the label branch decide that,
 * which is why this arm licenses no label of its own.
 */
const EE_ENTITY = "organi[sz]ation|firm|agency|hospital|universit(?:y|ies)|colleges?|school|academy|institutes?|institution|foundation|museum|laborator(?:y|ies)|system|cent(?:er|re)|group|society|club|conservatory|council|credit\\s+union|compan(?:y|ies)";
/* `s?['’]s?` and not `(?:'s|’s|s'|s’)`: the plural possessive is written
 * `the Companies' contributions` and `the Colleges' contributions`, and an
 * enumeration keyed on the four singular/plural spellings read 0 plans for
 * `companies` while the data carries eleven. *A fix for one phrasing of a
 * class is not a fix for the class*, and the class also has an APOSTROPHE. */
const EE_POSS = new RegExp(`\\b(?:${EE_ENTITY})s?['’]s?\\s+(?:[a-z\\-]+\\s+){0,3}contributions?`, "i");
/* THE `universal` ARM'S THREE SPELLING GAPS, each with its own sole-reach
 * member, because its positive test is the literal `all (of the )?contributions`
 * and the filings put a word in the middle or move the phrase to the subject:
 *   MOD  "100% vested in ALL PLAN CONTRIBUTIONS once they are made"
 *                                      Columbia University, 32,861
 *   SUBJ "ALL PLAN CONTRIBUTIONS and benefits derived therefrom ARE immediately
 *         fully VESTED"                George Washington University, 14,802
 *   PFX  "ALL PARTICIPANTS are 100% vested in all contributions and related
 *         earnings credited to their accounts" — here the positive arm DOES
 *         match and the employee-narrowing VETO fires on `all participant`,
 *         a PREFIX of `all participants are`. *A token keyed on a concept picks
 *         up everything that shares its shape*, and this one costs the plan its
 *         whole answer.                 Worthington Enterprises, 4,209
 *   AMT  "ALL AMOUNTS CONTRIBUTED to the Plan are immediately 100% vested"
 *                                       Jones Lang LaSalle, 48,832 */
const EE_ALL_MOD = /\bvest\w*(?:\s+[a-z]+){0,3}\s+in\s+all\s+(?:(?:plan|sources?\s+of|types?\s+of|forms?\s+of|such)\s+contributions?\b|contributions?\s+(?:types?|sources?)\b|contribution\s+(?:types?|sources?)\b|amounts?\s+contributed\b)/i;
const EE_ALL_SUBJ = /\ball\s+(?:plan\s+)?contributions?(?:\s+and\s+[^.]{0,40}?)?\s+(?:are|is|were|was)\b[^.]{0,30}?\bvested\b/i;
/* `All AMOUNTS CONTRIBUTED to the Plan are immediately 100% vested` is a FOURTH
 * spelling and not a case of the SUBJECT arm above — Jones Lang LaSalle (48,832)
 * failed that arm because `to the Plan` sits between the subject and the verb,
 * and the obvious repair (letting any 40 characters intervene) would also admit
 * "all contributions MADE BY PARTICIPANTS are fully vested", which is employee
 * money. *A fix for one phrasing of a class is not a fix for the class*, and
 * the class also has a PREPOSITIONAL PHRASE — so this is its own tight arm
 * rather than a loosening of its neighbour. */
const EE_ALL_AMT = /\ball\s+amounts?\s+contributed\s+(?:to\s+the\s+plan\s+)?(?:are|is|were|was)\b[^.]{0,40}?\bvested\b/i;
/* THE PREFIX ARM IS THE TIGHT ONE, AND THE GENERAL ONE WAS BUILT, MEASURED AND
 * REFUSED. The obvious repair is "`universal`'s positive arm matched and its
 * employee veto fired for a reason that is only a PREFIX" — i.e. the veto fired
 * and a narrowing-word-plus-MONEY-NOUN test does not. It was written, and over
 * all 24,266 cached filings the money-noun test is reachable on **0
 * sentences** while the prefix reading reaches 87, so the safety condition
 * could not be shown load-bearing at all: *a condition unreachable on the data
 * reads as a guard and is dead code*, and without it the arm reduces to "the
 * veto fired", which is far wider than the defect. Worse, READING those 87
 * shows the arm's dominant population is not the defect it was written for —
 * most are plan WIND-DOWNS ("all benefit accruals ceased, ALL PARTICIPANTS
 * BECAME FULLY VESTED in their accounts, and ALL CONTRIBUTIONS ceased"), which
 * the `UV_WOUND_UP` label guard would catch but whose sentences would still
 * become quotes. *A count keyed on a condition measures the condition.*
 * So the arm requires the un-narrowed phrase to be the OBJECT OF THE VESTING
 * CLAIM with `all participants` as the subject, which is exactly the shape that
 * trips the prefix: 14 sentences over the whole corpus, every one read, every
 * one a real un-narrowed claim, and the wind-downs refused because they say
 * `vested in their accounts` and `became` rather than `are`. ~13 plans /
 * ~20,000 readers, below the reader floor on its own and carried because it is
 * one line inside a ship already justified. */
const EE_ALL_PFX = /\ball participants?\s+(?:are|were)\b[^.]{0,60}?\bvested\s+in\s+all\s+contributions?\b/i;
/* THE SPONSOR'S OWN INITIALISM, which needs no vocabulary at all and is the
 * most general form of this cause: `WPAHS's contributions` where the sponsor is
 * West Penn Allegheny Health System. A bare ALL-CAPS-possessive shape test
 * would also read `EE's contributions` (EE = employee) and reaches 15 plans; it
 * is narrowed to an IDENTITY test — the letters must be the initials of this
 * plan's own sponsor name — which refuses 7 of the 15 and leaves 8, all read.
 * *Require the PRESENCE of the good case, not the absence of the bad one.* */
const EE_ACRO = /\b([A-Z]{2,8})(?:'s|’s)\s+(?:[a-z\-]+\s+){0,3}contributions?/g;
const EE_STOP = /\b(?:of|and|the|for|a|at|in|dba|d\/b\/a|inc|llc|llp|lp|pc|sc|co|corp|incorporated)\b/gi;
const eeInitials = (name) => String(name || "").toUpperCase().replace(/[^A-Z ]/g, " ")
  .split(/\s+/).filter(Boolean).map((w) => w[0]).join("");
export function employerEntityMoney(s, sponsorName = "") {
  const x = String(s || "");
  if (EE_POSS.test(x)) return { kind: "poss" };
  if (EE_ALL_MOD.test(x)) return { kind: "all-mod" };
  if (EE_ALL_SUBJ.test(x)) return { kind: "all-subj" };
  if (EE_ALL_AMT.test(x)) return { kind: "all-amt" };
  if (EE_ALL_PFX.test(x)) return { kind: "all-prefix" };
  if (sponsorName) {
    const a = eeInitials(sponsorName), b = eeInitials(String(sponsorName).replace(EE_STOP, " "));
    for (const m of x.matchAll(EE_ACRO))
      if ((a && a.includes(m[1])) || (b && b.includes(m[1]))) return { kind: "acronym" };
  }
  return null;
}

/* ---- v212's NARROWING HANDLE, AND WHAT IT IS NOT ------------------------
 * `match-arm-diff.mjs` narrows a differential on a NAMED EXPORTED ARM and
 * asserts the baseline does not export it, which is what makes an excluded set
 * genuinely excluded. v212 is a CONTROL-FLOW change — the
 * `remainderGraded || carveOut` guard stops throwing the sentence away — so it
 * introduces no new predicate to name, and the real narrowing is a question
 * about the SHIPPED SELECTION and the SHIPPED GATE:
 *
 *     ∃ s ∈ vestSentences(text) : gate(s).passes ∧ ¬ gate(s).strictGate
 *
 * which supersets the trigger by dropping the `(remainderGraded || carveOut)`
 * conjunct. That cannot be asked here, because the selection and the gate live
 * inside `extractPlanFeatures` and are reachable only through
 * `lib-vestslice.mjs`, which imports THIS file. So
 * `scripts/vesting-quotekeep-narrow.mjs` computes that exact cache with the
 * slice, and this export is the harness's required handle plus the TOKEN
 * prefilter the narrow pass uses.
 *
 * IT IS A SOUND SUPERSET AND IT IS DELIBERATELY NEAR-TRIVIAL, which is stated
 * rather than disguised: every arm of the scope gate requires one of
 * `contribution`, `account` or `match` in the sentence (arm 1 and the sponsor
 * arm want the word "contributions"; arm 2 wants "accounts" or the phrase
 * "company match"; the safe-harbor arm wants "contributions"; `universal`
 * wants "contributions"; `wholeAccountVested` wants "account"), and the
 * selection itself requires a vest stem. Stated as TOKENS, not phrases,
 * because `clean()` and the whitespace flatten only DELETE characters and
 * INSERT spaces — so a token in a selected sentence is a contiguous run in the
 * raw filing while a PHRASE need not be. Both token classes are asserted
 * necessary by the narrow pass's own controls, the way v211's prefilter was;
 * an arm that cannot fail is decorative, and this one's job is only to be a
 * superset that cannot wrongly exclude. */
export function vestingQuoteKeepTokens(text) {
  const x = String(text || "");
  return /\bvest/i.test(x) && /contribution|account|match/i.test(x);
}

export function sponsorMoneyRe(sponsorName) {
  const tk = String(sponsorName || "").toLowerCase().split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !SPONSOR_GENERIC.has(w) && !SPONSOR_EMPLOYEE_WORD.has(w))
    .slice(0, 3);
  if (!tk.length) return null;
  return new RegExp(tk.map((w) => `\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:'s|s'|\u2019s|s\u2019)?(?:\\s+\\w+){0,3}\\s+contributions?`).join("|"), "i");
}

// form/statement vocabulary that must never appear as a fund NAME in a
// confident lineup. Shared by the audit (flags HIGH) and the merge (demotes
// stored entries whose PDFs can no longer be re-fetched — S3-withdrawn
// filings otherwise keep junk parses from old parser versions forever).
export const JUNK_NAME_RE = /subtract li[nm]e|add lines? \d|net income \(loss\)|\(e\.?g\.?[,.]|total (additions|deductions)\b|\(specify\)|type of contract|disbursed from|to pay benefits\b|[sce]{8,}|employe{1,2}r? identification|identification number|name of plan sponsor|^plan name\b|^\W*ranging from\b|schedule\s+h\b|\bform\s+\$?5?500\b/i;

const TYPE_PATTERNS = [
  [/self[- ]directed brokerage|brokerage ?link|brokeragelink|\bSDBA\b|self[- ]directed\b|^brokerage accounts?$/i, "SDBA"],
  [/publicly[- ]traded stock/i, "Stock"],
  // named trusts intervene: "Interest in Eaton Savings Trust Master Trust"
  [/interest in .{0,40}\bmaster trust\b/i, "Master trust interest"],
  [/collective trust|common\/collective|common collective|collective investment trust|commingled/i, "Collective trust"],
  [/mutual fund|registered investment/i, "Mutual fund"],
  /* v147: "Exchange Traded Fund" was not a type phrase. Ouraring and five
   * more small plans on one template file "b | Vanguard Total Stock Market
   * ETF | Exchange Traded Fund | 3,715,032"; once v146 stripped the footnote
   * letter the phrase became the DESCRIPTION, read as a fund name, won every
   * row, and 28 ETFs merged into one statement row — six confident menus
   * lost in run #381. */
  [/exchange[- ]traded funds?/i, "Exchange-traded fund"],
  [/pooled separate/i, "Pooled separate account"],
  [/common stock|company stock|employer securit/i, "Company stock"],
  [/interest[- ]bearing cash|short[- ]term investment|money market/i, "Cash / short-term"],
  [/participant loans?|loans to participants|participant notes/i, "Participant loans"],
  [/government securit|u\.?s\.? treasur/i, "Government securities"],
  [/corporate debt|corporate bond/i, "Corporate debt"],
  [/guaranteed investment|synthetic|wrapper/i, "Stable value / GIC"],
  [/separately managed|separate account/i, "Separate account"],
];

export function classify(text) {
  for (const [re, label] of TYPE_PATTERNS) if (re.test(text)) return label;
  return "";
}

// "plan name|plan sponsor's name": recordkeeper attachments repeat a
// "Plan Name X ... EIN: .." heading on EVERY page; valueless, it glued
// onto each page's first fund via nameBuf, and dropping the assembled row
// (v49) lost one REAL fund per page — 754 small-plan menus fell out of
// confidence. Skipping the heading LINE keeps the funds clean instead.
/* v139: a VALUELESS line built entirely from the 4i column caption's words —
 * "(a) (b) Identity of issue, borrower, lessor, or similar party (c)
 * Description of investment including maturity date, rate of interest,
 * collateral, par, or maturity value (d) Cost (e) Current value" — however
 * it wrapped and wherever it starts. Anchored both ends: a holding named
 * "Value Fund" is not all caption words. */
const HEADER_FRAG_LINE = /^(?:\(?[a-e]\)|description|of investment|investment|identity|of issue|issuer?|borrower|lessor|or|similar|party|including|maturity|date|rate|of|interest|collateral|par|value|cost|current|fair|shares|units|number|no\.|security|name|and|in|dollars|[\s,()$*:\-–—/])+$/i;
/* v142: the same caption, KERNED. Hill Brothers' filing prints the caption as
 * "De scription   Curre nt" / "of Inve stm e nt   Cost   Value"; neither line
 * is all caption WORDS, so v139's whole-line rule let them into the name
 * buffer and the first holding published as "De scription Curre nt of Inve
 * stm e nt Cost Value JOHN HANCOCK …" at 17% of the plan — the v141 verdict's
 * one new junk row. When a valueless line is fragmented (two or more 1-2
 * letter tokens in a row), compare it with every space removed. */
const HEADER_FRAG_DESPACED = /^(?:[a-e]|description|ofinvestment|investment|identity|ofissue|issuer?|borrower|lessor|or|similar|party|including|maturity|date|rate|of|interest|collateral|par|value|cost|current|fair|shares|units|number|no)+$/;
const KERNED = /(?:\b[A-Za-z]{1,2} ){2,}/;
/* v223: A FUND NAMED "Total …" IS NOT A TOTAL. `^total` dropped FedEx's
 * `Total Intl Bond Ix Institl` $26,819,894 (a name cell with no house word in
 * front), Anchor Glass's and CPI Card's the same way (2026-12-25 integrity
 * draw; <=49 menus / 494,558 readers by corpus count). The exception names a
 * MARKET or ASSET-CLASS word followed by a fund-shape word, so `Total
 * investments`, `Total mutual funds` and `Total stock funds` stay totals. */
const TOTAL_FUND = /^total\s+(?:intl|international|world|bond|stock|stk|market|mkt|return)\s+(?:bond|bd|stock|stk|market|mkt|index|idx|ix|fund|fd)\b/i;
const SKIP_ROW = new RegExp("^(total(?!\\s+(?:intl|international|world|bond|stock|stk|market|mkt|return)\\s+(?:bond|bd|stock|stk|market|mkt|index|idx|ix|fund|fd)\\b)|subtotal|grand total|schedule|page \\d|form 5500|ein[: ]|employer\\s*[i|!1l]\\.?\\s*d\\.?\\b|employer\\s*ind?entification|employer id|employer i\\.?d\\.?\\s*#|(?:plan )?sponsor id\\b|employer no\\.?\\b|plan ?id\\b|plan ?#|plan no\\.?\\b|sponsor name|name of plan sponsor|plan name\\b|plan sponsor'?s name\\b|plan number|as of|see accompanying|\\(thousands|identity of issue|description of investment|rate of|maturity|cost\\b|current value|sales\\b|purchases\\b|dividends\\b|assets in.transit|investments? at fair value|dividend income|other income|administrative fees|" +
  // the 4i column heading wraps across up to four lines; only its first line
  // ("(c) Description of investment") was covered, so the continuation
  // "including maturity date, rate of" had no value, survived as a name
  // fragment, and glued onto the FIRST holding row (R.H. White shipped
  // "including maturity date, rate of American Funds Europacific GR R6")
  "including maturity date|interest, collateral|collateral, par)|" +
  /* v165: THE SEC FORM 11-K COVER PAGE IS NOT A SCHEDULE OF ASSETS. A plan
   * that also files an 11-K attaches the whole annual report, cover included,
   * and the cover's own numbers become values: "Washington, D.C." takes the
   * SEC's ZIP as a $20,549 holding and "Commission file number 000-" takes the
   * file number. Measured across published lineups: 20 rows / 13 plans /
   * 302,810 participants, Publix (225,961) among them, and for BOTH Bunge
   * North America plans they are two of the three rows shown. Same family as
   * the ZIP+4 rows v132 removed from Delta's menu, a different page of the
   * same filing. Values are small, so no coverage metric ever moved. */
  /* v224 (lineup C): A TRUSTEE'S INCOME STATEMENT IS NOT A SCHEDULE OF
   * ASSETS. Delta's DC master trust prints a Schedule H Part II income block
   * under every account, and `NET GAIN(LOSS) ON SALE OF ASSETS` (a valueless
   * caption) welded onto `AGGREGATE PROCEEDS`; the ten accounts' lines summed
   * into one $7,817,951,750 "holding" (line 2b(4)(A) is sale PROCEEDS, not an
   * asset), served to 32,437 readers. Every phrase is a Part II caption and
   * none opens a fund's name. */
  "aggregate proceeds|aggregate carrying amount|net gain\\s*\\(?\\s*loss\\s*\\)?\\s*on sale|received or receivable from|net investment gain\\s*\\(\\s*loss|" +
  "washington,? ?d\\.? ?c\\.?|commission file (?:number|no)|securities and exchange commission|annual report pursuant to section|pursuant to section 15\\(d\\)|" +
  /* v193: THE FORM 5500 COVER PAGE IS NOT A SCHEDULE OF ASSETS EITHER — the
   * exact sibling of the 11-K block above, one form along. When no readable
   * 4i attachment anchors the region, the parser seeds off the form itself
   * and the cover's own figures become values: the plan-year boxes give
   * "and ending 12/31/" a value of 2,024 (2,024,000 under a thousands
   * marker), "Effective date of plan 01/29/" takes the year beside it, and
   * the DocuSign margin stamp's trailing hex digits parse as a holding.
   * NBCUniversal's 11,612 participants are shown a nine-row "menu" that is a
   * 96.9% master-trust pointer plus eight pieces of the form.
   *
   * Measured whole-store before the change, against the SHIPPED vocabulary
   * below rather than the draft that sized the item: 58 rows in 36 PUBLISHED
   * lineups / 168,079 participants / $68,257,186 — PNC Financial (79,485),
   * Eastman Chemical (15,910), Vestis (14,063), NBCUniversal (11,612). Every
   * one of the 58 was read; not one names a fund. (The queue carried 41 / 31
   * / 165,425 / $43,729,586 — a class size travels with its predicate.)
   *
   * Vocabulary, and why each phrase is safe as an unanchored LINE test:
   * none can occur inside a holding's name. `docusign envelope id` is the
   * stamp and deliberately NOT the bare word — `DOCUSIGN INC` is a real
   * equity holding in this store and must keep publishing. `and ending` is
   * ANCHORED, because a prose line may end a sentence with it; the cover's
   * own box always starts the line. `for calendar plan year` catches the
   * SAME line from the other column: NBCU's row is named from the
   * description cell (`and ending 12/31/`) while the identity cell reads
   * `For calendar plan year 2024 or fiscal plan year beginning`, so the one
   * line needs two spellings and neither is redundant. */
  "this form is required to be filed|department of the treasury|internal revenue service|employee benefits security|public inspection|annual report identification|pension benefit guaranty|for calendar plan year|fiscal plan year beginning|^and ending\\b|effective date of plan|three[- ]digit|6057\\s*\\(?[b6]\\)?\\s*(?:and|&)\\s*6058|docusign envelope id|" +
  /* v193: SCHEDULE H LINE 4a — THE DELINQUENT-CONTRIBUTIONS TABLE IS A
   * COMPLIANCE SCHEDULE, NOT A MENU. The DOL's own supplemental schedule of
   * "participant contributions transferred late to the plan" is a grid of
   * checkboxes and dollar amounts, and its cells parse as holdings:
   * `Corrected Outside VFCP Correction in VFCP ☑`, `Plan Corrected VFCP in
   * VFCP 51 Check Here if Late`, `Amount Date Date Withheld Withheld
   * Remitted`, `5 days delinquent`.
   *
   * Measured whole-store before the change, against the SHIPPED vocabulary
   * below: 120 rows in 111 PUBLISHED
   * lineups / 166,688 participants / $21,468,075 — Rollins (18,304), Ingles
   * Markets (18,050), Hospital Housekeeping (16,153), GPM Investments
   * (13,504). All 96 distinct names were read and not one is a fund. The
   * largest is 5.3% of its own menu, so no dominance guard can ever see it.
   *
   * The discriminator is the compliance vocabulary itself, which cannot
   * appear in a fund name: the programme's initialism, its statutory
   * exemption, the schedule's column captions, and the late-remittance
   * language the auditor uses beside it. */
  "\\bvfcp\\b|voluntary fiduciary correction|\\bpte\\s*2002\\s*-?\\s*51\\b|contributions transferred late|check here if late|corrected outside|amount withheld|date remitted|\\bwithheld\\b|\\bdays delinquent\\b|" +
  /* FOOTNOTE REFERENCES, not holdings. L3Harris's master trust carries the
   * line "NOTE: TRANSACTIONS ARE BASED ON THE 2023-12-31 VALUE …" alongside a
   * figure, and it parsed as a $14.19 BILLION holding — which pushed the
   * trust's sum to $29.98B against $16.23B of real assets, ratio 1.848, so
   * the whole 80-fund menu was rejected as not confident. Two plans holding
   * $16.4B showed no lineup because of one footnote.
   *
   * The vocabulary has to be narrow, because "Note" is also a SECURITY type:
   * "Note 0.500% due 01/15/2028" is a real debt holding and there are stored
   * rows of exactly that shape. So this matches only a colon straight after
   * the word ("NOTE:"), or a numbered note followed by PROSE ("Note 9:
   * Related Party…", "Note 7. Exempt Party-in-Interest…"). A rate-and-due
   * date never matches either arm. */
  "notes?\\s*:|notes?\\s+\\d{1,2}\\s*[:.]\\s*[a-z]|" +
  // financial-statement lines that are not 4i holdings
  /* v168: `appreciat|depreciat` WAS UNANCHORED AND DELETED A REAL FUND FAMILY.
   * This alternation sits AFTER the group that `^(` opened closes (at
   * `collateral, par)`), so every arm here is a SUBSTRING test on the whole
   * line. That is right for `benefits paid` and `level 1`, and catastrophic
   * for `appreciat`: every row naming a fund with "Appreciation" in it was
   * dropped — as a holding AND as a buffered name — and T. ROWE PRICE CAPITAL
   * APPRECIATION is one of the largest funds in the country. Measured on the
   * published store: **55 rows out of 1,721,905 contain "appreciat"**, which
   * is the filter's footprint, not the market's.
   * Found by bisecting why Northeast Georgia Health System (14,038 ppl)
   * publishes `T. Rowe Price` at $479,484,734 = 57% of its menu: the orphan
   * description line `T. Rowe Price Capital Appreciation I` never reached the
   * name buffer, so the v132 gap rule had nothing to attach and the row fell
   * back to the firm. The statement lines this arm exists for all say "net"
   * first ("Net appreciation in fair value of investments", "Net
   * (depreciation) appreciation"), so requiring that word keeps them and
   * frees the fund names. `realized|unrealized` already cover the rest. */
  // "investments?,? at (fair|contract) value" must tolerate the comma/dash
  // spellings — 631 confident lineups carried "Investments, at fair value"
  // statement rows (up to 97% of the shown sum) because only the bare
  // space-separated form was covered
  /* v194: `beginning of year|end of year` allowed NO `the` and no `period`, so
   * `End of the year`, `Beginning of the year`, `End of period` and `Beginning
   * of period` were outside this vocabulary BY CONSTRUCTION. Seven published
   * rows of 1,719,942, and the old spellings match ZERO of them, so the
   * widening is strictly additive — but one of the seven is The McClatchy
   * Company's `End of the year` at **$592,952,331 = 87.4%** of a 24-row menu,
   * under `audit-dominant-row`'s 90% floor, and another is what COST Pedulla
   * Excavating its whole 27-row menu at v193: removing two junk rows moved the
   * real region's ratio 0.805 -> 0.784, its score -0.0495 -> -0.0959, and this
   * two-row caption region — untouched at -0.0628 — overtook it. A missing
   * `the` in an anchored list, for the sixth recorded time.
   *
   * `loan repayments?` WAS ADDED HERE IN v194 AND IS REVERTED IN v195, and the
   * reason is worth more than the arm was. SKIP_ROW is anchored `^`, and this
   * family WRAPS:
   *
   *     Loan Repayments are
   *     included:            240,932
   *
   * so the arm skipped the FIRST line, cleared `nameBuf`, and left the
   * continuation to name the row. The row never went away — it just stopped
   * saying what it was. 23 published rows / 23 plans / 33,695 participants went
   * from `Loan Repayments are included:` to **`included`**, and one to **`Yes`**
   * (Keysight's carries $4,160,976). v194's own verdict recorded the class as
   * `21 -> 0` and PASSED, because the count asked for the PHRASE the arm
   * removes: **a check keyed on the vocabulary of the rule it checks cannot see
   * a row that survived with that vocabulary stripped out.** The sibling of "a
   * check must not reuse the THRESHOLD of the rule it checks".
   *
   * A row whose value is the plan's loan balance must be TYPED and not dropped
   * (v181), so the treatment is display-side: `isLoanAnswerRow` in
   * lib-disclose types it "Participant loans", suppressing ticker and fee while
   * the value stays in the denominator. Reverting here restores the
   * self-describing name the reader sees beside that label. */
  "(net assets|benefits paid|investment (income|gain|loss)|(participation|interest) in (the )?net (income|loss)|net income \\(?loss\\)?|net income (of|from)\\b|interest and dividends|realized|unrealized|net\\s*\\(?\\s*(?:appreciation|depreciation)|(?:^|net )transfers?\\b|transfers? (?:in|out|to|from|of|between)\\b|contributions?\\b|deemed distribut|administrative expense|(?:beginning|end) of (?:the )?(?:year|period)|financial statements|indirect compensation|reconcil|adjustment|level [123]\\b|liabilit|receivable|payable|expenses\\b|distribution|net (increase|decrease|change)|due (to|from)|notes? (to|receivable)|similar party|description of investment|current value|investments?,?\\s*[—–-]?\\s*at (fair|contract) value)|" +
  // form-page boilerplate: a filing with NO 4i attachment can still seed a
  // region from the Schedule H checkbox line, and the parser then reads phone
  // numbers and zip codes off address/signature pages as \"values\" (Aramark)
  // v114: the same family as the FEIN and street-address rows fixed in v76 —
  // a nine-digit identifier printed in a schedule's own page header parses as
  // a holding worth nine hundred million. Lucas Horsfall's attachment heads
  // every page "Tax Number: 954659692" and the region came to 68x plan assets.
  "(mailing address|include room|city or town|telephone|preparer|acknowledg|benefit payments?\\b|tax (?:number|id(?:entification)?(?: number)?)\\s*:|,\\s*[A-Za-z]{2}\\s+\\d{5}(-\\d{4})?\\s*$)", "i");

// "December 31, 2024" style heading lines — the year parses as a value otherwise
const DATE_LINE = /(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?(\s+(19|20)\d\d)?(\s+and)?\s*$/i;
/* v169: a refused statement caption that STOPS MID-PHRASE. The caption breaks
 * at whatever point the column is wide enough for, and the observed break
 * points are all dangling prepositions: "…Net appreciation in fair value of"
 * ↵ "investments 1,183,858 1,470,493" (UPS) and "Net Appreciation
 * (Depreciation) in" ↵ "Fair Value of Investments $ 821,363" (Christian
 * Retirement Services) are the SAME caption cut in two different places. So
 * the test is the dangling preposition, not the phrase before it. A caption
 * that carries its own noun is untouched here — that line is already refused
 * whole by SKIP_ROW, and it is the valueless ones that leak. */
const STMT_WRAP_TAIL = /\b(?:net\s*\(?\s*(?:appreciation|depreciation)|realized|unrealized)\b[^\n]{0,60}\b(?:in|of|from|on)(?:\s+the)?\s*:?\s*$/i;

/* ---------------------------------------------------------------------------
 * TRACE — why this is in the library and not in a throwaway script.
 *
 * The standing rule is to instrument before believing a cause, and it has
 * earned itself repeatedly: on 2026-09-02/03 the cause reasoned from the
 * layout was wrong four times running, and the cause printed from this loop's
 * actual state was right every time. But each of those investigations was done
 * by copying lib-4i.mjs to /tmp, injecting a console.log, and importing the
 * copy — four hand-patches in two days, each one a chance to instrument a
 * DIFFERENT file from the one production runs.
 *
 * So the hooks live here, off by default and costing one boolean test:
 *
 *   WAMPO_TRACE=rows    name resolution per row: nameBuf, the two columns,
 *                       the joined identity, the cleaned description, which
 *                       side won and why
 *   WAMPO_TRACE=cands   every region candidate with its score and penalties
 *   WAMPO_TRACE=all     both
 *   WAMPO_TRACE_MATCH=  only emit rows whose value or name contains this
 *                       (a bare number matches the value exactly)
 *
 * Example — the v103 diagnosis, which took a hand-patch, is now:
 *   WAMPO_TRACE=rows WAMPO_TRACE_MATCH=2585344 node scripts/trace-filing.mjs <ack>
 */
/* The two shapes a PUBLISHED holding must never have, exported so that the
 * parser, the run-time audit and the standalone audits all count the same
 * thing. They did not: three copies of this vocabulary drifted apart and the
 * same store reported 45 fabricated lineups by one definition and 206 by
 * another, which is a measurement of the query rather than the data. One
 * definition, three consumers.
 *
 *   GENERIC_TYPE_NAME  a name that is ONLY an investment type. Never a fund;
 *                      when several rows share one, they have merged.
 *   NOT_FUND_SHAPED    a statement line item or aggregate. Legitimate for a
 *                      filing to report, never legitimate as a plan's whole
 *                      published lineup.
 */
export const GENERIC_TYPE_NAME = /^(?:total )?(?:registered investment compan(?:y|ies)|(?:common[\/ ]?)?collective (?:investment )?trust(?: fund| portfolio)?|collective trust fund|mutual funds?|common (?:and preferred )?stocks?|corporate stocks?|pooled separate accounts?|separate accounts?|guaranteed (?:investment|interest) contracts?|group annuity contracts?)$/i;
/* v137: the same vocabulary with its nouns in the PLURAL. `Collective
 * investment trusts`, `Common/collective trust funds`, `Common collective
 * trusts` are type labels exactly as their singulars are — but they walked
 * past every consumer of GENERIC_TYPE_NAME, and ATH Holding / Elevance
 * (94,427 participants, $12.11B) published `Collective investment trusts`
 * at 91.7% of a six-row lineup: the v105 shape, live, with the guard built
 * for it silent. Found by the 2026-09-18 participant-weighted draw.
 *
 * Used by the dominant-row guard below and by the audits — NOT by the v133
 * category-total removal or the v107/v132 menu swaps. Widening those was
 * tried first and measured: it made 3M's fair-value note (ratio 2.33, 19
 * rows of `Corporate obligations`, `Interest rate swaps`, `Credit default
 * swaps`) CONFIDENT at 0.59 by deleting its $18.4B `Common/collective
 * trusts` row, and moved Lam Research's sum by $453M. Removing a subtotal
 * only makes the remainder publishable when the remainder is a menu, and
 * for the plural forms it usually is not. Under this guard a plural label
 * at >=90% is refused (stmt), and nothing is ever deleted.
 */
/* v187: TWO VEHICLE PHRASES THAT ARE IN NEITHER COPY, and the important part
 * is how small they are, because the item that produced them was framed as a
 * large vocabulary gap and the measurement said otherwise.
 *
 * The 2026-09-27 draw reported that `Common/collective trust funds`,
 * `Collective investment trust funds` and `Collective investment trusts` were
 * unmatched. Tested against the SHIPPED symbol, all three are matched by
 * GENERIC_TYPE_ANY already — v137 put them there. What is genuinely absent is
 * `commingled funds` (which neither copy nor `isClassLabel` nor `STMT_ROW`
 * reaches) and the `... account funds` form of the pooled separate account.
 *
 * WHOLE-STORE POPULATION, printed rather than projected: FOUR stored rows carry
 * either phrase, two of them in published lineups, and the addition changes
 * exactly ONE plan — Blue Cross and Blue Shield of Vermont PN003, 560
 * participants, whose five-row "menu" is `Commingled funds` 97.5%,
 * `Mutual funds` 1.7%, `Money market funds` 0.7%, `Other deductions`,
 * `Other additions`: the fair-value/changes note, with no fund named anywhere
 * in it, and its filing has no statutory 4i header at all. At 97.5% it is the
 * v105 dominant-row shape live, and it publishes because two tests miss by a
 * hair — `dominanceIsAggregate` needs the top NAME in this vocabulary, and
 * `isStatement`'s ≤8-row arm needs STMT_ROW on half the rows and gets 2 of 6.
 * `pooled separate account funds` has ZERO members in the store, so it is
 * prophylactic and its blast radius is provably nil; it is here because the
 * singular `pooled separate accounts` has been in the list since v104 and a
 * vocabulary that holds one and not the other is a trap for the next reader.
 *
 * Appended to ANY and NOT to GENERIC_TYPE_NAME, for v137's reason unchanged:
 * the narrow copy feeds row-DELETING paths, the broad copy feeds the guard and
 * the audits, and widening the deleting paths is what made 3M's fair-value
 * note publishable. */
/* BOTH REPLACEMENTS ARE ASSERTED, because a `String.replace` whose pattern stops
 * matching returns the input UNCHANGED and says nothing. Edit GENERIC_TYPE_NAME's
 * tail or its collective-trust arm and this derivation would silently lose the
 * plural forms AND these two phrases — the guard would go quiet and every count
 * built on it would keep printing a plausible number. That is the
 * computed-and-discarded shape this project has paid for four times (run #244's
 * failure reason, the Schedule A carrier, the feature-fallback denominator, the
 * `rt` ratio). Fail at import instead: it is the first line of every parse. */
/* A BARE TRUST DESIGNATION NAMES NO FUND, and `trust` reached this vocabulary
 * only ever inside `collective (?:investment )?trust` — never standing alone —
 * so `Master Trust` as a whole holding name was outside it by construction and
 * the dominance guard and both audits could not see it. Found by the
 * participant-weighted draw on FedEx (177,265 ppl), which publishes
 * `Master Trust` at $664,474,627.
 *
 * This does NOT contradict the v189 decision to keep `master trust` out of
 * `TYPE_SUFFIX`. That decision is about STRIPPING the words off the end of a
 * longer name, where `Investment in BNSF 401(k) Plans Master Trust` would be
 * damaged. This test is ANCHORED `^…$` on the WHOLE name, so it fires only
 * when the designation is all there is. Two different questions were being
 * settled by one vocabulary entry. Both BNSF and `Korn Ferry Master Trust` are
 * pinned controls and both stay kept, as do real trust-NAMED funds
 * (`Vanguard Retirement Savings Trust II`, `Great Gray Trust`). */
/* v191: A WRAPPED SENTENCE'S TAIL IS NOT A FUND NAME. 22 published rows / 22
 * plans / 95,237 participants / $666,362,991 carry a holding named only
 * `statements` — the end of a phrase such as "…certified by the trustee's
 * statements" or "Notes to financial statements", which took the value from
 * its own line. Found by the participant-weighted draw on Avangrid
 * Management (9,980 ppl), where it stands at 11.1% / $313,497,660 beside a
 * `Mutual funds` row, in a menu whose ratio is 1.098.
 *
 * It is NOT an OCR artefact — only 6 of the 22 are OCR parses and sixteen
 * come from clean text — and it is not a tail: SEVEN plans carry it at >=40%
 * of their own menu, led by Pebble Beach Company at 74.0% / $144,220,775,
 * and 21 of the 22 have a BLANK type column, so nothing on the page tells
 * the reader it is not a fund.
 *
 * `audit-generic-names` could not see it because a sentence fragment is not
 * a vehicle TYPE, which is the same by-construction blindness v190 recorded
 * for a bare trust designation.
 *
 * ANCHORED `^…$`, so the twelve published names that merely CONTAIN the word
 * are untouched — `(See Attached Statement)`, `Misstatements net of tax
 * impact`, and the OCR-corrupted `Real Estatement Index Fund - Admiral`.
 * The singular matches 0 rows in the store today and is included anyway,
 * because no fund is named `Statement` either; it is pinned as a control
 * rather than left to be tested by a store that cannot exercise it.
 *
 * v192 — `PREFERRED STOCK` WAS OUTSIDE THE LIST WHILE `COMMON STOCK` WAS IN
 * IT, which is v190's shape again: one word missing from an anchored
 * vocabulary is invisible to the guard, both audits, `diff-lineups` and the
 * browser twin BY CONSTRUCTION. Measured on the v191 store:
 * `isGenericTypeName` answers TRUE for `Common Stock`, `Common Stocks` and
 * `Common and Preferred Stock`, and FALSE for `Preferred stock` — so a plan
 * whose filing wrote the one word rather than the other was told nothing.
 * 33 rows / 30 plans / 340,144 participants, $19,800,669.
 *
 * ANCHORED, and that is the whole safety argument: of the 205 distinct
 * published names CONTAINING `preferred`, this arm flags 5 and KEEPS 200 —
 * every one of them read, and every one a real fund (`Cohen & Steers
 * Preferred Securities and Income Fund`, `Nuveen Preferred Securities & Income
 * I`, `iShares Preferred & Income Securities ETF`, `Principal Spectrum
 * Preferred`, `Invesco Variable Rate Preferred ETF`).
 *
 * A TRAILING LOT NUMBER COMES ALONG FOR FREE, and finding that out corrected
 * what this comment first said. I wrote that `PREFERRED STOCK 795` would stay
 * outside the anchor and pinned it as a must-KEEP; the control FAILED, and
 * the pre-v192 file explains why — `COMMON STOCK 600` already read TRUE,
 * because v188's `stripGenericDecoration` removes a trailing number as
 * non-identifying and asks the anchored predicate again. The preferred form
 * simply inherits that. So the three Bank of America lot rows are flagged
 * too; no reader sees a change there, because all three carry an ISSUER
 * (`DILLARDS CAPITAL TRUST I`, `WELLS FARGO & CO`, `CHARLES SCHWAB CORP`) and
 * `isNamelessFundRow` is asked only where there is none.
 *
 * Residue that IS real and is left alone: a bare `Preferred Securities`
 * (3 rows) is an asset class rather than a fund, and sits outside this
 * anchor deliberately — it is a wider claim and gets its own measurement. */
const GENERIC_TYPE_ANY_EXTRA = "commingled (?:trust |investment )?funds?|pooled separate account funds?|(?:plan )?(?:interest in )?master trusts?(?: funds?)?|trusts?|statements?|preferred stocks?|investments?|assets|(?:beginning |ending )?(?:fair|contract|market|net asset|book) values?";
const GTA_PLURALISED = GENERIC_TYPE_NAME.source
  .replace("trust(?: fund| portfolio)?|collective trust fund|", "trusts?(?: funds?| portfolios?)?|collective trust funds?|");
if (GTA_PLURALISED === GENERIC_TYPE_NAME.source) {
  throw new Error("lib-4i: GENERIC_TYPE_ANY's v137 pluralisation no longer matches GENERIC_TYPE_NAME — the derivation is a silent no-op, fix it rather than shipping a quiet guard");
}
const GTA_SOURCE = GTA_PLURALISED.replace(/\)\$$/, `|${GENERIC_TYPE_ANY_EXTRA})$`);
if (GTA_SOURCE === GTA_PLURALISED) {
  throw new Error("lib-4i: GENERIC_TYPE_ANY's v187 append found no trailing ')$' — the derivation is a silent no-op, fix it rather than shipping a quiet guard");
}
export const GENERIC_TYPE_ANY = new RegExp(GTA_SOURCE, "i");
/* v189 — THE VOCABULARY WAS RIGHT AND THE KERNING WAS THE HOLE.
 *
 * Tides Center (813 participants) publishes `Regi s tered i nves tment compa
 * ni es` at 97.1% of a four-row menu. That is the v105 dominant-row shape and
 * `dominanceIsAggregate` should have refused the lineup; it could not, because
 * a broken font encoding sprays spaces through the label and no arm of the
 * vocabulary matches it. 43 rows / 42 plans / 101,200 participants publish such
 * a label as a holding name, and 8 plans / 5,942 participants have one
 * DOMINATING their menu at >=90%.
 *
 * The comparison is v141/v142's own: strip the spaces from both sides. It is
 * DERIVED from GTA_SOURCE rather than retyped, with the same import assertion
 * the pluralisation and the v187 append carry — a despaced vocabulary written
 * by hand is a second copy that drifts.
 *
 * WHY THERE IS NO `KERNED` GATE, which the neighbouring despaced tests use:
 * KERNED wants two consecutive one-or-two-letter words and fires on NOT ONE of
 * these ten shapes — `M utual Fund` has a single short token. Gating on it
 * would have made this whole change inert while every test still passed, which
 * is the decorative-guard failure this record has paid for. It is safe
 * ungated because the vocabulary stays ANCHORED `^…$`: only a string whose
 * ENTIRE letters-only form is a vocabulary term can match, so `AMERICAN FUNDS
 * BLANC MUTUAL FUND` and `Mutual of America MUTUAL FUND` — the v188 pinned
 * controls — are refused, as are `Spartan 500 Index Plus Fund` and `Invesco
 * Stable Value Trust B1`. Twenty-two probes, all agreeing, before a line of
 * this shipped. */
const GTD_SOURCE = GTA_SOURCE.replace(/ /g, "");
if (GTD_SOURCE === GTA_SOURCE) {
  throw new Error("lib-4i: GENERIC_TYPE_DESPACED's v189 space strip found no spaces in GTA_SOURCE — the derivation is a silent no-op, fix it rather than shipping a quiet guard");
}
export const GENERIC_TYPE_DESPACED = new RegExp(GTD_SOURCE, "i");
if (!GENERIC_TYPE_DESPACED.test("registeredinvestmentcompanies") || GENERIC_TYPE_DESPACED.test("americanfundsblancmutualfund")) {
  throw new Error("lib-4i: GENERIC_TYPE_DESPACED no longer agrees with its probes — it must match a despaced asset-class label and refuse a real fund");
}
/* v197 ARM A — THE VOCABULARY WAS RIGHT AND A KEYSTROKE WAS THE HOLE.
 *
 * R&L Carriers (22,449 participants) publishes `Registered invesmtent company`
 * at 2.7% of an otherwise clean 31-row menu with a BLANK type cell. Hours
 * after the contract fee gate recorded `investment` misspelled SEVEN ways
 * defeating one vocabulary, the same word misspelled defeats a second,
 * unrelated one. 220 rows / 169 plans / 627,678 participants publish such a
 * label, 0 of them with a ticker, so the harm is the CLAIM alone — and FOUR
 * of them dominate their own menu at >=90%, which makes this a CONFIDENCE
 * defect too: `dominanceIsAggregate` learns *non-fund* from this predicate,
 * so a typo in the label hides the row from the guard as well as from the
 * reader.
 *
 * IT IS DERIVED FROM THE VOCABULARY'S OWN LANGUAGE AND IS NOT A LIST OF
 * MISSPELLINGS. GTA_SOURCE is alternation and `?` optionals with no `*` or
 * `+`, so its language is FINITE: `gtaLanguage` enumerates it (342 strings)
 * and the test is one edit — substitution, insertion, deletion or
 * TRANSPOSITION — from a member, on the letters-only form. Transposition is
 * load-bearing and plain Levenshtein would miss the row that found the arm:
 * `invesmtent` vs `investment` is `tm` -> `mt`, distance 1 under
 * Damerau-Levenshtein and 2 without it.
 *
 * MY FIRST PREDICATE WAS REFUTED BY ITS OWN OUTPUT AND THE SIZE WAS THE TELL.
 * A one-edit-per-TOKEN test against a word set split out of GTA_SOURCE reads
 * 14,911 rows / 12,352 plans / 17.2M participants whose most frequent members
 * are REAL FUNDS — `MFS Mid Cap Value R6` 936, `MFS Value Fund` 678, `Key
 * Guaranteed Portfolio Fund` 472 — because a one-edit neighbourhood around
 * `value`, `stock`, `fund` and `portfolio` reaches ordinary fund names. What
 * works is asking whether the WHOLE NAME is then a vocabulary term, which the
 * `^…$` anchor already enforces: a repaired name carrying any identifying word
 * still fails, so real funds are refused BY CONSTRUCTION. 14,911 -> 220.
 *
 * THREE CONDITIONS, each measured and each costing something named.
 *
 * (1) A FLOOR OF TEN LETTERS. The 1-edit neighbourhood of a SHORT label holds
 *     real words: `trust` is five letters and `truist` is one edit away, so
 *     without the floor Truist Financial becomes an asset-class label. The
 *     floor is on the string COMPARED, and it costs the short terms — a
 *     misspelled bare `Assets` (6) or `Fair Value` (9) is not reached.
 *
 * (2) THE LETTERS-ONLY FORM MUST NOT ALREADY BE A TERM. Letters-only strips
 *     DIGITS, so `22,782.2669 mutual fund shares` reduces to `mutualfund` —
 *     which sits one edit from its own plural `mutualfunds` and would have
 *     flagged. That is a welded SHARE-COUNT row, a different class with its
 *     own cause, and folding it in here would have put 18 rows under a label
 *     that does not describe them.
 *
 * (3) THE LAST TOKEN MUST NOT BE A SINGLE CHARACTER, asked PER CANDIDATE and
 *     not once of the filed name. v188 leaves `Separate Account A, at fair
 *     value` uncaught ON PURPOSE — a capital `A` may be a real separate-
 *     account designation and case is the only signal — and the decoration
 *     strip reduces it to `Separate Account A`, one edit from the vocabulary.
 *     It is published at 90.3% of its menu, so without this condition the arm
 *     withdraws a lineup that a pinned must-KEEP exists to protect, by a side
 *     door that never touches the case-sensitive footnote arm. It costs
 *     `Individual Mutual Fund, 9, 74 I shares` and `Mutuat Fund; 6% shares`,
 *     which reduce to a trailing `I` and are refused with it. Trailing only:
 *     a share class sits at the END of a name, and `i Mutual funds` is OCR
 *     debris rather than a designation.
 *
 * ALL 165 DISTINCT NAMES THE ARM REACHES WERE READ, not sampled, and not one
 * names a fund: `Mutuai Fund` 10, `Mututal Fund` 7, `Guranteed Investment
 * Contract` 6, `Pooled Seperate Account` 5, `Registered Investmnet Companies`,
 * `Commen Stock`, `Collectve Trust Funds`, `TUTUAL FUNDS`, `[/tutual Fund`,
 * `“otalMutualFunds`, `Registered Investment Co1npany`.
 *
 * IT DOES NOT TOUCH GENERIC_TYPE_ANY, AND THAT BOUNDS THE BLAST RADIUS TO
 * ZERO WHERE IT MATTERS. v196 widened `GENERIC_TYPE_ANY_EXTRA` and so moved
 * `isClassLabel` -> `isStatement`'s label-share arm -> the REGION CONTEST,
 * which demoted two whole regions from menu to statement and cost a
 * pre-registration that said +0/-0. `isClassLabel` reads GENERIC_TYPE_ANY,
 * GENERIC_TYPE_NAME and CLASS_ONLY_NAME and NONE of them changes here — this
 * arm lives inside `isGenericTypeName`, exactly as v189's despaced arm does,
 * so `subtotalIndices`, the v149 class-subtotal run, the v147 house+product
 * compose and the region contest are all untouched BY CONSTRUCTION. */
export function gtaLanguage(src = GTA_SOURCE) {
  let s = src;
  if (s.startsWith("^")) s = s.slice(1);
  if (s.endsWith("$")) s = s.slice(0, -1);
  const out = [];
  for (const alt of gtaSplit(s)) gtaWalk(alt, 0, "", out);
  return [...new Set(out)];
}
function gtaSplit(s) {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") { i++; continue; }
    if (c === "[") { while (i < s.length && s[i] !== "]") i++; continue; }
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "|" && !depth) { parts.push(s.slice(start, i)); start = i + 1; }
  }
  parts.push(s.slice(start));
  return parts;
}
/* Recursive descent over the subset of syntax GTA_SOURCE uses. It THROWS on
 * anything else rather than enumerating the wrong language quietly — an
 * unbounded quantifier would make the language infinite and this test
 * meaningless, and a silent wrong enumeration is the computed-and-discarded
 * shape this project has paid for five times. */
function gtaWalk(re, i, acc, out) {
  if (i >= re.length) { out.push(acc); return; }
  const c = re[i];
  if (c === "(") {
    if (re.slice(i, i + 3) !== "(?:") throw new Error(`lib-4i: gtaLanguage met an unsupported group at ${i}: ${re.slice(i, i + 8)}`);
    let depth = 0, j = i;
    for (; j < re.length; j++) {
      if (re[j] === "[") { while (j < re.length && re[j] !== "]") j++; continue; }
      if (re[j] === "\\") { j++; continue; }
      if (re[j] === "(") depth++;
      else if (re[j] === ")") { depth--; if (!depth) break; }
    }
    if (depth) throw new Error("lib-4i: gtaLanguage met an unbalanced group");
    const inner = re.slice(i + 3, j);
    const opt = re[j + 1] === "?";
    const next = j + 1 + (opt ? 1 : 0);
    for (const alt of gtaSplit(inner)) {
      const sub = [];
      gtaWalk(alt, 0, "", sub);
      for (const piece of sub) gtaWalk(re, next, acc + piece, out);
    }
    if (opt) gtaWalk(re, next, acc, out);
    return;
  }
  if (c === "[") {
    let j = i + 1; const chars = [];
    for (; j < re.length && re[j] !== "]"; j++) {
      if (re[j] === "\\") { chars.push(re[++j]); continue; }
      chars.push(re[j]);
    }
    const opt = re[j + 1] === "?";
    const next = j + 1 + (opt ? 1 : 0);
    for (const ch of chars) gtaWalk(re, next, acc + ch, out);
    if (opt) gtaWalk(re, next, acc, out);
    return;
  }
  if (c === "\\") {
    const opt = re[i + 2] === "?";
    gtaWalk(re, i + 2 + (opt ? 1 : 0), acc + re[i + 1], out);
    if (opt) gtaWalk(re, i + 3, acc, out);
    return;
  }
  if (c === "*" || c === "+") throw new Error("lib-4i: gtaLanguage met an unbounded quantifier — GTA_SOURCE's language is no longer finite and the one-edit test is meaningless");
  if (c === ")") throw new Error("lib-4i: gtaLanguage met a stray )");
  const opt = re[i + 1] === "?";
  gtaWalk(re, i + 1 + (opt ? 1 : 0), acc + c, out);
  if (opt) gtaWalk(re, i + 2, acc, out);
}
export const GTA_MIN_TYPO_LEN = 10;
const GTA_TERMS = [...new Set(gtaLanguage().map((t) => t.toLowerCase().replace(/[^a-z]/g, "")))]
  .filter((t) => t.length >= GTA_MIN_TYPO_LEN);
const GTA_TERM_SET = new Set(GTA_TERMS);
/* ASSERTED AT IMPORT, in this file's own style: the enumeration is derived, so
 * a later edit to GENERIC_TYPE_NAME or GENERIC_TYPE_ANY_EXTRA could silently
 * produce a different language — or none — and every count built on this arm
 * would keep printing a plausible number. Both halves are pinned: the
 * enumeration must be non-trivial, and EVERY string it produces must be
 * accepted by the regex it came from. */
if (GTA_TERMS.length < 100) {
  throw new Error(`lib-4i: gtaLanguage enumerated only ${GTA_TERMS.length} terms of ${GTA_MIN_TYPO_LEN}+ letters — the derivation is a silent no-op, fix it rather than shipping a quiet guard`);
}
for (const t of gtaLanguage()) {
  if (!GENERIC_TYPE_ANY.test(t)) {
    throw new Error(`lib-4i: gtaLanguage produced ${JSON.stringify(t)}, which GENERIC_TYPE_ANY itself rejects — the enumeration no longer describes the vocabulary`);
  }
}
/* Damerau-Levenshtein (optimal string alignment) capped at 1. Capped on
 * purpose: nothing here needs a distance, only the question "is this one edit
 * away", and the cap makes the whole-store scan cheap. */
export function oneEdit(a, b) {
  if (a === b) return false;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (la === lb) {
    const d = [];
    for (let i = 0; i < la; i++) if (a[i] !== b[i]) { d.push(i); if (d.length > 2) return false; }
    if (d.length === 1) return true;
    return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]];
  }
  const s = la < lb ? a : b, l = la < lb ? b : a;
  let i = 0, j = 0, skipped = false;
  while (i < s.length && j < l.length) {
    if (s[i] === l[j]) { i++; j++; continue; }
    if (skipped) return false;
    skipped = true; j++;
  }
  return true;
}
export function isTypoGenericTypeName(n) {
  const s = String(n || "").trim();
  if (!s) return false;
  for (const cand of [s, stripGenericDecoration(s)]) {
    const tk = cand.split(/\s+/);
    if (tk.length > 1 && tk[tk.length - 1].replace(/[^A-Za-z0-9]/g, "").length <= 1) continue;
    const k = cand.toLowerCase().replace(/[^a-z]/g, "");
    if (k.length < GTA_MIN_TYPO_LEN) continue;
    if (GTA_TERM_SET.has(k)) continue;
    for (const t of GTA_TERMS) if (oneEdit(k, t)) return true;
  }
  return false;
}
/* v188 — THE VOCABULARY WAS RIGHT AND THE DECORATION WAS THE HOLE.
 *
 * `GENERIC_TYPE_ANY` is anchored `^…$`, deliberately: an unanchored version
 * deletes real funds, which is the v168 `appreciat` lesson and the reason v137
 * split this regex in two. But a filer who writes the statement line as
 * `Shares of Registered Investment Companies`, `Mutual fund shares`,
 * `Sub-total: Registered Investment Companies` or `DESCRIPTION: POOLED SEPARATE
 * ACCOUNT` has written the same asset-class label with a wrapper round it, and
 * the anchor misses every one of them. The source already carries `(?:total )?`
 * for exactly this reason — one decoration was allowed for and the rest were
 * not.
 *
 * So the fix is not a wider vocabulary: it is a wider set of things that may
 * sit AROUND the vocabulary. `stripGenericDecoration` removes only material
 * that cannot identify a fund — a `shares of` / `shares in` wrapper, a
 * sub-total or `DESCRIPTION:` caption, an `at fair value` measurement basis, a
 * `dividends/interest reinvested` note, a `Not Required` disclosure, and a
 * single lower-case footnote letter — and then the SAME predicate is asked
 * again. It is applied to the dominance guard and to the audits, not to the
 * row-deleting paths (line ~2205 tests this regex NEGATIVELY to decide whether
 * a description may become a name, and widening that direction removes real
 * names).
 *
 * Measured whole-store on the v185 store before shipping, not sampled: 157
 * published rows across 49 DISTINCT names become visible, and all 49 were read
 * — every one is a decorated asset-class label and not one is a fund. The
 * discrimination that matters is what it leaves alone: Fathom Manufacturing's
 * `Fidelity Government Money Market Fund`, Talgood's `Vanguard tax-Managed
 * Balanced Fund Admiral Shares Registered Investment Company` (a real fund with
 * the type appended), Local 360's `AMERICAN FUNDS BLANC MUTUAL FUND` — this
 * project's pinned truncated-vintage control — and `Mutual of America MUTUAL
 * FUND` all survive, because a strip that only removes non-identifying wrappers
 * cannot reach a name that identifies something.
 *
 * The lower-case restriction on the footnote arm is load-bearing and costs a
 * known member: Affinity Plus Federal Credit Union (755 ppl) files `Separate
 * Account A, at fair value` and is NOT caught, because `A` capitalised may be a
 * real share-class or separate-account designation and case is the only signal
 * that separates a designation from a footnote marker. Recorded rather than
 * widened. */
/* The arms are applied as a CHAIN and not as one alternation, and that is not a
 * style choice. Folding them into `(?:A|B|C)$` silently dropped `Not Required`,
 * because the single-letter footnote arm must stay case-SENSITIVE (see above)
 * while every other arm must be case-insensitive, and one regex cannot be both.
 * The import assertion below is what caught it; it was written first. */
const GENERIC_DECO = [
  [/^(?:sub[- ]?total|total)\s*[:.]?\s+/i, ""],
  [/^description\s*:\s*/i, ""],
  [/^shares\s+(?:of|in)\s+/i, ""],
  /* v197 ARM B — ONE LEADING WORD DEFEATED THE ANCHOR, and the word is the
   * filing's own `Plan`. `isGenericTypeName("Master Trust")` is TRUE (v190
   * shipped exactly that name, for exactly this reason) and
   * `isGenericTypeName("Plans Master Trust")` is FALSE, so General Motors'
   * two plans publish `Plans Master Trust` at 12.9% and 14.4% of their menus
   * — $1,264,065,000 and $3,424,814,000 — with a blank type cell, read by
   * 136,838 participants. A fix for one FORM of a name is not a fix for the
   * name.
   *
   * IT IS A DECORATION AND NOT A VOCABULARY ENTRY, and the measurement is
   * what decided that. A general "strip one leading word" rule reaches 3,296
   * published rows and is dominated by REAL FUNDS — `Target Retirement 2035
   * Trust` (Vanguard, 222 rows), `American Mutual Fund` (216), `INVESCO QQQ
   * TRUST` (123), `Washington Mutual Fund` (67), `iShares Gold Trust` (32),
   * plus the firms `Northern Trust`, `Wilmington Trust`, `First Bank &
   * Trust`. So the leading word has to come from a CLOSED set of words that
   * cannot identify anything, which is what this arm already is.
   *
   * WHOLE-POPULATION COST, not a sample: of the 160 distinct published names
   * beginning with plan/plans/plan's, this reaches 5 and KEEPS 155 — among
   * them `Plan Loan Default Fund` (194 rows, a real TIAA fund), `Plan's
   * interest in the Hilton Stable Value Fund`, every `Plans Participating In
   * Master Trust: <numbers>` roster line and all the participant-loan prose.
   * The anchor is what does that: the remainder must be the WHOLE vocabulary
   * term, so `Plan Fidelity 500 Index` is untouched.
   *
   * The sibling candidate leads were measured and are NOT added: `other`
   * reaches 121 rows and all 121 are ALREADY `NOT_FUND_SHAPED`, so the guard
   * sees them today and nothing is gained. */
  [/^(?:individual|managed|master|annuity|variable annuity in|plan(?:'|’)?s?)\s+/i, ""],
  [/\s*[:;.]+$/, ""],
  [/[,;]?\s*at fair value$/i, ""],
  /* v196 — the MEASUREMENT BASIS in every spelling the store uses, and a
   * trailing footnote taken with it rather than through a general
   * parenthesised-letter arm, so v188's case-SENSITIVE caution above stays
   * exactly as narrow as it was. `(?:at|using)` is required: a bare `\bnav\b`
   * would eat `PIMCO Short-Term Floating NAV Portfolio II`. */
  [/[,;]?\s*\(?\s*practical expedient\s*\)?$/i, ""],
  [/[,;]?\s*(?:(?:as\s+)?(?:measured?|valued|stated|carried|reported)\s+)?(?:at|using)\s+(?:(?:fair|contract|market|net asset|book|redemption)\s+value|n\.?a\.?v\.?)\s*(?:\(\s*[a-z0-9]{1,2}\s*\)|\d{1,2})?$/i, ""],
  /* A parenthesised NUMBER is the footnote marker v174 removed from 7,429
   * welded rows; unlike a letter it cannot be a share class. */
  [/\s*\(\s*\d{1,2}\s*\)$/, ""],
  [/^(?:investments?|assets)\s+(?=\S)/i, ""],
  [/\s+shares$/i, ""],
  [/[,;]?\s*dividends?\s*\/\s*interest reinvested$/i, ""],
  [/\s+not required$/i, ""],
  [/\s+[a-z]$/, ""],
];
export function stripGenericDecoration(name) {
  let s = String(name || "").trim();
  for (let i = 0; i < 8; i++) {
    const before = s;
    for (const [re, to] of GENERIC_DECO) s = s.replace(re, to);
    s = s.trim();
    if (s === before) break;
  }
  return s;
}
/* ONE predicate, asked of the filed name and of the same name with its
 * non-identifying wrapper removed. Every consumer that wants "is this row an
 * asset-class label rather than a holding" reads THIS, so the two asks can
 * never drift apart — the failure this session paid for twice, once in
 * `diff-lineups` (which policed rules reading ANY while testing NAME) and once
 * in a handoff written off the wrong copy. */
export function isGenericTypeName(n) {
  const s = String(n || "").trim();
  if (!s) return false;
  /* v189: the third arm asks the SAME question of the letters-only string, so
   * a kerned rendering of an asset-class label is recognised. It lives here
   * rather than in the dominance guard so that every caller — the guard, both
   * audits, diff-lineups and the browser twin — asks one question. The twin is
   * GENERATED from this file and `smoke-test.mjs` fails on drift, which is how
   * adding an arm here is prevented from silently splitting the two surfaces. */
  /* v196: A NAME THAT IS NOTHING BUT DECORATION escaped the decoration-aware
   * guard, and the arm that produced the hole is v188's own. `At fair value`
   * strips to the EMPTY STRING, and an empty remainder is in no vocabulary, so
   * the predicate asked its question of nothing and answered false — while
   * Northwood Investors published that row at 86.8% of its menu and Universal
   * Orlando at 75.3%. If the strip consumed the whole name, the name carried no
   * identity to begin with: there is no vocabulary to widen and nothing to
   * read, which is why this arm is stated structurally. */
  const bare = stripGenericDecoration(s);
  if (!bare) return true;
  /* v197: the fourth arm asks the SAME question of a name one KEYSTROKE away
   * from the vocabulary's own language. It lives here, beside the despaced
   * arm, rather than in GENERIC_TYPE_ANY — see isTypoGenericTypeName: putting
   * it in the vocabulary would move `isClassLabel` and so the region contest,
   * which is what cost v196 two lineups on a +0/-0 registration. */
  return GENERIC_TYPE_ANY.test(s) || GENERIC_TYPE_ANY.test(bare)
      || GENERIC_TYPE_DESPACED.test(s.toLowerCase().replace(/[^a-z]/g, ""))
      || isTypoGenericTypeName(s);
}
/* ASSERTED AT IMPORT, in this file's own style: a strip whose patterns stop
 * matching returns its input unchanged and reports nothing, so the widening
 * would go quiet while every count built on it kept printing a plausible
 * number. Both directions are pinned — a decorated label must be caught, and
 * the two real funds above must not be. */
for (const s of ["Shares of Registered Investment Companies", "Mutual fund shares",
  "Sub-total: Registered Investment Companies", "DESCRIPTION: POOLED SEPARATE ACCOUNT",
  "Registered investment companies:", "Mutual fund, dividends/interest reinvested",
  "Master Separate Account", "Mutual Funds Not Required", "Mutual fund shares a",
  /* v196 — the measurement basis in the spellings the store actually uses, and
   * the two that are nothing BUT a basis (Northwood Investors, Universal
   * Orlando), which the empty-remainder arm is the only thing that reaches. */
  "At fair value", "at Fair Value", "At contract value", "Contract Value",
  "Investments", "Investments measured at NAV", "Investments at Net Asset Value",
  "Investments using NAV practical expedient", "Investment measured at NAV(A)",
  "measured at net asset value (a)", "measured at NAV 1", "Collective Trusts(1) at NAV",
  "Common Collective Trust Measured at NAV", "Investments Mutual funds, at fair value",
  "Beginning Market Value", "dividends/interest reinvested",
  /* v197 ARM A — a keystroke away from the vocabulary's own language. Added
   * BECAUSE NOT ONE of the cases above reaches the new arm and none of them
   * changes verdict (measured: 0 of 25 must-catch and 0 of 19 must-keep move).
   * Every one verified against the SHIPPED predicate before being written
   * down, and `Group Annuity Contact` is here because the missing `r` is in a
   * structural word rather than in `investment`. */
  "Registered invesmtent company", "Mutuai Fund", "Mututal Fund", "Matual Funds",
  "Guranteed Investment Contract", "Pooled Seperate Account", "Common/Coliective Trust",
  "Commen Stock", "Collectve Trust Funds", "Registered Investmnet Companies",
  "TUTUAL FUNDS", "[/tutual Fund", "Group Annuity Contact", "Registered Investment Co1npany",
  "“otalMutualFunds", "lnvestments, At Fair Value", "Pooled Separate Accountb",
  /* v197 ARM B — one leading word, the filing's own `Plan`. */
  "Plans Master Trust", "Plan's Interest in Master Trust", "Plan Assets",
  "Plan’s interest in Master Trust at fair value"]) {
  if (!isGenericTypeName(s)) {
    throw new Error(`lib-4i: v188's decoration strip no longer reaches ${JSON.stringify(s)} — the widening is silent, fix it rather than shipping a quiet guard`);
  }
}
for (const s of ["Fidelity Government Money Market Fund", "AMERICAN FUNDS BLANC MUTUAL FUND",
  "Vanguard tax-Managed Balanced Fund Admiral Shares Registered Investment Company",
  "Mutual of America MUTUAL FUND", "Vanguard Fiduciary Trust Company Mutual funds",
  "Shares of Berkshire Hathaway Inc Class B",
  /* v196 — a REAL holding wearing a measurement caption keeps its identity, and
   * the NAV arm must require `at`/`using`: a bare `\bnav\b` eats the PIMCO fund.
   * `Investment Company Of America` is the control on the leading-noun strip —
   * the remainder must not land back in the vocabulary. */
  "Managed Income Portfolio, at fair value", "Voya Fixed Account, at contract value",
  "TIAA Traditional (contract value)", "Lincoln Stable Value (at contract value)",
  "Guaranteed Income Fund (at contract value)", "Acuity DC Trust at fair value",
  "Fidelity MIP CL 1 (Fair Value)", "PIMCO Short-Term Floating NAV Portfolio II",
  "Investment Company Of America", "Stable value fund, at contract value",
  "Separate Account A, at fair value",
  /* v197 — the must-KEEPs the new arms are measured against, every one of
   * them a case the arm REACHES and REFUSES rather than one it never sees.
   * `Truist` is a BANK one edit from `trust` and is refused by the ten-letter
   * floor; `Common Stock B` and `Class E Common Stock` are real employer-stock
   * designations (QuikTrip files the latter at $3,535,256,080) refused by the
   * single-character last token; `Separate Account A, at fair value` above is
   * v188's own named cost and the condition that keeps it is asked PER
   * CANDIDATE for that reason. The leading-plan keeps are the whole-population
   * evidence for arm B: 155 of 160 such names are untouched. */
  "Truist", "Tru ist", "Truist, at fair value", "Truist Fund",
  "Common Stock B", "Class B Common Stock", "Class E Common Stock",
  "Plan Loan Default Fund", "Plan's interest in the Hilton Stable Value Fund",
  "Plans Participating In Master Trust: 35497 75441", "Plan Fidelity 500 Index",
  "Spartan 500 Index Plus Fund", "Invesco Stable Value Trust B1",
  "MFS Mid Cap Value R6", "Key Guaranteed Portfolio Fund", "MFS Value Fund",
  "Target Retirement 2035 Trust", "American Mutual Fund", "INVESCO QQQ TRUST",
  "Washington Mutual Fund", "iShares Gold Trust", "Northern Trust",
  "Wilmington Trust", "FIRST BANK & TRUST", "American High-Income Trust"]) {
  if (isGenericTypeName(s)) {
    throw new Error(`lib-4i: v188's decoration strip now swallows the real fund ${JSON.stringify(s)} — narrow it rather than deleting a holding`);
  }
}
/* DOCUMENT SHAPE (v113) — why a filing yields no schedule, judged from the
 * document rather than from our parse. `dx` already says what the PARSER did;
 * this says what the FILING contains, and they are different claims. A random
 * 30-filing sample of the live `nohead` bucket (2026-09-09) measured 77% with
 * no attachment published at all, 13% an attachment carrying no schedule, 3%
 * a schedule explicitly omitted — 93% permanently not ours — against ~7% real
 * parser gaps. The site currently hedges all of them as "scanned/absent, or
 * a trust that doesn't itemize"; with this recorded at parse time the common
 * case can state the truth plainly.
 *
 * The ladder is MOVED verbatim from scripts/gap-verify.mjs, which now imports
 * it: two copies of a classifier drift, and this project has already paid for
 * a duplicated vocabulary twice (v110's split test, the merge triage). */
export function classifyDocument(text) {
  const HEADER = /identity of issue|description of investment/i;
  const TITLE = /schedule of assets|schedule h.{0,40}line\s*4i|sch\.? h.{0,10}4i/i;
  const pageList = String(text || "").split("\f");
  const pages = pageList.length;
  const perPage = Math.round(String(text || "").length / Math.max(pages, 1));
  const headers = (String(text || "").match(new RegExp(HEADER, "gi")) || []).length;
  const titles = (String(text || "").match(new RegExp(TITLE, "gi")) || []).length;
  const isFormPage = (p) => /form 5500|schedule [a-z] \(form 5500\)|omb no\.? 1210/i.test(p.slice(0, 400));
  const hasAudit = /report of independent|independent (?:certified public )?(?:accountants?|auditors?)/i.test(text || "");
  const omitted = /schedules?[^.]{0,200}?omitted[^.]{0,120}?(?:not applicable|no such|none)/is.test(text || "") ||
    /omitted because they are not applicable/i.test(text || "");
  const MONEY_ROW = /[A-Za-z]{4,}.{0,90}[\d,]{4,}(?:\.\d{2})?\s*$/;
  const FUNDISH = /\b(?:fund|trust|portfolio|index|target|instl?|admiral|shares|cl(?:ass)? [a-z0-9]|r[1-6]\b|equity|growth fund|value fund|bond fund|retirement 20\d\d)\b/i;
  let tableLikePages = 0;
  for (const p of pageList) {
    if (isFormPage(p)) continue;
    const rows = p.split("\n").map((l) => l.trim()).filter((l) => MONEY_ROW.test(l));
    if (rows.length < 12) continue;
    if (rows.filter((l) => FUNDISH.test(l)).length >= 6) tableLikePages++;
  }
  /* Short codes, because this is stored per non-confident ack:
   *   readfail  the table IS there under the statutory header — OUR gap
   *   unread    table-shaped pages under a heading we don't know — our gap
   *   absent    the schedule is referenced but its pages are not published
   *   omitted   the filing states the schedule is omitted as not applicable
   *   noattach  no audited attachment at all; form pages only
   *   notable   an audit attachment that simply carries no schedule
   *   scanned   too little extractable text — image-only */
  const code = headers > 0 ? "readfail"
    : titles > 0 ? "absent"
    : tableLikePages > 0 ? "unread"
    : omitted ? "omitted"
    : hasAudit ? "notable"
    : perPage < 800 ? "scanned"
    : "noattach";
  return { code, pages, perPage, headers, titles, hasAudit, omitted, tableLikePages };
}

/* A UNITS DECLARATION, wherever it appears. The parser already reads these as
 * scaling markers; this is the same vocabulary asked as "is this a fund NAME?",
 * exported so an audit can count the answer rather than re-inventing the list.
 * Deliberately anchored whole-string: "Thousand Oaks Fund" must survive. */
export const UNITS_MARKER_NAME = /^\(?\s*(?:\$\s*)?(?:amounts?|dollars?|figures?|values?)?\s*(?:are\s+)?(?:expressed\s+)?(?:in\s+|stated\s+in\s+)?(?:\(?\s*000'?s?\s*\)?|thousands?|millions?|billions?)(?:\s+of\s+dollars)?(?:\s+omitted)?\s*\)?\s*[.:]?$/i;
export const NOT_FUND_SHAPED = /^(?:at (?:fair|contract) value|investments?(?:,? at .*)?|total\b.*|various\b.*|master trust.*|investments? held in the trust.*|participants?[- ]directed.*|fully benefit[- ]responsive.*|cusip:?.*|net assets.*|net position\b.*|assets\b.*|cash(?: and cash equivalents)?|other\b.*|[a-z]\s+total\b.*|see (?:note|attach).*|interest[- ]bearing cash|value of interest in .*)$/i;
/* UNAMBIGUOUS accounting-disclosure phrasing, for tests that ask "are these
 * rows JOINTLY an aggregate?" — deliberately narrower than NOT_FUND_SHAPED,
 * whose `total\b.*` arm is safe only for a single 90%-dominant row: reused
 * whole for a joint test it read "Total Stock Market Index" menus as
 * aggregates (v110's regression, and nearly the merge triage's on the same
 * day). Vocabularies are per-question; this one is exported so every
 * joint-aggregate question uses the same list. */
export const AGG_DISCLOSURE = /^(?:participants?[- ]directed.*|fully benefit[- ]responsive.*|investments?(?:,? at .*)?|at (?:fair|contract) value|net assets.*|value of interest in .*|master trust.*|investments? held in the trust.*)$/i;

/* A ROW THAT POINTS AT A MASTER TRUST rather than naming a holding. One copy,
 * used by the `trustPtr` flag on a finished parse AND (v135) by the last-resort
 * promotion of a one-row trust-pointer region — the two questions are the same
 * question and were one regex apart from being two vocabularies. */
export function isTrustPointerRow(f) {
  const n = String((f && f.name) || "");
  return (f && f.type === "Master trust interest") ||
    /^(?:the )?(?:plan(?:['’]s)? )?(?:value of )?interest in .{0,50}\btrust\b/i.test(n) ||
    /^master trust\b/i.test(n) ||
    // "Participation in … Defined Contribution Plans Master Trust"
    // (Northrop) — the name can END with the trust rather than start with
    // "interest in"
    /^participation in\b[^.]{0,60}?\bmaster trust\b/i.test(n) ||
    // v178: "Plan identified investments held by master trust at fair value"
    // (Marsh & McLennan) — the trust is named in the MIDDLE, so neither the
    // "interest in … trust" arm nor the trailing-"master trust" arm reaches
    // it, and the plan's OTHER pointer row scored 52% against a 0.6 gate.
    // Anchored on the first token like every arm here: a fund name may carry
    // "held by" in the middle.
    /^(?:the )?plan(?:['’]s)? (?:identified )?investments? held (?:by|in) (?:the )?(?:\S+ )?master trust\b/i.test(n) ||
    /\bmaster trust\s*$/i.test(n);
}

/* The production confidence SHAPE, in one place inside this library. fetch-4i's
 * isConfident is the gate production runs; this mirrors it for the parser's own
 * internal choices (the band-hi retry accept, and v135's trust-pointer
 * promotion), which previously carried the expression inline twice. */
function publishableShape(r) {
  const ratio = (r && r.ratio) || 0;
  return !!(r && r.found && Array.isArray(r.funds) && r.funds.length >= 3 &&
    ratio > 0.45 && ratio < 1.6 &&
    (r.funds.length >= 5 || (ratio > 0.7 && ratio < 1.3)) &&
    !r.stmt && !r.trustPtr);
}

const TRACE = process.env.WAMPO_TRACE || "";
const TRACE_ROWS = TRACE === "rows" || TRACE === "all";
const TRACE_CANDS = TRACE === "cands" || TRACE === "all";
const TRACE_MATCH = process.env.WAMPO_TRACE_MATCH || "";
const traceHit = (value, ...names) => {
  if (!TRACE_MATCH) return true;
  if (String(value) === TRACE_MATCH) return true;
  const n = TRACE_MATCH.toLowerCase();
  return names.some((s) => String(s || "").toLowerCase().includes(n));
};

/* Strip trailing column values (cost, shares, rates) from a row body without
 * eating year-like name tails such as "RETIREMENT 2045". */
function stripTrailingColumns(body) {
  // trim token-by-token from the end WITHOUT re-joining — internal column
  // gaps (3+ spaces) must survive for splitNameDesc
  let b = body;
  // v146: `N/R` / `N/A` is how a participant-directed filing writes the empty
  // cost column ("JP Morgan Mid Cap Growth Fund   N/R   22,050,627"); it is a
  // column cell, not the end of a name \u2014 238 plans / 486k ppl published it
  // v216: the same empty cost column SPELLED OUT ("Mutual Fund   Not required
  // 542,069", JD Machine) glued onto the description, which then failed the
  // type test and merged real funds into a "Mutual Fund Not required" row
  const tail = /\s+(?:[*$\u2013\u2014-]+|N\/[RA]|Not\s+(?:required|applicable)|\$?\d{1,3}(?:,\d{3})+(?:\.\d+)?%?|\d+\.\d+%?|\d+%)\s*$/i;  // \u2013/\u2014: the empty cost column renders as an en/em dash and glued onto names (BWXT, report #18)
  for (let m = b.match(tail); m; m = b.match(tail)) b = b.slice(0, b.length - m[0].length);
  return b.trim();
}

/* Split a row into the identity-of-issuer column and the description column.
 * -layout preserves column gaps (3+ spaces); when the columns run together,
 * fall back on a mixed-case issuer followed by an ALL-CAPS description. */
function splitNameDesc(body) {
  const segs = body.split(/\s{3,}/).filter(Boolean);
  if (segs.length >= 2) return { nameCol: segs[0], descCol: segs.slice(1).join(" ") };
  const m = body.match(/^(.*?[a-z][^A-Z]*?)\s+([A-Z][A-Z0-9 &.,/'()%-]{10,})$/);
  if (m && /[A-Z]\s+[A-Z]/.test(m[2])) return { nameCol: m[1].trim(), descCol: m[2].trim() };
  return { nameCol: body, descCol: "" };
}

/* Remove share counts, rates, and cost markers from a description column so
 * only the investment's name remains. */
function cleanDesc(desc) {
  let d = desc.replace(/[*^†‡]+/g, " ");
  d = d.replace(/\b[\d,]+(\.\d+)?\s*(shares?|units?|interests?)\b/gi, " ");
  /* v156: the preposition the share count carried — "7,699,900.87 shares of
   * Vanguard Institutional 500 Index Trust" left "of Vanguard …" as the name
   * on every row of Progressive (74,118 ppl), Norfolk Southern, Brink's,
   * Owens & Minor: 628 rows / 108 plans / 317k ppl, 21 whole lineups. */
  d = d.replace(/^\s*(?:of|in)\s+(?=\S)/i, " ");
  /* v179: THE COST COLUMN, WRITTEN WITH A DOLLAR SIGN AND NO COMMA GROUP.
   *
   * CHS files `Principal Life Insurance Company | Ret Target 2035 Sept Acct |
   * $0.00 | $531,249,038.22` — issuer, description, cost, current value. The
   * value is read correctly; the DESCRIPTION cell keeps the cost, so all
   * fifteen of its rows published as `Ret Target 2035 Sept Acct $0.00` to
   * 91,940 participants. Emory Healthcare and Emory University carry the unit
   * PRICE the same way (`QCSTIX CREF Stock R3 $917.217600`, 37 of 80 and 38 of
   * 82 rows), Harmon City `$37.46/unit` on 29 of 31.
   *
   * `stripTrailingColumns` already removes a trailing cost, but every one of
   * its arms misses this shape: the comma-group arm needs a comma and the
   * plain-number arms have no `$`. It was fixed there first and REVERTED —
   * that function runs BEFORE splitNameDesc, so changing it also moved the
   * ISSUER column (CHS's `Master Trust Principal Life Insurance Company` ->
   * `Principal Life Insurance Company`). That is very likely an improvement
   * and it is UNMEASURED, which is the part that matters: it belongs in its
   * own sized change, not as a side effect of this one. Here the edit reaches
   * the description cell and nothing else.
   *
   * PAR VALUE is the one place a trailing amount belongs to the name
   * (`Common Stock, par value $0.01`, 19 rows) and is never stripped. A bare
   * integer stays out deliberately — `RETIREMENT 2045` is a name tail, and
   * the `$` is exactly what tells a column value from a vintage. */
  d = d.replace(/\b(interest )?rates? (of|from|ranging).*$/i, " ");
  d = d.replace(/\bmaturit(y|ies).*$/i, " ");
  /* v68: FILLER columns. Many filings print the (c) sub-columns literally —
   * "FIDELITY 500 INDEX   N/A   VARIABLE   N/A   1,056,601 sh   #   215,747,363"
   * (Old Republic, $1.4B) — where the rate/maturity/collateral cells hold
   * "N/A" and "VARIABLE" rather than a description. Left in, the residue was
   * word-shaped and letter-rich enough to be preferred over the real name in
   * column (b), so all 28 of that plan's holdings were stored as "VARIABLE
   * 1,056,601 sh". Stripping the filler empties the description, and the
   * name column wins as it should. Same class as SMART Local 265. */
  /* "variable" is filler in the "N/A  VARIABLE  N/A" rate cell, and a real
   * word in "Variable Annuity Contract" — the product a small plan's whole
   * balance sits in. v68 stripped it everywhere and took nine such plans'
   * only holding row with it (found by reading v68's re-parse losses, which
   * is exactly what that review is for). Strip it only when it is NOT naming
   * a product. Same care for "fixed" (Fixed Annuity, Fixed Income). */
  d = d.replace(/\b(?:variable|fixed)\b(?!\s+(?:annuity|life|income|universal|account|fund|contract))/gi, " ");
  d = d.replace(/\b(?:n\s*\/\s*a|n\.?a\.?|not applicable|none)\b/gi, " ");
  /* v103: the COST column's standing answer. Column (d) is Cost, and plans
   * whose investments are participant-directed are permitted to leave it out;
   * most write a dash, but many type the reason instead — "Participant
   * Directed", "Participant-directed", "Cost not required". That phrase then
   * sits where a description belongs, and it is letter-rich and two words, so
   * it is preferred over the real fund name in column (c). Physician's
   * Computer Company files fifteen Vanguard funds this way and every row was
   * named "Participant Directed"; identical names then merge, so the whole
   * menu became one holding. It is never a description of an investment, so
   * strip it and let the name column win, exactly as with the N/A filler
   * above. Anchored to the whole remaining cell so a real product containing
   * the word (there is none in the corpus, but the guard is free) survives. */
  d = d.replace(/^\s*(?:participants?[\s-]*directed(?:\s+investments?)?|cost\s+not\s+required|not\s+required)\s*$/gi, " ");
  d = d.replace(/(^|\s)#(\s|$)/g, " ");
  return d.replace(/[\s,;:-]+$/g, "").replace(/\s{2,}/g, " ").trim();
}

/* True when a description column only states the investment TYPE ("Registered
 * Investment Company", "Common/Collective Trust") rather than naming a fund. */
/* Whole-phrase categories. Word-stripping cannot reach these: "Target Date
 * Retirement" leaves "Retirement", and adding that word to the strip list
 * would make "Retirement 2040 Fund I" — a real Great Gray vintage — read as
 * type-only and hand the row back to the issuer column. An anchored phrase
 * list cannot do that, because a real fund name carries something more.
 * "inves\w{0,2}ment" absorbs the OCR spelling "invesment". */
/* Does this identity column name a FIRM rather than a product? Used to decide
 * whether a generic category description ("Registered investment company") is
 * more informative than the identity beside it. The houses listed are the ones
 * v70 measured as actually causing the bare-manager defect — Vanguard 1,928
 * rows, Fidelity 1,827, American Funds 1,342 — plus institution suffixes, so a
 * firm keeps yielding to the category while a short fund name ("Explorer",
 * "Wellington", "Windsor II") keeps its own name. Anchored whole-string: a
 * fund whose name merely CONTAINS a house ("Vanguard Wellington Fund") is a
 * product and must not match. */
/* v161: TIAA-CREF was absent from the house list entirely — one of the two
 * largest 403(b) providers in the country, and `isHouseName('TIAA-CREF Funds')`
 * answered false, so every rule keyed on "the identity is only a firm" skipped
 * its filings. Found because the house-identity guard below then left Mass
 * General Brigham's merge unfixed. */
const HOUSE_ONLY = /^(?:the\s+)?(?:tiaa(?:[-\s]?cref)?|cref|vanguard|fidelity(?:\s+investments)?|american funds?|t\.?\s*rowe\s*price|blackrock|state street(?:\s+global(?:\s+advisors)?)?|schwab|charles schwab|jp\s?morgan|j\.?p\.?\s*morgan|goldman sachs|pimco|invesco|franklin(?:\s+templeton)?|templeton|dodge\s*&\s*cox|nuveen|janus(?:\s+henderson)?|wellington management|northern trust|principal|prudential|metlife|voya|empower|transamerica|john hancock|nationwide|lincoln|great gray|great-west|columbia|putnam|dimensional(?:\s+fund\s+advisors)?|dfa|allspring|abrdn|aberdeen|mfs|neuberger berman|pgim|tiaa|cref|galliard|reliance trust|matrix trust|alight|ascensus|milliman)\s*(?:funds?|trusts?|group|inc\.?|llc|company|co\.?)?[.,]?$/i;
const INSTITUTION_SUFFIX = /\b(?:trust (?:company|co)|bank|advisors?|asset management|investments?|capital management|fund management)\.?$/i;
/* exported v132 so sizing scripts and audits ask the SHIPPED question rather
 * than a retyped copy of it — the failure mode this project has hit twice
 * (a hand-rolled generic-name list, a hand-rolled fund-shape test), and the
 * reason `isLoanNoteName` was exported at v131. */
/* v220: a name that OPENS with a vehicle or share-class word is the tail of a
 * wrapped name whose head was lost (`Non-Lendable Fund H`, `Fund,
 * Institutional Class`). A SCREEN for audit-data's merged-name count; making
 * the region dedup refuse to sum such rows was measured and HELD (see the
 * dedup). */
/* `Institutional 500 Index Trust` and `Institutional Index Fund` are
 * Vanguard's own registered names with the house in column (b), so a leading
 * `Institutional` / `Index` is NOT a fragment unless the rest is only a share
 * class (`Index Fund, Institutional Class`). */
// `Shares of registered investment companies` is a STATEMENT caption, not a
// fragment — splitting its two year-columns made Marriott Vacations' Statement
// of Net Assets out-score its 30-fund 4i (parser-gate caught it)
const FRAG_ROW_HEAD = /^(?:non[- ]?lendable|lendable|fund|funds|fd|shares?|class|cl|units?|r[1-6]|k\d?)\b(?!\s+(?:of|in|held|and)\b)/i;
const FRAG_ROW_CLASS_WORD = /^(?:index|institutional|instl|inst|investor|admiral|fund|funds|class|shares?|[a-z]|\d{1,2})$/i;
export const FRAG_ROW_NAME = { test: (n) => FRAG_ROW_HEAD.test(String(n)) ||
  (/\b(?:class|shares?)\b/i.test(String(n)) &&
    String(n).split(/[\s,.\-]+/).filter(Boolean).every((w) => FRAG_ROW_CLASS_WORD.test(w))) };
/* v220: the shapes of a published row that NAMES NO SINGLE FUND because
 * several were merged onto it, or because a non-holding line was read as one —
 * the classes the SEC 11-K cross-check found (docs/accuracy-log.md 2026-12-23).
 * Returns the shape or null. Consumed by audit-data's per-refresh count; it is
 * a SCREEN over published names, deliberately not a parser guard. */
export function mergedNameShape(name) {
  const n = String(name || "").replace(/\s+/g, " ").trim();
  if (!n) return null;
  if (FRAG_ROW_NAME.test(n) && n.split(" ").length <= 6) return "fragment";
  // a target-date FAMILY named with no vintage and no income/balanced class
  if (/^(?:the\s+)?(?:vanguard\s+target\s+retirement|(?:blackrock\s+)?lifepath(?:\s+index)?|fidelity\s+freedom(?:\s+index)?|t\.?\s*rowe\s+price\s+retirement|american\s+funds\s+target\s+date|state\s+street\s+target\s+retirement)(?:\s+(?:trusts?|funds?|series|portfolios?))?$/i.test(n)) return "family-stem";
  // the auditor's letterhead (firm name) read as a holding
  if (/^(?:ernst\s*&\s*young|kpmg|deloitte(?:\s*&\s*touche)?|pricewaterhousecoopers|grant\s+thornton|bdo\s+usa|crowe|plante\s*(?:&\s*)?moran|cliftonlarsonallen|moss\s+adams|rsm\s+us|baker\s+tilly|marcum|forvis|wipfli|eide\s+bailly|cherry\s+bekaert|cbiz|mazars|blue\s*&\s*co)\b.*\bllp\b\.?$/i.test(n)) return "auditor";
  if (isHouseName(n)) return "house";
  return null;
}
/* v222: the one-word product a house-named row may be composed with (see the
 * row naming). A capitalised word of 4+ letters; never a vehicle, type,
 * measurement or placeholder word, which would compose into a type label. */
const HOUSE_ONE_WORD_PRODUCT = /^[A-Z][A-Za-z'’-]{3,23}$/;
const HOUSE_ONE_WORD_REFUSE = /^(?:mutual|collective|common|pooled|separate|registered|commingled|insurance|guaranteed|investments?|securities|shares?|units?|various|cash|none|unknown|participants?|loans?|notes?|funds?|trusts?|accounts?|portfolios?|contracts?|annuit(?:y|ies)|class|series|money|market|cost|total|subtotal|description|identity|issuer|current|interest|other|see|attached|n\/a)$/i;
const HOUSE_NO_PRODUCT = /^(?:the\s+)?(?:reliance trust|matrix trust|alight|ascensus|milliman|empower|great gray|great-west)\b/i;
/* v222: is `dd` (a house row's rejected description) the PRODUCT the house
 * offers, so that `house + dd` is the fund's name? */
export function houseProductSuffix(name, dd) {
  const h = String(name || "").replace(/\s+/g, " ").replace(/^[*^†‡(#]+\s*|\s*[*^†‡)#]+$/g, "").trim();
  /* a trailing footnote mark is the cost column's, not the name's: `(1)`, `a` */
  const d = String(dd || "").replace(/\s+/g, " ").replace(/(?:\s+\(\d{1,2}\)|\s+[a-z]|\s*[*†‡]+)+$/, "").trim();
  if (!h || !d || !HOUSE_ONLY.test(h) || HOUSE_NO_PRODUCT.test(h)) return false;
  const words = d.split(" ");
  if (words.length > 5 || !/^[A-Za-z]/.test(d) || d.replace(/[^a-z]/gi, "").length < 4) return false;
  if (isGenericTypeName(d) || GENERIC_TYPE_ANY.test(d) || CATEGORY_PHRASE.test(d) || CAT_VEHICLE.test(d)) return false;
  if (words.some((w) => HOUSE_ONE_WORD_REFUSE.test(w.replace(/[^A-Za-z/]/g, ""))) && words.length === 1) return false;
  if (words.length === 1 && !HOUSE_ONE_WORD_PRODUCT.test(d)) return false;
  /* an ALL-CAPS code under a mixed-case house (`Fidelity | FIDNEWIN`); a short
   * acronym (`AMCAP`, `EUPAC`, `PCRA`) is a real product name and is kept */
  if (/[a-z]/.test(h) && words.some((w) => /^[A-Z]{7,}$/.test(w))) return false;
  /* the house already names this word (`Dodge & Cox | Cox`) */
  if (new RegExp("\\b" + d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(h)) return false;
  /* the description already LEADS with the house (`CREF | CREF Money Market`,
   * `Voya | Voya Money Market`): it is the whole name on its own */
  const hw = h.replace(/^the\s+/i, "").split(" ")[0].toLowerCase();
  if (d.toLowerCase().startsWith(hw + " ")) return d;
  return `${h} ${d}`;
}
export function isHouseName(nc) {
  const s = String(nc || "").trim().replace(/\s+/g, " ").replace(/^[*^†‡(#]+\s*|\s*[*^†‡)#]+$/g, "");
  if (!s) return true;                 // no identity at all — the description is all there is
  if (HOUSE_ONLY.test(s)) return true;
  return INSTITUTION_SUFFIX.test(s) && s.split(/\s+/).length <= 5;
}

/* v162: A CATEGORY plus a VEHICLE is a type phrase, not a fund. PennyMac
 * (4,998 ppl) files the real fund in column (a) — `Fidelity Freedom 2045 Fund`
 * — and repeats `Asset Allocation Mutual Fund` in the description of every
 * row; the description was not type-only under any existing pattern, so it won
 * the name and THIRTEEN Freedom vintages merged into one $157,047,874 holding
 * at 47.5% of the plan. The v104 W. L. Gore shape with a different vocabulary.
 * Sized: 323 confident lineups / 376,590 ppl carry such a row, 117 / 123,923
 * at >=20% of the menu (Super Center Concepts 78%, Red Bull 68%, Wendy's 57%,
 * Lowe Enterprises 50%).
 * Deliberately routed through typeOnly AND catDesc, which is what makes it
 * safe in both directions: a real fund name in the identity now WINS, while a
 * bare HOUSE identity still loses to the category (the v70/v102 behaviour), so
 * nothing gains a bare house name from this. */
const CAT_VEHICLE = /^(?:asset allocation|balanced|lifecycle|life ?style|target(?:ed)?[- ]date|target retirement|risk[- ]based|managed allocation|multi[- ]asset|diversified|blended?|index|growth|income|equity|fixed income|money market|stable value|international|domestic|global|bond|large cap|mid cap|small cap|real asset)(?:\s+[A-Za-z][\w&.-]*){0,2}\s+(?:mutual funds?|collective (?:investment )?trusts?|common\/?collective trusts?|separate accounts?|pooled separate accounts?|registered investment compan(?:y|ies)|variable annuit(?:y|ies)|commingled funds?)\s*$/i;

const CATEGORY_PHRASE = /^(?:target[- ]date(?: retirement)?(?: funds?)?|retirement (?:date )?funds?|registered inves\w{0,2}ments? compan(?:y|ies)|(?:common[\/ ]?)?collective trust funds?|separate accounts?|group annuity contracts?|guaranteed (?:interest|investment) contracts?|insurance company (?:general|pooled separate) accounts?|(?:group|variable|fixed) annuity(?: contracts?| accounts?)?|guaranteed (?:interest )?accounts?|insurance (?:general )?accounts?|general accounts?|insurance contracts?|guaranteed insurance contracts?|blended funds?|balanced funds?)$/i;
/* Harvested by measuring 3,928 rows where a PRODUCT-shaped identity sits
 * behind a short generic name. The list is deliberately PARTIAL: the same
 * measurement returned "TIAA Real Estate" (324), "TIAA Stable Value" (140),
 * "Fidelity Contrafund" (33) and "Cash Reserve Account" (171) — those are
 * REAL investment options, not type labels, and adding them would rename a
 * plan's actual holding. Only contract/category vocabulary from the Form
 * 5500 instructions is included. Every phrase here is additionally gated by
 * identityIsProduct, so a plan whose entire balance IS a group annuity
 * (no product identity behind it) keeps "Variable Annuity Contract" as its
 * holding — the v68 regression this must never repeat. */

const DESPACED_TYPE = /^(?:mutualfunds?|commoncollectivetrusts?(?:funds?)?|collectivetrusts?(?:funds?)?|collectiveinvestmenttrusts?|commingled(?:trust|fund)s?|pooledseparateaccounts?|separateaccounts?|registeredinvestmentcompan(?:y|ies)|guaranteed(?:investment|interest)contracts?|stablevalue(?:funds?)?|moneymarket(?:funds?)?|commonstocks?|corporatestocks?|employersecurities|interestbearingcash|cash|participantloans?|notesreceivablefromparticipants|unitizedfunds?|insurancecompanygeneralaccounts?)$/;
/* v222: houseProductSuffix's controls, here because CATEGORY_PHRASE / CAT_VEHICLE
 * must be initialised before it can run. */
{
  for (const [h, d, want] of [["Dodge & Cox", "Income", "Dodge & Cox Income"], ["Dodge & Cox", "Stock Fund a", "Dodge & Cox Stock Fund"],
    ["Fidelity", "Contrafund", "Fidelity Contrafund"], ["CREF", "CREF Money Market (1)", "CREF Money Market"],
    ["American Funds", "AMCAP", "American Funds AMCAP"], ["Janus Henderson", "Triton", "Janus Henderson Triton"]]) {
    if (houseProductSuffix(h, d) !== want) throw new Error(`lib-4i: houseProductSuffix(${JSON.stringify(h)}, ${JSON.stringify(d)}) must be ${JSON.stringify(want)}`);
  }
  for (const [h, d] of [["Vanguard", "Mutual Fund"], ["Fidelity", "FIDNEWIN"], ["Matrix Trust Company", "Retire"],
    ["Hess Corporation", "Common Stock"], ["Vanguard", "Various"], ["Empower", "Forfeiture"], ["Fidelity", "Shares"],
    ["Northern", "Global Real Estate"], ["T. Rowe Price", "Common/Collective Trust"]]) {
    if (houseProductSuffix(h, d)) throw new Error(`lib-4i: houseProductSuffix must refuse ${JSON.stringify(h)} | ${JSON.stringify(d)}`);
  }
}
function typeOnly(desc) {
  /* v72: a trailing VALUE or footnote marker defeats the type test. Filings
   * print "Mutual funds   291,224 (1)" in the description column, and those
   * digits kept the phrase from reading as type-only — so the type won the
   * name and the real fund ("BlackRock Lifepath Index 2035 Fd") was demoted
   * to the issuer field. Measured: 2,174 rows have the product in `iss` and a
   * type in the name. */
  /* v222: ...and a SHARE COUNT followed by the cost column's footnote LETTER
   * defeats it the same way. Omnicom (58,233 readers) prints
   *   T. Rowe Price Institutional Large Cap Value Fund   Mutual Fund   6,975,899   a   159,748,079
   * where `a` is "cost not required", so the description read
   * `Mutual Fund 6,975,899 a`, was not type-only, WON THE NAME, and the
   * $159.7M fund published as **"Mutual Fund 6,975,899 a"** — 26 of 30 rows,
   * eleven of them (the Freedom Blend vintages) with no issuer kept at all.
   * Same shape in 8 other menus (`… 784,053.13 a`, `… 447,549.5416 ae`,
   * OCR's `308,530,S`). One or two LOWERCASE letters, or a single capital
   * GLUED to the digits — a share-class capital after a space (`… 2045 R`)
   * is not reached. */
  let r = String(desc).replace(/\s+[\d,]{3,}(?:\.\d+)?\s*(?:\(\d+\))?\s*$/, "").trim();
  if (r === String(desc).trim()) r = r.replace(/\s+\d[\d,]{2,}(?:\.\d+)?(?:[A-Z]|\s+[a-z]{1,2}|\s*\*+)\s*$/, "").trim();
  if (CATEGORY_PHRASE.test(r)) return true;
  if (CAT_VEHICLE.test(r)) return true;
  /* v141: A KERNED FONT SPLITS EVERY WORD INTO FRAGMENTS. Nelnet (11,248
   * participants, $760M) files its schedule in a font pdftotext renders as
   * "V an gu ard Targe t Re tire m e nt 2045 Tru st II | Com m o n Co lle ctive
   * Tru st". The description is a type label, but no pattern matched the
   * fragments, so the DESCRIPTION won the name and twelve target-date trusts
   * merged into one row called "Com m o n Co lle ctive Tru st" at 52.6% of
   * the plan beside "Mu tu al Fu nd" at 45.6% — a six-row fabricated lineup
   * that every guard passed (two labels, neither above 90%). 167 plans /
   * 558,665 ppl carry a letter-spaced row; 20 lineups are mostly such rows.
   * When the phrase is fragmented (two or more 1–2 letter tokens in a row),
   * compare it with every space removed against the type vocabulary. Only a
   * whole-phrase match counts, so no real fund name can trip it. */
  if (/(?:\b[A-Za-z]{1,2} ){2,}/.test(r) && DESPACED_TYPE.test(r.toLowerCase().replace(/[^a-z]/g, ""))) return true;
  for (const [re] of TYPE_PATTERNS) r = r.replace(re, " ");
  /* "guaranteed", "registered", "pooled", "separate", "collective",
   * "commingled", "insurance", "mutual", "stable" are TYPE words, never a
   * whole fund name on their own. Deliberately NOT added: "retirement",
   * "value", "income" — each is load-bearing in real names ("Retirement 2040
   * Fund I", "MFS Value Fund"), and stripping them would make a genuine fund
   * read as type-only and hand the row back to the issuer column. */
  /* "portfolio" joined v109: it plays the same grammatical role as "fund"/
   * "account" — State Farm's description column reads "Common Collective
   * Trust Portfolio" on all 18 CCT rows, the residue "Portfolio" (9 chars)
   * kept it from reading as type-only, the description won the name, and 18
   * real Vanguard trusts merged into one $18.0B row (the stmt guard caught
   * the merge, so the cost was the withheld menu, not a fabrication). A fund
   * named ONLY "Portfolio" does not exist; identity words survive the strip
   * ("Fidelity Managed Income Portfolio" -> "Fidelity Managed Income"). */
  r = r.replace(TYPE_WORDS, " ");
  return r.replace(/[^a-z0-9]/gi, "").length < 6;
}
/* the same vocabulary, named, because v130's wrap repair needs to ask a
 * slightly different question of it: not "is this phrase ONLY type words" but
 * "what is left when they are gone" */
const TYPE_WORDS = /\b(value of|interest in|the|a|an|of|in|at|held|funds?|accounts?|companies|company|end of year|publicly[- ]traded|common|trusts?|securit(y|ies)|contracts?|investments?|guaranteed|registered|pooled|separate|collective|commingled|insurance|mutual|stable|interest|portfolios?)\b/gi;

/* v130: MAY THIS LINE BE THE HEAD OF THE NAME BELOW IT?
 *
 * A valueless line sitting in the description column is usually a wrapped fund
 * name — that is the defect this version repairs — but it can also be a column
 * CAPTION or a TYPE header, and gluing either one onto a fund produces a name
 * no ticker will ever match. Three tests, all cheap, all measured against the
 * fragments this version has to keep:
 *   1. a name's first line starts with a capital, a digit or a bracket. Inotiv
 *      files its caption across three lines and the third is "or m aturity
 *      value" (OCR spacing and all), which sat directly above the first
 *      holding and would have renamed it.
 *   2. the shipped GENERIC_TYPE_NAME / typeOnly, which catch "Registered
 *      Investment Company" and "Pooled Separate Accounts".
 *   3. what survives the type vocabulary must still be two words or carry a
 *      digit. Principal Life's schedule prints "Insurance Company General"
 *      over every general-account row; the residue is "General", one word, so
 *      it is a header. "Fiera Asset Management USA Collective" keeps four,
 *      "Interest rates range from 3.25% to 8.50%," carries digits, and
 *      "Intermediate Government Bond Index Non-" is untouched.
 */
/* v131: is this name nothing but a participant-LOAN description? Exported so
 * the audit and any sizing script can ask the SHIPPED question instead of a
 * remembered one. Three parts, and all three are load-bearing:
 *   LOAN_TEXT / RATE_RANGE  the row talks about rates, maturities, collateral
 *   LOAN_SECURITY           a real security identity vetoes it (fund, trust,
 *                           contract, treasury, note, CUSIP, a company suffix)
 *   residue                 what survives the rate/date/repayment vocabulary
 *                           must be under four letters, i.e. no brand is left
 */
const LOAN_TEXT = /\b(?:interest rates?|rate range|maturit(?:y|ies)|maturing|matures|collateraliz\w+|bearing interest|per annum|due at various|participant loans?|loans? to participants)\b/i;
const RATE_RANGE = /\d+(?:\.\d+)?\s*(?:%|percent)\s*(?:[-–—]|to|through|and)\s*\d+(?:\.\d+)?\s*(?:%|percent)/i;
const LOAN_SECURITY = /\b(?:funds?|trusts?|index|idx|portfolios?|equit(?:y|ies)|stocks?|shares?|class|series|etf|annuity|contracts?|gic|guaranteed|insurance|treasur\w*|strips?|notes?|bonds?|debentures?|mortgages?|cusip|corp\w*|inc|incorporated|llc|ltd|compan(?:y|ies)|municipal|agency|reit|certificates?|deposits?|market|separate|stable|collective)\b/i;
/* v185: FOUR WORDS, and they are the whole of why v131 did not reach two of
 * the three survivors this item names.
 *
 * v131's residue rule is right — "what is left once rate, date and repayment
 * vocabulary is removed must be under four letters" — and its vocabulary was
 * built from the phrasings in front of it. It knows `ranging` and not the past
 * tense `ranged`, so `rates ranged from 3.25 percent to 8.50 percent during
 * 2024` leaves the residue `rangedduring` and PUBLISHES: Owens Corning
 * (7,566 + 5,594 ppl) at 3.2% and 0.9%, American Axle, Auto Club Insurance
 * ($23,532,457), Corecivic (14,295), Yanfeng, Grede, Hanon Systems.
 * And it has no word for the filed loan-rate TEMPLATE `Highest interest rate -
 * 9.75% Lowest interest rate - 4.25% through February 2051`, whose residue is
 * `HighestLowest` — Berry Global's 20,663 participants plus 41 more plans on
 * the identical template.
 *
 * ALL 58 ROWS THE FOUR WORDS ADD WERE READ BEFORE SHIPPING, not sampled, and
 * every one is a participant-loan rate disclosure. The controls that keep them
 * safe are v131's own and were checked by value, not by memory: Cruz
 * Associates files `Superflex Guaranteed; 3% minimum interest rate` at 25.1%
 * of its plan and Ultradent `$22,000 certificate of deposit; matures during
 * 2026` — both talk rates, both are REAL holdings, and both are vetoed by
 * LOAN_SECURITY (`guaranteed`, `certificates?|deposits?`) before the residue
 * is ever computed. `minimum`/`annual` were deliberately NOT added for exactly
 * that reason: they are the only words standing between Cruz's group annuity
 * and deletion. A vocabulary rule is widened one inflection at a time. */
const LOAN_VOCAB = /\b(?:interest|interests|rate|rates|ranging|ranged|range|ranges|from|to|through|thru|during|highest|lowest|various|varying|varied|maturity|maturities|maturing|matures|mature|date|dates|due|at|and|or|with|per|annum|collateral|collateraliz\w+|secured|by|participant\w*|particpant\w*|account|accounts|balance|balances|loan|loans|promissory|repaid|repayment|payable|payments?|vested|plan|plans|the|of|a|an|over|up|between|years?|months?|approximately|monthly|quarterly|weekly|bi-?weekly|payroll|deduction|deductions|january|february|march|april|may|june|july|august|september|october|november|december)\b/gi;
/* v135: IS THIS NAME PROSE RATHER THAN A HOLDING?
 *
 * Two shapes, both measured on published lineups before shipping:
 *
 *  A. a DESCRIPTION VERB PHRASE. National Medical Care (72,950 participants)
 *     publishes `the S&P 500® Index by investing in stocks that make up the
 *     index.` at $755M — the LAST LINE of an option's description, carrying
 *     the value that belongs to the option. A fund's NAME never explains what
 *     the fund does; a description column often does.
 *  B. a LOWERCASE FIRST WORD followed by another lowercase word. That is the
 *     tail of a wrapped sentence, never the head of a filed fund name: BJC
 *     Health System (43,409 participants) publishes `for benefits` at 84.4%
 *     and `assets available for benefits` at 15.0% — the entire menu — and
 *     the Board of Trustees of the Deferred Comp plan (33,824) publishes
 *     `investment contracts, at fair value` at 82%.
 *
 * The SECOND word carries the test on purpose, because that is what keeps the
 * house styles that legitimately start lowercase: `iShares Core S&P 500`,
 * `abrdn Emerging Markets`, `eBay Inc` all have a capitalised second word.
 * Exported so audits and sizing scripts ask the shipped question.
 */
/* v185: the function words arm C counts. Deliberately a closed list of
 * grammatical words only — no nouns, no verbs, nothing domain-specific — so
 * that widening it can never be a way to reach a particular filing. */
const PROSE_FUNCTION_WORD = /^(?:the|a|an|of|to|from|in|on|for|and|or|with|up|at|by|as|is|are|was|were|be|been|that|which|their|its|his|her|this|these|those|total|out|into|not|no|may|shall|will|during|equal|lesser|greater|than|such|any|all|each|per)$/i;
export function isProseRowName(n) {
  const s = String(n || "").trim();
  if (!s) return false;
  if (/\b(?:by investing|seeks to|invests? (?:in|primarily)|is designed to|designed to provide|(?:whose|its) objective is)\b/i.test(s)) return true;
  /* v185 ARM A2: A PLAN-MECHANICS VERB PHRASE — the loan-limit sentence.
   *
   * The parser already refuses `^participants may borrow` (v70, line ~2483)
   * and that arm is ANCHORED, which is the recurring reason a survivor
   * survives on this record. McLane Company (29,794 participants) publishes
   * `may borrow from their accounts a minimum of $1,000 up to a maximum equal
   * to the lesser of` because the wrap took the word `participants` onto the
   * previous line; United Biosource's begins `Participants may generally
   * borrow`, where one adverb breaks the adjacency the anchor requires.
   *
   * THE TELL IS ARITHMETIC AND IT IS UNANIMOUS: all seven rows in this class
   * carry a value of EXACTLY $50,000 — the statutory §72(p) loan cap, read out
   * of the sentence as though it were a holding's balance. Nothing in the plan
   * holds $50,000 of anything. McLane, Arcosa, Team Car Care, United
   * Biosource, Crc Services, Wincore Window, Ta Associates: 7 rows / 7 plans /
   * 42,552 participants, every one read. */
  if (/\b(?:may|can|could|shall|must|generally)\s+(?:\w+\s+){0,2}borrow\b/i.test(s) ||
      /\bloans?\s+(?:may|shall|must|can)\s+be\s+(?:made|obtained|granted)\b/i.test(s) ||
      /\bamount\s+of\s+(?:the|a|any)\s+loan\b/i.test(s) ||
      /\bmaximum\s+(?:loan\s+)?amount\s+of\s+(?:a|the|any)\s+(?:participant|loan)/i.test(s)) return true;
  /* v185 ARM C: FUNCTION-WORD DENSITY. A holding's name is a NOUN PHRASE; what
   * these rows carry is a SENTENCE, and the difference is measurable without
   * any vocabulary list at all — which is the point, because every list-shaped
   * rule in this file has eventually been beaten by a phrasing it had not met.
   *
   * Nine or more words, at least 40% of them function words. Measured over all
   * 1,710,364 published holding rows — the whole population, not a sample —
   * it matches 120 rows, of which 3 were already refused by arms A and B.
   * ALL 117 REMAINING WERE READ ONE BY ONE AND NOT ONE IS A FUND: audit-note
   * prose (University Hospitals `were not remitted in a timely manner. The
   * Plan Sponsor remitted lost earnings of approxima`, 35,908 ppl), fee notes
   * (Chicago Mercantile `for professional services rendered by
   * parties-in-interest during 2024 and 2023, were`), Form 5500 line captions
   * (`5 Total number of participants at the beginning of the plan year`,
   * published by three separate plans), the schedule's own footnote legend
   * (The Santa Lucia Preserve, `1. Column (a) An asterisk denotes that the
   * investment is with a party-in-interest. 2. Colu`, 15.0% of the menu), and
   * fund DESCRIPTION tails (Unity Electric's four rows, `of
   * mid-capitalization companies. At least 80% of net assets is invested in a
   * broadly diver`). 111 plans / 264,405 participants.
   *
   * THE THRESHOLD WAS CHOSEN AGAINST THE LONGEST REAL FUND NAMES IN THE STORE,
   * not against the defects: `Morgan Stanley Global Fixed Income
   * Opportunities Fund Class A` is nine words and reaches 11%; `Vanguard
   * Institutional Total Stock Market Index Trust` and `T. Rowe Price
   * Associates, Inc. Retirement Blend 2030` are under nine. A filed fund name
   * spends its words on the issuer, the asset class and the share class; it
   * does not spend them on `of`, `the`, `to` and `was`. */
  {
    const w = s.split(/\s+/).filter(Boolean);
    if (w.length >= 9 && w.filter((t) => PROSE_FUNCTION_WORD.test(t)).length / w.length >= 0.40) return true;
  }
  /* Arm B is narrower than "starts lowercase", and the narrowing was measured
   * rather than guessed. A random 40 of what the first draft dropped contained
   * real holdings whose names merely carry damaged prefixes — `maturity date
   * AmCen Mid Cap Value Fund R6`, `required for Blackrock Lifepath 2060`,
   * `average rate is 1.25% American Century One Choice 2055` — the same rows
   * v131's loan predicate was written to KEEP. A capital letter or a digit
   * anywhere in the name means a product may still be named in it, so arm B
   * fires only on text that is lowercase prose end to end. `for benefits`,
   * `assets available for benefits`, `investment contracts, at fair value`,
   * `mutual fund shares`, `at net asset value` all qualify; `fidelity freedom
   * index 2020 fund` (a genuine lowercase-extracted fund) does not. */
  if (!/^[a-z][a-z'’.,()]*\s+[a-z(]/.test(s)) return false;
  if (/[A-Z0-9]/.test(s)) return false;
  /* …and a lowercase-extracted FUND still begins with its house. Reuses the
   * shipped HOUSE_ONLY vocabulary rather than a remembered list, applied to
   * the first token only: `fidelity international index fund` is a real
   * holding in a filing whose text layer lost its capitals (found in a random
   * 40 of what this predicate drops), while `for benefits` and `investment
   * contracts, at fair value` begin with no house at all. */
  return !HOUSE_ONLY.test(s.split(/\s+/)[0]);
}

/* v136: IS THIS NAME A LINE OF THE STATEMENT OF CHANGES?
 *
 * The audited financial statements print a Statement of Changes in Net Assets
 * beside the Schedule H line 4i table, and its caption column leaks into the
 * region: FMR LLC (93,003 participants) published `Employer, net of
 * forfeitures` at $1.29B = 3.8% of its 80-row menu; Marsh & McLennan (32,965
 * and 17,594) published `Net appreciation in fair value of plan identified
 * investments held by master trust` at 6.6% and 7.6%; Exelon `Rollover
 * receipts`; AutoNation and Bloomberg the FMR row; IRB Holding `Rollover,
 * participants`. The money is real and it moved — it is a contribution, a
 * rollover receipt, an investment gain or a benefit payment — but no such
 * holding exists, and every one of them is published as a fund.
 *
 * ANCHORED ON THE FIRST TOKEN, always, because a fund name may contain any of
 * these words in the middle ("Total Return", "Strategic Income"). The three
 * families are the sections of the statement itself:
 *   - contributions, filed with their source: `Employer, net of forfeitures`,
 *     `Participant, rollovers`, `Employer, net of forfeitures of $521`
 *   - rollover receipts, however phrased — but NEVER a row that goes on to
 *     name a product, so a hypothetical `Rollover Balanced Fund` is untouched
 *   - investment income and benefit payments: `Net appreciation in ...`,
 *     `Net Gain on Sale of Investments`, `Benefit paid to participants`
 * The `net gain/loss/income` arm requires a following preposition, so a fund
 * called `Net Income Fund` cannot match while `Net gain on investments` does.
 *
 * THE CONTROL IS THE FORFEITURE ACCOUNT, and it is why no arm here starts with
 * `forfeiture`. About 62 published rows are named `Forfeiture Account`,
 * `Forfeiture cash account`, `Forfeiture/Asset Holding Account`,
 * `Forfeiture suspense account` — those are REAL unallocated cash positions
 * that the plan genuinely holds, and they stay. Only `net of forfeitures`
 * appears here, and only as the tail of a contributions caption.
 *
 * MEASURED WHOLE-POPULATION BEFORE SHIPPING, not sampled: simulated over all
 * 59,748 published lineups it matches 48 rows across 47 plans / 340,403
 * participants, every one of which was read by name, and not one forfeiture
 * account. */
const STMT_OF_CHANGES_ROW = new RegExp([
  "^(?:employer|employee|participant|company|sponsor)s?['’]?,\\s*(?:net of forfeitures|contributions?|rollovers?)\\b",
  "^rollovers?\\b(?![^|]*\\b(?:fund|index|portfolio|etf|class|trust)\\b)",
  "^net\\s+(?:appreciation|depreciation|realized|unrealized)\\b",
  "^net\\s+(?:investment\\s+)?(?:gain|loss|income)\\s+(?:on|in|from|of)\\b",
  "^benefits?\\s+paid\\b",
  "^distributions?\\s+to\\s+participants\\b",
  /* v185: THE RECONCILIATION CAPTION, and it belongs HERE rather than at
   * parseRows for the reason the comment at this predicate's call site already
   * states: this stage runs AFTER the region has been chosen, so it cannot flip
   * a winner, and it recomputes the ratio from what remains.
   *
   * Audited statements print a bridge between the financial-statement total and
   * the Schedule H total, one line per difference, each captioned `Add:` or
   * `Less:`. Those captions are being published as holdings. Cornerstone
   * Building Brands (16,713 participants) shows `Add: Merged In Plans` at
   * $162,147,583 = 19.2% of its plan — money that really did move in during the
   * year and is ALREADY counted inside the twenty-nine real funds beside it, so
   * the published menu overstates the plan by that much. 24 rows carry the two
   * captions store-wide (`Add: 2024 accruals`, `Less: Interest income`, `Add:
   * Deemed Loans`, `Add: Cash and cash equivalents, prior year`), and four more
   * are the same bridge written as a sentence.
   *
   * ALL 28 WERE READ. Not one is a holding. Cornerstone's ratio falls 0.981 ->
   * 0.789 and that is the honest number: its menu accounts for 79% of the plan
   * and used to appear to account for 98% because a $162M line that is not an
   * investment was counted. A gap the reader is told about beats a name. */
  "^(?:add|less)\\s*:",
  "^(?:assets|balances|investments|accounts)\\s+(?:were\\s+|was\\s+|are\\s+)?(?:transferred|merged)\\s+(?:in|out|into|to|from)\\b",
  /* Roper Technologies (13,976 ppl) publishes `Savings 003 Plan (the "003
   * Plan"). During 2024, total assets transferred out of the Plan w` — the tail
   * of the note describing a spin-off, truncated at the 90-character name cap.
   * Unanchored on purpose: the sentence arrives with whatever preceded it on
   * the line, which is precisely how it got past every anchored arm above. */
  "\\b(?:transferred|merged)\\s+(?:in|out\\s+of|into|to)\\s+the\\s+plan\\b",
].join("|"), "i");
export function isStatementOfChangesRowName(n) {
  return STMT_OF_CHANGES_ROW.test(String(n || "").trim());
}

/* v220: IS THIS NAME A FRAGMENT OF NOTE TEXT? Asked POST-SELECTION (beside
 * isStatementOfChangesRowName), of the names the reader actually gets.
 *
 *  A. A WRAPPED LOAN-RATE TAIL. `isLoanNoteName` is right about whole loan
 *     descriptions, but its triggers want `interest rate` or a TWO-percent
 *     range, and a wrap hands the value to whichever half of the sentence sits
 *     on the value line: Lincoln National publishes `rates ranging from 3.25%
 *     to` at $39,574,892, National Fuel Gas `9.50%, with`, CRH `3.25% to 9.50%
 *     with maturities ranging until 2035` at $56.9M typed Company stock. The
 *     trigger here is a name that BEGINS with the rate (a fund name never
 *     does), and v131's own residue rule and LOAN_SECURITY veto decide —
 *     `3.12% Mass Mutual GIC` keeps its brand and its contract word.
 *  B. A NOTE SENTENCE QUOTING MONEY: `common stock of $1.2 million and $0.5
 *     million in 2025 and 2024, respec` (Ropcor, published as company stock).
 *     A holding's name never prices itself in words or pairs two dollar sums.
 *  C. A BARE STATEMENT CAPTION, whole-string: `Employees`, `Employers`,
 *     `Appreciation`, `Depreciation` — the Statement of Changes' own rows
 *     (NewMarket publishes `Appreciation` $48,958,795 from its stock-fund
 *     roll-forward and `Employees` $14,017,023, the 2024 deferrals). */
const NOTE_RATE_HEAD = /^\W*(?:(?:annual\s+)?(?:interest\s+)?rates?\s+(?:ranging|range[sd]?|varying|vary|varied)\s+from\b|(?:bearing\s+)?interest\s+(?:at|of)\s+\d|\d+(?:\.\d+)?\s*(?:%|percent)(?![\w%]))/i;
const NOTE_RATE_EXTRA = /\b(?:until|generally|cost|no|later|than|annually|notes?|various|is|are|was|were|\$0|0)\b/gi;
const NOTE_MONEY = /\$\s?\d+(?:\.\d+)?\s*(?:million|billion)\b|\$\s?\d[\d,]*(?:\.\d+)?\s+and\s+\$\s?\d|\btotal(?:ed|led)\s+\$\s?\d/i;
const NOTE_CAPTION = /^(?:employees?|employers?|appreciation|depreciation)[.:]?$/i;
/* `various` ALONE is not evidence: `2.79% Various` ($140,149,222) is a
 * benefit-responsive investment contract's rate and maturity column. It counts
 * only as `with various` or `various due/maturit…`. */
const NOTE_LOAN_EVIDENCE = /\b(?:rang(?:e|es|ed|ing)|vary|varying|repaid|repay\w*|secured|loans?|maturing|matures?|maturities)\b|\bwith\s+various\b|\bvarious\s+(?:due|matur)|\d\s*(?:%|percent)?\s*(?:to|-|–|through|or)\s*\d|(?:\bto|\bwith|\bfrom|[,;])\s*$/i;
export function isNoteFragmentRowName(n) {
  const s = String(n || "").trim();
  if (!s) return false;
  if (NOTE_CAPTION.test(s) || NOTE_MONEY.test(s)) return true;
  if (!NOTE_RATE_HEAD.test(s)) return false;
  /* A BOND HELD DIRECTLY ALSO BEGINS WITH ITS COUPON — `5.375% due 02/15/2031,
   * $20,000 par`, `4.625% interest; Due May 2034` — its issuer in the other
   * column. Read in a random 60 of what the first draft of this arm refused,
   * those are real holdings. A loan tail always says something a bond never
   * does: a RANGE of rates, a repayment / variation word, or it stops on the
   * connective the wrap cut it at (`… to`, `… with`, `… from`). */
  if (!NOTE_LOAN_EVIDENCE.test(s)) return false;
  /* LOAN_SECURITY names `notes?` — the word every loan row carries (`Notes
   * receivable`) — so it is asked of the name with that word removed. */
  if (LOAN_SECURITY.test(s.replace(/\bnotes?\b/gi, " "))) return false;
  const residue = s.replace(/\d+(?:\.\d+)?\s*(?:%|percent)/gi, " ")
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/\d+[-\/]\d+(?:[-\/]\d+)?/g, " ")
    .replace(LOAN_VOCAB, " ")
    .replace(NOTE_RATE_EXTRA, " ")
    .replace(/[^a-z]/gi, "");
  return residue.length < 4;
}
{
  const mustFire = ["rates ranging from 3.25% to", "9.50%, with", "3.25% to 9.50% with maturities ranging until 2035",
    "rates ranging from 4.17% to", "4.25% to 9.50% (cost $0)", "11.00% with", "rates varying from 4.25% to",
    "9.50%, maturing no later than 2035)", "interest of 4.25% to", "rates ranging from 4.25 to 9.50 percent",
    "3.25% to 9.50%, generally due through 2031.",
    "common stock of $1.2 million and $0.5 million in 2025 and 2024, respec",
    "Appreciation", "Employees", "Employers"];
  const mustNot = ["2.79% Various", "5.375% due 02/15/2031, $20,000 par", "4.625% interest; Due May 2034", "3.250% due 06/30/2027",
    "Mass Mutual – MM 30173, 3.12%", "3.12% Mass Mutual GIC", "Employer Stock Fund", "Employees' Stock Fund",
    "2.5% Guaranteed Interest Account", "4.25% to 9.50% Invesco Stable Value Trust", "Forfeiture Account",
    "Employer Securities", "Common stock; par value $0.01", "Net Appreciation Fund", "6% Fixed Account Contract"];
  for (const x of mustFire) if (!isNoteFragmentRowName(x)) throw new Error(`lib-4i: isNoteFragmentRowName must fire on ${JSON.stringify(x)}`);
  for (const x of mustNot) if (isNoteFragmentRowName(x)) throw new Error(`lib-4i: isNoteFragmentRowName must NOT fire on ${JSON.stringify(x)}`);
}

/* v185: THE v105/v110/v111 DOMINANCE FAMILY, LIFTED TO MODULE SCOPE SO IT CAN
 * BE ASKED TWICE — once inside the pass where it always was, and once about the
 * row set the READER actually gets, after v184's `collapseDoubleRender`. ONE
 * function, never two copies: a remembered copy of a shipped rule has produced
 * a wrong answer three times on this record, and the entire value of asking
 * twice is that both asks are the same question.
 *
 * The bodies are v105's and v110/v111's verbatim; only the home moved. */
function dominanceIsAggregate(funds) {
  const rows = (Array.isArray(funds) ? funds : []).filter((f) => f);
  const allSum = rows.reduce((a, f) => a + (+f.value || 0), 0);
  if (!(allSum > 0)) return { aggOnly: false, aggSplit: false };
  const topRow = rows.reduce((a, f) => ((+f.value || 0) > (a ? +a.value || 0 : -1) ? f : a), null);
  const topName = String((topRow && topRow.name) || "").trim();
  const aggOnly = !!topRow && (+topRow.value || 0) / allSum >= 0.9 &&
    (NOT_FUND_SHAPED.test(topName) || isGenericTypeName(topName));
  const aggRows = rows.filter((f) => AGG_DISCLOSURE.test(String(f.name || "").trim()));
  const aggSum = aggRows.reduce((a, f) => a + (+f.value || 0), 0);
  const aggSplit = aggRows.length >= 2 && aggRows.length <= 3 && aggSum / allSum >= 0.9;
  return { aggOnly, aggSplit };
}

export function isLoanNoteName(n) {
  const s = String(n || "");
  if (!LOAN_TEXT.test(s) && !RATE_RANGE.test(s)) return false;
  if (LOAN_SECURITY.test(s)) return false;
  const residue = s.replace(/\d+(?:\.\d+)?\s*(?:%|percent)/gi, " ")
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/\d+[-\/]\d+(?:[-\/]\d+)?/g, " ")
    .replace(LOAN_VOCAB, " ")
    .replace(/[^a-z]/gi, "");
  return residue.length < 4;
}

function wrapHeadOk(s) {
  const t = String(s || "").trim();
  if (t.length < 4 || !/^[A-Z0-9("'*]/.test(t)) return false;
  if (GENERIC_TYPE_NAME.test(t) || typeOnly(t)) return false;
  const residue = t.replace(TYPE_WORDS, " ").replace(/\s+/g, " ").trim();
  return residue.split(" ").filter(Boolean).length >= 2 || /\d/.test(residue);
}

/* v149 (queue item n): A CLASS SUBTOTAL BESIDE ITS OWN ITEMISATION, judged in
 * FILED ORDER at the leaves stage, before any view of the region is built.
 * Marriott (152,118 participants) files `COMMON STOCKS … 4,408,382,764` and
 * then the 443 stocks it totals; keeping both did two things: the published
 * sum double-counted, and the v77 restatement cut — which walks the filed
 * order until the cumulative sum reaches plan assets — reached it EARLY and
 * chopped off the 21 collective trusts that followed ($5.7B, the real menu).
 * No post-selection repair can recover a block the cut removed, so the
 * subtotal goes before the cut sees it.
 * A label is a name made only of class words; its run is the non-label rows
 * immediately after it (or before it, for totals printed under their items),
 * at least three rows, summing to 97–100.5% of the label (the parser loses a
 * few rows of any long itemisation). The Verizon trust's summary page — a
 * dozen class rows and nothing itemised in the region — is untouched, because
 * its neighbours are labels too and no run forms. */
const CLASS_ONLY_NAME = /^(?:(?:corporate|common|preferred|government|governmental|u\.?s\.?|treasury|agency|municipal|foreign|domestic|international|global|interest[- ]bearing|cash|equi[a-z]{4,9}|securities|stocks?|bonds?|debt|equit(?:y|ies)|debentures?|notes?|obligations?|loans?|participants?|receivables?|other|total|investments?|at|fair|value|contracts?|collective|common\/collective|pooled|separate|accounts?|registered|investment|compan(?:y|ies)|mutual|funds?|trusts?|guaranteed|insurance|synthetic|short[- ]term|fixed[- ]income|real\s+estate|exchange[- ]traded|variable|fixed|annuit(?:y|ies)|(?:non)?benefit[- ]responsive|custodial|general|and|&)(?![a-z0-9])[\s,.\-–—/()]*)+$/i;
const CLASS_NOUN = /(?:stocks?|bonds?|debt|securities|equit(?:y|ies)|loans?|cash|trusts?|accounts?|funds?|compan(?:y|ies)|contracts?|notes?|obligations?|debentures?|annuit(?:y|ies))\b/i;
export function isClassLabel(name) {
  const n = String(name || "").trim();
  return !!n && (GENERIC_TYPE_ANY.test(n) || GENERIC_TYPE_NAME.test(n) || (CLASS_ONLY_NAME.test(n) && CLASS_NOUN.test(n)));
}
export function subtotalIndices(rows) {
  const out = new Set();
  if (!Array.isArray(rows) || rows.length < 6) return out;
  const lab = rows.map((r) => isClassLabel(r && r.name));
  const runOk = (from, step, target) => {
    let s = 0, n = 0;
    for (let j = from; j >= 0 && j < rows.length && !lab[j]; j += step) {
      s += +rows[j].value || 0; n++;
      if (s > target * 1.005) return false;
    }
    return n >= 3 && s >= target * 0.97 && s <= target * 1.005;
  };
  for (let i = 0; i < rows.length; i++) {
    const v = +(rows[i] && rows[i].value) || 0;
    if (!v || !lab[i]) continue;
    if (runOk(i + 1, 1, v) || runOk(i - 1, -1, v)) out.add(i);
  }
  return out;
}

/* v181: A ROW THE FILING CALLS A SUBTOTAL IS NEVER A HOLDING.
 *
 * CVS Health (307,068 participants) publishes `Stable Value Fund Subtotal` at
 * $2,690,925,949 = 11.2% of its menu. v149 above cannot see it: that rule
 * demands the name be made ONLY of class words, and "Stable Value Fund
 * Subtotal" is not — nor is `FASB ASC 820 CATEGORY CODE 2 - SUBTOTAL`,
 * `Sub-total forwarded` or `Investments Subtotal`. Ten rows across ten plans /
 * 313,509 participants publish one today.
 *
 * THE WORD `total` IS REFUSED, AND THAT IS THE LOAD-BEARING GUARD. 8,487
 * published rows carry it and they are overwhelmingly REAL FUND NAMES — IBM's
 * `Total Stock Market Index` ($9.83B), Bank of America's `TOTAL RETURN
 * COLLECTIVE TRUST IV CLASS`, Google's `Total International Bond Index Fund
 * Institutional`, five Justworks Vanguard rows. Only an explicit `sub-total` /
 * `subtotal` counts. No fund in the store is named that.
 *
 * TWO OUTCOMES, AND WHICH ONE IS A QUESTION ABOUT THE ROW SET, NOT THE ROW —
 * which is why this runs at the leaves stage, in FILED ORDER, with the whole
 * region in hand and before any view (dedup, pair, restatement cut) is built:
 *
 *  - DROP, when the rows the subtotal covers are ALSO in the set. Then it is a
 *    double count and keeping it inflates the published menu. Read from the
 *    filings: Cwpm LLC prints `EI Fixed Account Series Class VI $296,302` and
 *    `FASB ASC 820 CATEGORY CODE 2 - SUBTOTAL $296,302` on consecutive lines;
 *    Douglas County prints `John Hancock Guaranteed Account $26,609` then
 *    `Sub-Total - Interest in Insurance Company General Account $26,609`. The
 *    leaves loop above already catches such a row when its run is TWO or more
 *    exact rows (`suffix === r.value`, j >= 2) or three or more (`leafSum`);
 *    a section whose single member is its own subtotal falls through all three
 *    tests. Run length 1 is allowed HERE and only here, because the name is
 *    what licenses it.
 *  - KEEP THE MONEY AND LET THE TYPE SAY WHAT THE ROW IS, when they are not.
 *    Main Street Radiology's schedule is paginated with running carry-forwards
 *    (`Sub-total forward 25,633,354` … `58,509,752` … `64,010,464` …
 *    `67,765,791`) and only the LAST page is in the winning region, so its
 *    $67,765,791 stands for holdings on pages that are not in the row set at
 *    all: 88.2% of the published menu. Deleting it would take the plan from
 *    99.2% of its assets to 11.7% with nothing on the page saying so — the
 *    v172/Apple regression exactly. The row keeps its filed name and its
 *    value and is RETYPED, so the page stops calling it a fund.
 *
 * Returns disjoint index sets so the caller cannot do both to one row.
 */
/* v182 adds a THIRD outcome to the two above — ABSORB. See the block comment
 * on `absorbRun` below; `absorb` maps a retyped subtotal's index to the
 * indices of the rows it swallows, and is disjoint from both sets above. */
export const SUBTOTAL_NAME = /\bsub-?totals?\b/i;
export function namedSubtotals(rows) {
  const drop = new Set(), retype = new Set(), absorb = new Map();
  if (!Array.isArray(rows)) return { drop, retype, absorb };
  const isSub = rows.map((r) => !!(r && r.name) && SUBTOTAL_NAME.test(String(r.name)));
  /* a run stops at another subtotal — a section's items are what lie between
   * two subtotal lines — and at the point the running sum passes the target,
   * so a long tail cannot be trimmed to fit. */
  /* EXACT, to the dollar, with only the leaves loop's own cents allowance
   * (one dollar per row of the run). v149's sibling rule tolerates 3% because
   * a long itemisation loses rows to wrapped names; here the tolerance is the
   * whole risk. The two proven double counts match to the dollar — Cwpm's
   * $296,302 and Douglas County's $26,609 — and the leaves loop above already
   * records that "real subtotals matched to the dollar in every case
   * examined, so exactness costs nothing". A loose bound is not local: it can
   * delete a row worth 11% of CVS Health's $30.1B plan on a run that happens
   * to land in a percentage window, which is the v172/Apple loss again. When
   * the sum is merely CLOSE the row is retyped instead, so the money stays on
   * the page either way and only the claim changes. */
  const runOk = (from, step, target) => {
    let s = 0, n = 0;
    for (let j = from; j >= 0 && j < rows.length && !isSub[j]; j += step) {
      s += +rows[j].value || 0; n++;
      if (Math.abs(s - target) <= n) return true;
      if (s > target + n) return false;
    }
    return false;
  };
  /* v182 (the CVS Health item): A SLEEVE'S OWN SUBTOTAL IS THE AGGREGATE, AND
   * ITS ITEMISATION IS NOT A MENU.
   *
   * v181 retyped CVS Health's `Stable Value Fund Subtotal` $2,690,925,949 and
   * deliberately left in place the rows it totals, because they did not match
   * it to the dollar. That was right and it left a PARTIAL DOUBLE COUNT:
   * 307,068 participants were shown the subtotal AND 132 of the securities
   * inside it — `ING GROEP NV`, `BANK OF MONTREAL`, `MASTER CREDIT CARD T 1A A
   * 144A` — as though they were menu options, with $2.69B counted twice.
   * Nobody picks BANK OF MONTREAL out of a 401(k) menu; it is an innard of the
   * plan's synthetic-GIC stable value fund, and the filing says so — its first
   * column is CVS's OPTION NAME and its Description column for that block
   * reads `Separately Managed Fund`.
   *
   * THE DOUBLE COUNT COSTS TWICE, AND THE SECOND COST IS WHY THIS RULE LIVES
   * HERE RATHER THAN POST-SELECTION. CVS files FIVE such option subtotals
   * ($2.69B stable value, $4.43B large cap core, $1.61B international equity,
   * $1.45B diversified bond, $0.72B small mid cap core) plus nine
   * single-fund options. Its real menu is 14 rows summing to $29.47B against
   * $30.09B of assets — ratio 0.979. The wide region that holds all of it
   * scores 1.315, because every subtotal is counted beside its own items
   * ($29.6B of investments read as $39.6B), so it falls out of the confidence
   * band and loses to a 0.801 PREFIX that contains only the stable value
   * block. Fixing the arithmetic post-selection leaves the winner at 13 rows /
   * 0.712 with the plan's SECOND LARGEST option, $4.43B of large cap core,
   * absent from the page. Correcting it in the leaves, where v181 and v149
   * already correct theirs, lets the honest region compete on an honest ratio.
   *
   * THE TEST IS ARITHMETIC AND A ROW COUNT — NOT A NAME VOCABULARY. The
   * shipped security shapes recognise only 29 of CVS's 98 synthetic-GIC rows,
   * because OCR truncates the issuer suffix their anchors need (`SUMITOMO
   * MITSUI FINANCIAL GROU`, `VOLKSWAGEN GROUP OF AMERI 144A,`) — the
   * under-match this project has documented, measured here before the rule was
   * written. What garbling cannot touch is that the run sums to the subtotal
   * and that the run is 132 rows long. A MENU DOES NOT HAVE 132 OPTIONS IN ONE
   * SUBTOTALLED BLOCK; an itemisation does. `>= 30` is the itemised-securities
   * fold's OWN flood gate, reused rather than re-chosen, and it is what keeps
   * every one of v181's cases untouched: Cwpm's 35-row menu and Douglas
   * County's 34 are exact matches that DROP, and the seven other retained
   * subtotals in the store have runs far shorter than 30.
   *
   * BOUNDS, each load-bearing and each aimed at a named failure on this
   * record:
   *   - the run is contiguous from the subtotal and stops at another subtotal,
   *     so a paginated carry-forward cannot chain across pages;
   *   - it stops the moment the running sum would pass the subtotal, so a long
   *     tail cannot be trimmed to fit (v181's rule, kept verbatim in spirit);
   *   - it must reach 90% of the subtotal, so a line standing for holdings
   *     that are NOT in the row set absorbs nothing — that is Main Street
   *     Radiology, whose `Sub-total forwarded $67,765,791` is 88.2% of its
   *     published menu and stands for earlier pages entirely absent from the
   *     region. Absorbing there would repeat the v172/Apple loss;
   *   - NO ABSORBED ROW MAY EXCEED 50% OF THE SUBTOTAL. v181's own comment
   *     warns a loose bound "can delete a row worth 11% of CVS Health's
   *     $30.1B plan"; this is the guard, and CVS's largest innard is 11.3% of
   *     its sleeve.
   * The subtotal KEEPS `Subtotal (not a holding)`, so app.js still refuses it
   * a ticker and an estimated expense ratio — retyping it would publish
   * `fundER("Stable Value Fund Subtotal")` = 0.35%, which v181 measured and
   * gated against. And the absorbed rows are not discarded: parseRows returns
   * them and parse4i puts them on the securities tab, where the page says they
   * are held inside separately managed accounts. */
  const absorbRun = (i, step, target) => {
    const run = [];
    let s = 0;
    for (let j = i + step; j >= 0 && j < rows.length && !isSub[j]; j += step) {
      const v = +rows[j].value || 0;
      if (v > target * 0.5) break;                    // a peer option, not an innard
      if (s + v > target * 1.005 + run.length + 1) break;
      s += v; run.push(j);
    }
    return run.length >= 30 && s >= target * 0.9 ? run : null;
  };
  for (let i = 0; i < rows.length; i++) {
    const v = +(rows[i] && rows[i].value) || 0;
    if (!v || !isSub[i]) continue;
    if (runOk(i - 1, -1, v) || runOk(i + 1, 1, v)) { drop.add(i); continue; }
    retype.add(i);
    /* v183 follow-up instrumentation (2026-09-27), and it is the reason the CVS
     * item could be settled in one cycle: print the arithmetic the absorb
     * decision turns on for EVERY retyped subtotal, in BOTH directions,
     * unbounded by the gates below — so a refusal names its own reason instead
     * of being inferred from the output rows. Reading the output had already
     * excluded the right answer twice on this defect family. Trace only; no
     * behaviour changes, so no PARSER_VERSION bump. */
    if (TRACE_ROWS) {
      for (const step of [-1, 1]) {
        let s = 0, n = 0, big = 0;
        for (let j = i + step; j >= 0 && j < rows.length && !isSub[j]; j += step) {
          const w = +rows[j].value || 0;
          if (s + w > v * 1.005 + n + 1) break;
          s += w; n++; if (w > v * 0.5) big++;
        }
        console.error(`[subtotal-run] ${JSON.stringify(String(rows[i].name).slice(0, 40))}=${v} dir=${step > 0 ? "fwd" : "back"} rows=${n} sum=${s} pct=${((s / (v || 1)) * 100).toFixed(4)} over50pct=${big}`);
      }
    }
    const run = absorbRun(i, -1, v) || absorbRun(i, 1, v);
    if (run) absorb.set(i, run);
  }
  /* a row may be claimed by only ONE subtotal, and never by a subtotal that is
   * itself being dropped or absorbed — otherwise two neighbouring sections
   * could each delete the other's rows. */
  {
    const claimed = new Set();
    for (const [i, run] of [...absorb]) {
      if (run.some((j) => claimed.has(j) || isSub[j] || drop.has(j))) { absorb.delete(i); continue; }
      for (const j of run) claimed.add(j);
    }
  }
  return { drop, retype, absorb };
}
/* the type a retyped subtotal carries. It is not a vehicle, so the frontend
 * must not price it or match it to a ticker — app.js gates on this string. */
export const SUBTOTAL_TYPE = "Subtotal (not a holding)";

/* v154: a TYPE phrase closing an issuer cell — see the two uses in parseRows and parse4i. */
/* v173: A PAGE-CONTINUATION MARKER IS NOT PART OF THE ISSUER.
 *
 * A schedule that runs past a page break repeats its group header with
 * "(continued)" on it, and the header-promotion gate below reads the whole
 * line. Two things then go wrong, and the second is the expensive one:
 *
 *   Common Collective Trust (continued):     -> iss "Common Collective Trust (continued)"
 *   Mutual funds (continued) Vanguard:       -> iss "Mutual funds (continued) Vanguard"
 *
 * The first is a TYPE LABEL that the marker smuggles past `typeOnly` — strip
 * the type vocabulary from "Common Collective Trust (continued)" and the
 * residue is "continued", nine characters, over the six-character floor — and
 * the word "Trust" then satisfies the corporate-token test on the next line.
 * So a phrase the parser refuses on every other page is promoted to issuer on
 * the continuation page alone. Td Bank US Holding publishes it on ELEVEN of
 * its twenty-three rows (47,196 participants); Fleetpride on twenty of
 * sixty-three; Illinois Institute of Technology on thirteen of seventy-one.
 *
 * Store-wide: 566 rows / 260 plans / 429,252 participants carry a marker in
 * the issuer, and a name prefixed with one matches nothing in the ticker
 * table, so the fee cell is blank on every one of them.
 *
 * The rule is to split at the marker and keep the LAST non-empty segment,
 * because the firm follows the marker when there is one ("Mutual funds
 * (continued) Vanguard" -> "Vanguard") and precedes it when there is not
 * ("Voya Retirement Insurance and Annuity Company (continued)" -> the firm).
 * Splitting rather than deleting is what makes both shapes come out right
 * with one rule; deleting the marker alone would leave "Mutual funds
 * Vanguard", which is a type label wearing a firm as a suffix.
 *
 * Nothing here decides whether the result is an issuer — the existing
 * typeOnly / CATEGORY_PHRASE / firm gate does that, now on a phrase it can
 * actually read. That is the point: this normalises the input to a shipped
 * predicate rather than adding a second predicate beside it. */
/* No `g` flag: split does not need it, and a global regex is stateful under
 * .test(), which is a trap for the next caller. */
/* v186: OCR READS THE CENTS DECIMAL POINT AS A COMMA, AND THE COMMA STRIP THEN
 * MULTIPLIES THE HOLDING BY A HUNDRED.
 *
 * Bekaert Corporation (1,698 ppl) files an Empower schedule with cents on every
 * row. On two of twenty-four rows the period came back from tesseract as a
 * comma:
 *
 *   IFTDINQ        1,126,139.55        1,148,605,88      <- filed  $1,148,605.88
 *   IPRUBKT        1,016,669.96        1,032,004,21      <- filed  $1,032,004.21
 *
 * `value = +vm[1].replace(/,/g, "")` turned those into $114,860,588 and
 * $103,200,421 — $215,880,400 of money that does not exist in a $177,569,529
 * plan. The filing PRINTS ITS OWN TOTAL, $171,753,696.22, and our published sum
 * was $387,634,084: 2.26x the schedule we were reading. The ratio guard refused
 * the lineup at 2.18, so nobody saw it; the plan lost its menu instead.
 *
 * THE TEST IS SYNTACTIC AND SELF-VALIDATING, WHICH IS WHY IT IS NOT A HOMOGLYPH
 * GUESS. In US grouping every group after the first is exactly three digits, so
 * a final group of exactly TWO cannot be a grouped number; the comma-decimal
 * convention would have printed `1.148.605,88`. `1,148,605,88` is not a number
 * in either convention, and the only thing it can be is a decimal point misread.
 * A legitimate value can never match, so no real holding can be shrunk.
 *
 * TWO DELIBERATE NARROWINGS, both measured rather than assumed.
 * (1) AT LEAST ONE FULL THREE-DIGIT GROUP is required. Allowing none also
 *     matches `291,20` — and the one corpus filing that produced it is OCR mush
 *     on a Schedule of Reportable Transactions (`Fund ETF | 191,20 | 291,20`),
 *     where no reading is defensible. The repair is confined to values that
 *     were at least $1,000 before it, which is where a 100x error does harm.
 * (2) THE LINE MUST SHOW A PROPER CENTS FIGURE of its own. This is the
 *     document's own evidence that the row prints cents, and it is what
 *     separates "a period was read as a comma" from the opposite error — OCR
 *     inserting a comma into a valid digit run, which would make the repair a
 *     100x UNDERSTATEMENT. Bekaert's two rows both carry `.55` / `.96` in the
 *     cost column. A cents row with no sibling figure keeps its wrong value:
 *     missing a repair is survivable, inventing one is not.
 *
 * Blast radius, measured before the bump: of 1,057 corpus filings exactly ONE
 * carries a line-terminal two-digit-final-group token, and it is Bekaert. */
const CENTS_COMMA = /^\d{1,3}(?:,\d{3})+,\d{2}$/;
const CENTS_PROPER = /\d\.\d{2}(?!\d)/;
function centsCommaValue(tok, line) {
  const s = String(tok).trim();
  if (CENTS_COMMA.test(s) && CENTS_PROPER.test(String(line))) {
    return +s.slice(0, s.lastIndexOf(",")).replace(/,/g, "");
  }
  return +s.replace(/,/g, "");
}

/* v174: a trailing footnote reference, one or two digits in parentheses. */
const FOOT_REF = /\s\(\d{1,2}\)$/;
/* v179/v180: a COST or UNIT-PRICE column welded onto the holding name, and the
 * one place a trailing amount genuinely belongs to the name. */
const TRAIL_MONEY = /\s*\$\s?[\d,]*(?:\.\d+)?\s*(?:\/\s*unit|per\s*unit)?\s*$/i;
const PAR_CTX = /\bpar(?:\s+value)?\b[^$]{0,12}$|\bpar\b\s*$/i;
function stripCostTail(name) {
  const s = String(name);
  const m = s.match(TRAIL_MONEY);
  if (!m || !m[0].trim()) return null;
  const head = s.slice(0, s.length - m[0].length);
  if (!head.trim() || PAR_CTX.test(head)) return null;
  const out = head.replace(/[\s,;:.\-]+$/, "").trim();
  return out.length < 3 ? null : out;
}
const CONT_MARKER = /\(\s*continued\s*\)|(?:^|\s)[-\u2013\u2014]\s*continued\b/i;
function CONT_HEADER(cs) {
  if (!/continued/i.test(cs)) return cs;
  const parts = cs.split(CONT_MARKER).map((p) => p.replace(/^[\s:,.()\u2013\u2014-]+|[\s:,.()\u2013\u2014-]+$/g, "").trim());
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].length >= 3) return parts[i];
  return "";
}
const ISS_TYPE_TAIL = /\b(?:variable annuit(?:y|ies)|registered investment compan(?:y|ies)|mutual funds?|pooled separate accounts?|separate accounts?|common\/?collective trusts?|collective (?:investment )?trusts?|insurance company general accounts?|master trust)\s*$/i;

const FORM_LINE = /^(?:\d[a-z]\(\d\)(?:\([A-Za-z]\))?|\([a-z]\)\s+(?:amount|total|common|preferred|all other|other)\b\.{0,3}|le\s+\d?\s*1f\b)/i;
/* v166: the ASC 820 reconciliation line. It belongs to the fair-value NOTE and
 * never to a line 4i schedule, so one such row is enough to say what a region
 * is. Kept deliberately narrow: the phrase must LEAD the name, and the
 * qualifier ("(practical expedient)", "(a)", an OCR smudge) may trail it. */
export const NAV_NOTE_ROW = /^(?:total\s+)?investments?,?\s+(?:measured|valued|carried|reported|stated)\s+at\s+(?:net asset value|nav|n\.a\.v\.)\b/i;
/* v205: THE SAME NOTE LABEL, UNDER THE OTHER THIRTEEN OPENINGS.
 *
 * The comment above says the phrase must LEAD the name, and that is exactly the
 * gap. Over all 1,730,931 stored rows the ASC 820 subtotal is filed under at
 * least fourteen openings, and `NAV_NOTE_ROW` reaches one of them: a bare
 * `hierarchy`, `Measured at Net Asset Value`, `Common collective trusts measured
 * at net asset value (…`, `Total assets at fair value`, `Assets in the fair
 * value hierarchy`, `CCT measured at net asset value (a)`, `net asset value
 * (NAV)`, `within fair value hierarchy`, `Instruments measured at NAV`, and
 * wrapped forms where the label's own words arrive out of order — Bank Of
 * Marin's `value hierarchy Investments measured at`, which publishes at 99.6% of
 * that plan's menu. Eleventh instance on this record of *a fix for one phrasing
 * of a class is not a fix for the class*.
 *
 * WHAT IT BUYS IS A REAL SCHEDULE, NOT A SUPPRESSION, and that is the whole
 * reason it is worth a version bump. Bank Of Marin's actual 23-holding schedule
 * IS in its filing, in a broken font encoding (`0123ÿ56ÿ71892` is "Bank of Marin
 * 401(k) Plan"), so `pdftotext` yields cipher and the only READABLE table is the
 * note. The note scores 0.910 against plan assets, which makes the parse
 * CONFIDENT, and fetch-4i's OCR fallback is gated on `!isConfident` — so the one
 * mechanism that can read the real schedule never runs. Rasterised and OCR'd by
 * hand the page reads perfectly: 23 holdings summing to the note's own
 * $51,612,335. Demoting the note TRIGGERS the read that recovers the schedule.
 *
 * TWO CONDITIONS, BOTH REQUIRED, AND THE SECOND IS THE SAFETY:
 *  (1) a note ANCHOR phrase is present — so a plain generic type name
 *      ("Common Collective Trust") cannot reach this and move `navNote`'s
 *      population; that row is `isGenericTypeName`'s business, not this one.
 *  (2) the RESIDUE is EMPTY: once the note's own words, the generic
 *      vehicle-class words and filler are removed, NOTHING is left. What the
 *      word list OMITS does the refusing, so a fund house, a product name or an
 *      entity survives and the row is spared.
 *
 * (2) exists because reading all 182 candidate names found that the caption is
 * routinely WELDED IN FRONT OF A REAL FUND: `Investment in Elliott
 * International Limited, measured at net asset value (a)` is a hedge fund;
 * `…(Net Asset Value Practical Expedient) Vanguard Retir…`, `…at net asset value
 * Principal LifeTime Hybrid 2…`, `Investments valued at NAV Federated Hermes
 * Capital Pres`, `Assets reported at NAV (practical expedient) MORLEY STABLE
 * VALUE`, `Invesco Stable Value Trust Class I - at NAV` and `Putnam stable value
 * common collective trust, at net asset value` are all REAL holdings carrying
 * the caption. A phrase test condemns the fund along with the caption.
 *
 * IT IS A UNION WITH THE SHIPPED ARM, NOT A REPLACEMENT. Those welded rows ARE
 * matched by `NAV_NOTE_ROW` today, and this predicate's residue test would
 * refuse eight of them — so taking the residue test alone would REMOVE existing
 * stmt marking. More marking withdraws menus and less marking publishes notes,
 * so neither direction is free; the union changes nothing already matched and
 * adds only unambiguous labels. By token, `hierarchy` is 17 distinct names / 31
 * rows with ZERO decoys; every decoy in the class lives under `net asset value`
 * and `at NAV`, which is why those two need the residue test and `hierarchy`
 * would not.
 *
 * v167's 25% MATERIALITY BAR AT THE CALL SITE IS UNTOUCHED and is load-bearing:
 * beneath a REAL menu the same words are a small footnote (Ford Gum files
 * `Investments measured at NAV*` twice, at 6.7% and 7.5% of a 29-row Fidelity
 * menu that v166 condemned whole, costing the plan its lineup). */
const FV_ANCHOR = new RegExp(
  "(?:measured?s?|valued?|carried|reported|stated)\\s+(?:at|using)\\s+(?:the\\s+)?(?:net\\s+)?"
  + "(?:net\\s+asset\\s+values?|nav|n\\.?a\\.?v\\.?|auv)\\b"
  + "|\\bat\\s+(?:the\\s+)?(?:net\\s+)?(?:net\\s+asset\\s+values?|nav)\\b"
  /* `hierarchy` ANYWHERE, not only leading. The motivating row is Bank Of
   * Marin's `value hierarchy Investments measured at` — the label's own words
   * arrived out of order and truncated, so neither "fair value hierarchy" nor a
   * leading "hierarchy" is present, and an anchored arm cannot reach the very
   * row this change is about. It is safe because it is MEASURED safe: over all
   * 1,730,931 stored rows the token appears in 17 distinct names / 31 rows and
   * every one is a note label — ZERO decoys — and the residue test still has to
   * agree, so a real fund that somehow carried the word would survive on its
   * own name. No registered fund or collective trust is named "hierarchy". */
  + "|\\bhierarch(?:y|ies)\\b"
  + "|\\bnet\\s+asset\\s+value\\s*\\(?\\s*(?:nav|practical\\s+expedient)"
  + "|\\btotal\\s+(?:assets|investments)\\s+(?:in|at)\\s+(?:the\\s+)?fair\\s+value\\b"
  + "|^\\s*within\\s+fair\\s+value\\b", "i");
/* the note's own words, the generic vehicle classes, and filler. Deliberately
 * does NOT carry a fund house, a product word (growth, index, 500, equity, bond,
 * retirement, savings, capital, preservation) or an entity suffix — that absence
 * is the protection, so a token added here must be priced against every real
 * holding it would newly admit. */
const FV_OK_WORD = new RegExp("^(?:"
  + "investments?|assets?|instruments?|holdings?|securit(?:y|ies)"
  + "|measure[sd]?|measures|valued?|carried|reported|stated"
  + "|at|using|as|a|an|the|in|of|and|or|to|by|on|with|for|per|including|incl"
  + "|net|nav|n|v|auv|value[sd]?|fair|contract|cost|market|estimated"
  + "|hierarch(?:y|ies)|practical|expedient|expedients|level|levels"
  + "|total|totals|subtotal|within|measurement|measurements|basis"
  + "|common|collective|collection|trusts?|cct|ccts|cit|cits|ctf"
  + "|separate|accounts?|pooled|interest|interests"
  + "|stable|funds?|target|date|dated|mutual|registered|compan(?:y|ies)"
  + "|variable|annuit(?:y|ies)|insurance|general|cash|equivalents?"
  + "|plan|plans|participant|participants|directed|held|other|all"
  + "|i|ii|iii|iv|shares?|units?|class|classes|non|lending"
  + ")$", "i");
/* PARKED, NO CALLER -- v205 AND ITS TWO CALL SITES WERE REVERTED 2026-10-28.
 *
 * This arm is specified, measured and HELD. It was committed with
 * `PARSER_VERSION = 205` and wired at `navSum` and the `best = bestMenu` swap,
 * which is NOT what "held" means: the push trigger covers this file, so the
 * next push to it without `[skip ci]` would have answered the version gap with
 * a full 3.5-hour re-parse at an unvalidated parser. A hold that lives only in
 * prose is not a hold -- the version constant is the statement that counts.
 *
 * What is missing before it can ship is a DISCRIMINATOR, not more vocabulary:
 * `parse-replay` reported 0 menus moved because its 324-filing cache does not
 * contain the 14 filings this touches, and the "most rows name a fund" test
 * built from `isGenericTypeName` + `NOT_FUND_SHAPED` calls Cisco 67% fund-named
 * when all nine of its rows are captions. Re-arm it ONLY with a replay over a
 * population that provably contains those 14, and a witness that spares Toro
 * (8,866 readers, 22 genuine funds) while still demoting Cisco (70,957).
 *
 * The function and its controls below are deliberately kept and still run at
 * import, so the work and its evidence stay tested while nothing calls it.
 * `docs/accuracy-log.md` 2026-10-28.
 */
export function isFvNoteRow(name) {
  const raw = String(name || "").trim();
  if (!raw) return false;
  if (NAV_NOTE_ROW.test(raw)) return true;          // the shipped arm, unchanged
  if (!FV_ANCHOR.test(raw)) return false;
  /* strip money, digits, footnote marks and punctuation, then ask what WORDS are
   * left. A trailing `(a)` / `(1)` / `*` / an OCR smudge is noise by
   * construction once digits and non-letters are gone — and a welded table row
   * (`hierarchy 10,457,936 $ 10,457,936 $ - $ - Investments measured at NAV`) is
   * reached for the same reason, correctly: it is the note's own line with its
   * columns glued on. */
  for (const w of raw.replace(/\$/g, " ").replace(/[\d][\d,. ]*/g, " ")
    .replace(/[^\p{L}\s]/gu, " ").split(/\s+/)) {
    if (w && !FV_OK_WORD.test(w)) return false;
  }
  return true;
}
/* v222: THE NOTE LABEL AS A PUBLISHED ROW — asked of the FINAL row set
 * (`dropNoteTextRows`), never of a region. This is `isFvNoteRow` WITHOUT its
 * union arm: the anchor plus an EMPTY residue only. The union arm is exactly
 * where the welded real holdings live (`Investments valued at NAV Morley
 * Stable Value`, `… Federated Hermes Capital`), and here the consequence is a
 * DELETED row rather than a demoted region, so only the unambiguous label may
 * reach it.
 *
 * Read in the filings (2026-12-25), the row is the fair-value note's subtotal,
 * and usually its two YEARS ADDED: Whataburger's `Investments measure at
 * NAV(A)` $27,957,904 = 13,141,911 (2025) + 14,815,993 (2024) — `measure`, so
 * NAV_NOTE_ROW never saw it — while the 4i names that holding GALLIARD STBLE
 * RTN C at 13,141,911; Advocare's `Stable value fund measured at NAV`
 * $20,442,427 = 10,160,713 + 10,281,714; Reinauer, Friendship Village, Arc
 * Tampa Bay the same. Where the whole published menu is the note (Eli Lilly
 * 86.8%, Kerry 88.7%, Bank Of Marin 99.6%, Cisco's OCR'd `Collective
 * Trusts(1) at NAV` 77.9%) removing it takes the parse out of the band, which
 * is what lets fetch-4i's OCR fallback (gated on `!isConfident`) read the real
 * schedule. Removal never sets or clears `stmt`, so no region changes places. */
export function isFvNoteLabel(name) {
  const raw = String(name || "").trim();
  if (!raw || !FV_ANCHOR.test(raw)) return false;
  for (const w of raw.replace(/\$/g, " ").replace(/[\d][\d,. ]*/g, " ")
    .replace(/[^\p{L}\s]/gu, " ").split(/\s+/)) {
    if (w && !FV_OK_WORD.test(w)) return false;
  }
  return true;
}
{
  for (const n of ["Investments measure at NAV(A)", "Stable value fund measured at NAV", "measured at NAV",
    "Collective Trusts(1) at NAV", "Investments at Net Asset Value", "hierarchy", "Instruments measured at NAV",
    "Investments valued using NAV as a practical expedient", "value hierarchy Investments measured at",
    "Common collective trust - stable value fund measured at net asset value (a)",
    "Pooled separate accounts , at net asset value", "Investments in Fair Value Hierarchy"]) {
    if (!isFvNoteLabel(n)) throw new Error(`lib-4i: isFvNoteLabel must fire on ${JSON.stringify(n)} — the ASC 820 note's own label`);
  }
  for (const n of ["Investments valued at NAV Morley Stable Value", "Investments valued at NAV Federated Hermes Capital",
    "Pooled separate accounts valued at NAV 500 Index Fund", "Invesco Stable Value Trust Class I - at NAV",
    "Putnam stable value common collective trust, at net asset value", "Common Collective Trust", "Mutual funds",
    "Galliard Stable Return Fund", "Investment in Elliott International Limited, measured at net asset value (a)"]) {
    if (isFvNoteLabel(n)) throw new Error(`lib-4i: isFvNoteLabel must NOT fire on ${JSON.stringify(n)} — a holding's own name survives the residue`);
  }
}
/* v222: FORM 5500 LINE 4a's CHECKBOX CAPTION AS A HOLDING. The Schedule of
 * Delinquent Participant Contributions prints, in its first column,
 *     Check here if late
 *      Participant Loan
 *     Repayments are            $96,135
 *     included:
 * and the dollar figure beside it is the LATE CONTRIBUTIONS total, never a
 * loan balance: over the 104 such rows on served menus (v221 store, 423,476
 * readers) the value equals the plan's Schedule H loans in ZERO cases
 * (Terrible Herbst: $96,135 here, $225,050 of loans; Kaiser $1,753,508 against
 * $527,808,289). v195 relabelled the family "Participant loans", which still
 * printed a false loan amount, so it is DROPPED, post-selection. A loan
 * description that happens to say how repayments are MADE (`4.25%-9.50%
 * repayments are weekly`) is not the caption and is spared. */
const LOAN_REPAY_CAPTION = /^\W*(?:mm\s+)?(?:\d{4}\s*[-–]\s*)?(?:check\s+here\s+if\s+late\s+)?(?:participant\s+)?(?:loan\s+)?repayments?\s+are(?:\s+(?:included\b.*|x\b.*))?$|^\W*(?:included|check\s+here\s+if\s+late(?:\s+participant)?(?:\s+loan)?)\s*:?\s*$/i;
export function isLoanRepayCaption(name) {
  return LOAN_REPAY_CAPTION.test(String(name || "").replace(/\s+/g, " ").trim());
}
{
  for (const n of ["Repayments are", "Loan Repayments are included:", "Repayments are Included Yes",
    "repayments are included: X X", "Check here if Late Participant", "Included:", "Included",
    "Repayments Are X", "2022 - loan repayments are included", "mm Repayments are",
    "Repayments are included: $519,719", "Repayments are Included  For the Year Ended 12/31/25"]) {
    if (!isLoanRepayCaption(n)) throw new Error(`lib-4i: isLoanRepayCaption must fire on ${JSON.stringify(n)} — line 4a's checkbox caption`);
  }
  for (const n of ["4.25%-9.50% repayments are weekly -0", "Participant loans", "Notes receivable from participants",
    "Repayments are made through payroll deductions", "Included Growth Fund"]) {
    if (isLoanRepayCaption(n)) throw new Error(`lib-4i: isLoanRepayCaption must NOT fire on ${JSON.stringify(n)}`);
  }
}
/* IMPORT-TIME CONTROLS. The union property and the decoy refusals are asserted
 * rather than described, because this predicate's whole safety is which names it
 * does NOT reach, and a comment asserting that is not executed by anything. */
{
  const mustFire = [
    "value hierarchy Investments measured at",          // Bank Of Marin, 99.6% of its menu
    "hierarchy", "Hierarchy", "Value Hierarchy",
    "Measured at Net Asset Value",
    "Investments measured at net net asset value (a)",
    "Common collective trusts measured at net asset value (including stable value",
    "Total assets at fair value", "Assets in the fair value hierarchy",
    "Investments in the fair value hierarchy", "within fair value hierarchy",
    "net asset value (NAV)", "CCT measured at net asset value (a)",
    "Instruments measured at NAV", "Total investments at fair value",
    "hierarchy Investments measured at net",
    "hierarchy 10,457,936 $ 10,457,936 $ - $ - Investments measured at NAV",
    "Investments measured at net asset value (a)",      // the shipped arm's own
  ];
  const mustNot = [
    /* a real holding carrying the caption. Each is a live stored name, and the
     * residue test is the only thing between this rule and the fund. */
    "Common Collective Trusts (Net Asset Value Practical Expedient) Putnam, Large",
    "Common Collective Trust (Net Asset Value Practical Expedient) Vanguard Retir",
    "Collective Investment Trust (Net Asset Value Practical Expedient) Fidelity M",
    "Common Trust Funds (at net asset value) T. Rowe Price Retirement Blend Funds",
    "Collective investment trusts, at net asset value Principal LifeTime Hybrid 2",
    "Pooled separate account, at net asset value Principal Strategic Asset Manage",
    "Putnam stable value common collective trust, at net asset value",
    "Invesco Stable Value Trust Class I - at NAV",
    "Common/Collective Trusts - Net Asset Value Target Retirement 2020 Trust II",
    "Retirement Savings Trust (at net asset value)",
    /* and a plain generic type name, which must stay isGenericTypeName's */
    "Common Collective Trust", "Mutual funds", "Separate accounts",
  ];
  for (const n of mustFire) if (!isFvNoteRow(n)) throw new Error(`lib-4i: isFvNoteRow must fire on ${JSON.stringify(n)} — the ASC 820 note's own label`);
  for (const n of mustNot) if (isFvNoteRow(n)) throw new Error(`lib-4i: isFvNoteRow must NOT fire on ${JSON.stringify(n)} — it names a real holding or a plain type caption`);
  /* the UNION property, asserted: nothing the shipped arm matches may be lost */
  for (const n of ["Investments valued at NAV Federated Hermes Capital Pres",
    "Investments measured at net asset value U.S.", "Investments measured at NAVⁱ",
    "Investment in Elliott International Limited, measured at net asset value (a)"]) {
    if (NAV_NOTE_ROW.test(n) && !isFvNoteRow(n)) throw new Error(`lib-4i: isFvNoteRow is not a superset of NAV_NOTE_ROW — ${JSON.stringify(n)}`);
  }
}
/* v155 part 2: a `(N)` prefix is a Schedule H LINE only when what follows is
 * that line's own text — `(3) Other`, `(8) Participant loans`, `(14) … held in
 * insurance company general account`, `(2) From this plan`. Filings also
 * footnote real rows that way (`(1) JPMorgan US Equity R6`, Conditioned Air's
 * 34 rows; Central City Concern's 32), and the first draft of this rule
 * withdrew both menus in run #386. The marker is stripped and the row kept
 * unless the remainder is Schedule H vocabulary or a class label. */
const SCHED_H_ITEM = /^(?:other\b|from this plan|to this plan|[a-z]*\)?\s*held in insurance|participant loans?\b|loans? \(other|u\.?s\.? government|employer(?:-related)? securit|value of|interest[- ]bearing cash|corporate (?:debt|stocks?)|partnership|real estate|registered investment|common\/?collective|pooled separate|master trust|103-12|net (?:income|assets)|total\b|specify|x\s+d\b)/i;

/* v155: a dead-heat tie-break between two renderings of one schedule — the
 * share of rows with a lowercase letter (mixed case beats ALL-CAPS
 * abbreviation) and the mean name length against 40 (fuller beats clipped),
 * each half; 0..1, scaled by 0.002 at the score so it never outweighs a row. */
function nameQuality(rows) {
  if (!Array.isArray(rows) || !rows.length) return 0;
  /* v156: LENGTH was the wrong second signal — run #386 measured 775 render
   * swaps and length picked the abbreviated recordkeeper render as often as
   * not (`Blue Chip Growth` → `FIDELITY BLUE CHIP GRTH K6 FD`, `Principal
   * Fixed Income Account` → `Prin Fixed Income 401(a)/(k)`): the longer
   * string carried more house prefix and class suffix, not more words. The
   * share of tokens that contain a vowel measures abbreviation directly
   * (`Vgd Trgt Rtmt` has none) and is what a reader means by readable. */
  let lower = 0, toks = 0, vowel = 0;
  for (const r of rows) {
    const n = String(r.name || ""); if (/[a-z]/.test(n)) lower++;
    for (const t of n.split(/[^A-Za-z]+/)) { if (t.length < 2) continue; toks++; if (/[aeiouy]/i.test(t)) vowel++; }
  }
  return 0.5 * (lower / rows.length) + 0.5 * (toks ? vowel / toks : 0);
}

/* v224 (lineup A): A NAME THAT WRAPS DOWNWARD WHILE THE NEXT ROW HAS NO WRAP
 * OF ITS OWN — the continuation belongs to the row ABOVE.
 *
 * The buffer model below reads a valueless line as the HEAD of the next value
 * row (Amgen, Walmart). Nelnet, Lineage and Amentum lay the schedule out the
 * other way: each value line carries the whole identity + description head,
 * and the fund's second line (its share class, `Admiral`, `Institutional
 * Shares`, `Premium Class`, `Management Trust Company`, the type cell's
 * `Trust`) sits UNDER it. Read upward, every class word moved one fund down:
 * Lineage showed `Retail Class Vanguard Mid-Cap Index Fund` with VIMAX where
 * the filing says Institutional (VMCIX); Amentum's `Institutional Shares
 * BlackRock Small Cap Value Fund II` reached PPVIX, another house; Nelnet's
 * `Wayne Berve` (an annuity's owner) welded onto `Vanguard Growth Index Fund
 * Instl` and $101M became "Participant brokerage holdings".
 *
 * The rewrite moves such a line back INTO the cell it continues, on the value
 * line above, so every later stage reads a one-line row. The decision is made
 * per RUN of rows (see pass 2 below); a line READS AS A TAIL on two pieces of
 * evidence:
 *   - the line is one cell, sits under a text cell of the value line above
 *     (±2 columns), and reads as a continuation — it opens with a share-class
 *     or vehicle word (`Shares`, `Class K`, `Instl`, `Trust`), a lowercase
 *     word (`fbo …`), an institution suffix under the identity cell
 *     (`Management Trust Company`), or names a share class the cell above
 *     does not (`Markets Fund; Class Z`) — and never ends with a hyphen;
 *   - the NEXT value line has its OWN cell in that column, and that cell is
 *     a head (capitalised, not itself a fragment), so it is not missing the
 *     text. A group ended by a blank is v220's `_dd` shape and is left alone.
 * Hard refusals (a hyphen-ended head, a total, a multi-word type line, a tail
 * that makes the name a firm) keep a line as filed whatever its run decides. */
/* a VALUE cell as the row parser reads one: three or more digit characters (valueRe) */
const DW_MONEY = /^\$?\s*\(?\d[\d,]{2,}(?:\.\d{1,2})?\)?\**$/;
const DW_TAIL_START = /^(?:fund|funds|fd|shares?|shs|shr|class|cl|institutional|instl|inst'?l|inst|investor|inv|admiral|adm|premium|prem|retail|service|svc|advisor|select|series|portfolio|port|trust|tr|units?|plus|r-?\d|k\d?|i{1,3}|iv|y|z|cit|idx)(?![a-z])/i;
const DW_INST_TAIL = /^(?:company|co\.?|corporation|corp\.?|inc\.?|llc|l\.l\.c\.|n\.\s?a\.?|ltd\.?|l\.?p\.?|management(?:\s+trust)?(?:\s+company)?|trust\s+company|asset\s+management|investments?|advisors?|group|bank)(?![a-z])/i;
const DW_TYPE_TAIL = /^\(?(?:trusts?|funds?|registered investment compan(?:y|ies)|investment compan(?:y|ies)|(?:pooled )?separate accounts?|(?:group )?annuity contracts?|(?:common[\/ ]?)?collective (?:investment )?trusts?(?: funds?)?|mutual funds?|common stocks?|money market(?: funds?)?)(?:\s*\([^)]*\))?\s*$/i;
/* a target-date VINTAGE opening a line is a tail (`2055 Trust II`), never a head */
const DW_VINTAGE = /^(?:19|20)\d\d\b/;
/* a share class stated at the END of the line (`Markets Fund; Class Z`,
 * `Index Fund: Inst'l Shr`, `Insights CIT; Cl Inst 1`, `Founders Class`) */
const DW_CLASS_IN = /(?:\b(?:class|cl)(?:\s+[a-z0-9-]{1,4})?|\bshares?|\bshr|\binst'?l|\binstl|\badmiral|\bpremium|\binstitutional|\bk6|\br6|\binst\s+\d)\s*$/i;
/* cells = runs separated by 2+ spaces (pdftotext's narrowest column gap) */
function dwCells(line) {
  const out = [];
  const re = /\S+(?: \S+)*/g;
  for (let m = re.exec(line); m; m = re.exec(line)) out.push({ t: m[0], col: m.index, end: m.index + m[0].length });
  return out;
}
function dwTextCell(c) {
  const t = c.t;
  if (/^(?:[*^†‡#]+|[a-z]|\(?[a-z]\)|n\/[ra]|\*\*|-+|\$|-0-)$/i.test(t)) return false;
  if (/^[\s$()\d,.*%-]+$/.test(t)) return false;
  return /[A-Za-z]{2}/.test(t);
}
export function reattachDownWraps(section) {
  const L = section.map((l) => String(l).replace(/\t/g, "    "));
  const isVal = (s) => { const c = dwCells(s); return c.length >= 2 && DW_MONEY.test(c[c.length - 1].t) && c.some(dwTextCell); };
  /* pass 1: every value line, the valueless lines under it, and whether the
   * NEXT value line follows them directly (`b`) or a blank ends them */
  const ents = [];
  for (let i = 0; i < L.length; i++) {
    if (!L[i].trim() || !isVal(L[i])) continue;
    let j = i + 1;
    while (j < L.length && L[j].trim() && !isVal(L[j])) j++;
    const b = j < L.length && L[j].trim() ? L[j] : null;
    ents.push({ i, j, grp: L.slice(i + 1, j), b });
  }
  /* judge one group: null = it may not move at all (a hard refusal); else the
   * plan, and whether it ALSO reads as a tail on its own (`tail`) */
  const judge = (e) => {
    const aCells = dwCells(L[e.i]).filter(dwTextCell);
    const bCells = e.b ? dwCells(e.b).filter(dwTextCell) : [];
    if (!e.grp.length || e.grp.length > 3 || !aCells.length) return null;
    const plan = [];
    let tail = true;
    for (const g of e.grp) {
      for (const gc of dwCells(g)) {
        /* the second render of a `b`-marked schedule glues the marker to the
         * wrap (`Opportunities Fundb`, Medical Solutions); left on, the two
         * renders no longer dedup and the fund is counted twice */
        const t = gc.t.replace(/\b(Fund|Trust|Shares|Class|Portfolio|Index)b$/, "$1");
        if (t.length > 60 || /-$/.test(t) || /^(?:sub|grand )?totals?\b/i.test(t) ||
            SKIP_ROW.test(t) || DATE_LINE.test(t) || /^[\d$,.()\s*-]+$/.test(t)) return null;
        const ci = aCells.findIndex((c) => Math.abs(c.col - gc.col) <= 2);
        if (ci < 0) return null;
        const cell = aCells[ci];
        const isFirst = ci === 0;
        if (e.b) {
          const bc = bCells.find((c) => Math.abs(c.col - cell.col) <= 2);
          if (!bc || !/^[A-Z("'*]/.test(bc.t) || DW_TAIL_START.test(bc.t) || DW_VINTAGE.test(bc.t) ||
              (isFirst && DW_INST_TAIL.test(bc.t))) return null;
        }
        /* A TYPE line under the description cell is the row's TYPE, never its
         * name. A one-word one (Nelnet's `Trust` under `Common Collective`) is
         * consumed so it cannot weld onto the next row. A longer one
         * (`Registered Investment Company`, `separate account (group annuity
         * contract)`) leaves the group as filed: appended, it changed which
         * column names the fund and Iberia's 26 pooled accounts merged into
         * one `Participation in an insurance company pooled separate account`;
         * dropped, the rows lost the type the old reading gave them. */
        const isType = !isFirst && /[a-z]{3}/i.test(t) && (DW_TYPE_TAIL.test(t) || typeOnly(t) || typeOnly(cell.t + " " + t));
        if (isType && /\s/.test(t)) return null;
        /* a tail that turns a fund name into a FIRM (`Vanguard Target Retirement`
         * + `2020 Investment` ends in an institution word) would hand the name
         * to the type cell; only a deliberate institution tail may do that */
        if (isFirst && !DW_INST_TAIL.test(t) && isHouseName(cell.t + " " + t) && !isHouseName(cell.t)) return null;
        const tailish = DW_TAIL_START.test(t) || /^[a-z]/.test(t) || /^[A-Za-z0-9]{1,3}$/.test(t) || DW_VINTAGE.test(t) ||
          /(?:[;,:&\/]|\b(?:and|of|the|for|in))$/i.test(cell.t) ||
          (isFirst && aCells.length > 1 && DW_INST_TAIL.test(t)) ||
          (DW_CLASS_IN.test(t) && !DW_CLASS_IN.test(cell.t) && !isHouseName(t)) || isType;
        if (!tailish) tail = false;
        plan.push({ ci, t, drop: isType });
      }
    }
    return plan.length ? { plan, tail, aCells } : null;
  };
  /* pass 2: BLOCKS. A layout wraps the same way down a whole run of rows, so
   * the direction is decided per run (value lines chained with no blank
   * between them), never per row: applying it to some rows of a run and not
   * others re-pairs names one row off (Enhanced Environmental's 20 American
   * Funds options, where `…Growth Opportunities Z` reads as a head on its own
   * and `…New World R6` as a tail). A run moves when it has two or more
   * wrapped groups and at least 60% of them read as tails on their own; then
   * every group in it that passes the hard refusals moves, the run's last
   * (blank-ended) group included. A run with ONE wrapped group moves only if
   * that group reads as a tail AND the next value line follows it directly —
   * a lone blank-ended group is v220's `_dd` shape (ConocoPhillips' twelve
   * vintages) and stays as filed. */
  const moves = new Map();
  for (let k = 0; k < ents.length;) {
    let m = k;
    while (m + 1 < ents.length && ents[m].b && ents[m + 1].i === ents[m].j) m++;
    const run = ents.slice(k, m + 1);
    const wrapped = run.filter((e) => e.grp.length);
    const judged = wrapped.map((e) => [e, judge(e)]);
    const tails = judged.filter(([, v]) => v && v.tail).length;
    if (wrapped.length >= 2 && tails / wrapped.length >= 0.6) {
      for (const [e, v] of judged) if (v) moves.set(e.i, [e, v]);
    } else if (wrapped.length === 1 && judged[0][1] && judged[0][1].tail && judged[0][0].b) {
      moves.set(judged[0][0].i, judged[0]);
    }
    k = m + 1;
  }
  const out = [];
  for (let i = 0; i < L.length; i++) {
    const mv = moves.get(i);
    if (!mv) { out.push(section[i]); continue; }
    const [e, { plan, aCells }] = mv;
    /* insert right-to-left so earlier cell offsets stay valid */
    let line = L[i];
    for (const ci of [...new Set(plan.map((p) => p.ci))].sort((x, y) => y - x)) {
      const add = plan.filter((p) => p.ci === ci && !p.drop).map((p) => p.t).join(" ");
      if (!add) continue;
      /* a cost cell glued to the name with one space (`…Growth N/R`) stays last */
      const nr = / N\/[RA]$/i.exec(aCells[ci].t);
      const end = aCells[ci].end - (nr ? nr[0].length : 0);
      line = line.slice(0, end) + " " + add + line.slice(end);
    }
    out.push(line);
    i = e.j - 1;
  }
  return out;
}
export function parseRows(section, opts = {}) {
  section = reattachDownWraps(section);
  const rows = [];
  let sdba = false;
  let nameBuf = [];
  /* v132: the last buffered line before a BLANK gap, kept for exactly one
   * consumer — the bare-house-name row below. Cleared by any non-blank line. */
  let gapBuf = null;
  let curSection = "";
  /* v126: the ISSUER-HEADER form of a section. A 4i schedule may name the firm
   * once on its own line and then indent the products under it:
   *     T. Rowe Price Associates, Inc:
   *           Retirement 2030 Fund      Common collective trust    321,301
   * The children then carry no identity of their own, so "Retirement 2030
   * Fund" names no specific fund and resolves no ticker. Tracked separately
   * from curSection because the other curSection branches are TYPE headers
   * ("Common collective trusts", "Corporate stocks"), which must never be
   * published as an issuer. */
  let curIss = "";
  /* the header's own indentation. Its children are INDENTED under it; the
   * schedule returns to the header's column when the block ends. Without this
   * the issuer leaks: US Foods lists T. Rowe Price's vintages indented, then
   * returns to column 0 for "Spartan 500 Index Fund Class C" - a FIDELITY
   * fund, which inherited "T. Rowe Price Associates, Inc" and would have been
   * published under the wrong firm. Attributing a holding to a house that does
   * not run it is the v103 glued-header defect in a new place. */
  let curIssIndent = -1;
  // a valueless "Total ..." line means the subtotal WRAPPED: its value arrives
  // on the next short line ("Total Registered Investment" ↵ "Companies  613,913,288")
  let totalWrap = false;
  /* v169: the same wrap, for the statement caption rather than the subtotal.
   * "OTHER CHANGES IN NET ASSETS — Net appreciation in fair value of" ↵
   * "investments   1,183,858   1,470,493" (UPS, 145,125 participants): the
   * caption is refused by SKIP_ROW and its VALUE LINE reads only the noun the
   * caption was reaching for, so a $1,470,493,000 statement figure published
   * as a holding. Set only when the caption ENDS mid-phrase, which is what
   * makes the next line its continuation and not a row of its own. */
  let stmtWrap = false;
  /* v220: A NAME THAT WRAPS DOWNWARD, BELOW ITS OWN VALUE LINE, AND IS ENDED BY
   * A BLANK. ConocoPhillips (730400345|022, 60,000+ ppl) files
   *     1,644,623   Vanguard Target Retirement   ** $   136,060
   *                 2020 Trust
   *     (blank)
   * twelve times. The buffer model reads a line ABOVE its value line as the
   * head of a wrap; this one sits BELOW, the blank clears it, and the twelve
   * vintages kept only `Vanguard Target Retirement` — and SUMMED into one
   * $2,157,874,000 holding (27% of the plan; the 11-K tags each trust). The
   * tail is not reunited with the name (that would rewrite every wrapped name
   * in the corpus); it is recorded as the row's `_dd`, the v160 key that says
   * "the filing distinguished these", so rows with DIFFERENT tails can no
   * longer sum, and the post-pass names a collision by its own tail.
   * Narrow by construction: every non-blank line since the row must be in the
   * buffer (nothing else intervened), each a single cell no further left than
   * the row itself, and a v132 orphan that the NEXT row consumes is taken back. */
  let tailRow = null, tailLead = -1, sinceRow = 0, gapOwner = null;
  /* v130: a buffered line remembers WHERE its cells sit, because that is what
   * says whether a wrap belongs to the identity column or the description
   * column. `col` is the line's first character, `dcol` its description cell. */
  const mkBuf = (txt, col, rn) => {
    const bs = splitNameDesc(txt);
    const dcol = bs.descCol ? rn.indexOf(bs.descCol, col + bs.nameCol.length) : -1;
    /* `wide` = the line v129 refused to buffer at all, because its 90-char cap
     * counted the inter-column padding. Such a line may be REUNITED with the
     * value line it wrapped onto (the down-wrap branch, which takes one cell of
     * it), but it may never be glued in front of a name as free text: letting
     * it do that fabricated a $1.82B "Plan 13" row for Colgate-Palmolive and
     * turned twelve of Delta's brokerage rows into address-and-fee soup, both
     * of which then cleared the confidence band. Measured on the corpus before
     * the restriction: 2 plans / 121,336 participants would have been published
     * that way. A wider buffer is not a free improvement. */
    return { t: txt, col, name: bs.nameCol, desc: bs.descCol || "", dcol, wide: txt.length >= 90 };
  };
  // values may carry cents ("$175,869,410.45" — Eaton Savings Trust files its
  // whole menu that way); capture the dollars, tolerate the cents. Rates like
  // "10.50" stay out: the capture needs 3+ digit/comma chars before the dot.
  // millions-stated schedules (PPG "($ in millions)") print 1-2 digit
  // holding values ("JP Morgan Equity Income Fund   57") — allow them ONLY
  // when the caller saw the millions marker, so ordinary regions can't grow
  // fake rows from stray digits
  const valueRe = opts.smallValues
    ? /\$?\s*([0-9][0-9,]*(?:\.\d{1,2})?)\s*$/
    : /\$?\s*([0-9][0-9,]{2,})(?:\.\d{1,2})?\s*$/;

  /* v223: lines that list a provider or transferor plan beside its EIN, in a
   * run of two or more (blank lines between them allowed) — see the guard in
   * the loop. */
  const einRun = new Set();
  {
    const EIN_LINE = /[A-Za-z]{2}.*\s\d{2}-\d{7}(?:\s+\d{3})?\s*$/;
    const NOT_LIST = /\bein\b|\bplan\s*(?:#|no\.?|number)|employer identification/i;
    const hit = section.map((l) => EIN_LINE.test(String(l)) && !NOT_LIST.test(String(l)));
    const near = (i, d) => { for (let j = i + d, k = 0; j >= 0 && j < section.length && k < 3; j += d, k++) { if (hit[j]) return true; if (String(section[j]).trim()) return false; } return false; };
    hit.forEach((h, i) => { if (h && (near(i, -1) || near(i, 1))) einRun.add(i); });
  }
  for (let li = 0; li < section.length; li++) {
    const raw = section[li];
    // leading "*" is the party-in-interest marker on holding rows — drop it
    // before matching so starred holdings aren't mistaken for footnotes.
    // trailing "**" (assets >5% of plan) hides the line-terminal value, and
    // trailing footnote-letter runs — "442,273,650 (a), (b), (c)" (GE
    // Vernova) — hide it the same way. Strip the letters ONLY after a
    // comma-grouped number: an unconditional strip turned "…401(a)" into
    // "…401", whose bare digits parsed as a value — that let a wrapped
    // "Total … Matching Program $1.1B" subtotal through as a holding and
    // let form-page "401(k)" lines fake rows that suppressed OCR.
    const rawIndent = (/^[ \t]*/.exec(raw) || [""])[0].replace(/\t/g, "    ").length;
    /* v130: the COLUMN a line's text starts in, past the party-in-interest
     * marker. A wrapped line has to be attributed to the column it sits
     * under — see the descPre block below — and that needs a real character
     * offset, not just an indent depth. */
    const rawNorm = raw.replace(/\t/g, "    ");
    const lead = (/^\s*(?:[*^]|#(?=\s))?\s*/.exec(rawNorm) || [""])[0].length;
    /* block ended: this row sits at or left of the header that opened it */
    if (curIss && raw.trim() && rawIndent <= curIssIndent) { curIss = ""; curIssIndent = -1; }
    /* v150 (queue item p): `^` is the party-in-interest mark in another
     * template — BAE `[^ The Vanguard Group]`, `Fidelity 500 Index Fund ^`,
     * `^ Empower Guaranteed Interest Fund`; 2,038 name rows + 38 issuers /
     * 164 plans / 476,133 ppl carried it. Same treatment as `*`. */
    let t = raw.trim().replace(/^(?:[*^†‡]+|#(?=\s))\s*/, "").replace(/\s*[*^†‡]{1,3}\s*$/, "")
      .replace(/([0-9]{1,3}(?:,[0-9]{3})+)(?:\s*[,.]?\s*\(\s*[a-z]\s*\)){1,4}\s*$/i, "$1")
      /* v146: a lone FOOTNOTE LETTER in column (a) — "b        JP Morgan
       * JP Morgan Mid Cap Growth Fund   N/R   22,050,627" in a filing's second
       * render — became the identity cell, pushed the house into the
       * description, and the double-render dedup then kept the LONGER name:
       * "JP Morgan JP Morgan Mid Cap Growth Fund" on 238 plans / 486k ppl.
       * Same treatment as the party-in-interest `*` above. */
      /* …but only on a row with TWO cells after the letter: the Form 5500
       * cover page also starts lines with a letter ("a   Name of Plan
       * Sponsor…", "b   Qvale Auto Group, Inc.   94-…"), and stripping those
       * made a cover line a $6.4M holding and cost Qvale its 22-row menu
       * (run #381). A 4i data row carries identity AND description. */
      .replace(/^[a-z]\s{3,}(?=\S[^\n]*\S\s{3,}\S)/, "");
    /* v132: A BLANK LINE STILL ENDS THE NAME BUFFER — but remember the last
     * line across the gap, for the one case that needs it (see `gapIn` below).
     * One recordkeeper template prints the fund in the DESCRIPTION column, then
     * three or four blank lines, then the identity+value line carrying only the
     * fund family:
     *
     *                                   Vanguard Target Retirement 2035 Fund
     *
     *
     *        Vanguard                          0            2,775,373
     *
     * The blank clears the buffer, every row falls back to the identity, and
     * each vintage is published as "Vanguard" — which then MERGE into one
     * holding at 95% of the plan (Bell Nursery, 1,991 participants). */
    if (!t) {
      if (nameBuf.length) gapOwner = null;
      if (tailRow && nameBuf.length && nameBuf.length === sinceRow && !tailRow._dd &&
          nameBuf.every((b) => !b.wide && !/\s{3,}/.test(b.t) && b.col >= tailLead - 3 && b.t.length <= 50 &&
            /[a-z]{2}/i.test(b.t) && !/^(?:sub|grand )?totals?\b/i.test(b.t.trim()) && !SKIP_ROW.test(b.t.trim()) &&
            !DATE_LINE.test(b.t.trim()))) {
        tailRow._dd = nameBuf.map((b) => b.t.trim()).join(" ").slice(0, 60);
        gapOwner = tailRow;
      }
      tailRow = null; sinceRow = 0;
      if (nameBuf.length) { const lb = nameBuf[nameBuf.length - 1]; if (!lb.wide) gapBuf = lb; }
      nameBuf = []; continue;
    }
    sinceRow++;
    /* every NON-blank line consumes the carried-over orphan, so it can only
     * ever reach the next value row and only when nothing else intervened */
    const gapIn = gapBuf; gapBuf = null;
    const gapOwnerIn = gapOwner; gapOwner = null;
    // an auditor's letterhead is not a holding: "Tel: 813 273-8300" parsed
    // as an $8.3M fund on MetLife's fallback filing (the phone's last four
    // digits read as a thousands-scaled value). The separator is required —
    // "TELUS Corp" and "Tel Aviv Stock Exchange" are real issuers (v110).
    if (/^(?:tel|fax|telephone)\s*[:.]/i.test(t)) { nameBuf = []; continue; }
    /* v220: ...and the letterhead's OTHER column. S&P Global (131026995|002)
     * prints the auditor's block two-up — `Ernst & Young LLP    Tel: +1 212
     * 773 3000` / `One Manhattan West   Fax: +1 212 773 6350` — inside a
     * `(In thousands)` region, so the phone's last four digits became
     * $3,000,000 "Ernst & Young LLP" and $6,350,000 "One Manhattan West",
     * published as holdings. A phone number after a column gap is never a
     * value. */
    if (/\s{2,}(?:tel|fax|telephone|phone)\s*[:.]\s*[+(]?\s*\d[\d\s().-]{6,}$/i.test(t)) { nameBuf = []; continue; }
    // "Current Value | Shares Par" layouts put the share count LAST — strip
    // the shares column and the currency code so the dollar value is trailing
    if (opts.sharesLast) {
      const sp = t.match(/^(.*?)\s+(?:USD|EUR|GBP|CAD)\s+(-|\$? ?[0-9][0-9,]*(?:\.\d{2})?)\s+[0-9][0-9,]*(?:\.\d+)?\s*$/);
      if (sp) {
        if (sp[2] === "-") { nameBuf = []; continue; } // stale zero-value holding
        t = sp[1] + "   " + sp[2].replace(/\.\d+$/, "");
      }
    }
    // "PAR/SHARES | COST | MARKET VALUE | UNREALIZED GAIN/LOSS" layouts
    // (Verizon Master Savings Trust) put the GAIN last — drop it (negatives
    // are parenthesized) so the market value becomes line-terminal
    if (opts.gainLast) {
      const gp = t.match(/^(.*?[0-9][0-9,]*(?:\.\d+)?)\s+(?:-|\(? ?-?[0-9][0-9,]*(?:\.\d+)?\)?)\s*$/);
      if (gp) {
        t = gp[1].replace(/\.\d+$/, "");
        if (/(^|\s)-$/.test(t)) { nameBuf = []; continue; } // worthless holding
      }
    }
    // cents layouts write empty holdings as "$0.00" — a zero row is not a
    // holding and must never glue into the NEXT row's name via nameBuf
    if (/(?:^|[\s$])0\.0{1,2}\s*$/.test(t)) { nameBuf = []; continue; }
    // line-terminal parenthesized numbers are negatives (accrued fees /
    // liabilities on trust fund-accounting pages) — not holdings, and not
    // wrapped name fragments either
    if (/\(\s*\$?\s*[0-9][0-9,]*(?:\.\d{1,2})?\s*\)\s*$/.test(t)) { nameBuf = []; continue; }
    // columnized address lines ("CLEVELAND   OH   44122"): the comma form is
    // in SKIP_ROW, but -layout renders sponsor addresses as columns and the
    // zip then parses as a $44k holding (Eaton)
    /* v193: …and the Form 5500 cover prints the sponsor's address box beside
     * the BUSINESS CODE box, so the ZIP is not line-terminal:
     *   "US Beaumont TX 77707                                        541370"
     * — 541370 is the NAICS code, read as a $541,370 holding (Whiteley
     * Technical Services). Found because removing the DocuSign stamp above it
     * let this line become the row instead of being absorbed: one junk row
     * swapped for another, which no count would have shown. An optional
     * trailing figure is allowed and the word cap goes 5 -> 6 to make room
     * for it ("St. Louis Park  MN 55416  623000" is six words).
     *
     * THE TRAILING FIGURE IS SIX BARE DIGITS AND NOT A GENERAL NUMBER, and
     * that restriction was measured rather than assumed: a NAICS business
     * code is exactly six digits with no thousands separator (541370, 623000,
     * 541990, 315240 are the four observed), while a holding's Current Value
     * is comma-grouped. An unrestricted `[\d,]+` reaches real stable-value
     * names of the shape "VANGRD TRGT RETIRE INC FD 78926   <value>" — saved
     * here only by the word cap, which is too thin a margin to rely on. */
    if (/\s[A-Z]{2}\s+\d{5}(?:-\d{4})?(?:\s+\d{6})?\s*$/.test(t) && !/\$/.test(t) &&
        t.split(/\s+/).length <= 6) { nameBuf = []; continue; }
    /* v68: the same address, spelled out. An auditor's letterhead prints
     * "500 North Lewis Road, Limerick PA 19468" — more than five words, so
     * the compact guard above misses it, and the leading street number makes
     * it look like a data row. A street suffix followed by a state and ZIP is
     * an address in any filing, never a fund. */
    if (/\b(?:street|st|road|rd|avenue|ave|boulevard|blvd|drive|dr|lane|ln|way|suite|ste|floor|fl)\b[^0-9]{0,40}\b[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/i.test(t)) { nameBuf = []; continue; }
    /* v217: a report-header IDENTIFIER line is never a holding. Louisiana-
     * Pacific's attachment repeats "ERISA Plan #   040" on every page, and in
     * a millions-scaled schedule the plan number read as a $40,000,000 row;
     * Trinity's "Exhibit 23" header became a $23,000,000 one. */
    if (/^\s*(?:erisa\s+)?plan\s*(?:#|no\.?|number)\s*:?\s*\d{3}\s*$|^\s*exhibit\s+[\d.]+\s*$/i.test(t)) { nameBuf = []; continue; }
    /* v223: a line ENDING IN AN EIN is a provider or transferor-plan listing,
     * never a holding. A PEO's filing prints, after the 4i grand total, every
     * service provider and every transferor plan beside its EIN
     * (`Charles Schwab & Co., Inc   94-1737782`, sometimes `… 20-8096835  001`
     * with the plan number), and valueRe read the EIN's last seven digits as
     * the value: TriNet HR III published `Slavic Integrated Administration,
     * Inc.` at $8,096,835 and 34 more (2026-12-25 integrity draw; 4 PEO menus
     * / 339,219 readers). The ratio stayed at 1.001, so the band could not see
     * it. An EIN is `NN-NNNNNNN` with no comma, which no holding value is. */
    /* NOT a page header that states the plan's own EIN (`G&A PARTNERS … PLAN #
     * 001 … EIN #  76-0461926`): those name the column word and stay on the
     * path they always took, because skipping them re-ranked three PEO
     * filings' twin schedules in the corpus differential. And a NAME must
     * precede the EIN: a form page's lone `01-0233346` line keeps its old path,
     * because skipping it re-ranked Skeffington's and Compass's candidates.
     * And only in a RUN of two or more such lines (`einRun`, built before the
     * loop): the provider table is a list, while a form page prints the
     * sponsor's own `COMPASS, LLC   68-0390518` once, and skipping those
     * isolated lines re-ranked eleven small plans' candidates. */
    if (einRun.has(li)) { nameBuf = []; continue; }
    // SKIP_ROW's statement vocabulary ("contributions?") is unanchored and
    // swallowed master-trust holdings whose NAME contains it — Northrop's
    // "Defined Contribution Plans Master Trust  ** $39,301,997" ($39.3B,
    // 89% of the plan) never parsed. An explicit participation/interest
    // phrase, or "Master Trust" directly before the trailing value, marks
    // a real holding row.
    // "Investment, at contract value: Key Guaranteed Portfolio Fund" is a
    // LABELLED HOLDING, not the statement subtotal the v44 guard was built
    // for ("Investments, at fair value   66,846,124"). The colon plus a name
    // tells them apart; strip the label so the fund keeps its own name.
    // R.H. White's $2.3M stable-value option — the plan's only capital-
    // preservation choice — was dropped from the lineup entirely.
    t = t.replace(/^investments?\s*,?\s*at\s+(?:fair|contract)\s+value\s*:\s*(?=\S)/i, "");
    const trustRow = (/\b(?:participation|interest) in\b[^.]{0,80}\bmaster trust\b|\bmaster trust\b\W*(?:\*{1,3})?\s*\$?\s*[\d,]+\s*$/i.test(t)) &&
      // "NET INVESTMENT GAIN FROM MASTER TRUST $105,798,097" (Kohler) is a
      // statement line, not a holding
      !/\b(?:gain|loss|income|transfers?|expenses?|contributions? (?:to|from))\b/i.test(t);
    /* v153: a BOND is not a statement line whatever word it carries. The
     * unanchored statement arm's `receivable` dropped every auto-loan
     * securitization in Marriott's corporate-bond sleeve — `ALLY AUTO
     * RECEIVABLES TR 2023-A B 6.01% 01/17/2034`, 43 rows — so the class
     * subtotal's run summed to 96.3% and `CORPORATE BONDS` published as a
     * $578M holding (the Energy Transfer `transfer` trap, next word). A
     * coupon followed by a maturity date, or a securitization series
     * (`TRUST 2021-2`), with a trailing value, is a security row. */
    const securityRow = valueRe.test(t) &&
      /\d+(?:\.\d+)?\s*%(?:\s*\/\s*var)?\s+(?:due\s+)?\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b|\b(?:tr|trust|funding|receivables|llc)\s+(?:20)?\d\d-[a-z0-9]{1,6}\b/i.test(t);
    if ((SKIP_ROW.test(t) && !trustRow && !securityRow) || DATE_LINE.test(t)) {
      nameBuf = [];
      totalWrap = /^(sub|grand )?total\b/i.test(t) && !valueRe.test(t);
      stmtWrap = !valueRe.test(t) && STMT_WRAP_TAIL.test(t);
      continue;
    }
    /* v139: A LINE MADE ONLY OF COLUMN-CAPTION WORDS IS THE HEADER, wherever
     * it starts. SKIP_ROW anchors on the caption's FIRST word, so a wrapped
     * caption line that starts mid-phrase and carries no value ("of
     * Investment      Cost        Value", "maturity date", "Par or Maturity
     * Value") entered the name buffer and glued onto the page's first holding.
     * Nebraska Medicine (12,081 participants) published its largest holding,
     * Vanguard Institutional Index Fund at 19.6%, as "of Investment Cost
     * Value EMPOWER ANNUITY INSURANCE COMPANY O…"; store-wide 478 plans /
     * 409,634 participants carry one such row, 440 of them "maturity date
     * <fund>". Whole-line test: every word must be caption vocabulary, so a
     * fund name that merely contains "value" is untouched. */
    {
      const tn = t.replace(/\s+/g, " ").trim();
      if (HEADER_FRAG_LINE.test(tn) ||
          (KERNED.test(tn) && HEADER_FRAG_DESPACED.test(tn.toLowerCase().replace(/[^a-z]/g, "")))) { nameBuf = []; continue; }
      /* and the Form 5500 cover-page captions the same font fragments: Hill
       * Brothers published "Em ploye r Ide ntification N um be r" at 7.3% of
       * the plan, with the EIN box's neighbouring figure as its value. These
       * are SKIP_ROW's first words, compared with the spaces removed. */
      if (KERNED.test(tn) && /^(?:employeridentification|plansponsor|planname|plannumber|sponsorname|totalinvestment|total)/.test(tn.toLowerCase().replace(/[^a-z]/g, ""))) { nameBuf = []; continue; }
    }
    if (/:\s*$/.test(t)) {
      curSection = t.replace(/:\s*$/, "");
      /* v126: promote to an issuer header only when it names a FIRM. A colon
       * line is also how "Investments at fair value:" is written, so require a
       * corporate token AND that the phrase is not a type/category label. */
      /* v127: the header keeps its party-in-interest marker because it ends
       * in ":" and the trailing-"*" strip above only fires at end of line —
       * "Fidelity Management Trust Company*:" reached iss as "...Company*".
       * 3,224 rows / 446 plans / 1.02M participants rendered "Fidelity**"
       * as the issuer. Strip it here; curSection itself keeps the raw text
       * for the brokerage classifier, which does not care. */
      const cs = CONT_HEADER(curSection.replace(/\s*[*^]+\s*/g, " ").replace(/^#\s*|\s*#$/g, "").replace(/\s+/g, " ").trim());
      curIss = (!typeOnly(cs) && !CATEGORY_PHRASE.test(cs) && cs.split(/\s+/).length <= 8 &&
                (isHouseName(cs) || /\b(?:inc|llc|l\.l\.c|corp(?:oration)?|compan(?:y|ies)|co|associates|advisors?|advisers?|management|investments?|group|partners|bank|trust|n\.a)\b\.?/i.test(cs)))
        ? cs : "";
      /* v154: a header that names the firm AND the vehicle — `Vanguard Group
       * Registered investment company:`, `Principal Life Insurance Company
       * Pooled separate account:` (IBEW 124) — keeps only the firm as the
       * issuer; the rows already take their type from curSection. */
      if (curIss) {
        const m = curIss.match(ISS_TYPE_TAIL);
        if (m && m.index >= 3) { const head = curIss.slice(0, m.index).replace(/[\s,\-–—/]+$/, ""); if (head.length >= 3) curIss = head; }
      }
      curIssIndent = curIss ? rawIndent : -1;
      nameBuf = []; totalWrap = false; continue;
    } // section subheading

    /* v133: A SECURITY IDENTIFIER IS NOT A DOLLAR VALUE.
     *
     * The Northern Trust "5500 Supplemental Schedules" template — filed by
     * HCA, Home Depot, Kroger, Marriott, Caterpillar, Honeywell, Marsh &
     * McLennan, ITW, Bechtel and a dozen more master trusts — prints the asset
     * ID on the line BELOW the holding it identifies:
     *
     *   MFB NT COLLECTIVE S&P 500 INDEX FUND - LENDING   177,225.140 ... 4,024,764,675.21
     *   CUSIP: 658991294
     *
     * `valueRe` read that nine-digit CUSIP as a line-terminal $658,991,294.
     * Every such line became a row; they all carried the same name, "CUSIP:",
     * so the same-name dedup SUMMED them into one holding that does not exist
     * — HCA published $7,934,229,851 at 26.7% of the menu its 377,504
     * participants see, Home Depot $3,564,236,088 for 439,390. Where the
     * identifier shares its line with the tail of a wrapped name the fabricated
     * row took THAT as its name instead, so the class is not findable by name:
     * HCA's "LENDING  $658,991,351" is CUSIP 658991351 of the Russell 1000
     * Growth fund. The same line also glued into the NEXT row's name
     * ("CUSIP: 0039999K7 MFB NT COLLECTIVE LONG-TERM GOVERNMENT BOND INDEX").
     *
     * Store-wide before the fix: 34 published lineups / 453 rows / 47 plans /
     * 2,095,708 participants.
     *
     * The identifier is STRIPPED rather than the line dropped, because a real
     * holding may carry its ISIN at the end of its NAME line with the value
     * wrapping below ("IRON MTN INC NEW COM ISIN #US46284V1017"); dropping the
     * line would cost that row its name. A line that is NOTHING but an
     * identifier ends the name buffer, since it belongs to the row above and
     * is not part of the next row's name either. */
    {
      const idm = t.match(/(?:^|\s)(?:cusip|sedol|isin|cins|asset id|security id)\s*[:#]{0,2}\s*([0-9a-z]{6,12})\s*$/i);
      if (idm && /\d/.test(idm[1])) {
        const rest = t.slice(0, t.length - idm[0].length).trim();
        if (!rest) { nameBuf = []; continue; }
        t = rest;
      }
    }

    // a genuine holding can be worth $81 (R.H. White's T. Rowe Price 2010
    // fund, the last dollars of a wound-down vintage). The 3-digit floor
    // exists to stop stray digits on form pages faking rows, so lift it only
    // where the row proves itself a 4i data row: it carries an investment
    // TYPE column ("Mutual Fund", "Guaranteed Investment Contract") and a
    // real name ahead of it. Filings that hide such a row leave the shown
    // fund count one short of what was filed.
    let vm = t.match(valueRe);
    if (!vm && !opts.smallValues) {
      const sm = t.match(/\$?\s*([0-9]{1,2})\s*$/);
      if (sm && classify(t) && t.slice(0, t.length - sm[0].length).trim().length >= 12) vm = sm;
    }
    /* v193: THE OTHER PROOF THAT A LINE IS A 4i DATA ROW — the COST column's
     * own marker, and the arm above could not see it because these filings
     * print no type column at all.
     *
     * Read out of the filing rather than reasoned from the name (Markquart,
     * 20251013162534NAL0001707665001, page 2083):
     *
     *   (a)            (b)                         (c)              (d)      (e)
     *   Party-in-   Identity of Issue …   Description of investment …   Cost   Current Value
     *   *                               Fidelity 500 Index Fund        **  $  4,389,103
     *   *                               Fidelity Small Cap Index Fund  **            40
     *   *                               Fidelity Mid Cap Index Fund    **            40
     *   *                               Fidelity Large Cap Value Fund  **     3,328,154
     *
     * `**` is the (d) Cost column's "not required to be disclosed" marker for
     * participant-directed money, so the figure after it is the (e) Current
     * Value. Two of those rows are worth $40 each; `valueRe` needs three
     * digit/comma characters, so both lines read as VALUELESS, entered the
     * name buffer and welded onto the next real holding. Markquart's 515
     * participants are shown `Fidelity Small Cap Index Fund ** 40 Fidelity Mid
     * Cap Index Fund ** 40 Fidelity Large Cap Value Index Fund` at 10.6% of
     * their menu, and two funds vanish from it — the v100/Amgen family, where
     * several real holdings collapse onto one row.
     *
     * Measured whole-store before the change: 58 rows in 46 PUBLISHED lineups
     * / 95,833 participants / $22,697,938, every one read and every one two or
     * three real fund names welded together. William Beaumont Hospital
     * (49,582) files `BlackRock Global Allocation Fund * 8` above `Delaware
     * VIP Diversified Income Fund * 233,860`; McLaren Health Care (23,845)
     * files the same shape.
     *
     * The marker is what makes lifting the floor safe here: the comment above
     * keeps the floor to stop a stray digit on a form page faking a row, and a
     * stray digit is not preceded by the cost column's marker. Cents are
     * tolerated because one filer prints `** 50.84`. The row is EMITTED, not
     * dropped: the figure is the filed Current Value, so publishing it both
     * un-welds the next row's name and returns the holding to the menu. */
    if (!vm && !opts.smallValues) {
      const cm = t.match(/\s[*^†‡]{1,3}\s+\$?\s*([0-9]{1,2}(?:\.[0-9]{1,2})?)\s*$/);
      if (cm && /[A-Za-z]{2}/.test(t.slice(0, cm.index)) &&
          t.slice(0, cm.index).trim().length >= 12) vm = cm;
    }
    if (vm && totalWrap && t.slice(0, t.length - vm[0].length).trim().split(/\s+/).length <= 3) {
      totalWrap = false;
      continue; // the wrapped subtotal's value line — not a holding
    }
    /* v169: same shape, statement caption. The residual name must be short —
     * the caption was reaching for a noun, not for a fund name — so a real
     * holding that happens to follow such a caption keeps its row. Count only
     * the WORDS: a statement line carries a second year's column, and
     * "investments 1,183,858" would otherwise read as two words of name. */
    if (vm && stmtWrap &&
        t.slice(0, t.length - vm[0].length).replace(/[$(),.\d-]+/g, " ").trim()
          .split(/\s+/).filter(Boolean).length <= 4) {
      stmtWrap = false;
      continue; // the wrapped statement caption's value line — not a holding
    }
    stmtWrap = false;
    totalWrap = false;
    if (!vm) {
      // short ALL-CAPS lines and bare type phrases ("MUTUAL FUNDS",
      // "Publicly-traded Common Stock") are section headers, not wrapped
      // fund names — don't glue them onto the next row
      if (/^[A-Z][A-Z\s/&,-]*$/.test(t) && t.split(/\s+/).length <= 4) { curSection = t; curIss = ""; nameBuf = []; continue; }
      if (t.split(/\s+/).length <= 5 && classify(t) && typeOnly(t)) { curSection = t; curIss = ""; nameBuf = []; continue; }
      // mixed-case class headers that AREN'T in the type vocabulary — adding
      // them to TYPE_PATTERNS re-typed Verizon's trustee class SUMMARY rows
      // ("CORPORATE STOCK - COMMON" $9.7B) into the managed-account bucket,
      // so the vocabulary lives only here, on valueless lines
      if (/^(corporate stocks?|collective funds?|common stocks?|preferred stocks?|registered investment companies)(\s*[-–]\s*(common|preferred))?$/i.test(t)) { curSection = t; curIss = ""; nameBuf = []; continue; }
      /* v103: A GROUP HEADER, not the first line of a wrapped name. Filings
       * that group a menu by manager print a valueless header row carrying the
       * house in the identity column and the type in the description column,
       * then indent the members beneath it:
       *
       *     * Vanguard                     Registered Investment Company
       *                                    Vanguard Target Retirement 2025 Fund   ...
       *
       * Treated as a wrapped name, that header glues onto every member row, so
       * `full` became "Vanguard Registered Investment Company Vanguard Target
       * Retirement 2025 Fund" and the type-phrase cut reduced it to "Vanguard"
       * — one name for the whole menu, which then merged into a single
       * holding. A line with BOTH a house identity and a type-only
       * description describes a group, never an investment, so it ends the
       * name buffer instead of joining it. Requires a real description column
       * (3+ space gap), so a genuinely wrapped name — which has no second
       * column on its first line — is untouched. */
      {
        const gh = splitNameDesc(t.trim());
        if (gh.descCol && typeOnly(cleanDesc(gh.descCol)) && isHouseName(gh.nameCol)) {
          curSection = gh.nameCol.trim(); curIss = ""; nameBuf = []; continue;
        }
        /* v158 part 2: the same group header in ONE cell and no colon —
         * `The Vanguard Group Mutual Funds`, `The Vanguard Group Collective
         * Investment Trusts`, `Other Collective Investment Trusts` — with the
         * members indented beneath it (ATH Holding / Elevance's 2023 filing,
         * 94,689 ppl). Read as a wrapped name it glued onto the first member
         * of each block, both blocks' first rows were named `The Vanguard
         * Group`, and they MERGED: a $1,793,711,087 holding that is exactly
         * Explorer Fund + Institutional 500 Index Trust, while `Institutional
         * 500 Index Trust` ($1.57B) vanished from the page. The house is the
         * issuer of the block, the tail is its type; `Other …` names no
         * issuer. */
        const one = t.trim().replace(/\s+/g, " ");
        const tail = one.match(ISS_TYPE_TAIL);
        if (tail && tail.index >= 3 && one.split(/\s+/).length <= 8) {
          const head = one.slice(0, tail.index).replace(/[\s,\-–—/:]+$/, "");
          if (/^other$/i.test(head) || isHouseName(head)) {
            curSection = tail[0].trim(); curIss = /^other$/i.test(head) ? "" : head; curIssIndent = curIss ? rawIndent : -1; nameBuf = []; continue;
          }
        }
      }
      /* v130: MEASURE THE TEXT, NOT THE COLUMN PADDING. The 90-char cap is a
       * prose guard, but `t` keeps the filing's inter-column whitespace, so a
       * two-column line whose cells total 52 characters measured 93 and was
       * dropped. Intermountain Health Care (86,655 participants, $6.83B) files
       *
       *   * T. Rowe Price            T. Rowe Price U.S. Small-Cap Value Equity
       *                                  Trust Class D                  23,614
       *
       * and the first line — the one carrying the fund's identity — was
       * discarded on padding alone, so four holdings published as "Trust",
       * "Class", "Trust Class D" and "Institutional Class", $1.35B of one
       * plan. Collapse the runs before measuring; prose is still caught. */
      if (t.replace(/\s+/g, " ").length < 90 && !/^\d+$/.test(t)) nameBuf.push(mkBuf(t, lead, rawNorm));
      if (TRACE_ROWS) console.error("[buf+]", lead, JSON.stringify(t.slice(0, 70)), "n=" + nameBuf.length);
      if (nameBuf.length > 3) nameBuf = nameBuf.slice(-3);
      continue;
    }
    /* v220: THE NUMBER INSIDE A NAME, ON A LAID-OUT LINE, WHEN THE REAL VALUE
     * IS ON THE NEXT ONE. v130 above spares a vintage only on a line with no
     * column structure and only for 1900-2100, so two shapes still lost the
     * holding:
     *
     *   Northern Trust Collective S&P 500
     *   3,324,485       Index Fund*        438,749,966     1,056,355,076
     *
     *   Voya Retirement Insurance and Annuity    BlackRock LifePath Index 2030
     *   Company                                                   1,657,330
     *
     * `500` / `2030` read as a $500 / $2,030 holding, the buffer cleared, and
     * the real row behind it was left naming `3,324,485` or `Company` — both
     * dropped. The Northern Trust Company lost its largest holding ($1.06B)
     * and its S&P 400 fund ($173M) from a CONFIDENT menu at ratio 0.67; BCB
     * Community Bank lost four LifePath vintages. The witness is the pair: a
     * comma-less 3-4 digit number glued to a word by ONE space (a value column
     * is never one space from its name) AND a next line that carries a
     * comma-grouped value but no name of its own (a share count, a type
     * phrase, `Company`). Then this line is the name and the next is the row. */
    if (!opts.smallValues && +vm[1].replace(/,/g, "") < 10000 && !vm[0].includes(",") && !/\$/.test(vm[0]) &&
        /[A-Za-z&][A-Za-z&.]* [1-9]\d{2,3}$/.test(t) && /[a-z]{3}/i.test(t.slice(0, t.length - vm[0].length)) &&
        /* a plan / page / column number is not part of a fund's name
         * (`Master Trust Balances   No. 067   No. 070`, Acuity's note table) */
        !/(?:^|\s)(?:no\.?|nos?\.|number|#|plan|page|pn|line|col\.?|column)\s+\d+$/i.test(t) &&
        t.split(/\s{3,}/).filter(Boolean).length <= 2) {
      let nx = "", nj = -1;
      for (let j = li + 1; j < section.length && j <= li + 2; j++) if (String(section[j]).trim()) { nx = String(section[j]); nj = j; break; }
      const nt = nx.trim().replace(/^(?:[*^†‡]+|#(?=\s))\s*/, "").replace(/\s*[*^†‡]{1,3}\s*$/, "");
      const nvm = nt.match(/\$?\s*([0-9]{1,3}(?:,[0-9]{3})+)(?:\.\d{1,2})?\s*$/);
      /* a 4i row carries at most shares, cost and value; four money columns
       * on the next line is a statement or note table, not this row's wrap */
      if (nvm && (nt.match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?/g) || []).length <= 3) {
        const resid = nt.slice(0, nvm.index).replace(/[$*^†‡]/g, " ")
          .replace(/(?:^|\s)\(?[\d][\d,.]*\)?(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
        const weak = !/^total\b/i.test(resid) &&
          (!resid || typeOnly(resid) || (resid.split(" ").length <= 2 && !isHouseName(resid) && !/\d/.test(resid)));
        /* A LAID-OUT line (identity | description) is the whole row but its
         * value: take the next line's value onto it and consume that line, so
         * the identity and description keep their columns. The next line's
         * own text joins the DESCRIPTION only when it sits under it; under
         * the identity it is that cell's wrap (`Company`), which names the
         * issuer and not the fund. A single-cell line is a wrapped name, and
         * the next line is the row: buffer it, as v130 does. */
        if (weak && t.split(/\s{3,}/).filter(Boolean).length >= 2) {
          const nRaw = nx.replace(/\t/g, "    ");
          const dStart = (() => { const m = /\S\s{3,}(?=\S)/.exec(rawNorm); return m ? m.index + m[0].length : -1; })();
          const rStart = resid ? nRaw.indexOf(resid.split(" ")[0]) : -1;
          const glue = resid && dStart >= 0 && rStart >= dStart - 2 ? " " + resid : "";
          t = t + glue + "   " + nvm[0].trim();
          vm = t.match(valueRe);
          li = nj;
          if (!vm) continue;
        } else if (weak) {
          if (t.replace(/\s+/g, " ").length < 90) nameBuf.push(mkBuf(t, lead, rawNorm));
          if (nameBuf.length > 3) nameBuf = nameBuf.slice(-3);
          continue;
        }
      }
    }
    /* v220: THE NAME PRINTED BELOW ITS VALUE. A template that centres a
     * multi-line cell vertically puts the value on the cell's FIRST line and
     * the identity on its SECOND (Spire Services, PN 009):
     *
     *                          Common / Collective Trust (1,941,508.023   122,411,304
     *     BlackRock Equity Index M                         units)
     *
     * The value line's identity column is empty, so the row was named by its
     * description — `Common / Collective Trust (1,941,508.023`, type-only,
     * dropped — and `BlackRock Equity Index M units)` entered the buffer and
     * named the NEXT holding's value. Three rows shifted one place: a $122M
     * holding vanished and two names sat on other funds' money. The witness
     * is the cell itself: the description opens a parenthesis the value line
     * does not close, and the next line closes it UNDER the description column
     * while carrying an identity of its own LEFT of it and no value. That is
     * one cell wrapped, read as the filer laid it out. */
    {
      const pre = t.slice(0, t.length - vm[0].length);
      if (/\([^)]*$/.test(pre) && lead >= 12) {
        const nx = li + 1 < section.length ? String(section[li + 1]).replace(/\t/g, "    ") : "";
        const cellsN = [...nx.matchAll(/\S(?:.*?\S)?(?=\s{3,}|\s*$)/g)].map((m) => ({ s: m[0], at: m.index }));
        if (cellsN.length >= 2 && !valueRe.test(nx.trim()) && cellsN[0].at <= lead - 10 &&
            /\)\s*$/.test(cellsN[cellsN.length - 1].s) && cellsN[cellsN.length - 1].at >= lead - 2 &&
            !/\(/.test(cellsN[cellsN.length - 1].s) && /[a-z]{3}/i.test(cellsN[0].s) && !typeOnly(cellsN[0].s)) {
          t = `${cellsN[0].s.replace(/^[*^]\s*/, "")}   ${pre.trim()} ${cellsN.slice(1).map((c) => c.s).join(" ")}   ${vm[0].trim()}`;
          vm = t.match(valueRe);
          nameBuf = [];
          li += 1;
          if (!vm) continue;
        }
      }
    }
    if (TRACE_ROWS) console.error("[val ]", lead, JSON.stringify(t.slice(0, 70)), "buf=" + nameBuf.length);

    const value = centsCommaValue(vm[1], t);
    /* v220: A LETTERHEAD's PHONE NUMBER IS NOT A HOLDING. The auditor's report
     * page is printed beside the schedule, and `Ernst & Young LLP    Tel: +1 212
     * 773 3000` / `One Manhattan West   Fax: +1 212 773 6350` were read as
     * $3,000,000 and $6,350,000 rows of S&P Global's (in thousands) menu. A
     * line ending in a labelled telephone number carries no value. */
    if (/\b(?:tel(?:ephone)?|fax|phone|ph)\s*[.:;]?\s*\+?\s*(?:1[\s.-]*)?\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}\s*$/i.test(t)) { nameBuf = []; continue; }
    // in millions mode a bare 4-digit trailing number in 1900-2100 is a
    // target-date year at the end of a fund name, not a value — real $2B
    // rows print with a thousands separator ("2,045")
    if (opts.smallValues && value >= 1900 && value <= 2100 &&
        !vm[0].includes(",") && !/\$/.test(vm[0])) { nameBuf = []; continue; }
    /* v130: THE SAME YEAR, ON A WRAPPED NAME LINE, IN FULL-DOLLAR MODE.
     * Owens Corning wraps every target-date fund across two lines and the
     * vintage lands at the end of the FIRST one:
     *
     *   *   Fidelity Freedom Blend 2010
     *        Fund, Class S            77,282 units   (a)    1,619,822
     *
     * "2010" matched valueRe, so the wrapped line was consumed as a $2,010
     * holding, the name buffer was cleared, and twelve vintages were published
     * as one row called "Fund, Class S" — $481,573,572, 36.9% of the plan
     * (PN 004) and 56.4% of its sister (PN 014). The name that identifies the
     * holding was thrown away by the line that was supposed to carry it.
     * Scoped to a line with NO column structure: a laid-out row keeps its
     * trailing number, so a genuine value can never be read as a vintage. */
    if (!opts.smallValues && value >= 1900 && value <= 2100 &&
        !vm[0].includes(",") && !/\$/.test(vm[0]) &&
        t.split(/\s{3,}/).filter(Boolean).length === 1 &&
        /[a-z]{3}/i.test(t.slice(0, t.length - vm[0].length))) {
      if (t.replace(/\s+/g, " ").length < 90) nameBuf.push(mkBuf(t, lead, rawNorm));
      if (nameBuf.length > 3) nameBuf = nameBuf.slice(-3);
      continue;
    }
    // no real holding reaches $100B (the largest master-trust interests are
    // ~$50B) — bigger "values" are pre-printed form watermark digits
    // ("123456789012" under the EIN boxes) or OCR garbage, and one such row
    // poisoned every candidate region containing it (ClinicalMind's merged
    // cluster summed to $1.6 QUADRILLION and the real menu could never win)
    if (value >= 1e11) { nameBuf = []; continue; }
    /* v69: BLANK-FORM PLACEHOLDERS. Every filing embeds the empty Form 5500
     * pages, which are pre-printed with sample text — "ABCDEFGHI ABCDEFGHI
     * AB, ST", "CITYEFGHI", and ascending digit runs (123456789,
     * 12345678901) in the value boxes. Honeywell's $12.5B plan stored ten of
     * these as a CONFIDENT lineup, top "holding" $12,345,678,901 at 99% of
     * the table: "Charlotte NC 28202ABCDE CITYEFGHI ABCDEFGHI AB, ST". The
     * existing >=1e11 cap was built for this class but sits above the
     * placeholders that matter. Both halves are unmistakable — no fund name
     * contains a run of the alphabet, and no holding is worth exactly
     * 1234567890 — so match either and drop the row, which also collapses
     * the region's score so a real schedule can win. */
    if (/ABCDEFGHI|CITYEFGHI|\bABCDE\b/.test(t) ||
        /^1234567890?1?2?$/.test(String(value)) || /^123456789$/.test(String(value)) ||
        /^12345$/.test(String(value))) { nameBuf = []; continue; }
    // prose sentences that happen to end in a number are not holdings.
    // Spaced dot-leaders (". . . .", the Costco class) are typography, not
    // words — counting them as words made every leadered holding without a
    // $ look like prose and silently emptied whole real menus.
    /* v73: PROSE HAS NO COLUMNS. Counting words across the WHOLE line made
     * the guard fire on wide 4i rows whose cells are individually short:
     * "* | GREAT GRAY CAP GROUP 2015 TARGET DATE TR CL CT | Common
     * Collective Trust | ** | 151,024" is 16 words and carries no $, so
     * every one of Ramos Oil's twelve target-date trusts was dropped as a
     * sentence. What was left summed to 31% of plan assets, and a
     * fair-value-hierarchy note table won the region on closeness — the
     * plan showed four class labels where 30 funds were filed.
     * A laid-out row is recognisable without reading it: three or more cells
     * separated by 3+ spaces. Prose reflowed by pdftotext has no such
     * structure, so it still meets the original whole-line test.
     * A per-cell word cap was tried first and had to go: broken font
     * encodings inject spaces INSIDE words, so "Ameri ca n Funds EuroPa ci fi
     * c Growth Fund Cl a s s R-6" counts sixteen. That cap was the same crude
     * sentence-detector one level down, and it cost Ebara seven holdings
     * worth $18.4M of a $53M plan. The columns are the better signal; trust
     * them. */
    const wordsIn = (s) => s.split(/\s+/).filter((w) => !/^\.+$/.test(w)).length;
    const cells = t.split(/\s{3,}/).filter(Boolean);
    const laidOut = cells.length >= 3;
    if (!laidOut && wordsIn(t) > 14 && !/\$/.test(t)) { nameBuf = []; continue; }
    let body = t.slice(0, t.length - vm[0].length).trim().replace(/^[*^]+\s*/, "");
    /* v169 part 2: a filing's OWN footnote marker, when it is not one of the
     * four the v159 strip knows. Epcor USA files `SmallCap S&P 600 Index SA +`
     * beside a legend that explains `*` and `**` and never mentions `+`; the
     * marker sits at the END of the description cell, so the line-terminal
     * strip above never sees it and `+` ships as part of the fund name. 1,943
     * rows / 480 plans / 367,882 participants carry one, and a name ending in
     * `+` matches nothing in the ticker table either. Required leading space,
     * so a rating or a class suffix welded to a word (`AA+`) is untouched. */
    body = body.replace(/\s+[+~]+\s*$/, "");
    body = stripTrailingColumns(body);
    // a bare number with no name on the same line is a leaked year/page/column
    if (!body) { nameBuf = []; continue; }

    let { nameCol, descCol } = splitNameDesc(body);
    /* every buffered line plus the identity column, exactly as v129 assembled
     * it — kept so the branch where the description does NOT win reads the
     * row the way it always did, and no row can lose text the split moved */
    const fullAll = (nameBuf.filter((b) => !b.wide).map((b) => b.t).join(" ") + " " + nameCol).trim();
    /* v130: A WRAPPED LINE BELONGS TO THE COLUMN IT SITS UNDER.
     *
     * Every buffered line used to be treated as a wrapped IDENTITY, glued in
     * front of nameCol. That is right for Amgen's layout (v100) and wrong
     * whenever the DESCRIPTION column is the one that wrapped, because the
     * description then wins the name and the prefix is thrown away:
     *
     *                                    Intermediate Government Bond Index Non-
     *   BlackRock Institutional Trust    Lendable Fund            **   423,138,593
     *                                    Long Term Government Bond Index Non-
     *   BlackRock Institutional Trust    Lendable Fund            **   267,132,531
     *                                    MSCI ACWI ex-U.S. IMI Index Non-
     *   BlackRock Institutional Trust    Lendable Fund            **  2,856,964,964
     *
     * All three were published as "Lendable Fund" and the same-name dedup SUMMED
     * them: Walmart's 1,970,230 participants saw one $3,547,236,088 holding that
     * does not exist, and a $2.86B international index fund vanished from the
     * menu. Same shape, same filing: "US) Value Equity Fund" $1.83B is the
     * continuation line of "The Collective LSV International (ACWI EX US) Value
     * Equity Fund"; and where the wrap takes the WHOLE description, the leftover
     * glues onto the issuer instead — "Fiera Asset Management USA Collective SEI
     * Trust Company".
     *
     * The column offset tells the two apart with no vocabulary at all: a
     * description continuation starts at the description column, an identity
     * continuation at the identity column. Only single-cell lines qualify, so a
     * line that carries both columns is untouched. */
    let descPre = "";
    let idPre = "";
    {
      // a continuation after a hyphenated word rejoins without a space
      // ("...Index Non-" + "Lendable Fund" -> "...Index Non-Lendable Fund")
      const join = (a, b2) => !a ? b2 : !b2 ? a : (/\S-$/.test(a) ? a + b2 : a + " " + b2);
      const idParts = [];
      const preParts = [];
      const nameStart = lead;
      let buf = nameBuf;
      /* THE OTHER HALF OF THE SAME LAYOUT: the description wraps DOWNWARD and
       * the value rides on the continuation, so it is the VALUE line that is a
       * fragment and the line above that holds both columns:
       *
       *   * T. Rowe Price        T. Rowe Price U.S. Small-Cap Value Equity
       *                              Trust Class D                    23,614
       *
       * The value line's only cell sits under the description column of the
       * line above, never under the identity column, so the same offset test
       * settles it — and the identity comes back from the buffered line. */
      const last = buf.length ? buf[buf.length - 1] : null;
      /* v146 (queue item k): BOTH COLUMNS WRAP, AND THE VALUE RIDES ON THE
       * SECOND LINE OF EACH. Rush Copley (3,426 participants) files:
       *
       *     Vanguard Target                Vanguard Total International Stock Index
       *      Retirement Income              Fund Institutional Shares        52,582,061
       *
       * The value line carries two cells, so the single-cell down-wrap branch
       * below never fires; the buffered line has two cells, so the generic
       * branch calls it identity text; and the description column wins the
       * name — `Fund Institutional Shares`, three times, summed by the
       * same-name merge into one $109M row at 35% of the plan (the v100
       * shape; 17 plans / 29,009 ppl publish such a fragment at >=30%). When
       * the line above holds both cells at the same two column offsets, its
       * description is a wrap HEAD and the value line's description is NOT
       * (a class / vehicle fragment), each cell continues the cell above. */
      const dStart0 = descCol ? rawNorm.indexOf(descCol, nameStart + nameCol.length) : -1;
      // a description that OPENS with a vehicle / share-class word is a
      // continuation, whatever follows it: `Fund Institutional Shares`,
      // `Shares`, `Admiral Shares`, `Class R6`, `Trust II`
      const FRAG_HEAD = /^(?:fund|funds|shares?|class|cl|institutional|investor|admiral|inst|premium|select|series|portfolio|trust|units?|r\d|[a-z])\b/i;
      if (nameCol && descCol && last && last.desc && last.name && last.dcol >= 0 && dStart0 >= 0 &&
          Math.abs(dStart0 - last.dcol) <= 3 && Math.abs(lead - last.col) <= 3 &&
          /[a-z]{3}/i.test(last.desc) && wrapHeadOk(last.desc) && (!wrapHeadOk(descCol) || FRAG_HEAD.test(descCol))) {
        descPre = last.desc;
        descCol = join(last.desc, descCol);
        nameCol = join(last.name, nameCol);
        buf = buf.slice(0, -1);
        for (const b of buf) if (!b.wide) idParts.push(b.t);
      } else if (nameCol && last && last.desc && last.name &&
          last.dcol >= 0 && lead >= last.dcol - 3 && lead <= last.dcol + 10 &&
          /[a-z]{3}/i.test(last.desc) && (wrapHeadOk(last.desc) ||
            /* v224: `Fidelity BrokerageLink | Various mutual funds` ↵ `and
             * common stocks  553,611,158` (Capital One) — a composition
             * description fails the head test, but a brokerage identity above
             * a description-column value line is that row's own wrap */
            (/^various\b/i.test(last.desc) && classify(last.name) === "SDBA"))) {
        /* anything still to the right of the continuation is a cost/units
         * column ("-$0-", "(a)", "242,648 units"); keep it only if it carries
         * words, since cleanDesc can then strip it as a type phrase */
        const tail = descCol && /[a-z]{3}/i.test(descCol) ? descCol : "";
        descPre = last.desc;
        descCol = join(join(last.desc, nameCol), tail);
        nameCol = last.name;
        buf = buf.slice(0, -1);
        for (const b of buf) if (!b.wide) idParts.push(b.t);
      } else {
        const dStart = descCol ? rawNorm.indexOf(descCol, nameStart + nameCol.length) : -1;
        for (const b of buf) {
          if (b.wide) continue;             // v129 never saw this line; only the
                                            // down-wrap branch above may use it
          const single = !/\s{3,}/.test(b.t);
          const aligned = single && (dStart > nameStart + 3
            ? Math.abs(b.col - dStart) <= 3
            // no description on the value line: the wrap took all of it, so the
            // buffered line only has to sit clear to the RIGHT of the identity
            : !descCol && b.col >= nameStart + nameCol.length + 3);
          /* only the HEAD of a wrap has to prove itself: once a line is
           * accepted, the lines under it are its continuation. Walmart wraps
           * "Cohen & Steers Global Listed Infrastructure" / "Fund" over two
           * lines, and judging the second one alone throws away the word that
           * finishes the name. */
          if (aligned && b.t.length <= 70 && (preParts.length || wrapHeadOk(b.t))) preParts.push(b.t);
          else if (!aligned) idParts.push(b.t);
        }
        descPre = preParts.reduce((a, b2) => join(a, b2), "");
        if (descPre) descCol = join(descPre, descCol);
      }
      idPre = idParts.join(" ").trim();
      /* v132: THE DESCRIPTION SITS ABOVE, SEPARATED BY BLANK LINES.
       *
       * Everything above reunites a wrap that is ADJACENT to the value line.
       * One recordkeeper template (5 of the 6 filings read for this class)
       * leaves three or four blank lines between the fund name in column (c)
       * and the identity+value line, and a blank line clears the buffer — so
       * the name never reaches the row and every row falls back to the
       * IDENTITY column, which holds only the fund family. The vintages then
       * merge on that shared name: Bell Nursery published `Vanguard` at
       * $13,206,249 = 95.2% of the plan, Hufriedy, Northeast Security,
       * Mountville Mills and Metropolitan Family the same way.
       *
       * Deliberately the narrowest rule that covers it, because carrying text
       * across a blank line is what v103's glued group header did wrong:
       *   - it fires ONLY when the row's own name would be a bare HOUSE NAME
       *     and the row's own description says nothing (absent or type-only),
       *     so a row that names its own fund can never be touched;
       *   - the orphan must be a single cell sitting clear to the RIGHT of the
       *     identity column — i.e. in the description column — and must pass
       *     `wrapHeadOk`, the same head test the adjacent wrap uses;
       *   - a non-blank line consumes it, so it reaches at most one row.
       * The house then lands in `iss` exactly as in the adjacent-wrap case,
       * so nothing is lost: the row reads "Vanguard · Target Retirement 2035". */
      const ncGap = ((idPre ? idPre + " " : "") + nameCol).trim();
      if (!descPre && gapIn && nameCol && isHouseName(ncGap) &&
          (!descCol || typeOnly(cleanDesc(descCol))) &&
          !/\s{3,}/.test(gapIn.t) && gapIn.t.length <= 70 &&
          gapIn.col >= lead + nameCol.length + 3 &&
          /[a-z]{3}/i.test(gapIn.t) && wrapHeadOk(gapIn.t) &&
          /* page furniture sits in the same column band as the description and
           * would otherwise pass wrapHeadOk ("Page 3 of 12", "Tax Number:
           * 954659692", "December 31, 2024"). The row-level filters already
           * exist; the orphan has to face them too. */
          !SKIP_ROW.test(gapIn.t.trim()) && !JUNK_NAME_RE.test(gapIn.t) &&
          !DATE_LINE.test(gapIn.t.trim())) {
        descPre = gapIn.t;
        descCol = gapIn.t;
        if (gapOwnerIn && gapOwnerIn._dd) delete gapOwnerIn._dd; // it was the NEXT row's head
      }
    }
    /* what the identity column alone says, which is what decides WHICH column
     * names the fund (v100 judges the whole identity, not its last line) */
    const full = ((idPre ? idPre + " " : "") + nameCol).trim();
    nameBuf = [];
    // wrapped subtotals ("Total Registered Investment" ↵ "Companies  613,913,288")
    // defeat the line-level ^total filter — catch them once assembled
    if (/^(sub|grand )?total\b/i.test(fullAll) && !TOTAL_FUND.test(fullAll)) continue;
    /* NO second ^total test on the reunited description, and that is
     * deliberate: the first draft of v130 added one, and it deleted IBM's
     * $9,827,773,829 "Total Stock Market Index (refer to Exhibit P)" and RW
     * Baird's $564,229,235 "Total Bond Market (Refer to Exhibit J)" — 17.8% of
     * a $64B plan — because both real funds begin with the word Total. v70
     * measured this exact hazard on the identity column ("Total Return Bond
     * Fund Class I") and the lesson transfers. */
    /* v130: classify the row as REUNITED. Ramos Oil files
     *   * PARTICIPANT LOANS   Interest rates range from 3.25% to 8.50%,
     *                           maturing through March 2043   -$0-   205,746
     * and v129 saw only the orphaned second line, so the loan classifier never
     * fired and "maturing through March 2043" was published as a $205,746
     * holding. The words that identify the row are in the identity column of
     * the line above; feed them in. */
    /* Appended only when it says something fullAll does not: REPEATING a cell
     * breaks anchored patterns, and the first draft duplicated "Brokerage
     * accounts" into "Brokerage accounts Brokerage accounts", which stopped
     * USAA's $323.9M row classifying as a self-directed brokerage account at
     * all — 52,789 participants would have lost the brokerage-window flag. */
    let type = classify([descCol, fullAll, fullAll.includes(full) ? "" : full]
      .filter(Boolean).join(" "));
    /* v224: `Various RIC, CIT, and common stocks` lists a white-label fund's
     * MIXED holdings; its last noun is not the row's vehicle (Capital One's
     * $539M U.S. Small/Mid Cap Equity Fund typed Company stock). */
    if (type && type !== "SDBA" && type !== "Participant loans" &&
        /^\s*various\b.*(?:,|\band\b)/i.test(String(descCol))) type = "";
    if (type === "SDBA") { sdba = true; rows.push({ name: "Self-Directed Brokerage Account", type: "Brokerage window", value }); continue; }
    if (type === "Participant loans") continue;

    // Prefer the description column when it names the fund; many filings put
    // the manager in the issuer column and the actual fund in the description.
    let dClean = cleanDesc(descCol);
    /* v160: the description this row's IDENTITY beat, kept so the dedup can
     * tell two holdings apart that the filing distinguished — see the key
     * below. Cleared per row. */
    let rejDesc = "";
    /* v69: DUPLICATED IDENTITY COLUMN. Trustee-generated schedules often print
     * (b) and (c) as the SAME text, and when the security's own name contains a
     * wide gap the row splits mid-name:
     *   "BRITISH COLUMBIA(PROVINCE OF)CANADA 1.3%    01-29-2031    <same again>"
     * splitNameDesc then hands back nameCol = "...1.3%" and descCol =
     * "01-29-2031 ...1.3% 01-29-2031", which is letter-rich enough to be
     * preferred — so MetLife's $8.3B plan stored 58 holdings each wearing its
     * maturity date as a PREFIX ("01-29-2031 BRITISH COLUMBIA..."). A
     * description that merely repeats the identity carries no information the
     * identity lacks, so the identity wins and the glue never happens. */
    if (dClean && nameCol && nameCol.length >= 12) {
      const a = dClean.toLowerCase().replace(/\s+/g, " ");
      const b = nameCol.toLowerCase().replace(/\s+/g, " ");
      /* The test is NOT "does the description contain the identity" — that is
       * the ordinary and correct "American Funds | Growth Fund of America R6"
       * layout, where the description is the informative half and must win.
       * (The first version of this check used containment and collapsed
       * Plexsys's menu from 32 rows to 3 manager names; the gate caught it.)
       * The duplicate case is narrower: removing the identity from the
       * description leaves no WORDS behind, only dates and punctuation. */
      if (a.includes(b)) {
        /* v104: A VINTAGE IS INFORMATION. The residue test asked whether any
         * LETTERS survived removing the identity from the description, which
         * is right for v69's case — "01-29-2031 BRITISH COLUMBIA…1.3%
         * 01-29-2031", where the residue is the same maturity date twice and
         * carries nothing. It is wrong for the commonest target-date layout
         * there is:
         *
         *     American Funds     American Funds 2010 R6
         *     American Funds     American Funds 2015 R6
         *
         * The residue "2010 r6" has exactly one letter, so the description was
         * blanked and every vintage fell back to the house. All twelve then
         * merged on the name "American Funds" into one holding worth 43% of
         * W. L. Gore's $2.0B plan. Measured across published lineups: 273
         * plans and $10.3B carry a row named only after a house holding at
         * least a quarter of the lineup.
         *
         * So strip what v69 actually meant by "no information" — dates and
         * rates — and then ask whether anything identifying is left. A
         * four-digit year or a share-class token is as distinguishing as a
         * word: it is the entire difference between one vintage and the next. */
        const residue = a.split(b).join(" ");
        const stripped = residue
          .replace(/\d{1,2}\s*[-\/]\s*\d{1,2}\s*[-\/]\s*\d{2,4}/g, " ")   // 01-29-2031
          .replace(/\d+(?:\.\d+)?\s*%/g, " ")                              // 1.3%
          .replace(/\bdue\b|\bmaturing\b/g, " ");
        const letters = stripped.replace(/[^a-z]/g, "").length;
        const vintage = /(?:19|20)\d{2}\b/.test(stripped) || /\b[a-z]{1,3}\d{1,2}\b/.test(stripped);
        if (letters < 4 && !vintage) dClean = "";
      }
    }
    let name;
    let iss = null;
    /* v70: the 8-LETTER FLOOR was silently renaming 12,850 rows after the
     * manager. Great Gray files a textbook two-column schedule —
     *   "Great Gray  |  Index 2040 R  |  **  |  12,945,215"
     * — but "Index 2040 R" carries only six letters, so the description was
     * rejected and the row fell back to the identity column: the fund became
     * "Great Gray", and so did the twenty other vintages beside it. Measured
     * universe-wide: 12,850 rows across 5,392 entries (8.3%) are named
     * nothing but a manager — Vanguard 1,928, Fidelity 1,827, American Funds
     * 1,342. A target-date vintage is exactly the kind of real fund whose
     * name is mostly digits, so the floor was excluding the names it should
     * have been protecting. When the identity column is SHORT (<=3 words,
     * i.e. a house name rather than a fund name) a description of four-plus
     * letters that carries a digit or a second word is the product, and the
     * house belongs in `iss` where v67 put it. */
    /* An identity column is a HOUSE NAME when it is short, or when it ends in
     * an institution suffix — "Great Gray Trust Company" is four words and was
     * missing the <=3 test, so its funds kept falling back to the house.
     * This only decides WHICH COLUMN WINS; it never drops a row, so employer
     * stock ("Genuine Parts Company", "Hess Corporation" — measured as 3,034
     * institution-suffixed names, many of them real holdings) is untouched:
     * those rows carry a type-only description and keep their own name. */
    /* v100: JUDGE THE WHOLE IDENTITY, NOT THE LAST LINE OF IT. These two
     * predicates decide whether the identity column names a product or merely
     * a house, and they were reading `nameCol` — the fragment that happens to
     * sit on the VALUE line — while the name actually used is `full`, which
     * includes the wrapped prefix accumulated in nameBuf.
     *
     * Amgen files its collective trusts wrapped:
     *     NT Collective Russell 3000 Index Fund / Non
     *     Lending*            Collective Trust Fund 22,328,542 units   2,073,570,958
     * `full` is right ("NT Collective Russell 3000 Index Fund / Non Lending"),
     * but `nc` was "Lending*" — one word, no digit, no fund/trust token — so
     * the identity was judged not-a-product, the generic description won, and
     * the row was named "Collective Trust Fund". Six such rows then merged on
     * that shared name into ONE holding of $3,587,717,422, 47% of the plan's
     * shown assets, displayed as a fund that does not exist. Sister rows
     * survived only because their fragment happened to contain "Fund" or
     * "Trust" ("Ex/US Fund / Non Lending*", "Investment Trust II*"), which is
     * how the same menu ended up half right.
     *
     * `full` always contains nameCol, so this widens what the predicates see;
     * it never narrows it. */
    const nc = (full || nameCol || "").trim();
    const shortIdentity = nc && (nc.split(/\s+/).length <= 3 ||
      (/\b(?:trust (?:company|co)|bank|advisors?|asset management|investments?)\.?$/i.test(nc) && nc.split(/\s+/).length <= 5));
    const dLetters = dClean.replace(/[^a-z]/gi, "").length;
    /* A CATEGORY phrase in the description is only worth discarding when the
     * identity actually names a product. "BLACKROCK LIFEPATH INDEX 2030 K |
     * Target-date retirement" should keep the fund; "Vanguard | Target Date
     * Retirement" must NOT collapse to "Vanguard" — that is the bare-manager
     * defect v70 fixed, and the first version of the category list
     * reintroduced it. Measured: 1,642 rows carry a Morningstar-style
     * category as the name, and they split in two — some have the whole fund
     * in the identity, others only the house. Where only the house is there,
     * "Vanguard · Mid Cap Growth" is the most the filing gives, and the
     * existing rendering already says exactly that. */
    const identityIsProduct = nc && (/\d/.test(nc) || nc.split(/\s+/).length >= 3 ||
      /\b(?:r[1-6]|k\d?|adm|inv|instl?|idx|index|fund|trust|pool)\b/i.test(nc));
    const catDesc = dClean && (CATEGORY_PHRASE.test(
      String(dClean).replace(/\s+[\d,]{3,}(?:\.\d+)?\s*(?:\(\d+\))?\s*$/, "").trim()) || CAT_VEHICLE.test(
      String(dClean).replace(/\s+[\d,]{3,}(?:\.\d+)?\s*(?:\(\d+\))?\s*$/, "").trim()));
    /* v102: A CATEGORY DESCRIPTION MAY ONLY BEAT A HOUSE, NOT A SHORT FUND.
     *
     * `!identityIsProduct` was standing in for "the identity is only a house
     * name", but it actually tests word count and fund-ish tokens, so any
     * SHORT REAL FUND NAME failed it. SAP America files its menu as a group
     * header with indented members:
     *
     *     (*)  Vanguard Funds:
     *            Emerging Markets Stock Index   Registered investment company
     *            Explorer                       Registered investment company
     *            Wellington                     Registered investment company
     *            Windsor II                     Registered investment company
     *
     * "Emerging Markets Stock Index" survives on word count; "Explorer",
     * "Wellington" and "Windsor II" do not, so they were all renamed
     * "Registered investment company" and merged on that shared name into one
     * row — 26% of a $9.2B plan, a fund that does not exist. Third distinct
     * cause of the same fabrication after v100 and v101.
     *
     * The real question was never length, it is whether the identity names a
     * FIRM. So ask that directly. v70 measured the opposite failure — 12,850
     * rows renamed after their manager because the description was rejected,
     * Vanguard 1,928, Fidelity 1,827, American Funds 1,342 — so the houses
     * that caused it are named explicitly and keep their v70 behaviour:
     * "Vanguard | Target Date Retirement" still yields the category, because
     * there the identity really is just the firm. */
    /* v167: A DESCRIPTION THAT IS ONLY A HOUSE NAME MAY NOT BEAT A REAL FUND
     * NAME IN THE IDENTITY — the symmetric half of the rule above, and v163
     * is what made it necessary. One filing lays the columns out the other way
     * round, the fund in (a) and the firm in (c):
     *
     *     CREF Stock R1                            TIAA-CREF          1,694,357
     *     TIAA Traditional Non Benefit Responsive  TIAA-CREF            966,895
     *     CREF Growth R1                           TIAA-CREF            594,526
     *
     * `TIAA-CREF` is one word by the space test, so it failed the two-word bar
     * and the identity won — until v163 taught that bar to split on hyphens.
     * Then every row was named `TIAA-CREF` and EIGHT real holdings merged into
     * one $4,403,864 row at 58.3% of The Illinois Center For Autism's plan:
     * the v100-v105 fabrication shape, created by a fix for the opposite
     * fragment. Caught by the #396 whole-store row diff, not by any count.
     *
     * The rule this states is the one v70 and v102 already state from the
     * other side: a bare FIRM is not the name of a holding, wherever it sits.
     * So it is refused only when the identity is NOT itself just a firm —
     * `Vanguard | Fidelity` keeps whatever behaviour it had, and the category
     * cases (`Vanguard | Target Date Retirement`) never reach this clause
     * because a category is not a house name. */
    const dHouseOnly = dClean && isHouseName(dClean) && nc && !isHouseName(nc);
    /* v224 (lineup B): `Various RIC, CIT, and common stocks` describes what a
     * white-label fund HOLDS; it is not the fund's name, and it beat
     * Capital One's `U.S. Small/Mid Cap Equity Fund` ($539M) in the identity. */
    const dVarious = dClean && /^various\b/i.test(dClean) && nc && /[a-z]{3}/i.test(nc) &&
      !isHouseName(nc) && !typeOnly(nc) && nc.split(/\s+/).length >= 2;
    const dUsable = dClean && !dHouseOnly && !dVarious && (!typeOnly(dClean) || (catDesc && isHouseName(nc))) &&
      /* v163: a HYPHEN joins words too. `High-Yield-Rtmt` is one token by the
       * space test and so failed the two-word bar, and the name fell back to
       * the bare identity — which is how `TIAA-CREF High-Yield-Rtmt` became
       * `TIAA-CREF` once that identity counted as a house (5 such rows in the
       * store). A hyphenated description is not a one-word junk fragment. */
      (dLetters >= 8 ? dClean.split(/[\s-]+/).filter(Boolean).length >= 2
        : shortIdentity && dLetters >= 4 && (/\d/.test(dClean) || dClean.split(/\s+/).length >= 2));
    if (TRACE_ROWS && traceHit(value, nameCol, descCol, dClean, full)) {
      console.error(`[row] value=${value}
   nameBuf = ${JSON.stringify(nameBuf)}
   nameCol = ${JSON.stringify(nameCol)}
   descCol = ${JSON.stringify(descCol)}${descPre ? `   (descPre ${JSON.stringify(descPre)})` : ""}
   full    = ${JSON.stringify(full)}
   dClean  = ${JSON.stringify(dClean)}  typeOnly=${dClean ? typeOnly(dClean) : "-"} catDesc=${!!catDesc} house=${isHouseName(nc)}
   -> name from ${dUsable ? "DESCRIPTION" : "IDENTITY"}`);
    }
    /* Only a NAME-SHAPED rejected description may disambiguate. Wells Fargo's
     * bond sleeve rejects `4.337%, $16,135,030 par (1` as its description, and
     * appending that to a name publishes a par amount as part of a holding —
     * the value-in-name shape. Letters, ordinary punctuation, no money, no
     * rate, nothing longer than a fund name. */
    /* v161: ...and only where the IDENTITY that beat it is a HOUSE. That is
     * the template this rule was built for (Mass General Brigham: house in
     * column (a), fund in column (c)), and confining it there is what keeps it
     * from touching anything else. v160 applied it to every row and cost
     * Hozhoni Foundation a real 34-row T. Rowe Price menu: the region still
     * scored the same, but a split inside the MENU candidate disqualified it
     * as `bestMenu`, the post-selection swap that had been rescuing the plan
     * stopped firing, and a 2-row Ameritas region won on closeness. A rule
     * that changes which REGION wins is doing something other than what its
     * description says. */
    /* v170: A TARGET-DATE YEAR IS NOT A PAR VALUE. The `\d{4,}` guard above
     * exists to keep `4.337%, $16,135,030 par (1` out of a holding name, and
     * it also refuses every retirement vintage — `RL 2035`, `LifePath 2050`.
     * IRISNDT (1,609 participants) files a clean coded John Hancock schedule
     * whose ten `RL 20xx` rows are therefore unlabelled, and they merge with
     * the house into one `JOHN HANCOCK` row of $21,512,753 = 53% of the plan.
     * THE COST IS NOT THE TEN ROWS. The split below fires only when the row
     * ALREADY STORED also carries `_dd`, and the first John Hancock row this
     * schedule presents is `RL 2020` — so one unlabelled row at the head of a
     * group silently disables the protection for every row behind it, and
     * `MONEY`, `IDX 500`, `AC EM`, `GLOBAL`, `AB HIF`, `OAK IF` and
     * `WELLS FGSF` merged too despite each having a perfectly good `_dd`.
     * Eighteen filed holdings in one row, verified against the filing to
     * within $11,731 of 0.05%. So: every 4+ digit run must be a plausible
     * vintage year for the description to survive; one par amount anywhere
     * still refuses the whole cell. */
    const dDigits = dClean ? (String(dClean).match(/\d{4,}/g) || []) : [];
    const dYearsOnly = dDigits.every((d) => d.length === 4 && +d >= 1950 && +d <= 2075);
    if (!dUsable && dClean && isHouseName(nc) && /^[A-Za-z][A-Za-z0-9 .,&'()\/-]{1,40}$/.test(dClean) &&
        !/[$%]|\bpar\b/i.test(dClean) && dYearsOnly) rejDesc = dClean;
    if (dUsable) {
      name = dClean;
      /* v67: KEEP the identity column instead of discarding it. This branch
       * is exactly where "Vanguard | Institutional 500 Index Trust D" lost
       * its Vanguard — 25+ billion-dollar filings confirmed by hand in the
       * 2026-08-24 test cycles, and the loss is worse than a missing ticker:
       * Harley-Davidson filed "Interest Held in Master Trust" in this column
       * with only "Various (includes Registered..." in the description, so
       * every master-trust guard keyed on those words passed the wreckage.
       * The issuer is stored as its own field (iss), never merged into the
       * name: names stay byte-identical to v66, so dedup keys, region
       * scores, confidence and the parser gate are untouched by design.
       * Kept only when it is name-shaped: not a type phrase ("Registered
       * Investment Company" is a TYPE-first layout, not an issuer), not
       * numeric residue, not a duplicate of the fund name itself. */
      const cand = full.replace(/\s{2,}/g, " ").trim();
      if (cand && cand.length >= 3 && cand.length <= 60 &&
          cand.split(/\s+/).length <= 7 &&
          cand.replace(/[^a-z]/gi, "").length >= 3 &&
          !/^[\d$*(]/.test(cand) && !typeOnly(cand) &&
          !/^(see attached|see accompanying|various|note \d)/i.test(cand) &&
          cand.toLowerCase() !== name.toLowerCase() &&
          !name.toLowerCase().includes(cand.toLowerCase())) {
        iss = cand;
      }
    } else {
      /* the description did NOT win, so the row is named from the identity
       * column — and there a wrapped description line is still the only extra
       * text the row has. Keep v129's reading verbatim (fullAll) so this
       * branch cannot lose anything the column split moved. */
      /* v164b: ...EXCEPT where v129's verbatim reading is the DESCRIPTION's
       * wrapped tail rather than the identity. When a value line carries only
       * the last word of a wrapped description, `fullAll` is that word and the
       * real identity sits in `full`, which v130's column split assembled from
       * the buffered line:
       *
       *     Fidelity Blue Chip Growth Commingled Pool Class A   Large Cap Equity Collective Investment
       *     Trust                                          $          1,210
       *
       * `full` = "Fidelity Blue Chip Growth Commingled Pool Class A",
       * `fullAll` = "Trust" — and the row published as **Trust** at 8.3% of the
       * plan while the fund's own name was in hand. Nothing is lost by
       * preferring `full` here, because the clause only fires when the
       * description ALREADY contains the fragment being dropped. Confined to a
       * fragment (type-only, or under eight letters) so an ordinary wrapped
       * identity keeps v129's reading. */
      let base = fullAll;
      const faTrim = fullAll.trim();
      if (full && full !== fullAll && !fullAll.includes(full) && faTrim &&
          full.replace(/[^a-z]/gi, "").length > fullAll.replace(/[^a-z]/gi, "").length &&
          (typeOnly(faTrim) || fullAll.replace(/[^a-z]/gi, "").length < 8) &&
          dClean && dClean.toLowerCase().includes(faTrim.toLowerCase())) base = full;
      /* v224: the `Various …` description refused above sat partly on the line
       * ABOVE (its column's wrap); that half is description too, not identity */
      if (dVarious && descPre && full && fullAll.startsWith(descPre)) base = full;
      name = base;
      for (const [re] of TYPE_PATTERNS) {
        const m = base.match(re);
        if (m && m.index > 3) {
          const cut = base.slice(0, m.index).replace(/[-–—,\s]+$/, "");
          // only strip a type phrase when a real name remains — "BlackRock
          // Short-Term Investment Fund" must not shrink to "BlackRock".
          // "U. S. GOVERNMENT SECURITIES" splits into two "words" but its
          // cut is letter-poor punctuation — keep the full name so the
          // residue filter below doesn't silently drop the row (Verizon
          // Master Savings Trust summary lost its $2.77B govt row this way).
          // EXCEPT when the letter-poor cut is column glue swept into the
          // name cell ("6,793,341 $ 6,793,341 $ - $ -", "$ $ $ $",
          // "2020 2019 |"): those are statement fragments, and keeping them
          // let junk statement regions outscore real 4i tables — surface
          // the cut so the residue filter drops the row as it did pre-v32.
          if (cut.split(/\s+/).length >= 2) {
            /* v220: A HOUSE, A TYPE AND THEN A DASH IS NOT A HOUSE NAME.
             * BellRing Brands (873296749|001) files its collective trusts
             * with one space between the columns:
             *   * The Vanguard Group Collective Trust - Vanguard Target Retirement 2030 Trust I  ** 4,713,608
             * so the whole line is one identity cell, this cut kept the text
             * BEFORE the type phrase, and thirteen vintages were published
             * as `The Vanguard Group` and SUMMED: $32,809,619, 54% of the
             * plan, equal to the filing's own "Total Investment in Units in
             * Collective Trusts". When a dash follows the type phrase, the
             * text after it is the product and the text before it is the
             * issuer — the same reading the multi-space render of the SAME
             * schedule gets (`Mutual Fund - Vanguard Explorer Fund …`). */
            const rest = base.slice(m.index + m[0].length).match(/^\s*[-–—:]\s*(\S.*)$/);
            if (rest && cut.replace(/[^a-z]/gi, "").length >= 3 && isHouseName(cut) &&
                rest[1].replace(/[^a-z]/gi, "").length >= 6 && !typeOnly(rest[1].trim()) &&
                /\b(?:fund|trust|index|portfolio|class|retirement|\d{4})\b/i.test(rest[1])) {
              name = rest[1].trim();
              if (!iss) iss = cut;
              break;
            }
            /* HELD, measured 2026-12-23: recording what this cut throws away as
             * `_dd` un-merges 32 corpus menus (`Fidelity Government` = the
             * Money Market Fund + its K6 class; U.S. Holdings' ten `VANGUARD
             * TARGET` vintages) but flips Hillsdale College's 118-row menu to
             * a fair-value-note region on a 0.1497 vs 0.1480 score tie. Not
             * shipped until the region contest stops being that fragile. */
            /* v222: ...and never cut a name down to a BARE HOUSE when the text
             * after the type phrase still names a product. `American Funds
             * Mutual Fund R6 | Mutual Fund` published as **"American Funds"**
             * and `T. Rowe Price US Treasury Money | Registered Investment
             * Company` as **"T. Rowe Price"** — the comment above already
             * says "BlackRock Short-Term Investment Fund must not shrink to
             * BlackRock", and the two-word test was its only proxy. The whole
             * cell is kept, as filed; `Vanguard Mutual Fund`, whose remainder
             * is nothing but the type phrase, still cuts as before. */
            if (HOUSE_ONLY.test(cut.replace(/^[*^†‡(#]+\s*|\s*[*^†‡)#]+$/g, "").trim()) &&
                base.slice(m.index).replace(re, " ").replace(TYPE_WORDS, " ").replace(/\b(?:fund|class|shares?)\b/gi, " ")
                  .split(/[^A-Za-z0-9]+/).some((w) => w.length >= 2 && /[A-Za-z]/.test(w))) { name = base; break; }
            if (cut.replace(/[^a-z]/gi, "").length >= 3) { name = cut; break; }
            if (/[$|]|\d,\d{3}/.test(cut)) { name = cut; break; }
          }
        }
      }
      if (name.length < 3) name = base;
      /* v147: A HOUSE PLUS A TYPE-ONLY PRODUCT PHRASE IS THE FUND'S NAME.
       * "Invesco | Stable Value Fund" and "TIAA | Money Market-Rtmt" name a
       * product; the description reads as type-only ("stable", "fund" are
       * type words), the identity wins, and the row publishes as the bare
       * house — the v104 family. v146's `N/R` strip exposed 121 such rows /
       * 102 plans / 267,852 ppl that the trailing marker had kept from
       * reading as type-only. Compose the two when the identity is a house
       * and the phrase is a product, not a class label ("Mutual funds"). */
      if (dClean && nc && isHouseName(nc) && !identityIsProduct && typeOnly(dClean) &&
          !GENERIC_TYPE_NAME.test(dClean) && !CATEGORY_PHRASE.test(dClean) &&
          !GENERIC_TYPE_ANY.test(dClean) && dClean.split(/\s+/).length >= 2 &&
          dClean.replace(/[^a-z]/gi, "").length >= 8 && !/\d{3,}/.test(dClean) &&
          !new RegExp("^" + nc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(dClean)) {
        name = `${nc} ${dClean}`.replace(/\s+/g, " ").trim();
      }
      /* v164: A FRAGMENT IDENTITY MAY NOT WIN MERELY BECAUSE THE DESCRIPTION
       * WAS REFUSED. v162 taught the parser that a category plus a vehicle
       * ("Asset Allocation Mutual Fund") is a type phrase, which was right and
       * un-merged 1,717 rows — but a refusal is not an endorsement of whatever
       * sits in the other column. Where the identity is a BRAND FRAGMENT the
       * row fell back to it and got worse, not better: measured on the store,
       * 21 rows / 16 plans / 14,820 ppl, and they read
       *
       *   "Global Mutual fund"                       -> "First Eagle"
       *   "Small Cap Growth Equity Collective Trust" -> "MassMutual"
       *   "Balanced Fund Pooled Separate Accounts"   -> "American"
       *   "Large Cap Equity Collective Investment Trust" -> "Trust"
       *
       * In each the two columns hold HALVES OF ONE NAME — the filing writes
       * "First Eagle | Global Fund", the house in (a) and the rest in (c) —
       * and the rest of the same lineup proves it: 29 of First Eagle's 30 rows
       * publish the description with the identity in `iss`. So compose them
       * rather than choosing. Composition cannot merge rows (the identity is
       * what distinguishes them), which is the property v162 was protecting.
       *
       * Confined so it cannot reach either shape this rule sits between: a
       * FUND-SHAPED identity keeps winning alone (PennyMac's "Fidelity Freedom
       * 2045 Fund", the whole point of v162), and a BARE CLASS LABEL in the
       * description is not composed at all (SAP's "Explorer | Registered
       * investment company" — CATEGORY_PHRASE, not CAT_VEHICLE — which is the
       * v102 fabrication). Only a category that carries real investment
       * vocabulary adds anything to a brand. Where the identity is ITSELF a
       * type word ("Trust"), there is no brand to keep and the description
       * stands alone. */
      const dCat = dClean ? String(dClean).replace(/\s+[\d,]{3,}(?:\.\d+)?\s*(?:\(\d+\))?\s*$/, "").trim() : "";
      if (dCat && nc && CAT_VEHICLE.test(dCat) && !CATEGORY_PHRASE.test(dCat) &&
          name.trim().toLowerCase() === nc.trim().toLowerCase() && nc.length <= 34 &&
          /^[A-Za-z][A-Za-z0-9 .,&'()\/-]{2,33}$/.test(nc) && nc.split(/\s+/).length <= 4 &&
          !/\d{3,}/.test(nc) &&
          !new RegExp("^" + nc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(dCat)) {
        const ncType = typeOnly(nc);
        if (ncType || !identityIsProduct) {
          const composed = ncType ? dCat : `${nc} ${dCat}`.replace(/\s+/g, " ").trim();
          if (composed.length <= 70) name = composed;
        }
      }
    }
    /* v220: A LEGEND CODE IS NOT RESIDUE WHEN THE FILING'S LEGEND DEFINES IT.
     * Empower's coded template names a non-ticker option `1P1495A` — the
     * letters P and A, two, so the residue guard below dropped it as a
     * "9.50 percent" fragment before applyLegend could name it. Balchem lost
     * its $21,014,053 Guaranteed Income Fund that way; Flushing Bank lost
     * nineteen of 27 holdings (every `1P0797A`-shaped PGIM / separate-account
     * code) and published the eight ticker-shaped survivors at ratio 0.51.
     * Kept only when the LEGEND names the code, so an undefined code is still
     * residue and applyLegend never has to publish a bare code. OCR's trailing
     * `.`/`,` (`1P0804A.`) is shed so the key matches the legend's. */
    {
      const lc = name.trim().replace(/[.,;:]+$/, "");
      if (opts.legend && LEGEND_CODE.test(lc) && opts.legend.has(lc)) name = lc;
    }
    // Drop non-name residue like "9.50 percent" (wrapped loan-rate lines)
    if (!(opts.legend && opts.legend.has(name)) &&
        name.replace(/\bpercent\b|\bto\b/gi, "").replace(/[^a-z]/gi, "").length < 3) continue;
    /* v220: AN INITIALISM IDENTITY BESIDE A TYPE-ONLY DESCRIPTION IS ONE NAME.
     * Lincoln National files `LNC | Common stock | 140,687,355` and
     * `LNL | Investment contract — at contract value | 404,468,759`: the
     * description is type-only, so the identity won, and a three-letter
     * identity then failed the four-character floor below — $545M, 14% of the
     * plan, gone from a CONFIDENT menu at ratio 0.85. The floor exists for
     * fragments; an all-capitals 2-3 letter identity beside a real type phrase
     * is the filer's own abbreviation of the issuer, so the row keeps both
     * columns exactly as filed. Nothing is invented: both halves are the
     * filing's text, and a row with no such description still drops. */
    /* Two refusals, both read off the replay. A share-class token is not an
     * issuer: `VANGUARD INTERNATIONAL GROWTH` / `ADM  Registered Investment
     * Company` is an Admiral wrap whose first line the section-header rule
     * took, and composing it published `ADM Registered Investment Company`.
     * And a bare CLASS LABEL (`Mutual Fund`, `Common stock`) names no
     * holding — except beside the SPONSOR's own initialism, where `LNC |
     * Common stock` is the employer's stock as the filer itself names it. */
    if (name.length < 4 && /^[A-Z]{2,3}$/.test(name.trim()) && name.trim() === nc &&
        !/^(?:ADM|ADV|INV|INS|INST|SVC|RET|CL|CLS|SER|TR|FD|IDX|IX|PL|PLN)$/.test(nc) &&
        dClean && typeOnly(dClean) && dClean.replace(/[^a-z]/gi, "").length >= 8 &&
        (!isGenericTypeName(dClean) || (opts.sponsorInit && nc === opts.sponsorInit)) &&
        !/\d{3,}/.test(dClean) && dClean.length <= 60) {
      name = `${nc} ${dClean}`.replace(/\s+/g, " ").trim();
    }
    if (!name || name.length < 4) continue;
    // date fragments assembled from wrapped heading lines
    if (/(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}\b/i.test(name)) continue;
    // "Artisan Mid Cap Account Total" style subtotal rows would double-count
    // the component rows above them; "Page subtotal" survives arithmetic
    // detection when the page holds skipped rows (loans)
    /* v70: the trailing-total guard was SINGULAR. "Investment Totals" — a
     * subtotal — survived it, and because a subtotal repeats the value of
     * everything above it, the region sum doubled and its coverage ratio hit
     * 1.94, which cost the plan its whole 24-fund target-date menu. Found by
     * reading v69's losses: what looked like a lost menu was a FOUND menu
     * that one plural word disqualified.
     * ONLY the trailing form is added. An anchored "^totals?" was tried and
     * immediately dropped "Total Return Bond Fund Class I" — PIMCO, Met West
     * and Baird all run funds by that name. (SKIP_ROW's line-level "^total"
     * has the same hazard and predates this; it needs its own measurement
     * before anyone touches it.) */
    if (/\btotals?\s*$/i.test(name) || /^page (sub)?totals?\b/i.test(name.trim())) { nameBuf = []; continue; }
    /* v69: a leading bare maturity date is column glue, never the start of a
     * security's name ("01-29-2031 BRITISH COLUMBIA..."). Backstop for the
     * duplicated-column fix above, since other layouts reach the same shape. */
    name = name.replace(/^(?:\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}|\d{4}-\d{2}-\d{2})\s+(?=\S)/, "");
    /* v74: a leading number EQUAL to the row's own value is the share column,
     * not part of the name. Money-market and stable-value funds hold units at
     * $1.00, so shares and dollars coincide and the count lands in front of
     * the name: "12,553,193 Money Market Fund", "8,669,840 FIDELITY BANK TRUST
     * SHORT TERM INVESTMENT FUND", "299,638.1700 Par Value Money Market Fund".
     * 80 rows across 57 entries, 56 of them confident — and reading them, the
     * HOLDINGS ARE REAL. This is a naming fix, so the row and its value stay;
     * only the prefix goes, and region sums are untouched by construction.
     * A unit word left stranded by the strip goes with it. */
    let leadStripped = 0;
    {
      const lead = name.match(/^([\d,]{4,})(?:\.\d+)?\s+(?=\S)/);
      if (lead && Number(lead[1].replace(/,/g, "")) === value) {
        name = name.slice(lead[0].length)
          .replace(/^(?:sh\.?|shares?(?:\s+of)?|units?|par value)\s+(?=\S)/i, "");
        leadStripped = 1;
      }
    }
    name = name.replace(/\s*\*+\s*$/, ""); // trailing footnote markers
    // OCR reads an empty cost-column dash as "=" glued to the name's tail
    // ("Fidelity TRIM 2030 Trust Company ="). ONLY "=": a trailing "~" run
    // is a Form-5500 dotted LEADER (pdftotext renders "......" as tildes)
    // and condemns its row downstream — stripping it admitted a Teamsters
    // form-page line at $452k; hyphens are the same trap
    // (v108, Compass image-table class)
    name = name.replace(/[\s=]+$/, "");
    // wrapped lines carry their column gaps into the assembled name
    name = name.replace(/\s{2,}/g, " ");
    /* v148 (queue item (f) A1, the rest of the parser half): a house that
     * opens the name TWICE is the identity glued in front of a description
     * that already carries it — "Fidelity Fidelity 500 Index", "American
     * Funds American Funds 2040 Target Date Fund", "VOYA Voya Fixed Account".
     * v146's footnote-letter fix covered one template; 202 plans / 375,590
     * ppl / 760 rows still publish the doubling by other routes (several via
     * prior-year fallbacks that cannot be traced in-sandbox). The display
     * strip has shipped this exact expression since 2026-09-18; the store
     * now says the same. Up to three words, and a real word must follow. */
    name = name.replace(/^((?:\S+\s+){0,2}\S+)\s+\1(?=\s+\S)/i, "$1");
    /* v74: the EFAST2 placeholder guard, applied to the ASSEMBLED NAME.
     * The line-level test above only sees the line carrying the VALUE, and on
     * a rendered form page the placeholder text and the number are on
     * different lines. The sponsor's address block wraps —
     *     738 ABCDEFGHI
     *     c/o NE Davis St
     *     Portland      OR  97232        624100
     * — so the first two lines buffer as a wrapped name and "624100" becomes
     * its value. That number is the NAICS BUSINESS CODE from box 2d, not a
     * dollar amount (624100 = Individual and Family Services; 623000, 623110,
     * 541330 and friends show up the same way).
     * Measured: 411 rows across 410 entries, 390 of them CONFIDENT, and every
     * sample is a sponsor address block. Nothing legitimate contains a run of
     * the alphabet, so the name is enough to condemn the row. */
    if (/ABCDEFGHI|CITYEFGHI|\bABCDE\b/.test(name + " " + (iss || ""))) { nameBuf = []; continue; }
    // "N/A" is the cost column (col d) gluing onto the name — 20k+ stored
    // names carried it ("500 Index Fund N/A"); note references are auditor
    // cross-refs, not part of the fund's name ("... (see Note 5)")
    name = name.replace(/(^|\s)N\/A(?=\s|$)/gi, " ")
      .replace(/\s*\(\s*(see\s+)?notes?\s+[^)]{1,16}\)\s*$/i, "")
      // a lone trailing "0" is a glued zero-cost column (double-rendered
      // schedules, Plexsys class) — with it stripped, both renditions
      // produce the same name and the same-value dedup collapses them
      .replace(/\s+0$/, "")
      // trailing footnote-column residue: "Target date fund #",
      // "Interest in Eaton Stable Value Fund - See" (wrapped "- See
      // Footnote 1" cross-ref) — never part of the fund's name
      .replace(/\s+#$/, "")
      .replace(/\s*[-–—]\s*see$/i, "")
      .replace(/\s{2,}/g, " ").trim();
    if (!name || name.length < 4) continue;
    /* v70: the 4i COLUMN HEADER, wrapped and parsed as a holding. 459 stored
     * rows begin with a fragment of "(b) identity of issue, borrower, lessor
     * or similar party | (c) description of investment including maturity
     * date, rate of interest, collateral, par, or maturity value". SKIP_ROW
     * catches the header when it starts a line, but a wrapped continuation
     * starts mid-phrase ("party date,rate of interest, collateral, par, or
     * maturity"). STRIP rather than drop: one in this class reads "par, or
     * maturity value Fidelity Government" — the header ran into the next
     * row's real name, so removing the header RECOVERS the fund. */
    /* Strip ONLY when the row actually opens with unmistakable header text —
     * "party date", "rate of interest", "maturity value", "identity of
     * issue". The first version stripped each header word independently and
     * had no word boundary, so "Parnassus Core Equity Fund" became "nassus
     * Core Equity Fund" and a full header line eroded to "maturity". The gate
     * caught both. Requiring the phrase before touching anything makes the
     * strip safe: a fund whose name merely starts with "Par" is not a header. */
    /* v139: three shapes leaked past the v70 trigger, measured on the v138
     * store — "maturity date <fund>" (440 rows: the caption's "including
     * maturity date" wrapped with the last two words alone), "Par or Maturity
     * Value <fund>" (20: no comma, which `par\s*,` required), and "of
     * Investment Cost Value <fund>" (10: the caption's SECOND line, which
     * "description of investment" never matched). A "(b) "/"(c) " column
     * letter also defeated `^[^a-z]*` because "b" is a letter (9 rows). */
    if (/^(?:\(?[a-e]\)\s*)?[^a-z]*(?:(?:similar\s+)?party\s+date|rate of interest|(?:including\s+)?maturity (?:value|date)|par\s*,?\s*(?:or\s+)?maturity|identity of issuer?|(?:description\s+)?of investment|cost\s+value|current\s+value)/i.test(name)) {
      const stripped = name
        .replace(/^(?:\(?[a-e]\)|(?:similar\s+)?party\b|\bdate\b|\bincluding\b|\brate of interest\b|\bcollateral\b|\bpar\b|\bor\b|\bmaturity (?:value|date)\b|\bidentity of issuer?\b|\bborrower\b|\blessor\b|\bdescription of investment\b|\bof investment\b|\bcost value\b|\bcurrent value\b|\bcost\b(?=\s+value\b)|\(\$\)|[\s,()])+/i, "")
        .trim();
      /* And the REMAINDER must not itself be header vocabulary: a truncated
       * header ("...par, or maturity") erodes to the bare word "maturity",
       * which is 8 characters of nothing. */
      if (stripped.length >= 4 && /[a-z]{3}/i.test(stripped) &&
          !/^(?:maturity|value|par|interest|collateral|date|issue|investment|borrower|lessor)s?$/i.test(stripped)) name = stripped;
      else { nameBuf = []; continue; }
    }
    if (!name || name.length < 4) { nameBuf = []; continue; }
    /* v70: participant-LOAN prose. 758 stored rows are the wrapped text of a
     * loan row's description ("Interest rates ranging from 4.25% to 9.50%",
     * "maturing at various dates through October 2034", "from participants
     * ranging from..."). The loan row itself is excluded by type; these are
     * its runaway continuation lines, and they name nothing. */
    if (/^(?:from participants|maturing at various|various maturity|(?:interest )?rates? ranging|bearing interest at|range from \d{4}|collateralized by|secured by participants|with various maturity)/i.test(name)) { nameBuf = []; continue; }
    /* v131: THE SAME CLASS, UNANCHORED — and it is 6,937 published plans /
     * 12.7M participants, not the 758 rows v70 could see. The guard above is
     * anchored at the start of the name, and a loan row's description arrives
     * with anything at the front: "October 2029 at interest rates ranging from
     * 4.25% to 9.50% $" is 96.5% of The Haddad Organization's $58.2M plan and
     * sits above its ten real Vanguard funds; Adient publishes THREE of them
     * ("3.25% - 8.50% maturing through 2032.") and one real row. Read from the
     * store, 25 random members of this population were 25 loan rows.
     * The test is what the name is MADE of rather than where it starts: loan
     * language present, no security identity, and nothing left once rates,
     * dates and repayment vocabulary are removed. That residue rule is what
     * keeps the real holdings whose names contain the same words — "Putnam
     * Retirement Advantage Select Maturity R", "FNR 2017-11 KA, FANN, Expected
     * Maturity 2025", "or maturity value AB DISCOVERY GROWTH Z" — all of which
     * the first draft of this predicate dropped. */
    if (isLoanNoteName(name)) { nameBuf = []; continue; }
    /* v135: prose, not a holding — see isProseRowName. Dropped at the same
     * site and for the same reason as the loan-description rows: the value
     * belongs to something the filing names elsewhere, and publishing the
     * sentence fragment attaches money to a holding that does not exist. */
    if (isProseRowName(name)) { nameBuf = []; continue; }
    /* v70: SUBTOTALS HIDDEN BY SPACED-LETTER DAMAGE. Some PDFs extract with
     * letters scattered — "Tota l mutua l funds", "Tot al cont r i but i ons",
     * "To tal In ve stm e n t A sse ts" — and the damage carries the row
     * straight past every ^total guard. 58 such rows are stored, and a
     * subtotal is worse than a bad name because it DOUBLE-COUNTS the rows it
     * summarises. Fire only on the damage signature: removing all spaces
     * reveals a leading "total", AND the raw name contains a single-letter
     * word. A genuine fund ("To Talent Fund") squashes to "totalent" but has
     * no lone letter, so it is untouched. The lone letter must appear in the
     * first THREE tokens, where damage to the word "total" would land: a
     * trailing share class is not damage, and requiring it anywhere in the
     * name dropped "Vanguard | Total Return Bond Fund Class I" on the "I".
     * That is the hazard flagged when this class was first left alone —
     * "Class A", "Fund I", "TR B" — walked into one rule later. */
    /* grand/net variants too: "Gra nd tota l" squashes to "grandtotal", which
     * a bare ^total test misses. */
    /* v73: the short token must be part of the DAMAGED WORD, not merely near
     * it. "first three tokens" was a proxy for "inside the word total", and
     * it went wrong the moment a fund's own name began with Total and used a
     * two-letter abbreviation: "Vanguard | Total Intl Bd Idx Admiral" died on
     * "Bd", and with it went Reliance One's whole 30-fund menu — losing that
     * $5,394 row broke the arithmetic subtotal detector downstream (the
     * "Mutual funds, at fair value" subtotal no longer equalled the rows
     * above it), the region doubled to ratio 1.95, and a four-row class-label
     * table won instead. "Total Bd Idx", "Total US Bond", "Total Intl Bd" are
     * ordinary recordkeeper abbreviations of the most widely held funds in
     * the country.
     * The damage signature is exact: the word "total" is SPLIT, so the
     * fragments spelling it are themselves short. Consume only the leading
     * tokens that spell the matched word and look for damage there. An
     * undamaged "Total …" spells it in one token and can never match. */
    /* Form 5500 line items, not holdings: "5 Total number of participants at
     * the beginning of the plan year   5   439,390" leads with the line
     * number, so SKIP_ROW's line-anchored ^total never sees it. The old
     * spaced-letter rule swallowed it by accident, on the "of" — narrowing
     * that rule to real damage means naming this class properly. No fund is
     * called "Total number of …". (Howmet's stored lineup carries one of
     * these today; this removes it there too.) */
    if (/^total\s+(?:number|amount|value|dollar value)\s+of\b/i.test(name.trim())) { nameBuf = []; continue; }
    const sqTot = name.replace(/\s+/g, "").match(/^(?:grand|net|sub)?total/i);
    if (sqTot) {
      const toks = name.trim().split(/\s+/);
      let acc = "", k = 0;
      while (k < toks.length && acc.length < sqTot[0].length) { acc += toks[k]; k++; }
      if (toks.slice(0, k).some((w) => w.length <= 2 && /^[a-z]+$/i.test(w))) { nameBuf = []; continue; }
      /* v74: …but "TOTAL b b  $18,971,978" is still a grand total. v73 narrowed
       * this guard to damage INSIDE the word "total", which was right for
       * "Total Intl Bd Idx Admiral" and wrong here: the old first-three-tokens
       * test had been catching these by the stray "b" (empty column letters
       * from the form rendering), and v73's laid-out-row exemption then let
       * the wide line through the prose guard too. Both halves together
       * doubled 24 confident lineups to ratio ~1.9-2.2 — Historic Tours of
       * America gained exactly one row, its own $18.9M total, and lost its
       * menu.
       * What separates them is what FOLLOWS the word: a fund has real words
       * after "Total", a damaged total has only column debris. Require at
       * least one remaining token of three or more letters. */
      const rest = toks.slice(k);
      if (!rest.some((w) => /[a-z]{3,}/i.test(w))) { nameBuf = []; continue; }
    }
    /* v71: the 4i FOOTNOTE. Schedules close with "* Indicates a
     * party-in-interest as defined by ERISA", and 107 stored rows are that
     * sentence — one of them a 21-row plan's TOP holding, because the
     * footnote sits near a value on the same line. The leading asterisk is
     * stripped upstream as the party-in-interest MARKER, which is what lets
     * the sentence through. */
    /* v74: PLURAL. Auditors write "Represent parties-in-interest." as often as
     * the singular, and v71's guard only matched "party". The row carries the
     * schedule's grand total because the footnote sits beside it, so a missed
     * one doubles the whole region: Current Lighting's "Represent
     * parties-in-interest. $77,822,202" put its 30-fund menu at ratio 1.96 and
     * cost it confidence. Four of the twenty-four v73 casualties were this
     * word. */
    if (/^\s*(?:indicates?|denotes?|represents?)\b.{0,60}part(?:y|ies)[- ]in[- ]interest|^part(?:y|ies)[- ]in[- ]interest\b/i.test(name)) { nameBuf = []; continue; }
    /* v70: STOPWORD FRAGMENTS. "of year" was a $0.3B plan's top holding —
     * the tail of a wrapped "…at end of year" heading, four characters past
     * the minimum-length check and made of nothing but function words. A name
     * that is only prepositions plus a generic time/scope noun names nothing. */
    if (/^(?:of|at|in|for|to|from|the|and|as)(?:\s+(?:of|at|in|the|a))?\s+(?:years?|periods?|dates?|plans?|end|beginning|december|june)$/i.test(name.trim())) { nameBuf = []; continue; }
    /* v133: A UNITS MARKER IS NOT A HOLDING. "(in thousands)" is read
     * elsewhere as the scaling declaration it is (v125, v129); when it sits in
     * the identity column of a table whose values are alongside, it also
     * parsed as a NAME, and the number beside it became its value. Published
     * examples: New York Life Insurance (15,340 participants) shows
     * "(in thousands)" at $464,500,000 = 40% of a five-row menu; Caterpillar,
     * Ecolab, Domino's, Continental Casualty, Cleveland-Cliffs, Arcosa and
     * Solar Turbines carry smaller ones — 9 published lineups / 10 rows /
     * 143,083 participants. It also decides a whole plan elsewhere: First
     * American Financial's 2024 filing wins its region on a fair-value note
     * where this row is 32%, and with the row gone the note cannot win. */
    if (UNITS_MARKER_NAME.test(name.trim())) { nameBuf = []; continue; }
    // financial-statement rows ("Participants 41,200,000", "Company",
    // "Rollover", "From participants") leak in when a candidate region
    // sweeps a contributions schedule — bare finance nouns are never funds
    if (/^(participants?|company|employer|employee|rollovers?|forfeitures?|interest|dividends|other|contributions?|(?:from|to) participants?|other net disbursements?|net disbursements?)$/i.test(name.trim())) continue;
    /* v75: the same schedule with a SECOND word. "Employer match", "Participant
     * rollovers", "Employee deferrals" name where the money came from, not what
     * it is invested in — a contributions-by-source table, swept in when a
     * candidate region reaches it. The v44 rule above is anchored to bare
     * nouns, so every two-word form walked past it.
     * Measured: 183 rows across 137 entries, 83 of them confident, 45 distinct
     * names, and reading all 45 they are sources without exception
     * ("Participant rollovers" 49, "Employee Rollover" 14, "Employer match" 8).
     * The second word carries the whole rule: "Employer Stock Fund" and
     * "Company Stock" name real holdings and are untouched, as are participant
     * LOANS, which are a filed 4i line. */
    if (/^(?:employer|employee|participants?|company)['’]?s?\s+(?:match(?:ing)?|profit\s+sharing|rollovers?|contributions?|deferrals?|discretionary|elective|safe\s+harbor|non-?elective|forfeitures?)\b/i.test(name.trim())) { nameBuf = []; continue; }
    /* v75: Form 5500 INSTRUCTION TEXT read as a holding. "d Total income. Add
     * all income amounts in column (b) and enter total" was Westlie Motor's
     * largest "fund" at $2,497,256 — the Schedule H line 2d figure. v73's
     * laid-out-row exemption is what let these through: form lines are dot-
     * leadered and columnar, which is exactly what that rule takes as evidence
     * of a table row.
     * Measured: 72 rows across 49 entries, 36 confident, 50 distinct names, and
     * all 50 are form boilerplate. "2d Business code (see instructions) 75
     * CHESTNUT RIDGE ROAD" is the same NAICS-code-as-dollars mechanism the
     * ABCDEFGHI guard catches, in filings whose address block is real text so
     * that guard never fires. No fund is named after the instructions for
     * filling in a form. */
    // tested against the RAW assembled cell as well as the cut name: a type
    // cut can strip the instruction text and leave the street address behind
    // ("2d Business code (see instructions) 75 CHESTNUT RIDGE ROAD" ->
    // "CHESTNUT RIDGE ROAD"), which is no more a holding than the whole line
    if (/\(see instructions?\)|\benter total\b|\badd all\b.{0,24}\bamounts?\b|\benter name and ein\b|\benter the (?:number|amount) of\b/i
        .test(name + " " + fullAll)) { nameBuf = []; continue; }
    /* v75: "c/o" is an ADDRESS, and the third variant of the same defect. The
     * ABCDEFGHI guard catches the sponsor address block when EFAST2 left its
     * placeholder text in; where the filer's address is real text there is
     * nothing alphabetic to condemn — but the wrapped address still becomes a
     * name and the box-2d business code still becomes its value.
     * Measured on rows the placeholder guard does NOT already catch: 19 rows,
     * 19 entries, 18 CONFIDENT, and every single value is a NAICS code —
     * "c/o Katy Freeway Houston $522,130", "c/o WINOOSKI PARK COLCHESTER
     * $611,000", "2 Nazareth c/o Lane St. Louis $623,000". Care-of is postal
     * notation; no fund is named with it. */
    if (/\bc\s?\/\s?o\b/i.test(name)) { nameBuf = []; continue; }
    /* …and the plain street address, with no care-of and no placeholder text.
     * Found by the near-miss sweep the FEIN entry introduced: rows whose value
     * is NAICS-shaped and whose name is address-shaped but which no existing
     * guard catches. The answer was THREE — "250 MUNOZ RIVERA AVENUE
     * $524,150" (insurance agencies), "8280 WILLOW OAKS CORPORATE DRIVE SUITE
     * 450 $541,330" (engineering services), one more. Three rows is below the
     * bar for a new rule on its own; it is worth it here only because it
     * closes the family, and because the sweep's real finding is that the
     * family IS now closed — after four guards, three rows remain.
     * A house number followed by a street suffix, with no fund vocabulary
     * anywhere in the name. "State Street", "Dodge & Cox International St" and
     * every other house whose name contains a street word are excluded by the
     * fund-vocabulary test — that false positive is exactly what the first
     * version of this sweep returned, 2,094 rows of real funds. */
    if (/^\s*(?:\d{1,6}|p\.?\s?o\.?\s+box)\b[^,]{0,40}?\b(?:street|avenue|road|drive|boulevard|lane|suite|highway|parkway|court|place|circle|plaza|blvd|pkwy)\b/i.test(name)
        && !/\b(fund|trust|index|idx|class|portfolio|pool|equity|bond|stock|cap|growth|value|income|target|retirement|admiral|instl|institutional|annuity|market|account)\b/i.test(name)) { nameBuf = []; continue; }
    /* statement carry-forward openings. "Balance (Previous) $6,819,178" was
     * 99% of its plan's displayed lineup. 14 rows, 8 confident. */
    if (/^balance\s*\((?:previous|prior|forward|beginning)\)?|^(?:previous|prior|beginning|opening)\s+balance\b|^balance\s+forward\b/i.test(name.trim())) { nameBuf = []; continue; }
    // administrative-expense NOTE rows ("Payroll taxes 79,790 74,287",
    // "Occupancy", "Printing and postage") leak from two-column expense
    // schedules with the PRIOR-year figure as the line-terminal "value" —
    // bare accounting nouns are never funds
    if (/^(payroll( taxes| audits)?|employee benefits|occupancy|office( expenses?)?|office equipment( and rental)?|printing( and postage)?|postage|legal( and collection| fees)?|accounting( fees)?|audit(ing)? fees?|consulting|insurance|utilities|earnings|custodial (fees?|services)|recordkeeping fees?|trustee fees?|investment and custodial services|outside services|temporary services|security expense|conferences and meetings|travel( and conferences?)?|repairs and maintenance|reimbursements to related organizations?)$/i.test(name.trim())) continue;
    /* v74: the SAME expense schedule, phrased the ways the v44 list did not
     * enumerate. "Advisory fees" and "Professional fees" were two of the four
     * "holdings" St. Louis Auto Dealers displayed, next to "Collective trusts"
     * and "Mutual funds" — an expense note that reached ratio 0.93 and won.
     * Harvested rather than appended (report #42): every stored holding name
     * of four words or fewer ending in fee/expense/revenue/compensation/charge
     * vocabulary is 75 distinct names over 139 rows, and reading all 75 they
     * are accounting lines without exception — "administration fees",
     * "contract administrator fees", "bad debt expense", "prepaid expense".
     * The few that carry a fund name ("Mid Cap Value Fee", "S&P 500 Revenue")
     * are revenue-SHARING schedules, per-fund fee disclosures rather than
     * holdings, so they belong out too.
     * The break case is the share class, which is where the trailing-word
     * rules have gone wrong before: "Great Gray Retirement Date 2045 Trust Fee
     * Class R1" ends in "R1", "AST Wilmington … Fee Class" ends in "Class".
     * Only a name ENDING in the accounting noun matches. */
    if (/\b(?:fees?|expenses?|revenues?|compensation|charges?)$/i.test(name.trim())) { nameBuf = []; continue; }
    /* v74: an EIN is not a dollar amount. Employer identification numbers are
     * written NN-NNNNNNN, so a page heading like "PLAN ID #002; EIN:
     * 16-1187872" hands the row parser a name ending in "EIN:" and a
     * seven-digit "value" of $1,187,872. Measured across the stored lineups:
     * 728 entries carry one, 679 of them CONFIDENT, 773 rows in total, and
     * the fabricated amounts run to $14,400,225. Every one of the 25 sampled
     * was this same heading; no fund name ends in "EIN".
     * Removing them lowers those regions' sums (report #38 — judge junk
     * removal region by region): the fake row is a median 4.8% of its entry,
     * but in 99 entries it is over a quarter, and those are the ones to read
     * in the re-parse verdict. A confidence band propped up by an invented
     * seven-figure holding was never real. */
    /* v76: FEIN. The v74 rule above anchored on `\bein\b`, and in "FEIN" the
     * word boundary is not there — "OCEAN'S ELEVEN CASINO 401(k) PLAN PLAN
     * FEIN#: 33- $733,380" walked straight past a guard written that same day.
     * Measured on rows the v74 rule does NOT already catch: 255 rows across
     * 252 entries, 236 of them CONFIDENT, values to $4.7M. Filers write it
     * "FEIN 36-", "FEIN: 94-", "FEIN #75-", "PLAN FEIN 98-".
     * A guard is only as wide as the spellings it was shown. */
    /* v130: tested against the ROW as assembled, not only against the chosen
     * name. Colgate-Palmolive's form page prints "Plan Sponsor EIN  13-1815595"
     * under a wrapped "Plan"; once the column split handed the description the
     * name, the row was called "Plan 13" and sailed past a guard that was
     * looking for a name ENDING in "EIN". It published $1,815,595,000 — an EIN
     * read as dollars — at 36% of the plan, and carried Colgate over the
     * confidence band. A guard keyed to one rendering of a row is not a guard. */
    if (/\b(?:f?ein|employer identification(?: number)?)\b[\s:;#.,\/–—-]*\d{0,3}(?:[\/–—-]\d{0,3})?[\s–—-]*$/i
        .test(name.trim()) ||
        /\b(?:f?ein|employer identification(?: number)?)\b[\s:;#.,\/–—-]*\d{0,3}(?:[\/–—-]\d{0,3})?[\s–—-]*$/i
        .test(fullAll.trim())) { nameBuf = []; continue; }
    /* Income phrases that name no fund. Deliberately only these three: the
     * measurement over 6,890 income-shaped stored rows is overwhelmingly REAL
     * fund vocabulary ("Vanguard Target Retirement Income" 1,223, "Dodge & Cox
     * Income" 341, "PIMCO Income" 170), so a general income rule would rename
     * thousands of genuine holdings. Interest/dividend/accrued income are the
     * only unambiguous accounting members, and "Dividend and interest income"
     * was a displayed holding at Hydro-Air Components. */
    if (/^(?:accrued income|interest income|dividend and interest income|interest and dividend income)$/i.test(name.trim())) { nameBuf = []; continue; }
    // page carry-forward subtotals ("Forward  $21,786,094  $23,237,830" at
    // the top of every continuation page) — the same-name dedup SUMS the
    // distinct per-page values into a fake nine-figure "fund"
    /* v69: the same carry-forward, with the page reference still attached.
     * The v44 rule anchored at the end of the name, so "Balance Forward from
     * Page 12" survived and became a $0.5B plan's TOP holding — and because
     * the same-name dedup SUMS distinct per-page values, several of them
     * compound into one large fake fund. Allow the trailing reference. */
    if (/^(balance |carried |brought )?forwards?(\s+(from|to)\b.*)?$/i.test(name.trim())) { nameBuf = []; continue; }
    /* v68: AUDITOR LETTERHEAD. The page carrying the "Schedule H, Line 4i"
     * TITLE is often the audit firm's report page, and its letterhead parses
     * as holdings — Global Tax Management stored "Maillie LLP | maillie.com
     * 500 North Lewis Road, Limerick PA" as its largest "fund" while the real
     * menu (TRP Capital Appreciation $11.0M, Vanguard index funds) sat
     * unread 650 lines later. A web domain, a "Firm LLP |" masthead, or a PO
     * Box is never a fund name; killing these rows also drops the region's
     * score so the real schedule can win. */
    if (/\b[a-z0-9-]+\.(?:com|net|org|us)\b/i.test(name) ||
        /\b(?:llp|llc|p\.?c\.?|cpas?)\s*\|/i.test(name) ||
        /\bp\.?\s?o\.?\s+box\s+\d/i.test(name)) { nameBuf = []; continue; }
    // form/signature boilerplate that assembles into a named row
    if (/signature of (the )?(plan administrator|plan sponsor|employer|dfe)|^amounts per (the )?form \$?5?500\b/i.test(name)) continue;
    // OCR'd FORM-PAGE lines (Schedule H Part II items) parse as holdings on
    // scanned filings: "K Net income (loss). Subtract lime 2j..." $55M,
    // "companies (e.g., Mutual FUNGS)", "(6)Total Additions" (Galliano) —
    // form-instruction vocabulary never appears in a real fund's name
    if (/subtract li[nm]e|add lines? \d|net income \(loss\)|\(e\.?g\.?[,.]|transferred (from|to)\b|total (additions|deductions)\b|balance and additions|\(specify\)|type of contract|disbursed from|to pay benefits\b/i.test(name)) continue;
    // OCR-garbled dot leaders ("seecseecsessseesess", "..sscesss") — runs of
    // only s/c/e letters that real words never reach ("assesses" peaks at 7)
    if (/[sce]{8,}/i.test(name)) continue;
    // EIN/plan-number heading lines glue to a column value and land as fake
    // $1M+ "holdings" ("SPONSOR EIN: 23-", "PLAN'S EMPLOYER IDENTIFICATION
    // NUMBER: 34-" — that one displayed the EIN's own last digits as a
    // $4.4M fund) — they inflate the region sum and tank its assets ratio
    if (/^(sponsor(?:['’]s)? |plan(?:['’]s)? )?(federal )?(employer|employee) identification number\b|^(sponsor |plan )?ein\b|^e\.\s?i\.\s?n\.?\s*[:#]|^plan number\b|\bein\s*#?\s*\d{0,2}-?$/i.test(name.trim())) continue;
    // heading variants that defeat the anchored guard above: "Name of Plan
    // Sponsor: BitGo, Inc. Employee Identification Nu…" (511 confident
    // lineups carried this class, found by the audit's lineup-junk
    // tripwire; "EMPLOYEER" is a common OCR misread)
    // r? must stay OPTIONAL: "EMPLOYEE IDENTIFICATION NO." (Werner) — a
    // v49 edit made the r required and the tripwire caught the survivor
    if (/name of plan sponsor|employe{1,2}r?(?:['’]s)? identification|identification number|^\s*plan name\b/i.test(name)) continue;
    // OCR'd Schedule H form lines that reach row shape (v57, from the
    // #136 lineup-junk HIGHs): "d Total of balance and additions (add
    // lines 7b and 7C(6))", "K Net income (loss). Subtract lime 2j from
    // lime 2C" ("lime" is tesseract's favorite misread of "line"),
    // "@ Type of contract: (1) [] individual policies", and form-item
    // rows like "(13) [Pl]ans) interest in master trust…" (Paychex)
    if (/\b(?:add|subtract) l[i1]nes? \d|\bl[i1]me \d|total of balance and additions|^\W*type of contract\b/i.test(name)) continue;
    if (/^\(\d{1,2}\)\s.{0,15}?(?:interest|value of plan|total\b|net (?:income|assets)|receivables)/i.test(name.trim())) continue;
    // v49 edge-sample findings (all were confident rows): loan-rate range
    // fragments ("ranging from 4.25% to" = a $13M "fund"), truncated class
    // stems ("Common /"), and PROVIDER-TOTAL statement rows — a bare
    // custodian name ("Vanguard" $19M) is an assets-at-provider aggregate,
    // never a menu option
    if (/^\W*ranging from\b|^common ?\/?$/i.test(name.trim())) continue;
    // v48 residue sweep (the tripwire's remaining ~165): every EIN-heading
    // spelling, statement-reconciliation rows ("Net gain per the Form
    // 5500"), OCR'd Paperwork Reduction notices ("lnstructlons"), and
    // truncated sponsor headings — none of these words appear in real
    // fund names
    if (/\bform\s+\$?5?500\b|(federal|pension) identification num|identification number:?\s*\d{0,2}[-–]?\s*$|\bof plan sponsor:|paperwork reduct|the [li]nstruct[li]ons for|\bschedule\s+h\b/i.test(name)) continue;
    // dotted-leader runs are USUALLY form/TOC lines ("(1) Employer
    // Securities ......."), but some real menus typeset leaders between the
    // fund name and its value — dropping those cost a confident Vanguard
    // menu 5 of 17 rows. Strip the leaders and keep the row when what
    // remains reads like a fund name; item-numbered and type-only residue
    // is still the form/TOC junk the original rule targeted.
    // leaders come in two typesettings: consecutive dots ("Fund......") and
    // SPACED dots ("PIMCO . . . . Income Institutional", the Costco/JPM
    // class, where the run separates the issuer column from the description
    // column of the SAME row). Both strip to a space; initials like "U.S."
    // have only two dots and never match the 3+/4+ runs.
    if (/\.{6,}/.test(name) || /(?:\.\s){4,}/.test(name)) {
      const del = name.replace(/ ?\.{3,} ?/g, " ").replace(/(?: ?\. ){3,}\.? ?/g, " ").replace(/\s{2,}/g, " ").trim();
      if (/^\(?[a-z0-9]{1,3}\)/i.test(del) || typeOnly(del) || !/[a-z]{3}/i.test(del)) continue;
      name = del;
    }
    // cipher-font residue that reached row shape ("S@CUrities"): symbols
    // embedded inside words, or several non-name symbols, never appear in
    // honest fund names — these built the 2 known junk-confident lineups
    if (/[a-z][@#$%=_~`^{}\[\]<>][a-z]/i.test(name) || (name.match(/[@#=_~`^{}\[\]<>\\]/g) || []).length >= 2) continue;
    // financial-statement line items and note prose that sweep in with a
    // trailing number ("Net income per Form 5500", "Interest and dividend
    // income - investments", "Participants may borrow …") — AVI-SPL's
    // junk-confident 5-row "lineup" was built of these
    /* v68: OCR turns "receivable" into "recervable"/"recelvable", so an exact
     * spelling let Buchanan's participant-loan row through as a fund. Same
     * lesson as the "fair valuc" guard: match the stem, tolerate the middle. */
    if (/^net (?:income|assets)\b|per form 5500|^interest and dividend|^contributions? rec\w{0,3}vable|^participants may borrow|^notes? rec\w{0,3}vable/i.test(name.trim())) continue;
    // statement-of-net-assets lines assembled across wraps ("Assets
    // Investments, at fair value") — the line-level SKIP_ROW can't see
    // the assembled form
    /* v68: OCR misreads defeat an exact-spelling guard. Buchanan Ingersoll's
     * scanned schedule stored "Investments at fair valuc" — $412M, 99.4% of the
     * plan — because the v44 rule spells "value". The stem plus one or two
     * trailing characters covers valuc/valuo/valu without matching real fund
     * names, which never open with "investments at fair". */
    /* v69: also "INVESTMENTS (at Fair Value)" — the parenthesised form, which a
     * $2.8B plan stored as 99% of its table. Parens and case vary; the phrase
     * does not. */
    if (/^(assets[.,]?\s+)?investments?,?\s*[—–(-]{0,2}\s*at (fair|contract) valu\w{0,2}\b/i.test(name.trim())) continue;
    // section SUBTOTALS spelled as class descriptions instead of "Total…"
    // ("Interest in common/collective trusts $4,474,697,107", "Assets Held
    // for Investment", "Employer-related investments: Employer securities")
    // — Sempra Savings Master Trust double-counted its whole schedule to
    // ratio 3.0 and lost a clean $5.95B menu. Bare "Interest in" is the
    // type-cut residue of the same rows. Kohler-style "interest in master
    // trust" HOLDINGS are untouched (different stem, gate-verified).
    if (/^assets held for investment\b|^employer-related investments?\b|^interest in$|^interest in (?:common ?\/? ?collective trusts?|registered investment compan(?:y|ies)|pooled separate accounts?|103-12 investments?)\s*$/i.test(name.trim())) continue;
    // Schedule H part-II item lines ("(c) Value of interest in ...") leak
    // when a type-cut removes their dotted leaders before the leader check
    if (/^\(?[a-z0-9]{1,3}\)\s*value of\b|^value of interest\b/i.test(name.trim())) continue;
    /* v155: a Schedule H / Form 5500 LINE REFERENCE is not a holding — `le 1f`,
     * `1d(2) 0 0 le 0 0 1f`, `(a) Amount (b) Total 2b(6)`, `2e(2) 0 2e(3)`,
     * `(3) Other`, `6a(2), 6b, 6c` — form pages parsed as a region published
     * these on 75 confident lineups / 298k ppl (State Street and Deutsche
     * Bank 12 of 17 rows; Endeavor Health's 2023 fallback `le 1f` at 88%). */
    {
      const fm = name.trim().match(/^\((\d{1,2})\)\s+(.*)$/);
      if (fm) { if (SCHED_H_ITEM.test(fm[2]) || isClassLabel(fm[2])) continue; name = fm[2]; }
    }
    if (FORM_LINE.test(name.trim())) continue;
    /* v159: a participant-loan MATURITY phrase is not a holding and not the
     * start of one. `due 2025 to 2029`, `maturing though 2032 with interest at
     * 4.25%-9.50%`, `through January 2031 -0` published as rows on 22 lineups;
     * Weyerhaeuser (13,967 ppl) had `through November 2039` — the loan line's
     * tail — joined by the two-column wrap onto its first real fund, so its
     * largest holding (30%) read `through November 2039 Vanguard Institutional
     * 500 Index Trust`. The phrase alone is dropped; a phrase followed by a
     * name is stripped from it. */
    {
      const mat = name.trim().match(/^(?:through|thru|due|maturing(?:\s+th(?:r)?ough)?)\s+(?:[A-Za-z]+\s+)?\d{4}(?:\s*(?:to|-|–|and)\s*\d{4})?\s*/i);
      if (mat) {
        const rest = name.trim().slice(mat[0].length).replace(/^(?:with|bearing|at)\b.*$/i, "").trim();
        if (rest.split(/\s+/).filter(Boolean).length < 2 || /^-?\d/.test(rest)) continue;
        name = rest;
      }
    }
    // rows often carry no type of their own — it lives in the section header
    // ("Common/Collective Trusts"). SDBA/loans must not inherit: those section
    // types would wrongly collapse itemized rows.
    let rowType = type;
    if (!rowType && curSection) {
      const secType = classify(curSection);
      if (secType && secType !== "SDBA" && secType !== "Participant loans") rowType = secType;
    }
    // ownType = the row carried its OWN investment-type column, so it is a
    // proven 4i data row rather than a plausible-looking text line; the
    // sub-$10k residue filter trusts that proof (see parse4i)
    // the identity column carries the >5%-of-plan marker mid-line ("Fidelity**
    // 500 Index Fund ... 1,234"), which the end-of-line strip never reaches:
    // 3,000 published issuers still read "Fidelity**" after v127 stripped the
    // header path alone. Strip at the push so both paths are clean. Not a
    // version bump on its own — app.js already strips it for display and
    // lookup, so readers see clean names now; the store catches up on the
    // next real re-parse.
    /* v154: an identity cell that ends in a TYPE phrase names the firm AND the
     * vehicle — `Vanguard Group Registered investment company`, `Principal
     * Life Insurance Company Pooled separate account` (IBEW 124's template).
     * The head is the issuer; the tail is the row's type when the row carries
     * none of its own (a classified phrase only — a tail `classify` cannot
     * name stays on the cell). */
    let issCell = iss ? iss.replace(/[*^†‡]+/g, "").replace(/^#\s*|\s*#$/g, "").trim() : "";
    /* v173, second path: the continuation header reaches the issuer through
     * the ROW's own identity column as well as through a colon section line.
     * New York-Presbyterian (66,650 ppl) files `Mutual funds (continued)
     * Harbor Capital` in the identity cell of the first row after the page
     * break; the section-header fix above cannot see it, and the row level and
     * the header level are different places — the lesson v170 and v172 each
     * paid for once. Same split, and here the type test has to be made
     * explicitly, because nothing downstream asks it of an issuer CELL. It is
     * confined to cells that actually carry a marker, so no row without one
     * changes: a type-only identity cell is load-bearing elsewhere (it can
     * supply the row's type) and this version does not touch it. */
    if (issCell && /continued/i.test(issCell)) {
      const c = CONT_HEADER(issCell);
      issCell = c && !typeOnly(c) && !CATEGORY_PHRASE.test(c) ? c : "";
    }
    let issTail = false;
    if (issCell) {
      const tail = issCell.match(ISS_TYPE_TAIL);
      if (tail && tail.index >= 3) {
        const head = issCell.slice(0, tail.index).replace(/[\s,\-–—/]+$/, "");
        const tType = classify(tail[0]);
        if (head.length >= 3 && tType !== "SDBA" && tType !== "Participant loans") {
          issCell = head; issTail = true;
          if (!rowType && tType) rowType = tType;
        }
      }
    }
    /* v170: the footnote marker no legend explains, stripped from the FINAL
     * name. v169 stripped it from `body` only, and its verdict measured what
     * that misses: 1,943 rows -> 663 rather than ~0. The marker usually sits
     * at the end of the row's NAME CELL, not at the end of the line —
     * `* Blue Chip Sep Acct + | Pooled Separate Account | ** | 3,961,588`
     * (Westmont Hospitality, 2,094 ppl) — so `body` still had two columns
     * after it when the strip ran. Doing it here catches every path into the
     * name, whichever column won. A leading space is still required, so a
     * rating or class suffix welded to a word (`AA+`) is untouched. */
    name = name.replace(/\s+[+~]+\s*$/, "");
    /* v172: `Various` is never the NAME of a holding, and the row level is the
     * wrong place to say so. Oracle publishes `Various investments, including
     * registered market funds and c` at $3,405,120,000 (9.6% of a $35B plan);
     * MSK Group publishes a bare `Various` at 59% of its menu. But Sempra's
     * trust files `Various | Self-Directed Brokerage Acct | $222,238,162`,
     * where `Various` is the honest IDENTITY of a brokerage window holding
     * many issuers and the description carries the real name. A SKIP_ROW arm
     * killed that whole line and the parser gate caught it — so the test
     * belongs on the RESOLVED name, after the description has had its chance.
     * Sempra keeps its row because its final name is the brokerage account. */
    let altName = false;
    if (/^various\b/i.test(name.trim())) {
      /* v175: BEFORE DROPPING A PROSE NAME, ASK THE OTHER CELL.
       *
       * v172 was right that `Various …` is not the name of a holding and
       * WRONG to delete the whole row when the filing names the thing in its
       * other column. Apple files
       *
       *   BROKERGE ACCOUNT        Various Accounts        2,153,504,672
       *
       * — identity `BROKERGE ACCOUNT` (the filing's own typo), description
       * `Various Accounts`. The description won the name, the prose rule fired
       * on it, and **$2,153,504,672 of Apple's brokerage window vanished from
       * the menu its 145,428 participants read**; the published lineup fell
       * from 98.7% of the plan to 91.7% with nothing saying so.
       *
       * This is the SEMPRA CASE WITH THE COLUMNS SWAPPED. Sempra files
       * `Various | Self-Directed Brokerage Acct`, prose in the identity and
       * the real name in the description, and the parser gate caught that
       * orientation while v172 was being written — which is exactly why this
       * one went unnoticed: a gate specimen proves the orientation it pins,
       * not the axis it lies on.
       *
       * The class is small, exact and unanimous: 6 rows / 6 plans / 160,758
       * participants, and every one is a brokerage window — Apple, Beall's
       * (`Schwab Self-Managed Brokerage Investments`), Wieden & Kennedy,
       * Streamland, Snider Motors, Rousselot. The remaining 280 deleted rows
       * across 269 plans have no real other cell (Oracle, Intuit,
       * Progressive's category summaries) and are NOT touched here: whether an
       * unitemised remainder should publish under an honest aggregate label is
       * a separate question, and it is the owner's.
       *
       * The identity is used only when it is not itself prose and not a bare
       * type label — the same two shipped predicates the rest of the parser
       * asks. `NOT_FUND_SHAPED` will then class most of these as the aggregate
       * disclosures they are, which is the correct downstream treatment. */
      /* CORRECTED before dispatch. The first draft accepted any identity that
       * was not prose and not type-only, and a re-size against the ACTUAL
       * condition (not the vocabulary list I first sized with -- 129 rows /
       * 127 plans, not the 6 I published) showed that admits two shapes this
       * parser has already paid to exclude:
       *
       *   Trustmark files THREE rows whose identity is `Charles Schwab & Co.,
       *   Inc.` -- restoring all three under one name merges them in the dedup
       *   into a single $13.9M holding that does not exist, the v160 shape;
       *   Kirkland & Ellis files a bare `Vanguard`, which is the bare-house
       *   class v167 closed.
       *
       * So the identity must also clear `isHouseName`. Neither plan is in the
       * corpus, so the diff could not have caught this -- the re-size did. */
      /* v176: NARROWED, after v175 published a $1.7B phantom.
       *
       * v175 accepted any identity that was not prose, not type-only and not
       * a known house. Thrivent Financial for Lutherans (9,282 ppl) files its
       * whole balance under the bare identity `Thrivent`, and v175 published
       * **$1,700,835,259 at 99.2% of a six-row menu** — turning a plan that
       * had correctly published NOTHING (v171 carried the same row as
       * `Various participant` and was not confident; v174 had no row at all
       * at ratio 0.010) into a $1.7B fabrication. It was the `+1 confident`
       * in #415's coverage line: a metric moving the right way for the worst
       * possible reason. `isHouseName` does not refuse it — the house list
       * holds Vanguard and Fidelity, not Thrivent — and extending that list
       * is whack-a-mole against every insurer in the country.
       *
       * An arithmetic guard was tried FIRST and abandoned after three
       * placements, each of which silently did nothing and each of which
       * taught something: before the dedup the row was 49.7% of a
       * double-rendered region; on `allRows` alone the `hard` and `pair`
       * variants brought it straight back at 99.0%; on all three sets it
       * returned again. Chasing it down the pipeline was treating a symptom.
       *
       * The evidence says the rule should be narrow, not guarded: ALL SIX
       * genuine cases are brokerage windows — Apple `BROKERGE ACCOUNT`,
       * Beall's `Schwab Self-Managed Brokerage Investments`, Wieden & Kennedy
       * and Rousselot `Participant-Directed Brokerage accounts`, Streamland
       * `Individual Brokerage Accounts`, Snider `Schwab Brokerage Account`.
       * None is a bare firm. So the identity must NAME AN ACCOUNT, which is a
       * property of the string alone and therefore has no placement problem
       * at all.
       *
       * The cost is on the record: Trustmark's three `Charles Schwab & Co.,
       * Inc.` rows are no longer restored, returning that plan to its v174
       * state. A marginal gain given up to shut a $1.7B hole. */
      const alt = issCell ? String(issCell).trim() : "";
      const ACCOUNT_ID = /\b(?:brokerg?e?|brokerage|self[- ]?directed|sdba|account|accounts)\b/i;
      if (alt && ACCOUNT_ID.test(alt) && !/^various\b/i.test(alt) && !typeOnly(alt) &&
          !isHouseName(alt) && alt.length >= 3) {
        /* AND THE PROSE IS KEPT AS THE REJECTED DESCRIPTION, which is what
         * stops the substitution merging rows. Trustmark files THREE rows
         * whose identity is `Charles Schwab & Co., Inc.` and whose
         * descriptions are `Various Unit Investment Trusts`, `Various Mutual
         * Funds` and `Various Stocks`. Naming all three from the identity and
         * throwing the description away keys them identically and the dedup
         * SUMS them: $11,571,694 + $1,797,981 + $546,532 = $13,916,207, a
         * holding that does not exist -- verified to the dollar on the real
         * filing, and `isHouseName` does not refuse the full corporate form.
         * Handing the prose to `_dd` lets the dedup's existing description
         * split keep the three apart, so the rows survive as three. Dropping
         * them would have been the easy answer and would have thrown away
         * real money. */
        rejDesc = String(name).trim();
        name = alt; issCell = ""; altName = true;
      } else { nameBuf = []; continue; }
    }
    rows.push({ name: name.slice(0, 90), type: rowType, value, sec: curSection, ...(rejDesc && rejDesc !== name ? { _dd: rejDesc.slice(0, 60) } : {}), ...(type ? { ownType: 1 } : {}), ...(issCell ? { iss: issCell.slice(0, 60), ...(issTail ? { _it: 1 } : {}) } : curIss ? { iss: curIss.slice(0, 60) } : {}), ...(leadStripped ? { _sl: 1 } : {}), ...(altName ? { _alt: 1 } : {}) });
    tailRow = rows[rows.length - 1]; tailLead = lead; sinceRow = 0;
  }

  // ARITHMETIC subtotal removal (owner directive after Sempra: takeaways
  // apply to ALL filers): a subtotal is arithmetic, not spelling. A row
  // whose value equals the sum of the preceding rows — since the last
  // boundary (section subtotal) or overall (grand total / carry-forward)
  // — is a subtotal no matter what it is called, in any auditor's
  // phrasing, any language, even OCR-garbled. Tolerance scales with group
  // size because cents are truncated per-row. Single-row "sections" stay
  // vocabulary-guarded (a coincidental equal-value pair must not merge).
  /* v74: the group is whatever sits ABOVE the subtotal, which is not always
   * "everything since the last subtotal". St. Louis Auto Dealers opens with a
   * Cash Equivalents section that has NO subtotal of its own, so by the time
   * "Mutual Funds $852,305" arrives the running group carries an extra
   * $9,534 of cash and the equality test misses by exactly that. Two class
   * subtotals survived, the region doubled to ratio 1.96, and a two-row
   * class-label fragment won the filing instead.
   * So ALSO test every SUFFIX: a row equal to the sum of the last j rows for
   * some j >= 2 is a subtotal of those j.
   * This runs as a FALLBACK after the original running-group test, and it
   * demands EXACT equality where that test tolerates j+2 dollars of cents
   * truncation. The loose tolerance is safe against one candidate group; it is
   * not safe against every suffix at once. Tried loose first and the parser
   * gate caught it: Reliance One's "Mid-Cap Growth Index Admiral" ($34,875)
   * sits $5 from the sum of the three rows above it, so it was dropped as a
   * subtotal — and removing it then broke the arithmetic for the REAL subtotal
   * below, which survived, doubled the region and cost the filing its menu,
   * 26 rows down to 4. A false positive here does not stay local; it corrupts
   * every later test in the same table. Real subtotals matched to the dollar
   * in every case examined, so exactness costs nothing. */
  const leaves = [];
  let group = 0, groupN = 0, leafSum = 0;
  /* v217: the tolerance is cents-truncation in DOLLARS. In a millions-stated
   * schedule a unit is $1M, so "groupN + 2" let Louisiana-Pacific's $13.9M
   * Mid-Cap Growth Fund pass as the "subtotal" of $0.5M + $9.8M and its $20.8M
   * 2020 Fund likewise — two real funds silently dropped. Millions values
   * carry one decimal, so a rounding tolerance there is a tenth per row. */
  const subTol = (n) => opts.smallValues ? 0.05 * n + 0.001 : n + 2;
  for (const r of rows) {
    if (groupN >= 2 && Math.abs(r.value - group) <= subTol(groupN)) { group = 0; groupN = 0; continue; }
    if (leaves.length >= 3 && Math.abs(r.value - leafSum) <= subTol(leaves.length)) continue;
    let hit = 0, suffix = 0;                    // suffix grows monotonically,
    for (let j = 1; j <= leaves.length; j++) {  // so the first exact hit is
      suffix += leaves[leaves.length - j].value; // the only one
      // v217: at $0.1M resolution an exact suffix match is a coincidence as
      // often as a subtotal (Louisiana-Pacific's $20.8M 2020 Fund equals its
      // six predecessors), so in millions mode only a row CALLED a total counts
      if (j >= 2 && Math.abs(suffix - r.value) < 1e-6 && (!opts.smallValues || /\btotal\b/i.test(r.name))) { hit = j; break; }
    }
    if (hit) { group = 0; groupN = 0; continue; }
    leaves.push(r); group += r.value; groupN++; leafSum += r.value;
  }

  /* v149: drop class subtotals beside their own itemisation before any view
   * (dedup, single-render, pair, restatement cut) is built — see
   * `subtotalIndices` above. `leafSum` and the group tallies are adjusted so
   * the region's own arithmetic stays consistent. */
  {
    const sub = subtotalIndices(leaves);
    if (sub.size) {
      let removed = 0;
      for (const i of sub) removed += +leaves[i].value || 0;
      if (TRACE_ROWS) console.error(`[subtotal] ${sub.size} class subtotal(s) removed at the leaves stage, worth ${removed}: ${[...sub].map((i) => `${String(leaves[i].name).slice(0, 30)}=${leaves[i].value}`).join(" | ")}`);
      const kept = leaves.filter((_, i) => !sub.has(i));
      leaves.length = 0; for (const r of kept) leaves.push(r);
      leafSum -= removed;
    }
  }
  /* v181: a row the filing calls a SUBTOTAL — see `namedSubtotals` above.
   * Dropped when the set holds the rows it covers, retyped when it does not;
   * `leafSum` follows the drops so the region's own arithmetic stays
   * consistent, exactly as v149 does. */
  {
    const { drop, retype } = namedSubtotals(leaves);   // `absorb` is applied in parse4i — see below
    if (retype.size) {
      for (const i of retype) {
        if (TRACE_ROWS) console.error(`[subtotal181] retype ${JSON.stringify(String(leaves[i].name).slice(0, 44))}=${leaves[i].value} (its rows are not in this set)`);
        leaves[i].type = SUBTOTAL_TYPE;
      }
    }
    /* v182's `absorb` is DELIBERATELY NOT APPLIED HERE, and the measurement
     * that decided it is worth keeping. Applying it in the leaves — where
     * `leafSum` feeds region selection — does get CVS Health the four option
     * subtotals its winning region never reaches ($4.43B large cap core,
     * $1.61B international equity, $1.45B diversified bond, $0.72B small mid
     * cap core; the wide region loses at 1.315 precisely because each of the
     * five subtotals is counted beside its own items). Measured on the real
     * filing: the wide region then wins with 39 rows at ratio **1.061** —
     * because CVS's international-equity block is FIVE rows and its
     * diversified-bond block SIX, far under the >=30 flood gate, so those
     * sections stay double counted while the two big ones fold. That trades a
     * double count for an OVERSHOOT, which is this project's fabrication
     * signature, and reaching those blocks needs a threshold chosen on one
     * filing rather than one reused from the fold. So the rule runs
     * POST-SELECTION (parse4i, below), where it cannot change which region
     * wins, and the four missing options stay a sized, recorded gap. */
    if (drop.size) {
      let removed = 0;
      for (const i of drop) removed += +leaves[i].value || 0;
      if (TRACE_ROWS) console.error(`[subtotal181] dropped ${drop.size} named subtotal(s) worth ${removed}: ${[...drop].map((i) => `${String(leaves[i].name).slice(0, 34)}=${leaves[i].value}`).join(" | ")}`);
      const kept2 = leaves.filter((_, i) => !drop.has(i));
      leaves.length = 0; for (const r of kept2) leaves.push(r);
      leafSum -= removed;
    }
  }
  /* v174: A FOOTNOTE REFERENCE IS NOT PART OF THE HOLDING'S NAME.
   *
   * 7,429 rows / 506 plans / 1,172,804 participants publish a name ending in
   * a bare `(1)`, `(2)` … that no legend on the page explains. FMR names 110
   * of its 120 rows `FID 500 INDEX (1)`; Edustaff 17 of 17; Thermo Fisher
   * (72,605 ppl) 24 of 28. At 50% or more of a menu it is 270 plans /
   * 458,348 participants.
   *
   * WHAT THIS IS AND IS NOT WORTH, measured before building it. It looked
   * like a lost fee cell on that scale and it is not: asking the shipped
   * `fundTickerInfo` the same name with and without the marker over all 7,429
   * rows, 1,313 ALREADY resolve with it, stripping gains 7 tickers across 7
   * plans / 4,309 participants, and 0 rows resolve to a DIFFERENT ticker. The
   * matcher is tolerant of the suffix. This is a readability repair for 1.17M
   * readers, not a data repair, and it is recorded as one.
   *
   * WHY IT IS GUARDED, which is the whole of the work. A blanket strip MERGES
   * rows the filing distinguishes — the v160 / Mass General Brigham
   * fabrication exactly. Measured whole-store: 5 collisions across 4 plans.
   * Chimes International (3,791 ppl) files `Pooled separate accounts NIA NIA
   * (1)` AND `(6)`; Western Ecosystems (524 ppl) files `Putnam Stable Value
   * Fund` both marked and unmarked; Urban School of San Francisco (220 ppl)
   * does the same on two TIAA Traditional rows; American Financial Group
   * (10,439 ppl) on its own sponsor name. Summing any of those pairs invents
   * a holding.
   *
   * So the strip runs HERE, at the dedup stage, where the whole row set is in
   * hand and a collision can be seen — not at the row level, where it cannot.
   * Two refusals, both on the same key the dedup itself uses: the bare name
   * must not already belong to an UNMARKED row, and the marked rows sharing a
   * bare name must all carry the SAME marker. A plan that files (1) and (6)
   * keeps both markers and stays two holdings. */
  {
    const dkey = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const unmarked = new Set();
    for (const r of leaves)
      if (r.value && !FOOT_REF.test(String(r.name))) unmarked.add(dkey(r.name));
    const groups = new Map();
    for (const r of leaves) {
      if (!r.value || !FOOT_REF.test(String(r.name))) continue;
      const bare = String(r.name).replace(FOOT_REF, "").trim();
      if (bare.length < 3) continue;
      if (!groups.has(bare)) groups.set(bare, []);
      groups.get(bare).push(r);
    }
    for (const [bare, rs] of groups) {
      if (unmarked.has(dkey(bare))) continue;                     // collides with a row the filing left unmarked
      if (new Set(rs.map((r) => String(r.name))).size > 1) continue; // the filing distinguishes (1) from (6)
      for (const r of rs) r.name = bare;
    }
  }
  /* v180: THE COST COLUMN, STRIPPED WHERE A COLLISION CAN BE SEEN.
   *
   * v179 shipped this strip inside `cleanDesc`, which sees ONE STRING. Dove
   * Schools (480 ppl) files 28 annuities distinguished ONLY by unit price —
   * `Annuities, @ $34.504330`, `@ $34.921285`, twenty-six more — so stripping
   * each in isolation produced 28 rows named `Annuities, @` and the dedup
   * SUMMED them into a $5,561,543 holding that does not exist. That is the
   * v100/Amgen shape rebuilt by a fix written to remove fabrications. It was
   * contained only because the plan fell under the three-row floor and
   * published nothing — luck, not design.
   *
   * The v174 block directly above states the rule this violated: the strip
   * belongs at the dedup stage, where the whole row set is in hand and a
   * collision CAN be seen. So the guard is v174's own line, not a second
   * invention: rows sharing a stripped name whose ORIGINALS differ are rows
   * the filing distinguishes, and they keep their names.
   *
   * Deliberately NOT copied from v174: its `unmarked` refusal. A footnote
   * marker distinguishes a real holding, but a cost column colliding with an
   * unstripped row is usually the SAME holding rendered twice — True Organic
   * Products files `American Funds Balanced Fund R6` beside `American Funds
   * Am Balanced R6 $0.00` at the identical $154,936, three such pairs,
   * $300,645 of double-counted phantom that v179 correctly removed. Blocking
   * that collision would give the double-count back. */
  {
    const groups = new Map();
    for (const r of leaves) {
      if (!r.value) continue;
      const bare = stripCostTail(r.name);
      if (bare === null) continue;
      if (!groups.has(bare)) groups.set(bare, []);
      groups.get(bare).push(r);
    }
    for (const [bare, rs] of groups) {
      if (new Set(rs.map((r) => String(r.name))).size > 1) continue; // the filing distinguishes them by price
      for (const r of rs) r.name = bare;
    }
  }
  /* v224 (lineup E): THE OCR'D COST COLUMN'S "x". Erh (Eagle Railcar) marks
   * the cost column with an `x` on every participant-directed row, and OCR
   * reads it into the name: `Vanguard Target Retirement 2030 FD | x`,
   * `Dodge & Cox Income F xX` — 21 of 23 rows, none of which resolves. Taken
   * off only when THREE or more rows in the region carry it, and never a lone
   * capital `X`, which is Dodge & Cox's real share class. */
  {
    const COST_X = /(?:\s+\|)?\s+(?:x|xX|xx|XX|Xx)$/;
    const hits = leaves.filter((r) => COST_X.test(String(r.name || "")));
    if (hits.length >= 3) for (const r of hits) {
      const nn = String(r.name).replace(COST_X, "").replace(/[\s|]+$/, "").trim();
      if (nn.replace(/[^a-z]/gi, "").length >= 4) r.name = nn;
    }
  }
  const seen = new Map();
  const seenStem = new Map();
  /* v216: A SHARED DESCRIPTION MAY NOT MERGE HOLDINGS WHOSE IDENTITIES ARE
   * DIFFERENT FUNDS. Polaris (10,502 ppl) files "Vanguard Target Retirement
   * 2050 | CCT lifecycle" and ten sister vintages; the description won the
   * name on every row, each kept its own fund in `iss`, and the rows SUMMED on
   * the shared name into one $657,429,862 "CCT lifecycle" holding at 51.9% of
   * the plan. TopBuild (19,361 ppl) did the same with 13 Fidelity Freedom
   * Index trusts under "Lifecycle fund" and five real mutual funds under
   * "Domestic equity fund". Found by the SEC 11-K cross-check (2026-12-18),
   * which tags each vintage separately — no count could see it, because every
   * dollar was present. v162 fixed this family one VOCABULARY at a time
   * ("Asset Allocation Mutual Fund"); this is keyed on STRUCTURE instead: two
   * rows under one name, different values, and BOTH identities are product
   * names rather than houses. Then each row is named by its own product. A
   * house identity (the same fund through four insurance carriers, v130) still
   * merges, and a schedule rendered twice still collapses on equal value. */
  /* FUND-shaped, never SECURITY-shaped: a managed account itemizes bonds and
   * stocks under one label ("Preferred stock", v74's specimen) and folding
   * those is deliberate, so an identity with a coupon, a maturity or a company
   * suffix never licenses a split. */
  const productIss = (s) => !!s && !isHouseName(s) && !typeOnly(s) &&
    /\b(?:funds?|trust|index|portfolio|pool|target|retirement|lifecycle|lifepath|freedom|class|r[1-6]|admiral|institutional)\b/i.test(s) &&
    !/\d+(?:\.\d+)?\s*%|\bdue\b|\bmaturing\b|\b(?:inc|corp|corporation|co|company|plc|ltd|llc|n\.a)\.?\s*$/i.test(s);
  /* once a shared description is PROVEN to cover different funds (two strict
   * identities above), every other row under it is named by its own identity
   * too — abbreviated ones included ("Vangrd Trgt Retire 2035 Fd", Triangle
   * Chemical), or the group is left half split and the remainder still sums
   * into a fabricated row that can now win the region contest. */
  const looseIss = (s) => !!s && !isHouseName(s) && !typeOnly(s) && s.replace(/[^a-z]/gi, "").length >= 6 &&
    !/\d+(?:\.\d+)?\s*%|\bdue\b|\bmaturing\b|\b(?:inc|corp|corporation|co|company|plc|ltd|llc|n\.a)\.?\s*$/i.test(s);
  const keyOf = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const splitBase = new Set();
  /* v220: THE PROOF IS A PROPERTY OF THE GROUP, NOT OF ITS FIRST ROW. v216
   * compares each row only with the row already STORED under the name, so a
   * group whose first member carries no identity is never split: FirstEnergy
   * (341843785|002) wraps `BLACKROCK LIFEPATH INDEX RETIREMENT` / `FUND W`,
   * the head reads as an ALL-CAPS section header, that row's identity is the
   * fragment `FUND W` and no `iss` — and every vintage behind it then SUMMED
   * into `Blend of stocks, fixed income` $1,045,476,226 (25% of the plan),
   * with `International stocks` $301,004,965 = ACWI ex US + EuroPacific +
   * Dodge & Cox International X the same way. So the proof is taken over the
   * whole group first: two different PRODUCT identities at different values
   * under one name, and every row of that name is named by its own identity
   * (rows with none keep the shared name, alone rather than summed into a
   * holding that does not exist). */
  {
    /* a product identity is the proof; once there is one, a second
     * identity need only be name-shaped (`BLACKROCK ACWI EX US - L` carries no
     * fund word) — but only under a shared name that is NOT itself a fund
     * name: the same Invesco fund through four insurance carriers (v130) is
     * one holding, and its shared name says so. */
    /* SECURITY-shaped identities never take part: a managed account itemizes
     * `Amphenol Corporation Class A` and `Heico Corporation Class A` under
     * `Common and Preferred Stock` (Amgen), H-E-B its private funds under
     * `NON-PUBLICLY TRADED LPs`, a stable-value fund its wrap contracts under
     * `2.79% Various` (Travelers) — and those roll-ups are deliberate (v74).
     * So the proof needs a FUND-vehicle word and no company or partnership
     * suffix, and the shared name may not be a rate or a contract line. */
    const NOT_ACCT = /\b(?:brokerage|self[- ]directed|managed|participants?|accounts?|loans?)\b/i;
    const CO_WORD = /\b(?:corporation|corp|inc|incorporated|company|co|plc|ltd|llc|lp|l\.p|holdings?|bancorp|group|partners|sa|ag|nv)\b\.?/i;
    const FUND_WORD = /\b(?:funds?|fd|trust|index|idx|portfolio|lifepath|freedom|lifecycle|target|retirement|admiral|r[1-6])\b/i;
    const byKey = new Map(), prodKey = new Set(), allIds = new Map(), coIds = new Map();
    /* every identity under a name, filtered or not: a brokerage listing whose
     * one ETF carries a fund word (Conduent's `Corporate stock - common`
     * beside `BOEING CO/THE`) is a securities listing, so COMPANY-shaped
     * identities must be under half of all of them */
    for (const r of leaves) if (r.value && r.iss) {
      const kb0 = keyOf(r.name);
      if (!allIds.has(kb0)) allIds.set(kb0, new Set());
      allIds.get(kb0).add(keyOf(r.iss));
      if (CO_WORD.test(r.iss)) { if (!coIds.has(kb0)) coIds.set(kb0, new Set()); coIds.get(kb0).add(keyOf(r.iss)); }
    }
    for (const r of leaves) {
      if (!r.value || !r.iss || !looseIss(r.iss) || NOT_ACCT.test(r.iss) || CO_WORD.test(r.iss)) continue;
      if (/%|\bvarious\b|\bcontracts?\b|\blps?\b|partnerships?|securities|\bbonds?\b|\bnotes?\b|mortgage|asset[- ]backed|debentures?|obligations?|treasur|\bcash\b|equivalents|\bcredit\b|government|sovereign|agency|securitized/i.test(r.name)) continue;
      // a CUSIP / pool / series code is a security, never a fund identity
      if (/\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{5,}\b|\b(?:ser|cl|pool|remic)\b/i.test(r.iss)) continue;
      const kb = keyOf(r.name);
      if (keyOf(r.iss) === kb) continue;
      if (productIss(r.iss) && FUND_WORD.test(r.iss)) prodKey.add(kb);
      else if (productIss(r.name) || /\bcash\b|money market|short[- ]term|receivabl|reclaim|accru/i.test(r.name)) continue;
      if (!byKey.has(kb)) byKey.set(kb, new Map());
      const m = byKey.get(kb), ki = keyOf(r.iss);
      if (!m.has(ki)) m.set(ki, new Set());
      m.get(ki).add(r.value);
    }
    /* ...but never for a group that is the schedule's SECOND RENDER. Goldmark
     * prints its menu twice, once named and once as `Mutual fund, income
     * reinvested | <fund>`; renamed by its identities the copy no longer
     * shares a key with the first render (`Vanguard 500 Index Admiral` vs
     * `… Adm`) and the menu double-counts, 1.007 -> 1.346. Triangle Chemical
     * (pinned) is the same shape. When most of a group's values also stand
     * elsewhere in the region under another name, it is a copy, and v216's
     * pairwise rule keeps the decision it always made. */
    const elsewhere = new Map();
    for (const r of leaves) if (r.value >= 1000) {
      const k0 = keyOf(r.name);
      if (!elsewhere.has(r.value)) elsewhere.set(r.value, new Set());
      elsewhere.get(r.value).add(k0);
    }
    for (const [kb, m] of byKey) {
      if (m.size < 2 || !prodKey.has(kb)) continue;
      if ((coIds.get(kb) || new Set()).size * 2 >= (allIds.get(kb) || new Set()).size) continue;
      const gv = [...new Set([...m.values()].flatMap((x) => [...x]))].filter((v) => v >= 1000);
      if (gv.length && gv.filter((v) => [...(elsewhere.get(v) || [])].some((k0) => k0 !== kb)).length * 2 >= gv.length) continue;
      const sets = [...m.values()];
      // a value shared across identities is a second RENDER, not a second fund
      const all = new Map();
      for (const s of sets) for (const v of s) all.set(v, (all.get(v) || 0) + 1);
      if (sets.filter((s) => [...s].some((v) => all.get(v) === 1)).length >= 2) { splitBase.add(kb); if (TRACE_ROWS) console.error("[v220 split]", kb, [...m.keys()].slice(0, 6).join(" | ")); }
    }
  }
  /* v217: a VEHICLE-TYPE CAPTION with an asset class after a dash
   * ("Mutual Funds - Fixed Income", Louisiana-Pacific) names a CATEGORY, never
   * a fund, so two different identities under it are proven different funds
   * even when neither carries a fund word ("Met West Total Return Bond I"). */
  const captionName = (n) => !/\b(?:funds?|fd|r[1-6]|class|portfolio|trust|index|inst(?:itutional)?|admiral)\b/i.test(String(n).replace(/^[^-\u2013\u2014:]*/, "")) && /^\s*(?:mutual\s+funds?|collective\s+(?:investment\s+)?trusts?|common\s*\/?\s*collective\s+trusts?|separate\s+accounts?|registered\s+investment\s+compan(?:y|ies))\s*[-\u2013\u2014:]+\s*(?:(?:domestic|international|global|foreign|u\.?s\.?|large|mid|small|emerging)\b[\w\s.-]*|equit(?:y|ies)|stocks?|fixed\s+income|bonds?|balanced|money\s+market|target\s+date|real\s+estate|stable\s+value|asset\s+allocation|growth|value|income|blend)\s*\d*\s*$/i.test(String(n));
  let totalValue = 0;
  for (const r of leaves) {
    if (!r.value) continue;
    {
      const kb = keyOf(r.name), e0 = seen.get(kb);
      const diffIss = (ok) => e0 && e0.row.iss && ok(e0.row.iss) && keyOf(e0.row.iss) !== keyOf(r.iss) && !e0.vals.has(r.value);
      if (r.iss && keyOf(r.iss) !== kb && ((splitBase.has(kb) && looseIss(r.iss)) ||
          (productIss(r.iss) && diffIss(productIss)) ||
          (captionName(r.name) && looseIss(r.iss) && String(r.iss).trim().split(/\s+/).length >= 3 && !/\b(?:accounts?|brokerage|self[- ]directed|managed|participants?)\b/i.test(r.iss) && (!e0 || diffIss(looseIss))))) {
        if (!splitBase.has(kb) && e0) {
          seen.delete(kb);
          e0.row.name = String(e0.row.iss).slice(0, 90); delete e0.row.iss;
          const k0 = keyOf(e0.row.name);
          if (seen.has(k0)) { seen.get(k0).row.value += e0.row.value; for (const v of e0.vals) seen.get(k0).vals.add(v); }
          else seen.set(k0, e0);
          splitBase.add(kb);
        }
        r.name = String(r.iss).slice(0, 90); delete r.iss;
      }
    }
    /* v74: dedup on PUNCTUATION-INSENSITIVE names. Filings render the schedule
     * twice and the two renders do not always agree on typography: Blain
     * Supply files "T Rowe Price Retirement 2030 Fund I" in one and "T. Rowe
     * Price Retirement 2030 Fund I" in the other. Same fund, same dollar
     * value, but the raw-name key made them two holdings and the region
     * summed to 1.93x plan assets. Twenty-two confident lineups landed at
     * ratio 1.86-2.20 this way once v73's prose fix let the second render
     * parse at all — the rows were always there, only half of them used to be
     * eaten. */
    /* v160: A NAME MAY NOT MERGE ROWS THE FILING DISTINGUISHED. Mass General
     * Brigham (131,090 ppl) files a two-column schedule whose identity is the
     * HOUSE and whose description is the fund — and for six of its rows that
     * description is a bare type word (`STOCK`, `GROWTH`, `MONEY MARKET`),
     * which `dUsable` rejects, so each was named `TIAA-CREF Funds` and three
     * of them SUMMED: $1,209,911k + $275,837k + $79,901k = **$1,565,649k**
     * exactly, published as one holding at 9.4% of a $16.75B plan. The
     * v100-v105 fabrication family in a new vocabulary, and invisible to both
     * guards — a house name is not a generic TYPE name, and 9.4% is far under
     * the dominant-row threshold.
     * The rejected description goes in the KEY, so rows the filing separated
     * stay separate; the post-pass below then puts it back in the NAME, but
     * only where two survivors would otherwise read identically. */
    const kBase = r.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    /* The key stays the BASE name, so the duplicate-render suppression below
     * (`same name, same value`) still fires: keying on the description as well
     * un-merged the two renders of a schedule whose wording drifts, and the
     * corpus measured it — Bonner General 43 -> 79 rows, one menu sum moved.
     * The split happens only where a merge would otherwise SUM two rows the
     * filing gave different descriptions. */
    const kDd = r._dd ? `${kBase}\u0000${String(r._dd).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}` : null;
    let k = kDd && seen.has(kDd) ? kDd : kBase;
    let e = seen.get(k);
    /* ...and SAME NAME + SAME VALUE is the duplicate render, whatever the two
     * copies call the description. The Wine Group files its menu twice — once
     * ALL-CAPS against `Registered Investment Company`, once mixed-case
     * against `Mutual Fund` — and splitting on the description let both
     * survive: 20 rows -> 25, every fund counted twice. The equal-value test
     * below must get the first look. */
    if (e && k === kBase && r._dd && e.row._dd && String(e.row._dd) !== String(r._dd) &&
        !e.vals.has(r.value)) { k = kDd; e = seen.get(k); }
    if (TRACE_ROWS && TRACE_MATCH && !/^\d+$/.test(TRACE_MATCH) && r.name.includes(TRACE_MATCH)) {
      const ks0 = k.replace(/\b(?:fund|funds|inc|class|cl|portfolio|shares?|the|trust|[a-z]|\d{1,2})\b/g, " ").replace(/\s+/g, " ").trim();
      console.error(`[dedup] ${JSON.stringify(r.name.slice(0, 50))} iss=${JSON.stringify(r.iss || "")} ${r.value} exact-dup=${e && e.vals.has(r.value) ? 1 : 0} stem=${JSON.stringify(ks0)} stem-dup=${seenStem.get(ks0) && seenStem.get(ks0).has(r.value) ? 1 : 0}`);
    }
    // filings usually render the schedule TWICE (once in the auditor's
    // statements, once as the form-page attachment copy) — the same name at
    // the same dollar value inside one region is that duplicate, not a
    // second holding. Counting it doubled region sums and let statement
    // pages outscore the real table. Different values still sum (share
    // classes reported on one name).
    if (e && e.vals.has(r.value)) continue;
    /* v74: two DIFFERENT issuers under one product name are two holdings, not
     * one to be summed. Stripping the leading share count made this visible:
     * "12,553,193 Money Market Fund" and "2,665,839 Money Market Fund" both
     * became "Money Market Fund" and merged into a single $15.2M row, even
     * though column (b) named Vanguard Treasury on one and Janus Henderson
     * Government on the other. The double-render dedup above is untouched —
     * a schedule rendered twice carries the SAME issuer, and an equal value
     * still collapses first — so this only splits rows the filing itself
     * distinguishes. Rows missing an issuer keep merging as before, which is
     * the case where a second render captured (b) and the first did not.
     * Scoped to rows the strip above actually renamed (_sl). Unscoped, the
     * parser gate caught it splitting a managed account's itemized
     * securities: a brokerage listing carries "Preferred stock" dozens of
     * times under different issuers, and collapsing those to one row is
     * deliberate — the specimen's honest result is a rollup, and splitting
     * them moved $19.4M out of the displayed list. This fix exists to undo a
     * collision the strip creates, so it applies only where the strip fired. */
    if (e && r._sl && r.iss && e.row.iss && r.iss.toLowerCase() !== e.row.iss.toLowerCase()) {
      let alt = k + " " + r.iss.toLowerCase(), n = 1;
      while (seen.has(alt) && seen.get(alt).vals.has(r.value)) alt += " " + n++;
      const ea = seen.get(alt);
      totalValue += r.value;
      if (ea) { ea.row.value += r.value; ea.vals.add(r.value); }
      else seen.set(alt, { row: r, vals: new Set([r.value]) });
      continue;
    }
    /* v145 (queue item i): the two renders of a schedule drift in WORDING as
     * well as typography — R&L Carriers files `Morley Stable Value Fund` and
     * `Morley Stable Value`, Kwik Trip `Eaton Vance Small Cap Fund` and
     * `… Small Cap I Fund`, Boston Consulting `Vanguard Emerging Markets St…`
     * twice — same dollar value, one holding, and the v74 key saw two: 277
     * confident lineups / 488,443 ppl / $0.68B counted twice. A second key
     * drops the filler a recordkeeper varies (fund, class, shares, a
     * share-class letter, a 1-2 digit token); an equal value under an equal
     * stem is the same row again. Cost, accepted and recorded: two genuine
     * lots of one security at one value (Goldman's repos) collapse to one. */
    const ks = k.replace(/\b(?:fund|funds|inc|class|cl|portfolio|shares?|the|trust|[a-z]|\d{1,2})\b/g, " ").replace(/\s+/g, " ").trim();
    if (ks) {
      let es = seenStem.get(ks);
      if (es && es.has(r.value)) continue;
      if (!es) { es = new Set(); seenStem.set(ks, es); }
      es.add(r.value);
    }
    totalValue += r.value;
    /* HELD, measured 2026-12-23: never summing two FRAGMENT-named rows
     * (`Non-Lendable Fund H`, BMO's OCR re-roll) is right for the rows and
     * wrong for the region contest — un-summed, a trustee render whose every
     * name is `Fund` out-scored Conger Industries' named 4i, and `Class B
     * Common Stock` + `RR Holdco, Inc.` (Rieth-Riley) were folded into a
     * managed account. The class is COUNTED instead (audit-data
     * `merged-name`, shape `fragment`); BMO's own fix is a forced re-OCR,
     * which reads the wrap heads and parses 34 rows at 0.979. */
    if (e) {
      e.row.value += r.value; e.vals.add(r.value);
      /* v130: A MERGED ROW MAY NOT KEEP ONE CONTRIBUTOR'S ISSUER. Intermountain
       * holds the same Invesco fund through four insurance contracts — Pacific
       * Life, Transamerica, RGA, Nationwide. Once v130 stopped gluing the
       * carrier into the fund name they merge on the name, which is right for
       * the money and wrong for the attribution: whichever row landed first
       * would publish its carrier over all $127.9M. The sum is real; the single
       * issuer is not, so the claim is dropped rather than picked. */
      if (e.row.iss && r.iss && String(e.row.iss).toLowerCase() !== String(r.iss).toLowerCase()) delete e.row.iss;
    } else seen.set(k, { row: r, vals: new Set([r.value]) });
  }
  /* v160 part 2: two SURVIVORS that would read identically get their filed
   * description back ("TIAA-CREF Funds STOCK" / "... GROWTH" / "... MONEY
   * MARKET"); a house row that is alone in its region keeps the plain name,
   * so nothing gains a type suffix it does not need. */
  {
    const byBase = new Map();
    for (const e of seen.values()) {
      if (!e.row._dd) continue;
      const b = String(e.row.name).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (!byBase.has(b)) byBase.set(b, []);
      byBase.get(b).push(e.row);
    }
    for (const group of byBase.values()) {
      if (group.length < 2) {
        /* v222: ...EXCEPT a lone row whose name is NOTHING BUT A FUND HOUSE.
         * Priority Ambulance (5,806 readers) files `Dodge & Cox | Income`, and
         * the row published as **"Dodge & Cox"** — the firm, not the fund
         * (DODIX); `Fidelity | Contrafund`, `Fidelity | Balanced`, `Janus
         * Henderson | Triton`, `Vanguard | Explorer` the same. "Plain" was right
         * for a TYPE suffix and wrong for a PRODUCT: the filing names the fund
         * in the other column and the reader got only the house. The
         * description is the row's own `_dd` (name-shaped, no money, no par,
         * only vintage years) and is composed only when it is a product — never
         * a vehicle or type label, a placeholder, or an ALL-CAPS code under a
         * mixed-case house (`Fidelity | FIDNEWIN`) — and only behind a NAMED
         * fund house (`HOUSE_ONLY`), so employer stock and trustees are never
         * reached. Text only from the filing. */
        const rr = group[0];
        const composed = houseProductSuffix(rr.name, rr._dd);
        if (composed) rr.name = composed.slice(0, 90);
        continue;
      }
      for (const rr of group) rr.name = `${rr.name} ${rr._dd}`.slice(0, 90);
    }
    for (const r of leaves) delete r._dd;
  }
  /* v74: a SINGLE-RENDER view of the same region, offered alongside the normal
   * one so scoring can choose. Some filings print the schedule twice with no
   * 4i heading between the copies, so no candidate region covers just one
   * copy and every candidate double-counts. The copies often disagree on
   * wording ("2030 Target Date Fund N/R" vs "American Funds 2030 Trgt Date
   * Retire R6") or on which YEAR's column they carry, so neither the
   * name+value dedup nor punctuation normalisation collapses them.
   * Here the first occurrence of each normalised name wins outright and later
   * ones are discarded rather than summed. On a genuine single-render table
   * this is identical to the normal view and cannot win anything; on a
   * doubled one it lands near ratio 1.0 and does. Computed in the same pass,
   * so it costs no extra parsing. */
  const hard = new Map();
  let hardTotal = 0;
  for (const r of leaves) {
    if (!r.value) continue;
    const k = r.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (hard.has(k)) continue;
    hard.set(k, r); hardTotal += r.value;
  }
  /* …and the same view keyed by VALUE, because the two copies do not always
   * share a name. Brakebush Brothers files "2030 Target Date Fund N/R" in one
   * copy and "American Funds 2030 Trgt Date Retire R6" in the other — nothing
   * about the text says they are the same holding, but $15,530,426 appears
   * twice and 25 of its 29 distinct values are exact pairs covering 99% of the
   * sum. A dollar figure repeating to the cent across a schedule is a second
   * rendering, not two holdings that happen to match. Gated hard: only when
   * pairs dominate, so a menu with a couple of coincidentally equal small
   * positions is untouched, and the longer name of each pair is kept because
   * the fuller rendering is the more useful one. */
  const byVal = new Map();
  for (const r of leaves) if (r.value) (byVal.get(r.value) || byVal.set(r.value, []).get(r.value)).push(r);
  let pairedSum = 0, total = 0;
  for (const [v, rs] of byVal) { total += v * rs.length; if (rs.length === 2) pairedSum += v * 2; }
  let pairFunds = null, pairTotal = 0, pairCut = null;
  if (total > 0 && pairedSum / total >= 0.6) {
    pairFunds = [];
    for (const [v, rs] of byVal) {
      const keep = rs.length === 2 ? [rs.slice().sort((a, b) => b.name.length - a.name.length)[0]] : rs;
      for (const r of keep) { pairFunds.push(r); pairTotal += r.value; }
    }
    pairFunds.sort((a, b) => b.value - a.value);
    pairCut = cutTail(pairFunds);
  }
  const pairAll = pairFunds;
  if (pairFunds) pairFunds = pairFunds.slice(0, ROW_CAP);
  const allRows = [...seen.values()].map((e) => e.row).sort((a, b) => b.value - a.value);

  const hardAll = [...hard.values()].sort((a, b) => b.value - a.value);

  const allCut = cutTail(allRows);
  // totalValue covers every row, not just the displayed top 80 — huge filings
  // list thousands of individual securities and the ratio must reflect all.
  /* v144: `all` is the UNCAPPED list, so the winner's itemized-securities
   * fold can see every row before the display cap is applied (Boeing: 7,551
   * securities behind a 120-row cap, never folded, 19% of the plan hidden). */
  return { funds: allRows.slice(0, ROW_CAP), all: allRows, sdba, totalValue, ...(allCut ? { cut: allCut } : {}),
    hardFunds: hardAll.slice(0, ROW_CAP), hardAll, hardTotal, hardCut: cutTail(hardAll),
    ...(pairFunds ? { pairFunds, pairAll, pairTotal, pairCut } : {}),
    /* v77: the rows in FILED ORDER, so parse4i can look for the point where one
     * rendering of the schedule ends and the next begins. Only the caller knows
     * the plan's assets, which is the only thing that identifies that point. */
    ordered: leaves };
}

/* The full filing contains several look-alike headings (financial-statement
 * TOC, statement pages, the real 4i table). Parse every candidate region and
 * keep the one whose total best matches the plan's Schedule H assets, testing
 * both as-filed dollars and (thousands) scaling. */
/* A page of bare fund-house names against dollar totals ("Fidelity $8,971,947
 * / John Hancock $5,171,802 / BlackRock $2,355,232") is assets-at-custodian,
 * not a menu. It arises from a recordkeeper rendition that prints the fund
 * name on one line and the issuer + value on the NEXT, so the parser only
 * ever sees the house — then merges every row of that house into one.
 * Anchored: only a name that is NOTHING but the house matches, so "Vanguard
 * 500 Index Fund" and "Fidelity Contrafund Commingled Pool" are untouched.
 * Shared by the region SCORE and the final confidence flag. */
const PROVIDER_TOTAL_RE = /^(vanguard|fidelity(?: investments)?|t\.? ?rowe price|american funds|american century|blackrock|charles schwab|schwab|principal|voya|empower|john hancock|nationwide|transamerica|mass ?mutual|prudential|merrill(?: lynch)?|morgan stanley|wells fargo|mn life insurance co\.?|minnesota life|putnam|hartford|pimco|pgim|invesco|jp ?morgan|j\.?p\.? morgan|dodge & cox|mfs|janus(?: henderson)?|franklin(?: templeton)?|neuberger(?: berman)?|victory|baird|loomis(?: sayles)?|artisan|dimensional|great gray|wilmington(?: trust)?|northern trust|state street|ssga|carillon|macquarie|winslow|nyli|new york life|columbia|federated(?: hermes)?|goldman sachs|lord abbett|oppenheimer|thornburg|virtus|william blair|allspring|amundi|aberdeen|harbor|touchstone|calvert|parnassus|legg mason|pioneer|metlife|iShares|first eagle|nuveen|alliance ?bernstein)$/i;
/* Measured over the 61,133 stored lineups before this landed: 283 entries are
 * this shape and 226 of them were CONFIDENT — 226 plans showing "Vanguard /
 * Fidelity / Schwab" where a real menu was filed. Every sampled one was the
 * split-line rendition. The share tests do the work: a genuine schedule names
 * funds, so it cannot be half bare houses by count AND by value. */
const isProviderAgg = (rows) => {
  if (rows.length > 16) return false;
  const prov = rows.filter((f) => PROVIDER_TOTAL_RE.test(f.name.trim()));
  if (prov.length < 3 || prov.length / rows.length < 0.5) return false;
  const all = rows.reduce((a, f) => a + f.value, 0);
  return all > 0 && prov.reduce((a, f) => a + f.value, 0) / all >= 0.5;
};

/* v132: A SOURCE-SPLIT STATEMENT IS AN APPORTIONMENT TABLE, NOT A MENU.
 *
 * Found by the v132 gap-name repair, which is the same recordkeeper template:
 * Producers Rice Mill files TWO 4i attachments — the auditor's 21-fund
 * schedule, and the recordkeeper's rendition of the SAME money split by
 * contribution source, where every fund appears twice, once with a leading
 * source token ("GM Fidelity 500 Index Fund" beside "Fidelity 500 Index
 * Fund"). Once the repair gives that page its filed fund names it stops
 * looking like a page of house totals, and it covers the whole plan by
 * construction (0.997 against the auditor schedule's 0.918), so it outranks
 * the cleaner source. That is this project's recorded lesson about
 * apportionment tables — an employer roster, a fair-value note, a statement of
 * net assets all score ~1.0 for free — in a fourth vocabulary, and it gets the
 * same treatment as the other not-a-menu shapes: the existing 0.35 penalty,
 * not a new constant fitted to this filing. A penalty and not a rejection,
 * because where this page is the ONLY schedule its rows are still the plan's
 * real funds.
 * The extra token must be SHORT (<=4 chars) and LEADING, so a genuine
 * share-class pair ("...Index Fund" / "...Index Fund Admiral") never matches:
 * those differ at the tail. */
/* v132: HOW MUCH OF THE MONEY IS PUBLISHED UNDER A BARE HOUSE NAME.
 * `isProviderAgg` answers the same question as a yes/no with two fixed bars
 * (<=16 rows, >=3 provider rows, >=50% of the money) and Hoosier Motor Club
 * missed it by two points: 48%. That candidate merged `Pioneer Fundamental
 * Growth Fund A` $3,304,222 and `Victory S&P 500 Index Fund A` $804,408 into
 * one `Victory` row of $4,108,630 — a holding that does not exist — and beat
 * the filing's other schedule, which names every fund, by 0.02 of score.
 * A share is the honest form of this signal: scale the same 0.35 the other
 * not-a-menu shapes carry by the fraction of the plan a reading leaves
 * unnamed, so the parser prefers the reading that NAMES MORE OF THE MONEY and
 * no new threshold is invented. A region that is the only one in the filing
 * still wins: the penalty orders candidates, it never rejects one.
 * It counts ONLY `PROVIDER_TOTAL_RE`, the anchored list of actual fund houses,
 * and NOT `isHouseName` — whose institution-suffix arm exists to decide which
 * COLUMN names a fund and matches asset-class labels ending in the word
 * "investments". Using it cost RCB Bank its 10-row menu to a 2-row repair
 * candidate, because `Blended investments` and `Bond income investments`
 * counted as fund houses. Measured, not reasoned: the loss appeared in the
 * corpus diff and named itself. */
const houseShare = (rows) => {
  const tot = rows.reduce((a, f) => a + (+f.value || 0), 0);
  if (!tot) return 0;
  return rows.reduce((a, f) => {
    const n = String(f.name || "").trim();
    return a + (n && PROVIDER_TOTAL_RE.test(n) ? (+f.value || 0) : 0);
  }, 0) / tot;
};

/* v143 part 2 (queue item m): at near-equal score, prefer the candidate
 * whose names a reader can use. Lulus filed its menu twice — full names
 * (26 rows, ratio 1.014) and a 10-character code column (`RBF2055I`,
 * `ISHARES TO`, `AM FD NEW`; 23 rows, ratio 0.997) — and the two tied to
 * four decimals, so the code column won on order. Fusion Medical's kerned
 * rendition (`Re tire P ilo t M o d e rate 2035 Fu n d R1`) beat its clean
 * trustee statement (`RETIREPILOT MOD 2035 FUND R1`) by 0.014 on ratio
 * alone. Share of NAMES that are kerned, digit-bearing code tokens, or a
 * truncated all-caps column, scaled to at most 0.04 — enough to decide a
 * tie, not enough to beat a clearly better ratio. Bare tickers (VFIAX) are
 * identity, not noise, and are not counted. */
const unreadableShare = (rows) => {
  if (!rows.length) return 0;
  let bad = 0;
  for (const f of rows) {
    const n = String(f.name || "").replace(/\s+/g, " ").trim();
    /* three consecutive 1-2 letter tokens, not KERNED's two: `CL M 0.40%`,
     * `EQ US IDX` and `A or Better` are abbreviations a reader can use, and
     * the two-token test called 826 confident lineups kerned on them */
    if (/(?:\b[A-Za-z]{1,2} ){3,}/.test(n) || (/^[A-Z0-9][A-Z0-9.&/-]{2,9}$/.test(n) && /\d/.test(n))
      || (n.length <= 10 && /\s/.test(n) && !/[a-z]/.test(n))) bad++;
  }
  /* below a fifth of the names the term is silent: on Hewlett Packard
   * Enterprise it moved the winner between two same-score siblings of one
   * region (104 rows at 0.02 vs 99 at 0.01) and cost a row — a term meant
   * to decide ties between renditions must not decide ties within one. */
  const share = bad / rows.length;
  return share >= 0.2 ? share : 0;
};

const isSourceSplit = (rows) => {
  if (rows.length < 6) return false;
  const norm = (n) => String(n || "").toLowerCase().replace(/\s+/g, " ").trim();
  const names = rows.map((f) => norm(f.name));
  const set = new Set(names);
  let pairs = 0;
  for (const n of names) {
    const i = n.indexOf(" ");
    if (i > 0 && i <= 4 && set.has(n.slice(i + 1))) pairs++;
  }
  return pairs >= 3;
};

/* v114: two passes, and the SECOND one may only run when the first published
 * nothing at all. `parse4iPass` is the whole v113 parser plus one optional
 * extra region seed; the wrapper below runs it without that seed first, so a
 * filing that already yields a region — confident, stmt, band-hi, anything —
 * parses byte-identically to v113. Only `found:false` (the `nohead` and
 * `noregion` diagnoses, which publish nothing by definition) gets a retry.
 * That is the v81 scoping rule applied at the level of the whole parse: the
 * widening is strictly additive by code path, not by hoping the new seed
 * agrees with the old one on documents the old one already answered. */
function parse4iPass(text, assetsEOY, sponsorName = "", codes = "", captionSeed = false) {
  const lines = text.split("\n");
  /* v220: the filing's own LEGEND, read once, so parseRows can keep a coded
   * row whose code the legend defines (see the residue guard there). */
  const legend = /^[ \t]*LEGEND[ \t]*$/m.test(text) ? legendMap(text) : null;
  /* ...and the sponsor's initialism (`Lincoln National Corporation` -> LNC),
   * the one witness that a 3-letter identity beside `Common stock` is the
   * employer's own stock. */
  const sponsorInit = String(sponsorName || "").replace(/[^A-Za-z\s&]/g, " ").split(/\s+/)
    .filter((w) => w && !/^(?:the|of|and|&)$/i.test(w)).slice(0, 4).map((w) => w[0].toUpperCase()).join("");
  const headRe = /(schedule\s+h.{0,40}line\s*4i|schedule\s+of\s+assets\s*\(held|schedule\s+of\s+assets\s+held)/i;
  const endRe = /(line\s*4j|acquired\s+and\s+disposed|signature of)/i;
  // an SMA's attached security-level statement follows the 4i table and its
  // headers/totals leak junk rows — a standalone statement heading ends the
  // region. Anchored to the whole trimmed line so the in-table reference
  // "(see attached Portfolio Statement)" doesn't truncate the real table.
  // "SUMMARY OF NET TRUST ASSETS" = a recordkeeper statement page appended
  // AFTER the 4i table, same funds in ALL CAPS with cents values — v43's
  // cents tolerance made it readable and the region summed both copies
  // (Sierra Space, ratio 1.0 → 1.89, real 29-fund menu lost)
  const stopRe = /^portfolio (valuation|statement)s?$|^(schedule|statement) of (portfolio )?investments?$|^summary of (net )?(trust|plan) assets$/i;
  /* v204: THE AUDITED REPORT BEGINS WHERE THE ATTACHMENT ENDS.
   *
   * A multi-page 4i attachment repeats its page banner, so the table is seeded
   * as several regions and the merge below re-joins them — but the merged span
   * ends only at `endRe`, `stopRe` or the next heading, and in a composite PDF
   * whose attachment comes FIRST there is none of those between the last row
   * and the end of the document. Merus Corporation's merged candidate ran 620
   * lines past its own table, through the table of contents and the auditor's
   * report into the notes, and swallowed the fair-value tables: 25 rows at
   * ratio 2.583 (it counts the holdings AND the note's totals of them), which
   * lost to an 8-row FRAGMENT at 0.442. The reader got 8 of 23 holdings.
   *
   * These headings are document STRUCTURE: each one can only follow a schedule
   * of assets, never sit inside one. Anchored to the whole trimmed line for the
   * reason `stopRe` is — the notes say "The supplemental schedule of Schedule H,
   * line 4i ... is presented for purposes of additional analysis", and an
   * in-table mention must never truncate a real table.
   *
   * THEY APPLY TO A *MERGED* SPAN ONLY, and that is measured rather than
   * cautious. Applied to every region they regressed FOUR of the gate's ten
   * live specimens, three of them the same way: `statements of net assets
   * available for benefits` is the heading `isStatement` reads to RECOGNISE a
   * balance sheet, so ending a region before it leaves a fragment no longer
   * known to be a statement, which then publishes as a real lineup — MetLife's
   * $15,319,879,000 of letterhead rows and Premier Care's 99% `Mutual Funds`
   * category row both went stmt=true -> stmt=false. And `notes to financial
   * statements` is a RUNNING PAGE HEADER in Premier Care's filing, on all ten
   * pages of its notes. ***A heading that ENDS a span is also evidence the
   * span may need about itself, and the same words do both jobs.***
   *
   * The split resolves it without a vocabulary judgement. A span merged across
   * repeated page banners exists for ONE purpose — to cover a multi-page
   * attachment — so it must stop where the attachment does; a region seeded by
   * a SINGLE heading is the one that has to carry the evidence of what it is,
   * and is left exactly as it was. */
  const docStopRe = new RegExp(
    "^(?:table of contents"
    + "|(?:report of )?independent (?:registered public accounting firm|auditors?'?s?(?: report)?)"
    + "|notes? to (?:the )?(?:consolidated )?financial statements"
    + "|statements? of (?:changes in )?net assets available for (?:plan )?benefits"
    + ")[\\s.:*—–-]*$", "i");
  /* v132: ANOTHER STATUTORY SCHEDULE'S PAGES END THE 4i REGION.
   * A region runs from its heading to the next heading, an end marker or a
   * statement stop — and where the 4i table is short and the composite PDF
   * keeps going, that is up to 4,000 lines of whatever comes next. The
   * Fidelity/CLA audit template prints page after page of
   *   SCHEDULE C SUPPLEMENTAL REPORT
   *   PART I, LINE 3 - INFORMATION ON SERVICE PROVIDERS RECEIVING INDIRECT FEES
   * whose PROVIDER NAME column parses as holdings and whose EIN/ADDRESS column
   * parses as dollars. 782,514,321 is Fidelity Institutional Operations
   * Company's ZIP+4 (San Antonio TX 78251-4321) and was published as
   * $782,514,321 — four times over on DELTA AIR LINES PN 004 (112,027
   * participants), where the real 4i schedule is ONE loan row because the
   * money is in a master trust. Same leak: Delta PN 014 (17,776), Allina
   * Health (37,565, a $1.35B `OPERATIONS COMPANY,` at 50.3% of the published
   * menu), Duke Energy (35,031, 78.5%).
   * No vocabulary judgement is involved and none is wanted: a Schedule C
   * caption is not part of Schedule H line 4i. The `assets` lookahead keeps a
   * page that titles the 4i attachment itself "Schedule C — Schedule of
   * Assets" from stopping its own region. */
  const otherSchedRe = /^(?:form\s*5500[,:\s]*)?schedule\s+c\b(?!.{0,80}\bassets\b)|\binformation on service providers\b/i;
  const atStop = (line, merged) => (!trusteeMode && stopRe.test(line.trim())) || otherSchedRe.test(line.trim())
    || (merged && docStopRe.test(line.trim()));

  const starts = [];
  for (let i = 0; i < lines.length; i++) if (headRe.test(lines[i])) starts.push(i);
  // trustee-report fallback: some filings (PSEG's rotated BNY report) carry
  // NO 4i heading at all — their only schedule is titled "Schedule of
  // Investments…". That title is normally stopRe vocabulary (it ENDS
  // regions to fence off SMA floods), so it may seed regions ONLY when the
  // document has zero real 4i headings — nothing legitimate can be
  // displaced, and scoring/guards judge the result as usual.
  let trusteeMode = false;
  if (!starts.length) {
    const trusteeHead = /^(?:schedule|statement)\s+of\s+(?:portfolio\s+)?investments\b/i;
    for (let i = 0; i < lines.length; i++) if (trusteeHead.test(lines[i].trim())) starts.push(i);
    /* v121: RECORDKEEPER TEMPLATE TITLES, retry pass only. Small plans often
     * attach the recordkeeper's own statement instead of a statutory 4i page,
     * and it carries the whole menu under a house title. Each of these was
     * read off a filing in the nohead/unread bucket rather than guessed:
     * Medical Device Components and MPB Hotel ("STATEMENT OF NET ASSETS",
     * a 27-fund table totalling to Schedule H to the cent), Atrium ("Plan
     * Investment Vehicle Summary"), Innovative Cosmetic ("Overview - Summary
     * By Fund"), Commercial Vehicle Group ("SUMMARY OF NET TRUST ASSETS",
     * 29 Fidelity funds at 0.987 of Schedule H).
     *
     * "Current Plan Assets" was in this list and was REMOVED after measuring
     * it. It is not a recordkeeper statement title at all — it is a heading
     * inside an ADVISER'S "Plan Investment Review" deck, laid out in two
     * columns with an asset-allocation table beside the holdings. The parser
     * read the side column as holdings and published "0.0 Median Market Cap"
     * at $1,097,571 — 46% of the sum — with asset classes glued into the
     * remaining names ("Large Growth JPMorgan Large Cap Growth R6"). That is
     * the fabricated-lineup shape this codebase has closed twice. The whole
     * plan is $2.6M and 166 participants; blank is the correct answer for it
     * until the layout itself can be read.
     *
     * TWO TRAPS, both of which decide the anchoring:
     *   1. "Statement of Net Assets AVAILABLE FOR BENEFITS" is the audited
     *      balance sheet — three rows, no menu — and three filings in this
     *      same bucket lead with it. The `$` anchor is what separates it from
     *      the bare template title; do not relax it to a \b.
     *   2. "summary of net trust assets" is ALSO in `stopRe`, where it ENDS
     *      regions (Sierra Space appended that page as a duplicate of its 4i
     *      table and the region summed both copies). Same phrase, two jobs —
     *      the trusteeHead trap exactly. It is safe here for the same reason
     *      it is safe there: this branch runs ONLY when the document has zero
     *      4i and zero trustee headings, so there is no real table for the
     *      stop to protect, and `trusteeMode` below disables the stop only in
     *      that case. */
    if (!starts.length && captionSeed) {
      const rkHead = /^statements? of net assets$|^summar(?:y|ies) of (?:net )?(?:trust|plan) assets$|^plan investment vehicle summary$|^overview\s*[-–—]\s*summary by fund$/i;
      for (let i = 0; i < lines.length; i++) if (rkHead.test(lines[i].trim())) starts.push(i);
    }
    /* v106: say WHY. These two returns are the difference between "no heading
     * anywhere seeded a region" and "headings fired but nothing scored as a
     * table", which are different defects with different fixes — and until now
     * both reached the status store as the same silence. Diagnosing them meant
     * re-downloading and re-parsing filings the pipeline had already read. */
    if (starts.length) trusteeMode = true;
    else if (!captionSeed) return { found: false, why: "nohead" };
  }
  /* v114: the statutory COLUMN CAPTION, seeded on the retry pass only. The
   * Form 5500 instructions prescribe the 4i column headings — "(b) Identity
   * of issue, borrower, lessor, or similar party" / "(c) Description of
   * investment…" — and many filings print those and no page TITLE at all, or
   * print the title once in a table of contents while the table itself sits
   * under the caption. Seeding from the caption reaches both shapes. The
   * caption lines are already JUNK_RE vocabulary ("similar party",
   * "description of investment"), so they cannot become rows themselves. */
  if (captionSeed) {
    /* A CONSOLIDATED attachment covers more than this plan, and no fragment
     * of it is this plan's lineup. Lucas Horsfall's schedule heads itself
     * "CONSOLIDATED" and closes "TOTAL NET ASSETS 30,643,999.64" against a
     * Schedule H of $14.2M; page 2 of it happens to sum to 1.32x, lands in
     * the confidence band on its own, and would publish 11 of ~60 holdings
     * as the menu. The test is the schedule's OWN declared total against the
     * form's assets — the document contradicting the form, not vocabulary —
     * and it reuses the confidence band's existing 1.6 ceiling rather than a
     * threshold fitted to this filing. It is ONE-SIDED (only an
     * over-declaration rejects), so a schedule printed in thousands can never
     * trip it, and it is confined to this second pass, so nothing v113
     * publishes can be withdrawn by it. Measured over the whole 32-filing
     * caption population: rejects Lucas alone, at 2.16x; the next highest is
     * 1.46x and its lineup reconciles to Schedule H at 1.00. */
    if (assetsEOY > 0) {
      const declRe = /^\s*total\s+(?:net\s+)?assets\b/i;
      for (const line of lines) {
        if (!declRe.test(line)) continue;
        const nums = line.match(/[\d,]+\.\d{2}|[\d,]{5,}/g) || [];
        const v = nums.map((s) => Number(s.replace(/,/g, ""))).filter((x) => x > 1000).pop();
        if (v && v > assetsEOY * 1.6) return { found: false, why: "consolidated" };
      }
    }
    const capHead = /identity of (?:issue|issuer)\b|description of investment/i;
    const seen = new Set(starts);
    for (let i = 0; i < lines.length; i++) {
      if (capHead.test(lines[i]) && !seen.has(i)) { starts.push(i); seen.add(i); }
    }
    if (!starts.length) return { found: false, why: "nohead" };
    starts.sort((a, b) => a - b);
  }

  // single-heading regions
  const candidates = [];
  for (let s = 0; s < starts.length; s++) {
    let end = s + 1 < starts.length ? starts[s + 1] : Math.min(lines.length, starts[s] + 4000);
    for (let i = starts[s] + 3; i < end; i++) {
      if (endRe.test(lines[i]) || atStop(lines[i])) { end = i; break; }
    }
    candidates.push([starts[s], end]);
  }
  // merged regions: multi-page attachments repeat the 4i header on every page,
  // so cluster nearby headings and score the whole span as one table too
  /* v224 (lineup B): AN APPENDIX THAT ITEMISES THE SCHEDULE IS NOT MORE OF IT.
   * Capital One prints its 4i, footnotes `**` rows "Detailed holding listing
   * follows", then an "Appendix to Schedule H, Line 4i" listing each `**`
   * row's securities. The cluster joined the two as one table: the State
   * Street fund ($4.38B) and the company stock ($602M) appeared twice, the
   * white-label funds the appendix details were replaced by fragments of it,
   * and the ratio still read 1.024. An appendix heading starts a new cluster,
   * so the schedule and the appendix compete as separate candidates. */
  const APPENDIX_HEAD = /^\s*appendix\b[^a-z]*(?:to\s+)?(?:the\s+)?schedule\s+h\b/i;
  const clusters = [[starts[0]]];
  for (let k = 1; k < starts.length; k++) {
    if (APPENDIX_HEAD.test(String(lines[starts[k]]))) clusters.push([starts[k]]);
    else if (starts[k] - starts[k - 1] < 400) clusters[clusters.length - 1].push(starts[k]);
    else clusters.push([starts[k]]);
  }
  for (const cl of clusters) {
    if (cl.length < 2) continue;
    const lastStart = cl[cl.length - 1];
    let end = Math.min(lines.length, lastStart + 4000);
    const nxt = starts.find((x) => x > lastStart);
    if (nxt) end = Math.min(end, nxt);
    for (let i = lastStart + 3; i < end; i++) {
      if (endRe.test(lines[i]) || atStop(lines[i], true)) { end = i; break; }
    }
    /* v224 (lineup B): once the appendix no longer pads the schedule out of
     * the band, a cluster that chains the table of contents and the AUDITED
     * NOTES onto the schedule can win instead — Capital One's two-year
     * parties-in-interest table then adds every white-label fund a second time
     * plus its 2024 column. So for a cluster ENDED BY AN APPENDIX heading, a
     * span that crosses a `Note N —` heading is not offered. */
    const NOTE_HEAD = /^\s*(?:Note|NOTE)\s+\d{1,2}\s*[\u2014\u2013:.-]+\s*[A-Z]/;
    const byAppendix = nxt && APPENDIX_HEAD.test(String(lines[nxt])) && end === nxt;
    const crossesNotes = (a) => { for (let i = a; i < lastStart; i++) if (NOTE_HEAD.test(lines[i])) return true; return false; };
    if (!(byAppendix && crossesNotes(cl[0]))) candidates.push([cl[0], end]);
    // SUFFIX candidates: a cluster often chains a TOC line and statement
    // pages onto the real multi-page attachment (headings all <400 apart),
    // and the polluted whole can never outscore fragments. Every suffix
    // gets to compete so the attachment-only span exists as a candidate
    // (ClinicalMind: [attachment..end] is the real 29-fund menu).
    for (let k = 1; k < Math.min(cl.length, 12); k++) if (!(byAppendix && crossesNotes(cl[k]))) candidates.push([cl[k], end]);
  }

  let best = null;
  // v112: the best candidate that LOOKS LIKE A REAL MENU (>=7 rows, wide
  // band, largest row not a category/aggregate name, no statement/code/
  // provider flags) — kept alongside `best` so the post-selection swap
  // below can prefer it over a tiny note-aggregate that wins on ratio
  let bestMenu = null;
  // v135: the best one-row master-trust POINTER region, used only if nothing
  // publishable won (see the promotion after this loop)
  let bestTrust = null;
  for (const [s, end] of candidates) {
    const region = lines.slice(s, end);
    const regionText = region.join("\n");
    // v125: the units-of-measure declaration lives in the schedule's TITLE
    // BLOCK, which sits ABOVE the column caption that seeds the region, so a
    // region-only scan cannot see it. US Foods prints "(In thousands)" three
    // lines above "Identity of Issuer": its 23-row menu parsed with every
    // value correct, summed to 0.001 of plan assets, was rejected by
    // isConfident, and the plan fell back to its 2023 filing - publishing a
    // 1.26x overshoot and telling readers the newest filing "has no readable
    // schedule", which was false. Scan a short window ABOVE the head for the
    // unit markers only; rows still come from the region itself.
    // Safe by construction rather than by luck: a marker only ADDS a scaled
    // candidate beside the unscaled one, and selection is by ratio-closeness,
    // so over-scaling a genuine full-dollar table would require the scaled
    // ratio to be CLOSER to 1 - i.e. the table really was in thousands.
    const unitText = lines.slice(Math.max(0, s - 8), end).join("\n");
    const sharesLast = /current\s+value\s+shares(\s*\/?\s*par)?|shares\s+par\s*$/im.test(regionText);
    // header ends with an unrealized gain/loss column AFTER the value column
    // — without this the parser reads each row's GAIN as its value
    const gainLast = /(?:market|current|fair) value unrealized (?:gain|appreciation)/i
      .test(regionText.replace(/[ \t]+/g, " "));
    // only consider (thousands) scaling when the region says so — otherwise a
    // page of small full-dollar rows can fake a good ratio at 1000x.
    // "$ in thousands" / "$ amounts in thousands" joined at v56: Mastercard's
    // clean 23-fund table was summing to ~$4.6M unscaled and losing to a
    // 3-row junk region. Millions is the same S&P-class phenomenon one unit
    // up (PPG, Regions, Dow — large plans round the schedule to millions),
    // and millions tables print 1-2 digit values, so the row parser needs
    // to know before it runs.
    // phrasing variants from the S&P sweep: "($ in thousands)" (Mastercard),
    // "(Dollar amounts in thousands)" (Weyerhaeuser), "(amounts in 000's)"
    // (Molson Coors), "(3 in thousands)" (Norfolk Southern — OCR reads the
    // $ as a 3/S), "($ in millions)" (PPG), "($ amounts in millions)"
    // (Regions)
    // markers scan the WHOLE region (GM/Comcast state units 20+ lines below
    // the region head), and BOTH scales are offered as candidates when both
    // markers appear — closeness picks. (An earlier head-window scope broke
    // GM/Comcast; a millions-overrides-thousands ternary broke Exxon, whose
    // merged region carries "(millions of dollars)" statements alongside
    // the "($000's)" 4i schedule.)
    // v116: a UNIT LIST between the noun and "in thousands". Every arm above
    // requires the noun to sit IMMEDIATELY before the phrase, so Paychex —
    // whose schedule is headed "(Dollars, Units, and Shares in Thousands)" —
    // was read unscaled and its real 39-fund menu summed to 0.23% of a
    // $2.26B plan, losing to the fair-value note. The new arm still requires
    // a unit noun, which is what makes it a units-of-measure declaration
    // rather than prose; measured over 325 cached filings it moves exactly
    // one, and moves nothing in the other direction.
    /* v129: a BARE `IN THOUSANDS` line — nothing else on it — between the
     * schedule title and the column caption. TJX (311,623 participants,
     * $3.67B) prints exactly that and matched no arm: every alternative wants
     * parentheses or a preceding noun (`Dollars in thousands`, `(in
     * thousands)`), so the 31-row menu parsed unscaled at ratio 0.001 and the
     * plan was served from its 2023 filing instead. A line that is ONLY the
     * phrase cannot be prose, so it is as safe as the parenthesised forms:
     * scaling only ever ADDS a candidate and ratio closeness picks. */
    const marked = /thousands? of dollars|\(in thousands|\(thousands|\(\$000|000s? omitted|(?:amounts?|dollars?|\$|\b[3sS]) ?in thousands|(?:amounts?|dollars?|units?|shares?)[^.\n]{0,30}in thousands|in 0{3}['’]?s?\)|^[ \t]*\(?in thousands\)?[ \t]*$/im.test(unitText);
    const markedM = /millions? of dollars|\(in millions|\(millions|(?:amounts?|dollars?|\$|\b[3sS]) ?in millions|^[ \t]*\(?in millions\)?[ \t]*$/im.test(unitText);
    // a millions-stated header ADDS a small-value candidate scored at 1e6
    // only — it must never replace the normal parse: statement pages and
    // merged clusters mention millions in prose, and small-value mode on a
    // full-dollar table fabricates rows (Ecolab/Baxter/GM/Comcast verified
    // regressing before this split)
    const variants = [{ parsed: parseRows(region, { sharesLast, gainLast, legend, sponsorInit }), scales: [1, ...(marked ? [1000] : [])] }];
    if (markedM) variants.push({ parsed: parseRows(region, { sharesLast, gainLast, smallValues: true, legend, sponsorInit }), scales: [1e6] });
    /* v74: the single-render view of each variant competes as its own
     * candidate (see parseRows' hardFunds). It only differs where a region
     * repeats names, and it only wins where that repetition was inflating the
     * region's sum. */
    /* Offered ONLY where the normal view is already too big to be right. These
     * views exist to undo a doubled region, and the parser gate proved they
     * must not be free to win anywhere else: on Black Hills — a correctly
     * parsed schedule at ratio 0.98 — the pair view scored higher purely on
     * carrying one more row, and swapped which rendering of two funds was
     * displayed. Requiring the normal view to sit at 1.5x assets or above
     * confines them to the defect they were built for. */
    for (const va of [...variants]) {
      const p = va.parsed;
      // per-variant: a millions-scaled sibling of the same region must not
      // vouch for this one
      if (!(assetsEOY > 0 && va.scales.some((sc) => (p.totalValue * sc) / assetsEOY >= 1.5))) continue;
      if (p.hardFunds && p.hardTotal && p.hardTotal !== p.totalValue) {
        variants.push({ parsed: { ...p, funds: p.hardFunds, all: p.hardAll, totalValue: p.hardTotal, cut: p.hardCut }, scales: va.scales, repair: 1, parentFunds: p.funds });
      }
      if (p.pairFunds && p.pairTotal && p.pairTotal !== p.totalValue) {
        variants.push({ parsed: { ...p, funds: p.pairFunds, all: p.pairAll, totalValue: p.pairTotal, cut: p.pairCut }, scales: va.scales, repair: 1, parentFunds: p.funds });
      }
      /* v77: PREFIX SPLIT. Some filings print the schedule twice with no 4i
       * heading between the copies, so no candidate region covers just one and
       * the two reconstructions above cannot help: the copies share neither
       * names (the second prefixes the plan's own name) nor exact values (the
       * second rounds to thousands). 4 Bears Casino files eighteen real rows
       * summing to $7,543,234 against $7.53M of assets, then the same
       * eighteen funds again as "4 Bears Casino & Lodge 401(k) Plan AVUVX
       * Avantis…" at $753,000, $546,000, $144,000.
       * In filed order the boundary is visible without reading anything: the
       * running total passes the plan's assets and keeps going. Offer the
       * prefix that lands closest to 1.0 as its own candidate. Like the other
       * repairs it pays 0.05 and is only built for a region already at 1.5x,
       * so it cannot touch a correctly parsed schedule. */
      if (p.ordered && p.ordered.length >= 6) {
        let cum = 0, cut = null;
        for (let i = 0; i < p.ordered.length; i++) {
          cum += p.ordered[i].value;
          if (i + 1 < 3) continue;
          const r = cum / assetsEOY;
          if (r < 0.7) continue;
          if (r > 1.3) break;
          const d = Math.abs(Math.log(r));
          if (!cut || d < cut.d) cut = { d, k: i + 1, sum: cum };
        }
        /* The cut is only a rendering boundary if what FOLLOWS it re-states
         * what precedes it. Without that test the split is just "trim the
         * region until the arithmetic works", and the parser gate showed where
         * that leads: on Power Design it lopped off the tail of an Empower code
         * page and scored the remainder — four "1GGCG25" fund codes and all —
         * past the honest 27-row schedule.
         * Re-statement is visible in the words: 4 Bears' second copy reads "4
         * Bears Casino & Lodge 401(k) Plan AVUVX Avantis U.S Small Cap Value"
         * against the first copy's "Avantis U.S Small Cap Value", sharing
         * three substantial tokens. A code page shares none. */
        if (cut && cut.k < p.ordered.length) {
          const sig = (r) => new Set(String(r.name).toLowerCase().match(/[a-z]{4,}/g) || []);
          const pre = p.ordered.slice(0, cut.k).map(sig);
          const post = p.ordered.slice(cut.k).map(sig);
          const restated = post.filter((t) =>
            pre.some((q) => [...t].filter((w) => q.has(w)).length >= 2)).length;
          if (!post.length || restated / post.length < 0.4) continue;
          const keep = new Map();
          for (const r of p.ordered.slice(0, cut.k)) {
            const k = r.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
            if (!keep.has(k)) keep.set(k, r);
          }
          const keptAll = [...keep.values()].sort((a, b) => b.value - a.value);
          variants.push({ parsed: { ...p,
            funds: keptAll.slice(0, ROW_CAP), all: keptAll, cut: cutTail(keptAll),
            totalValue: cut.sum }, scales: va.scales, repair: 1, parentFunds: p.funds });
        }
      }
    }
    for (const va of variants) {
    const parsed = va.parsed;
      /* v135: A ONE-ROW 4i SCHEDULE THAT SAYS "THE MONEY IS IN THE MASTER
       * TRUST" IS A READING OF THE FILING, NOT A FAILURE TO READ IT.
       *
       * First American Financial (17,090 participants, $2.86B) files exactly
       * that: its Schedule H line 4i is one row, `Plan's interest in Master
       * Trust | Master Trust – at fair value | $2,760,495,322` (97% of plan
       * assets) plus a participant-loan row the row parser drops. One fund
       * left, so the `< 2` skip below discarded the region entirely, no
       * candidate existed for it, and the winner became the audited Statement
       * of Net Assets printed in thousands — seven rows summing to 0.2% of
       * the plan, `dx=band-lo`, and the page told 17,090 readers the FILING
       * could not be read (`ds=readfail`) about a filing that states plainly
       * where their money is.
       *
       * Traced, not reasoned: `parseRows` over lines 1760-1800 of the filing
       * returns exactly one fund, typed `Master trust interest`.
       *
       * Kept as a LAST RESORT rather than a competitor, because a region that
       * scores at ratio ~1.0 on one row would otherwise outscore real menus
       * that sum to 0.9: it is consulted only when nothing publishable won.
       * The value must also be a majority of the plan, so a stray trust row
       * in a filing whose real schedule was not found cannot speak for the
       * whole plan. */
      if (parsed.funds.length === 1 && assetsEOY > 0 && isTrustPointerRow(parsed.funds[0])) {
        for (const scale of va.scales) {
          const r = (parsed.totalValue * scale) / assetsEOY;
          if (r < 0.5 || r > 1.6) continue;
          const d = Math.abs(Math.log(r));
          if (!bestTrust || d < bestTrust.d) {
            bestTrust = { d, score: -d, ratio: r, scale, ...parsed, funds: parsed.funds, totalValue: parsed.totalValue };
          }
        }
      }
      if (parsed.funds.length < 2) continue;
      /* v77: a repair is a VIEW of its parent region, so the region's character
       * still condemns it. Judged on its own trimmed rows a repair can dilute
       * the very signal the parent was penalised for — the parser gate caught
       * the prefix split of an Empower code page scoring past Power Design's
       * honest 27-row schedule while carrying four "1GGCG25"-style fund codes,
       * because four codes in thirty-three rows is under the code-page share
       * and the penalty stopped applying. Classify the parent, not the view. */
      const judged = va.parentFunds || parsed.funds;

      /* v101: THE SCHEDULE'S OWN GRAND TOTAL, PARSED AS A HOLDING.
       *
       * Many 4i tables end with an unlabelled total — the identity column is
       * blank and only the value is printed, so the row inherits whatever
       * nameBuf still holds from the wrapped line above it. Fremont Motor
       * ends exactly this way:
       *
       *     Notes receivable from   Interest rate 4.25%-9.50%  -      485,533
       *     participants
       *                                                        -  $19,197,798
       *
       * The last line has no name of its own, so it was stored as a holding
       * called "participants -" worth $19,197,798 — the ENTIRE plan. Its 33
       * real Fidelity funds sum to $18.7M, so the region came to 1.974x plan
       * assets and lost scoring to a two-row "for benefits" fragment off the
       * Statement of Net Assets, which sits at ratio 1.005 by construction.
       * The plan then published no lineup at all.
       *
       * This is the dominant failure in the no-cause bucket, measured over a
       * stratified sample: it produces the ~2x ratios (band-high) AND, by
       * pushing a real menu out of the band, hands the win to whatever tiny
       * total-shaped fragment scores nearest 1.0 (too-few, stmt).
       *
       * The test is a physical impossibility, not vocabulary: one holding
       * cannot BE the whole plan while other holdings also exist. So a row
       * within 2% of plan assets is the grand total whenever the remaining
       * rows still account for at least half the plan — which is what makes
       * it safe for a plan that genuinely holds one pooled vehicle, where the
       * remainder is near zero and the row is kept. Subtracting from
       * totalValue rather than re-summing funds keeps menus over 80 rows
       * correct, since funds is capped at 80 and totalValue is not. */
      let pFunds = parsed.funds, pTotal = parsed.totalValue;
      if (assetsEOY && pFunds.length >= 5) {
        const ti = pFunds.findIndex((f) => Math.abs(f.value / assetsEOY - 1) <= 0.02);
        if (ti >= 0) {
          const rest = pTotal - pFunds[ti].value;
          if (rest >= assetsEOY * 0.5) {
            pFunds = pFunds.filter((_, i) => i !== ti);
            pTotal = rest;
          }
        }
      }

      const raw = pTotal;
      // trustee statements (Verizon Master Savings Trust) file a CLASS-LEVEL
      // summary page followed by thousands of per-security detail pages that
      // double-count it. Prefer the summary; penalize security floods in
      // gain-last statements so an arbitrary detail slice can't outscore it.
      const CLASS_STEM = /^(interest[- ]bearing cash|u\.? ?s\.? government securities|corporate debt|corporate stock|common[/ ]?collective trust|pooled separate account|master trust|103[- ]12 investment|registered investment compan|insurance company general|other investments?|participant loans?|partnership\/joint venture|real estate|loans \(other|employer[- ]related securit)/i;
      const classy = judged.filter((f) => CLASS_STEM.test(f.name)).length;
      const isSummary = judged.length >= 4 && classy / judged.length >= 0.8;
      // a Statement of Net Assets page ("Investments, at fair value",
      // "Mutual funds", "Cash and cash equivalents") sums to ≈ plan assets by
      // construction, so it beats the real table on closeness whenever the
      // table's own ratio is imperfect. Its vocabulary gives it away; trustee
      // CLASS summaries (Verizon) are ≥10 rows of 4i class names and stay
      // above the ≤8-row gate.
      // brokerage-statement class nouns (common stocks / ETFs / money market)
      // joined the vocabulary after Galliano: an OCR'd statement page of
      // exactly those rows slipped INTO the confidence band when v44 removed
      // its other junk rows — removing junk can promote a still-junky region
      const STMT_ROW = /^(total )?(investments?,?( at (fair|contract) value.*)?|net assets( available for benefits)?|assets\b.*|cash( and cash equivalents)?|receivables?\b.*|notes? receivable\b.*|mutual funds?\b.*|(common|preferred) stocks?\b.*|exchange[- ]traded funds?\b.*|money market funds?\b.*|other (revenues?|income)\b.*|(?:common[- /]?)?collective (?:investment )?(?:trusts?|funds?)\b.*|pooled separate accounts?\b.*|guaranteed (investment|interest) (accounts?|contracts?)\b.*|employee rollovers?\b.*|(employer|participant)s?['’]?s?( contributions?( receivable)?)?)$/i;
      const stmty = judged.filter((f) => STMT_ROW.test(f.name)).length;
      // ≤3-row regions of class aggregates ("Registered investment companies")
      // are statement fragments too — v34's dedup fixed THEIR double-rendered
      // ratios as well, and 22 of them displaced real 15-35 row menus
      /* v155: a region whose rows are MOSTLY class labels is a statement at
       * any length — Seattle University's `Variable annuity accounts / Fixed
       * annuity contracts / Pooled separate account` (5 of 5) published as a
       * confident menu at 0.52 once v153 part 2 removed the junk row that had
       * kept a competing 2-row region alive. 34 lineups / 26,652 ppl on the
       * v154 store, every one read as a statement. */
      const labely = judged.filter((f) => isClassLabel(f.name)).length;
      /* v166: ONE LINE IDENTIFIES THE FAIR-VALUE NOTE, SO IT IS ENOUGH ON ITS
       * OWN. ASC 820 requires the assets valued using NAV as a practical
       * expedient to be reconciled to the statement of net assets on a line of
       * their own — "Investments measured at net asset value" — and that line
       * appears in the NOTE, never in a Schedule H line 4i table. Published as
       * a holding it carries a number as large as the plan: 108 rows / 104
       * plans / 274,765 participants, 25 of them at >=10% of the menu, the
       * largest being META PLATFORMS, whose 84,993 participants are shown one
       * "fund" of $18,809,051,400 at 82% of the plan. Neither audit could see
       * it — it is not a generic TYPE label, so `audit-generic-names` passes
       * it, and at 82% it sits under `audit-dominant-row`'s 90% floor.
       *
       * REMOVING THE ROW WAS TRIED FIRST AND WAS WRONG, which is the part
       * worth keeping. Deleting it let the REST of the note publish: Lumen
       * Technologies went from unconfident to CONFIDENT on sixteen rows that
       * are asset-class labels and statement lines — `(exclusive of the Master
       * Trust)` at 16%, `Net investment (loss) income` at 13%, `Net (decrease)
       * increase` at 11% — a fabricated lineup created by a cleanup, which is
       * exactly the hazard the STMT_ROW comment above already records ("removing
       * junk can promote a still-junky region"). Marking the REGION instead
       * fixes both ends: Meta's real 20-fund menu wins because the note is
       * demoted, and Lumen's note cannot publish at all. */
      /* v167: ...but only when the line is MATERIAL, because the same words
       * appear in two different places. In the fair-value NOTE the line is the
       * subtotal and owns most of the table (Meta 82%, Treehouse 99.8%,
       * Brunswick 64%, Lam 33%). Beneath a REAL menu the same words are a
       * footnote marking which holdings are NAV-measured, and there they are
       * small: Ford Gum & Machine files `Investments measured at NAV*` twice,
       * at $610,592 and $691,699 — 6.7% and 7.5% of a 29-row Fidelity menu
       * that v166 condemned whole, costing the plan its lineup. Run #398's
       * verdict found it; the risk had been written down when v166 shipped and
       * the bar is what the write-down was missing. */
      const navSum = judged.reduce((s, f) => s + (NAV_NOTE_ROW.test(String(f.name || "").trim()) ? (+f.value || 0) : 0), 0);
      const judgedSum = judged.reduce((s, f) => s + (+f.value || 0), 0);
      const navNote = navSum > 0 && judgedSum > 0 && navSum / judgedSum >= 0.25;
      const isStatement = (judged.length <= 8 && stmty / judged.length >= 0.5)
        || (judged.length <= 3 && (stmty + classy) / judged.length >= 0.5)
        || (judged.length >= 3 && labely / judged.length >= 0.6)
        || navNote;
      // recordkeeper CODE pages (Empower group-annuity renditions): the same
      // menu re-filed as fund codes ("1GGCG50", "1NTSPI4") under its OWN
      // "SCHEDULE OF ASSETS" heading, with cents columns the v43 fix made
      // readable — it ties the real schedule on ratio and the tie broke
      // wrong (Power Design showed 28 codes as fund names). Code tokens
      // have no spaces and carry digits; real names have spaces, and pure
      // ticker menus (VFIAX) have no digits — both stay unpenalized.
      const codeish = judged.filter((f) => /^[A-Z0-9][A-Z0-9-]{3,9}$/.test(f.name.trim()) && /\d/.test(f.name)).length;
      /* v220: ...unless the filing's own LEGEND names those codes. Then
       * applyLegend publishes the legend's names, the page is a complete
       * reading of the schedule, and the -0.35 only hands the win to a
       * fragment of the named rendition (Valve & Actuation: its named 4i
       * breaks across a page into 25 + 6 rows, and the 25 at ratio 0.699 beat
       * the 31-code page at 0.988). `unreadableShare` still breaks a TIE
       * toward the named rendition, as v143 intends. */
      const legendNamed = legend ? judged.filter((f) => legend.has(f.name.trim())).length : 0;
      const codePage = judged.length >= 5 && codeish / judged.length >= 0.6;
      /* only a PURE code page is relieved: a region that also carries the
       * named rendition's tail (Santiam Memorial, Fuelcomm) is a double
       * render, and relieving it let it win at 1.02-1.07x. And relieved, not
       * exempted: at a near tie the named rendition must still win (Power
       * Design's named 4i at 0.951 against its legend page at 0.992 — the
       * page bleeds a named row and an unlegended code into its region), so
       * the legend page wins only where the named one is clearly short. */
      const legendPage = codePage && codeish / judged.length >= 0.9 && legendNamed / codeish >= 0.9;
      const isCodePage = codePage && !legendPage;
      /* A region holding a code page in DOLLARS beside the named rendition in
       * THOUSANDS is a double render whose second copy is invisible in the
       * sum (Stifel Financial: 27 codes + 26 named rows at 1/1000th, read at
       * ratio 0.990, out-scored the named 4i at x1000). Three named rows that
       * are coded rows' values / 1000 make it one; it is penalised as a
       * code page, so the named rendition keeps winning. */
      const codeVals = judged.filter((f) => /^[A-Z0-9][A-Z0-9-]{3,9}$/.test(f.name.trim()) && /\d/.test(f.name)).map((f) => +f.value || 0);
      const kTwins = codeVals.length >= 3 ? judged.filter((f) => !(/^[A-Z0-9][A-Z0-9-]{3,9}$/.test(f.name.trim()) && /\d/.test(f.name)) &&
        codeVals.some((c) => Math.abs(c / 1000 - (+f.value || 0)) <= 1)).length : 0;
      const thousandsTwin = kTwins >= 3;
      /* v73: the provider-TOTAL test used to run only on the WINNER, where
       * all it could do was withhold confidence after the damage was done.
       * Producers Rice Mill filed a clean 21-fund schedule AND a
       * recordkeeper page of eight house totals; the house page hit ratio
       * 0.997 against the schedule's 0.918 (the schedule's loan row wraps
       * over three lines and is not counted) and won on closeness, so the
       * plan showed "Fidelity $8,971,947" where twenty-one funds were
       * filed. The same signal, applied where regions compete, prevents it.
       * Still region-level, never row-level: the ≤8-row bar means a real
       * menu carrying one legitimate provider-aggregate row is untouched —
       * that row-level version cost ~1,300 menus at v49. */
      const isProvPage = isProviderAgg(judged);
      const isSplitPage = isSourceSplit(judged);
      const maxV = pFunds.reduce((a, f) => Math.max(a, f.value), 0);
      for (const scale of va.scales) {
        const ratio = assetsEOY ? (raw * scale) / assetsEOY : 0;
        if (!ratio) continue;
        // physical impossibility guard: no single holding exceeds the
        // plan's total assets — a bogus x1000 on a tiny trust-side parse
        // otherwise lands "nearer" ratio 1 and wins (Northrop gate caught
        // its 150M parse rescaling to 150B against 40B of plan assets)
        if (scale > 1 && maxV * scale > assetsEOY * 1.05) continue;
        const closeness = Math.abs(Math.log(ratio));
        const score = -closeness + Math.min(pFunds.length, 40) * 0.005
          + (isSummary && closeness < 0.5 ? 0.1 : 0)
          - (isStatement ? 0.35 : 0)
          - (isCodePage || thousandsTwin ? 0.35 : legendPage ? 0.12 : 0)
          - (isProvPage ? 0.35 : 0)
          - houseShare(judged) * 0.35
          - unreadableShare(judged) * 0.04
          /* v155: exact ties between two renderings of one schedule (same rows,
           * same ratio) used to fall to document order, and any junk row that
           * came or went flipped 187 lineups / 189k ppl between renders in one
           * version. Below every other term's step: mixed case and fuller names
           * decide only a dead heat. */
          + nameQuality(judged) * 0.002
          /* a reconstructed view is a repair, not a reading of the filing, so
           * it must win clearly rather than by a hair. Without this Black
           * Hills' honest 22-row region lost by 0.003 to a repaired sibling
           * carrying one more row. */
          - (va.repair ? 0.05 : 0)
          - (gainLast && parsed.funds.length >= 60 ? 0.2 : 0);
        if (TRACE_CANDS) {
          console.error(`[cand] span=${String(s).padStart(5)}..${String(end).padEnd(5)} rows=${String(pFunds.length).padStart(3)} ratio=${ratio.toFixed(3).padStart(7)} scale=${scale} score=${score.toFixed(4).padStart(9)}` +
            ` stmt=${isStatement ? 1 : 0} prov=${isProvPage ? 1 : 0} split=${isSplitPage ? 1 : 0} code=${isCodePage ? 1 : 0} summary=${isSummary ? 1 : 0} repair=${va.repair ? 1 : 0} unread=${unreadableShare(judged).toFixed(2)}` +
            `  top=${JSON.stringify((pFunds[0] || {}).name || "").slice(0, 46)}`);
        }
        if (!best || score > best.score) {
          best = { score, ratio, scale, stmt: isStatement, ...parsed, funds: pFunds, totalValue: pTotal, split: isSplitPage };
        }
        if (pFunds.length >= 7 && ratio > 0.45 && ratio < 1.6 &&
            !isStatement && !isCodePage && !isProvPage && !isSplitPage) {
          const tv = pFunds.reduce((a, f) => (f.value > a.value ? f : a), pFunds[0]);
          const tn = String((tv || {}).name || "").trim();
          if (!GENERIC_TYPE_NAME.test(tn) && !AGG_DISCLOSURE.test(tn) && !NOT_FUND_SHAPED.test(tn)) {
            if (!bestMenu || score > bestMenu.score) bestMenu = { score, ratio, scale, stmt: isStatement, ...parsed, funds: pFunds, totalValue: pTotal };
          }
        }
      }
    }
  }
  /* v135 promotion, POST-selection for the reason v107 and v112 are: a
   * candidate that can change WHICH region wins changes every filing, and this
   * one would win on closeness wherever a real menu sums to less than 1.0.
   * It replaces the winner only when the winner is not publishable anyway, so
   * no reader can lose a lineup to it — the outcome is a truer CAUSE
   * (`trustPtr` -> dx `trust` -> the page names the master trust) in place of
   * a false one. */
  if (bestTrust && !publishableShape({ found: true, funds: best ? best.funds : [], ratio: best ? best.ratio : 0, stmt: best ? best.stmt : 0 })) best = bestTrust;
  if (!best) return { found: false, why: "noregion" };
  /* v112: a tiny NOTE AGGREGATE can out-score the real menu on ratio alone.
   * Two of eight sampled `few` in-band plans hid full 13-14 row menus behind
   * a 3-row "Mutual funds / GIC / ..." fair-value note at ratio ~1.0 — the
   * note wins the closeness term and the menu (summing 0.86 because a
   * section is unreadable) loses by a hair. POST-selection, like v107: when
   * the WINNER is <=4 rows whose LARGEST row is a category or aggregate
   * name, and a >=7-row candidate with a product-named largest row sits in
   * the wide band, the menu is the honest reading. The swap target already
   * excluded statement/code/provider pages, so junk cannot swap for junk. */
  if (bestMenu && bestMenu !== best && best.funds.length <= 4) {
    const wt = best.funds.reduce((a, f) => (f.value > a.value ? f : a), best.funds[0]);
    const wn = String((wt || {}).name || "").trim();
    if (GENERIC_TYPE_NAME.test(wn) || AGG_DISCLOSURE.test(wn)) best = bestMenu;
  }
  /* v132: A SOURCE-SPLIT PAGE LOSES TO A REAL MENU — but only when the filing
   * actually contains one. POST-selection for the reason v107 records: a score
   * penalty changes which region wins everywhere, and the first version of this
   * (a flat -0.35, the constant the other not-a-menu shapes use) cost Hospice
   * of Muskegon County its whole 38-fund menu to a 2-row fair-value note
   * ("Fair value" $4,518,380, "Contract value" $492,073) — because there the
   * split page IS the only schedule and its rows are the plan's real funds.
   * The swap target is `bestMenu`, which already excludes statement, code,
   * provider and split pages, so junk can never swap for junk. Producers Rice
   * Mill files both and keeps its auditor's 21-fund schedule; Hospice files
   * only the split page and keeps it. */
  /* v133: ...AND ONLY WHEN THE REAL MENU IS ACTUALLY A BETTER READING OF THE
   * PLAN. The swap above was unconditional on any `bestMenu` existing, and on
   * eight filings the alternative was not a different schedule at all — it was
   * a FRAGMENT OF THE SAME TABLE, one contribution source's worth of rows.
   * Saad Enterprises: the split page reads 48 rows at ratio 0.996, the
   * "menu" it swapped to reads 29 of the same funds at 0.565. Run #344's
   * `swaps-degraded.txt` caught all eight moving off a 2023 fallback onto a
   * 2024 filing at 0.48-0.63 — Putnam Investments, Printpack, Flexitallic,
   * Unex, Saad, Yale Club, Fam LLC, Robert Walters — and in every one of them
   * the v131 parse had been `stmt`-flagged, so v132's caption stop merely
   * removed the competitor that was masking this.
   * So compare coverage: a replacement may be no further from 1.0 than the
   * candidate it replaces, by more than 0.25 in |log| terms (~28% of the
   * plan). Producers Rice Mill still swaps — its auditor's schedule is 0.918
   * against the split page's 0.997 — and a split page that DOUBLE-COUNTS
   * (ratio ~1.9) still loses to a 0.95 menu, because that replacement is
   * closer to 1.0, not further. Half a plan published as the whole menu is
   * the degraded-swap shape `swaps-degraded.txt` exists to catch; it should
   * not be something the parser does on purpose. */
  if (bestMenu && bestMenu !== best && best.split &&
      Math.abs(Math.log(bestMenu.ratio || 1e-9)) <= Math.abs(Math.log(best.ratio || 1e-9)) + 0.25) best = bestMenu;
  /* v132: the v112 swap above is capped at four rows, and the house-share term
   * can promote a LONGER winner whose largest row is a bare type name. Northeast
   * Georgia Health System (14,317 participants) went to a 12-row reading topped
   * by `Registered investment companies` at $672,138,048 = 79% — the schedule's
   * own section header carrying the fair-value note's total, which is the
   * v100-v105 fabrication shape. Same swap, same target (`bestMenu` already
   * excludes statement/code/provider/split pages), but at any row count when the
   * generic row owns HALF the reading. Nothing may swap INTO this shape: the
   * target is menu-shaped by construction. */
  if (bestMenu && bestMenu !== best) {
    const wt = best.funds.reduce((a, f) => (f.value > a.value ? f : a), best.funds[0]);
    const wn = String((wt || {}).name || "").trim();
    const wsum = best.funds.reduce((a, f) => a + (+f.value || 0), 0);
    /* v166: ...and the ASC 820 reconciliation line is the same shape under a
     * name none of those three patterns holds. Meta Platforms' winner is the
     * fair-value note, topped by `Investments measured at NAV` at 82.4% of its
     * own reading, while the plan's real 20-fund State Street and Vanguard
     * menu sits in the same filing as `bestMenu`. Marking the note a statement
     * (above) stops it PUBLISHING but does not stop it WINNING — its ratio is
     * 1.019 by construction, since it reconciles to the plan — so without this
     * arm the plan simply loses its lineup instead of gaining the menu. */
    if (wsum && (+wt.value || 0) / wsum >= 0.5 &&
        (GENERIC_TYPE_NAME.test(wn) || AGG_DISCLOSURE.test(wn) || NOT_FUND_SHAPED.test(wn) ||
         NAV_NOTE_ROW.test(wn))) best = bestMenu;
  }
  /* v144: post-selection works on the UNCAPPED winner so the itemized fold
   * sees every row; the display cap is re-applied after the folds (below)
   * and the cut recomputed from what remains. Selection itself is untouched
   * — it scored the same capped views it always did. */
  /* only when `all` really is the uncapped form of THIS winner: a view built
   * as `{...p, funds: X}` inherits the base region's `all` while its own rows
   * are a different list (the gate caught Costco's 31-row spaced-leader view
   * being replaced by the base's 66 rows). Identity of the head rows is the
   * test, so no variant can be silently un-repaired. */
  const uncapped = Array.isArray(best.all) && best.all.length > best.funds.length &&
    best.funds.every((f, i) => best.all[i] === f);
  const srcFunds = uncapped ? best.all : best.funds;
  const topN = best.funds.length;
  let funds = best.scale > 1 ? srcFunds.map((f, i) => ({ ...f, value: Math.round(f.value * best.scale), ...(uncapped && i >= topN ? { _deep: 1 } : {}) }))
    : srcFunds.map((f, i) => { if (uncapped && i >= topN) f._deep = 1; return f; });
  const tracePost = (tag) => { if (TRACE_ROWS && TRACE_MATCH && !/^\d+$/.test(TRACE_MATCH)) console.error(`[post ${tag}] ${funds.filter((f) => String(f.name).includes(TRACE_MATCH)).length} matching rows of ${funds.length} (uncapped=${uncapped ? 1 : 0}, all=${Array.isArray(best.all) ? best.all.length : "-"}, ordered=${Array.isArray(best.ordered) ? best.ordered.length : "-"})`); };
  tracePost("start");

  /* v136: A LINE OF THE STATEMENT OF CHANGES IS NOT A HOLDING — dropped from
   * the WINNER, POST-SELECTION, and the placement is the whole lesson of the
   * Dominion regression fixed in the same version.
   *
   * The first draft of this dropped the rows inside `parseRows`, beside the
   * loan and prose guards. It removed exactly the 48 rows it was written for —
   * and it also moved BLOOMBERG (20,110 participants) onto a different region
   * entirely: taking `Employer, net of forfeitures` ($92.1M) out of its real
   * 30-row menu lowered that region's sum, and a 26-row sibling whose names
   * are bare house fragments (`BlackRock` $238M, `Dodge & Cox` $215M, `S&P 500
   * Index Fund Class K` with no issuer) won instead. Same mechanism as the
   * note that buried Dominion's menu, in the opposite direction: a row-level
   * guard changes region SUMS, and region sums decide which region wins.
   *
   * Repairing only the already-chosen winner cannot flip a winner by
   * construction — the reason v107's total-row repair sits here too. The
   * removed value is real money that moved (a contribution, a rollover
   * receipt, an investment gain, a benefit payment), so the ratio is
   * recomputed from what remains rather than left stale. */
  {
    const keep = funds.filter((f) => !isStatementOfChangesRowName(f.name));
    if (keep.length !== funds.length && assetsEOY) {
      funds = keep;
      best.ratio = funds.reduce((a, f) => a + (+f.value || 0), 0) / assetsEOY;
    }
  }
  /* v107: drop the winner's own total row — POST-selection, deliberately.
   * Marriott Vacations filed a clean 31-fund menu plus one mangled total row
   * ("Participants $", $861.8M, 95.4% of the $903M plan); v101's 2% window
   * missed it and the region sat at ratio 1.88, real menu withheld. The wider
   * test drops one row at 50-108% of plan assets when the REMAINDER alone
   * lands in the confidence band (0.7-1.3) — arithmetic a legitimate dominant
   * holding cannot satisfy, since its remainder sits near zero — AND the
   * remainder's largest row is under 50% of the remainder, because a menu's
   * top fund does not own half a plan while a trust-note aggregate region is
   * always dominated by one class row (HCA: "Corporate bonds" plus a 63.7%
   * participation-in-master-trust row would otherwise have shipped as a
   * confident $19B lineup).
   *
   * Post-selection matters as much as the conditions. The first version ran
   * inside the candidate loop, where changing a candidate's total changes its
   * ratio, its score, and therefore WHICH REGION WINS — Capital Group's
   * honest 73-row menu lost to a 76-row sibling carrying a $511M "American
   * Funds" house-merge row. Repairing only the already-chosen winner cannot
   * flip a winner by construction. */
  if (assetsEOY && funds.length >= 6 && (best.ratio || 0) > 1.5) {
    const wTotal = funds.reduce((a, f) => a + f.value, 0);
    const wi = funds.findIndex((f) => {
      const share = f.value / assetsEOY;
      if (share < 0.5 || share > 1.08) return false;
      const rest = (wTotal - f.value) / assetsEOY;
      return rest >= 0.7 && rest <= 1.3;
    });
    if (wi >= 0) {
      const rest = wTotal - funds[wi].value;
      const maxRest = funds.reduce((a, f, i) => (i === wi ? a : Math.max(a, f.value)), 0);
      if (maxRest <= rest * 0.5) {
        funds = funds.filter((_, i) => i !== wi);
        best.ratio = rest / assetsEOY;
      }
    }
  }

  /* v133: THE FAIR-VALUE NOTE'S OWN CATEGORY TOTAL, SUMMED BESIDE THE MENU IT
   * TOTALS. The v107 repair above is deliberately narrow — ratio > 1.5, the
   * row worth half the PLAN, the remainder landing 0.7-1.3 — and a category
   * subtotal that is merely large enough to push a menu over its own assets
   * falls straight through it. 32 published plans / 25,456 participants sit at
   * >=1.15x with a top row named `Mutual funds`, `Pooled separate accounts`,
   * `Registered investment companies` or `Total assets at fair value`
   * (Metrolina Greenhouses 34 real rows + `Mutual funds` at 42%, ratio 1.34;
   * Ferrell Hospital 31 + `Pooled separate accounts`, 1.38; Editas Medicine 27
   * + `Mutual funds`, 1.29). Nine of them ENTERED overshoot at v130.
   *
   * The test is ARITHMETIC and the vocabulary only decides what may be
   * removed, never what a row is worth: fire only when the menu OVERSHOOTS,
   * only on a row the shipped aggregate vocabularies name, and only when
   * dropping it brings the remainder INTO the publishable band. A row whose
   * removal does not fix the arithmetic is left alone — it is not a subtotal
   * of what we are showing, and Idex (1.24x, `Mutual Funds` at 70%, remainder
   * 0.37) stays exactly as it is, correctly, because there the MENU is the
   * part we failed to read. */
  if (assetsEOY && funds.length >= 5 && (best.ratio || 0) >= 1.15) {
    const wTotal = funds.reduce((a, f) => a + f.value, 0);
    const wi = funds.findIndex((f) => {
      /* GENERIC_TYPE_NAME and AGG_DISCLOSURE ONLY. `NOT_FUND_SHAPED` was in
       * this test and was taken out on evidence: simulating the rule over all
       * 60,098 published lineups, its `total\b.*` arm dropped **"Total Bond
       * Market Index"** from Fairplay and **"Total International Stock Index
       * Admiral"** from The Roxbury Latin School — two real Vanguard funds.
       * That arm is documented as safe only for a single 90%-dominant row
       * (see AGG_DISCLOSURE's own comment, and v130's first draft deleting
       * IBM's $9.8B "Total Stock Market Index"), and this test is nowhere near
       * that narrow. The cost is that `See attached schedule` and `Other
       * Investments` are no longer removable here; a fabricated row left in
       * place is recoverable, a real fund deleted from a menu is not. */
      const n = String(f.name || "").trim();
      if (!(GENERIC_TYPE_NAME.test(n) || AGG_DISCLOSURE.test(n))) return false;
      const rest = (wTotal - f.value) / assetsEOY;
      return rest >= 0.45 && rest <= 1.15;
    });
    if (wi >= 0) {
      const rest = wTotal - funds[wi].value;
      const maxRest = funds.reduce((a, f, i) => (i === wi ? a : Math.max(a, f.value)), 0);
      // the remainder must look like a MENU, not like one more aggregate
      if (maxRest <= rest * 0.5) {
        funds = funds.filter((_, i) => i !== wi);
        best.ratio = rest / assetsEOY;
      }
    }
  }

  /* v136: A READING THAT CANNOT BE PUBLISHED MUST NOT DISPLACE ONE THAT CAN.
   *
   * Dominion Energy (18,365 participants, $4.92B) published a correct 16-row
   * menu at v134 — its own common stock plus the Vanguard Target Retirement
   * Trust Plus vintages — and lost it at v135 to a twelve-row master-trust
   * note (`Plan's interest in the Master Trust`, `Investments held by the
   * Plan`, `funds(2)`, `value`, `respectively, and Plan's`) sitting at ratio
   * 2.016. Nothing about the menu changed. What changed is that v135's prose
   * predicate correctly removed a $2.25B sentence fragment FROM THE NOTE, and
   * the note's ratio fell 2.474 -> 2.016, which moved its closeness score
   * -0.8406 -> -0.6413 and past the menu's -0.7125.
   *
   * That hazard is already written into this file three hundred lines above —
   * "removing junk can promote a still-junky region" (the Galliano case) — and
   * it will recur with every future row-level guard, because every one of them
   * shrinks junk regions faster than real ones. So the remedy is not another
   * penalty aimed at this vocabulary: it is to stop letting an UNPUBLISHABLE
   * winner bury a publishable alternative. The note at 2.016 could never be
   * shown to a reader under any confidence rule; the menu at 0.453 is what the
   * filing's Schedule H line 4i actually lists.
   *
   * Narrow in both directions, and nothing can be LOST to it:
   *  - it fires only when the winner's ratio is outside the production band
   *    (0.45-1.6), i.e. after both repairs above have had their chance and the
   *    winner still cannot be published;
   *  - the replacement is `bestMenu`, the same object v112/v132/v133 swap to,
   *    which is menu-shaped by construction (>=7 rows, in band, not a
   *    statement / code / provider / split page, largest row not generic, not
   *    an aggregate, not unfund-shaped). Junk cannot swap for junk;
   *  - a plan that had no publishable reading before still has this one, so no
   *    reader trades a lineup for a different lineup — only a blank for a menu.
   */
  if (bestMenu && bestMenu !== best && assetsEOY) {
    const r = best.ratio || 0;
    if (!(r > 0.45 && r < 1.6)) {
      best = bestMenu;
      funds = best.scale > 1 ? best.funds.map((f) => ({ ...f, value: Math.round(f.value * best.scale) })) : best.funds;
    }
  }

  // sub-$10k rows are residue (leaked years, currency cents), not menu
  // options — UNLESS the row proved itself by carrying its own investment-type
  // column, which residue never does. A wound-down vintage really can hold $81
  // (R.H. White's T. Rowe Price 2010), and dropping it made the site show 28
  // holdings where 29 were filed. Values in 1900-2100 stay excluded: those are
  // target-date years that leaked out of a fund name into the value column.
  // Sub-$10k rows are held to a higher bar than the row guards above, because
  // that is exactly the band where an OCR'd Schedule H form line ("@ Total
  // noninterest-bearing CASH … 8181") and stable-value plumbing ("Contract
  // Wrapper - No. GA-63066") live. A subtotal, a wrapper contract or a
  // manager's own name is not a menu option at any size.
  const TINY_JUNK = /\btotals?\b|contract wrapper|\bwrapper\b|capital management|asset management|\bLLC\b|\bL\.L\.C\b/i;
  funds = funds.filter((f) => f.value >= 10000 ||
    (f.ownType && f.value > 0 && !(f.value >= 1900 && f.value <= 2100) &&
     !TINY_JUNK.test(f.name) && !JUNK_NAME_RE.test(f.name)));

  // Some filings itemize every security inside a separately managed account
  // or stock window. Those aren't investment choices — roll them into one
  // line. The sponsor's own stock IS a menu option and stays separate.
  const GENERIC = SPONSOR_GENERIC;
  const spTokens = sponsorName.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !GENERIC.has(w)).slice(0, 3);
  /* v151: a sponsor token matches a WORD, not a substring. `national` (First
   * National Bank) was matching Honeywell INTERnational and `red` (American
   * National Red Cross) was matching REDdit, so 24 brokerage picks across 21
   * plans stayed itemized beside the fold as "employer stock". Word bounds
   * lose nothing real: every substring-only match in the store was read. A
   * stricter rule — two tokens, or one uncommon one — was built and REJECTED
   * on the same read: it would have dropped U.S. Bancorp's own $782M row
   * (`bancorp` is the only token left after `u`/`s`), Southern Co's $3.06B,
   * Northern Trust's $271M and Caci's $165M. Costco's one BJ's WHOLESALE row
   * stays, and stays recorded. */
  const spRes = spTokens.map((tok) => new RegExp("\\b" + tok + "\\b"));
  /* v220: AN AMPERSAND INITIALISM IS THE SPONSOR'S WHOLE NAME. `At&T Inc.`
   * splits into `at`, `t`, `inc` and the length/generic filter above leaves
   * NOTHING, so isEmployer answered false for every row of AT&T's plan and
   * `AT&T INC` — $335,396,000 of employer stock — was folded into
   * "Managed account holdings (160 positions)" beside a bond sleeve. The
   * initialism is matched as a unit (`at&t`, `at & t`), never its letters. */
  for (const m of String(sponsorName || "").toLowerCase().matchAll(/\b([a-z]{1,3})\s*&\s*([a-z]{1,3})\b/g)) {
    spRes.push(new RegExp(`\\b${m[1]}\\s*&\\s*${m[2]}\\b`));
  }
  const isEmployer = (n) => { const l = String(n || "").toLowerCase(); return spRes.some((re) => re.test(l)); };
  /* v220: THE ESOP's ALLOCATION-STATUS SUB-ROWS ARE THE EMPLOYER's STOCK.
   * Old Republic (14,343 participants) files
   *   EMPLOYER SECURITIES:
   *   * OLD REPUBLIC INTERNATIONAL / CORPORATION COMMON STOCK:
   *       PARTICIPANT DIRECTED  …  47,440,841
   *       NON-PARTICIPANT DIRECTED … 609,964,046
   *       UNALLOCATED … 125,549,159
   * and the three sub-rows carry no sponsor token, so the fold read them as a
   * managed account's innards: "Managed account holdings (3 positions)"
   * $782,954,046, 32.7% of the plan, published as a managed account. A row
   * whose whole name is an allocation status and whose type is company stock
   * is the employer's stock by construction — nothing else is "unallocated". */
  const ALLOC_STATUS = /^(?:non[- ]?)?participant[- ]directed(?:\s+(?:account|portion|shares|stock))?$|^(?:un)?allocated(?:\s+(?:account|portion|shares|stock))?$/i;
  const allocStatusRow = (f) => f.type === "Company stock" && ALLOC_STATUS.test(String(f.name || "").trim());
  /* v220: A UNITIZED STOCK FUND IS ONE MENU CHOICE. `PMI Stock Fund`, `Altria
   * Stock Fund`, `Mondelez Stock Fund` (Molson Coors' frozen former-affiliate
   * funds), `Berkshire B Common Stock Fund` (Geico's parent), Edison's `…core
   * U.S. large company stock fund` — each is typed Company stock by the
   * `common stock|company stock` type pattern and none carries a sponsor
   * token, so the fold rolled them into "Managed account holdings (N
   * positions)". A security is never named "… Stock Fund". Rows under a
   * BROKERAGE heading are still never reconsidered. */
  const STOCK_FUND = /\bstock\s+fund\b/i;
  const stockFundRow = (f) => STOCK_FUND.test(String(f.name || "")) && !/brokerage|self.?directed|sdba|pcra/i.test(f.sec || "");
  /* …and `large/small/mid company stock fund` is an equity-style fund, not
   * the employer's stock, so it loses the type the pattern gave it. */
  const STYLE_COMPANY_STOCK = /\b(?:large|small|mid|medium|small[- ]medium|mid[- ]size|cap)[\s-]+company\s+stock\s+fund\b/i;
  /* v133: A MENU IS NOT A MANAGED ACCOUNT, and a section header does not
   * govern the rows below it forever.
   *
   * A row with no investment-type column of its own inherits the type of the
   * last section header seen. Where that header is "Common Stock Funds"
   * (Duke), "H&R Block, Inc. Common Stock Fund:" (H&R Block) or the employer
   * stock block, the inheritance runs on over the sections that FOLLOW it —
   * Duke's sixteen "Institutional Funds", H&R Block's twenty-five Vanguard,
   * T. Rowe Price and PIMCO options — and the fold below then rolls the whole
   * MENU into one line: "Managed account holdings (25 positions)" at 96.8% of
   * H&R Block's plan, so its 27,766 participants were shown five rows and not
   * one of their funds. Duke's 35,031 could not see a single target-date fund;
   * Estee Lauder's 18,363 lost twelve JPMorgan vintages and an S&P 500 index
   * fund inside a row that also holds a genuine 62-security sleeve.
   *
   * The fold is right and must stay — itemised securities inside a managed
   * account or a stock window are not investment choices, and unfolding them
   * is the v100-v105 fabrication family in reverse. So the test is two-sided
   * and structural first:
   *   - `ownType` means the FILING typed this row as stock ON THE ROW. Trust
   *     it: Walmart's, Costco's, Danaher's and Parker Hannifin's sleeves stay
   *     folded whatever they are called.
   *   - only a row that INHERITED its type may be reconsidered, and only when
   *     its own name states a pooled product and carries no sign of being a
   *     single issuer (REITs are the trap: "Digital Realty Trust Inc",
   *     "Camden Property Trust", "Kite Realty Group Trust" are stocks).
   *   - the shipped aggregate vocabularies still veto it, so an inherited row
   *     called "Various RIC, CIT, and common stocks" (Capital One, 14% of the
   *     menu) cannot be promoted into a holding.
   * The arithmetic is untouched by construction: one aggregate row becomes N
   * rows summing to the same value, so no ratio and no confidence can move on
   * this alone. */
  const FUND_PRODUCT = /\b(?:funds?|trusts?|index|idx|portfolios?|pool|collective|cit|lifecycle|lifepath|target (?:date|retirement)|money market|stable value)\b/i;
  /* the REIT trap is why `trust` alone cannot decide: "Digital Realty Trust
   * Inc", "Kite Realty Group Trust" and "Camden Property Trust" are single
   * stocks inside real sleeves. The agency names are the same trap for
   * `pool` ("Fannie Mae Pool", "Freddie Mac Pool" in Danaher's bond sleeve). */
  const SINGLE_ISSUER = /\b(?:inc|incorporated|corp|corporation|plc|ltd|llc|l\.l\.c|lp|co\.|compan(?:y|ies)|holdings?|hldgs?|reit|realty|propert(?:y|ies)|bancorp|bancshares|fannie mae|freddie mac|fnma|fhlmc|gnma|ginnie mae|adr|npv|ord)\b|\b(?:fedl?|federal|govt|government)\s+(?:natl?|national|home)\s+(?:mtge?|mortgage|l(?:oa)?n)\b|\bpool\s*#/i;
  // Are these the innards of a managed account (a single menu option) or
  // participants' own brokerage picks? Section headers say; failing that,
  // a plan with the 2R brokerage code and NO aggregate brokerage line is
  // reporting brokerage assets individually (allowed by the instructions).
  const brokRe = /brokerage|self.?directed|sdba|pcra/i;
  /* a row sitting under a BROKERAGE heading is never reconsidered: a
   * participant's own window really does hold ETFs and mutual funds, and
   * those are not menu options either. The rule is for the managed-account
   * bucket, which is where a whole menu can be swallowed. */
  const inheritedMenuRow = (f) => !f.ownType && !brokRe.test(f.sec || "") &&
    FUND_PRODUCT.test(f.name) && !SINGLE_ISSUER.test(f.name) &&
    !NOT_FUND_SHAPED.test(String(f.name).trim()) && !GENERIC_TYPE_NAME.test(String(f.name).trim());
  /* v144: A FLAT TRUSTEE STATEMENT TYPES NOTHING, AND ITS SECURITIES ARE
   * STILL SECURITIES. Boeing's 4i is 7,671 rows in one alphabetical list —
   * no section headers, no type column — so `AON PLC`, `WALMART INC COM`
   * and `FNMA POOL #FM3004 4% 01-01-2046 BEO` carried no type, the fold
   * above (typed `Stock` only) never saw them, and readers were shown the
   * sleeves' innards as menu options beside the NT collective tier funds,
   * with 7,551 more "smaller holdings not shown" at 19% of the plan. A row
   * with no type of its own is a security when its NAME says so — a coupon
   * and maturity, a pool number, a Treasury issue, a repo, a share-class or
   * currency-par suffix, or a corporate suffix (`INC`, `PLC`, `CORP`) — and
   * it is not a pooled product (`FUND_PRODUCT` without a single-issuer
   * marker) and not the employer's own stock. Gated as a FLOOD (≥30 such
   * rows): three untyped stocks in a small plan are left as filed. */
  /* STRONG shapes name an instrument outright — a coupon and maturity, a
   * pool, a Treasury issue, a repo, a currency par — and hold whatever
   * column typed the row; SUFFIX shapes (`INC`, `PLC`, `COM`) are read only
   * on a row with no type of its own, because a section can type a fund. */
  const DATED_SEC = /\d+(?:\.\d+)?\s*%.*\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b|\b\d{2}[-\/]\d{2}[-\/]\d{4}\b|\b(?:VAR|FLTG?|FLOAT(?:ING)?)\s*(?:RT|RATE)\b.*\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b/i;
  const STRONG_SEC = /\d+(?:\.\d+)?\s*%.*\b\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}\b|\b\d{2}[-\/]\d{2}[-\/]\d{4}\b|\bDD\s+\d{2}\/\d{2}\/\d{2}\b|\bPOOL\s*(?:#|F[NR]\s)|\bTREAS(?:URY)?\s+(?:BONDS?|NOTES?|BILLS?|BDS?|NTS?|N\/B|ZERO)\b|\bT-?BONDS?\b|\bZERO\s+CPN\b|\bREV(?:ERSE)?\s+REPO\b|\b(?:USD|EUR|GBP|JPY|CHF|THB|HKD|AUD|CAD|SEK|DKK|NOK|KRW|TWD|INR|BRL|ZAR|MXN|SGD|ILS|NZD)\s*\d|\d+(?:\.\d+)?\s*%\s*(?:due\b.*)?$/i;
  const SUFFIX_SEC = /\b(?:COM|COM\s*STK|COMSTK|NPV|ADRS?|PLC|ORD|SHS|(?:ORD|REG)\s+SH|INC|CORP|CORPORATION|COMPANY|LTD|LLC|LP|CO|SA|SE|AG|NV|BEO|MTN|DEBS?|NTS?|BDS?|PFD|WTS?|DUE|DTD|TREAS|BANCORP|REG|TAXABLE|(?:FLTG|VAR)(?:\s+RT)?|CLS?\s+[A-Z]|CLASS\s+[A-Z]|COM\s+NEW|SPON(?:SORED)?\s+ADR|ADR\s+NEW)\.?\s*$/i;
  /* securitisations and structured notes — Dell's sleeves: `NAVIENT STUDENT
   * LOAN TRUST 2023`, `CARMAX AUTO OWNER TRUST 2022-1 A2`, `GALAXY XXII CLO
   * LTD TSFR3M+124`, `FNMA GTD MTG PASS THRU CTF SOFR30A+145`. Named with a
   * vintage, a floating-rate index, or a pass-through; `trust` here is an
   * issuing vehicle, not a pooled product, so the pooled veto stands aside. */
  const SECURITIZATION = /\b(?:TRUST|TR)\s+20\d\d(?:-[A-Z0-9]+)?\b|\b20\d\d-[A-Z0-9]{1,6}\b|\bCLO\b|\b(?:TSFR|SOFR|LIBOR|BSBY)\s*\d*[A-Z]*\s*\+\s*\d+|\bPASS[- ]?THRU\b|\bCTFS?\b|\b(?:OWNER|LEASE|LOAN|RECEIVABLES|CARD|ISSUANCE|FUNDING|EQUIPMENT|STUDENT)\s+(?:LOAN\s+)?TR(?:UST)?\b|\bMTG\s+(?:TR|TRUST|SECS?|PASS)\b/i;
  const SECURITY_SHAPE = new RegExp(`${STRONG_SEC.source}|${SUFFIX_SEC.source}|${SECURITIZATION.source}`, "i");
  const TARGET_VINTAGE = /\b(?:target\s+(?:date|retirement|solution)|retirement\s+(?:date|trust|fund)|lifecycle|life\s?path|freedom|smart\s?retirement|destination|lifetime)\b.*\b20[0-7][05]\b/i;
  const SECURITIZATION_MARK = /\bCLO\b|\b(?:TSFR|SOFR|LIBOR|BSBY)\b|\bPASS[- ]?THRU\b|\bCTFS?\b|\b(?:OWNER|LEASE|LOAN|RECEIVABLES|CARD|ISSUANCE|FUNDING|EQUIPMENT|STUDENT|AUTO|MTG|MORTGAGE)\b/i;
  /* a type a SECTION can hand a security: under `Corporate bonds` or
   * `Government securities` the rows are instruments, and Peterson Holding's
   * 76 `Wells Fargo & Company 5.875% Due 12-31-49` rows sat behind the cap
   * typed by their section. Pooled-product types (mutual fund, collective
   * trust, stable value) never fold. */
  const SEC_TYPE = /^(?:Stock|Company stock|Government securities|Corporate debt|Separate account|Cash \/ short-term)$/;
  /* Costco's sleeves name the SECURITY TYPE in the description column —
   * `Foreign Stock`, `Preferred Stock`, `… Tangible Equity Units Convertible
   * Equity` — twenty bare `Foreign Stock` rows in one region. Inside a flood
   * those are securities too; a lone category line in a real menu cannot
   * reach the ≥30 gate on its own. */
  const TYPE_LABEL_ROW = /^(?:foreign|preferred|common|domestic|international|convertible|corporate|government|municipal|agency|mortgage[- ]backed|asset[- ]backed)\s+(?:stocks?|equit(?:y|ies)|bonds?|notes?|securities|debt|obligations?)\s*$|\b(?:foreign|preferred|common)\s+stock\s*$|\bconvertible\s+(?:equity|bonds?|notes?|debt|preferred)\s*$|\bequity\s+units?\s*$/i;
  const untypedSecurity = (f) => {
    if (isEmployer(f.name)) return false;
    if (f.type && !SEC_TYPE.test(f.type)) return false;
    const nm = String(f.name || "").trim();
    /* v152: a coupon with a maturity date is a BOND whatever noun it carries.
     * `TRANSCANADA TRUST 5.3%/VAR 03/15/2077` (Marriott, ten rows), `GUARDIAN
     * LIFE GLOBAL FUND 144A 1.625% 09/16/2028` (a funding-agreement note),
     * `VERIZON MASTER TRUST 4.62% 11/20/2030` read as pooled on `trust` /
     * `fund` and stayed itemized beside the fold — 280 rows / 42 plans /
     * 1.07M ppl on the v147 store (Boeing 33 of 75 rows). A pooled vehicle
     * has no coupon and no maturity. */
    /* v220: a TARGET-DATE VINTAGE is not a securitisation's year. `VOYA Target
     * Solution Trust 2035 (Class 4)` matched SECURITIZATION's `TRUST 20\d\d`
     * arm, lost its pooled status, and Ameriprise's nine Voya vintages
     * ($645.7M) were folded with 37 small-cap stocks into "Managed account
     * holdings (46 positions)" — 12,297 participants shown no target-date
     * fund. The exception yields to every real securitisation marker. */
    const vintage = TARGET_VINTAGE.test(nm) && !SECURITIZATION_MARK.test(nm) && !brokRe.test(f.sec || "");
    const pooled = FUND_PRODUCT.test(nm) && !SINGLE_ISSUER.test(nm) && (vintage || !SECURITIZATION.test(nm)) && !DATED_SEC.test(nm);
    if (f.type && f.ownType) return (STRONG_SEC.test(nm) || SECURITIZATION.test(nm)) && !pooled;
    if (TYPE_LABEL_ROW.test(nm)) return true;
    return SECURITY_SHAPE.test(nm) && !pooled && !NOT_FUND_SHAPED.test(nm) && !GENERIC_TYPE_NAME.test(nm);
  };
  tracePost("before-subtotal");
  /* v149 (queue item n): A CLASS SUBTOTAL BESIDE ITS OWN ITEMISATION.
   * Marriott (152,118 participants) files `COMMON STOCKS … 4,408,382,764`
   * as a class line and then the stocks it totals, one per row; the parser
   * kept both, so the published sum double counts and the region's ratio
   * (0.79) is an accident of how much of the plan the schedule covers. The
   * test is ARITHMETIC in FILED ORDER (`ordered`, the pre-dedup leaves):
   * a class-label row whose value equals — within 0.5% — the sum of the
   * run of non-label rows immediately AFTER it (or immediately BEFORE it,
   * for filings that print the total under the items), at least three
   * rows long, is the subtotal of those rows and is dropped; the ratio is
   * corrected by what was dropped. Post-selection, like v107 and v133, so
   * it cannot change which region wins; unlike them it needs no overshoot,
   * because a subtotal beside its items is a double count at any ratio —
   * Marriott's honest ratio is nearer 0.4 than 0.79, and that may put the
   * region below the band. 75 confident lineups / 225,667 participants
   * publish a class row at >=10% beside an itemisation (a floor). */
  {
    /* the rule now lives in `subtotalIndices`, applied at the leaves stage in
     * parseRows (a subtotal that reaches the restatement cut has already done
     * its damage); this post-selection copy is kept inert so the mechanism is
     * documented once — `ord` is empty, nothing below fires */
    const ord = [];
    /* a label is any name made ONLY of class words — the Verizon trust's
     * summary siblings (`CORPORATE STOCK - COMMON`, `PARTICIPANT LOANS`,
     * `INTEREST-BEARING CASH`) are labels too, and six of them summed within
     * 2% of the `COMMON/COLLECTIVE TRUST` total, which the first draft read
     * as that label's itemisation (parser gate) */
    const CLASS_ONLY = /^(?:(?:corporate|common|preferred|government|governmental|u\.?s\.?|treasury|agency|municipal|foreign|domestic|international|global|interest[- ]bearing|cash|equi[a-z]{4,9}|securities|stocks?|bonds?|debt|equit(?:y|ies)|debentures?|notes?|obligations?|loans?|participants?|receivables?|other|total|investments?|at|fair|value|contracts?|collective|common\/collective|pooled|separate|accounts?|registered|investment|compan(?:y|ies)|mutual|funds?|trusts?|guaranteed|insurance|synthetic|short[- ]term|fixed[- ]income|real\s+estate|and|&)(?![a-z0-9])[\s,.\-–—/()]*)+$/i;
    const isLabel = (r) => {
      const n = String((r && r.name) || "").trim();
      return !!n && (GENERIC_TYPE_ANY.test(n) || GENERIC_TYPE_NAME.test(n) || TYPE_LABEL_ROW.test(n) ||
        (CLASS_ONLY.test(n) && /(?:stocks?|bonds?|debt|securities|equit(?:y|ies)|loans?|cash|trusts?|accounts?|funds?|compan(?:y|ies)|contracts?|notes?|obligations?|debentures?)\b/i.test(n)));
    };
    const near = (a, b) => Math.abs(a - b) <= Math.max(1, b * 0.005);
    /* the run may UNDERSHOOT the label by the rows the parser could not read
     * (wrapped names, marker lines): Marriott's `COMMON STOCKS` 4,408,382,764
     * is followed by 443 stocks summing to 4,332,267,516 (98.3%), its
     * `CORPORATE BONDS` by 673 bonds at 97.2%, its `COMMON/COLLECTIVE TRUST`
     * and `MUTUAL FUNDS` by exact sums. A run within 97–100.5% of the label,
     * three rows or more, is the label's own itemisation. */
    const keyOf0 = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    /* the label may only go when its ITEMS are in the published set: the
     * Verizon Master Savings Trust's summary page (12 class rows, the honest
     * lineup) is followed by thousands of per-security detail rows that
     * sum to each class and are NOT in the winner — dropping `COMMON STOCK`
     * there removed $16.3B and left the summary with nothing (parser gate).
     * Items present in `funds` must carry at least half the label's value. */
    const inFunds = new Map(); for (const f of funds) inFunds.set(keyOf0(f.name), (inFunds.get(keyOf0(f.name)) || 0) + (+f.value || 0));
    const scale0 = best.scale > 1 ? best.scale : 1;
    const runSum = (from, step, target) => {
      let s = 0, n = 0, present = 0;
      for (let j = from; j >= 0 && j < ord.length && !isLabel(ord[j]); j += step) {
        const v = +ord[j].value || 0; s += v; n++;
        if (inFunds.has(keyOf0(ord[j].name))) present += v;
        if (s > target * 1.005) return false;
      }
      return n >= 3 && s >= target * 0.97 && s <= target * 1.005 && present * scale0 >= target * scale0 * 0.5;
    };
    const drop = [];
    for (let i = 0; i < ord.length; i++) {
      const L = ord[i];
      if (!L || !(+L.value) || !isLabel(L)) continue;
      if (TRACE_ROWS) {
        let sa = 0, na = 0, pa = 0; for (let j = i + 1; j < ord.length && !isLabel(ord[j]); j++) { sa += +ord[j].value || 0; na++; if (inFunds.has(keyOf0(ord[j].name))) pa += +ord[j].value || 0; }
        let sb = 0, nb = 0; for (let j = i - 1; j >= 0 && !isLabel(ord[j]); j--) { sb += +ord[j].value || 0; nb++; }
        console.error(`[label] ${JSON.stringify(String(L.name).slice(0, 40))} ${L.value}  after: ${na} rows ${sa} (present in funds ${pa})  before: ${nb} rows ${sb}`);
      }
      if (runSum(i + 1, 1, +L.value) || runSum(i - 1, -1, +L.value)) drop.push(L);
    }
    if (drop.length && ord.length >= 6) {
      const keyOf = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const scale = best.scale > 1 ? best.scale : 1;
      const dropKeys = new Map(); for (const r of drop) dropKeys.set(keyOf(r.name), (+r.value) * scale);
      let removed = 0;
      funds = funds.filter((f) => {
        const v = dropKeys.get(keyOf(f.name));
        if (v === undefined || !near(+f.value, v)) return true;
        removed += +f.value; return false;
      });
      if (removed && assetsEOY) best.ratio = Math.max(0, (best.ratio || 0) - removed / assetsEOY);
      if (TRACE_ROWS && removed) console.error(`[subtotal] dropped ${drop.length} class subtotal(s) worth ${removed}; ratio now ${(best.ratio || 0).toFixed(3)}: ${drop.map((r) => `${String(r.name).slice(0, 30)}=${r.value}`).join(" | ")}`);
    }
  }
  /* v182: APPLY THE ABSORB ARM — see `namedSubtotals` for the rule, its bounds
   * and the measurements behind them. Post-selection, so it cannot change
   * which region wins; `best.ordered` is the winner's rows in FILED ORDER with
   * v181's drops already removed and its retypes already applied, so the same
   * exported function recomputes `absorb` over exactly the published section
   * rather than a second copy of the walk being written here.
   *
   * THE DEDUP IS WHY THIS IS A SUBTRACTION AND NOT A DELETE. `funds` merges
   * same-named rows: CVS Health's `EB Temporary Investment Fund` is
   * $67,221,540 across four filed lines, THREE of them inside the stable value
   * block and one belonging to the company-stock fund. Deleting the merged row
   * would take $13,252,196 of real money off the page; subtracting the absorbed
   * part leaves exactly that, to the dollar. A row is only removed when its
   * merged value matches the absorbed one, and a value is never driven
   * negative. */
  {
    const ord = Array.isArray(best.ordered) ? best.ordered : [];
    const { absorb } = namedSubtotals(ord);
    if (absorb.size) {
      const scale182 = best.scale > 1 ? best.scale : 1;
      const keyOf182 = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const absorbedRows = [];
      let absorbed = 0;
      for (const [i, run] of absorb) {
        /* v183: THE LINE THAT IS SUPPOSED TO STAND FOR THE MONEY MUST ITSELF BE
         * ON THE PAGE. This is the guard v182 shipped without, and it cost a
         * real menu on the first run: I. Rice & Co. (131 participants,
         * $14,975,634) files `Sub-total: Registered Investment Companies
         * $13,861,182` — an ASSET-CLASS total spanning the plan's WHOLE
         * mutual-fund block — and its run is 51 filed rows at 99.48% of the
         * line, so every bound v182 has was satisfied. But that subtotal row is
         * NOT in the published set (the region's own restatement machinery had
         * already removed it, and v181's 38-row parse never showed it either),
         * so absorbing its run deleted $10,701,040 with nothing standing in:
         * 38 rows at ratio 0.986 became 10 at 0.271, confidence lost.
         * THAT IS THE v172/APPLE LOSS AND THE MAIN STREET RADIOLOGY SHAPE
         * ARRIVING FROM THE OTHER SIDE. v181 asks "are the rows it covers in
         * this set?" to decide drop-vs-retype; v183 asks the mirror question,
         * "is the LINE in this set?", to decide absorb-vs-leave-alone. Both are
         * row-set questions, which is why neither can be answered inside
         * `namedSubtotals` — it sees rows, not the published view — and why this
         * one lives here, where `funds` exists.
         * MY OWN FIRST DIAGNOSIS OF THIS LOSS WAS WRONG, and so was the one
         * offered to me: absorb was ruled out because the AFTER-parse rows
         * contain no `subtotal` name. The gate reads `best.ordered`, the
         * pre-dedup leaves, which do. Printing the parser's loop state named
         * the cause in one run; reading the output rows had already excluded
         * the right answer. */
        const sk = keyOf182(ord[i].name), sv = (+ord[i].value || 0) * scale182;
        const line = funds.find((g) => keyOf182(g.name) === sk &&
          Math.abs((+g.value || 0) - sv) <= Math.max(1, sv * 0.005));
        if (!line) {
          if (TRACE_ROWS) console.error(`[subtotal183] REFUSED ${JSON.stringify(String(ord[i].name).slice(0, 44))}=${sv}: the subtotal line is not in the published set, so absorbing its ${run.length} rows would take the money off the page`);
          continue;
        }
        for (const j of run) {
          const r = ord[j], k = keyOf182(r.name), want = (+r.value || 0) * scale182;
          const f = funds.find((g) => keyOf182(g.name) === k && (+g.value || 0) >= want - 1);
          if (!f) continue;
          absorbedRows.push({ name: r.name, type: r.type, value: want });
          absorbed += want;
          if (Math.abs((+f.value || 0) - want) <= Math.max(1, want * 0.005)) f._absorb182 = 1;
          else f.value = (+f.value || 0) - want;
        }
        if (TRACE_ROWS) {
          const s = run.reduce((a, j) => a + (+ord[j].value || 0), 0) * scale182;
          console.error(`[subtotal182] ${JSON.stringify(String(ord[i].name).slice(0, 44))}=${(+ord[i].value || 0) * scale182} absorbs ${run.length} filed rows summing ${s} (${((s / ((+ord[i].value || 1) * scale182)) * 100).toFixed(2)}% of the line)`);
        }
      }
      if (absorbed) {
        funds = funds.filter((f) => !f._absorb182);
        for (const f of funds) delete f._absorb182;
        if (assetsEOY) best.ratio = Math.max(0, (best.ratio || 0) - absorbed / assetsEOY);
        best.absorbed = absorbedRows;
        if (TRACE_ROWS) console.error(`[subtotal182] absorbed ${absorbedRows.length} rows worth ${absorbed}; ${funds.length} rows remain, ratio now ${(best.ratio || 0).toFixed(4)}`);
      }
    }
  }
  /* v220: the allocation-status sub-rows are ONE holding — the employer's
   * stock split by who directs it — so they are published as one row, named
   * from the filing's own labels rather than from a guessed security name. */
  {
    const alloc = funds.filter(allocStatusRow);
    if (alloc.length >= 2) {
      const labels = alloc.map((f) => String(f.name).trim().toLowerCase().replace(/\s+/g, " "));
      funds = funds.filter((f) => !alloc.includes(f));
      funds.push({ name: `Employer stock (${labels.join(", ")})`, type: "Company stock", value: alloc.reduce((a, f) => a + (+f.value || 0), 0), ownType: 1 });
      funds.sort((a, b) => b.value - a.value);
      if (TRACE_ROWS) console.error(`[alloc220] merged ${alloc.length} allocation-status employer-stock rows: ${labels.join(" | ")}`);
    }
  }
  for (const f of funds) if (f.type === "Company stock" && STYLE_COMPANY_STOCK.test(String(f.name || "")) && !isEmployer(f.name)) f.type = "";
  const untypedFlood = funds.filter(untypedSecurity);
  const itemized = funds.filter((f) => (f.type === "Stock" || f.type === "Company stock") &&
    !isEmployer(f.name) && !inheritedMenuRow(f) && !allocStatusRow(f) && !stockFundRow(f));
  if (untypedFlood.length >= 30) for (const f of untypedFlood) if (!itemized.includes(f)) itemized.push(f);
  if (TRACE_ROWS && TRACE_MATCH && !/^\d+$/.test(TRACE_MATCH)) {
    for (const f of itemized) if (String(f.name).includes(TRACE_MATCH)) console.error(`[fold] itemized ${JSON.stringify(String(f.name).slice(0, 60))} type=${f.type || "-"} own=${f.ownType ? 1 : 0} sec=${JSON.stringify(f.sec || "")} untyped=${untypedSecurity(f) ? 1 : 0}`);
  }
  /* v144 TRIED AND WITHDREW a rule folding every row under a brokerage
   * heading whatever its type. U.S. Bancorp's schedule lists `Self-Directed
   * Brokerage Account $214M` as a HOLDING LINE, the section tracker took it
   * for a heading, and the seventeen Vanguard trusts that follow it —
   * $11.07B, 88% of the plan — folded into one "Participant brokerage
   * holdings" row with the ratio untouched and every guard silent. The v100
   * shape exactly. A section label is not evidence about the rows that
   * follow a holding; only a row's own name and type may classify it. */
  let sma = null, smaKind = null, sdbaOut = best.sdba;
  if (itemized.length >= 3) {
    const brokRows = itemized.filter((f) => brokRe.test(f.sec || ""));
    const mgdRows = itemized.filter((f) => !brokRe.test(f.sec || ""));
    const hasAggSdba = funds.some((f) => f.type === "Brokerage window");
    const noSectionInfo = brokRows.length === 0 && !itemized.some((f) => brokRe.test(f.sec || ""));
    const treatAllAsBrok = noSectionInfo && !hasAggSdba && /2R/.test(codes);
    /* v220: a "managed account" of one or two positions is not a sleeve. The
     * fold's own floor is three itemised rows, and a MIXED region reaches it
     * on its brokerage rows alone, so Edison's employer stock (`Common stock -
     * no par value`, $200.6M) was published as "Managed account holdings (1
     * positions)" once its three core funds stopped folding. Below the floor
     * the rows stay as filed. */
    const mgdFold = treatAllAsBrok || mgdRows.length >= 3 ? mgdRows : [];
    const itemSet = new Set(treatAllAsBrok ? itemized : [...brokRows, ...mgdFold]);
    const keep = funds.filter((f) => !itemSet.has(f));
    const buckets = [];
    if (treatAllAsBrok) buckets.push(["Participant brokerage holdings", "Brokerage window", itemized]);
    else {
      if (brokRows.length) buckets.push(["Participant brokerage holdings", "Brokerage window", brokRows]);
      if (mgdFold.length) buckets.push(["Managed account holdings", "Managed account", mgdFold]);
    }
    for (const [label, type, list] of buckets) {
      keep.push({ name: `${label} (${list.length} positions)`, type, value: list.reduce((a, f) => a + f.value, 0) });
      if (type === "Brokerage window") sdbaOut = true;
    }
    funds = keep.sort((a, b) => b.value - a.value);
    sma = itemized.filter((f) => itemSet.has(f)).slice(0, 150).map((f) => ({ name: f.name, type: f.type, value: f.value }));
    smaKind = treatAllAsBrok || (brokRows.length && !mgdFold.length) ? "brokerage"
      : brokRows.length ? "mixed" : "managed";
  }
  /* v182: the rows a subtotal absorbed are still shown, on the securities tab,
   * where the page says they are "held inside separately managed accounts —
   * each account is a single menu choice". That is the filing's own wording:
   * CVS's Description column for the Stable Value Fund reads `Separately
   * Managed Fund`. The fold above wins if it also fired, so a plan never gets
   * two competing detail lists. */
  if (!sma && Array.isArray(best.absorbed) && best.absorbed.length) {
    sma = best.absorbed.slice(0, 150).map((f) => ({ name: f.name, type: f.type, value: f.value }));
    smaKind = "managed";
  }
  for (const f of funds) { delete f.sec; delete f._sl; }

  /* v141: "fbo <person>" IS ONE PARTICIPANT'S ACCOUNT, NOT A MENU OPTION.
   * A self-directed brokerage account is sometimes itemised "fbo Jane Doe
   * (Roth)" — for the benefit of one named participant. Nelnet published two
   * such rows. They are the brokerage window's contents, folded into the
   * same aggregate row the itemised-securities fold produces, and a person's
   * name never becomes a holding. Anchored on a leading "fbo": an insurer's
   * contract "Allianz Life … FBO the Plan" is a plan asset and stays. */
  {
    const fbo = funds.filter((f) => /^f\/?b\/?o\s/i.test(String(f.name || "")));
    if (fbo.length) {
      const sum = fbo.reduce((a, f) => a + (f.value || 0), 0);
      funds = funds.filter((f) => !fbo.includes(f));
      const label = "Participant brokerage holdings";
      const agg = funds.find((f) => f.type === "Brokerage window" && /^Participant brokerage holdings \(\d+ positions\)$/.test(f.name));
      if (agg) { agg.name = `${label} (${+agg.name.match(/\((\d+)/)[1] + fbo.length} positions)`; agg.value += sum; }
      else funds.push({ name: `${label} (${fbo.length} positions)`, type: "Brokerage window", value: sum });
      funds.sort((a, b) => b.value - a.value);
      sdbaOut = true;
    }
  }

  /* v144: the display cap, applied AFTER the folds so a flood of securities
   * collapses into its aggregate row before the largest 120 are chosen. The
   * cut is what remains beyond the cap once the folds have run. */
  let foldCut = null;
  if (uncapped) {
    /* A row from BEYOND the old cap is shown only when it is a pooled
     * product or reads as one; a deep row the shapes did not recognise —
     * Dell's `NAVIENT STUDENT LOAN TRUST 2023`, `GALAXY XXII CLO LTD
     * TSFR3M+124`, ninety of them — stays in the "not shown" tail it was in
     * before, rather than surfacing as a menu option because the fold made
     * room. The fold reveals real funds and buries securities; it never
     * trades one hidden tail for a visible one. */
    const fundish = (f) => !f._deep || /holdings \(\d+ positions\)$/.test(f.name) ||
      (f.type && !SEC_TYPE.test(f.type)) || (FUND_PRODUCT.test(f.name) && !SINGLE_ISSUER.test(f.name) && !DATED_SEC.test(f.name));
    const shown = funds.filter(fundish).sort((a, b) => b.value - a.value);
    const buried = funds.filter((f) => !fundish(f));
    const c1 = cutTail(shown);
    const n = (c1 ? c1.n : 0) + buried.length, v = (c1 ? c1.v : 0) + buried.reduce((a, f) => a + (f.value || 0), 0);
    foldCut = n ? { n, v } : null;
    funds = shown.slice(0, ROW_CAP);
  }
  for (const f of funds) delete f._deep;
  /* v154: an issuer cell repeated on (nearly) every row and ending in a TYPE
   * phrase is the statement's own label, not the firm behind each fund.
   * TIAA's certified schedule prints `College Retirement Equities Fund
   * variable annuities` in the issuer column of EVERY row — Vanguard index
   * funds and Schwab S&P 500 included — and 13,731 rows / ~1,000 403(b)
   * plans / 1.45M ppl rendered `[College Retirement Equities Fund variable
   * annuities] Vanguard Small-Cap Idx Adm`. A house that really runs a whole
   * menu (`[T. Rowe Price] Retirement 2050 Fund`) carries no type word and
   * is untouched; the threshold is 90% of rows sharing one cell. */
  if (funds.length >= 5) {
    const tally = new Map(), tailed = new Map();
    for (const f of funds) if (f.iss) { tally.set(f.iss, (tally.get(f.iss) || 0) + 1); if (f._it) tailed.set(f.iss, (tailed.get(f.iss) || 0) + 1); }
    for (const [cell, n] of tally) {
      /* the cell's type tail was stripped at row creation (`_it`), so judge
       * the tail there: a headless `College Retirement Equities Fund` on 90%
       * of rows is still the statement's label */
      if (n / funds.length >= 0.9 && (ISS_TYPE_TAIL.test(cell) || (tailed.get(cell) || 0) === n)) {
        if (TRACE_ROWS) console.error(`[iss] statement-level issuer cell cleared from ${n} of ${funds.length} rows: ${JSON.stringify(cell)}`);
        for (const f of funds) if (f.iss === cell) delete f.iss;
      }
    }
  }
  for (const f of funds) delete f._it;
  tracePost("after-fold-and-cap");

  // trust-POINTER pages: a member plan's own 4i is often just "Interest in
  // <X> Master Trust $8B" plus a stray row or two (Eaton: + stable value +
  // loans). At 3+ rows and ratio ≈ 1 it sailed through the confidence rule
  // and displayed as a "lineup" — the real menu lives in the trust's own
  // filing. When trust-interest rows dominate a small parse, flag it so it
  // can never be marked confident.
  const trustish = funds.filter(isTrustPointerRow);
  const tSum = trustish.reduce((a, f) => a + f.value, 0);
  const allSum = funds.reduce((a, f) => a + f.value, 0);
  /* v157: the ≤8-row gate let a pointer through whenever a few real rows sat
   * beside it — Caterpillar (60,484 ppl) published `Investments Interest in
   * the Master Trust` at 90% of a nine-row "menu", Cleveland-Cliffs at 97% of
   * thirteen, IBEW Local 25 at 99% of eleven: 5 confident lineups / 70,874
   * ppl on the v155 store. A pointer that is three quarters of the page is a
   * pointer at any length; the real menu is in the trust's own filing. */
  const trustPtr = allSum > 0 && tSum / allSum >= 0.6 && (funds.length <= 8 || tSum / allSum >= 0.75);

  // provider-TOTAL statement pages: "T. Rowe Price $479M / Vanguard $271M /
  // Ariel $12M" is assets-at-custodian, not a menu. Judged at PARSE level,
  // not row level — a v49 row-level drop of bare provider names shifted
  // sums/region scores and killed ~1,300 real menus that carry ONE
  // legitimate provider-aggregate row among their real funds.
  const provAgg = isProviderAgg(funds);

  /* v105: ONE ROW THAT IS NOT A FUND, CARRYING THE WHOLE PLAN.
   *
   * A menu is many holdings. When a single row is 90%+ of the shown sum AND
   * that row is not even fund-shaped, what was parsed is an aggregate or a
   * statement line, not a lineup — and publishing it puts a holding on the
   * page that no participant can own.
   *
   * Comcast is the clearest: its public filing contains NO Schedule H 4i
   * table at all (no "Identity of issue" header anywhere), its money sits in
   * a master trust, and we published a confident 5-row lineup whose top row
   * was "At fair value" at 91% — a dot-leader line lifted off the Statement
   * of Net Assets, on a $19.69B plan. Others in the same shape: United
   * Airlines "Investments Held in the Trust" 96%, Providence and Albertsons
   * and Robert Bosch "Various (includes Registered Investment Companies…)"
   * 100%, Altria "Master Trust" 100%, Alight "CUSIP:" 95%, WVU "b Total
   * mutual funds" 92%.
   *
   * Measured across published lineups: of 373 whose top row is >=90% of the
   * sum, 50 have a top row that is not fund-shaped — $83.9B of plan assets —
   * and the other 323 ($34.8B) are plausible single-holding plans, which this
   * must not touch. So the test is BOTH conditions, never dominance alone.
   * The existing trustPtr rule misses these because it needs trust vocabulary
   * and <=8 rows; "At fair value" is neither.
   *
   * Flagged as `stmt`, which the confidence predicate already refuses, so
   * these become honest gaps with a recorded cause rather than a fabricated
   * menu. */
  const topRow = funds.reduce((a, f) => (f.value > (a ? a.value : -1) ? f : a), null);
  /* v111: the single-dominant-row test also condemns a GENERIC TYPE name.
   * Premier Care's fallback filing published "Mutual Funds" at 99.4% of a
   * $55M plan — a category, not a holding — which NOT_FUND_SHAPED misses
   * ("mutual funds" lives in GENERIC_TYPE_NAME). Product-named single
   * holdings (the 319 honest ones v105 preserved) match neither list. */
  const aggOnly = dominanceIsAggregate(funds).aggOnly;
  /* v110/v111: dominance SPLIT between aggregates evades the single-row
   * test. MetLife's fallback filing reports "Participant directed
   * investments" ($4.12B, 58%) plus "Fully benefit responsive investment
   * contract" ($2.89B, 41%) — together 99.7% of the region, neither alone
   * >=90% — and shipped as a confident lineup of an $8.3B plan.
   *
   * The vocabulary here must be NARROWER than NOT_FUND_SHAPED: its
   * `total\b.*` arm is safe when one row carries 90% alone (that is always
   * a subtotal) but v110 used the full list for the split test and
   * withdrew five honest three-fund Vanguard menus — "Total Stock Market
   * Index", "Total International Stock Index", "Total Bond Market Index"
   * are real funds whose names START with "Total". Only unambiguous
   * accounting-disclosure phrasing counts toward a split. */
  const aggSplit = dominanceIsAggregate(funds).aggSplit;

  // a statement-vocabulary fragment can still WIN when it's the only
  // candidate (the real schedule is scanned or absent) — surface the flag
  // so it can never be marked confident
  return { found: true, thousands: best.scale > 1, sdba: sdbaOut, funds, ratio: best.ratio, ...(best.stmt || provAgg || aggOnly || aggSplit ? { stmt: 1 } : {}), ...(trustPtr ? { trustPtr: 1 } : {}), ...(sma ? { sma, smaKind } : {}), ...(uncapped ? (foldCut && foldCut.n ? { cut: { n: foldCut.n, v: Math.round(foldCut.v) } } : {}) : best.cut && best.cut.n ? { cut: { n: best.cut.n, v: Math.round(best.cut.v * (best.scale > 1 ? best.scale : 1)) } } : {}) };
}

/* The public entry point. Pass 1 is v113 exactly. Pass 2 runs only when pass 1
 * returned found:false — nohead (no title anywhere) or noregion (a title fired,
 * commonly in a table of contents, but nothing under it scored as a table) —
 * and adds the statutory column caption as a region seed. When the retry also
 * finds nothing, pass 1's diagnosis is what gets recorded, so `dx` keeps
 * describing the first pass and the census stays comparable across versions. */
/* PUBLIC RETURN SHAPE IS A CONTRACT. Every exit of this function carries a
 * `funds` ARRAY, empty when nothing was found.
 *
 * The internal passes take shortcuts — `{ found: false, why: "nohead" }` with
 * no `funds` at all — and for a long time that was fine, because every caller
 * checked `.found` first. Then fetch-4i's OCR trigger was rewritten to call
 * `isConfident(parsed)` before `.found`, and `parsed.funds.length` threw a
 * TypeError on precisely the filings whose schedule could not be located:
 * 11,366 of them per run, $548B and 9.68M participants, silently misfiled as
 * download failures for three runs, and the same throw killed the prior-year
 * rescue behind Lowe's 31-fund menu.
 *
 * Guarding the consumer (done) fixes that caller. Guarding the SHAPE here
 * closes the class, so the next caller that reaches for `.funds` before
 * `.found` gets an empty array instead of an exception. Cheap, and it changes
 * nothing observable: `found` still decides, and an empty array fails every
 * length test the same way a missing one was supposed to. */
/* v220: NOTE TEXT AND THE FILING's OWN EIN, dropped from the FINAL row set.
 * HERE, in the wrapper, and not inside `parse4iPass` beside the
 * statement-of-changes drop, because the first placement was measured and
 * flipped winners: `parse4iInner` re-runs the pass with a caption seed when
 * the first pass's SHAPE disappoints, so a drop inside the pass that lowered
 * John Ed Chambers' ratio handed the plan to the retry — which carried the very
 * EIN row (`Plan Sponsor: … EIN: 71-6044543` read as $6,044,543) the drop
 * exists to remove. After selection nothing can change places. Two witnesses,
 * each sized over every published menu first:
 *   - `isNoteFragmentRowName`: a wrapped loan-rate tail (`rates ranging from
 *     3.25% to`, `9.50%, with`), a note sentence quoting money in words, or a
 *     bare statement caption (`Employees`, `Appreciation`).
 *   - the row's VALUE is an EIN this filing prints. `EIN: 23-1483991` reads as
 *     a $1,483,991 row named whatever sits left of it — the sponsor's name,
 *     `E.I.N. 52-`, `Sponsor No.: 74-` — 658 published rows / 642 menus /
 *     1,544,397 readers. Only EINs the filing prints at least TWICE count (its
 *     own and its sponsor's, on every form page), never a provider list's.
 * The ratio loses what was removed, as `collapseDoubleRender` does. */
function dropNoteTextRows(out, text, assetsEOY) {
  if (!out || !out.found || !Array.isArray(out.funds) || !out.funds.length) return;
  const einCount = new Map();
  for (const m of String(text || "").matchAll(/(?<![\d-])(\d{2})\s?[-–]\s?(\d{7})(?![\d])/g)) {
    const k = m[1] + m[2]; einCount.set(k, (einCount.get(k) || 0) + 1);
  }
  const einVals = new Set();
  /* the 7-digit tail only when it is still >= 10,000 once leading zeros go:
   * `13-0000123` must not make every $123 row an EIN */
  for (const [k, n] of einCount) { if (n >= 2) { einVals.add(+k); if (+k.slice(2) >= 10000) einVals.add(+k.slice(2)); } }
  const isEinValue = (f) => {
    const v = Math.round(+f.value || 0);
    return v > 0 && (einVals.has(v) || (out.thousands && v % 1000 === 0 && einVals.has(v / 1000)));
  };
  /* v222: two more NOTE shapes on the same footing — the fair-value note's own
   * label (`isFvNoteLabel`, never its welded-fund union arm) and line 4a's
   * late-loan-repayment checkbox caption (`isLoanRepayCaption`). */
  const keep = out.funds.filter((f) => !isNoteFragmentRowName(f.name) && !isEinValue(f) &&
    !isFvNoteLabel(f.name) && !isLoanRepayCaption(f.name));
  if (keep.length === out.funds.length) return;
  if (TRACE_ROWS) console.error(`[note220] dropped ${out.funds.length - keep.length}: ${out.funds.filter((f) => !keep.includes(f)).map((f) => `${JSON.stringify(String(f.name).slice(0, 40))}=${f.value}`).join(" | ")}`);
  const removed = out.funds.reduce((a, f) => a + (+f.value || 0), 0) - keep.reduce((a, f) => a + (+f.value || 0), 0);
  out.funds = keep;
  if (assetsEOY > 0 && out.ratio) out.ratio = Math.max(0, out.ratio - removed / assetsEOY);
}

export function parse4i(text, assetsEOY, sponsorName = "", codes = "") {
  const out = parse4iInner(text, assetsEOY, sponsorName, codes);
  if (!Array.isArray(out.funds)) return { ...out, funds: [] };
  applyLegend(out, text);
  collapseDoubleRender(out, assetsEOY);
  dropNoteTextRows(out, text, assetsEOY);
  if (out.found && !out.stmt) twinScheduleNames(out.funds, text);
  /* v185: ASK THE DOMINANCE GUARD AGAIN, ABOUT THE ROWS THE READER GETS.
   *
   * `audit-dominant-row` read 1 for the first time since v105, and it is not a
   * new defect and not a regression — it is v184 making an OLD one visible.
   * Cobre Valley Regional Medical Center (578 participants) published
   * `Registered investment companies` TWICE, $7,315,272 each, 49.1% apiece; the
   * v105 guard needs a single row at 90% and neither half reached it, so the
   * lineup was confident. v184's `collapseDoubleRender` then merged the twin
   * into ONE row at 96.6% of a four-row "menu" whose other three rows are the
   * auditor's letterhead — `December`, `Ju",trg Fresno, California t LLf
   * September`, `JWT & Associates, LLP Advisory Assurance Tax … E. Hemdon
   * Avenue, Suite 211, Fresno,`. The dedup moved in front of the AUDIT and the
   * audit started working. It did not move in front of the GUARD, because
   * v184 placed the collapse in this wrapper — deliberately post-selection, so
   * no region could change places — while every arithmetic guard lives inside
   * `parse4iPass`. So the guard is computed on rows that no longer exist.
   *
   * This is the fifth placement decision in this cycle-family settled by the
   * same question: WHERE CAN THE EVIDENCE BE SEEN? A guard about the shape of
   * the published row set can only be evaluated where the published row set is
   * final, and after v184 that is here.
   *
   * STRICTLY ONE-DIRECTIONAL: it can only ADD `stmt`, never clear one, so no
   * plan can be published by this line that was not published before it.
   * Blast radius measured whole-store against the live v184 store, using these
   * same shipped predicates on the stored (post-collapse) rows: **1 plan / 578
   * participants**, and it is Cobre Valley. The `aggSplit` arm and the trust
   * pointer fire on nothing today — a check that prints 0 on a quiet store has
   * not been tested, so both are positive-controlled in the gate. */
  if (out.found && Array.isArray(out.funds) && !out.stmt) {
    const d = dominanceIsAggregate(out.funds);
    if (d.aggOnly || d.aggSplit) out.stmt = 1;
  }
  return out;
}

/* v219: THE SAME SCHEDULE FILED TWICE, ONCE IN FULL. A composite PDF often
 * carries the 4i schedule TWICE: the recordkeeper's generated page, which
 * abbreviates every name to a 30-character field (`INVESCO OPPENHEIMER DISC
 * R6`, `PIMCO INTL BOND USD HDGD INSTL`, `FIDELITY FREEDOM 2050 INSTL`), and the
 * auditor's own schedule, which names the same holdings in full (`Invesco
 * Discovery Fund Class R6`, `PIMCO Foreign Bond Fund (US Dollar-Hedged)
 * Institutional Class`). The region contest keeps ONE and the other's
 * information is thrown away. MasTec (EIN 650829355, 29,836 participants) publishes
 * the abbreviated one, and the reader sees fourteen `FIDELITY FREEDOM 20xx
 * INSTL` rows the ticker matcher reads as the ACTIVE Freedom series, while the
 * audited schedule in the same filing states them as ONE row, `Fidelity
 * Freedom Index Target Date Series` $4,674,035 — which is EXACTLY their sum, so
 * the filing itself says they are the Freedom INDEX funds.
 *
 * WHAT THIS DOES, AND WHAT IT REFUSES TO DO. It never changes a row's `name`,
 * its value, or the row set: the published menu is the one the contest chose,
 * and the filed name stays what the page quotes. It adds EVIDENCE:
 *   - `fullName` — the other schedule's name for the same holding, where it is
 *     the fuller spelling;
 *   - `series`   — the other schedule's single row whose value is the exact
 *     SUM of a group of this schedule's rows sharing their first two words.
 * Both are for identification (ticker resolution), never for display in place
 * of the filed name.
 *
 * THE WITNESS IS ARITHMETIC ACROSS A WHOLE SET, NOT A NAME. A pair is a value
 * match to within $1 (the two renderings round independently: MasTec's
 * BlackRock Total Return is 107,513,900 on one and 107,513,901 on the other),
 * UNIQUE in both directions, and sharing the issuer's first word. And no pair
 * is believed alone: the other region must pair at least 4 rows and cover 60%
 * of this menu between pairs and sums, which is what makes it the same
 * schedule rather than a note table or another plan's holdings that happen to
 * share a figure. A region whose rows mostly match the winner's own rows by
 * name AND value is the winner's own region (or a re-rendering of it) and
 * contributes nothing — so a filing with ONE schedule can never gain a field.
 *
 * "FULLER" IS ONE-DIRECTIONAL: the other name must carry more letters than the
 * filed one and must not be a type label. Where the CONTEST kept the audited
 * schedule and the twin is the abbreviation, nothing is added. A case-only or
 * punctuation-only difference adds nothing either. */
const TWIN_HEAD = /(schedule\s+h.{0,40}line\s*4i|schedule\s+of\s+assets\s*\(held|schedule\s+of\s+assets\s+held|identity of (?:issue|issuer)\b|description of investment)/i;
const TWIN_END = /(line\s*4j|acquired\s+and\s+disposed|signature of)/i;
function twinTokens(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9&]+/g, " ").trim().split(" ").filter(Boolean);
}
function twinKeyName(f) {
  const n = String(f.name || "").trim();
  return f.iss && isGenericTypeName(n) ? String(f.iss).trim() : n;
}
/* the twin's own column debris, measured on a seeded draw of the corpus
 * pairs: a stray lower-case footnote tail (`Mid-Cap Index Fund b b`,
 * `Principal Stable Value Sgnture a`, `… RetOpt nla`), the type column glued
 * on (`… 2030 Registered Investment Company`), and a hyphen the line wrap
 * split (`US Dollar- Hedged`) */
function twinClean(n) {
  let s = String(n).replace(/\s+/g, " ").replace(/([A-Za-z])- ([A-Za-z])/g, "$1-$2").trim();
  s = s.replace(/\s+(?:registered investment compan(?:y|ies)|mutual funds?)$/i, "");
  s = s.replace(/(?:\s+[a-z]{1,3})+$/, "");
  return s.trim();
}
function twinLetters(s) { return (String(s).match(/[A-Za-z]/g) || []).length; }
/* fuller = more letters overall, OR it EXPANDS one of the filed name's
 * abbreviations (`INTERNATL` -> `International`: a filed token absent from the
 * twin that is an in-order letter subsequence of a longer twin token sharing
 * its first letter). Never the reverse direction. */
function twinSubseq(w, a) {
  if (a.length <= w.length || a[0] !== w[0]) return false;
  let k = 0;
  for (const c of a) if (c === w[k]) k++;
  return k === w.length;
}
/* Words a schedule drops or abbreviates freely without naming a different
 * holding: the vehicle-neutral filler and the share-class words. The class
 * itself is NOT carried by `fullName` — a consumer takes the class from the
 * filed name (an auditor's `Vanguard Institutional Index Fund` beside the
 * recordkeeper's `Vanguard Instl Idx Instl Pl Fd` has dropped `Plus`). */
const TWIN_FILLER = new Set(["fd", "fds", "fund", "funds", "cl", "cls", "class", "inst", "instl", "institutional",
  "adm", "admiral", "inv", "investor", "shs", "shrs", "shares", "share", "the", "and", "of", "series", "portfolio",
  "port", "prem", "premier", "premium", "svc", "service", "retail", "plus", "pls", "sel", "select"]);
const TWIN_TRUST = /\b(?:tr|trst|trust|cit|ct|collective|cmngld|commingled)\b/i;
/* how many of the filed name's substantive words the twin accounts for,
 * verbatim or spelled out */
function twinExplain(filed, twin) {
  const ft = twinTokens(filed), at = twinTokens(twin), aset = new Set(at);
  let subst = 0, expl = 0;
  for (const w of ft) {
    if (!/^[a-z]{3,}$/.test(w) || TWIN_FILLER.has(w)) continue;
    subst++;
    if (aset.has(w) || at.some((a) => twinSubseq(w, a))) expl++;
  }
  return { subst, expl, frac: subst ? expl / subst : 1 };
}
function twinFuller(filed, twin) {
  const ft = twinTokens(filed), at = twinTokens(twin), fset = new Set(ft), aset = new Set(at);
  // a different VEHICLE is a different holding as far as a ticker is concerned:
  // `Vanguard Target Rtmt 2045 Tr I` beside the auditor's `Vanguard Target
  // Retirement 2045 Fund` must never lend the trust a mutual fund's name
  if (TWIN_TRUST.test(filed) !== TWIN_TRUST.test(twin)) return false;
  // MORE THAN HALF of the substantive filed words must be accounted for in the
  // twin, verbatim or spelled out. Not all: an auditor renames as well as
  // expands (`INVESCO OPPENHEIMER DISC R6` is `Invesco Discovery Fund Class R6`
  // after the Oppenheimer merger; `PIMCO INTL BOND USD HDGD` is `PIMCO Foreign
  // Bond Fund (US Dollar-Hedged)`). But a truncated twin (`ALLSPRING GOVT
  // MONEY MKT FD` beside `AllSpring Government`, 2 of 4) is not fuller.
  const { subst, expl } = twinExplain(filed, twin);
  if (subst && expl * 2 <= subst) return false;
  // the twin ABBREVIATES something the filed name spells out (`Am Funds EUPAC`
  // against `EuroPacific Grth`): it is not the fuller spelling, whatever its length
  if (at.some((a) => /^[a-z]{3,}$/.test(a) && !fset.has(a) && ft.some((w) => twinSubseq(a, w)))) return false;
  if (twinLetters(twin) > twinLetters(filed)) return true;
  return ft.some((w) => /^[a-z]{2,}$/.test(w) && !aset.has(w) && at.some((a) => twinSubseq(w, a)));
}
export function twinScheduleNames(funds, text) {
  if (!Array.isArray(funds) || funds.length < 4 || !text) return { pairs: 0, series: 0 };
  const lines = String(text).split("\n");
  const starts = [];
  for (let i = 0; i < lines.length; i++) if (TWIN_HEAD.test(lines[i])) starts.push(i);
  if (starts.length < 2 || starts.length > 120) return { pairs: 0, series: 0 };
  const own = new Set(funds.map((f) => `${String(f.name).replace(/\s+/g, " ").trim()}|${Math.round(+f.value || 0)}`));
  const alt = [];
  for (let k = 0; k < starts.length; k++) {
    let end = Math.min(lines.length, k + 1 < starts.length ? starts[k + 1] : starts[k] + 1500);
    for (let i = starts[k] + 3; i < end; i++) if (TWIN_END.test(lines[i])) { end = i; break; }
    if (end - starts[k] < 4) continue;
    let rows;
    try { rows = parseRows(lines.slice(starts[k], end)).funds || []; } catch { continue; }
    rows = rows.filter((r) => (+r.value || 0) >= 100);
    if (!rows.length) continue;
    const mine = rows.filter((r) => own.has(`${String(r.name).replace(/\s+/g, " ").trim()}|${Math.round(+r.value || 0)}`)).length;
    if (mine * 2 >= rows.length) continue;           // the winner's own region
    for (const r of rows) alt.push({ name: twinKeyName(r), value: Math.round(+r.value) });
  }
  if (alt.length < 4) return { pairs: 0, series: 0 };
  const usable = (a) => a.name.length >= 6 && !isGenericTypeName(a.name);
  const used = new Set(), pairOf = new Map();
  for (let i = 0; i < funds.length; i++) {
    const f = funds[i], v = Math.round(+f.value || 0);
    if (v < 100) continue;
    const fn = twinKeyName(f), ft = twinTokens(fn);
    if (!ft.length) continue;
    const hits = [];
    for (let j = 0; j < alt.length; j++) if (Math.abs(alt[j].value - v) <= 1) hits.push(j);
    // the same holding may be printed on two pages of the twin; collapse
    // identical-name hits, then require exactly one
    const byName = new Map(hits.map((j) => [alt[j].name.toLowerCase(), j]));
    if (byName.size !== 1) continue;
    const j = [...byName.values()][0];
    const at = twinTokens(alt[j].name);
    if (!usable(alt[j]) || at[0] !== ft[0]) continue;
    // unique in the other direction too: no other row of THIS menu sits at that value
    if (funds.some((g, q) => q !== i && Math.abs(Math.round(+g.value || 0) - alt[j].value) <= 1)) continue;
    if (used.has(alt[j].name.toLowerCase() + "|" + alt[j].value)) continue;
    used.add(alt[j].name.toLowerCase() + "|" + alt[j].value);
    pairOf.set(i, alt[j]);
  }
  // series: an unpaired twin row equal to the sum of ALL unpaired rows of
  // this menu that share its first two words
  const groups = new Map();
  funds.forEach((f, i) => {
    if (pairOf.has(i)) return;
    const t = twinTokens(twinKeyName(f));
    if (t.length < 3) return;
    const key = t[0] + " " + t[1];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  });
  const seriesOf = new Map();
  for (const a of alt) {
    if (used.has(a.name.toLowerCase() + "|" + a.value) || !usable(a)) continue;
    const t = twinTokens(a.name);
    if (t.length < 3) continue;
    const g = groups.get(t[0] + " " + t[1]);
    if (!g || g.length < 3 || g.some((i) => seriesOf.has(i))) continue;
    const sum = g.reduce((s, i) => s + Math.round(+funds[i].value || 0), 0);
    if (Math.abs(sum - a.value) > g.length) continue;
    for (const i of g) seriesOf.set(i, a.name);
  }
  const covered = pairOf.size + seriesOf.size;
  if (pairOf.size < 4 || covered < 0.6 * funds.length) return { pairs: 0, series: 0 };
  let pairs = 0, series = 0;
  for (const [i, a0] of pairOf) {
    const f = funds[i], fn = twinKeyName(f);
    const a = { ...a0, name: twinClean(a0.name) };
    if (a.name.length < 6) continue;
    if (twinTokens(fn).join(" ") === twinTokens(a.name).join(" ")) continue;
    if (!twinFuller(fn, a.name)) continue;
    /* THE VALUE POINTS AT ONE ROW AND THE NAME AT ANOTHER: refuse. Transamerica
     * plans file `American Fds Fdamental Invs Ret Opt` at $517,549 where the
     * auditor's schedule puts $517,549 on `American Funds Europacific Growth
     * Ret Opt` — one of the two schedules has its value column shifted, and
     * the twin's name explains a DIFFERENT row of this menu better than the
     * one its value landed on. A value match is the witness only where the
     * name does not contradict it. */
    const mine = twinExplain(fn, a.name).frac;
    if (funds.some((g, q) => q !== i && twinExplain(twinKeyName(g), a.name).frac > mine)) continue;
    f.fullName = a.name; pairs++;
  }
  for (const [i, nm] of seriesOf) { funds[i].series = nm.replace(/\s+/g, " ").trim(); series++; }
  return { pairs, series };
}

/* v140: THE SCHEDULE NAMES ITS HOLDINGS BY CODE AND DEFINES THE CODES IN A
 * LEGEND. Empower's (Great-West's) 4i template prints one column headed
 * "INVESTMENT OPTION" holding an internal code — `1VTIVX`, `1JPB40C`,
 * `1P0139A`: a leading "1" and, usually, the fund's ticker — beside the
 * cost and value columns, and then a LEGEND block after the table:
 *
 *   LEGEND
 *     INVESTMENT OPTION:
 *        1VTIVX   Vanguard Target Retirement 2045 Inv     1VFIFX   Vanguard Target Retirement 2050 Inv
 *
 * The rows parsed, the codes were published as the holding names, and the
 * ticker lookup resolved none of them: 742 plans / 709,129 participants /
 * 14,802 rows on the v139 store (619 of the plans Empower's), every fee cell
 * blank, every reader shown "1VFIAX" for the Vanguard 500 fund. The legend is
 * the filing's own statement of what each code means, so a row whose name IS
 * a legend code takes the legend's name; the code is kept on the row for
 * provenance. Codes read by OCR as "I…" (2,958 rows) match only when the
 * legend was read the same way, which is the honest outcome — no guessing at
 * a code the filing did not define. Two-column legends are split on a run of
 * three or more spaces before the next code. */
/* v220: a hyphen is a code character too — Graco's employer stock is
 * `1ER-GGG` in both the coded table and its legend, and a code the legend
 * names but this pattern refuses publishes as the bare code. */
const LEGEND_CODE = /^[1I][A-Z0-9](?:[A-Z0-9]|-(?=[A-Z0-9])){3,7}$/;
function legendMap(text) {
  const at = text.search(/^[ \t]*LEGEND[ \t]*$/m);
  if (at < 0) return null;
  const map = new Map();
  const C = "[1I][A-Z0-9](?:[A-Z0-9]|-(?=[A-Z0-9])){3,7}";
  const pair = new RegExp(`(?:^|\\s{2,})(${C})\\s{2,}(\\S(?:.*?\\S)?)(?=\\s{3,}${C}\\s{2,}|\\s*$)`, "g");
  const lead = new RegExp(`^\\s*(?:${C})\\s{2,}\\S`);
  for (const line of text.slice(at).split("\n")) {
    if (!lead.test(line)) continue;
    let m;
    pair.lastIndex = 0;
    while ((m = pair.exec(line))) {
      const name = m[2].replace(/\s+/g, " ").trim();
      if (name.length >= 4 && /[a-z]/i.test(name) && !map.has(m[1])) map.set(m[1], name);
    }
  }
  return map.size ? map : null;
}
function applyLegend(out, text) {
  if (!out.found || !out.funds.length) return;
  if (!out.funds.some((f) => LEGEND_CODE.test(String(f.name || "").trim()))) return;
  const map = legendMap(text);
  for (const f of out.funds) {
    const k = String(f.name || "").trim();
    const nm = map && map.get(k);
    if (nm) { f.code = k; f.name = nm; continue; }
    /* v143: NO LEGEND IN THE PUBLIC COPY, BUT THE CODE IS A TICKER. On the
     * v140 store 249 plans still published Empower codes: their filings carry
     * the coded table and no LEGEND page at all (or OCR read the "1" as "I"
     * and the legend the other way). Empower's code is the fund's ticker with
     * a leading "1", and the SEC's class index (sec-funds.json, generated
     * from the Commission's own series/class file) names 29k tickers. A
     * five-letter mutual-fund ticker the index knows is an identification,
     * not a guess: 2,166 rows / 261 plans / 270,296 participants measured
     * (IRAFEX -> AMCAP Fund Class R-4). Anything else stays a code. */
    const t = k.match(/^[1I]([A-Z]{4}X)$/);
    const hit = t && secTickerName(t[1]);
    if (hit) { f.code = k; f.name = hit; f.tk = t[1]; }
  }
}

/* v184: THE SECOND RENDERING, COLLAPSED WHERE ITS COLLISION CAN FINALLY BE
 * SEEN — WHICH IS AFTER THE LEGEND HAS NAMED THE CODES.
 *
 * Three duplicate classes were each recorded separately as "too small alone,
 * fold in when the dedup is next opened". They are one stage's work, and the
 * stage is not the one they were filed under.
 *
 * WHY NOT parseRows' DEDUP, which already has this rule. Its key is the row's
 * name and it runs on the region's rows, and it fires correctly there: same
 * name + same value is one holding rendered twice (the comment on that line
 * says so). It cannot see the collision that matters here, because the
 * collision DOES NOT EXIST YET. Huron, Inc. (346 ppl) files its schedule
 * twice — once ALL-CAPS as `FIDELITY 500 INDEX`, once as Empower's code
 * `1FXAIX` — and at dedup time those are two different names. `applyLegend`
 * then renames the code to the legend's own `Fidelity 500 Index`, and two
 * byte-identical rows at $49,279 are published. Measured before writing a
 * line of this: **40 of 40 same-name-same-value groups in the store carry a
 * legend code on a member**, so the legend rename is not a contributing cause,
 * it is the whole cause. That is why this runs in `parse4i`, immediately after
 * `applyLegend` and on its output — the third placement decision in this
 * cycle-family settled by the same question the v174 / v180 / v183 comments
 * ask: WHERE CAN THE EVIDENCE BE SEEN?
 *
 * WHY IT DOES NOT RE-SCORE. The rows are removed from the winner after the
 * region contest is over, so no candidate can change places and no plan can
 * gain a lineup from this. `ratio` is reduced by exactly what was removed,
 * which is the honest arithmetic and the reason the fix is visible at all:
 * Printpack, Inc. (3,422 ppl) goes 0.537 -> 0.520 and Graham Group 0.756 ->
 * 0.616. Removing a double count from an UNDER-covered plan makes it cover
 * less, `rows-dropped.txt` will raise both as WARN, and that is the check
 * working rather than a regression.
 *
 * WHY EVERY RATIO GUARD WE OWN IS BLIND TO THIS, which is the transferable
 * part. Printpack's double count sits at ratio 0.54 and Allete's at 0.97.
 * Neither pushes the published sum above the plan's assets, so
 * `audit-overshoot` (>=1.15), `audit-dominant-row` (>=90%) and the confidence
 * band (0.45-1.6) all pass them. Every fabrication class on this record until
 * now was FOUND because it moved a ratio; these hide by being small inside
 * plans that publish too little, so this fix cannot be validated by watching
 * `overshoot` and has to be checked per plan by name.
 *
 * THE GOVERNING NEGATIVE CONTROL IS v174's OWN, AND IT IS ABSOLUTE. Western
 * Ecosystems (524 ppl) publishes `Putnam Stable Value Fund` $14,679 beside
 * `PUTNAM STABLE VALUE FUND (15)` $14,678 — two REAL rows a dollar apart, and
 * collapsing them invents a $29,357 holding. A NAME MATCH IS NEVER SUFFICIENT;
 * the relationship between the two VALUES is what separates a double count
 * from a real pair. 141 groups / 47 plans across the store are that legitimate
 * shape and none of them may move. Huron carries both shapes in ONE filing and
 * is the control worth keeping: its `T. ROWE PRICE LARGE CAP GROWTH I` $33,068
 * and `T. Rowe Price Large Cap Growth I` $33,067 are a dollar apart and stay,
 * while the $49,279 pair goes.
 *
 * ARM A — same dedup key, IDENTICAL value, and the group is legend-made.
 * The refusal is the measured part, not the rule. Applied WITHOUT the legend
 * restriction the arm also fires on Local 360 (2,418 ppl), whose filing prints
 * a 40-character truncated column in which FOUR distinct LifePath vintages all
 * read `TA BACKROCK LIFEPATH MUTUAL FUND` and three of them hold $54 each.
 * Collapsing those merges three different funds — the v100/Amgen fabrication
 * built by a fix written to remove fabrications, exactly v179's mistake. So
 * the arm keeps the row the filing NAMED and drops the legend twin, and where
 * no legend code is present it does nothing: the region dedup already had its
 * chance on those names, and re-running its rule on a population it was not
 * written for is a new judgement that Local 360 shows to be wrong.
 * The one extension is the parser's own: where EVERY member is coded, the
 * codes may differ only by their leading character, because `LEGEND_CODE`
 * and the ticker arm above both already read `1` and `I` as the same glyph.
 * Printpack files `1VBTLX` and `IVBTLX` for one $8,070,681 Vanguard holding;
 * Dg3 files `1VGSLX` and `IVGSLX`. Two codes differing anywhere else are two
 * holdings and are refused — which is what keeps Dg3's `IVFIFX` $771,799 and
 * `1VFIFX` $771,199 (one fund, one code, $600 apart) as two rows.
 * The dropped row's `tk` moves to the survivor when the survivor lacks one, so
 * removing a row never removes an identification the filing supplied.
 *
 * ARM B — the same holding at two SCALES, and it is ONE PLAN, treated as one.
 * ALLETE, Inc. (2,230 ppl) prints its schedule once in dollars and once in
 * thousands: `Fidelity 500 Index` $100,610,290 beside `FIDELITY 500 INDEX`
 * $100,610, eighteen pairs, $406,437 of thousands-copies counted a second
 * time. NO UNITS RULE IS BEING GENERALISED FROM IT. The whole store was
 * scanned for same-key pairs anywhere between 900x and 1100x apart and the
 * answer is EIGHTEEN MEMBERS, ALL OF THEM ALLETE — so the band is bounded by
 * measurement, and the >=3-pairs gate on top means a single coincidental
 * thousand-fold pair in some other plan can never fire this. A thousands
 * rendition is a SET, not a row.
 *
 * ARM C — the twin that carries its own value in its name. Radiology
 * Consultants of Little Rock (154 ppl) files the John Hancock schedule twice,
 * the second copy gluing the value column onto the name: `CORE BOND FUND
 * 443011` beside `Core Bond Fund`, both $443,011. Cobre Valley (578 ppl) has
 * `Registered investment companies $ 14,630,544` beside `Registered investment
 * companies`. The test is exact and self-validating — with punctuation and
 * spacing removed the longer name must be the shorter one followed by THIS
 * ROW'S OWN VALUE, digit for digit — so two distinct funds cannot satisfy it
 * by accident the way a name-similarity test allows. It catches 6 of the ~12
 * twins in Radiology's filing and deliberately leaves the rest: the others
 * differ in more than the glue, and guessing at them is the v174 hazard.
 *
 * Whole-store outcome, named plan by plan before the bump: 15 plans / 15,083
 * participants / $55,349,733 of doubly counted money. */
const DR_KEY = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const DR_TIGHT = (n) => String(n).toLowerCase().replace(/[^a-z0-9]/g, "");
/* `1` and `I` are one glyph to this template's OCR — the same reading
 * `LEGEND_CODE` and the ticker arm above are already built on. */
const DR_CODE = (c) => String(c).replace(/^[1I]/, "#");

function collapseDoubleRender(out, assetsEOY) {
  if (!out.found || !Array.isArray(out.funds) || out.funds.length < 2) return;
  const rows = out.funds.filter((f) => f && f.value);
  const drop = new Set();

  const byKey = new Map();
  for (const r of rows) {
    const k = DR_KEY(r.name);
    if (!k) continue;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(r);
  }

  // ARM A — identical value under one key, the collision the legend created
  for (const rs of byKey.values()) {
    if (rs.length < 2) continue;
    const byVal = new Map();
    for (const r of rs) {
      if (!byVal.has(r.value)) byVal.set(r.value, []);
      byVal.get(r.value).push(r);
    }
    for (const g of byVal.values()) {
      if (g.length < 2) continue;
      const named = g.filter((r) => !r.code), coded = g.filter((r) => r.code);
      let keep = null;
      if (named.length === 1 && coded.length === g.length - 1) keep = named[0];
      else if (!named.length && new Set(coded.map((r) => DR_CODE(r.code))).size === 1) keep = g[0];
      if (!keep) continue;                       // no legend twin: not ours to merge
      for (const r of g) {
        if (r === keep) continue;
        if (!keep.tk && r.tk) keep.tk = r.tk;    // the row goes, its identification stays
        drop.add(r);
      }
    }
  }

  // ARM B — a whole rendition printed in thousands beside the dollar one
  const scaled = [];
  for (const rs of byKey.values()) {
    if (rs.length !== 2) continue;
    const [hi, lo] = rs[0].value >= rs[1].value ? [rs[0], rs[1]] : [rs[1], rs[0]];
    if (!lo.value) continue;
    const f = hi.value / lo.value;
    if (f >= 990 && f <= 1010) scaled.push(lo);
  }
  if (scaled.length >= 3) for (const r of scaled) drop.add(r);

  // ARM C — the twin whose name carries this row's own value
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i], b = rows[j];
      if (a.value !== b.value) continue;
      const [s, l] = DR_TIGHT(a.name).length <= DR_TIGHT(b.name).length ? [a, b] : [b, a];
      if (DR_TIGHT(l.name) !== DR_TIGHT(s.name) + String(Math.round(a.value))) continue;
      drop.add(l);
    }
  }

  /* ARM D (v220) — a CODE-PAGE menu carrying a stray row of the named
   * rendition at the identical dollar value. v220 lets a page the LEGEND
   * names win, and the region it wins with can begin a line or two inside the
   * named schedule: Maui Oil published `Stable Value Fund E` beside the
   * legend's `Galliard Stable Return Fund E`, both $842,941. Only where the
   * menu is overwhelmingly legend-made, and only a named row with no code of
   * its own whose exact value a coded row already carries. */
  {
    const coded = rows.filter((r) => r.code);
    if (coded.length >= 5 && coded.length / rows.length >= 0.8) {
      const vals = new Set(coded.filter((r) => !drop.has(r)).map((r) => r.value));
      for (const r of rows) if (!r.code && !drop.has(r) && r.value >= 1000 && vals.has(r.value)) drop.add(r);
    }
  }

  /* ARM E (v220) — the same, printed IN THOUSANDS: Stifel Financial's
   * region holds its legend page in cents AND its named 4i in thousands, and
   * once the legend codes stopped being dropped as residue the region read
   * 53 rows — 27 real, 26 of them the named twins at 1/1000th. A named row
   * whose value is a coded row's value / 1000 (to the rounding) is that
   * twin; three such pairs make the rendition, never one. */
  {
    const coded = rows.filter((r) => r.code && !drop.has(r));
    if (coded.length >= 3) {
      const twins = [];
      const used = new Set();
      for (const r of rows) {
        if (r.code || drop.has(r)) continue;
        const c = coded.find((x) => !used.has(x) && Math.abs(x.value / 1000 - r.value) <= 1);
        if (c) { used.add(c); twins.push(r); }
      }
      if (twins.length >= 3) {
        for (const r of twins) drop.add(r);
        /* with the rendition established, its leftovers go too: a contract-
         * value twin of a fair-value coded row (within 2%), or a thousands
         * row equal to two coded rows summed (`Self-Directed Brokerage
         * Account` 20,621 = Empower SDB + SDB Roth) */
        for (const r of rows) {
          if (r.code || drop.has(r)) continue;
          const v = r.value * 1000;
          const one = coded.some((x) => Math.abs(x.value - v) <= 0.02 * x.value);
          const two = !one && coded.some((x, i) => coded.some((y, j) => j > i && Math.abs(x.value + y.value - v) <= Math.max(1000, 0.001 * v)));
          if (one || two) drop.add(r);
        }
      }
    }
  }

  if (!drop.size) return;
  const removed = [...drop].reduce((t, r) => t + r.value, 0);
  out.funds = out.funds.filter((f) => !drop.has(f));
  /* the removed value was counted in `totalValue`, so the ratio the caller
   * judges confidence on must lose it too — otherwise a plan keeps the
   * double count's arithmetic while losing its row, which is the worst of
   * both readings */
  if (assetsEOY > 0 && out.ratio) out.ratio = Math.max(0, out.ratio - removed / assetsEOY);
}

let SEC_BY_TICKER = null;
function secTickerName(tk) {
  if (SEC_BY_TICKER === null) {
    SEC_BY_TICKER = new Map();
    try {
      const p = join(dirname(fileURLToPath(import.meta.url)), "..", "sec-funds.json");
      if (existsSync(p)) {
        for (const [name, ticker, , cls] of JSON.parse(readFileSync(p, "utf8")).funds) {
          if (!ticker || SEC_BY_TICKER.has(ticker)) continue;
          const series = String(name).split(" :: ").pop().trim();
          const c = String(cls || "").trim();
          SEC_BY_TICKER.set(ticker, c && !new RegExp(c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(series) ? `${series} ${c}` : series);
        }
      }
    } catch { /* an unreadable index names nothing; codes stay codes */ }
  }
  return SEC_BY_TICKER.get(tk) || null;
}

function parse4iInner(text, assetsEOY, sponsorName = "", codes = "") {
  const first = parse4iPass(text, assetsEOY, sponsorName, codes, false);
  if (first.found) {
    /* v115: BAND-HI also gets the retry. A region whose holdings sum at or
     * above 1.6x the plan's assets is never published — it fails the
     * confidence band — so retrying it cannot withdraw anything; the only
     * possible outcome is a lineup where there was none. The mechanism the
     * retry fixes is specific: the statutory TITLE sits above a fair-value
     * note, and the region seeded from it swallows the note's own totals
     * alongside the real table. The COLUMN CAPTION sits at the top of the
     * table itself, so a caption-seeded candidate excludes the note and
     * competes on its own merits.
     *
     * The retry's result is accepted ONLY if it is confident by the exact
     * production predicate; anything less and the first pass's diagnosis is
     * kept untouched, so `dx` keeps meaning what it meant and the census
     * stays comparable. Measured on a RANDOM 40-plan draw from the 212 live
     * band-hi plans: 9 recovered, every one of their 315 published values
     * present verbatim in its own filing, zero generic-named rows. */
    /* v157 part 3: ...and so does ANY unpublishable first pass, statements
     * included. Frx Management (201 ppl, OCR text): a 4-row junk region at
     * 2.196 and a 2-row `Mutual funds` statement at 1.708 tie to the fourth
     * decimal; when the junk region won, this retry ran and the caption pass
     * found the 12-row LifePath menu at 0.894; when v156's tie-break let the
     * statement win, `!first.stmt` skipped the retry and the plan published
     * nothing. Which junk wins a dead heat must not decide whether the real
     * menu is looked for. Same acceptance rule: only a publishable shape
     * replaces the first pass, so nothing can be withdrawn by it. */
    if (!publishableShape(first) && !first.trustPtr) {
      const r = parse4iPass(text, assetsEOY, sponsorName, codes, true);
      if (publishableShape(r)) return r;
    }
    /* v135: a promoted ONE-ROW trust pointer must not cost the caption pass.
     * Before v135 a filing whose only region was that single row returned
     * `found:false` and the caption pass ran; now pass 1 finds something, and
     * without this the retry would be skipped and a real menu sitting under a
     * bare column caption would be lost. Accepted only if it is publishable by
     * the production shape, exactly like the band-hi retry above. */
    if (first.trustPtr && first.funds.length === 1) {
      const r = parse4iPass(text, assetsEOY, sponsorName, codes, true);
      if (publishableShape(r)) return r;
    }
    return first;
  }
  const retry = parse4iPass(text, assetsEOY, sponsorName, codes, true);
  if (retry.found) return retry;
  // "consolidated" is a fact about the DOCUMENT, not about which seed fired,
  // so it outranks pass 1's nohead/noregion as the recorded cause.
  return retry.why === "consolidated" ? retry : first;
}

/* ---- plan-feature extraction from the filing's audit notes ---------------- */

/* The "Notes to Financial Statements — Description of the Plan" section of
 * the audited statements (attached to every 100+ participant filing) spells
 * out the match formula, vesting schedule, Roth/after-tax options, and
 * auto-enrollment in prose. Extract what's stated; stay silent otherwise. */
/* ---- v96: a vesting schedule the filing has already replaced ----------------
 * Found 2026-09-01 by diffing labels after run #186 and then reading the
 * filing rather than the stored quote. Plan 20251006163156NAL0004018177001
 * shipped as "Graded schedule" and vests IMMEDIATELY. Its note prints a
 * 20/40/60/80/100 table introduced as the schedule "through the year ended
 * December 31, 2023", and then says:
 *
 *   "Effective January 1, 2024, matching contributions and non-elective
 *    Employer contributions are 100 percent vested at all times."
 *
 * Every table reader read the table and none read the sentence retiring it.
 * v86/v87 already guard superseded PROSE, but only in the "Prior to <date>"
 * shape and only on the cliff and immediate paths.
 *
 * This is a property of the NOTE, not of any one reader, so per the rule
 * earned in v84/v86 it is applied once, after every vesting reader has run,
 * and corrects whichever label they produced.
 *
 * Three conditions, all required, because each one alone is common and
 * harmless:
 *   1. the schedule is explicitly confined to a PAST period;
 *   2. a DATED replacement asserts full vesting;
 *   3. that replacement covers EMPLOYER money — "effective January 1 2024
 *      participants are 100% vested in their elective deferrals" is always
 *      true and supersedes nothing.
 * Plus: the replacement must already be in force for the year the document
 * reports, so a subsequent-event note in an earlier filing cannot rewrite
 * that year's actual schedule. */
const V96_MONTH = "(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)";
const V96_SCOPE = new RegExp(
  "(?:through|thru)\\s+the\\s+(?:year|plan\\s+year|period)\\s+ended\\b"
  + "|for\\s+plan\\s+years\\s+(?:beginning\\s+)?(?:prior\\s+to|before)\\b"
  + "|(?:applicable|in\\s+effect)\\s+(?:for|through)\\s+(?:plan\\s+)?years?\\s+(?:prior|ended|ending)\\b", "i");
const V96_REPLACEMENT = new RegExp(
  "effective\\s+(?:as\\s+of\\s+)?" + V96_MONTH + "\\s+\\d{1,2},?\\s+(20\\d\\d)"
  + "[^.]{0,240}?(?:100\\s*(?:percent|%)|fully)\\s*vested", "i");

// the document's own reporting year: the latest year stated in a full date
function v96ReportYear(t) {
  let y = 0;
  for (const m of t.matchAll(new RegExp(V96_MONTH + "\\s+\\d{1,2},?\\s+(20\\d\\d)", "gi")))
    if (+m[1] > y && +m[1] <= 2030) y = +m[1];
  return y || null;
}

function supersededSchedule(t) {
  if (!V96_SCOPE.test(t)) return null;
  const rm = V96_REPLACEMENT.exec(t);
  if (!rm) return null;
  const win = t.slice(rm.index, rm.index + 320);
  if (!/matching|employer|company|non.?elective|profit.?sharing|safe.?harbor/i.test(win)) return null;
  const ry = v96ReportYear(t);
  if (ry && +rm[1] > ry) return null;

  /* v97: THE REPLACEMENT MUST COVER THE MONEY THAT CARRIES THE SCHEDULE.
   *
   * Caught by the label diff on run #188 before it was mirrored. Plan
   * 20260707164235NAL0032859234001 says:
   *
   *   "Participants become 100 percent vested in the discretionary MATCH
   *    company contributions and the nonelective discretionary company
   *    contributions after three years of service. … Effective January 1,
   *    2026, the Plan was amended and participants are immediately 100
   *    percent vested in NONELECTIVE DISCRETIONARY company contributions."
   *
   * The amendment freed one money type. The discretionary match still has a
   * three-year cliff, and v96 relabelled the plan "Immediate" — telling a
   * participant their match is theirs today when it is not. Wrong is worse
   * than blank here, as v83 already recorded.
   *
   * So: if any OTHER sentence still puts employer money behind a service
   * condition, and that sentence is NOT itself scoped to a past period, the
   * schedule has not been replaced — only part of it has. Sentences scoped to
   * a prior period are exempt, which is what keeps the genuine case working:
   * 20250923152523NAL0006535681001 confines its three-year rule to
   * "contributions made … for plan years prior to January 1, 2010" while
   * every ongoing money type vests immediately. */
  const EMPLOYER = /matching|employer|company|non.?elective|profit.?sharing|discretionary/i;
  const SERVICE = /\b(?:after|once|upon|following)\b[^.]{0,60}?\b(?:\w+|\d+)\s+years?\s+of\s+(?:vesting |credited |continuous )?service|\byears? of (?:vesting |credited |continuous )?service has been completed/i;
  const PAST_SCOPE = /\b(?:for|to)\s+plan\s+years?\s+(?:beginning\s+)?(?:prior\s+to|before)\b|\b(?:through|thru)\s+the\s+(?:year|plan\s+year|period)\s+ended\b|\bmade\s+(?:to\s+the\s+plan\s+)?for\s+plan\s+years\s+prior\b/i;
  const repSentence = win.split(/(?<=\.)\s/)[0] || win;
  for (const sent of t.split(/(?<=\.)\s+/)) {
    if (sent === repSentence) continue;
    if (!EMPLOYER.test(sent) || !SERVICE.test(sent)) continue;
    if (PAST_SCOPE.test(sent)) continue;          // a retired cohort, not the current rule
    return null;                                   // part of the schedule survives
  }
  return { effective: +rm[1], text: repSentence.trim() };
}

const FROZEN_CONDITIONAL = /\b(?:in the event|if the (?:plan|company|employer|sponsor)\b|should the (?:plan|company|employer)\b|were the plan\b|reserves the right|although it has not expressed|may (?:be |elect to )?(?:freeze|terminate))/i;
const FROZEN_ARTICLES = new Set(["the", "this", "a", "an", "its", "such", "and", "that", "said"]);
/** The proper name qualifying the plan that froze, or null when it is "the Plan". */
export function frozenSubjectName(text, sponsorName = "") {
  const t = String(text || "").replace(/\s+/g, " ");
  const sponsorWords = new Set(String(sponsorName || "").toUpperCase().replace(/[^A-Z0-9 ]/g, " ")
    .split(/\s+/).filter((w) => w.length > 3));
  const re = /((?:[A-Za-z0-9&.'\u2019()-]+\s+){0,5})((?:401\(?k\)?|403\(?b\)?|Retirement|Savings|Pension|Thrift)?\s*[Pp]lan)\s+(?:was|were|has been|have been|is|are)\s+(?:frozen|terminated)/g;
  let m, best = null;
  while ((m = re.exec(t))) {
    const pre = m[1].trim().split(/\s+/).filter(Boolean);
    const names = [];
    for (let i = pre.length - 1; i >= 0; i--) {
      const w = pre[i];
      if (FROZEN_ARTICLES.has(w.toLowerCase())) break;
      if (!/^[A-Z0-9]/.test(w)) break;
      names.unshift(w);
    }
    const proper = names.filter((w) => /^[A-Z][a-z]|^[A-Z]{2,}/.test(w) && !sponsorWords.has(w.toUpperCase()));
    if (proper.length) best = proper.join(" ");
    else return null;
  }
  return best;
}
export function frozenClaimIsAboutThisPlan(text, sponsorName = "") {
  const t = String(text || "");
  if (!t.trim()) return true;
  if (FROZEN_CONDITIONAL.test(t)) return false;
  return frozenSubjectName(t, sponsorName) === null;
}

/* v198 — the two match-formula shapes the chain in extractPlanFeatures misses,
 * kept in one function so the REFUSAL below is scoped to them BY CONSTRUCTION
 * and can never withdraw a formula an existing arm already produces.
 *
 *   (a) "match" BEFORE the pair, blocked today only by a possessive or
 *       qualifier between "of" and "first"  — Michelin 19,906 ppl,
 *       "...equal to 100% of each participant's first 3%"
 *   (b) "match" AFTER the pair, which every existing arm misses because they
 *       all anchor on "match" first — PSEG, "...50% of each Participant's
 *       first 8% ... as its matching contribution"
 *
 * A RANGE OR A CAP IS NOT A FLAT RATE, and this is the whole reason the arms
 * are not simply widened in place. Measured: 7 plans / 70,794 participants
 * state one, and publishing the captured number would OVERSTATE what the filing
 * says — BAE Systems (58,830 ppl) "contributes BETWEEN 50% AND 100% of the
 * first 6%", TRC "a basic match of UP TO 50% of each participant's first 6%".
 * The window is the 40 characters immediately before the RATE, not before the
 * whole match: arm (a) starts at "match...", which can sit far to the left, and
 * testing from there let TRC through on the first attempt. */
const MF_RATE = String.raw`(\d{1,3}(?:\.\d+)?|one hundred|seventy[- ]five|twenty[- ]five|fifty|forty|thirty|twenty) ?(?:percent|%)`;
const MF_POSS = String.raw`(?:the |each |a |an )?(?:[A-Za-z’'()]+ ){0,3}`;
const MF_CAP = String.raw`(\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%)`;
const MF_A = new RegExp(`match(?:ing|ed)?[^.]{0,160}?${MF_RATE} (?:of|on) ${MF_POSS}first ${MF_CAP}`, "i");
const MF_B = new RegExp(`${MF_RATE} of ${MF_POSS}first ${MF_CAP}[^.]{0,160}?match`, "i");
const MF_RANGE = /(?:between\s+\d{1,3}(?:\.\d+)?\s*(?:percent|%)?\s*and\s*|up to\s+(?:a\s+)?)$/i;
export function mfWidened(t) {
  const m = t.match(MF_A) || t.match(MF_B);
  if (!m) return null;
  const rateAt = t.indexOf(m[1], m.index);
  if (rateAt > 0 && MF_RANGE.test(t.slice(Math.max(0, rateAt - 40), rateAt))) return null;
  return m;
}

/* v199 — A MIXED FRACTION IS ONE NUMBER AND THE GENERIC ARMS READ ITS
 * DENOMINATOR AS THE RATE. CBRE Services (55,809 participants) files
 *   "The Company matches its employee's contributions up to 66-2/3% of the
 *    first 6% of the employee's annual compensation"
 * and the page publishes "3% of the first 6% of pay", because "3%" is exactly
 * what sits at the end of "66-2/3%". Daimler Truck North America (8,508) files
 * "66 2/3%" and lands the same way. The published promise is a twentieth of
 * the real one.
 *
 * This is a NOTATION defect, not an inference, and the arm is FIRST in the
 * chain because it is the most SPECIFIC shape — a general arm placed ahead of
 * it keeps winning with the wrong number, which is how this got shipped. */
const MF_FRAC_A = new RegExp(`match(?:es|ing|ed)?[^.]{0,120}?(\\d{1,3})[- ](\\d)/(\\d) ?(?:percent|%) (?:of|on) (?:the )?first (\\d{1,2}(?:\\.\\d+)?) ?(?:percent|%)`, "i");
const MF_FRAC_B = new RegExp(`match(?:es|ing|ed)?[^.]{0,120}?(\\d{1,3})[- ](\\d)/(\\d) ?(?:percent|%)[^.]{0,80}?(?:up to|not to exceed|not exceeding|to a maximum of)(?: an?| the first| the)? (\\d{1,2}(?:\\.\\d+)?) ?(?:percent|%)`, "i");
export function mfMixedFraction(t) {
  const m = t.match(MF_FRAC_A) || t.match(MF_FRAC_B);
  if (!m) return null;
  const denom = +m[3];
  if (!denom) return null;
  const rate = +m[1] + +m[2] / denom;
  if (!(rate > 0) || rate > 300) return null;
  const out = [m[0], String(Math.round(rate * 100) / 100), m[4]];
  out.index = m.index;
  return out;
}

/* v199 — TWO MORE CONNECTORS THE FILERS USE AND THE CHAIN DOES NOT ACCEPT.
 * Both are anchored on "equal to", which is why they are safe to add: that
 * phrase names the match's own size and leaves no room for a neighbouring
 * number to be mistaken for it.
 *
 * VALIDATED AGAINST THE SHIPPED CHAIN AS AN ORACLE. Run on the 46,198 plans
 * that already have a reviewed formula, mfEqualTo agrees with it 4,426 times
 * and differs 6, and FOUR of those six are shipped defects of the kind the
 * mixed-fraction arm above fixes (Beacon Mobility, 10,183 participants,
 * publishes "3% of the first 4%" where its filing says "equal to 100% up to
 * the first 3%"). mfEqualToWords differs on all ten plans where both fire and
 * is right on at least nine. A 0% agreement rate looked damning and was the
 * opposite — it reported on which program was correct.
 *
 * A THIRD ARM WAS MEASURED AND DROPPED, deliberately and on the record: an arm
 * for the rate sitting BEFORE the word "match" with words in between
 * ("receive 100% company matching contributions of up to 4%", American
 * Airlines, 114,149 ppl) agreed with the oracle only 93.1%, and its failures
 * were grabbing a NEIGHBOURING nonelective rate (Wellesley College, Cass
 * Information Systems) or a SECOND tier (Eight Eleven Group). 93% is not good
 * enough for a number this size. It is queued with that cause named. */
const MF_LEAD = String.raw`(?:up to|on the first|of the first|not to exceed|not exceeding|not in excess of|that do(?:es)? not exceed|do(?:es)? not exceed|to a maximum of|limited to)`;
const MF_ART = String.raw`(?:\s+(?:a|the|the first|an additional|a total of|an aggregate of|a combined total of))?`;
const MF_D = new RegExp(`match(?:ing|ed)?[^.]{0,120}?equal to\\s+${MF_RATE}\\s*[,;]?\\s*${MF_LEAD}${MF_ART}\\s+${MF_CAP}\\s+of`, "i");
const MF_DEFNOUN = String.raw`(?:elective\s+)?(?:deferral|elective\s+contribution|salary\s+deferral|salary\s+reduction\s+contribution|pre-?tax\s+contribution|contribution)s?`;
const MF_E = new RegExp(`match(?:ing|ed)?[^.]{0,90}?equal to\\s+(?:the\\s+|each\\s+)?(?:[A-Za-z’'()-]+\\s+){0,4}${MF_DEFNOUN}\\b([^.]{0,70}?)${MF_LEAD}${MF_ART}\\s+${MF_CAP}`, "i");
/* A FRACTION IN WORDS IS A RATE, and mfEqualToWords would replace it with
 * 100%. Hebrew Home at Riverdale files "equal to half of the employee elective
 * deferrals, not to exceed 2%" — a 50% match, and publishing 100% would
 * overstate it to 2,084 participants. Refuse rather than infer: reading "half"
 * is a SECOND inference and this arm only owns the first one, that a match
 * equal to the deferrals is a 100% match. */
const MF_FRACWORD = /\b(?:half|one[- ]half|one[- ]third|a third|two[- ]thirds|a quarter|one[- ]quarter|a portion|a percentage|a specified percentage|a fraction|a part)\b/i;
const MF_EXPLICIT = /\d{1,3}(?:\.\d+)?\s?(?:percent|%)|\b(?:one hundred|fifty|seventy[- ]five|twenty[- ]five)\s?(?:percent|%)/i;
/* A BAND GUARD WAS WRITTEN HERE AND THEN REMOVED AS UNREACHABLE.
 *
 * It refused any sentence containing "from N% up to M%", because American Rock
 * Salt's "60% matching contribution on salary deferrals from 2% up to the
 * first 10%" covers the 2-10% BAND and "60% of the first 10%" would overstate
 * the first two points. That reasoning was sound for the arm it was written
 * for — the dropped arm (c), which anchored loosely on the word "match".
 *
 * Asked of the store after arm (c) was dropped, it blocked SIX plans / 68,263
 * participants — and ALL SIX ALREADY PUBLISH A CORRECT FORMULA from an earlier
 * arm (Mars, Incorporated, 66,642 ppl: "100% of the first 1% of pay"). The two
 * arms below are APPENDED LAST, so they never reach a plan that already has a
 * formula, and the guard therefore changed nothing published either way.
 *
 * It was first written up here as HARMFUL, on the strength of the 68,263 alone.
 * That was wrong: a count of the plans a guard BLOCKS is not a count of cells
 * it CHANGES, and the difference is the whole of the arms' position in the
 * chain. Removed because an unreachable guard is a claim that cannot be tested,
 * not because it was costing anything.
 *
 * Rock Salt and Lockheed are refused by the arms' SHAPE — neither sentence
 * contains "equal to" — and scripts/match-formula-test.mjs still asserts both
 * refusals, which is what makes the removal safe rather than merely tidy. */
export function mfEqualTo(t) {
  const m = t.match(MF_D);
  return m ? m : null;
}
export function mfEqualToWords(t) {
  const m = t.match(MF_E);
  if (!m) return null;
  const eq = t.toLowerCase().indexOf("equal to", Math.max(0, m.index));
  if (eq < 0) return null;
  const between = t.slice(eq, m.index + m[0].length);
  if (MF_FRACWORD.test(between)) return null;
  if (MF_EXPLICIT.test(between.replace(new RegExp(`${m[2]}\\s?(?:percent|%)\\s*$`, "i"), ""))) return null;
  const out = [m[0], "100", m[2]];
  out.index = m.index;
  return out;
}

/* v205 — MATCH AS A FINITE VERB. Every arm above AND the quote fallback below
 * anchor on the NOUN "match(ing) contribution(s)". A filing that writes the
 * verb instead is invisible to all of them at once — no formula and no quote,
 * which is the `absent: attachment read, no match statement found` cell:
 *
 *   "The Company matches the lesser of 50% of each employee's deferral
 *    contribution or $500 per year."            Costco,     279,798 readers
 *   "the University will match 200% of employees' voluntary contributions"
 *                                               U. Chicago,  19,024
 *   "The Hospital matched 16%, 33%, or 50%, based upon years of service"
 *                                               Yakima,       3,916
 *   "The Bank matches a portion of employee contributions up to a max of 5%"
 *                                               Flagstar,     9,504
 *
 * Measured over a participant-weighted draw of 60 filings from that class
 * (11,964 plans / 19,809,106 readers): 15 of 60 state a match for which we
 * publish nothing, and SEVEN of those 15 are this one shape.
 *
 * THE SUBJECT IS REQUIRED AND IT IS WHAT MAKES THE VERB SAFE. Bare "match" is
 * ordinary English in an audited note — Cornell's "target date intended to
 * match the year", Tyson's "to alter the return characteristics of underlying
 * securities to match certain fixed income fund" — and BOTH carry a percentage
 * in the same sentence, so no rate test can separate them. An employer-ish noun
 * immediately before the verb can: neither sentence has one. Both are pinned as
 * must-NOT-fire cases in scripts/match-formula-test.mjs.
 *
 * APPENDED LAST in the mf chain, so it can never change a formula an earlier arm
 * produces. It CAN pre-empt the !mf-gated arms below it, which is a DIFFERENT
 * safety claim, so that one was measured rather than argued — see
 * docs/accuracy-log.md 2026-11-09.
 *
 * WHAT IT DELIBERATELY REFUSES. A cap with no rate ("The Plan Sponsor matches
 * up to 4% of a participant's eligible contribution") has one percentage and
 * must not have it read as a rate; a cap on the MATCH stated as "for a maximum
 * University contribution of 8%" is not a cap on the matched tier and would
 * overstate a 200% match. Both fall through to the quote, which is the honest
 * answer and is what the second loop below now supplies. */
const MF_FSUBJ = String.raw`\b(?:employer|compan(?:y|ies)|bank|credit union|universit(?:y|ies)|college|hospital|organi[sz]ation|school|firm|sponsor|plan|association|corporation|cooperative|foundation|institute|clinic|district)(?:['’]s)?`;
/* THE TAIL IS GRAMMATICAL, NOT LEXICAL, AND THE FIRST VERSION OF IT WAS NOT.
 * `match(?:es|ed)?` accepts a bare "Match", which is a NOUN far more often than
 * a verb in this corpus: the Statement of Changes files the line caption
 * "Employer Match 4,230,299" (Mid-South Independent School, 5,204 readers) and
 * TriNet's Schedule of Participating Employers lists an employer whose NAME is
 * "COLLEGE MATCH" (219,334 readers) — both were quoted under the match heading
 * on the first measurement, and the second is the project's own rule that *a
 * count keyed on a vocabulary measures the vocabulary*. So bare "match" is
 * admitted only where grammar makes it a predicate: after a MODAL, or before a
 * COPULA ("the approved employer match WAS 20% of the participants'
 * contribution" — Janitronics). An inflected "matches"/"matched" needs neither.
 * A number or a conjunction after it, which is what every junk caption has,
 * fails all three. */
/* THE COPULA BRANCH MUST REACH A NUMBER, and the first version did not: "The
 * Company match IS CONTRIBUTED to the participants' accounts" is a crediting
 * sentence and "not eligible for the Company match" sits beside it, so the
 * noun form admitted an account-mechanics paragraph under the match heading.
 * Requiring a digit or a dollar sign within twenty characters of the copula
 * separates "the employer match WAS 20% of the participants' contribution"
 * from it without parsing the sentence. */
const MF_FVERB_TAIL = String.raw`(?:match(?:es|ed)\b|(?:will|shall|may|can|could|would|must|does|did)\s+(?:also\s+)?match\b|match\s+(?:was|is|are|were|equals?|equall?ed|of)\b(?=(?:(?!\. )[^.]){0,20}?[\d$]))`;
/* A PLURAL SUBJECT TAKES THE BARE VERB, and the tail above refuses it: "The
 * Companies match 100% of participant contributions on the first $3,000" is a
 * finite verb with no inflection to show for it. Kept as its OWN disjunct with
 * the plural spelled out, rather than by relaxing the tail to bare "match" —
 * that relaxation is exactly what admitted "Employer Match 4,230,299". */
const MF_FPLURAL = String.raw`\b(?:compan|employer|sponsor|universit|bank|hospital|organi[sz]ation|school|firm|plan|association|corporation|foundation)(?:ies|s)\s+(?:also\s+)?match\b`;
export const MF_FVERB = String.raw`(?:${MF_FSUBJ}\s+(?:also\s+|currently\s+|annually\s+|generally\s+)?${MF_FVERB_TAIL}|${MF_FPLURAL})`;
/* the gap must not cross another percentage, spelled either way — a second
 * tier's rate otherwise binds as this tier's cap, which is one of the two
 * named failure modes of the arm this record DROPPED at 93.1% agreement */
const MF_FGAP = String.raw`(?:(?!percent\b)[^.%]){0,110}?`;
const MF_F = new RegExp(`${MF_FVERB}\\s+${MF_RATE}\\s+(?:of|on)\\b${MF_FGAP}${MF_LEAD}${MF_ART}\\s+${MF_CAP}`, "i");
/* A RANGE GUARD WAS WRITTEN HERE AND REMOVED AS UNREACHABLE BY CONSTRUCTION,
 * which is the same discipline the v199 band guard above got and for a sharper
 * reason. mfWidened needs MF_RANGE because its rate can sit far from the word
 * "match"; MF_F requires the rate IMMEDIATELY AFTER the verb, and "between 50%
 * and" or "up to a" can never occupy a zero-width gap. Measured over 54,387
 * live texts (every stored matchText plus 200 drawn filings): dropping MF_RANGE
 * changes 0 verdicts. BAE Systems' "contributes between 50% and 100% of the
 * first 6%" is refused by the adjacency instead, and the test asserts that
 * refusal by name so this reasoning is checked rather than believed. */
export function mfFiniteVerb(t) {
  return t.match(MF_F) || null;
}

/* v210 — THE MATCH IS DISCRETIONARY AND THE SIX SHIPPED SPELLINGS MISS IT.
 *
 * "Discretionary — set year to year" is not a consolation prize: for a plan
 * whose employer decides the match each year there IS no formula, and that
 * sentence is the complete and correct answer. The `disc` trigger at the call
 * site reads six spellings of it. The cause census
 * (`scripts/match-cause-census.mjs`, bucket C) finds **991 plans / 1,097,241
 * readers** whose public notes say the match is discretionary and who publish
 * NOTHING AT ALL, because every one of the six wants a token this filer did not
 * write. Three shapes, each with its own population where it is the only arm
 * that fires:
 *
 *   DW_ADJ  the trailing noun is not immediately "contributions", or an
 *           employer word sits inside the phrase
 *             "The employer may make discretionary matching, profit sharing,
 *              and/or bonus contributions"          IUJAT,        36,501
 *             "Discretionary matching or nonelective contributions may be
 *              contributed by the Company"          Innova,       38,904
 *   DW_AT   "at <someone>'s discretion" with a VERB other than "contribute"
 *             "The Employers may, at their discretion, elect to match up to
 *              100% of their employees' contributions"
 *                                                   TriNet HR III, 219,334
 *             "The Company, at its discretion, may elect to match participant
 *              contributions"                       Nexstar,       22,088
 *   DW_OF   the discretion clause TRAILS the match noun
 *             "The Company provides a matching employer contribution at the
 *              discretion of the Board of Directors"
 *                                                   Kforce,        11,320
 *
 * FOUR REFUSALS, EVERY ONE EARNED BY A FILING THAT WAS READ — 34 filings read
 * across the three arms, and 8 of them must not publish this label.
 *
 * 1. `non-discretionary` IS NOT `discretionary`, and this is the same shape as
 *    v207's `Roth` inside `Non-Roth`. **Gilead Sciences (15,358)** files "The
 *    Company contributes a NON-discretionary match of 100% of the first $15,000
 *    of compensation" and **Arthrex (7,316)** "a NON-discretionary match of 6
 *    percent"; a trigger without the lookbehind publishes the exact opposite of
 *    what both filings say. Measured over bucket C the lookbehind is
 *    load-bearing for 26 plans / 35,169 readers.
 * 2. A SECONDARY match is not THE match. **Compass Health (6,328)** files "the
 *    Company will make a safe harbor matching contribution … of 100% of the
 *    participants' contributions, up to a limit of 6%" and then "At its
 *    discretion, the Company may ALSO make OTHER matching … contributions" —
 *    labelling that plan "Discretionary" describes the side dish. Likewise
 *    **Research Triangle Institute (4,979)** ("ADDITIONAL qualified matching …
 *    at the discretion of the Company", beside an 8% safe harbor) and
 *    **Republic Airways (8,605)** ("an ADDITIONAL matching contribution").
 *    The test is ADJACENCY to the match word, not the mere presence of the
 *    word: **Pentegra (45,003)** writes "ADDITIONAL employer contributions may
 *    be made … at the employer's discretion, including, but not limited to,
 *    matching contributions" and that is the ONLY match sentence in its whole
 *    filing, so a presence test would cost 45,003 readers their one true answer.
 * 3. A SENTENCE ABOUT VESTING, FORFEITURE OR ELIGIBILITY mentions a
 *    discretionary match without being about one, and the quote this arm
 *    publishes would then sit under the match heading describing something
 *    else — the v80 rule, which the `disc` site never had. **MHM Services
 *    (12,688)**: "The method for crediting VESTING SERVICE for Company
 *    discretionary matching and nonelective contributions is based on vesting
 *    periods of service." **Major League Soccer (2,483)**: "FORFEITED nonvested
 *    accounts may be used to reduce matching contributions or, at the
 *    discretion of the Companies, can be used to pay Plan expenses."
 *    ***AND THE SERVICE TEST IS HERE BECAUSE OF A TYPO***: **Medisys Health
 *    Network (8,471)** writes "Participants become fully BESTED in the
 *    Company's discretionary employer matching … portions of their accounts
 *    after three years of service" — no vest word at all, so only
 *    `years of service` reaches it. *A service test keyed on a correctly
 *    spelled unit is defeated by the filings' own typos*, and this record
 *    already carries that lesson with `six (6) yeas`.
 * 4. A FINANCIAL-STATEMENT TABLE IS NOT A PLAN TERM, AND THE GIVING VERB
 *    ALREADY REFUSES IT. **Piping Technology & Products (619)** carries
 *    "Employer's discretionary match receivable (82,891)" inside its
 *    RECONCILIATION TO TAX RETURN, where the label would be true and the quote
 *    a column of dollar figures. A dedicated `DW_TABLE` arm was written for it
 *    and then REMOVED: asked of bucket C it is the sole protection on **ZERO**
 *    plans, because a reconciliation table states no grant and so carries no
 *    giving verb. *A condition unreachable by construction reads as a guard and
 *    is dead code*, and this record keeps the measurement instead.
 *
 * It fires only where the shipped `disc` does not and only where no formula arm
 * produced anything, so it can neither change a formula nor displace a
 * published quote. `docs/accuracy-log.md` 2026-11-22. */
const DW_ADJ = /(?<!non-)(?<!non )(?<!non- )\bdiscretionar(?:y|ily)\s+(?:(?:401\(k\)|employer|company|sponsor|safe harbor|annual|qualified|plan)\s+){0,2}match(?:ing|ed|es)?\b/i;
const DW_AT = /\bat\s+(?:its|their|his|her|the)?\s*(?:[A-Za-z]+(?:['’]s)\s+)?(?:sole\s+|own\s+)?discretion\b,?[^.]{0,110}?\bmatch(?:ing|ed|es)?\b/i;
const DW_OF = /\bmatch(?:ing|ed|es)?\b[^.]{0,90}?\bat\s+the\s+(?:sole\s+|own\s+)?discretion\s+of\b/i;
export const DW_ARMS = [["adjacent", DW_ADJ], ["at-discretion", DW_AT], ["discretion-of", DW_OF]];
/* THE REFUSAL THAT WAS MEASURED AND FOUND NET HARMFUL, kept here as the reason
 * it is NOT in the list. The first version of this arm required employer MONEY
 * within sixty characters of the match word, to keep "match" as ordinary
 * English out ("to alter the return characteristics of underlying securities to
 * MATCH certain fixed income fund objectives"). Asked of the live data rather
 * than of the examples that came to mind, it was the sole protection on
 * **67 plans / 45,596 readers of bucket C — and ALL SIXTY-SEVEN WERE READ: not
 * one is ordinary English.** They are "The Company contributes on a flexible
 * discretionary matching FORMULA" (FC Compassus, 10,628), "a discretionary
 * match to a designated GROUP" (E. A. Renfroe, 5,009), "Discretionary matching
 * and/or profit sharing AMOUNTS may be contributed" (Geras), "The discretionary
 * match has remained at 9% for all employees" (Philadelphia University) — true
 * statements whose next noun is not money — plus two whose own "contributions"
 * sat at character 58 and 61. *A guard that withdraws a TRUE answer because it
 * is INCOMPLETE makes the page less honest, not more.* The hazard it was aimed
 * at is refused by the arms' own shapes and by the giving verb below, and the
 * sixty-seven are not a cost of this arm but the measurement that corrected it.
 */
/* employer money after the match word, asked of the `at-discretion` arm ONLY —
 * see the note at the return site for why scoping it to one arm is the whole
 * difference between this and the guard that was removed. `income` is
 * deliberately absent: "fixed income fund" is what the arm has to refuse. */
const DW_AT_MONEY = /\b(?:contributions?|deferrals?|deferred|defer|compensation|wages|earnings|salary|pay)\b|\$\s?[\d.]/i;
/* refusal 5 — WHOSE DISCRETION? Found by the differential, not by imagination:
 * **General Dynamics (22,339 readers, plus a second filing of the same plan at
 * 8,343)** files, under `Party-in-Interest Transactions`, "The Plan may, at the
 * discretion of the Plan's PARTICIPANTS or via the Employer matching
 * contribution, invest through the Master Trust an unlimited amount of its
 * assets in the Company's common stock". The discretion there is the
 * participant's investment choice; the plan's real match sentence, which the
 * page already published, is "The Employer matching contribution VARIES BASED
 * ON THE BUSINESS UNIT with whom the participant is employed." So the first cut
 * replaced a true and informative quote with a stock-investment clause and put
 * a false label over it. An employer's discretion is the only discretion that
 * can make an employer's match discretionary. */
const DW_WHOSE = /\bdiscretion\s+of\s+(?:the\s+|each\s+|a\s+)?(?:[A-Za-z]+(?:['’]s)?\s+){0,2}(?:participants?|employees?|members?|individuals?)\b/i;
/* refusal 2 — ADJACENT, never merely present */
const DW_SECONDARY = /\b(?:additional|other|another|supplemental|further)\s+(?:[A-Za-z()’'-]+\s+){0,2}match(?:ing|ed|es)?\b/i;
/* refusal 3, first half — the sentence's topic is another plan rule */
const DW_TOPIC = /\bvest\w*\b|\bnon-?vested\b|\bforfeit\w*\b|\beligib\w*\b/i;
/* refusal 3, second half, AND IT IS THE HALF THAT REACHES THE TYPO. The
 * sentence must say the money is or may be GIVEN. Medisys writes "Participants
 * become fully BESTED in the Company's discretionary employer matching …
 * portions of their accounts after three years of service" — no vest word to
 * find, and no giving verb either, which is what refuses it. A `years of
 * service` clause was tried here instead and REFUSED Select Rehabilitation's
 * perfectly good "The Employer may make discretionary matching and non-elective
 * contributions for all full-time participants who have completed one year of
 * service": the same four words are an eligibility condition on a real grant
 * and the end of a vesting schedule, so they cannot discriminate. */
const DW_GIVE = /\b(?:make|makes|made|making|contribute|contributes|contributed|provide|provides|provided|elect|elects|elected|fund|funded|allows?|approved?|offers?|chose|chooses?|may|will|shall|can)\b/i;
/**
 * The filing says the match is DISCRETIONARY, in a spelling the shipped `disc`
 * trigger does not read. Returns the trigger match (carrying `.index`, so the
 * caller quotes the sentence it sits in) or null.
 *
 * EVERY OCCURRENCE OF EVERY ARM IS TRIED, not the first. A filing states its
 * plan rules in several sentences and the earliest one carrying the vocabulary
 * is routinely the vesting or forfeiture note; stopping at it would make the
 * refusals above suppress answers they were never aimed at, which is this
 * record's `continue`-inside-the-loop lesson from v201.
 */
export function discMatchWidened(t, { arms = DW_ARMS } = {}) {
  const s = String(t || "");
  for (const [name, re] of arms) {
    const g = new RegExp(re.source, "gi");
    let m;
    while ((m = g.exec(s))) {
      /* the trigger's own sentence, bounded the way the caller's `sentence()`
       * bounds a quote — a period followed by a space, so an abbreviation's
       * full stop does not end it */
      let a = s.lastIndexOf(". ", m.index); a = a === -1 ? Math.max(0, m.index - 260) : a + 2;
      let b = s.indexOf(". ", m.index); b = b === -1 ? Math.min(s.length, m.index + 300) : b + 1;
      const sent = s.slice(a, b);
      if (DW_WHOSE.test(sent)) continue;
      if (DW_SECONDARY.test(sent)) continue;
      if (DW_TOPIC.test(sent)) continue;
      if (!DW_GIVE.test(sent)) continue;
      /* THE MONEY TEST BELONGS TO ONE ARM, WHICH IS WHY THE FIRST VERSION OF IT
       * WAS NET HARMFUL. `DW_ADJ` and `DW_OF` prove the word "match" is about
       * employer money by their own shape — "DISCRETIONARY matching", "matching
       * … at the discretion OF the Board". `DW_AT` does not: it reaches a bare
       * "match" up to 110 characters past the discretion clause, which is where
       * "At its discretion the Fund may alter … underlying securities to MATCH
       * certain fixed income fund objectives" gets in. Asked of that arm alone
       * the window costs nothing and refuses the sentence. */
      if (name === "at-discretion") {
        const w = /match(?:ing|ed|es)?\b/i.exec(m[0]);
        const after = w ? s.slice(m.index + w.index + w[0].length, m.index + w.index + w[0].length + 80) : "";
        if (!DW_AT_MONEY.test(after)) continue;
      }
      return m;
    }
  }
  return null;
}

/* v199 — PUBLISHING A MISREAD FORMULA IS WORSE THAN PUBLISHING NONE.
 *
 * Found by diffing the two arms above against the shipped chain: 398 plans /
 * 773,978 participants publish "N% of the first M% of pay" with N BELOW M, and
 * in ALL 398 the filing's own sentence states a larger percentage. A rate under
 * the cap is not impossible, so the test is NOT "rate < cap": it is that the
 * sentence holds a percentage which is a BETTER CANDIDATE FOR THE RATE than
 * the one published — larger than it, and not the cap. Reading them bears that
 * out:
 *   CommonSpirit Health  127,392  publishes "1% of the first 6%" from
 *                                 "100% up to 1%, plus 50% in excess of 1%
 *                                  up to 6%" — tier one's CAP as the rate
 *   Jones Lang LaSalle    47,898  "$1.00 per dollar on the first 3% and
 *                                  $0.50 ... up to 5%" -> "3% of the first 5%"
 *   Boston Scientific     34,105  "200% for the first 2%" -> "2% of the first 6%"
 *   DPR Construction      11,689  an AUTO-ESCALATION sentence, no match at all
 * The quote survives the withholding, so the reader still sees what the filing
 * says — in the filer's words rather than in our arithmetic. The count is
 * reported so a future version can watch it fall rather than rediscover it. */
export function mfMisreadRateUnderCap(formula, text) {
  const m = /^(\d+(?:\.\d+)?)% of the first (\d+(?:\.\d+)?)% of pay$/.exec(String(formula || ""));
  if (!m) return false;
  const rate = +m[1], cap = +m[2];
  /* v200 — `<=`, NOT `<`, AND THE WIDENING IS ONE CHARACTER WITH A MEASURED
   * SAFETY. v199 wrote `rate < cap` because its 398 all had a rate below the
   * cap, and the queue then asked whether `rate == cap` is a real design or a
   * second misread shape, warning that it is one measurement and not a quiet
   * widening. Measured 2026-10-04 over all 75 published `N% of the first N%`
   * plans: **13 plans / 19,959 participants hold a BETTER CANDIDATE for the
   * rate in their own sentence and 62 do not**, so the discriminator below
   * separates them without being told about this population at all.
   *   Alliance Laundry    3,527  files "50% up to the first 6% ... and 100%
   *                              up to the first 6%" -> `6% of the first 6%`
   *   Kent Corporation    2,563  "200% up to 4% of participant deferral"
   *   Appalachian Regional 7,523 "100% up to 0.50% of eligible compensation"
   *   Accelalpha            258  "100 percent up to 6 percent"
   * and the 62 spared are genuinely as filed — The All Roads Company states
   * "10% of the first 10% of the eligible employee's compensation" verbatim,
   * Steel Warehouse "10% of deferrals on the first 10% of compensation".
   * `rate == cap` is a legal design, which is exactly why the test cannot be
   * the equality: it has to be the same evidence v199 used.
   *
   * A rate ABOVE its cap stays out, as before. */
  if (!(rate <= cap)) return false;
  /* The CAP is never below the rate here, so counting it would make this
   * condition vacuous — and it did: an early measurement reported that
   * 398 of 398 suspect plans "state a larger percentage", a both-sided 100%
   * that was reporting on the query rather than on the filings. Exclude it.
   * With `<=` it also excludes the RATE whenever the two are equal, which is
   * what keeps the 62 correct-as-filed plans publishing. */
  for (const q of String(text || "").matchAll(/(\d{1,3}(?:\.\d+)?)\s?(?:percent|%)/g)) {
    const n = +q[1];
    if (n > rate && n !== cap && n <= 300) return true;
  }
  return false;
}

/* v200 — THE OTHER NUMBER CAN BE THE WRONG ONE, AND THE RATE TEST IS BLIND TO
 * IT BY CONSTRUCTION.
 *
 * Found by reading the 62 plans the gate above correctly spares. Morningstar
 * (5,250 participants) files "75% of employee contributions, NOT TO EXCEED 75%
 * OF 7% of eligible compensation" and publishes `75% of the first 75% of pay`.
 * The RATE is right — 75% genuinely is the match rate — so no better candidate
 * for it exists and `mfMisreadRateUnderCap` is correctly silent. The CAP is
 * wrong: it is 7%, and the extractor took the rate's own percentage out of the
 * compound `75% of 7%`.
 *
 * THE LARGEST MEMBER IS WORSE AND IS NOT A rate==cap ROW AT ALL. Teledyne
 * Technologies (12,959 participants) files "match 50% OF 8% of qualifying wages
 * the employee defers, provided that total matching contributions do not exceed
 * 4% of the employee's compensation" and publishes `50% of the first 4% of
 * pay` — the 4% is the resulting MATCH AMOUNT (50% of 8%), not the deferral
 * cap, so the published formula **understates the benefit by half** to 12,959
 * readers. World Kinect (3,294), Winchester Hospital (3,178), Cheshire Medical
 * Center (2,444) and Relation Insurance (1,600) are the same sentence shape.
 * 8 of the 20 have a rate BELOW their cap, which is why this needed its own
 * predicate rather than a wider version of the one above: *the queue's question
 * was about one number and the defect was in the other.*
 *
 * MEASURED: 20 plans / 34,578 participants, 12 of them rate==cap and 8
 * rate<cap. The condition is self-evident and carries no vocabulary — the
 * filing states `<published rate>% of <smaller>%` and the published cap is not
 * that smaller number. It only ever REMOVES a claim; the call site's retry may
 * then recover a correct formula, and the quote survives either way. */
export function mfMisreadCompoundCap(formula, text) {
  const m = /^(\d+(?:\.\d+)?)% of the first (\d+(?:\.\d+)?)% of pay$/.exec(String(formula || ""));
  if (!m) return false;
  const rate = +m[1], cap = +m[2];
  const re = new RegExp(`\\b${String(rate).replace(".", "\\.")}\\s?(?:percent|%)\\s+of\\s+(\\d{1,3}(?:\\.\\d+)?)\\s?(?:percent|%)`, "gi");
  for (const q of String(text || "").matchAll(re)) {
    const inner = +q[1];
    /* the compound's second number must be SMALLER than the rate — otherwise
     * `6% of 75% of something` reads backwards — and it must not already be
     * what we published, or there is nothing wrong to withhold. */
    if (inner < rate && inner !== cap) return true;
  }
  return false;
}

/* v222 — THE SAFE-HARBOR MATCH FORMULA, READ OUT OF THE SAFE-HARBOR SENTENCE.
 *
 * Owner, 2026-12-25: "fix the safe-harbor match formulas still missed". On the
 * v221 store 2,327 plans / 2.54M readers are tagged `safeHarbor: "match"` with
 * no formula — 862 / 1.02M published "Discretionary — set year to year · safe
 * harbor", 1,025 / 1.18M a quote and no label, 440 / 334K nothing. A uniform
 * read of both large halves found the formula stated in the SAFE-HARBOR
 * sentence in spellings no arm of the first-match chain reads, while the
 * Discretionary label came from a DIFFERENT sentence about an additional match:
 *   "100 percent of the ﬁrst 3 percent plus 50 percent of the next 2 percent"
 *       (a U+FB01 ligature — pdftotext keeps it, and "first" never matches)
 *   "one hundred (100) percent … not exceeding three (3) percent … plus fifty
 *       (50) percent … in excess of three (3) percent, but not in excess of
 *       five (5) percent"                                (Streator Industrial)
 *   "100% of the 3% … and 50% of the next 2%"        (Atlantic Engineering)
 *   "100% of salary deferrals that do not exceed 3% … plus 50% of salary
 *       deferrals between 3% and 5%"                    (Capstone, 12,608)
 *   "100% a participant’s elective deferrals that do not exceed 6%" (Presidio)
 *   "100% of contributed compensation up to 4%"          (Trugrid)
 *   "100 percent for the first 4 percent"                (Cheese Merchants)
 *
 * WHY A LOOSER GRAMMAR IS SAFE HERE AND NOT IN THE CHAIN: it is asked ONLY of a
 * sentence that names a safe-harbor MATCH, and the statute bounds the answer.
 * An ACP safe-harbor match may not match deferrals above 6% of pay and its rate
 * may not rise as the deferral rises (IRC §401(m)(11), §401(k)(12)(B)), so a
 * head cap above 6%, a cumulative cap above 6%, or a second-tier rate above the
 * first is a misread by construction — that refuses "100% of the first 13%".
 *
 * NEVER INFERRED FROM THE WORDS "SAFE HARBOR": no rates, no formula — except
 * where the filing NAMES one statutory formula unambiguously ("basic safe
 * harbor match", "QACA basic match"), and the label says it is the statutory
 * formula the filing names. "Enhanced" with no rates publishes the scoped
 * label `Safe harbor enhanced match — rates not stated in the audited notes`.
 * A sentence about vesting, a removed / prior arrangement, a NON-safe-harbor
 * match, a nonelective contribution or a separate plan is never evidence.
 *
 * Returns { formula, idx, span, kind: "rates" | "basic" | "qaca" | "enhanced" }
 * or null. `docs/accuracy-log.md` 2026-12-25 (v222). */
const SHM_WORDS = { "one hundred": 100, "two hundred": 200, "seventy-five": 75, "seventy five": 75, "twenty-five": 25, "twenty five": 25,
  fifty: 50, forty: 40, thirty: 30, twenty: 20, ten: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const SHM_WORD_RE = /\b(one[- ]hundred|two[- ]hundred|seventy[- ]five|twenty[- ]five|fifty|forty|thirty|twenty|ten|one|two|three|four|five|six)\b/gi;
export function shmNormalize(s) {
  return String(s)
    .replace(/ﬁ/g, "fi").replace(/ﬂ/g, "fl").replace(/ﬀ/g, "ff").replace(/ﬃ/g, "ffi")
    // a broken font map spells the same two ligatures "Į" and "Ɵ" ("Įrst",
    // "parƟcipant") — 12 corpus filings, one of them a safe-harbor basic match
    .replace(/Į/g, "fi").replace(/Ɵ/g, "ti")
    .replace(/\bper cent\b/gi, "percent")
    // "one hundred (100) percent", "three (3%)", "three percent (3%)"
    .replace(/\b(?:one[- ]hundred|two[- ]hundred|seventy[- ]five|twenty[- ]five|fifty|forty|thirty|twenty|ten|one|two|three|four|five|six|seven|eight|nine)(?: percent)? \((\d{1,3}(?:\.\d+)?)\s?(%|percent)?\)/gi, (_, d, u) => d + (u ? "%" : ""))
    .replace(SHM_WORD_RE, (w, _x, off, all) => (/^\s*(?:%|percent\b)/i.test(all.slice(off + w.length)) ? String(SHM_WORDS[w.toLowerCase().replace(/-/g, " ")] ?? SHM_WORDS[w.toLowerCase()]) : w))
    .replace(/(\d)\s?percent\b/gi, "$1%")
    .replace(/(\d)%\s?percent\b/gi, "$1%")
    .replace(/(\d)\s+%/g, "$1%");
}
const SHM_P = String.raw`(\d{1,3}(?:\.\d+)?)%`;
const SHM_HEADS = [
  // "100% of the first 3%", "100% for the first 4%", "100% match of the participants first 1.0%"
  new RegExp(String.raw`${SHM_P}(?: match)?(?: of| on| for)\b[^%]{0,90}?\b(?:the |each |a )?first ${SHM_P}`, "i"),
  // "100% of contributed compensation up to 4%", "100% a participant's deferrals that do not exceed 6%"
  new RegExp(String.raw`${SHM_P}(?: match)?(?: of| on| for)?[\s,][^%]{0,90}?\b(?:up to(?: the first| a maximum of)?|not? exceeding|not in excess of|(?:that |which )?(?:do(?:es)? not|did not|don['’]t|doesn['’]t) exceed|(?:that (?:are|is) )?less than or equal to|to a maximum of|not to exceed|limited to) ${SHM_P}`, "i"),
  // "100% of the 3% of …", "100% of 4% of their compensation"
  new RegExp(String.raw`${SHM_P} of (?:the )?${SHM_P}`, "i"),
];
// "where the first 3% of employee deferrals … is matched at 100% and the next
// 2% is matched at 50%" (Autobell Car Wash) — the tier stated before its rate
const SHM_INV = new RegExp(String.raw`\bfirst ${SHM_P}[^%]{0,90}?\b(?:is|are) matched at ${SHM_P}(?:[^%]{0,40}?\b(?:and|plus),? the next ${SHM_P}[^%]{0,40}?\b(?:is|are) matched at ${SHM_P})?`, "i");
const SHM_NEXT = new RegExp(String.raw`^[^%]{0,80}?(?:\bplus\b|\band\b|,|\bfollowed by\b|\bwith\b)\s*(?:\((?:[ivx]+|[a-z]|\d)\)\s*)?(?:then |an additional |a )?${SHM_P}(?: match)?[^%]{0,120}?\b(?:of|on|for|up to) (?:the |each |a |an )?(?:(?:participant|employee)s?['’]?s?['’]? )?(?:next|additional) ${SHM_P}`, "i");
const SHM_BAND = new RegExp(String.raw`^[^%]{0,80}?(?:\bplus\b|\band\b|\bfollowed by\b)\s*(?:\((?:[ivx]+|[a-z]|\d)\)\s*)?(?:then |an additional |a |at )?${SHM_P}[^%]{0,80}?\b(?:in excess of|exceeding|(?:that |which )?exceed(?:s|ed)?|over|above|between|greater than|more than) ${SHM_P}[^%]{0,60}?\b(?:but not (?:in excess of|exceeding|more than)|not to exceed|(?:and )?up to|and|through|to|(?:but )?(?:do |does |did )?not exceed|that (?:do(?:es)?|did) not exceed|(?:but )?less than or equal to) ${SHM_P}`, "i");
// "…100% of the first 3% …, plus 50% of each participant's elective deferral
// that do not exceed 5% of total compensation" (Agrimark) — a CUMULATIVE bound
const SHM_CUM = new RegExp(String.raw`^[^%]{0,80}?(?:\bplus\b|\band\b)\s*(?:then |an additional |a |at )?${SHM_P}[^%]{0,100}?\b(?:that do(?:es)? not exceed|not exceeding|up to(?! the next| an additional| the first)) ${SHM_P}`, "i");
export function shmParseRates(s0) {
  const s = shmNormalize(s0);
  let best = null;
  for (const re of SHM_HEADS) { const m = s.match(re); if (m && (!best || m.index < best.index)) best = m; }
  const inv = s.match(SHM_INV);
  if (inv && (!best || inv.index < best.index)) {
    const r1 = +inv[2], c1 = +inv[1];
    if (!(r1 >= 100 && r1 <= 200 && c1 > 0 && c1 <= 6)) return null;
    let f = `${r1}% of the first ${c1}% of pay`;
    if (inv[3]) { const r2 = +inv[4], c2 = +inv[3]; if (r2 > r1 || c1 + c2 > 6) return null; f += ` + ${r2}% of the next ${c2}%`; }
    return { formula: f, head: inv[0], tiers: inv[3] ? 2 : 1 };
  }
  if (!best) return null;
  const r1 = +best[1], c1 = +best[2];
  if (!(r1 >= 1 && r1 <= 200 && c1 > 0 && c1 <= 6)) return null;
  /* and a head rate below 100% cannot be an ADP safe-harbor match: at a 1%
   * deferral the basic formula already matches 1%, and every enhanced or QACA
   * formula must match at least that (§401(k)(12)(B)(ii), (13)(D)). Only an
   * ACP-only safe-harbor match riding a nonelective ADP safe harbor
   * (McKinnon And Harris: "ACP safe harbor matching contributions of 50% …")
   * may sit lower, and the filing says so in the word. Refuses "4% of the
   * first 4%", "3% of the first 1%" and every misread head the first replay
   * produced. */
  if (r1 < 100 && !/\bACP\b/.test(s)) return null;
  // a rate stated as a CEILING ("up to 100% of …") is not a rate
  if (/\bup to\s*$/i.test(s.slice(Math.max(0, best.index - 8), best.index))) return null;
  let f = `${r1}% of the first ${c1}% of pay`;
  const rest = s.slice(best.index + best[0].length, best.index + best[0].length + 240);
  const nx = rest.match(SHM_NEXT), bd = !nx && rest.match(SHM_BAND), cu = !nx && !bd && rest.match(SHM_CUM);
  if (nx) {
    const r2 = +nx[1], c2 = +nx[2];
    if (r2 > r1 || c1 + c2 > 6 || !(c2 > 0)) return null;
    f += ` + ${r2}% of the next ${c2}%`;
  } else if (bd) {
    const r2 = +bd[1], lo = +bd[2], hi = +bd[3];
    if (lo !== c1 || !(hi > lo) || hi > 6 || r2 > r1) return null;
    f += ` + ${r2}% of the next ${+(hi - lo).toFixed(2)}%`;
  } else if (cu) {
    const r2 = +cu[1], hi = +cu[2];
    if (hi > c1 && hi <= 6 && r2 <= r1) f += ` + ${r2}% of the next ${+(hi - c1).toFixed(2)}%`;
  }
  return { formula: f, head: best[0], tiers: nx || bd || (cu && +cu[2] > c1) ? 2 : 1 };
}
/* ---- v224: "DISCRETIONARY" OVER A STATED RATE --------------------------------
 * The bare label "Discretionary — set year to year" is written by the `disc`
 * arm when no formula arm fired. It is FALSE where the notes also state a
 * fixed rate of the participant's deferrals that no formula arm could read:
 *   SkyWest  (18,854)  "the Company matched 100% of each eligible participant's
 *                       salary deferral contribution up to levels ranging from
 *                       2% to 12% of compensation, based on position…" — the
 *                       discretionary sentence is an ADDITIONAL match
 *   Allegis III (37,564) five stated per-employer formulas; the label quoted an
 *                       HCE-only "separate discretionary matching contribution"
 *   Erh       (1,268)  "a discretionary match of 50% of employee contribution
 *                       up to a 6% deferral" — the word sits INSIDE the formula
 * A rate OF THE PARTICIPANT'S DEFERRALS is what a match is, so that is the
 * witness — never a rate of pay (a profit-sharing or nonelective rate), and
 * never a rate that is itself a CEILING ("a discretionary match of up to 50%
 * of deferrals" is a discretionary match, and the label is right). Refused:
 * HCE-only, union-only, true-up, vesting, forfeiture, a removed / prior /
 * suspended arrangement, a sentence saying none was made, a separate plan.
 * Where one of two shapes the formula chain never had is stated, it is the
 * label; otherwise the label is WITHHELD and the rate sentence is quoted
 * beside the discretionary one — the page loses a false label and gains the
 * filing's own rate. `docs/accuracy-log.md` 2026-12-27. */
const DSR_RATE = /\b(\d{1,3}(?:\.\d+)?) ?(?:percent|%)(?: \(\d{1,3}%\))? of (?:the first \$[\d,]+ of |the lesser of \(?(?:i|1|a)\)? )?(?:the |a |each |their |his or her |all )?(?:eligible )?(?:participant|employee|member|associate)s?['’]?s?['’]? (?:own )?(?:eligible )?(?:salary deferral |elective deferral |elective |deferral |before-tax |pre-tax |salary reduction |401\(k\) )?(?:contributions?|deferrals?)\b/gi;
const DSR_REFUSE = /\bhighly compensated\b|\bHCEs?\b|\bnon-?union\b|\bunion\b|\bcollective(?:ly)? bargain|\btrue[- ]?up\b|\bvest|\bforfeit|\b(?:remov|eliminat|discontinu|replac|suspend)\w*|\bno longer\b|\bceas\w*|\bpreviously\b|\bformerly\b|\b(?:prior to|before|until)\b(?![- ]tax)[^.]{0,30}\b(?:19|20)\d\d\b|\bdid not\b|\bwere not\b|\bwas not\b|\bno (?:matching|match|employer|company)\b|\b(?:separate|another|other) (?:defined contribution )?plan\b|\bESOP\b|\bcatch-?up\b|\brollover/i;
export function discStatedRate(t, { boiler = null, sentenceAt } = {}) {
  for (const m of String(t).matchAll(DSR_RATE)) {
    const r = +m[1];
    if (!(r > 0 && r <= 200)) continue;
    // the rate is a CEILING on a discretionary match, not a stated rate
    // ("shall not exceed the lesser of (1) 50% of the eligible employee's
    // elective deferrals … or (2) 5%", Arkansas Children's)
    if (/\b(?:up to|not (?:to )?exceed|maximum of|max(?:imum)?|as much as|no more than|limited to|lesser of)\b[^.%]{0,20}$/i.test(t.slice(Math.max(0, m.index - 44), m.index))) continue;
    const s = sentenceAt(m.index);
    if (boiler && boiler.test(s)) continue;
    if (DSR_REFUSE.test(s)) continue;
    // the sentence must be about the EMPLOYER's money going in: a match word,
    // or the sponsor contributing / its "contribution amount"
    if (!/\bmatch(?:ing|ed|es)?\b|\b(?:company|employer|plan sponsor|sponsor|corporation|bank)(?:['’]s)? (?:\w+ )?contribut\w+|\bcontribution amount\b/i.test(s)) continue;
    if (/\bprofit[- ]?sharing\b/i.test(s) && !/\bmatch/i.test(s)) continue;
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 140);
    let formula = null;
    // "50% of employee contribution up to a 6% deferral" (Erh)
    // and the common caps: "…, up to the first 6 percent of the employee's
    // compensation" (Transcore), "not to exceed 4 percent of the participant's
    // compensation" (S & S Activewear), "up to a maximum of 4%" — one tier
    // only: a sentence going on to a SECOND rate is left to the quote
    const c1 = after.match(/^[^.%]{0,40}?\b(?:up to|not to exceed|not exceeding|that do(?:es)? not exceed|limited to|to a maximum of)(?: a maximum of)? (?:an? |the first )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%) (?:deferral|of (?:the |their |his or her |each )?(?:(?:eligible )?(?:participant|employee)s?['’]?s? )?(?:eligible |annual |base |plan |covered )?(?:compensation|pay|salary|earnings|wages))\b(?![^.]{0,80}?\d ?(?:percent|%))/i);
    // "… up to levels ranging from 2% to 12% of compensation, based on
    // position and years of service" (SkyWest)
    const c2 = !c1 && after.match(/^[^.%]{0,40}?\bup to (?:levels |amounts |limits )?ranging from (\d{1,2}(?:\.\d+)?) ?(?:percent|%) to (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of (?:their |the participant['’]?s? )?(?:eligible |annual |base )?(?:compensation|pay|salary|earnings)\b/i);
    // "matched THE FIRST 4% of participants' contributions" — that number is a cap
    const capLike = /\bfirst\s*$/i.test(t.slice(Math.max(0, m.index - 10), m.index));
    if (capLike) { /* witness only, never a formula */ }
    else if (c1 && +c1[1] > 0 && +c1[1] <= 25 && r <= 200) formula = `${r}% of the first ${+c1[1]}% of pay`;
    else if (c2 && +c2[1] < +c2[2] && +c2[2] <= 25) formula = `${r}% of deferrals up to ${+c2[1]}%–${+c2[2]}% of pay (the cap varies, per the filing)`;
    return { idx: m.index, s, formula, discInside: /\bdiscretionary\b/i.test(s) };
  }
  return null;
}
/* v224: the definitional Roth clause ending right before after-tax words — see
 * the after-tax arms in extractPlanFeatures. */
export const ROTH_DEF_PRE = /\broth\b[^.;]{0,80}?\b(?:which|that|these|they)\s+(?:are|is)\s+(?:also\s+|both\s+|considered\s+|treated as\s+)?(?:made\s+(?:on|as|with)\s+)?(?:an?\s+)?$|\broth\b[^.;,]{0,50}?\b(?:contributions?|deferrals?)\s+(?:are|is)\s+(?:also\s+|considered\s+|treated as\s+)?(?:made\s+(?:on|as|with)\s+)?(?:an?\s+)?$/i;
const SHM_SH = /safe[- ]?harbou?r/gi;
const SHM_ABOUT_TIGHT = /safe[- ]?harbou?r[^.%]{0,60}?\bmatch|\bmatch(?:ing|es)?\b[^.]{0,60}?safe[- ]?harbou?r|\bQACA\b[^.]{0,40}?\bmatch/i;
const SHM_ABOUT_MATCH = /safe[- ]?harbou?r[^.%]{0,60}?\bmatch|\bmatch(?:ing|es)?\b[^.]{0,160}?safe[- ]?harbou?r|\bQACA\b[^.]{0,40}?\bmatch/i;
/* "a safe harbor contribution … equal to 100% of elective contributions that
 * do not exceed 3% …" (Jet It, Capstone) names no match, and a rate OF THE
 * PARTICIPANT'S DEFERRALS is what a match is — so the sentence qualifies only
 * when the parsed head itself is a rate of deferrals, never of compensation. */
const SHM_SH_CONTRIB = /safe[- ]?harbou?r (?:[a-z]+ ){0,2}contributions?\b/i;
const SHM_OF_DEFERRALS = /\b(?:deferrals?|deferred|elective (?:deferrals?|contributions?)|salary (?:reduction|deferrals?)|(?:participant|employee)s?['’]?s? (?:\w+ )?contributions?|contributions? (?:made )?by (?:the )?participants?)\b/i;
const SHM_GROUP = /^(?:for|with respect to) ([^,.]{3,80}?\b(?:employees|participants)),/i;
const SHM_REFUSE = /\bnon[- ]?safe[- ]?harbou?r|\bvest|\b(?:remov|eliminat|discontinu|replac|terminat|suspend)\w*|\bno longer\b|\bceas\w*|\bpreviously\b|\bformerly\b|\bprior to\b|\bbefore\b(?![- ]tax)|\buntil\b|\bfrozen\b|\b(?:separate|another|other) (?:defined contribution )?plan\b|\bESOP\b|\bnon[- ]{0,2}elective\b|\bprofit[- ]sharing\b[^.]{0,40}?\bsafe[- ]?harbou?r/i;
export function shMatchFormula(t, { boiler = null } = {}) {
  /* an arrangement that CHANGED is not read at all: "the Plan was amended to
   * eliminate the safe harbor matching contribution and provide for a
   * discretionary employer matching contribution" (Trustaff, Eating Recovery
   * Center, Ingenovis) — a formula sentence elsewhere may be the old one */
  // ("terminat" is NOT in this list: "a participant who terminates before his
  // safe harbor match …" is about the employee, and read twice that way)
  if (/\b(?:remov|eliminat|discontinu|replac|suspend)\w*\b[^.]{0,60}?safe[- ]?harbou?r[^.]{0,30}?match|safe[- ]?harbou?r[^.]{0,30}?match\w*[^.]{0,60}?\b(?:was|were|has been|have been) (?:remov|eliminat|discontinu|replac|suspend)\w*|\bno longer\b[^.]{0,60}?safe[- ]?harbou?r[^.]{0,30}?match/i.test(t)) return null;
  const sentAt = (i) => {
    let a = t.lastIndexOf(". ", i); a = a === -1 ? Math.max(0, i - 300) : a + 2;
    let b = t.indexOf(". ", i); b = b === -1 ? Math.min(t.length, i + 400) : b + 1;
    return { a, b, s: t.slice(a, b) };
  };
  let named = null, seen = new Set();
  SHM_SH.lastIndex = 0;
  let m;
  while ((m = SHM_SH.exec(t))) {
    const { a, b, s } = sentAt(m.index);
    if (seen.has(a)) continue; seen.add(a);
    if (s.length > 700 || (boiler && boiler.test(s))) continue;
    /* the wide "match … safe harbor" window must not let a DISCRETIONARY match
     * sentence in ("may make a discretionary matching contribution to
     * participants … eligible for the safe harbor contribution", Polish
     * National Credit Union, whose safe harbor is not that match) */
    const aboutMatch = SHM_ABOUT_MATCH.test(s) && (SHM_ABOUT_TIGHT.test(s) || !/\bdiscretionary\b/i.test(s));
    if ((!aboutMatch && !SHM_SH_CONTRIB.test(s)) || SHM_REFUSE.test(s)) continue;
    let p = shmParseRates(s), at = a, span = b - a;
    /* a "safe harbor contribution" that never says match qualifies when the
     * SENTENCE says the base is what the participant defers ("of compensation
     * deferred", Saint Agnes) or when two tiers are stated — "100% of the first
     * 1%, plus 50% of the next 5%" (CDL 1000, Essen Medical) is the match's
     * shape and no nonelective contribution is ever written that way */
    if (p && !aboutMatch && !SHM_OF_DEFERRALS.test(p.head) && !SHM_OF_DEFERRALS.test(s)
        && !/\b(?:compensation|pay) (?:that (?:a|the) participant )?(?:deferred|contribut\w+)\b|\bcontributed to the plan\b/i.test(s)
        && p.tiers < 2) p = null;
    let f = p && p.formula;
    if (!aboutMatch && !f) continue;
    // "…will make a QACA safe harbor matching contribution to the Plan. The
    // Company made … a 100% match of the participants first 1.0% …" — the
    // rates may sit in the NEXT sentence, which must itself be about the match
    // — or two sentences on: Captech's "The safe harbor matching contribution
    // is equal to a percentage of the participant’s contributions. For the
    // year ended December 31, 2025, the Company contributed 100% of the first
    // 3% and 50% of the next 2% …". Each must be about a contribution and
    // pass the same refusals; the statutory bounds still judge the rates.
    if (!f && aboutMatch && !/\d\s?(?:%|percent)|\bpercent\b/i.test(shmNormalize(s))) {
      let from = b;
      for (let k = 0; k < 2 && !f; k++) {
        const n2 = sentAt(from + 1);
        // …nor a per-group LIST ("…as described below. Indianapolis Union: 100%
        // of the first 3% … plus 70% of the next 3% …, and 50% of the next 2%")
        if (n2.a <= from - 1 || n2.s.length > 700 || (boiler && boiler.test(n2.s)) || SHM_REFUSE.test(n2.s) || /\bdiscretionary\b/i.test(n2.s)
            || /^\s*[A-Z][\w .,&'’-]{2,60}:\s/.test(n2.s) || /\bas (?:described|follows|set forth) below\b/i.test(s)) break;
        if (/\bmatch|\bcontribut|\bdeferr/i.test(n2.s)) {
          const f2 = shmParseRates(n2.s);
          if (f2) { f = f2.formula; span = n2.b - a; }
        }
        from = n2.b;
      }
    }
    if (f) {
      // "For Lincoln Energy and Lincoln Terminal employees, the Company makes
      // safe harbor matching contributions of …" — one group's formula
      const g = s.trim().match(SHM_GROUP);
      // …or inside it: "…of eligible compensation that a NON-UNION participant
      // contributes" (Jadex, whose union employees get a different formula)
      const g2 = !g && s.match(/\b(non[- ]?union|union|hourly|salaried|non[- ]?bargaining(?: unit)?|bargaining unit) (participant|employee)s?\b/i);
      if (g) f += ` (for ${g[1].replace(/^the /i, "")}, per the filing)`;
      else if (g2) f += ` (for ${g2[1].toLowerCase()} ${g2[2].toLowerCase()}s, per the filing)`;
      return { formula: f, idx: at, span, kind: "rates" };
    }
    if (!named) {
      const enh = /\benhanced\b/i.test(s);
      if (!enh && /\bbasic (?:safe[- ]?harbou?r )?match(?:ing)?\b|safe[- ]?harbou?r basic match|401\s?\(k\)\s?\(12\)\s?\(B\)\s?\(i\)/i.test(s))
        named = { formula: "100% of the first 3% of pay + 50% of the next 2% (the statutory basic safe harbor match the filing names)", idx: a, span: b - a, kind: "basic" };
      else if (!enh && /\bQACA (?:safe[- ]?harbou?r )?basic match|qualified automatic contribution arrangement[^.]{0,40}?\bbasic match/i.test(s))
        named = { formula: "100% of the first 1% of pay + 50% of the next 5% (the statutory QACA basic match the filing names)", idx: a, span: b - a, kind: "qaca" };
      else if (enh && /enhanced (?:safe[- ]?harbou?r )?match|safe[- ]?harbou?r enhanced match/i.test(s) && !/\d\s?(?:%|percent)/i.test(shmNormalize(s)))
        named = { formula: "Safe harbor enhanced match — rates not stated in the audited notes", idx: a, span: b - a, kind: "enhanced" };
    }
  }
  return named;
}

/* v201 — THE VESTING QUOTE FALLBACK WAS FIRST-WINS, AND THE FIRST SENTENCE IN
 * THE DOCUMENT IS OFTEN NOT THE RULE.
 *
 * The 09:0xZ ship gave the display a guard, `vestingQuoteOk`, that withholds a
 * quote stating a DIFFERENT plan rule under a vesting heading — a loan limit, a
 * plan amendment, a withdrawal suspension. 41 plans / 226,729 participants are
 * withheld by it and NONE of them carries a vesting label, so for those readers
 * the page now says "not stated in the audited notes".
 *
 * Reading all 41 filings (20:1xZ: the whole population, not a sample) found
 * that **24 plans / 172,406 participants DO state a publishable rule somewhere
 * in the filing** — the extractor simply selected the wrong sentence, because
 * all four quote fallbacks below are `if (!out.vestingText)`: whichever
 * candidate the loop reaches FIRST wins, and nothing afterwards can displace it
 * however much better it is.
 *
 * THE ORACLE IS THE SHIPPED GUARD ITSELF, which is why this needs no new
 * judgment: a sentence the guard REJECTS is one no reader will ever see, so
 * replacing it costs nothing; a sentence it ACCEPTS is one the display has
 * already agreed may be published.
 *
 * TWO CONDITIONS, AND BOTH ARE WHAT MAKES THE CHANGE UNABLE TO HARM:
 *   (1) `!out.vesting` — no label was settled. Every other consumer of
 *       `vestingText` gates on a label being present (app.js:2845's graded-rate
 *       enrichment needs `isGraded`; audit-data:296's cliff cross-check needs a
 *       `N-year cliff`; audit-data:259's Immediate check needs `Immediate`), so
 *       restricting the upgrade to the no-label class puts it beyond all of
 *       them and leaves exactly the measured population.
 *   (2) the stored quote must be guard-REJECTED and the candidate ACCEPTED.
 *       So a published quote can never change: the only quotes this can touch
 *       are the ones currently reaching nobody. **The change can only ADD a
 *       published quote. It cannot alter or remove one.** That is structural,
 *       not sampled.
 *
 * AND THE GUARD IS ASKED OF `cap(s)`, NOT `s` — the 300-character truncation is
 * what the page receives, and a truncated sentence can lose the clause the
 * guard accepted it for. *Measure through the function the page calls, with the
 * argument the page passes.*
 *
 * It stays first-wins WITHIN the accepted set: once an accepted quote is
 * stored the predicate is false forever after, so the earliest acceptable
 * sentence wins and the selection is deterministic.
 *
 * A FOURTH CONDITION WAS WRITTEN AND THEN DELETED, by the rule that a condition
 * which can never be the only protection proves nothing: `!!out.vestingText`.
 * Every call site reads `(!out.vestingText || vestingQuoteUpgrade(out, cap(s)))`,
 * so the disjunct SHORT-CIRCUITS and this function is never reached with an
 * empty stored quote. It would have been three lines of untestable machinery.
 *
 * `docs/accuracy-log.md` 2026-10-04 (20:1xZ). */
export function vestingQuoteUpgrade(out, candidate) {
  return !out.vesting
    && !vestingQuoteOk(out.vestingText) && vestingQuoteOk(candidate);
}

/* ---- v213: the third match-quote fallback's own machinery ----------------
 *
 * A TWO-COLUMN PAGE AND A FLATTENED TABLE ARE THE SAME DEFECT once the
 * extractor's `\s+ -> " "` has run: words on opposite sides of a layout gutter
 * are WELDED into one sentence, and by the time any guard sees the result it
 * reads as well-formed prose. Goldman Sachs' notes are two-column and produce
 *   "Restricted from transferring into or out of the Stock Fund during The Plan
 *    offers a dollar-for-dollar Matching Contribution on certain periods in
 *    accordance with the firm's compliance participants' elective deferrals up
 *    to 6% of Safe Harbor procedures designed to avoid violations…"
 * which passes `matchQuoteOk` and says nothing the filing says. JHM Hotels is
 * worse: its gutter welds two columns into "a safe harbor match of 100 4
 * percent of eligible compensation" — *the weld INVENTED a number*.
 *
 * A FILING-LEVEL GUTTER SHARE CANNOT SEE IT (Goldman 19.6%, Amgen 21.4%,
 * Intermountain 28.0% — the good and the bad are indistinguishable), and
 * marking each gutter with a sentinel PERTURBS the text: it moved `cap()`'s
 * 300-character boundary and flipped `matchQuoteOk`'s verdict on Intermountain.
 * So the witness is taken without touching the text at all — for every PROSE
 * gutter in the RAW filing, record the three words before and the three after
 * as they will read once flattened. A sentence containing one of those phrases
 * crossed a gutter. Measured: 13 plans / 146,343 readers, ALL THIRTEEN READ,
 * and every one is damaged.
 *
 * Both sides must carry PROSE (>=3 letters), or a numeric table's own columns
 * weld every row into a phrase and the set explodes; the table is caught
 * anyway, through the HEADER row that names its columns. */
export function matchWeldPhrases(raw) {
  const out = new Set();
  for (const ln of String(raw || "").split("\n")) {
    const segs = ln.split(/[ \t]{4,}/).map((s) => s.trim()).filter(Boolean);
    if (segs.length < 2) continue;
    for (let i = 0; i + 1 < segs.length; i++) {
      if ((segs[i].match(/[A-Za-z]/g) || []).length < 3) continue;
      if ((segs[i + 1].match(/[A-Za-z]/g) || []).length < 3) continue;
      const p = [...segs[i].split(/\s+/).slice(-3), ...segs[i + 1].split(/\s+/).slice(0, 3)].join(" ");
      if (p.split(" ").length >= 4) out.add(p);
    }
  }
  return out;
}
/** The weld phrase a candidate sentence crosses, or null. */
export function crossesWeldPhrase(sentence, phrases) {
  for (const p of phrases) if (sentence.includes(p)) return p;
  return null;
}

/* A VESTING SENTENCE IS NOT A MATCH SENTENCE, AND `matchQuoteOk` CANNOT SAY SO
 * — by design. Its `RATE_IN_MATCH_POSITION` test short-circuits BEFORE
 * `MENTIONS_VESTING`, which is right for its original job (a sentence stating a
 * match rate that also mentions vesting keeps its quote) and wrong for a
 * selector keyed on the match word alone: Qualcomm's "Participants vest in the
 * Company's matching and discretionary contributions … at the rate of 50% on
 * the first anniversary date" passes it. 31 plans / 64,355 readers, and reading
 * all of them, 28 are vesting schedules. The three it costs are match
 * statements using "vested" as an ADJECTIVE ("100% vested matching
 * contributions for the first 4% of salary deferral" — McFarland Clinic,
 * 1,843 + Iowa Network 553 + Travis Credit Union 874 = 3,270 readers). This
 * arm ADDS a claim, so refusing on ambiguity is the conservative direction. */
export const MQ3_VEST = /\bvest(?:s|ed|ing)?\b|\bnon-?forfeitable\b/i;
/* THE MATCH IS GONE, STATED IN THE SENTENCE ITSELF. The bad case is PRESENT,
 * not inferred from an absence: Quarles & Brady "amended to set the
 * nondiscretionary profit sharing contribution percentage to 7% … and to remove
 * matching contributions", PAE "elected not to make any safe harbor or matching
 * contributions", Tecumseh "eliminated the Company match and instituted a
 * qualified non-elective contribution equal to 10%". In each the rate in the
 * sentence belongs to something that is not the match. */
export const MQ3_NO_MATCH = new RegExp([
  "(?:remove|removing|removal of|eliminat\\w+|discontinu\\w+|suspend\\w+|sunset\\w*|freez\\w+|ceas(?:e[sd]?|ing))[^.]{0,60}?match",
  "(?:elected|chose|decided|opted) not to (?:make|contribute|provide)[^.]{0,60}?match",
  "(?:there (?:were|was|are|is)|made) no [^.]{0,60}?match(?:ing)? contributions?",
  "match(?:ing)? contributions? (?:were|was|are|is) (?:not|no longer)",
  "prior to the (?:plan )?termination date",
].join("|"), "i");
/* A CAP STATED AS A NEGATIVE IS NOT AN ABSENCE, and three of the first ten
 * members the rule above refused were exactly that: "There will be no matching
 * contribution in excess of 5% of the compensation" (Producers Dairy, 1,813),
 * "will not make matching contributions on matchable contributions that exceed
 * 6%" (B. Fernandez, 999), "will not make Matching Contributions on a
 * Participant's Salary Deferral Contributions above 4%" (Home Orthopedics,
 * 163). All three state the plan's cap and must be published. */
export const MQ3_MATCH_CAP = /\b(?:no|not)\b[^.]{0,50}?match\w*[^.]{0,80}?(?:in excess of|exceeds?|exceeding|above|over)\b/i;
/* A COMBINED HEADING WELDED TO THE OTHER HALF'S SENTENCE. "Employer match and
 * profit sharing contributions – The University makes contributions … at a rate
 * of 10% of compensation" (University of San Francisco, 3,937) and Santiam
 * Memorial (915): the heading names both, the body states the PROFIT-SHARING
 * rate, and a reader would take 10% for the match. Exactly 2 plans / 4,852
 * readers, kept because a WRONG published claim outranks a missing one at any
 * size. The wider version of this screen — "the match word occurs only in the
 * first 70 characters" — was REFUTED by reading it: 495 plans / 774,534
 * readers, and every member read is a complete match statement. */
export const MQ3_COMBINED_HEAD = /^(?:…\s*)?(?:employer |company )?match(?:ing)? and (?:profit[- ]sharing|non-?elective)(?:[a-z ]{0,20})contributions?\b/i;
/* THREE OF THE SHIPPED LOOPS' REJECTIONS ARE DELIBERATELY ABSENT, every one
 * because the leave-one-out reading said so rather than because it was
 * convenient.
 *
 * THE LENGTH FLOOR IS GONE, NOT LOWERED. The shipped loops refuse `s.length <=
 * 60`, and all SIX sentences that refuses on this population are complete match
 * statements — "The Company matches 50%, up to 6%, of employee deferrals."
 * (Jubitz, 57 characters), "The Organization matches 3% of the employee
 * deferrals." (54). A floor of 25 was written instead and then removed as dead
 * machinery: the SHORTEST sentence this arm accepts anywhere in the population
 * is 38 characters, so no plan's answer depends on it, and the first short
 * sentence it ever refused would be a true one, because `matchQuoteOk` already
 * requires a rate in match position and no heading fragment carries one. *A
 * condition that can never be the only protection reads as a guard and is dead
 * code* — asserted over the population by `match-quote3-gate.mjs` instead.
 *
 * `ACCT_MECH` is INERT — removing it changes no plan's answer, since
 * `matchQuoteOk`'s own ACCOUNT_MECHANICS covers the class — and so is omitted
 * on the same ground.
 * `!HAS_RATE && (OTHER_TOPIC || DOLLAR_TOTAL)` refuses FOUR plans / 2,859
 * readers and all four state the match in DOLLARS and are true ("a matching
 * contribution of $100 per month", Fedway; "$0.50 on each dollar contributed",
 * Inland; "up to $25 for each payroll period", Marathon Coach) — DOLLAR_TOTAL's
 * `contributions? of \$` arm reads a dollar RATE as a year's TOTAL. Dropping it
 * re-opens the El Valor exposure `lib-quote.mjs` records (a year's total
 * published as a formula through LEADIN_RATE's "equal to $29,342"), so that was
 * screened over the whole accepted population: 4 picks carry a "totaling $…"
 * clause and THREE state a real rate beside it, the fourth being the
 * combined-heading case refused above. The exposure is measured, not assumed. */
export const MQ3_REFUSE = [
  ["vest", (s) => MQ3_VEST.test(s)],
  ["no-match", (s) => MQ3_NO_MATCH.test(s) && !MQ3_MATCH_CAP.test(s)],
  ["combined-head", (s) => MQ3_COMBINED_HEAD.test(s)],
];

/* THE DIFFERENTIAL'S NARROWING, AND IT SUPERSETS THE ARM BY CONSTRUCTION.
 * `match-arm-diff.mjs` narrows on a NAMED EXPORTED predicate of the flattened
 * filing text, so the arm — which also needs `sentence()` and the raw text's
 * line breaks — cannot be the predicate itself. This is its envelope, and the
 * supersetting is an argument rather than a sample:
 *
 *   with `hasFormula = false` every branch of `matchQuoteOk` but
 *   `RATE_IN_MATCH_POSITION` RETURNS FALSE, so the arm can only ever store a
 *   sentence for which that test is true; it is a plain substring search and
 *   therefore MONOTONE, so it is also true of any WINDOW containing that
 *   sentence. `sentence()` never reaches further than ~300 characters either
 *   side of the match word it was given, so the window below contains whatever
 *   sentence the arm would have picked.
 *
 * Every refusal is deliberately ABSENT here: a narrowing must be WIDER than the
 * change, and adding the refusals would make it narrower and could exclude a
 * filing the arm reaches. `--discharge` re-runs excluded filings unnarrowed and
 * must find 0 differences. */
export function mq3Candidate(flatText) {
  const t = String(flatText || "");
  const re = /\bmatch(?:es|ed|ing)?\b/gi;
  let m;
  while ((m = re.exec(t))) {
    if (rateInMatchPosition(t.slice(Math.max(0, m.index - 320), m.index + 340))) return true;
  }
  return false;
}

/* v219: A RECORDKEEPER CHANGE STATED IN THE AUDITED NOTES (2026-12-22, MasTec).
 *
 * The published recordkeeper is chosen from Schedule C item 2 by score, and a
 * plan that CHANGES recordkeeper mid-year files BOTH firms coded 15 — so
 * compensation decides and a late-year change publishes the OUTGOING firm.
 * MasTec (29,836 participants) paid Merrill $990,513 and Schwab $15,550 and
 * read "Bank of America" while its own notes say "Effective October 1, 2025,
 * the Plan's trustee, custodian and recordkeeper was changed from Bank of
 * America Merrill Lynch ... to Schwab Retirement Plan Services, Inc. ...".
 * Schedule C amounts can never say which firm is CURRENT; the notes can.
 *
 * This returns `{from, to, eff, effText, quote}` only for a sentence that
 * states, in the PAST tense, a change OF THE RECORDKEEPER from one named firm
 * to a different named firm. It refuses, by measurement of the corpus:
 *  - a recordkeeper word that is not the changed role ("Change in Trustees and
 *    Record Keeper The Plan changed its trustee from ..." — a heading glued to
 *    a trustee-only sentence); the role must be the verb's subject, its object
 *    ("changed its trustee and recordkeeper from"), or "as record-keeper";
 *  - dates in the from/to slots ("for the period from January 1 to ...");
 *  - the future ("will transition", "expected to occur", "approved to change",
 *    "executed an agreement"), because a planned change is not a current one;
 *  - a from or to naming two DIFFERENT firms (ambiguous which is the keeper);
 *  - from and to resolving to the SAME firm (a rename: Great-West -> Empower).
 * The display decides separately whether the published name may yield to it
 * (`app.js`, only when the published name IS the outgoing firm). */
const RKC_MONTH = "(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\\.?";
const RKC_DATE = new RegExp(`\\b(${RKC_MONTH}\\s+\\d{1,2},?\\s+\\d{4}|${RKC_MONTH},?\\s+\\d{4}|\\d{1,2}\\/\\d{1,2}\\/\\d{4})`, "i");
const RKC_FIRMS = [
  [/FIDELITY|\bFID(?:ELITY)?\s+INV|\bFIIOC\b|\bFMR\b/i, "Fidelity"], [/VANGUARD/i, "Vanguard"], [/EMPOWER|GREAT[- ]WEST/i, "Empower"],
  [/ALIGHT|HEWITT/i, "Alight"], [/\bVOYA\b|\bING LIFE|\bVRIAC\b/i, "Voya"], [/SCHWAB/i, "Schwab"],
  [/T\.?\s*ROWE|TROWE/i, "T. Rowe Price"], [/PRINCIPAL/i, "Principal"],
  [/MERRILL|BANK OF AMERICA|\bBOFA\b/i, "Bank of America"], [/TRANSAMERICA/i, "Transamerica"],
  [/JOHN HANCOCK/i, "John Hancock"], [/PRUDENTIAL/i, "Prudential"], [/\bTIAA\b|TEACHERS INSURANCE AND ANNUITY/i, "TIAA"],
  [/\bADP\b/i, "ADP"], [/PAYCHEX/i, "Paychex"], [/ASCENSUS/i, "Ascensus"],
  [/NATIONWIDE/i, "Nationwide"], [/MILLIMAN/i, "Milliman"], [/CONDUENT/i, "Conduent"],
  [/NORTHWEST PLAN|\bNWPS\b/i, "NWPS"], [/LINCOLN/i, "Lincoln Financial"],
  [/MASS\s*MUTUAL|MASSMUTUAL/i, "MassMutual"], [/SENTINEL/i, "Sentinel"],
  [/VESTWELL/i, "Vestwell"], [/GUIDELINE/i, "Guideline"], [/BETTERMENT/i, "Betterment"],
  [/SLAVIC/i, "Slavic401k"], [/OneAmerica|ONE AMERICA/i, "OneAmerica"],
  [/MORGAN STANLEY/i, "Morgan Stanley"], [/WELLS FARGO/i, "Wells Fargo"], [/NEWPORT/i, "Newport"],
  [/MUTUAL OF AMERICA/i, "Mutual of America"], [/\bVALIC\b|COREBRIDGE/i, "Corebridge (VALIC)"],
  [/\bEQUITABLE\b|\bAXA\b/i, "Equitable"], [/STANDARD (?:INSURANCE|RETIREMENT)/i, "The Standard"],
  [/AMERICAN TRUST/i, "American Trust"], [/ALERUS/i, "Alerus"], [/\bOTTAWAY|\bJ\.?P\.? ?MORGAN/i, "J.P. Morgan"],
];
export function rkFirm(name) {
  const s = String(name || "");
  for (const [re, b] of RKC_FIRMS) if (re.test(s)) return b;
  return s.toUpperCase().replace(/[^A-Z0-9& ]/g, " ")
    .replace(/\b(?:INC|LLC|L L C|CO|CORP|CORPORATION|COMPANY|THE|LP|LLP|NA|N A|LTD|USA|U S A|U S)\b/g, " ")
    .trim().split(/\s+/).slice(0, 2).join(" ");
}
const RKC_ABBR = /(?:\b(?:Inc|Co|Corp|Ltd|LLC|L\.L\.C|N\.A|U\.S|U\.S\.A|Jr|Sr|St|No|P\.C|L\.P|LLP|Bros|Mr|Ms|Dr)|\b[A-Z])$/;
const RKC_STARTER = /^(?:The|This|These|Along|In|As|All|Effective|During|Participants?|Plan|A|An|Subsequent|Other|No|There|Contributions|Prior|On|Additionally|Also|Its|Such|Fees|Following|After|Upon|Certain)\b/;
/* end of the sentence that contains `i`, skipping abbreviation periods */
function rkcSentenceEnd(t, i) {
  const re = /[.;]\s+(?=[A-Z(“"0-9])/g;
  re.lastIndex = i;
  let m;
  while ((m = re.exec(t))) {
    if (m[0][0] === "." && RKC_ABBR.test(t.slice(Math.max(0, m.index - 6), m.index)) &&
      !RKC_STARTER.test(t.slice(m.index + m[0].length, m.index + m[0].length + 16))) continue;
    return m.index + 1;
  }
  return Math.min(t.length, i + 300);
}
function rkcSentenceStart(t, i) {
  const lo = Math.max(0, i - 320);
  const seg = t.slice(lo, i);
  const re = /[.;:]\s+(?=[A-Z(“"])/g;
  let m, at = -1;
  while ((m = re.exec(seg))) {
    if (m[0][0] === "." && RKC_ABBR.test(seg.slice(Math.max(0, m.index - 6), m.index))) continue;
    at = m.index + m[0].length;
  }
  return at === -1 ? lo : lo + at;
}
/* trim a captured firm phrase to the firm's name */
function rkcName(raw) {
  let s = String(raw || "")
    .split(/\s+-\s*\d{1,3}\s*-\s+/)[0]
    .split(/\s*[(“"”;]|,?\s+(?:respectively|respectfully|effective|as of|on (?=[A-Z][a-z]+\.? \d)|in (?=[A-Z][a-z]+\.? \d|\d{4})|during|beginning|commencing|starting|which|who|for (?:the|all|its)|as (?:the|its|a|plan|record|trustee|custodian|new|soon)|in connection|with (?:an|the|a|all)|at the|upon|along with|pursuant|following|concurrent(?:ly)?|prior to)\b/i)[0]
    // case-SENSITIVE cuts: a lower-case clause after "and" or a new sentence
    // ... and a sentence end: a period after an entity suffix or a lower-case
    // word, then a capital or a digit ("LLC. Significant changes", "LLC. 2025
    // 2024 Investment values certified $ ..."), never "T. Rowe" or "Inc. and"
    .split(/(?<=\b(?:Inc|LLC|L\.L\.C|Corp|Co|Company|Ltd|N\.A|FSB|LP|LLP|[a-z]{2,}))\.\s+(?=[A-Z0-9$])/)[0]
    .split(/,?\s+and\s+(?=[a-z])|\.\s+(?=[A-Z])(?=(?:The|This|These|Along|In|As|All|Effective|During|Participants?|Plan|A|An|Subsequent|Other|No|There|Contributions|Prior|On|Additionally|Also|Its|Such|Fees|Following|After|Upon|Certain)\b)/)[0]
    .replace(/[.,\s]+$/, "")
    .trim();
  if (/^the\s+/i.test(s) && !/^the principal\b|^the standard\b|^the vanguard\b/i.test(s)) s = s.replace(/^the\s+/i, "");
  return s;
}
/* "Teachers Insurance and Annuity Association" is ONE firm; "Schwab and
 * Milliman" is two. Split on "and" only where the left side ends like an
 * entity or is itself a known house. */
const RKC_ENTITY_END = /(?:Inc\.?|LLC|L\.L\.C\.?|Company|Bank|N\.A\.?|Corporation|Corp\.?|Trust|Services|Group|Ltd\.?|America|Solutions|[A-Z]{3,})$/;
function rkcParts(s) {
  const out = [];
  // ", Inc." / ", LLC" belong to the name before them, never start a new one
  const flat = String(s).replace(/,\s+(?=(?:Inc|LLC|L\.L\.C|N\.A|NA|Co|Corp|Ltd|LP|LLP|FSB)\b)/g, " ");
  for (const piece of flat.split(/\s*,\s+(?=[A-Z])/)) {
    const bits = piece.split(/\s+and\s+(?=[A-Z])/);
    let cur = bits[0];
    for (let k = 1; k < bits.length; k++) {
      if (RKC_ENTITY_END.test(cur) || RKC_FIRMS.some(([re]) => re.test(cur))) { out.push(cur); cur = bits[k]; }
      else cur += " and " + bits[k];
    }
    out.push(cur);
  }
  return out.filter((x) => x.length > 1 && rkFirm(x));
}
const RKC_ROLE = "(?:record[- ]?keep(?:er|ers|ing)|record keep(?:er|ers|ing))";
const RKC_VERB = "(?:changed|transitioned|switched|converted|moved|transferred|replaced|completed a (?:transition|conversion|change))";
export function extractRkChange(text) {
  const t = String(text || "").replace(/[​-‏﻿]/g, "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  // the change clause: role word attached to a change verb, then "from X to Y"
  const shapes = [
    // subject: "the Plan's trustee, custodian and recordkeeper was changed from"
    new RegExp(`${RKC_ROLE}(?:\\s+services?|\\s+providers?|\\s+responsibilities)?(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+|\\s*\\/\\s*)(?:and\\s+)?(?:the\\s+)?(?:trustee|custodian|third[- ]party administrator|administrator|custodial|trustee\\/custodian|for the assets of the Plan|of the Plan|services?|providers?)){0,4}\\s+(?:was |were |has been |have been |had been )?${RKC_VERB}\\s+(?:from)\\s+`, "gi"),
    // object: "changed its trustee and recordkeeper from", "transitioned recordkeepers from"
    new RegExp(`\\b${RKC_VERB}\\s+(?:(?:its|their|the|Plan|Plan's|plan|of|a|in|to)\\s+)*(?:(?:trustee|custodian|custodians|third[- ]party administrator|administrator|custodial|asset|payroll|related|service|and|,|\\/)\\s*)*${RKC_ROLE}(?:\\s+(?:and|services?|providers?|functions|responsibilities|custodial|trustee|custodian|related|service|provider|,|\\/)\\b\\s*)*\\s*from\\s+`, "gi"),
  ];
  const cands = [];
  for (const re of shapes) for (const m of t.matchAll(re)) cands.push({ i: m.index, j: m.index + m[0].length });
  // "The Plan changed from VALIC to Newport Group as record-keeper"
  for (const m of t.matchAll(new RegExp(`\\b${RKC_VERB}\\s+from\\s+(?=[^.]{2,150}?\\s+to\\s+[^.]{2,120}?\\s+as\\s+(?:the\\s+)?(?:Plan's\\s+)?(?:new\\s+)?${RKC_ROLE})`, "gi")))
    cands.push({ i: m.index, j: m.index + m[0].length });
  cands.sort((a, b) => a.i - b.i);
  for (const { i, j } of cands) {
    const end = rkcSentenceEnd(t, j);
    const tail = t.slice(j, end);
    const ft = tail.match(/^(.{2,150}?)\s+to\s+(.{2,160})/);
    if (!ft) continue;
    const fromRaw = ft[1], toRaw = ft[2];
    if (!/^[A-Z“"]/.test(fromRaw) || !/^(?:the\s+)?[A-Z“"]/.test(toRaw)) continue;
    if (RKC_DATE.test(fromRaw.slice(0, 20)) || /^\d/.test(fromRaw) || RKC_DATE.test(toRaw.slice(0, 20))) continue;
    const from = rkcName(fromRaw), to = rkcName(toRaw);
    if (from.length < 2 || to.length < 2) continue;
    // two firms on one side, unless they are one firm ("Schwab RPS and Charles Schwab Trust Bank")
    if (/\bfrom\b/i.test(fromRaw)) continue; // two role clauses folded into one ("X and Custodian from Y to Z")
    const tf = new Set(rkcParts(to).map(rkFirm)), ff = new Set(rkcParts(from).map(rkFirm));
    if (tf.size !== 1) continue;
    const toFirm = [...tf][0];
    if (ff.has(toFirm)) continue; // a rename or an internal entity move
    let s0 = rkcSentenceStart(t, i);
    // no sentence boundary near (a heading or a page header glued on): open
    // at the nearest temporal lead-in, else at the clause, marked as cut
    let lead = "";
    if (i - s0 > 170) {
      const w = t.slice(i - 170, i);
      const lm = [...w.matchAll(/\b(?:Effective|On|During|In|As of|Subsequent to|Beginning|Prior to)\b/g)].pop();
      if (lm) s0 = i - 170 + lm.index; else { s0 = i; lead = "…"; }
    }
    // a page footer glued on ("... Inc. - 12 - Supplemental Schedule ...")
    const sent = lead + t.slice(s0, end).replace(/\s+-\s*\d{1,3}\s*-\s+.*$/, "").replace(/\s+\d{1,2}\.$/, "").trim();
    const after = t.slice(end, end + 240);
    if (/\b(?:will|shall|expected to|expects to|is scheduled|are scheduled|plans? to|intends? to|anticipated|executed an agreement|approved (?:to|a|the)|has selected|selected|is in the process)\b/i.test(sent)) continue;
    if (/^\s*(?:The|This) (?:transition|change|conversion|transfer)[^.]{0,60}\b(?:is expected|will|is scheduled)\b/i.test(after)) continue;
    const dm = sent.match(new RegExp(`\\b(?:effective|as of|on|beginning|commencing|starting|in|during)\\s+(?:the\\s+)?(${RKC_DATE.source.slice(3, -1)})`, "i"));
    // a year alone ("During 2025, ... transitioned from X to Y") is kept as a
    // YEAR, and the page says "during 2025", never a made-up day
    const dy = dm ? null : sent.match(/\b(?:in|during)\s+(?:the\s+)?(?:(?:plan|calendar|fiscal)\s+year\s+)?((?:19|20)\d\d)\b(?!\s*(?:and|through|to|-)\s*\d)/i);
    const effText = dm ? dm[1] : dy ? dy[1] : null;
    return {
      from, to, toFirm, fromFirms: [...ff],
      // what the page prints: the house where one is known, else the filed name
      toName: RKC_FIRMS.some(([re]) => re.test(to)) ? toFirm : to,
      ...(effText ? { effText, eff: rkcIso(effText) } : {}),
      quote: sent.length > 420 ? sent.slice(0, 417) + "…" : sent,
    };
  }
  return null;
}
const RKC_MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function rkcIso(s) {
  if (/^(?:19|20)\d\d$/.test(s)) return s;
  let m = s.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m && RKC_MON[m[1].toLowerCase()]) return `${m[3]}-${String(RKC_MON[m[1].toLowerCase()]).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  m = s.match(/^([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})$/);
  if (m && RKC_MON[m[1].toLowerCase()]) return `${m[2]}-${String(RKC_MON[m[1].toLowerCase()]).padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return undefined;
}

/* v208: THE THIRD ARGUMENT IS THE PLAN YEAR, AND WITHOUT IT THERE IS NO DATE
 * TEST AT ALL. `{pyb, pye}` exactly as `build-data.mjs` writes them; the roth
 * and after-tax arms use it to skip a candidate sentence whose grant is not yet
 * effective. Every existing caller passes two arguments and therefore gets
 * `{pyeY: 0}`, which fails OPEN — the arms behave exactly as they did at v207.
 * That is deliberate and it is also a LIMIT worth stating: `parser-gate.mjs`,
 * `roth-pairing-test.mjs` and `trace-filing.mjs` pass no plan year, so the date
 * test is INERT in them and they cannot witness this change. The instruments
 * that can are `scripts/tax-flag-gate.mjs` (which now carries each plan's own
 * `pyb`/`pye` out of the store) and `scripts/effective-date-test.mjs`.
 * `docs/accuracy-log.md` 2026-11-22. */
export function extractPlanFeatures(text, sponsorName = "", planYear = {}) {
  const PYE = planYearEnd(planYear && planYear.pyb, planYear && planYear.pye);
  // zero-width characters survive \s normalization and shipped inside quotes
  // (R.H. White's eligibility quote began with U+200B); strip them first so
  // every offset below is computed on the same clean text
  const t = text.replace(/[​-‏﻿]/g, "").replace(/\s+/g, " ");
  const out = {};
  // form-page boilerplate that must never pass as a plan-description note
  // form-question text mentions "matching contributions" as a checkbox
  // option (21b) — 30,795 false "quotes" shipped before these markers were
  // vetoed (found by hourly due diligence 2026-07-27)
  const BOILER = /_{3,}|provide explanation|part [ivx]+\b|schedule [a-z]\b|check(?:box| the box| all boxes)|see instructions|yes ?\/ ?no|permissive aggregation|design[- ]based safe harbor|\b2[01][abc]\b|complete this item|\bX\b ?(?:Yes|No)|(?:Yes|No) ?\bX\b/i;
  const clean = (s) => s
    // page-heading glue: strip the date ONLY as part of the heading block —
    // a blanket date removal ate real dates mid-sentence ("During the year
    // ended December 31, 2022, the Company…" became "the year ended ,")
    .replace(/\b[\w .,]{0,60}Notes? to Financial Statements\b(?:[\s,]*December 31, 20\d\d(?: and 20\d\d)?)?/gi, " ")
    .replace(/\bNote \d+ ?[-–—] ?[^.]{0,60}\((?:Continued|concluded)\)/gi, " ")
    .replace(/\s{2,}/g, " ").trim();
  const cap = (s, n = 300) => (s.length > n ? s.slice(0, n - 3) + "…" : s);
  const sentence = (idx, span = 0) => {
    let a = t.lastIndexOf(". ", idx); a = a === -1 ? Math.max(0, idx - 220) : a + 2;
    let b = t.indexOf(". ", idx); b = b === -1 ? Math.min(t.length, idx + 280) : b + 1;
    // bullet lists parse as one endless "sentence" — window the excerpt so
    // the quote always contains the FULL matched span (through the last
    // tier), not just its start (audit-verified: formula ⊆ quote)
    const end = idx + span;
    if (end + 20 > b) b = Math.min(t.length, end + 20);
    let cut = false;
    // trim leading context on long windows, but NEVER past the match head —
    // trimming to (end − 250) kept the last tier while cutting the leading
    // "100% of", so a dozen quotes started mid-word AFTER the very number
    // they existed to prove; the cap stretches instead when the formula
    // span itself is long
    if (end - a > 270) { const a0 = a; a = Math.max(a, Math.min(idx, end - 250)); cut = a > a0; }
    const s = clean(t.slice(a, b)).replace(/^[a-z]/, (c) => c.toUpperCase());
    return cap((cut ? "…" : "") + s, Math.max(300, span + 60));
  };

  // ---- employer match formula ----
  // some auditors spell every number out — "a safe-harbor match of one
  // hundred percent of the first one percent and fifty percent of the next
  // five percent" (O'Neal Steel). The head/tier patterns accept the words
  // and W() renders them as digits; quotes stay verbatim from the filing.
  const W = (x) => ({ "one hundred": 100, "seventy five": 75, "twenty five": 25, fifteen: 15, fifty: 50, forty: 40, thirty: 30, twenty: 20, sixty: 60, ten: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 }[String(x).toLowerCase().replace(/-/g, " ")] ?? +x);
  const mf =
    // v199 FIRST, because it is the most SPECIFIC shape: a mixed fraction is
    // one number and every arm below reads its denominator as the rate.
    mfMixedFraction(t) ||
    // "safe harbor matching contribution equal to 100% up to 3% and 50%
    // up to an additional 2%" — QACA phrasing with no "of <deferrals>"
    t.match(/match(?:ing|ed)?[^.]{0,120}?equal to (\d{1,3}(?:\.\d+)?) ?(?:percent|%) up to (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i) ||
    // bullet-style benefit summaries: "Up to 3% of eligible compensation,
    // calculated as 100% Company match on the first 3% of associate
    // deferrals" (Capital One) — the cap bullet must not become the rate
    t.match(/calculated as (\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:company )?match(?:ing)? on the first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i) ||
    t.match(/match(?:ing|ed)?[^.]{0,140}?(\d{1,3}(?:\.\d+)?|one hundred|seventy[- ]five|twenty[- ]five|fifteen|fifty|forty|thirty|twenty|sixty|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%) (?:of|on) (?:the )?first (\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%)/i) ||
    t.match(/(\d{1,3}(?:\.\d+)?) ?(?:percent|%) match(?:ing)?[^.]{0,80}?(?:up to|on the first) (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i) ||
    // "matching contribution ... equal to 100% of ... deferral contributions
    // up to 6% of ... compensation" (Black Hills style — no "first")
    // "up to a 1%" — without the optional article the engine backtracks
    // into pairing the wrong numbers (QACA filings extracted "1% of the
    // first 6%" instead of "100% of the first 1%")
    // enumerated clauses — "a) a matching contribution of 100% of
    // participant contributions for the first 1% of … base compensation
    // and b) … 50% … up to the next 5%" (Rotary) — "for the first" binds
    // the head; without it the maximum-of shape below grabs clause b)'s
    // rate with the 6% total cap ("50% of the first 6%")
    t.match(/match(?:ing|ed)?[^.]{0,160}?(\d{1,3}(?:\.\d+)?|one hundred|seventy[- ]five|twenty[- ]five|fifty|twenty) ?(?:percent|%) of [^.]{0,80}?(?:for|on|attributable to|up to) the first (\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%)/i) ||
    // v56 S&P sweep widened the cap vocabulary and gaps: "(not exceeding 6%
    // of compensation)" (Accenture), "which are not over 6%" (Kenvue),
    // "up to the lesser of 4% … or $7,200" (Gartner), a parenthetical
    // between rate and "of" ("100% (Company Match) of …" Synchrony)
    t.match(/match(?:ing|ed)?[^.]{0,160}?(\d{1,3}(?:\.\d+)?|one hundred|seventy[- ]five|twenty[- ]five|fifty|twenty) ?(?:percent|%) (?:\([^)]{0,30}\) )?of [^.]{0,140}?(?:up to|not to exceed|not exceeding|not in excess of|(?:which |that )?(?:is |are )?not over|(?:that )?do(?:es)? not exceed|to a maximum of|with a match(?:ing)? limit of|maximum[^.]{0,60}? of) (?:the lesser of )?(?:an? |the first )?(\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%) of/i) ||
    // "matching contributions of 100 percent up to a maximum of six percent"
    // (Eversource) — no "of <deferrals>" between the rate and the cap
    t.match(/match(?:ing|ed)? contributions? of (\d{1,3}(?:\.\d+)?|one hundred|fifty) ?(?:percent|%) up to a maximum of (\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%)/i) ||
    // "100% on up to 4% of an employee's compensation" (Campbell's)
    t.match(/match(?:ing|ed)?[^.]{0,120}?(\d{1,3}(?:\.\d+)?|one hundred|fifty) ?(?:percent|%) on up to (\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%)/i) ||
    // auditor template with no "match" word — "The Company contributed 25
    // percent of the first 3 percent of eligible compensation that a
    // participant contributed" (Rental One, Rabun Gap); the trailing
    // participant-deferral anchor is what makes it a match, not an NEC
    // …and its bare-verb spelling. R.H. White files "The Company contribute
    // 50 percent of the first 6 percent of base compensation that a
    // participant contributes to the Plan" — a filer typo that hid a plain
    // 50%-of-6% match behind subject-verb disagreement. The participant-
    // deferral anchor still does the work of proving it is a match.
    t.match(/(?:company|employer|school|organization|foundation|sponsor)[^.]{0,40}?contribut(?:es|ed|e) (\d{1,3}(?:\.\d+)?) ?(?:percent|%) of (?:the )?first (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of [^.]{0,90}?(?:that (?:a|the|each) participant contribut|compensation|pay|wages)/i) ||
    // v198 — THE POSSESSIVE AND THE TRAILING KEYWORD. The owner asked why PSEG
    // quotes a match and shows no Formula line. Its sentence is
    //   "...contributes an amount equal to 50% of each Participant's first 8%
    //    of eligible compensation ... as its matching contribution"
    // and it defeats every arm above TWICE: the word "match" arrives AFTER the
    // numbers (all of them anchor on it BEFORE), and the possessive sits
    // between "of" and "first" (all of them allow only "the").
    //
    // Appended LAST and therefore provably additive: measured over every stored
    // matchText, 0 existing formulas change and 122 plans / 197,324
    // participants gain one. A fix for one phrasing is not a fix for the class,
    // so BOTH directions are here.
    mfWidened(t) ||
    // v199, APPENDED LAST and therefore provably additive: two connectors the
    // filers use that the chain above does not accept. Both anchored on
    // "equal to". Validated against the shipped chain as an oracle — see the
    // comment on mfEqualTo.
    mfEqualTo(t) ||
    mfEqualToWords(t) ||
    // v205, APPENDED LAST for the same reason the two above are: the word
    // "match" as a FINITE VERB rather than the head of a noun phrase.
    mfFiniteVerb(t);
  // spelled-out fraction rates: "one-half of the first 8% of base
  // compensation" (Opus Inspection) — map to a percentage
  const FRAC = { "one-half": 50, "one half": 50, "one-third": 33, "one third": 33, "one-quarter": 25, "one quarter": 25, "two-thirds": 67, "two thirds": 67 };
  const frac = !mf && t.match(/match(?:ing|ed)?[^.]{0,160}?\b(one[- ]half|one[- ]third|one[- ]quarter|two[- ]thirds)\b of the first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
  // dollar-phrased formulas: "dollar-for-dollar up to 4%", "50 cents per dollar
  // on the first 6%", "$1.00 for every dollar … up to 2%" (Kraft Heinz)
  // A percentage cap on a dollar-for-dollar match normally means percent OF
  // PAY. Meta's does not: "a dollar-for-dollar match, up to 50% of the IRS
  // employee deferral limit" caps the match at half the 402(g) dollar limit,
  // and reading it as a pay cap published "100% of the first 50% of pay" —
  // telling 93,515 participants their employer matches half their salary.
  // Report the ceiling the filing actually names.
  const dfm = !mf && t.match(/(?:dollar[- ]for[- ]dollar|(?:\$1(?:\.00)?|one dollar) for (?:each|every) dollar)[^.]{0,80}?(?:up to|on the first) (\d{1,2}(?:\.\d+)?) ?(?:percent|%)(?<tail>[^.]{0,60})/i);
  const dfLimit = dfm && /^\s*of (?:the |a )?(?:IRS|Internal Revenue|Code|statutory|annual|applicable|maximum|402\(?g\)?)/i.test(dfm.groups.tail);
  const df = dfm && !dfLimit ? { pct: 100, cap: null } : null;
  const cents = !mf && !df && t.match(/(\d{1,3}(?:\.\d+)?) ?cents (?:for|per|on) (?:each |every )?(?:\$1(?:\.00)?|dollar)[^.]{0,80}?(?:up to|on the first) (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
  /* v79: the same ratio written in DOLLARS rather than cents or words —
   * "$0.75 for each $1.00 of the first 6% contributed by a participant",
   * "$.50 per $1.00 of the participant's deferral contribution up to 5%".
   * The dollar-for-dollar reader above only matches an exact $1, and the cents
   * reader only matches the word "cents", so this very ordinary phrasing fell
   * through to quote-only. The numerator is dollars-per-dollar, so 0.50 is a
   * 50% match; anything above $1.00 per $1.00 is a >100% match, which exists
   * but is rare enough to bound at 300% rather than accept a typo. */
  /* v79: "N% of the participant's deferral UP TO M%" — the plain safe-harbor
   * phrasing, with an optional second tier "plus P% of deferrals from the next
   * Q%". The existing readers all expect "up to THE FIRST m%" or "on the first
   * m%"; without the word "first" the commonest match formula in the country
   * fell through to quote-only. 446 stored rows read like this, most of them
   * verbatim safe-harbor basic ("100% … up to 3% plus 50% … next 2%") or
   * enhanced ("100% … up to 4%"). */
  /* v221: the possessive is usually a TYPOGRAPHIC apostrophe in the filings
   * (Cencora, 21,967 readers: "equal to 100% of the participant’s
   * contributions up to 3% and 50% on the next 2%"), and the ASCII-only class
   * read nothing at all — the page said "no formula stated" over a plain
   * safe-harbor-basic match. The second tier is joined by "and" as often as
   * by "plus"; the gap must not cross another rate. */
  let shm = !mf && t.match(/(\d{1,3}(?:\.\d+)?)\s?(?:percent|%)\s*(?:of\s+)?(?:the\s+|each\s+)?(?:(?:participant['’]?s?['’]?|employee['’]?s?['’]?|eligible|salary|elective|annual|base|plan)\s+){0,3}(?:deferrals?|contributions?|compensation)?\s*up to\s+(?:the first\s+)?(\d{1,2}(?:\.\d+)?)\s?(?:percent|%)/i);
  /* …and two refusals the widening met on its first replay: a rate that is
   * itself a CEILING ("contributes an amount UP TO 50% of the participant’s
   * contribution", Nationwide Children's — 22,556 readers) is not a formula,
   * and a match "deposited to a SEPARATE PLAN" is not this plan's money. */
  if (shm && (/\bup to\s*$/i.test(t.slice(Math.max(0, shm.index - 10), shm.index))
      || /\b(?:separate|another|other) (?:defined contribution )?plan\b/i.test(t.slice(shm.index, shm.index + 320).split(/\.\s+[A-Z]/)[0]))) shm = null;
  /* v222: "…deferrals auto-escalate BY 1% UP TO 10% of plan compensation"
   * (Power Engineers, 4,542; Sensata, 2,447; ~25 plans) is the automatic-
   * increase feature, and this arm published it as the match "1% of the first
   * 10% of pay". A sentence that escalates the DEFERRAL and never says "match"
   * is not a match formula. */
  if (shm) {
    const shmS = t.slice(t.lastIndexOf(". ", shm.index) + 1, shm.index + 260).split(/\.\s+[A-Z]/)[0];
    if (/escalat|\bauto[- ]?(?:matic(?:ally)?[- ])?(?:increase|deferral increase)|\b(?:deferral|contribution) (?:rate |percentage )?(?:will )?(?:automatically )?increase|\bincrease[sd]? (?:by|at|in increments of)\b/i.test(shmS)
        && !/\bmatch/i.test(shmS)) shm = null;
  }
  const shmTier2 = shm && (t.slice(shm.index, shm.index + 220).match(/\bplus\s+(\d{1,3}(?:\.\d+)?)\s?(?:percent|%)[^.]{0,60}?(?:next|additional)\s+(\d{1,2}(?:\.\d+)?)\s?(?:percent|%)/i)
    || t.slice(shm.index, shm.index + 220).match(/\band\s+(?:then\s+)?(\d{1,3}(?:\.\d+)?)\s?(?:percent|%)[^.%]{0,60}?\bnext\s+(\d{1,2}(?:\.\d+)?)\s?(?:percent|%)/i));
  const dolRatio = !mf && !df && !cents && t.match(/\$\s?(\d?(?:\.\d{1,2})?|\d{1,2})\s*(?:for|per)\s+(?:each|every)?\s*\$\s?1(?:\.00?)?\b[^.]{0,90}?(?:up to|on the first|of the first)\s+(?:a\s+maximum\s+of\s+|the\s+first\s+)?(\d{1,2}(?:\.\d+)?)\s?(?:percent|%)/i);
  // match stated as a TABLE, not prose: "Employee Contribution | Employer
  // Match / First 2% of eligible compensation 100 % / Next 2% ... 50 %"
  // (Northrop Grumman). Table columns collapse onto one line in the
  // flattened text; require a nearby "match" so unrelated tables can't
  // masquerade as a formula.
  let mtab = null;
  if (!mf && !df && !cents) {
    const tabRe = /first (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of (?:eligible |annual |base )?(?:compensation|pay|earnings) (\d{1,3}) ?(?:percent|%)/gi;
    let c;
    while ((c = tabRe.exec(t))) {
      if (/match/i.test(t.slice(Math.max(0, c.index - 300), c.index))) { mtab = c; break; }
    }
  }
  // rate-after-tier prose: "the first 3% of salary deferrals are matched
  // 100%, and salary deferrals greater than 3% and up to 5% are matched at
  // a rate of 50%" (Berry Foundation) — mf's rate-first shapes can't bind it
  let minv = null;
  if (!mf && !df && !cents && !mtab) {
    minv = t.match(/first (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of [^.]{0,60}?(?:is|are) matched (?:at (?:a rate of )?)?(\d{1,3}(?:\.\d+)?) ?(?:percent|%)/i);
  }
  // DOLLAR-capped matches with no percent cap: "matched 50 percent of each
  // eligible participant's contribution, not to exceed $1,000 per year"
  // (Palo Alto), "matched 100% … up to $3,000" (Expeditors), "up to a
  // maximum employer contribution of $4,400" (F5), "100% of the
  // participants' elective deferral to $17,500" (MarketAxess). The IRS/
  // statutory-limit guard keeps 402(g)/catch-up dollar figures out.
  // "Participants who contribute at least 5% … received a matching
  // contribution of 5% of compensation" — contributing the threshold earns
  // the full flat match, i.e. 100% of the first N%
  const mcond = !mf && t.match(/contribute at least (\d{1,2}) ?(?:percent|%)[^.]{0,80}?match(?:ing)? contributions? of \1 ?(?:percent|%) of compensation/i);
  let mdol = null;
  if (!mf && !df && !cents && !mtab && !minv && !mcond) {
    mdol = t.match(/match(?:ing|ed)?[^.]{0,120}?(\d{1,3}(?:\.\d+)?|one hundred|fifty) ?(?:percent|%) of [^.]{0,120}?(?:contribution|deferral)s?[^.]{0,80}?(?:not to exceed|up to (?:a )?(?:maximum[^.]{0,50}?of )?|to ) ?\$ ?([\d,]{3,7})(?!\d)/i) ||
      /* v205 — "the LESSER OF <rate>% of <deferrals> OR $<cap>". The arm above
       * reads only forward-looking cap connectors ("not to exceed", "up to",
       * "to"); the lesser-of construction states the same two facts with the
       * plain conjunction "or", and Costco (279,798 readers) is the largest
       * plan in the whole no-match-statement class. Anchored on "lesser of" so
       * a bare "or $N" elsewhere in a sentence can never supply the cap.
       * THE CLAIM IS DELIBERATELY THE WEAKER ONE where a third term exists:
       * the New York Football Giants cap the match at the lesser of 50% of
       * deferrals, 2.5% of pay, OR $3,750, and the rendered formula states the
       * rate and the dollar cap only. Incomplete and true beats blank, and the
       * quote beside it carries all three terms verbatim. */
      t.match(/match(?:ing|ed|es)?[^.]{0,100}?lesser of [^.]{0,60}?(\d{1,3}(?:\.\d+)?|one hundred|fifty) ?(?:percent|%) of [^.]{0,120}?(?:contribution|deferral)s?[^.]{0,60}? or \$ ?([\d,]{3,7})(?!\d)/i);
    if (mdol && /IRS|Internal Revenue|402\(g\)|catch[- ]up|statutory|Code limit/i.test(mdol[0])) mdol = null;
  }
  // a hedged "may contribute a discretionary match of 6% of the first 4%"
  // followed by a DEFINITE formula ("The Company makes a safe harbor
  // matching contribution equal to 100%…") must yield to the definite one
  // — the discretionary head once fused with the adjacent safe-harbor
  // sentence into "6% of the first 4% + 50% of the next 1%"
  if (mf) {
    const hedgePre = t.slice(Math.max(0, mf.index - 90), mf.index);
    if (/\bmay (?:elect to )?(?:make|contribute|provide)\b[^.]*?discretionary[^.]*$/i.test(hedgePre)) {
      const rest = t.slice(mf.index + mf[0].length, mf.index + mf[0].length + 600);
      const def = rest.match(/(?:makes|will make|provides)[^.]{0,60}?match(?:ing|ed)?[^.]{0,160}?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of [^.]{0,140}?(?:up to|not to exceed|not in excess of|(?:that )?do(?:es)? not exceed|to a maximum of) (?:an? |the first )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%) of/i) ||
        rest.match(/(?:makes|will make|provides)[^.]{0,60}?match(?:ing|ed)?[^.]{0,140}?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:of|on) (?:the )?first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
      if (def) Object.assign(mf, { 1: def[1], 2: def[2], index: def.index + mf.index + mf[0].length, 0: def[0] });
    }
  }
  // "Effective January 1, 2022, the Plan changed the safe harbor
  // contribution formula to contribute 200% of the first 2%…" supersedes
  // a formula stated EARLIER in the paragraph — mirror of the "prior to"
  // era handling below, which only catches backward-looking phrasing
  if (mf) {
    const rest = t.slice(mf.index + mf[0].length, mf.index + mf[0].length + 700);
    const chg = rest.match(/(?:effective|beginning) [^.]{0,60}?\bchanged\b[^.]{0,80}?formula to (?:contribute|match|provide)[^.]{0,40}?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of (?:the )?first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
    if (chg) Object.assign(mf, { 1: chg[1], 2: chg[2], index: chg.index + mf.index + mf[0].length, 0: chg[0] });
  }
  // a formula introduced by "Prior to January 1, 2023 …" is DISCONTINUED
  // (Cooper Tire) — prefer a later-stated current formula; if none exists,
  // label the era so the site never presents an old formula as current
  let mfEra = "";
  if (mf) {
    const pre = t.slice(Math.max(0, mf.index - 130), mf.index + mf[0].length + 90);
    let era = pre.match(/((?:prior to|before|until|through)) (?:[A-Z][a-z]+ \d{1,2},? )?(\d{4})/i);
    // "the period from January 1, 2023 through March 17, 2023" is an
    // AUDIT-PERIOD range, not a formula expiry — H Enterprises' real 50%
    // match was swapped for a later discretionary sentence by this misfire
    if (era && /from (?:[A-Z][a-z]+ \d{1,2},? ?)?\d{0,4},? ?$/i.test(pre.slice(0, era.index))) era = null;
    // "employees HIRED prior to January 1, 2006 … receive 75%" (Avista) is
    // a hire-date COHORT, not a discontinued formula — the era label
    // wrongly implied staleness; hireSplitLabel covers the cohort split
    if (era && /hired (?:on or )?$/i.test(pre.slice(0, era.index))) era = null;
    // "The employer match for the year ended December 31, 2019 was 100%…"
    // in a plan-year-2023 filing is a STALE formula (Freedom Boat Club).
    // Two-year audit phrasing ("years ended 2023 and 2022") stays current;
    // a lone year ≥2 behind the filing's newest year gets the era label.
    if (!era) {
      const era2 = pre.match(/for the (?:plan )?year ended (?:[A-Z][a-z]+ \d{1,2},? )?(\d{4})\b(?!,? and)/i);
      // "…through March 17, 2023 AND for the year ended December 31, 2022"
      // enumerates a terminated plan's two audit periods — not staleness
      if (era2 && !/\band +$/i.test(pre.slice(0, era2.index))) {
        // newest year from DATED tokens only (month-name dates, mm/dd/yyyy,
        // "plan year YYYY") — bare years pollute (loan maturity ranges like
        // "2023-2027" made everything "stale")
        let maxYear = 0;
        for (const y of t.matchAll(/(?:(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2},? |\d{1,2}\/\d{1,2}\/|plan year )(20[0-4]\d)/gi)) maxYear = Math.max(maxYear, +y[1]);
        if (+era2[1] <= maxYear - 2) era = { 1: "for plan year", 2: era2[1], index: era2.index };
      }
    }
    if (era) {
      const rest = t.slice(mf.index + mf[0].length);
      const again = rest.match(/match(?:ing|ed)?[^.]{0,140}?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:of|on) (?:the )?first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i) ||
        rest.match(/match(?:ing|ed)?[^.]{0,160}?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of [^.]{0,140}?(?:up to|not to exceed|to a maximum of) (?:an? |the first )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%) of/i);
      if (again) { again.index += mf.index + mf[0].length; Object.assign(mf, { 1: again[1], 2: again[2], index: again.index, 0: again[0] }); }
      else mfEra = ` (formula in effect ${era[1].toLowerCase()} ${era[2]} per the filing)`;
    }
  }
  // hire-date cohorts: when the first-found formula belongs to the LEGACY
  // cohort ("hired prior to January 1, 2006 … 75%"), prefer the
  // current-hire cohort's formula stated later ("hired on or after
  // January 1, 2006 … 100% … does not exceed 6%") — the hire-split label
  // still says both exist, and the quote shows the picked sentence
  if (mf && /hired (?:prior to|before) [^.]{0,60}$/i.test(t.slice(Math.max(0, mf.index - 220), mf.index))) {
    const rest = t.slice(mf.index + mf[0].length);
    const cur = rest.match(/hired on or after [^.]{0,200}?match(?:ing|ed)?[^.]{0,140}?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of [^.]{0,140}?(?:does not exceed|up to|not to exceed|to a maximum of) (?:an? |the first )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
    if (cur) { cur.index += mf.index + mf[0].length; Object.assign(mf, { 1: cur[1], 2: cur[2], index: cur.index, 0: cur[0] }); }
  }
  if (mf) {
    // a formula prefixed "For participants of <entity>," is scoped to one
    // employer group — Continental Tire's plan pays Hoosier employees
    // 100%/5% and O'Sullivan employees 100%/6%; presenting either as THE
    // plan match is wrong. Say it varies and quote the group formulas.
    const scopePre = t.slice(Math.max(0, mf.index - 110), mf.index);
    // same-sentence test tolerates abbreviation periods ("Corp., the …");
    // only a period followed by a space and a capital ends the sentence
    const sm = scopePre.match(/for (?:participants|employees) (?:of|employed by|at) [A-Z]|(?:those|these) (?:union )?participants? who are employed by|for these (?:union |non-union )?participants/i);
    /* v224: the scope can sit INSIDE the matched span, between the heading word
     * the arm anchored on and the rate — Allegis One's "Company Matching
     * Contributions – continued The Company contribution amount for employees
     * of Erickson, a PARTICIPATING EMPLOYER in the Plan, is 100% … up to a
     * maximum of 3%" published Erickson's formula as the plan's, over four
     * other employers' formulas. Only the named-participating-employer form is
     * read here; the pre-window test above is unchanged. */
    const smIn = !sm && String(mf[0]).match(/for (?:participants|employees) (?:of|employed by|at) [A-Z][^.]{0,60}?,? an? (?:participating|adopting) employer\b/i);
    if (sm && !/\. +[A-Z]/.test(scopePre.slice(sm.index)) || smIn) {
      out.match = "Varies by employer group";
      out.matchText = sentence(mf.index);
    } else {
    // "limited to 50% of employee contributions with a maximum of up to 2%
    // of the participant's compensation" (Yesler) caps the MATCH, not the
    // matched-deferral tier — rendering it "50% of the first 2%" halves the
    // real benefit. State it the way the filing does.
    /* v222: a head whose span runs PAST its own first tier — "100% of the
     * participants' first 5% of compensation deferred and 50% of each
     * additional percentage an employee defers, up to 13% of compensation"
     * (English Language Institute/China) — took the LAST bound as the cap and
     * published "100% of the first 13% of pay". When the span itself says
     * "first N%" below the cap it bound, and an "each additional" tier follows,
     * N is the head's cap; the tier readers below then state the rest. */
    {
      const inner = /\beach additional\b/i.test(mf[0]) && mf[0].match(/(?:percent|%)[^%]{0,80}?\bfirst (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
      if (inner && +inner[1] > 0 && +inner[1] < W(mf[2])) mf[2] = inner[1];
    }
    const capStyle = /with a maximum of up to|up to a maximum match(?:ing)? (?:contribution )?of|with a match(?:ing)? limit of/i.test(mf[0]) &&
      /(?:percent|%) of (?:the |a )?(?:employee|participant)s?['’]?s? (?:elective )?(?:deferrals?|contributions?|compensation)/i.test(mf[0]);
    out.match = capStyle
      ? `${W(mf[1])}% of contributions, max match ${W(mf[2])}% of pay`
      : `${W(mf[1])}% of the first ${W(mf[2])}% of pay`;
    // capture EVERY additional tier — "75% of the first 1%, 50% of the next
    // 4%, and 25% of the next 1%" (Kohler) has a comma-joined middle tier;
    // "50% of a participant's contributions up to the next 2%" (Simmons
    // Foods) puts words between the rate and "next"
    // the gap must not cross another rate: '%' is excluded by character
    // class, spelled "percent" needs the lookahead (O'Neal double-bound
    // "one hundred" onto the second tier without it)
    /* v221: "…and 50% ON THE NEXT 2%" — the commonest second-tier spelling in
     * the store — needed the word "match" before "on the", so it fell
     * through and 342+ plans published only their first tier (NW Ohio
     * Orthopedics, FedEx's "200% … and 100.0% on the next 4.0%", Paychex,
     * Mechanics Bank). `match-tier-dropped` in audit-data counts the class. */
    const tierRe = /(\d{1,3}(?:\.\d+)?|one hundred|seventy[- ]five|twenty[- ]five|fifty|twenty) ?(?:percent|%) (?:of (?:(?!percent\b)[^.%]){0,60}?|(?:(?:company )?match(?:ing)? )?on the )next (\d{1,2}(?:\.\d+)?|ten|one|two|three|four|five|six|seven|eight|nine) ?(?:percent|%)(?: (?:to|through) (\d{1,2}(?:\.\d+)?) ?(?:percent|%))?/gi;
    // a NEW match head in the following sentence is a separate formula —
    // its tiers must not chain onto this head (5%−4% once fabricated
    // "+ 50% of the next 1%"). Legit continuations ("In addition, … 50%
    // of the next 2%") carry no head phrase and still chain.
    let tail = t.slice(mf.index, mf.index + 400);
    const sEnd = tail.slice(mf[0].length).search(/\. +[A-Z(]/);
    if (sEnd !== -1) {
      const cont = tail.slice(mf[0].length + sEnd);
      // break on any re-statement verb ("provided a discretionary match",
      // "receive a match" — union/group formulas fused into one wrong
      // formula without these), on flexible "contributions was/were equal
      // to", and on era openers ("Prior to January 1, 2024, …" chained a
      // dead formula's tier onto the current one)
      if (/(?:makes?|may (?:elect to )?(?:make|contribute)|will make|provide[ds]?|receives?|offer(?:s|ed)?)[^.]{0,90}?match(?:ing)?\b|\b(?:employer|company|plan|organization)\b[^.]{0,40}?\bmatch(?:es|ed)\b|match(?:ing)? contributions? (?:was |were |is |are )?equal to|^\. +\W{0,3}(?:prior to|effective|before|beginning|starting|through|until)\b[^.]{0,60}?(?:19|20)\d\d/i.test(cont)) {
        tail = tail.slice(0, mf[0].length + sEnd + 1);
      }
      // v91, vocabulary-free companion to the verb list above: if the next
      // sentence states its OWN complete head ("100% of the first 4%") whose
      // rate or bound differs from ours, it is a DIFFERENT formula — another
      // cohort, location, hire-date class or plan year — and its tiers must
      // not chain onto ours. Verizon's management plan read "100% of the
      // first 6% … For all other union represented employees … 100% of the
      // first 4% and 50% of the next 2%" and shipped the splice
      // "100% of the first 6% + 50% of the next 2%", a formula no
      // participant receives. The verb list missed it by one word
      // ("equivalent to" rather than "equal to"), which is the third time a
      // spelling list has been the thing that failed; matching on the SHAPE
      // of a competing head needs no vocabulary. A restatement of the same
      // head ("…to become a tiered match paying 100% of the first 3%,
      // plus 50% of the next 2%") keeps chaining, because it is our formula.
      const rival = cont.match(/(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of (?:the )?first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
      if (rival && (W(mf[1]) !== +rival[1] || W(mf[2]) !== +rival[2])) {
        tail = tail.slice(0, mf[0].length + sEnd + 1);
      }
    }
    let tm; let tguard = 0; let lastTierEnd = mf[0].length;
    while ((tm = tierRe.exec(tail)) && tguard++ < 4) {
      // "(a) 30% of the next 5% … for participants with less than 20 years
      // … or (b) 50% of the next 5%" — lettered alternatives are cohort
      // CHOICES, not consecutive tiers; chaining them fabricated a formula
      // no participant gets. Say the tier varies and stop.
      const between = tail.slice(lastTierEnd, tm.index);
      // the varies-vocabulary often trails the FIRST lettered tier ("(a)
      // 30% of the next 5% … for participants with less than 20 years …
      // or (b) …") — look past the tier itself when judging
      const ahead = tail.slice(lastTierEnd, Math.min(tail.length, tm.index + tm[0].length + 130));
      if (/\(\s*[a-z]\s*\)/i.test(between) && /\bor\b *\(|less than|more than|years of (?:credited )?service/i.test(ahead)) {
        out.match += " + a further tier that varies by participant group (per the filing)";
        lastTierEnd = tm.index + tm[0].length;
        break;
      }
      /* v223: "50% of the next 3% TO 5%" (Nelnet; Home Depot, 468,817
       * readers) is a band the filing bounds at BOTH ends, and taking only
       * the lower bound published "50% of the next 3%", which is a different
       * formula. The band is published as the filing words it, never as a
       * width computed from it: the two readings (N is the band's width, or
       * its lower bound in pay) are both found in filings, and the words are
       * true under either. 31 plans / 523K readers at count (2026-12-25). */
      out.match += tm[3] ? ` + ${W(tm[1])}% of the next ${W(tm[2])}% to ${+tm[3]}%` : ` + ${W(tm[1])}% of the next ${W(tm[2])}%`;
      /* the quote's extent stays where it was before the band was read (the
       * band's upper bound sits in the same sentence), so no quote moves */
      lastTierEnd = tm.index + (tm[3] ? tm[0].search(/ (?:to|through) \d[^%]*(?:percent|%)$/i) : tm[0].length);
    }
    // QACA/two-part safe harbor phrasing: "…and 50% of the deferral which
    // exceeds 1% up to 6% of compensation" → 50% of the next (6−1)%
    if (tguard === 0) {
      /* v221 widens the connector list by "over" ("50% of additional deferrals
       * OVER 3% up to 5%", Service Minds) and lets a filler noun sit before
       * the bound ("not to exceed PARTICIPANT CONTRIBUTIONS OF 5%", Carroll).
       * "…in excess of 3% up to THE NEXT 2%" (Larosa's) states the tier width
       * itself, so it is taken as written rather than subtracted. */
      const ex = tail.match(/\b(?:and|plus) (?:an additional )?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:match )?of [^.]{0,140}?(?:(?:exceeds?|exceeding|in excess of|above|over)[^.]{0,100}?(?:up to|not to exceed|(?:but )?not?,? more than)(?: (?:the )?(next))?(?: [a-z’']+(?: [a-z’']+){0,2} of)?|between [^.]{0,40}? and) (?:an? )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
      if (ex && ex[2] && +ex[3] > 0) {
        out.match += ` + ${+ex[1]}% of the next ${+ex[3]}%`;
        lastTierEnd = ex.index + ex[0].length;
        tguard++;
      } else if (ex && +ex[3] > W(mf[2])) {
        out.match += ` + ${+ex[1]}% of the next ${+ex[3] - W(mf[2])}%`;
        lastTierEnd = ex.index + ex[0].length;
        tguard++;
      }
    }
    /* v221 — "and 50% of ADDITIONAL deferrals up to 5%" names the second tier
     * by the word "additional" and bounds it either by a cumulative DEFERRAL
     * level (Stars Nashville "the participant's additional contributions up to
     * 5%", Bray "additional contributions, up to 6%") or by a cap on the MATCH
     * itself (NW Ohio Orthopedics "50% of additional deferrals up to a maximum
     * matching contribution of 4%"). The two bounds mean different things, so
     * the second is stated the way the filing states it and never converted. */
    if (tguard === 0) {
      const ad2 = tail.match(/\b(?:and|plus),? (?:an additional |a further )?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:of|on) (?:the |each |any |all )?(?:(?:participant|employee)s?['’]?s?['’]? )?additional (?:(?!percent\b)[^.%]){0,50}?(?:up to|not to exceed|to a maximum of) (?:(?:an? |the )?(?:maximum |total )?(match(?:ing)? (?:contribution |allocation )?)of )?(?:an? )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
      if (ad2 && ad2[2] && +ad2[3] > 0) {
        out.match += ` + ${+ad2[1]}% of additional deferrals (max match ${+ad2[3]}% of pay)`;
        lastTierEnd = ad2.index + ad2[0].length; tguard++;
      } else if (ad2 && !ad2[2] && +ad2[3] > W(mf[2])) {
        out.match += ` + ${+ad2[1]}% of the next ${+ad2[3] - W(mf[2])}%`;
        lastTierEnd = ad2.index + ad2[0].length; tguard++;
      }
    }
    /* v222: "plus 50% of EACH ADDITIONAL 1% of eligible compensation deferred
     * on up to 6%" (Allied Physicians), "and 20% of each additional 1% of
     * compensation …, up to 6% of compensation" (Goldberg) — a per-point tier
     * bounded by a cumulative deferral level. A bound that is itself a MATCH
     * cap ("up to a maximum of 6% match for a 10% salary deferral", Claas) is
     * not a deferral level and is refused. */
    if (tguard === 0) {
      const ea = tail.match(/\b(?:and|plus),? (?:then )?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:of|on|for) each additional (?:1(?:\.0)? ?(?:percent|%)|percent(?:age)?(?: point)?)(?![\w%])[^%]{0,90}?\bup to (?:a maximum of )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)(?! (?:match|of (?:the )?match))/i);
      if (ea && +ea[2] - W(mf[2]) >= 1 && +ea[2] <= 15) {
        out.match += ` + ${+ea[1]}% of the next ${+(+ea[2] - W(mf[2])).toFixed(2)}%`;
        lastTierEnd = ea.index + ea[0].length; tguard++;
      }
    }
    // "and 50% up to an additional 2%" — QACA second tier without "next"
    if (tguard === 0) {
      const ad = tail.match(/\b(?:and|plus) (\d{1,3}(?:\.\d+)?) ?(?:percent|%) up to an additional (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
      if (ad) { out.match += ` + ${+ad[1]}% of the next ${+ad[2]}%`; lastTierEnd = Math.max(lastTierEnd, ad.index + ad[0].length); tguard++; }
    }
    // rate-RAMP tiers: "an additional 0.2% for each 1% incremental
    // increase … over 6%, up to 11% of eligible pay" (Sempra) — a
    // per-increment formula no fixed-tier pattern can express
    const ramp = tail.match(/additional (\d+(?:\.\d+)?) ?(?:percent|%) for each (\d+(?:\.\d+)?) ?(?:percent|%)[^.]{0,80}?(?:over|above|in excess of) (\d+(?:\.\d+)?) ?(?:percent|%)[^.]{0,60}?up to (\d+(?:\.\d+)?) ?(?:percent|%)/i);
    if (ramp) {
      out.match += ` + ${ramp[1]}% per ${ramp[2]}% contributed above ${ramp[3]}%, up to ${ramp[4]}%`;
      lastTierEnd = Math.max(lastTierEnd, ramp.index + ramp[0].length);
    }
    // era label goes after ALL tiers so the annotation reads as one unit
    // a dollar cap changes the real benefit — "25% of deferrals up to 6%,
    // not to exceed $2,500 on an annual basis" (Digirad) is NOT the same
    // match as an uncapped 25%/6% for anyone earning over ~$167k
    const capWin = t.slice(mf.index, mf.index + lastTierEnd + 160);
    // "not to exceed $2,250 per quarter for a total of $9,000 per year"
    // (VMware) — take the ANNUAL total, never a shorter-period figure
    const dcap = capWin.match(/total of \$([\d,]+) per year/i) ||
      capWin.match(/not to exceed \$([\d,]+)(?! per (?:quarter|month|pay))[^.]{0,40}?(?: on an annual basis| per year| per plan year| each year| annually)/i) ||
      // "up to the lesser of 4% of … compensation or $7,200" (Gartner)
      capWin.match(/lesser of[^.]{0,80}? or \$([\d,]+)(?!\d)/i);
    if (dcap) out.match += ` (max $${dcap[1]}/yr per the filing)`;
    out.match += mfEra;
    // the quote must contain every tier the formula states
    out.matchText = sentence(mf.index, lastTierEnd);
    }
  } else if (frac) {
    out.match = `${FRAC[frac[1].toLowerCase().replace(/ /, "-")] || FRAC[frac[1].toLowerCase()]}% of the first ${+frac[2]}% of pay`;
    out.matchText = sentence(frac.index);
  } else if (df) {
    const m2 = t.match(/(?:dollar[- ]for[- ]dollar|(?:\$1(?:\.00)?|one dollar) for (?:each|every) dollar)[^.]{0,80}?(?:up to|on the first) (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
    out.match = `100% of the first ${+m2[1]}% of pay`;
    let dEnd = m2[0].length;
    // cents-per-dollar SECOND tier: "plus 50 cents for every dollar … that
    // is between 2% and 6% of eligible pay" (Kraft Heinz)
    const ct = t.slice(m2.index, m2.index + 400).match(/(\d{1,3}) ?cents (?:for|per|on) (?:each |every )?dollar[^.]{0,80}?between (\d{1,2}(?:\.\d+)?) ?(?:percent|%) and (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
    if (ct && +ct[3] > +ct[2]) { out.match += ` + ${+ct[1]}% of the next ${+ct[3] - +ct[2]}%`; dEnd = ct.index + ct[0].length; }
    out.matchText = sentence(m2.index, dEnd);
  } else if (cents) {
    out.match = `${+cents[1]}% of the first ${+cents[2]}% of pay`;
    out.matchText = sentence(cents.index);
  } else if (shm && +shm[1] > 0 && +shm[1] <= 300 && +shm[2] > 0 && +shm[2] <= 25) {
    out.match = `${+shm[1]}% of the first ${+shm[2]}% of pay`;
    let shEnd = shm[0].length;
    if (shmTier2 && +shmTier2[1] > 0 && +shmTier2[1] <= 300 && +shmTier2[2] > 0 && +shmTier2[2] <= 25) {
      out.match += ` + ${+shmTier2[1]}% of the next ${+shmTier2[2]}%`;
      shEnd = shmTier2.index + shmTier2[0].length;
    }
    out.matchText = sentence(shm.index, shEnd);
  } else if (dolRatio && +dolRatio[1] > 0 && +dolRatio[1] <= 3) {
    out.match = `${Math.round(+dolRatio[1] * 100)}% of the first ${+dolRatio[2]}% of pay`;
    out.matchText = sentence(dolRatio.index);
  } else if (minv) {
    out.match = `${+minv[2]}% of the first ${+minv[1]}% of pay`;
    const ex2 = t.slice(minv.index, minv.index + 300).match(/greater than (\d{1,2}(?:\.\d+)?) ?(?:percent|%) and up to (\d{1,2}(?:\.\d+)?) ?(?:percent|%) [^.]{0,60}?matched (?:at (?:a rate of )?)?(\d{1,3}(?:\.\d+)?) ?(?:percent|%)/i);
    let invEnd = minv[0].length;
    if (ex2 && +ex2[2] > +ex2[1]) { out.match += ` + ${+ex2[3]}% of the next ${+ex2[2] - +ex2[1]}%`; invEnd = ex2.index + ex2[0].length; }
    out.matchText = sentence(minv.index, invEnd);
  } else if (mcond) {
    out.match = `100% of the first ${+mcond[1]}% of pay`;
    out.matchText = sentence(mcond.index);
  } else if (mdol) {
    out.match = `${W(mdol[1])}% of contributions, capped at $${mdol[2]} per year`;
    out.matchText = sentence(mdol.index);
  } else if (mtab) {
    out.match = `${+mtab[2]}% of the first ${+mtab[1]}% of pay`;
    const tierRe2 = /next (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of (?:eligible |annual |base )?(?:compensation|pay|earnings) (\d{1,3}) ?(?:percent|%)/gi;
    const tail = t.slice(mtab.index, mtab.index + 400);
    let tm2; let tg = 0;
    while ((tm2 = tierRe2.exec(tail)) && tg++ < 4) out.match += ` + ${+tm2[2]}% of the next ${+tm2[1]}%`;
    out.matchText = sentence(mtab.index);
  } else {
    // cumulative match tables — "When an Employee Contributes | Company
    // Will Match an Additional | Cumulative Company Match … 6% of their
    // pay … 3.00%" (Northcentral University): the last cumulative percent
    // is the total-match cap; the tier structure is non-linear, so state
    // the cap and let the quote carry the table
    const cumH = t.match(/when an employee contributes[^.]{0,60}?will match/i);
    if (cumH) {
      const win = t.slice(cumH.index, cumH.index + 700);
      const rows = [...win.matchAll(/(\d{1,2})(?:\.\d+)? ?% of (?:their|the employee'?s?) pay ([\d.]+) ?%[^%]{0,60}?([\d.]+) ?%/gi)];
      if (rows.length >= 3) {
        out.match = `Tiered schedule — up to ${+rows[rows.length - 1][3]}% of pay total match`;
        out.matchText = sentence(cumH.index, Math.min(700, win.length));
      }
    }
    // service-tiered flat rates: "matching contributions of 5%, 6%, or 8%
    // of each eligible participant's basic compensation, depending on
    // years of eligible service" (Stanford Health) — no single formula
    const svcTier = t.match(/match(?:ing)? contributions? of (\d{1,2}) ?(?:percent|%),? (\d{1,2}) ?(?:percent|%),? or (\d{1,2}) ?(?:percent|%) [^.]{0,80}?depending (?:up)?on (?:years of|length of|the participant)/i);
    if (!out.match && svcTier) {
      out.match = `Varies by years of service — ${+svcTier[1]}%, ${+svcTier[2]}%, or ${+svcTier[3]}% of pay (per the filing)`;
      out.matchText = sentence(svcTier.index);
    }
    // safe-harbor basic match written as one cap plus a second tier:
    // "Contributions are equal to 100% of the participant's elective
    // deferrals, up to 3% plus 50% of the next 3%" (Swinerton). Without it
    // the plan fell through to the DISCRETIONARY paragraph directly above —
    // the one that says the Company "did not make any matching
    // contributions" — so a real safe-harbor match read as "Discretionary".
    const shTier = t.match(/equal to (\d{1,3}(?:\.\d+)?) ?(?:percent|%) of[^.]{0,70}?deferrals?,? ?up to (\d{1,2}(?:\.\d+)?) ?(?:percent|%),? plus (\d{1,3}(?:\.\d+)?) ?(?:percent|%) of the next (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
    if (!out.match && shTier) {
      out.match = `${+shTier[1]}% of the first ${+shTier[2]}% of pay + ${+shTier[3]}% of the next ${+shTier[4]}%`;
      out.matchText = sentence(shTier.index);
    }
    // rate-only match with no stated cap: "The company contributed 10% of
    // the employee qualified contributions" (Exeter) — show the rate the
    // filing states rather than nothing
    const rateOnly = t.match(/(?:company|employer|plan sponsor)[^.]{0,40}?contribut(?:es|ed) (\d{1,3}(?:\.\d+)?) ?(?:percent|%) of the (?:employee|participant)s?'? ?(?:qualified |elective |eligible )?(?:deferral )?contributions/i);
    if (!out.match && rateOnly) {
      out.match = `${+rateOnly[1]}% of contributions`;
      out.matchText = sentence(rateOnly.index);
    }
    // "The Company made a match of up to 1% of compensation" (Columbia
    // Ford) — a stated cap with no rate is still a formula worth showing
    const upTo = t.match(/(?:made |makes )?a match of up to (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of (?:eligible |annual )?compensation/i);
    // "may elect to make discretionary matching contributions … determined
    // by the Board" — roughly half the no-formula backlog. There IS no
    // formula; discretionary is the answer, not a gap.
    const disc = t.match(/discretionary (?:401\(k\) )?match(?:ing)?(?: and profit[- ]sharing)? contributions?|match(?:ing)?(?: and profit[- ]sharing)? contributions? [^.]{0,80}?(?:discretionary|determined (?:annually |each year )?by (?:its |the )?(?:board|company|employer|trustees|firm|plan sponsor|management))|on a discretionary basis,? contribut[^.]{0,30}?match|(?:contribute|make) a discretionary match(?:ing)?\b|at (?:its|their) discretion,? (?:may )?contribut\w+ a match|(?:company|employer) contributions are (?:entirely )?discretionary/i);
    /* v210: asked ONLY where the six spellings above found nothing, so this
     * cannot change which sentence an already-answered plan quotes */
    const discW = !disc && discMatchWidened(t);
    if (out.match) {
      // rate-only already answered it
    } else if (dfLimit) {
      // a match capped at a share of the statutory deferral limit IS a stated
      // formula — it must outrank the discretionary sentence sitting beside
      // it, the same way Swinerton's safe-harbor tier does (2026-08-20)
      out.match = `100% of deferrals, capped at ${+dfm[1]}% of the IRS deferral limit`;
      out.matchText = sentence(dfm.index);
    } else if (upTo) {
      out.match = `Up to ${+upTo[1]}% of pay`;
      out.matchText = sentence(upTo.index);
    } else if (disc) {
      out.match = "Discretionary — set year to year";
      out.matchText = sentence(disc.index);
    } else {
      // fall back to the descriptive sentence, skipping form-page boilerplate
      const mre = /(?:employer|company|plan sponsor|organization|school|firm)(?:['’]s)? (?:made |makes |will make |shall make |may make |also )?(?:safe harbor )?match(?:ing|ed)? (?:safe harbor )?(?:401\(k\) )?contributions?|matching contributions? (?:is|are|equal|of|based|provided)/gi;
      /* v80: the fallback takes the first sentence carrying match vocabulary,
       * and "matching contributions" appears in sentences that are ABOUT
       * something else — who is eligible for them, when they vest, how much
       * was contributed in dollars, how accounts are credited. Measured across
       * the 8,711 quote-only rows: 2,242 (26%) are one of those, so a quarter
       * of the match quotes shown to users describe eligibility or vesting.
       * A blank is better than a sentence about the wrong thing.
       * The test is conservative: another topic's vocabulary only disqualifies
       * a sentence that states NO RATE. "The Company matches 50% … and
       * matching contributions vest over three years" keeps its quote, because
       * the rate is right there. And the loop now CONTINUES rather than
       * stopping, so a filing whose first hit is the eligibility paragraph can
       * still reach its real match sentence further down. */
      const OTHER_TOPIC = /\b(?:are eligible|becomes? eligible|eligibility|entry date|attain(?:ed|ing) (?:the )?age|vested|vesting|non-?forfeitable|forfeit\w*)\b/i;
      const DOLLAR_TOTAL = /\b(?:amounted to|totall?ing)\s*\$[\d,]|\bcontributions? of (?:approximately )?\$[\d,]/i;
      const ACCT_MECH = /each participant'?s? account is credited|participant accounts?\s*[-:\u2013]/i;
      const HAS_RATE = /\d\s?(?:percent|%)|\$\s?\d[\d.]*\s*(?:for|per)\s+(?:each|every)?\s*\$/i;
      let mm;
      while ((mm = mre.exec(t))) {
        const s = sentence(mm.index);
        if (BOILER.test(s) || s.length <= 60) continue;
        if (ACCT_MECH.test(s)) continue;
        if (!HAS_RATE.test(s) && (OTHER_TOPIC.test(s) || DOLLAR_TOTAL.test(s))) continue;
        out.matchText = s; break;
      }
      /* v205 — A SECOND LOOP, NOT A WIDER FIRST ONE. `mre` above requires the
       * NOUN "match(ing) contribution(s)", so a filing that writes the verb
       * ("The Company matches the lesser of 50% …") yields no quote at all and
       * the page says "no formula stated in the audited notes" over a filing
       * that states one. The fix is a SEPARATE pass that runs only when the
       * first found nothing: adding the disjunct to `mre` would RE-ORDER a
       * first-wins chain and could change the quote on plans that already have
       * one, which is a population this change has no business touching. Same
       * four rejections, deliberately — they are what keep an eligibility or
       * vesting sentence out of the match heading. */
      if (!out.matchText) {
        const fre = new RegExp(MF_FVERB, "gi");
        let fm;
        while ((fm = fre.exec(t))) {
          const s = sentence(fm.index);
          if (BOILER.test(s) || s.length <= 60) continue;
          if (ACCT_MECH.test(s)) continue;
          if (!HAS_RATE.test(s) && (OTHER_TOPIC.test(s) || DOLLAR_TOTAL.test(s))) continue;
          out.matchText = s; break;
        }
      }
      /* v210 — THE LABEL IS ADDED AFTER THE QUOTE LOOPS, NOT BEFORE THEM, AND
       * THAT ORDER IS THE WHOLE SAFETY ARGUMENT.
       *
       * `discMatchWidened` first sat beside `disc` as `else if (discW)`, so it
       * ran INSTEAD of the two loops above and wrote its own sentence as the
       * quote. The differential said what that costs: 388 plans / 717,236
       * readers had their quote REPLACED, and reading the ten largest found two
       * downgrades among eight improvements — **Arkansas Children's (7,003)**
       * lost "The Employer matching contribution shall not exceed the lesser of
       * (1) 50% of the eligible employee's elective deferrals … or (2) 5% of
       * the … compensation" for a bare "The Employer may, at its discretion,
       * contribute matching contributions to the Plan", and PMG Services
       * (9,594) lost a stated 4% cap. *A guard that blocks a wrong answer must
       * not discard the honest evidence*, and the sixth instance on this record
       * was by DISPLACEMENT rather than omission.
       *
       * Running after the loops makes the change ADDITIVE BY CONSTRUCTION: the
       * label is new, and the quote is touched only where the loops produced
       * NOTHING or produced a sentence `matchQuoteOk` REFUSES — which is a
       * sentence no reader can ever see. So **no published quote changes**, and
       * that is structural rather than sampled. The guard is the oracle, which
       * is v201's `vestingQuoteUpgrade` pattern applied to the other field, and
       * it is asked of `cap(...)` because the 300-character truncation is what
       * the page receives. */
      if (discW) {
        out.match = "Discretionary — set year to year";
        if (!out.matchText || !matchQuoteOk(cap(out.matchText), true)) out.matchText = sentence(discW.index);
      }
    }
  }

  // schedules split by hire date ("hired before September 1, 2016 are
  // immediately vested … hired after … after three years" — United Farmers
  // Cooperative): showing one cohort's schedule alone misstates the other's
  const hireSplitLabel = (which) => {
    if (out[which] && out[which + "Text"] && !/varies|hire date/i.test(out[which]) &&
        /hired (?:before|after|on or after|prior to)/i.test(out[which + "Text"]))
      out[which] += " (varies by hire date per the filing)";
  };

  // Vesting can differ BY MONEY SOURCE, and showing only the graded schedule
  // overstates what a participant forfeits. R.H. White vests prevailing-wage
  // QNECs immediately — $2,087,932 of its $3,164,887 in employer money —
  // while the match vests 20%/year; the site showed a flat "Graded schedule"
  // over all employer money. Only sources the filing names as immediately
  // vested are called out, and never for a plan whose whole schedule is
  // already immediate.
  // NOT IMPLEMENTED, deliberately: the looser wording "100% / fully vested
  // in <source>" cannot be read safely. Across 822 filings it was
  // indistinguishable from a schedule's END state, event acceleration
  // ("immediately fully vested … upon reaching age 65, becoming disabled or
  // death"), employee-group splits, date-scoped eras, negated forfeiture
  // clauses ("if a participant is NOT fully vested in matching…") and
  // outright exclusions ("fully vested … WITH THE EXCEPTION OF the
  // employer-matching subaccount" — the opposite claim). Five rounds of
  // guards still left ~15% wrong, and the guard strict enough to suppress
  // them also suppressed the honest Eaton wording. Only the unambiguous
  // "vested immediately in X" / "X contributions are vested immediately"
  // forms below are read. See accuracy log 2026-08-19.
  const srcImmediate = () => {
    // never stack a second parenthetical onto a value that already carries one
    // (a hire-date-split schedule read "3-year cliff (varies by hire date per
    // the filing) (matching contributions vest immediately)")
    if (!out.vesting || /^Immediate/i.test(out.vesting) || /vest immediately|\(/.test(out.vesting)) return;
    const m = t.match(/vested immediately in [^.]{0,120}?\b(prevailing wage|safe harbor|qualified non-?elective|QNEC|profit sharing|matching)\b[^.]{0,40}?contributions?/i)
      || t.match(/\b(prevailing wage|safe harbor|qualified non-?elective|QNEC|profit sharing)\b[^.]{0,60}?contributions? are (?:100 ?(?:percent|%) |fully )?vested immediately/i)
      // deliberately NOT extended to "100% / fully vested in X" — see the
      // note above srcImmediate for why that wording cannot be read safely
      ;
    if (m) out.vesting += ` (${m[1].toLowerCase().replace(/^qnec$/i, "QNEC")} contributions vest immediately)`;
  };

  // "There were no discretionary Plan Sponsor matching contributions for
  // the 2023 plan year. During 2022, the Plan Sponsor matched 100%…"
  // (American Physician Partners) — the extracted formula is the OLD one;
  // say so instead of presenting it as current
  if (out.match && out.matchText && !/\(formula in effect|\(none made/.test(out.match)) {
    const neg = t.match(/(?:there (?:were|was)|made) no [^.]{0,80}?match(?:ing)? contributions? [^.]{0,60}?(?:for|in|during) the (\d{4}) plan year/i);
    const dur = out.matchText.match(/\bDuring (20\d\d)\b/i);
    if (neg && dur && +dur[1] < +neg[1]) out.match += ` (none made for plan year ${neg[1]} per the filing)`;
  }

  /* v199 — THE LAST GATE: withhold a formula whose rate sits below its cap
   * while the filing states a larger percentage. See mfMisreadRateUnderCap for
   * the measurement and the read cases. This runs AFTER every path that can
   * set out.match, so it covers all of them rather than the one arm that
   * happened to be diagnosed, and it only ever REMOVES a claim — the quote
   * stays, so the reader loses our arithmetic and keeps the filing's words. */
  /* v200 adds a SECOND gate at the same point, because the defect can be in
   * either number: mfMisreadRateUnderCap reads the rate, mfMisreadCompoundCap
   * reads the cap, and 8 of the latter's 20 plans have a rate BELOW their cap
   * so no widening of the first could ever reach them. Both only REMOVE a
   * claim, so the retry below and the surviving quote serve them identically. */
  /* v221: both gates are anchored on a ONE-tier formula, so a second tier
   * appended to a misread head walked straight past them — Smithbucklin's
   * "4% of the first 7% of pay" (a misread the gate had been withdrawing in
   * favour of the correct "100% of the first 4%") came back as "4% of the
   * first 7% of pay + 50% of the next 6%" once v221 read "on the next" tiers.
   * The HEAD is what the gates judge, so ask them about the head. */
  /* v222 — the safe-harbor sentence's own formula, asked only where the chain
   * above settled on NO formula or on the bare Discretionary label. See
   * shMatchFormula for the shapes and the statutory bounds. A plan with BOTH a
   * safe-harbor match and a discretionary one states both, scoped — the
   * discretionary claim is never dropped, and the quote carries both
   * sentences. Runs BEFORE the misread gates so they judge this answer too. */
  const applySh = (sh) => {
    {
      const shQ = clean(t.slice(sh.idx, sh.idx + sh.span)).replace(/^[a-z]/, (c) => c.toUpperCase());
      const dq0 = out.match ? out.matchText || "" : "";
      /* "In accordance with the amendment, the Company may no longer make a
       * discretionary matching contribution" (Iti, 927) is the Discretionary
       * label's own sentence saying there is none — the composed label must not
       * repeat it, so the formula stands alone */
      if (out.match && /\b(?:no longer|eliminat\w*|remov\w*|discontinu\w*|ceas\w*)\b/i.test(dq0) && !/safe[- ]?harbou?r/i.test(dq0)) {
        out.match = sh.formula;
        out.matchText = cap(shQ, Math.max(300, sh.span + 20));
      } else if (out.match) {
        const dq = out.matchText || "";
        out.match = `${sh.formula}${/safe harbor/i.test(sh.formula) ? "" : " (safe harbor match)"}; a discretionary match may also be made, set year to year`;
        out.matchText = dq && !shQ.includes(dq.replace(/…$/, "")) && !dq.includes(shQ) ? cap(`${shQ} … ${dq}`, 640) : cap(shQ, 640);
      } else {
        out.match = sh.formula;
        out.matchText = cap(shQ, Math.max(300, sh.span + 20));
      }
    }
  };
  if (!out.match || out.match === "Discretionary — set year to year") {
    const sh = shMatchFormula(t, { boiler: BOILER });
    if (sh) applySh(sh);
  }
  /* v224 — A UNION LOCATION'S FORMULA IS NOT THE PLAN'S MATCH. Alltech (1,866)
   * published "50% of the first 8% of pay (formula in effect prior to 2024 per
   * the filing)": 50%/8% is the Huron, SD union plant, read out of "The Plan
   * Sponsor contributions, as agreed upon in the union collective bargaining
   * agreements, are summarized below by each union plant location", and the
   * "prior to 2024" belongs to the next plant's row. The non-union rule — "The
   * Plan Sponsor contributes 100% of the first 6% of base compensation that a
   * non-union participant contributes" — is stated one paragraph earlier. A
   * formula whose quote is UNION-scoped, in a filing that also speaks of
   * non-union participants, is replaced by the non-union formula where one is
   * stated, scoped so; otherwise the label says the terms differ and the quote
   * stays. A plan with no non-union population (no "non-union" anywhere) is
   * untouched: its union formula IS the plan's. */
  // a quote that itself names the non-union group ("each eligible non-union
  // participant and certain union participants", Ametek) is already that rule
  if (out.match && out.matchText && /\bnon-?union\b/i.test(t) && !/\bnon-?union\b/i.test(out.matchText)) {
    const uq = String(out.matchText);
    // a NAME is not a scope: "Union Pacific", "the Credit Union" match bare \bunion\b
    if (/(?<!credit )\bunion (?:participants?|employees?|members?|plants?|locations?|groups?|workers|collective|contracts?|agreements?|represented)\b|\bcollective(?:ly)? bargain|\bbargaining unit/i.test(uq)) {
      let nu = null;
      for (const m of t.matchAll(/\bnon-?union\b/gi)) {
        const s0 = sentence(m.index);
        if (/\bnot eligible\b|\bexclud/i.test(s0)) continue;
        const f = s0.match(/(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of (?:the )?first (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i)
          // "Nonunion employees will receive a safe harbor match of 100% of
          // employee deferrals up to 6% of eligible compensation" (DS Smith)
          || s0.match(/(\d{1,3}(?:\.\d+)?) ?(?:percent|%) of (?:the |their |each )?(?:eligible )?(?:employee|participant)?s?['’]?s? ?(?:elective |salary )?(?:deferrals?|contributions?)[^.%]{0,20}?\bup to (?:a maximum of )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%) of\b/i);
        if (f && +f[1] <= 200 && +f[2] <= 25 && (/\bmatch|\bcontribut/i.test(s0))) { nu = { s: s0, r: +f[1], c: +f[2] }; break; }
      }
      if (nu) {
        out.match = `${nu.r}% of the first ${nu.c}% of pay (non-union participants; union locations' formulas differ, per the filing)`;
        out.matchText = nu.s;
      } else {
        // a formula the misread gates below would withdraw stays theirs to
        // withdraw: this pass must not turn a withheld misread into a label
        const h = String(out.match).replace(/ \+ .*$/, "");
        if (!(mfMisreadRateUnderCap(h, out.matchText) || mfMisreadCompoundCap(h, out.matchText)))
          out.match = "Varies by employee group (union and non-union formulas differ, per the filing)";
      }
    }
  }
  /* v224 — see discStatedRate. Asked only of the BARE label, after the
   * safe-harbor arm has had its chance, so it can never displace a formula. */
  if (out.match === "Discretionary — set year to year") {
    const ds = discStatedRate(t, { boiler: BOILER, sentenceAt: (i) => sentence(i) });
    if (ds) {
      const dq = out.matchText || "";
      const rq = ds.s;
      const both = dq && !rq.includes(dq.replace(/…$/, "")) && !dq.includes(rq.replace(/…$/, ""));
      // a stated rate beside "there were no discretionary matching
      // contributions made in 2024 or 2025" (S & S Activewear) is a rate that
      // was not paid — quote both, label neither
      // (only where the rate sentence IS the discretionary match: SkyWest's
      // "did not make a discretionary match" is about the ADDITIONAL one)
      if (ds.formula && ds.discInside && (/\b(?:no|not)\b[^.]{0,60}?\b(?:made|make|paid)\b|\bdid not\b/i.test(`${dq} ${rq}`) ||
          /\bno (?:discretionary )?(?:employer |company )?match(?:ing)? contributions? (?:were|was|have been|has been) (?:made|paid)|\b(?:were|was) no (?:discretionary )?(?:employer |company )?match(?:ing)? contributions?|\bdid not make (?:a |any )?(?:discretionary )?(?:employer |company )?match/i.test(t))) ds.formula = null;
      if (ds.formula) {
        // the discretionary sentence names a SECOND match only when it says so
        // ("an ADDITIONAL discretionary matching contribution", SkyWest);
        // Transcore's "changed … to a discretionary uniform percentage formula"
        // describes the stated rate itself
        const second = both && /\b(?:additional|separate|supplemental|also|further)\b/i.test(dq);
        out.match = ds.discInside || (both && !second)
          ? `${ds.formula} (a discretionary match; the rate as stated in the filing)`
          : `${ds.formula}${second ? "; a discretionary match may also be made, set year to year" : ""}`;
      } else delete out.match;
      out.matchText = both ? cap(`${rq} … ${dq}`, 640) : rq;
    }
  }
  const misread = (f, q) => { const h = String(f || "").replace(/ \+ .*$/, ""); return mfMisreadRateUnderCap(h, q) || mfMisreadCompoundCap(h, q); };
  if (out.match && misread(out.match, out.matchText || t)) {
    out.matchMisread = out.match;
    delete out.match;
    /* ONCE THE GATE HAS RULED THE FIRST ANSWER A MISREAD, A LATER ARM CANNOT
     * BE WORSE. The v199 arms are APPENDED, so on exactly these plans they
     * never ran: Beacon Mobility's correct "100% of the first 3%" sits behind
     * an earlier arm that matched wrongly and won by position. Retry them here
     * and keep a result only if it passes the same gate. Plain head formula —
     * no tier suffix, because this bypasses the tier assembly above — which is
     * incomplete rather than wrong, and the quote is still shown beside it. */
    const q = out.matchText || t;
    const retry = mfMixedFraction(q) || mfEqualTo(q) || mfEqualToWords(q);
    if (retry) {
      const f = `${W(retry[1])}% of the first ${W(retry[2])}% of pay`;
      if (!misread(f, q)) {
        out.match = f;
        /* v221: one directly-following "R% of/on the next N%" tier, in the
         * same sentence, is part of this head (Smithbucklin: "100% up to the
         * first 4% …, plus 50% on the next 6%"). Never chained further. */
        const rest = q.slice((retry.index || 0) + retry[0].length);
        const nx = rest.match(/^[^.%]{0,80}?\b(?:and|plus),? (?:then |an additional )?(\d{1,3}(?:\.\d+)?) ?(?:percent|%) (?:of|on) (?:the |each )?next (\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
        if (nx) out.match += ` + ${+nx[1]}% of the next ${+nx[2]}%`;
      }
    }
    /* v222: and where the retry found nothing, the safe-harbor sentence's own
     * formula is a later arm in exactly v199's sense — the gate has already
     * ruled the first answer wrong, so it cannot be worse — and it must pass
     * the same gate. Solmax ("a BASIC safe harbor matching contribution equal
     * to 100% … no exceeding 3% … plus 50% … in excess of 3% but not in excess
     * of 5%") was withheld as "3% of the first 5% of pay" with nothing behind. */
    if (!out.match) {
      const sh = shMatchFormula(t, { boiler: BOILER });
      if (sh && !misread(sh.formula, cap(clean(t.slice(sh.idx, sh.idx + sh.span)), 2000))) applySh(sh);
    }
  }

  /* v90: whether a "prior to <date>" sentence states a REPLACED rule turns on
   * WHAT THE DATE MODIFIES, not on tense. Measured over the 465 labelled rows
   * whose quote carries such a date:
   *   36  the date modifies the MONEY or SERVICE - "Non-elective contributions
   *       that were MADE prior to July 1, 2002 ARE subject to a vesting
   *       schedule" is a live rule about legacy money. KEEP.
   *   132 the date modifies the PARTICIPANT - "participants ENROLLED in the
   *       Plan prior to July 29, 2015 ARE immediately vested" is a cohort
   *       still in force. KEEP.
   *   98  the date modifies the RULE, sentence-initial - "Prior to January 1,
   *       2020, participants were fully vested ... after two years". REPLACED.
   * Tense is a trap in both directions: the past-tense bucket held live
   * legacy-money rules ("were made ... are subject to") and the present-tense
   * bucket held superseded ones ("Prior to September 11, 2023, a participant
   * is 100% vested"), which is an auditor writing loosely, not a live rule.
   * v86 scoped this guard to spans the old gate had not answered because a
   * crude version removed correct labels. With the money/participant split
   * measured it can run unscoped. The label goes, the QUOTE STAYS - the
   * sentence is still the only thing the filing says about vesting. */
  const supersededRule = (x) =>
    /^[^.]{0,40}?\b(?:prior to|before)\s+(?:january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}\/|\d{4})/i.test(x)
    && !/(?:contributions?|amounts?|balances?|service|deferrals?)[^.]{0,30}?(?:made|earned|credited|allocated|incurred)?\s*(?:prior to|before)\s+(?:january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}\/|\d{4})/i.test(x)
    && !/\b(?:hired?|employed|enrolled|anyone who|who entered|terminated|participants? (?:who|in the plan|with)|employees? (?:who|in the plan|of))\b/i.test(x.slice(0, 140));

  // ---- vesting of EMPLOYER money (employee deferrals are always immediate) ----
  const vestSentences = [];
  const vre = /[^.]{0,220}\bvest(?:ed|ing)?\b[^.]{0,220}\./gi;
  let vm; let guard = 0;
  while ((vm = vre.exec(t)) && guard++ < 40) {
    const s = clean(vm[0]);
    // conditional/alternative schedules are not the plan's actual schedule:
    // top-heavy fallbacks and death/disability accelerations produced
    // "5-year cliff" claims that contradict the real graded schedule
    if (!BOILER.test(s) && !/defined benefit|pension benefit|top[- ]heavy|in the event (?:the plan|of (?:plan |the plan['’]s )?terminat|of death|of disab)|should the plan (?:be|become)|alternative vesting|if the plan (?:is|becomes)|vested upon (?:the )?(?:termination|discontinuation)|termination or discontinuation of the plan|upon (?:such |the |any )?termination of the plan/i.test(s) &&
      // death/disability ACCELERATION only excludes when the sentence has
      // no service schedule of its own — "100% vested after the completion
      // of three years of service or upon death" is a real 3-year cliff
      !(/vested [^.]{0,60}?upon [^.]{0,25}?(?:death|disab)/i.test(s) && !/years? of (?:vesting |credited |continuous )?service|completion of/i.test(s))
      || /\bvests? immediately\b/i.test(s)) vestSentences.push(s);
  }
  // sentences describing a SUPERSEDED schedule ("prior to January 1, 2021,
  // vesting was based on…", Silvertip) rank behind current-tense ones
  // forfeiture-accounting sentences ("forfeited non-vested accounts …
  // were used to reduce Company contributions") mention vesting words but
  // never state the schedule — 3,582 of them shipped as the vesting quote
  const vRank = (s) =>
    (/(?:prior to|before|until|through) (?:[a-z]+ \d{1,2},? )?\d{4}/i.test(s) ? 2 : 0) +
    (/forfeit/i.test(s) ? 1 : 0);
  vestSentences.sort((a, b) => vRank(a) - vRank(b));
  // "are vested immediately" word order counts the same as "immediately
  // vested"; and when the MATCH is stated immediately vested, a graded/
  // cliff schedule scoped ONLY to discretionary non-elective / profit-
  // sharing money must not displace it (Kast: safe-harbor match immediate,
  // PS graded 2–6 yrs — the match is the plan's active employer money)
  // "fully vested upon" must name an ENROLLMENT-type event — the bare
  // "upon" alternative matched "fully vested upon the termination or
  // discontinuation of the Plan", which is universal IRC-required
  // boilerplate in every plan, and shipped Sempra's 1-year cliff as
  // "Immediate" (owner-caught)
  const IMMED = /immediately? (?:(?:100|one hundred) ?(?:percent|%) )?(?:fully )?vested|vested immediately|\bvests? immediately\b|fully vested (?:at all times|immediately|upon (?:hire|enrollment|eligibility|entry|participation))|(?:100|one hundred) ?(?:percent|%) vested (?:at all times|immediately|in all)|always (?:fully |(?:100|one hundred) ?(?:percent|%) )?vested/i;
  const matchImmediate = vestSentences.some((s) =>
    /matching (?:contributions?|accounts?)|company match/i.test(s) && IMMED.test(s));
  // graded/cliff language always describes employer money — check it FIRST
  let horizonFallback = null; // 4-6yr full-vesting horizon, used only if nothing better is found
  // v93: a cliff read by SHAPE (v92) is a last resort, never a preemption. It
  // broke the sentence loop on first match and so beat the filed TABLE readers
  // that run after the loop: 48 plans lost a real "less than 2 yr: 0%, 2 yr:
  // 20% … 6 yr: 100%" schedule to one money type's single sentence.
  let shapeCliff = null;
  /* v212: the sentence the employer-scope-passing `remainderGraded || carveOut`
   * guard refuses a LABEL to. HELD rather than stored, and written after every
   * other vesting reader — see that guard for the 341 published quotes the
   * inline form displaced. */
  let guardHeldQuote = null;
  for (const s of vestSentences) {
    if (matchImmediate && /non.?elective|profit.?sharing/i.test(s) && !/match/i.test(s)) continue;
    // v81: an adjective between "per" and "year" is common and broke the
    // whole pattern — "A participant becomes 25% vested after one year of
    // service, INCREASING BY 25% PER ADDITIONAL YEAR, with full vesting
    // after four years of credited service" is a 4-year graded schedule
    // that read as nothing at all
    const graded = s.match(/(\d{1,2}) ?(?:percent|%) (?:per|a|each|for each|after each) (?:additional |subsequent |succeeding |full |completed |further )?year|vests? (\d{1,2}) ?(?:percent|%) after each year|graded vesting|graduated vesting/i);
    // a multi-step percent-at-year LIST is a graded schedule even though
    // no single step says "per year" — its final "100% after three years"
    // step matched the cliff pattern and shipped a graded schedule as
    // "3-year cliff" (Wisconsin Cheese class, both hire-date cohorts)
    const steps = (s.match(/\d{1,2} ?(?:percent|%)(?: vested)? after (?:\w{3,5}|\d{1,2}) years?/gi) || []).length;
    /* v89: that pattern needs the percentage ADJACENT to "after N years", and
     * auditors put the money type in between: "Participants become 50% vested
     * in the Employer's matching contributions AND EARNINGS THEREON after two
     * years of service and 100% vested after three years" counted one step, so
     * the sentence fell through and its final step matched the cliff reader —
     * shipping a 2-step ladder as a 3-year CLIFF. Measured on the v88 data:
     * 175 rows, 75 stored as a cliff and 100 as "N-year schedule (shape not
     * stated)". Held back until v88 because relabelling to a bare "Graded
     * schedule" dropped the horizon; the post-pass now restores it, so the
     * 100 schedule rows keep their year and gain the shape.
     * Two DISTINCT percentages with at least one under 100 — distinct values,
     * not step count, because two 100% steps are two cliffs for two money
     * types. Additive by construction: only sentences the narrow detector
     * could not see reach this. */
    const wideSteps = [...new Set([...s.matchAll(/(\d{1,3}|one hundred) ?(?:percent|%)[^.]{0,130}?after(?: completing| the completion of)?[^.]{0,25}?\b(?:\w{3,5}|\d)\s+years?/gi)]
      .map((m) => (String(m[1]).toLowerCase() === "one hundred" ? 100 : +m[1])))];
    const wideLadder = wideSteps.length >= 2 && wideSteps.some((v) => v < 100);
    if (steps >= 2 || wideLadder) { out.vesting = "Graded schedule"; out.vestingText = cap(s); break; }
    // 3rd alternative tolerates intervening words — "fully vested in
    // employer matching contributions, and earnings thereon, upon
    // completion of three years of service" (Northrop Grumman)
    // 6th alternative: "Vesting … occurs upon the earliest of … credited
    // with one year of vesting service" (Sempra) — earliest-of lists put
    // the schedule behind an alternatives structure no other shape catches
    /* v84: a LADDER is not a cliff. The reversed-order arms added below
     * ("are vested 100% after three years") match the first step of a
     * multi-step sentence too — "become 50% vested … after completing one
     * year … and 100% vested after completing two years" read as a 1-year
     * cliff, worse than the 2-year cliff it replaced. Two DISTINCT
     * percentages with at least one under 100 is a ladder; two 100% steps
     * are two cliffs for two money types, which is why the test is on
     * distinct values and not on step count. Measured: this leaves the
     * existing cliff readings untouched and only holds the new arms back.
     * (The 237 rows where a ladder currently reads as an N-year schedule or
     * a cliff are a separate change — relabelling them "Graded schedule"
     * would drop the horizon, and "6-year graded" needs the frontend
     * considered. Recorded as a v85 candidate, not smuggled in here.) */
    /* v86: the 80-char window between "100% vested" and "after N years" was
     * cutting off the money-type list auditors actually write — "100% vested
     * in the Company's discretionary employer match and discretionary
     * non-elective profit-sharing contributions, if any, after 5 years" is
     * 130 characters wide. Sized against the stored quotes: 163 rows that
     * state a plain cliff and carried no label, none of them ladders, none
     * with an unusable year.
     * The extra width can bridge TWO vesting claims, though, and then the
     * years belong only to the later one: "100% vested in the Company match
     * … and are vested in the Company RETIREMENT CONTRIBUTION upon completion
     * of 2 years" is two employer sources with different rules.
     * Scoped per the standing rule: this guard applies ONLY where the extra
     * width was needed. A span the 80-char window already matched keeps its
     * old answer — measured, a global version would have removed 13 existing
     * cliff labels, and reading them they are almost all correct, because the
     * commonest two-claim sentence is "employee money immediate AND employer
     * money after N years", where the cliff describes the employer money. */
    const cliffNarrow = /(?:(?:100|one hundred) ?(?:percent|%)|fully) vest(?:ed)?[^.]{0,80}?(?:after|upon)(?: the)?(?: complet\w+(?: of)?)? (?:\w{3,5}|\d) years?/i.test(s);
    const twoClaims = (span) => !cliffNarrow
      && /\bvest(?:ed|s|ing)?\b[^.]{0,120}?\b(?:and|but|while|whereas)\b[^.]{0,60}?\bvest(?:ed|s|ing)?\b/i.test(span);
    const ladderPcts = [...new Set([...s.matchAll(/(\d{1,2}|100) ?(?:percent|%)(?: vested)?[^.]{0,130}?after(?: completing| the completion of)?[^.]{0,25}?(?:\w{3,5}|\d{1,2}) years?/gi)].map((m) => +m[1]))];
    /* v87: a bare percentage TABLE is graded evidence too, and the ladder
     * test above could not see it — it requires "% … after N years", which a
     * rendered table never says: "…ntage Less than 1 0% 1 33% 2 67% 3 100%
     * Participants become fully vested in the Company's discretionary
     * non-elective contribution portion…" shipped as a 3-year CLIFF, which
     * tells the participant they get nothing for three years when they are
     * earning a third a year. Three of v86's 30 Graded->cliff moves were
     * this shape. Three or more distinct percentages with at least two under
     * 100 is a schedule, not a cliff. */
    const allPcts = [...new Set((s.match(/\b(\d{1,3}) ?%/g) || []).map((x) => parseInt(x)))];
    const pctTable = allPcts.length >= 3 && allPcts.filter((v) => v < 100).length >= 2;
    const isLadder = (ladderPcts.length >= 2 && ladderPcts.some((v) => v < 100)) || pctTable;
    let cliff = s.match(/(?:(\w{3,5}|\d)[- ]year cliff|cliff vesting[^.]{0,40}?(\w{3,5}|\d) years?|(?:(?:100|one hundred) ?(?:percent|%)|fully) vest(?:ed)?[^.]{0,130}?(?:after|upon)(?: the)?(?: complet\w+(?: of)?)? (\w{3,5}|\d) years?|0 ?(?:percent|%) vested until (\w{3,5}|\d) years|vests? (?:100|one hundred) ?(?:percent|%)[^.]{0,60}?(?:after|upon)(?: the)?(?: complet\w+(?: of)?)? (\w{3,5}|\d) years?|vest(?:ing|s)?\b[^.]{0,170}?credited with (\w{3,5}|\d) years? of (?:vesting |credited |continuous )?service|\bvest(?:ed|s)?\s+(?:at\s+)?(?:100|one hundred) ?(?:percent|%)[^.]{0,60}?(?:after|upon|following)(?: the)?(?: complet\w+(?: of)?)?\s+(\w{3,5}|\d)[\s(]*\d?\)?\s*years?|vesting of (?:100|one hundred) ?(?:percent|%)[^.]{0,40}?after[^.]{0,25}?(\w{3,5}|\d) years?|(?:100|one hundred) ?(?:percent|%) vesting occurr\w+[^.]{0,40}?after[^.]{0,25}?(\w{3,5}|\d)[\s(]*\d?\)?\s*years?|\b(?:fully |(?:100|one hundred) ?(?:percent|%) )vest\w*[^.]{0,110}?after (?:obtaining|completing|they complete)[^.]{0,25}?(\w{3,5}|\d) (?:or more )?years?|\bvest\w*[^.]{0,60}?(?:fully|(?:100|one hundred) ?(?:percent|%))[^.]{0,60}?after (?:obtaining|completing|they complete)[^.]{0,25}?(\w{3,5}|\d) (?:or more )?years?|\bis (?:100|one hundred) ?(?:percent|%) after[^.]{0,25}?(\w{3,5}|\d) years?)/i);
    if (graded) { out.vesting = "Graded schedule"; out.vestingText = cap(s); break; }
    /* v92: the cliff alternation above is a SPELLING LIST, and a sample of 12
     * real filings drawn from the 2,159 vesting-quote-only rows showed 12 of 12
     * stating a plain cliff it cannot read: "vest fully when such participant
     * ATTAINS two years of credited service", "fully vested … FOLLOWING
     * COMPLETION of three years", "are NOT VESTED UNTIL completion of 2 years
     * … at which time they become 100% vested", "fully vested … after
     * ATTAINING six years", "AFTER 4 years of service, Company contributions
     * become fully vested". Each needs its own arm in a regex that is already
     * 1,400 characters long, and the next filing will use a verb none of them
     * lists — the same failure that produced v76's FEIN guard and v91's match
     * splice. So match on SHAPE instead: a full-vesting claim and a service
     * duration inside one sentence, close together. Every existing guard still
     * applies, because this only supplies the match the alternation missed. */
    let cliffFromShape = false;
    if (!cliff) {
      // "36 months of vesting service" is three years; anything not a whole
      // number of years is left to the quote, which states it exactly
      const monthsAsYears = (txt) => {
        const m = /\b(\d{1,3}) months? of (?:vesting |credited |continuous )?(?:service|employment)/i.exec(txt);
        if (!m || +m[1] % 12 || +m[1] < 12 || +m[1] > 84) return null;
        const out = [m[0], String(+m[1] / 12)];
        out.index = m.index;
        return out;
      };
      const fullClaim = /(?:(?:100|one hundred) ?(?:percent|%)|fully)[ -]?vest\w*|vest\w* fully|not vested until|(?:are|is) not vested/i;
      // "becomes vested after one year of service" states a cliff without the
      // word "fully" — trustworthy only when the sentence names no partial
      // percentage, otherwise it is one step of a ladder
      // Ford states the whole rule with the bare verb and no adverb at all:
      // "Company matching contributions and FRP Contributions VEST three years
      // after the original date of hire." Requiring "vested"/"fully"/"100%"
      // loses it, so accept "<contributions> vest" — anchored on the noun, not
      // on the verb alone, which would fire on any vesting sentence anywhere.
      const bareClaim = /becomes? vested|(?:are|is) vested|contributions?\b[^.]{0,60}?\bvest\b/i;
      // A PARTIAL percentage anywhere in the sentence means the participant
      // earns the money in pieces, so the year count is the END of a graded
      // schedule, not a cliff: "Company contributions vest 25% FOR EACH of the
      // first two calendar years … and become fully vested after the
      // participant completes three years" reads as a 3-year cliff under a
      // count-based ladder test (only two distinct percentages) and would tell
      // that participant they get nothing for three years when they earn a
      // quarter of it a year. 0 and 100 are the cliff's OWN vocabulary
      // ("0% vested … until they complete two years, after which … 100%") and
      // stay allowed.
      const partialPct = allPcts.some((v) => v > 0 && v < 100);
      // and a carve-out sentence describes two money types at once ("all
      // contributions are fully vested at all times, EXCEPT the employer's
      // non-elective contributions, which require three years"). Naming
      // either half alone misdescribes the other, so leave the sentence to
      // the paths v81 already settled rather than relitigating it here.
      const carveOut = /\b(?:except|other than|with the exception of)\b/i.test(s);
      // a COLLECTIVELY BARGAINED cohort is not the plan: "All participants are
      // immediately vested … Participants NOT COVERED by a collective
      // bargaining agreement are also immediately vested in the Employer's safe
      // harbor contributions. Participants COVERED by a collective bargaining
      // agreement are vested in the Employer's non-safe-harbor contribution …
      // after the completion of three years of service." Everyone outside the
      // CBA gets employer money immediately, so "3-year cliff" would be wrong
      // for most of the plan. Hire-date cohorts differ — those already carry a
      // "(varies by hire date per the filing)" label — but no such disclosure
      // exists for bargaining units, so the sentence stays with its quote.
      const unionCohort = /collective(?:ly)? bargain|union[- ]represent|\bunion\b[^.]{0,40}(?:employee|participant|member)|(?:not )?covered by a (?:collective|cba)/i.test(s);
      const onlyFullPcts = allPcts.every((v) => v === 100);
      // "100% vested PROPORTIONALLY OVER three years", "vested OVER a period of
      // three years", "vesting … is BASED ON years of service" all describe
      // earning the money across the years, or state no shape at all. Reading
      // any of them as a cliff says the participant gets nothing until year N.
      // "vest … ON A SCHEDULE BEGINNING AFTER two years of service" and "vest in
      // increments of 20% BEGINNING AT the end of the second year" both name a
      // schedule's STARTING point, not the year the money is fully earned
      const gradedWording = /over a period of|proportionally over|\bover \w+ years?\b|based on (?:continuous |credited )?years of service|ratabl[ey]|in increments|each year thereafter|on a (?:graduated |vesting |graded )?schedule|beginning (?:at|after)|graduated basis/i.test(s);
      const claimRe = partialPct || carveOut || unionCohort || gradedWording ? null
        : fullClaim.test(s) ? fullClaim : (!isLadder && onlyFullPcts ? bareClaim : null);
      const cm = claimRe && claimRe.exec(s);
      /* v95, from six of the largest plans in the country, each showing no
       * vesting answer while its filing states one plainly. The duration
       * pattern only knew "N years of service":
       *   Ford            "vest three years after the original date of hire"
       *   American        "employed for two years before becoming 100% vested"
       *   Johnson&Johnson "completed a three-year period of service"
       *   Bank of America "fully vested after completion of 36 MONTHS of
       *                    vesting service"
       * Months are accepted only in whole years (12/24/36/48/60/72): a filing
       * that says 18 months means something the year label cannot express, and
       * guessing is worse than the quote alone. */
      const dm = cm && (/(\w{3,5}|\d)\+? (?:plan )?years? of (?:vesting |credited |continuous |eligibility )?(?:service|employment)/i.exec(s)
        || /(\w{3,5}|\d{1,2}) years? (?:after|from)[^.]{0,40}?(?:date of hire|hire date|original hire|date of employment|employment date)/i.exec(s)
        || /\bemployed[^.]{0,20}?for (\w{3,5}|\d{1,2}) years?/i.exec(s)
        || /(\w{3,5}|\d{1,2})[- ]year period of (?:credited |continuous |vesting )?service/i.exec(s)
        || monthsAsYears(s));
      if (cm && dm && !isLadder) {
        const a = Math.min(cm.index, dm.index);
        const b = Math.max(cm.index + cm[0].length, dm.index + dm[0].length);
        // the claim and the duration must belong to each other: a full stop
        // between them is two statements, and 200 characters is the widest
        // span any of the 12 sampled filings needed
        if (b - a <= 200 && !/[.;]\s/.test(s.slice(a, b))) {
          cliff = [s.slice(a, b), dm[1]];
          cliff.index = a;
          cliffFromShape = true;
        }
      }
    }
    if (cliff) {
      // v84 added five arms with the percentage AFTER the verb ("are vested
      // 100% after three years"); their capture groups are 7-11, and reading
      // only 1-6 would have matched the sentence and then produced NaN
      // groups 7-11 are the v84 reversed-order arms; on a ladder they are
      // matching a step, not the plan's cliff, so let the sentence fall
      // through to the graded readers instead of naming a wrong year
      const gi = cliff.slice(1).findIndex((g) => g != null);
      // a ladder IS a graded schedule, so say that rather than falling
      // through to nothing: "become 50% vested … after completing one year
      // … and 100% vested after completing two years" is graded, and the
      // step-count detector above missed it because its window could not
      // span the clause between the percentage and "after"
      if (twoClaims(cliff[0])) continue;
      /* …and a rule the filing has already REPLACED is not this plan's rule:
       * "PRIOR TO JULY 1, 2019, participants were fully vested in the
       * employer's matching and profit-sharing contributions … after three
       * years". Same scoping as twoClaims — 99 EXISTING cliff labels open
       * with a date clause and that population is contaminated: "Participants
       * HIRED BEFORE July 1, 2009 are 100% vested after three years" is a
       * cohort, already labelled correctly by hireSplitLabel. Untangling
       * those needs its own pass; this only stops the widening adding new ones. */
      /* v88: the cohort exemption was too narrow and the guard suppressed the
       * quote. Both found by reading run #172. "ANYONE WHO ENTERED the Plan
       * prior to January 1, 2008, IS always 100% vested", "Participants IN THE
       * PLAN before November 21, 2019 ARE immediately vested", "participants
       * ENROLLED on or before December 31, 2021 ARE immediately vested" all
       * describe WHO, in the present tense — they are live cohort rules, not
       * rules the plan replaced. 5 correct labels were dropped.
       * And the guard must keep the QUOTE: a superseded sentence is still the
       * only thing the filing says about vesting, it is verbatim, and it dates
       * itself so a reader can see what it is. 13 schedule-bearing quotes were
       * suppressed — the FOURTH time a new guard has taken the evidence with
       * the answer (v82, v83, v84, now v86/87). */
      if (supersededRule(s)) {
        if ((!out.vestingText || vestingQuoteUpgrade(out, cap(s))) && !/forfeit/i.test(s)) out.vestingText = cap(s);
        continue;
      }
      if (isLadder && (gi >= 6 || pctTable)) { out.vesting = "Graded schedule"; out.vestingText = cap(s); break; }
      const n = cliff[gi + 1];
      // ordinals too: "100% vesting is achieved after the FIFTH year of
      // service" — 9 quotes state the year that way and captured a word the
      // map did not know, yielding NaN. NaN was harmless (both range tests
      // below fail) but the filing does state the number.
      const num = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
        first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6 }[String(n).toLowerCase()] || +n;
      // IRC §411(a)(2)(B) caps DC cliff vesting at 3 years — a "5-year
      // cliff" reading is a misparsed graded schedule or service reference
      // 4-6 years cannot be a cliff, but the filing DOES state when the
      // participant is fully vested — Swinerton's "100% vested after five
      // years of credited service" was dropped to nothing. Remember it as a
      // LAST RESORT only: taking it here would break the sentence loop and
      // preempt a graded schedule or an immediate-vesting statement later in
      // the notes, which the sweep caught it doing to 20 plans.
      if (num >= 4 && num <= 6 && !horizonFallback) {
        horizonFallback = { num, text: s.length > 300 && cliff.index > 60
          ? cap("…" + s.slice(Math.max(0, cliff.index - 60))) : cap(s) };
      }
      /* v86: "ratably" / "pro-rata" / "in equal installments" means the
       * participant earns a share each year — that is a GRADED schedule, and
       * calling it an N-year cliff tells them they get nothing until year N,
       * which is the opposite of true. 17 stored cliff labels say it outright:
       * "A participant is 100% vested RATABLY after three years of credited
       * service", "Vesting is on a ratable, three-year GRADUATED basis",
       * "fully vested on a PRO-RATA basis after three years".
       * Scoped to the CLIFF range (1-3) on purpose: a 4-6 year reading is
       * already stored as "N-year schedule (shape not stated)", and turning
       * that into a bare "Graded schedule" would DROP the horizon, which is
       * the trade deferred as the v85 label-format candidate. */
      if (num >= 1 && num <= 3 && /\bratabl[ey]\b|\bpro[- ]rata\b|\bin equal (?:annual )?installments\b/i.test(s)) {
        out.vesting = "Graded schedule";
        out.vestingText = s.length > 300 && cliff.index > 60
          ? cap("…" + s.slice(Math.max(0, cliff.index - 60))) : cap(s);
        break;
      }
      if (num >= 1 && num <= 3 && cliffFromShape) {
        // hold it: a table or graded reading later in the notes is the more
        // complete answer and must get first refusal
        // employerMoney belongs to the immediate-vesting loop; test this
        // sentence directly rather than reaching for a name from another scope
        if (!shapeCliff) shapeCliff = { num,
          employer: /matching|employer|company|non.?elective|profit.?sharing|discretionary/i.test(s),
          text: s.length > 300 && cliff.index > 60
            ? cap("…" + s.slice(Math.max(0, cliff.index - 60))) : cap(s) };
        continue;
      }
      if (num >= 1 && num <= 3) {
        out.vesting = `${num}-year cliff`;
        // long amendment sentences bury the cliff phrase past the 300-char
        // cap — window the quote around the MATCH so it always contains
        // the number it proves (the 3 residual audit mismatches were all
        // this: "amended … to retain the six-year schedule … and reduce …"
        // with "three-year cliff" cut off at char 300)
        out.vestingText = s.length > 300 && cliff.index > 60
          ? cap("…" + s.slice(Math.max(0, cliff.index - 60)))
          : cap(s);
        break;
      }
    }
  }
  /* v221 — WHICH MONEY DOES A TABLE DESCRIBE? Every table reader below
   * publishes "Vesting schedule as filed — …" under the heading
   * "Employer-money vesting", and that synthesised quote carries no money
   * word, so the page could never say which source the table is for. Cencora
   * (21,967 readers) files "The vesting of the Company’s DISCRETIONARY
   * contributions … is based on a graded schedule as follows:" after a
   * sentence saying the MATCH is immediately vested; Omnicom's table was the
   * PRIOR-EMPLOYER PROFIT-SHARING one. A uniform read of the 11,503
   * table-derived labels found 2 of 3 readable members wrong the same way.
   * So each reader records where its rows START (`vestTableAt`), and
   * `vestScopePass` reads the clause introducing the table. */
  let vestTableAt = -1;
  const vestLeadIn = (at) => {
    // a lead-in that ENDS its sentence before the table ("…as shown below.")
    // must not be cut at its own full stop
    let w = t.slice(Math.max(0, at - 320), at).replace(/[\s.]+$/, "");
    const cut = Math.max(w.lastIndexOf("%"), w.lastIndexOf(". "), w.lastIndexOf("; "));
    if (cut >= 0) w = w.slice(cut + 1);
    // the INTRODUCING clause ends at its colon; what follows is the table's
    // own column header, which can name a second source (a two-column table)
    const colon = w.lastIndexOf(":");
    return colon > 0 ? w.slice(0, colon) : w;
  };
  // vesting stated as a service-year TABLE rather than prose ("2 Years 20,
  // 3 Years 40, ... 5 Years 100" — Kohler style). Require 3+ pairs with
  // non-decreasing percentages ending at 100 within reach of a "vest" word.
  if (!out.vesting) {
    for (const m of t.matchAll(/\bvest(?:ed|ing)?\b/gi)) {
      const win = t.slice(m.index, m.index + 500);
      const pm = [...win.matchAll(/(?<!than )\b(\d{1,2}) ?years? +(\d{1,3})(?: ?(?:percent|%))?(?=[ .,;)])/gi)];
      const pairs = pm.map((p) => [+p[1], +p[2], p.index]).filter(([y, pc]) => y >= 1 && y <= 10 && pc <= 100);
      if (pairs.length >= 3 && pairs[pairs.length - 1][1] === 100 &&
          pairs.every(([, pc], i2) => i2 === 0 || pc >= pairs[i2 - 1][1])) {
        out.vesting = "Graded schedule";
        out.vestingText = cap("Vesting schedule as filed — " + pairs.map(([y, pc]) => `${y} yr: ${pc}%`).join(", "));
        vestTableAt = m.index + pairs[0][2];
        break;
      }
    }
  }
  // header-labeled tables with BARE digit rows — "Years of Service  Vesting
  // Percentage / Less than 1  0% / 1  20% / … / 5 or more  100%" (Simmons
  // Foods) carry no "years" word per row, so the pairs fallback misses them
  if (!out.vesting) {
    // header variants: "Vested / Years of Service / Percentage" (AVI-SPL)
    // puts "Vested" ABOVE the column pair — the label order is free-form
    // floating-label headers put "Vesting"/"Vested" ABOVE the columns, so
    // the linearized order is "Vesting Years of Credited Service
    // Percentage" (AbbVie) or just "Vesting Service percentage" (Abbott)
    // v56 S&P-sweep header variants: "Completed Years of Service Percent
    // Vested" (Micron, Generac), "Years of Service Vesting" (UnitedHealth),
    // "Years of Service Vested %" (Transdigm), reversed "Percent Years of
    // vesting service vested" (Weyerhaeuser), "Vested Percentage Years of
    // service" (Rollins)
    const TH_RE = /years of\s+percent\s+(?:credited |continuous |vesting )?service\s+vested|years of (?:credited |continuous )?(?:service|vesting service)\s+(?:vesting|vested) percentage|following vesting schedule:?\s+years\s+(?:employer|vested|vesting)|vested\s+years of service\s+percentage|following schedule:?\s*vested\s+years of service\s+percentage|years of service\s+percentage|(?:vesting|vested)\s+(?:years of (?:credited |continuous )?service|service)\s+percentage|(?:completed )?years of (?:credited |continuous |vesting )?service\s+percent(?:age)? vested|years of service\s+vesting\b|years of (?:credited |continuous )?service\s+vested ?%?|percent\s+years of (?:vesting |credited |continuous )?service\s+vested|vested percentage\s+years of service|years of (?:credited |continuous )?service\s+%\s*vested|years\s+percentage\s+of service\s+vested|vested\s+(?:completed\s+)?years of (?:credited |continuous )?service\s+percent/i;
    const th = t.match(TH_RE);
    /* v221: a SECOND header table whose lead-in names the MATCH outranks a
     * first one introduced as another source's (see vestScopePass). Only
     * consulted when the first table's own lead-in names a non-match source,
     * so a plan whose first table is the match table cannot move. */
    let thAt = th;
    if (th && VEST_SRC_OTHER.test(vestLeadIn(th.index)) && !VEST_SRC_MATCH.test(vestLeadIn(th.index))) {
      const THG = new RegExp(TH_RE.source, "gi");
      for (const m2 of t.matchAll(THG)) {
        if (m2.index <= th.index) continue;
        if (VEST_SRC_MATCH.test(vestLeadIn(m2.index))) { thAt = m2; break; }
      }
    }
    const th0 = th;
    for (const thTry of thAt !== th0 ? [thAt, th0] : [th0]) {
    if (out.vesting) break;
    const th = thTry;
    if (th) {
      let win = t.slice(th.index + th[0].length, th.index + th[0].length + 340);
      // "2 years but less than 3 years 25%" states the year the percentage
      // STARTS at; read as "less than 3 years 25%" it moved Cencora's whole
      // schedule a year later (the v99 US Foods defect in a second spelling)
      // v224: "Fewer than 2 years 0% / 2 years but fewer than 3 years 20%" (Cintas)
      win = win.replace(/\bfewer than\b/gi, "less than");
      win = win.replace(/\b(\d{1,2})(?: years?)?,? but less than \d{1,2}(?: years?)?/gi, "$1 years")
        .replace(/\b(\d{1,2}) years? or more\b/gi, "$1 or more")
        .replace(/\b(\d{1,2}) (?:and|or) (?:over|above|thereafter)\b/gi, "$1 or more");
      // stop at resumed prose — back-to-back tables (AbbVie files the
      // match cliff then the ASP+ graded schedule) otherwise interleave
      // into one non-monotonic pair list that fails both shapes
      const cut = win.search(/(?:vesting|vested) in\b|is based on|according to|are forfeited/i);
      if (cut > 0) win = win.slice(0, cut);
      // "—%" / "–%" is a zero cell (Weyerhaeuser, Simon Property)
      win = win.replace(/[–—]\s*%/g, "0%");
      const W2N = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
      /* v99: a RANGE row names the year the percentage STARTS, not the year it
       * ends. US Foods files "Less than 1 / 0%, 1 to 2 / 33%, 2 to 3 / 67%,
       * 3 or more / 100%" — a participant with ONE year of service is 33%
       * vested. Matching a bare number grabbed the range's UPPER bound and
       * stored "2 yr: 33%, 3 yr: 67%", shifting the whole schedule a year
       * later and understating every participant's vested balance.
       * Owner-reported 2026-09-01 from the filing itself. */
      const lowerBound = (lbl) => lbl.replace(/^(\d{1,2})\s*(?:to|through|[-–—])\s*\d{1,2}/, "$1");
      const RANGE = "\\d{1,2}\\s*(?:to|through|[-–—])\\s*\\d{1,2}(?: years?(?: of service)?)?";
      const pairs = [...win.matchAll(new RegExp("(" + RANGE + "|less than (?:\\d{1,2}|one|two|three|four|five|six)(?: years?(?: of service)?)?|(?:\\d{1,2}|one|two|three|four|five|six)(?: or more)?(?: years?(?: of service)?)?(?: or more| ?\\+)?) +(\\d{1,3}) ?%", "gi"))]
        .map((p) => [lowerBound(p[1].toLowerCase()), +p[2]]).filter(([, pc]) => pc <= 100);
      // bare-number tables ("Less than 2  0% / 2  20 / 3  40 … 6 or more
      // 100") print the percent sign only on the first row or not at all
      // (Simon Property) — a second scan without the % requirement,
      // accepted only with the strong structural guards below (>=4 rows,
      // ascending years, monotonic to exactly 100)
      if (pairs.length < 3) {
        const bare = [...win.matchAll(new RegExp("(" + RANGE + "|less than \\d{1,2}|\\d{1,2}(?: or more| ?\\+)?)(?: years?(?: of service)?)? +(\\d{1,3}) ?%?(?=[ \\n]|$)", "gi"))]
          .map((p) => [lowerBound(p[1].toLowerCase()), +p[2]]).filter(([, pc]) => pc <= 100);
        const yrs = bare.map(([y]) => +(y.match(/\d+/) || [0])[0]);
        const yAsc = yrs.every((v, i2) => i2 === 0 || v >= yrs[i2 - 1]);
        if (bare.length >= 4 && yAsc && bare[bare.length - 1][1] === 100 &&
            bare.every(([, pc], i2) => i2 === 0 || pc >= bare[i2 - 1][1])) { pairs.length = 0; pairs.push(...bare); }
      }
      const mono = pairs.every(([, pc], i2) => i2 === 0 || pc >= pairs[i2 - 1][1]);
      // an OCR-garbled 100% row ("Sy) 100%" — Builders FirstSource) drops
      // the terminal pair; ≥4 monotonic rows rising from ≤25 is still a
      // graded schedule even when the readable rows stop at 80%
      if (mono && (pairs.length >= 3 && pairs[pairs.length - 1][1] === 100 ||
                   pairs.length >= 4 && pairs[pairs.length - 1][1] >= 80 && pairs[0][1] <= 25)) {
        out.vesting = "Graded schedule";
        out.vestingText = cap("Vesting schedule as filed — " + pairs.map(([y, pc]) => `${y.replace(/ ?(?:or more )?years?(?: of service)?$/, "")} yr: ${pc}%`).join(", "));
      } else if (pairs.length === 2 && pairs[0][1] === 0 && pairs[1][1] === 100) {
        // a two-row 0%→100% table is a CLIFF stated tabularly ("Less than
        // two years 0% / Two years or more 100%" — Abbott, AbbVie)
        const yw = pairs[1][0].match(/\d{1,2}|one|two|three|four|five|six/);
        const n = yw ? (W2N[yw[0]] || +yw[0]) : 0;
        if (n >= 1 && n <= 3) {
          out.vesting = `${n}-year cliff`;
          out.vestingText = cap("Vesting schedule as filed — " + pairs.map(([y, pc]) => `${y}: ${pc}%`).join(", "));
        }
      }
      if (out.vesting) vestTableAt = th.index;
    }
    }
  }
  // months-based cliff: "fewer than 12 months – 0%; 12 or more months –
  // 100%" (FedEx) — a 1-year cliff stated in months
  if (!out.vesting) {
    const mo = t.match(/(?:fewer|less) than (\d{1,2}) months?[^%]{0,12}?0 ?%;? ?\1 (?:months? )?or more(?: months?)?[^%]{0,12}?100 ?%/i);
    if (mo && +mo[1] % 12 === 0 && +mo[1] <= 36) {
      out.vesting = `${+mo[1] / 12}-year cliff`;
      out.vestingText = sentence(mo.index);
    }
  }
  // months-stated graded tables: "24 months but less than 36 months 25% …
  // 60 months or more 100%" (Textron)
  if (!out.vesting) {
    const runs = [...t.matchAll(/(\d{1,3}) months?(?: but less than \d{1,3} months?| or more)? +(\d{1,3}) ?%/gi)];
    let cur = [], best = null;
    for (const m of runs) {
      if (cur.length && m.index - cur[cur.length - 1].index > 110) cur = [];
      cur.push(m);
      if (cur.length >= 3 && +cur[cur.length - 1][2] === 100) best = [...cur];
    }
    if (best) {
      const vals = best.map((m) => +m[2]);
      const mono = vals.every((v, i2) => i2 === 0 || v >= vals[i2 - 1]) && vals.every((v) => v <= 100);
      if (mono && /vest/i.test(t.slice(Math.max(0, best[0].index - 260), best[0].index))) {
        out.vesting = "Graded schedule";
        out.vestingText = cap("Vesting schedule as filed — " + best.map((m) => `${+m[1]} mo: ${+m[2]}%`).join(", "));
        vestTableAt = best[0].index;
      }
    }
  }
  // graded schedules as PROSE pair runs with no table header:
  // "2 years – 20%; 3 years – 40%; … 6 years – 100%" (J.B. Hunt),
  // "0 years of service 0% 1 year of service 25% …" (AvalonBay).
  // Demands ≥3 tightly-spaced pairs, monotonic, ending at exactly 100,
  // with vesting vocabulary just before the run.
  if (!out.vesting) {
    const runs = [...t.matchAll(/(\d{1,2}) ?years?(?: of (?:vesting |credited |continuous )?service)?(?: (?:or more|and (?:greater|above|over|more)))? ?[–—:=-]? ?(\d{1,3}) ?%/gi)];
    let cur = [], best = null;
    for (const m of runs) {
      if (cur.length && m.index - cur[cur.length - 1].index > 90) cur = [];
      cur.push(m);
      if (cur.length >= 3 && +cur[cur.length - 1][2] === 100) best = [...cur];
    }
    if (best) {
      const vals = best.map((m) => +m[2]);
      const mono = vals.every((v, i2) => i2 === 0 || v >= vals[i2 - 1]) && vals.every((v) => v <= 100);
      if (mono && /vest/i.test(t.slice(Math.max(0, best[0].index - 260), best[0].index))) {
        out.vesting = "Graded schedule";
        out.vestingText = cap("Vesting schedule as filed — " + best.map((m) => `${m[1]} yr: ${+m[2]}%`).join(", "));
        vestTableAt = best[0].index;
      }
    }
  }
  // rate-first prose spans: "40% for 3 years but less than 4 years, 70% for
  // 4 years …, 100% for 5 years or more" (Omnicom)
  /* v221: Omnicom files TWO such tables — "Participants vest in any employer
   * MATCHING contributions …: 0 % for less than 2 years, 40 % for 2 years …,
   * 100 % for 3 years or more; or, … Participants vest in PRIOR EMPLOYER
   * PROFIT SHARING contributions …: 0 % … 20 % … 50 % … 70 % … 100 % for 5
   * years or more" — and this reader kept the LAST run, so 58,233 readers were
   * shown the legacy profit-sharing table as the plan's employer-money rule.
   * A run whose lead-in names the MATCH now wins; otherwise the last run, as
   * before. The "0 % for LESS THAN n years" row is read too, so the table
   * states its own zero step. */
  if (!out.vesting) {
    const runs = [...t.matchAll(/(\d{1,3}) ?% for (less than )?(\d{1,2}) years?/gi)];
    let cur = [], best = null; const all = [];
    for (const m of runs) {
      if (cur.length && m.index - cur[cur.length - 1].index > 130) cur = [];
      if (m[2] && cur.length) cur = [];
      cur.push(m);
      if (cur.length >= 2 && +cur[cur.length - 1][1] === 100) {
        best = [...cur];
        if (all.length && all[all.length - 1][0].index === best[0].index) all[all.length - 1] = best; else all.push(best);
      }
    }
    const okRun = (b) => {
      const vals = b.map((m) => +m[1]);
      return vals.every((v, i2) => i2 === 0 || v >= vals[i2 - 1]) && vals.every((v) => v <= 100)
        && /vest/i.test(t.slice(Math.max(0, b[0].index - 260), b[0].index));
    };
    const matchRun = all.find((b) => okRun(b) && VEST_SRC_MATCH.test(vestLeadIn(b[0].index)));
    if (matchRun) best = matchRun;
    if (best && okRun(best)) {
      out.vesting = "Graded schedule";
      out.vestingText = cap("Vesting schedule as filed — " + best.map((m) => `${m[2] ? "less than " : ""}${m[3]} yr: ${+m[1]}%`).join(", "));
      vestTableAt = best[0].index;
    }
  }
  // a bare "subject to a five-year vesting schedule" / "based on a 6-year
  // vesting schedule" states the horizon but not the shape — say exactly
  // that much rather than nothing (or worse, guessing cliff vs graded)
  if (!out.vesting) {
    const horizon = t.match(/(?:subject to|based (?:up)?on|follows?|under) a (\w{3,5}|\d)[- ]year (?:graded )?vesting schedule/i);
    if (horizon) {
      const num = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }[String(horizon[1]).toLowerCase()] || +horizon[1];
      if (num >= 2 && num <= 6) {
        out.vesting = `${num}-year schedule (shape not stated)`;
        out.vestingText = sentence(horizon.index);
      }
    }
  }
  // "immediate" only counts when the sentence explicitly covers employer money
  /* v211 RUNS THIS LOOP TWICE, AND THE SECOND PASS IS THE WHOLE SAFETY CASE.
   *
   * Pass 0 is byte-for-byte the shipped loop: `waPass` is 0, so `wholeAcctOnly`
   * is false on every sentence and nothing about today's behaviour can change.
   * Pass 1 runs ONLY if pass 0 settled no label, and it is the pass in which
   * the whole-account arm is live.
   *
   * WHY, measured. The arm was first written as a plain disjunct inside this
   * one loop, and the differential said LABELS LOST 0, LABELS RELABELLED 0 —
   * and QUOTES CHANGED on 17 plans / 12,879 readers that ALREADY published
   * `Immediate`. *Adding a WRITER to a first-wins chain RE-ORDERS it*: the new
   * admission wins at the `break` below and displaces the sentence a LATER
   * iteration used to reach, and reading those 17 shows most of the
   * replacements are worse. Archrock Services (1,813) went from a real cohort
   * sentence to the IRC plan-termination boilerplate this record condemns;
   * Peacehealth (1,137) from "Employer matching contributions made starting in
   * 2019 will vest immediately" to a sentence about ROLLOVER money; Crowley
   * (2,113 + 144) from "employee and employer contributions" to an
   * unexplained "the RSA". No count could have shown it — `vesting` and
   * `vestQuote` are both unmoved, and the ledger state is `published` on both
   * sides. Only reading the moved quotes did, which is the v202 lesson from
   * the other direction.
   *
   * Gated on `!out.vesting` and not on `!out.vestingText`, on purpose: 37
   * plans publish a quote with NO label today, and promoting those to a label
   * is a real gain whose supporting sentence must then become the quote. */
  for (const waPass of [0, 1]) {
    if (waPass === 1 && out.vesting) break;
    if (!out.vesting) {
    for (const s of vestSentences) {
      // "always 100% vested in ALL of their Plan accounts" (EP Energy)
      // covers employer money without naming it
      /* v81: the gate demanded the employer noun ADJACENT to "contributions",
       * and three phrasings auditors actually use never satisfy that:
       *   "immediately vested in ALL contributions plus actual earnings"
       *   "immediately vested in ... the Company's SAFE HARBOR contributions"
       *   "... as well as the Bank's safe harbor contributions"
       * A safe harbor contribution is employer money by statute (IRC
       * 401(k)(12)/(13)), and "all contributions" covers employer money by
       * definition unless the sentence narrows it to the participant's own.
       * Measured on 39 filings sampled from the match-but-no-vesting backlog:
       * 22 carried a real immediate-vesting sentence and the gate rejected
       * every one of them. */
      const employerMoney =
        /(?:matching|employer|company|corporation|bank|partnership|association|non.?elective|profit.?sharing|plan sponsor|sponsor)(?:'s|s'|’s|s’)?(?:\s+\w+){0,3}\s+contributions?/i.test(s)
        || /(?:matching|employer|company|non.?elective|profit.?sharing|plan sponsor)(?:'s|s'|’s|s’)?\s+accounts?|company match/i.test(s)
        || /safe.?harbor(?:\s+\w+){0,2}\s+contributions?/i.test(s)
        || /all (?:of (?:their|his|her) )?(?:plan )?accounts|all contribution sources/i.test(s)
        /* v209: …or the sentence names THIS PLAN'S OWN SPONSOR beside the word
         * "contributions". See `sponsorMoneyRe`. Boeing (209,633 readers) files
         * "Member contributions, Boeing's contributions, and earnings on those
         * contributions are immediately vested" and showed the reader nothing,
         * because "Boeing" is in none of the four arms above.
         *
         * GATED ON `IMMED`, WHICH IS NARROWER THAN THE GATE'S OWN QUESTION, AND
         * THAT IS DELIBERATE — the same scoping v86 gave its widening twenty
         * lines up: the change reaches only the population it was measured on.
         * Measured both ways over 1,860 in-scope cached filings. UNGATED it
         * gains the identical 145 labels / 449,895 readers with 0 label losses
         * AND MOVES 21 QUOTES, twenty of them improvements (the Metropolitan
         * Museum gains "100% vested in the Museum's contributions after
         * completing two plan years and at least 1,000 hours of service",
         * Deerfield Academy its real three-year cliff, Wesleyan an upgrade from
         * a 1992 legacy sentence to the live schedule) — and ONE regression:
         * Brown University (12,566 readers) gains a fragment of the auditor's
         * §103(a)(3)(C) scope paragraph whose only vest word sits inside the
         * PLAN'S OWN NAME, "…Defined Contribution Deferred VESTING Retirement
         * Plan". That is the Vensure shape this record already names, and
         * `vestingQuoteOk` SHOWS it, so a reader would get auditor boilerplate
         * under the vesting heading. Gating on IMMED keeps the whole label gain
         * and reaches no quote at all; the twenty quote improvements are a
         * separate item that needs the plan-name case settled first, and a
         * quote move does not touch the ledger in either direction.
         *
         * AND THE SECOND GATE IS NOT OPTIONAL — IT WAS EARNED BY THE ONE LABEL
         * THE FIRST VERSION GOT WRONG, which is this gate's own failure mode.
         * The Lutheran University Association (2,110 readers) files
         *   "All employees who were hired January 1, 2022 or later are
         *    IMMEDIATELY VESTED IN THEIR VOLUNTARY CONTRIBUTIONS, however, are
         *    REQUIRED TO COMPLETE ONE YEAR OF SERVICE before becoming fully
         *    vested in UNIVERSITY CONTRIBUTIONS."
         * — a one-year cliff on employer money, correctly published as
         * `1-year cliff` today. The immediate clause covers the participant's
         * OWN money and the sponsor-named money sits in the other half of the
         * same sentence, so the first version published `Immediate`: it told
         * 2,110 people their employer money was theirs on day one. None of the
         * existing guards reach it — the contrast word is "however" and not
         * "except", there is no percentage, and `cliffFromShape` had merely
         * HELD the cliff in `shapeCliff` rather than setting `out.vesting`, so
         * winning the immediate loop discarded it silently.
         *
         * So a sentence that states a SERVICE condition or carries a CONTRAST
         * marker is making two claims, and the sponsor's name does not say
         * which half it belongs to. Refuse rather than infer. Measured: this
         * costs 0 of the gains and removes exactly that one wrong label. The
         * service test is deliberately the "N years/months OF SERVICE" form
         * rather than a bare `\byears?\b` — the sentence window picks up the
         * notes' running page header, and "For the Years Ended June 30, 2025"
         * inside Rensselaer Polytechnic's window would otherwise refuse a
         * clean one-clause statement (4,345 readers). */
        || (IMMED.test(s) && !SPONSOR_TWO_CLAIM.test(s)
            && (() => { const re = sponsorMoneyRe(sponsorName); return !!re && re.test(s); })());
      // "all contributions" is universal only when nothing narrows it to the
      // participant's own money ("all of their own contributions", "all
      // elective contributions" are employee-side statements)
      const universal = /\ball (?:of the |the )?contributions?\b/i.test(s)
        && !/\ball (?:of )?(?:their|his|her|its) own\b|\ball (?:elective|salary|employee|participant|pre.?tax|voluntary|deferral)/i.test(s);
      // the ORIGINAL gate: the employer noun adjacent to "contributions". A
      // sentence that satisfies it kept its v80 answer and must keep it —
      // measured on 955 cached filings, applying the guards below to these
      // too cost 35 correct "Immediate" readings against 27 gains, because
      // plans that vest the MATCH immediately and profit-sharing over years
      // are common and the pre-existing non-elective scoping already handles
      // them. The new guards therefore police only the new admissions.
      const strictGate = /(matching|employer|company|non.?elective|profit.?sharing|plan sponsor) (?:contributions?|accounts?)|company match|all (?:of (?:their|his|her) )?(?:plan )?accounts|all contribution sources/i.test(s);
      /* v211: …or the sentence says the participant's WHOLE ACCOUNT is fully
       * vested, unconditionally. See `wholeAccountVested` for the five filings
       * and the one refusal that shaped it. `wholeAcctOnly` is deliberately
       * keyed on the three arms above being FALSE — `mine(x) && !everything
       * before(x)` — so every sentence this admits is one the `continue` below
       * used to discard, and the one new label guard it carries (further down,
       * beside the other `labelBlocked` arms) cannot therefore withdraw a label
       * any plan has today. Additive by construction, not by sampling.
       *
       * AN ACCELERATION TRIGGER IS REFUSED AT THE GATE rather than at the
       * label, because `accelerationOnlyVesting` reads the word `immediate` as
       * "a complete answer is present" and so returns FALSE on Jmark Business
       * Solutions' "become immediately 100% vested in their account once they
       * attain Normal Retirement Age of age 65, or if death or disability
       * occurs" — right for the question that predicate asks, and exactly the
       * wrong answer here. Refusing at the gate puts that blind spot out of
       * this arm's reach by construction. 2 plans / 305 readers, both read. */
      const wholeAcctOnly = waPass === 1 && !strictGate && !employerMoney && !universal
        && wholeAccountVested(s) && !AV_TRIGGER.test(s);
      /* v214: …or the sentence makes an UNCONDITIONAL full-or-immediate vesting
       * claim whose object POSITIVELY names employer money or the un-narrowed
       * whole account. See `unnarrowedFullVesting` for the ten filings, the
       * eleven refusals and the three seeded draws that shaped it.
       *
       * KEYED ON ALL FOUR EXISTING ARMS BEING FALSE — `mine(x) &&
       * !everythingBefore(x)` — and on `waPass === 1`, which runs only when
       * pass 0 settled no label. So every sentence this admits is one the
       * `continue` below used to discard, and no plan that publishes a vesting
       * LABEL today can be reached. Additive by construction, not by sampling.
       *
       * `uv.employerNamed` IS THE WHOLE SHIP, AND THE OTHER HALF IS A MEASURED
       * REFUSAL RATHER THAN A FUTURE PHASE. `unnarrowedFullVesting` also
       * qualifies sentences whose object merely FAILS the employee test; that
       * population is 111 plans / 207,003 readers, BELOW the 500,000-reader
       * floor on its own, and three independent readings of 52 of its members
       * produced eleven defects with EVERY pass finding a new cause after the
       * previous ones were repaired — ending with two filings (G & G, LECS)
       * that publish "their elective contributions" through one substituted
       * glyph, which is the precise harm this gate exists to prevent. Its
       * construction is a screen on an ABSENCE, and *every syntactic proxy for
       * an absence leaks*. The predicate still RETURNS that half so the census
       * can keep measuring it; the gate does not take it. */
      const uv = waPass === 1 && !strictGate && !employerMoney && !universal && !wholeAcctOnly
        ? unnarrowedFullVesting(s) : null;
      const uvOnly = !!uv && uv.employerNamed;
      /* v215: …or the sentence NAMES EMPLOYER MONEY by the sponsor's ROLE
       * ("the Organization's contributions"), by an un-narrowed "all <word>
       * contributions", or by the sponsor's own initialism. See
       * `employerEntityMoney` for the enumerated vocabulary, the five refused
       * possessors and the two whole arms refused on v214's record.
       *
       * KEYED ON ALL FIVE EXISTING ARMS BEING FALSE — `mine(x) &&
       * !everythingBefore(x)` — and on `waPass === 1`, which runs only when
       * pass 0 settled no label. So every sentence this admits is one the
       * `continue` below used to discard, and no plan that publishes a vesting
       * LABEL today can be reached. Additive by construction, not by sampling.
       *
       * IT LICENSES NO LABEL OF ITS OWN, which is what separates it from v211's
       * and v214's arms: both of those are predicates on the CLAIM (an
       * unconditional full-or-immediate statement) and so appear in the label
       * branch below. This one is a predicate on the SCOPE only. A sentence it
       * admits reaches a label exactly when `IMMED` matches it after all nine
       * intervening guards, and otherwise reaches the quote fallback — which is
       * the right outcome for the 93 plans whose admitted sentence is a
       * SCHEDULE ("Vesting in the Hospital's contribution portion of their
       * accounts is based on years of service, as follows: …"): the filing's
       * own words with no label, which is the most informative thing available
       * and is what v212 shipped for the strict-gate half of the same loop. */
      const eem = waPass === 1 && !strictGate && !employerMoney && !universal && !wholeAcctOnly && !uvOnly
        ? employerEntityMoney(s, sponsorName) : null;
      const eemOnly = !!eem;
      if (!strictGate && !employerMoney && !universal && !wholeAcctOnly && !uvOnly && !eemOnly) continue;
      /* …and the widened gate must not answer for a plan that vests the
       * PARTICIPANT's money immediately and the employer's over years:
       *   "immediately vested in their voluntary contributions as well as
       *    Company safe harbor contributions. Vesting in the remainder of
       *    their accounts is based on full years of credited service"
       * The second sentence is the plan's actual schedule. When any vesting
       * sentence scopes some other portion to years of service, this pass
       * states nothing rather than the opposite of the truth — and does not
       * leave the immediate sentence behind as the quote either. */
      /* The guard has to be general, not shape-specific. Two shapes turned up
       * in five sampled gains, and a pattern written for either one alone
       * would have shipped the other as a false "Immediate":
       *   remainder — "Vesting in the Bank's discretionary profit sharing
       *     contributions … is based on years of continuous service"
       *   cohort — "Participants covered by a collective bargaining agreement
       *     are vested in the Employer's non-safe-harbor contribution … after
       *     the completion of three years of service"
       * So: ANY other vesting sentence that puts employer money behind a
       * service condition means the plan is not uniformly immediate. */
      const remainderGraded = vestSentences.some((o) => o !== s
        /* v209: THE WIDENING AND THE GUARD ARE ONE CHANGE. If the sponsor's own
         * name counts as employer money when ADMITTING a sentence, it has to
         * count when DETECTING the schedule that contradicts it — otherwise the
         * widening is one-sided and buys a wrong answer with a right one. The
         * Lutheran University Association (2,110 readers) is the measured case:
         * its two sentences split by hire date, "…hired PRIOR TO January 1,
         * 2022 are immediately vested in their voluntary contributions and any
         * UNIVERSITY CONTRIBUTIONS" against "…hired January 1, 2022 OR LATER …
         * are required to complete one year of service before becoming fully
         * vested in UNIVERSITY CONTRIBUTIONS", and this list's employer nouns
         * reach NEITHER of them — "employees" is not "employer". With the first
         * admitted and the second invisible here, the plan published
         * "Immediate (varies by hire date per the filing)" over a one-year
         * cliff that every employee hired since 2022 actually faces. The
         * disclosure suffix does not rescue it: a false Immediate is the worst
         * thing this project can publish, and the base's plain `1-year cliff`
         * is the current rule. */
        && (/(?:matching|employer|company|bank|partnership|association|sponsor|non.?elective|profit.?sharing)/i.test(o)
          || (() => { const re = sponsorMoneyRe(sponsorName); return !!re && re.test(o); })()
          // "Vesting in THE REMAINDER of their accounts is based on full years
          // of credited service" names no employer at all — the portion the
          // immediate sentence did not cover is identified only by exclusion
          || /\bthe (?:remainder|balance|rest|remaining portion)\b/i.test(o))
        && /\bvest\w*\b[^.]{0,140}?(?:\bis\s+based\s+on\b[^.]{0,40}?\byears?\b|\bafter\s+(?:the\s+)?(?:completion\s+of\s+)?(?:\w+|\d+)\s+years?\b|\byears?\s+of\s+(?:vesting|credited|continuous)\s+service\b|\bvesting schedule\b)/i.test(o))
        /* …and a schedule introduced by a COLON and rendered as a table is
         * invisible to the sentence scanner above, which requires a
         * terminating period: "Vesting in the Bank's discretionary profit
         * sharing contributions … is based on years of continuous service
         * with the Bank as follows:" followed by a Years/Percent table. That
         * filing's only readable vesting sentence is the immediate one, so
         * the sentence-level guard cannot see the schedule that contradicts
         * it. Fall back to the raw notes text for that shape. */
        || /\bvest\w*[^.:]{0,140}?\bis\s+based\s+on\b[^.:]{0,60}?\byears?\s+of\b[^.:]{0,30}?\bservice\b/i.test(t)
        || /(?:completed\s+)?years?\s+of\s+(?:vesting\s+|credited\s+|continuous\s+)?service\s+(?:vested\s+)?percent/i.test(t);
      // "…immediately vested in their own contributions, Company matching
      // contributions … EXCEPT for the portion attributable to Company
      // Non-Matching contributions" — the exception is the schedule
      const carveOut = /\bexcept\b[^.]{0,90}?(?:matching|employer|company|non.?elective|profit.?sharing)/i.test(s);
      /* v82: the same wrong-topic defect v80 fixed for the match quote —
       * measured separately here rather than ported blind, because the two
       * fields fail differently. A sentence can mention employer money AND
       * the word "vested" while describing loans, in-service withdrawals,
       * hardship distributions or "refer to the plan document"; 93 stored
       * rows display one under Vesting ("The Plan permits participants … to
       * borrow a minimum of $500 …").
       * The escape hatch is load-bearing and was found by measuring: 38 of
       * the 108 sentences this pattern matches ALSO carry the plan's real
       * schedule, because the sentence window spans the schedule and the
       * "Notes Receivable from Participants" heading that follows it. Some
       * carry a whole Years/Percent table. Dropping on the topic marker
       * alone would have deleted them. */
      const offTopic = /notes receivable from participants|\bborrow\b|obtain loans|in.?service withdrawal|available for withdrawal|\bhardship|refer to the (?:basic )?plan document|reference should be made to|summary plan description|eligibility (?:requirements|rules)|payment of benefits|lump.?sum distribution|may be withdrawn/i.test(s)
        && !/years? of (?:vesting |credited |continuous )?service|vesting schedule|\bgraded\b|\bcliff\b|\d{1,2} ?% vested|percentage vested|vested percentage|immediately vested|vested immediately|fully vested (?:at all times|immediately|in all)|100 ?% vested (?:at all times|immediately|in all)|at all times|schedule below|as follows|following schedule/i.test(s);
      /* v212: AND THIS GUARD MUST KEEP THE QUOTE — the EIGHTH instance of
       * *blocking a wrong ANSWER must never suppress the honest EVIDENCE*
       * (v82, v83, v84, v86/87, v202, v211), and the second of the two bare
       * `continue`s left in this loop that throw the sentence away with the
       * label. Every other refusal below stores it.
       *
       * WHY THE SENTENCE IS WORTH KEEPING HERE SPECIFICALLY, which is what
       * separates this from a general widening: the `continue` is reached only
       * after the employer-scope gate has ALREADY PASSED, so the sentence names
       * employer money by construction — there is no employee-scope ambiguity of
       * the kind that makes "immediately vested in their voluntary
       * contributions" unpublishable. And the guard fires precisely on a
       * sentence that states a SERVICE CONDITION or a CARVE-OUT, which is the
       * most informative thing a filing can say about vesting short of a
       * schedule this parser can label:
       *   "Vesting in the adopting employer's contribution portion of their
       *    accounts … is based on years of service RANGING FROM IMMEDIATE TO
       *    SIX YEARS GRADED, AS ELECTED BY EACH ADOPTING EMPLOYER"
       *                                   ADP TotalSource, 339,248 readers
       *   "Vesting in the Employer's contribution portion of their accounts
       *    plus actual earnings thereon is based on years of service."
       *                                   Tenet Healthcare, 141,695
       *   "Vesting in the Corporation's contribution portion of their accounts
       *    is based on years of continuous service."
       *                                   Select Medical, 60,990
       *   "… the participant's vested interest in the matching and
       *    discretionary contributions … are as follows: Vesting Years of
       *    Service Percentage Less than 1 - % 1 to 2 33 2 to 3 67 3 or more
       *    100"                           U.S. Foodservice, 33,735
       * ADP's and Tenet's are multiple-employer plans where NO single label is
       * true for every reader, so the label refusal is right and permanent and
       * the sentence is the whole of the available answer. Measured over the
       * post-v211 ledger ABSENT bucket: 531 plans / 1,461,840 readers publish
       * nothing today and would gain that sentence; 19 plans / 30,457 readers
       * are refused by the two quote conditions below and keep publishing
       * nothing.
       *
       * THE SENTENCE IS HELD, NOT STORED HERE, AND THAT IS THE WHOLE SAFETY
       * CASE — EARNED BY THE DIFFERENTIAL AFTER THE CODE ARGUMENT SAID
       * OTHERWISE. Written as the siblings' inline store,
       *   if ((!out.vestingText || vestingQuoteUpgrade(out, cap(s))) …)
       *     out.vestingText = cap(s);
       * the differential reported LABELS LOST 0, RELABELLED 0, QUOTES LOST 0
       * — and QUOTES CHANGED on **341 plans / 595,066 readers whose old quote
       * was ALREADY PUBLISHED**. I had argued that could not happen, because
       * `vestingQuoteUpgrade` only overwrites a quote the renderers refuse; the
       * argument missed the OTHER disjunct. `vestSentences` is SORTED, so on
       * these filings the guard's sentence comes FIRST, `out.vestingText` is
       * still empty, and the inline store wins the first-wins race against the
       * later sentence the end-of-loop fallback used to reach. *Adding a WRITER
       * to a first-wins chain RE-ORDERS it* — v211 paid for this exact lesson
       * on this exact loop one version ago, and reading the 341 shows the
       * re-ordering is mostly a LOSS: Broadridge Financial (8,627) went from its
       * filed ladder "Less than two years … 0% / Two but less than three … 50%
       * / Three or more …" to the bare "is based on years of continuous
       * service"; Consumers Energy (27,258) from "vesting in Company matching
       * contributions is based on years of completed service" to a BENEFITS
       * sentence; Garney Holding (2,889) from its schedule to a death/disability
       * ACCELERATION clause, which is the defect of 2026-10-09 arriving from the
       * other side; Lennox (6,262) and Auto Club (12,748) to page-header debris.
       *
       * So the candidate is HELD in `guardHeldQuote` and written after every
       * other vesting reader has had its turn, in the idiom `horizonFallback`
       * and `shapeCliff` already use in this function: it FILLS A BLANK and
       * does nothing else. Three conditions, all of them the siblings':
       * `vestingQuoteOk` is the oracle BOTH renderers call, so a sentence it
       * rejects is invisible anyway; `offTopic` is this loop's own
       * loan/withdrawal test, hoisted from its declaration forty lines below (a
       * `const` over the loop's `s`, with nothing between the two sites that
       * touches `s`, so hoisting it is behaviour-preserving by construction);
       * and `forfeit` is the veto every sibling carries.
       *
       * A FOURTH CONDITION WAS BUILT, MEASURED INERT AND REMOVED, which is
       * recorded because the reasoning behind it is still true. This guard runs
       * BEFORE v78's `planTermCond`, so a plan-termination sentence reaches the
       * hold and that `continue` never gets a turn — *a guard's position in a
       * chain is part of what it does* — and reading the 609 gained quotes found
       * three publishing exactly that boilerplate: Reedmark Advisers (665) *"In
       * the event of PEP TERMINATION, participants will become 100% vested …"*,
       * Ark National Holdings (579) *"If a PARTIAL PLAN TERMINATION OCCURS …"*,
       * Ops Tech Alliance (618) *"all contributions to the plan ceased …"*. But
       * `planTermCond` DOES NOT MATCH ANY OF THE THREE — all its arms want the
       * word "plan" adjacent to "termination", and a pooled employer plan is a
       * "PEP" — and adding the veto changed the differential by **0 plans**
       * over all 16,691 judged filings, because the SELECTION's own veto list
       * already drops the spellings it can read. So the condition was correct,
       * cheap, and dead: *a condition unreachable on the data reads as a guard
       * and is dead code.* Those three plans (1,862 readers) publish IRC
       * 411(d)(3) boilerplate as their vesting evidence, below the floor, and
       * widening `planTermCond`'s spellings is a LABEL-path change for the whole
       * universe and belongs in its own pass.
       *
       * THE LABEL IS UNTOUCHED, BUT **NOT FOR THE REASON THIS COMMENT FIRST
       * GAVE**, and the difference is the whole verification. It read: "this arm
       * writes `out.vestingText` and nothing else, so no plan can gain, lose or
       * change a vesting LABEL through it." The premise is true and the
       * inference does not follow, because `out.vestingText` is READ after the
       * write by v88's graded-horizon post-pass, which writes the LABEL:
       *   if (out.vesting === "Graded schedule" && out.vestingText) …
       *     out.vesting = `${n}-year graded schedule`
       * So a write-set argument is sound only for a field nothing downstream
       * reads; where a post-pass reads the field, the write set must be closed
       * under what READS it. `git diff | grep -o 'out\.[A-Za-z]*'` cannot see
       * that, and it is the cheap check this project reaches for first.
       *
       * The conclusion survives on a two-part argument, both parts checked:
       *  (1) `vestingQuoteUpgrade`'s FIRST conjunct is `!out.vesting`, so the
       *      upgrade disjunct of the end-of-function write can only fire on a
       *      plan with NO label — where v88's `=== "Graded schedule"` is false.
       *  (2) all NINE sites that set `"Graded schedule"` assign `out.vestingText`
       *      in the SAME statement, so the `!out.vestingText` disjunct can never
       *      reach a Graded-schedule plan either.
       * Only those two disjuncts write, so v88's input is unreachable from this
       * arm and no label can move. The differential agrees (0 relabelled over
       * 16,691 judged filings) — but a measurement over a sampled population is
       * not the same claim as "cannot", and this comment used to assert the
       * stronger one from the weaker evidence. */
      if (!strictGate && (remainderGraded || carveOut)) {
        if (!guardHeldQuote && !/forfeit/i.test(s) && !offTopic && vestingQuoteOk(s))
          guardHeldQuote = cap(s);
        continue;
      }
      /* v87: a superseded sentence is not this plan's rule on the IMMEDIATE
       * path either — "PRIOR TO MARCH 31, 2024, participants were immediately
       * vested in their elective salary deferral … and were vested on Plan
       * Sponsor contributions after …" shipped as Immediate. v86 put this
       * guard on the cliff path and did not carry it here, which is the same
       * miss v84 made with the loan hatch. Cohorts are exempt: "participants
       * HIRED BEFORE July 1, 2009" is a group, not a replaced rule. */
      if (supersededRule(s)) {
        if ((!out.vestingText || vestingQuoteUpgrade(out, cap(s))) && !/forfeit/i.test(s)) out.vestingText = cap(s);
        continue;
      }
      /* v78: vesting accelerated BY PLAN TERMINATION is not the plan's vesting
       * schedule. Every plan must fully vest affected participants on
       * termination or partial termination — IRC 411(d)(3) — so the auditor's
       * sentence saying so is boilerplate, and reading it as "Immediate" states
       * the opposite of the truth for a plan that actually has a graded
       * schedule. 19 stored rows carry this shape.
       * The line between the two is whether the immediate claim is CONDITIONED
       * on that event. "In the event of a plan termination, participants become
       * 100% vested in all employer contributions" is conditioned; "Participants
       * are immediately vested in their contributions as well as employer
       * contributions… upon termination of employment" is not — it states the
       * schedule and merely mentions when accounts are paid out. Termination of
       * EMPLOYMENT is the ordinary vesting trigger and exempts the sentence. */
      const employmentEnd = /termination of (?:employment|service)|terminates? employment|separation from service/i.test(s);
      const planTermCond = !employmentEnd && (
        /(?:in the event of|upon|at|on)\s+(?:a\s+|the\s+|such\s+)?(?:partial\s+)?plan\s+termination|upon\s+termination\s+of\s+the\s+plan|the plan (?:is|was|were|be) terminated|termination or discontinuan?ce of the plan/i.test(s)
        // the condition can follow the verb ("became 100% vested … upon
        // termination") or open the sentence ("Upon termination, participants
        // were immediately vested …"); "such termination" refers back to a
        // plan-termination sentence before it
        || /\b(?:became|become|becomes|will become|shall become|would become|shall vest|vest)\b[^.]{0,70}?\b(?:upon|at|in the event of)\s+(?:the\s+|such\s+)?(?:partial\s+)?termination\b/i.test(s)
        || /^\s*(?:upon|at|in the event of)\s+(?:the\s+|such\s+)?(?:partial\s+)?termination\b/i.test(s));
      if (planTermCond) continue;
      /* …and a sentence that spells out a GRADED schedule is not describing
       * immediate vesting, whatever else it says. "A participant is 20% vested
       * after two years of service and is 100% vested in all accounts after six
       * years or upon termination due to death, disability or retirement" was
       * stored as Immediate — the IMMED pattern's "100% vested in all" arm
       * matched the six-year end of a 2-to-6-year ladder. */
      // no \b after the percent sign — "20% vested" has no word boundary there,
      // which is why the first version of this let a 2-to-6-year ladder through
      /* v202: AND IT MUST KEEP THE QUOTE. This arm was a bare `continue`, so it
       * threw away the SENTENCE along with the label — and the sentence it fires
       * on is a spelled-out GRADED SCHEDULE, which is the most informative thing
       * a filing can say about vesting. That is the FIFTH instance of the defect
       * this file already records four times (v82, v83, v84, v86/87): *blocking a
       * wrong ANSWER must never suppress the honest EVIDENCE.* Every sibling
       * guard in this loop sets `blockedButQuotable = true` for exactly this
       * reason; this one, added later, did not carry it across.
       *
       * `blockedButQuotable` is declared BELOW, so the quote is stored here in
       * the same idiom the two `supersededRule` paths use. No judgment is added:
       * `vestingQuoteUpgrade` still requires the guard to accept the sentence and
       * the stored quote to be one no reader sees.
       *
       * Measured on the 30 filings still withheld after v201: this arm drops 3
       * guard-accepted candidates across 3 plans, one of them the textbook
       * `Participants vest 20% annually after one year of service with full
       * vesting after five years.` `docs/accuracy-log.md` 2026-10-04 (21:4xZ). */
      if (/\b[1-9]\d?\s?(?:%|percent\b)[^.]{0,40}?\bafter\b[^.]{0,30}?\byears?\b/i.test(s)) {
        if ((!out.vestingText || vestingQuoteUpgrade(out, cap(s))) && !/forfeit/i.test(s)) out.vestingText = cap(s);
        continue;
      }
      /* v83: four gaps in the guards above, found by self-checking all 3,907
       * new Immediate labels v81 produced against their own quotes. 4 were
       * wrong — 0.10%, and the false-Immediate RATE across the whole stock
       * actually improved (0.130% → 0.122%), but wrong is worse than blank
       * here: it tells a participant their employer money is theirs today.
       *   1. "100" cannot match [1-9]\d? — two digits max — so the guard
       *      immediately above was blind to "immediately vested at 100
       *      percent AFTER three years of service", the commonest way to
       *      write a cliff while using the word "immediately".
       *   2. the condition can OPEN the sentence: "Upon three years of
       *      service, the participant is 100% vested in all contributions".
       *   3. the carve-out is not always worded "except": "…immediately 100%
       *      vested in the Organization's safe harbor contributions, BUT DO
       *      NOT VEST in discretionary contributions UNTIL after three years".
       *   4. a loan sentence that happens to carry "vested" and employer
       *      money produced a label out of nothing — v82 kept loan text out
       *      of the QUOTE but the LABEL path had no such test. */
      /* …but not when the MATCH is immediate and only non-elective /
       * profit-sharing money carries the years — that split is already the
       * project's settled reading (the graded loop's matchImmediate rule),
       * and this guard was overriding it: "immediately vested in the
       * matching contributions received and 100% vested after five years of
       * vesting service in the nonelective contributions" is an immediate
       * match, and the plan's active employer money is the match. */
      // safe-harbor money counts as active employer money exactly like a
      // match — "immediately vested in the safe harbor contributions and 100%
      // vested after five years … in the discretionary non-elective
      // contributions" is the same split, written without the word "match".
      // The exemption must NOT cover an either/or across participant GROUPS:
      // "contributions vest under EITHER 'safe harbor' provisions … WHEREBY
      // such contributions are immediately vested OR under a vesting schedule
      // whereby the participant is 100% vested after five or six years" is
      // two populations, and "Immediate" is wrong for one of them.
      const activeImm = /(?:match\w*|safe.?harbor)[^.]{0,80}?(?:immediat|at all times)|(?:immediat|at all times)[^.]{0,80}?(?:match\w*|safe.?harbor)/i.test(s);
      const otherGraded = /non.?elective|profit.?sharing|discretionary|other (?:sponsor|company|employer|plan sponsor) contributions/i.test(s);
      const eitherOr = /\beither\b[^.]{0,120}?\bor\b|\bwhereby\b/i.test(s);
      const matchImmNonElecGraded = activeImm && otherGraded && !eitherOr;
      /* v84: these four block the LABEL, not the QUOTE. v83 wrote them as
       * bare `continue`s, which skipped the quote fallback at the bottom of
       * the loop too — and measured over the universe that removed 195
       * quotes of which 188 carried real schedule content ("Plan Sponsor
       * contributions are vested 100% after three years of service"). That
       * was a worse regression than the 4 false labels v83 fixed: the
       * sentence is the most informative thing the filing offers about
       * vesting, and it is exactly the sentence these guards recognise.
       * Blocking a wrong ANSWER must never suppress the honest EVIDENCE. */
      // WHY it was blocked decides whether the quote survives: the first
      // three guards fire on genuine vesting sentences that merely state a
      // service condition, so the sentence is the best evidence available
      // and must still be quoted. The loan guard fires on text that is not
      // about vesting at all — quoting it is the defect v82 removed, and
      // the gate caught this reintroducing it.
      let labelBlocked = false, blockedButQuotable = false;
      if (/(?:100|one hundred) ?(?:percent|%)[^.]{0,40}?\bafter\b[^.]{0,30}?\byears?\b/i.test(s)
          && !/regardless of (?:the )?(?:number of )?years/i.test(s)
          && !matchImmNonElecGraded) labelBlocked = blockedButQuotable = true;
      if (/^[^.]{0,30}\bupon\s+(?:the\s+)?(?:completion\s+of\s+)?(?:one|two|three|four|five|six|\d)\s+years?\s+of\s+service/i.test(s)) labelBlocked = blockedButQuotable = true;
      if (/\bbut\b[^.]{0,60}?\bnot\b[^.]{0,40}?\bvest\w*[^.]{0,40}?\buntil\b/i.test(s)) labelBlocked = blockedButQuotable = true;
      /* v211: a WHOLE-ACCOUNT sentence that also makes a SECOND claim. The
       * gate above admits the sentence because its object is the account; this
       * refuses the LABEL and keeps the QUOTE, which is the rule the three arms
       * directly above already encode and which this record has paid for six
       * times. All fourteen members were read; none would survive a label:
       *   "Participants' accounts are fully vested at all times, EXCEPT for the
       *    participating Employers' nonelective discretionary contributions …
       *    which are VESTED ON A GRADED SCALE OVER FIVE YEARS"
       *                                   Pohlad Companies, 2,114 + Pflc, 302
       *   "… 100% vested in their account, with the exception of amounts
       *    transferred from other plans, which may continue to be SUBJECT TO
       *    the former plans' vesting requirements"   Eastman Chemical, 14,676
       *   "Participants that were HIRED PRIOR TO January 1, 2017 … were
       *    immediately fully vested in their account balances"   Berwind, 170
       * Pohlad is why this is a `labelBlocked` arm and not a condition inside
       * `wholeAccountVested`: its sentence satisfies `IMMED` on its own ("fully
       * vested at all times"), so refusing it at the gate would have cost the
       * quote while a bare `continue` here would too — and that sentence, which
       * names the carve-out AND its five-year scale, is the best evidence the
       * filing offers. Keyed on `wholeAcctOnly`, so it can only ever fire on a
       * sentence the gate used to discard.
       * DELIBERATELY WITHHELD, and recorded rather than fixed: seven of the
       * fourteen (Pipe Fitters Local 597 11,618, Promedica 2,728, Sunflower
       * 508, Stoughton 490, Children's Cabinet 250, Curtis School 202, City
       * Employees Local 237 116 — ~15.9K readers) trip `SPONSOR_TWO_CLAIM` on
       * "not SUBJECT TO forfeiture for any reason" or "COMPLETE discontinuance
       * of contributions", which restate the vesting claim rather than
       * qualifying it. They keep the quote and lose a label they deserve. That
       * is 0.8% of the class, below the reader floor, and the alternative is
       * blanking a clause out of a shipped predicate to re-ask it. */
      if (wholeAcctOnly && SPONSOR_TWO_CLAIM.test(s)) labelBlocked = blockedButQuotable = true;
      /* v214: AND THE ARM MUST NOT DISPLACE A FULL-VESTING HORIZON OR A CLIFF
       * THE SAME FILING ALREADY YIELDED. THIS GUARD WAS EARNED BY THE
       * DIFFERENTIAL, NOT REASONED OUT, AND IT IS THE ONLY THING THE
       * DIFFERENTIAL FOUND WRONG — all four of its RELABELS (1,195 readers) are
       * one shape, and it is the worst shape there is: a true multi-year
       * employer schedule replaced by `Immediate`.
       *
       *   Dynalec (173)        ARM  "immediately 100% vested in their
       *                              contributions and the 'safe harbor'
       *                              contributions"
       *                        REAL "DISCRETIONARY contributions … become 20%
       *                              vested upon completion of two years …
       *                              until 100% vested after six years"
       *   The Beach Club (189) ARM  "fully vested in safe harbor amounts
       *                              contributed by the Club"
       *                        REAL "DISCRETIONARY contributions, if any, are
       *                              fully vested after the fifth year"
       *   Lippes Mathias (434) ARM  deferral + nonelective safe harbor
       *                        REAL "Vesting in the Plan Sponsor's
       *                              discretionary profit sharing contribution
       *                              … is based on years of service"
       *   Mayer Bros. (399)    ARM  "become 100 percent vested in their
       *                              accounts"
       *                        REAL "A participant is 100% vested after six
       *                              years of credited service"
       * Every one of the four vests SAFE-HARBOR money immediately and
       * DISCRETIONARY money over five or six years, so neither label is the
       * whole truth and the horizon is the one that tells a reader something
       * they cannot already assume. Both sentences are true; the arm picked the
       * one that is true of the money the law already gives them.
       *
       * WHY `remainderGraded` DOES NOT CATCH THEM, which is the part worth
       * keeping: that guard needs ONE sentence to satisfy both an employer-noun
       * test and a service test, and
       *   — its noun list is matching/employer/company/bank/partnership/
       *     association/sponsor/non-elective/profit-sharing, and THREE of the
       *     four filings put the schedule on "DISCRETIONARY contributions".
       *     `discretionary` is in `strictGate`'s neighbourhood and in this
       *     arm's own `UV_OBJ_EMPLOYER`, and not in that list. *A token added
       *     to a closed vocabulary multiplies with every token already in it* —
       *     which is also why this is NOT fixed by widening that list: it is
       *     consulted for the EXISTING gate on every plan that publishes today,
       *     and v212's quote-keep behaviour is keyed on the same guard.
       *   — its service window is 140 characters, and Lippes Mathias is a
       *     TWO-COLUMN audit whose "Basis of Accounting:" text is welded into
       *     the middle of the vesting sentence, pushing "is based on years of
       *     service" past the window. *A fix for one phrasing of a class is not
       *     a fix for the class*, and the class also has a COLUMN.
       *
       * SO THE GUARD IS KEYED ON WHAT WOULD BE DISPLACED RATHER THAN ON A
       * VOCABULARY. `horizonFallback` and `shapeCliff` are assigned above this
       * loop and consulted below it on `!out.vesting`, so their presence IS the
       * statement "this filing yields a multi-year employer answer" — in the
       * parser's own words, with no list to keep. Keyed on `uvOnly`, so it can
       * fire only on a sentence the gate used to discard and cannot withdraw a
       * label from any plan publishing today.
       *
       * THE QUOTE IS KEPT in the siblings' idiom even though both post-loop
       * readers overwrite `vestingText` unconditionally, so today it changes
       * nothing: *blocking a wrong ANSWER must never suppress the honest
       * EVIDENCE* is a property of the code's shape, not of this version's
       * control flow, and the one `labelBlocked` arm written without it had to
       * be repaired twice (v84, v202). Measured: all four plans return to their
       * exact prior label AND prior quote. */
      if (uvOnly && (horizonFallback || shapeCliff)) labelBlocked = blockedButQuotable = true;
      /* v214: AND IT FILLS A BLANK AND DOES NOTHING ELSE. THIS IS THE SHIP'S
       * SCOPE AND THE DIFFERENTIAL IS WHAT SET IT — the arm's first cut also
       * moved 46 plans / 80,008 readers from `withheld` to `published`, and
       * READING ALL 46 shows that half is mostly WRONG. It is the same cause as
       * the relabels above, arriving where the parser never managed a label for
       * the schedule, so `horizonFallback || shapeCliff` is blind to it:
       *   MaineGeneral Health (6,061)  quote today, verbatim: "As it relates to
       *     Company matching contributions, participants vest 0% with their
       *     first year of service and 20% with each subsequent year." The arm
       *     publishes `Immediate`.
       *   Day & Zimmermann (5,690)     "employer matching and profit sharing
       *     contributions vest GRADUALLY OVER A FIVE-YEAR PERIOD" -> `Immediate`
       *     off a sentence about QNECs and prevailing-wage money.
       *   Trustmark (1,251 + 1,206)    the stored quote is the plan's own
       *     Years/Percent TABLE; the arm replaces it with "…vested in the
       *     remainder of their account balances GRADUATED OVER SIX YEARS of
       *     plan service" AND LABELS IT `Immediate` — a label contradicting its
       *     own quote, which no count can see because `audit-data`'s
       *     correctness check asks whether the formula's NUMBERS appear in the
       *     quote, and "Immediate" has none.
       *   Arxada (1,271), New York Central Mutual (1,090), Neurealm (462),
       *     TripAdvisor (1,937), Focus Operating (1,927), TNC US (8,066),
       *     Construction Employees Group (2,328) — all the same shape.
       * And where the label happens to be right the QUOTE still goes backwards:
       * LEL Home Services (1,025) and Birmingham-Southern (893) each publish a
       * complete employer-money sentence today and would be moved to §411(d)(3)
       * boilerplate and to a wind-down sentence respectively.
       *
       * THE RATE IS WHAT DECIDES IT: 8 of the 14 largest are flatly wrong, and
       * the ABSENT half read 58 members across three draws with none. The two
       * halves differ BY CONSTRUCTION, which is why one ships and one does not —
       * a plan is `withheld` precisely BECAUSE some sentence already got through
       * the quote path, and on these filings that sentence is the plan's real
       * schedule while the arm's is the immediate pot beside it. *Adding a
       * WRITER to a first-wins chain RE-ORDERS it*, v212 paid for that lesson on
       * this very loop, and here the re-ordering is mostly a loss again.
       *
       * `out.vestingText` is the exact test, not a proxy for one: it is what the
       * earlier readers of THIS extraction have already stored, so a non-empty
       * value is the statement "this filing already yields evidence". The quote
       * is KEPT — `blockedButQuotable` with `vestingQuoteUpgrade` in the write
       * below, so the stored sentence can only be replaced by one the renderers
       * REFUSE. A reader who sees a quote today keeps the one they see.
       *
       * It costs the 80,008 readers a LABEL they would mostly have been wrong
       * to get, and it is a refusal rather than a deferral: nothing here says a
       * later pass should revisit them without a different instrument. */
      if (uvOnly && out.vestingText) labelBlocked = blockedButQuotable = true;
      /* v215: TWO LABEL GUARDS, EACH EARNED BY A FILING THAT WAS READ AND EACH
       * WITH A MEMBER WHERE IT IS THE ONLY PROTECTION — *a case protected by
       * two conditions proves neither*. Both KEEP THE QUOTE, in the siblings'
       * idiom: the admitted sentence names employer money by construction, so
       * there is no employee-scope ambiguity, and in both shapes the sentence
       * is the plan's real rule written out.
       *
       * TWO CLAIMS IN ONE SENTENCE. `employerEntityMoney` is a scope test with
       * no two-claim refusal of its own (`unnarrowedFullVesting` has one
       * INTERNALLY, which is why no such guard sits beside v214's), and the
       * measured case is the worst shape there is:
       *   University of Redlands (1,650)  "Participants are vested immediately
       *     in their contributions, plus actual earnings thereon, AND THE
       *     UNIVERSITY'S CONTRIBUTIONS ARE VESTED AFTER THREE YEARS OF
       *     SERVICE." `IMMED` matches "vested immediately"; the employee half
       *     is immediate and the employer half is a three-year cliff, so
       *     `Immediate` is the opposite of the truth for the money the reader
       *     is asking about. Checked against every other guard in this loop:
       *     `remainderGraded` needs a SECOND sentence or the "is based on
       *     years" phrasing, the ladder guard and `labelBlocked` arm 1 both
       *     need a PERCENTAGE, and this sentence has none — so nothing else
       *     stops it. SOLE PROTECTION, and the quote it keeps states the real
       *     three-year rule.
       *   Jones Lang LaSalle (48,832)     "All amounts contributed to the Plan
       *     are immediately 100% vested, EXCEPT under a prior retirement plan
       *     that was merged into the Plan may be SUBJECT TO a different vesting
       *     schedule." True and incomplete; the sentence names its own
       *     exception and is the better answer.
       *   The Metropolitan Museum (2,810 + 2,328) and Madison-Ridgeland Academy
       *     (252) are real cliffs phrased with `completing`/`after … years of
       *     service`; the Shedd Aquarium (606) is a superseded cohort.
       * The known cost is v211's recorded one, from the same predicate: Oahu
       * Country Club (199) trips it on "not SUBJECT TO forfeiture for any
       * reason", which restates the claim rather than qualifying it. It keeps
       * the quote and loses a label it deserves.
       *
       * AND A SECOND GUARD WAS WRITTEN, MEASURED AND REMOVED — recorded because
       * the reasoning that produced it was right and the guard became harmful
       * under its own ship. `UV_WOUND_UP` was added here to refuse vesting
       * caused by the plan WINDING UP, which `planTermCond` twenty lines above
       * cannot see (its arms want "plan" ADJACENT to "termination" and the
       * condition BEFORE the verb). Its two cases were Qualtek USA (1,054)
       * "UPON THE RESOLUTION TO TERMINATE THE PLAN, all participants BECAME
       * 100% vested in all contributions" and PCSB Bank (204) "AS A RESULT OF
       * PLAN TERMINATION … all participants BECAME fully vested in all
       * contributions types" — and BOTH became unreachable when the all-prefix
       * arm was tightened to `all participants ARE … vested in all
       * contributions`, because each says `became`. Re-measured over the whole
       * gated population afterwards, the guard blocks a label on exactly TWO
       * sentences / 2,935 readers and NEITHER is a wind-down: Misericordia
       * University (714) and New England Baptist Hospital (2,221) both file an
       * ordinary "Participants WERE vested immediately in their contributions
       * and the Organization's contributions", past tense only because audited
       * notes are historical. *A guard that withdraws a TRUE answer makes the
       * page less honest, not more*, and a guard whose own cases have gone is
       * dead code wearing a safety argument. Removed; the remaining
       * plan-termination protection is `planTermCond` and the fact that
       * `became`-shaped wind-downs are not reached at all. */
      if (eemOnly && SPONSOR_TWO_CLAIM.test(s)) labelBlocked = blockedButQuotable = true;
      /* v215: …AND AN ACCELERATION CLAUSE MUST NOT DISPLACE A QUOTE THE READER
       * ALREADY SEES. This guard was EARNED BY THE DIFFERENTIAL and is the only
       * thing it found wrong, on one plan:
       *   Audubon Engineering (2,065) publishes, today, "A participant is fully
       *     vested in their contributions, EMPLOYER MATCHING contributions, and
       *     related earnings AT ALL TIMES" — the plan's real rule. The arm
       *     admits a second sentence, "A participant becomes 100% vested in all
       *     COMPANIES' contributions AFTER ATTAINING NORMAL RETIREMENT AGE of
       *     65, disability or death", and `IMMED`'s "100% vested in all" arm
       *     matches it. `accelerationOnlyVesting` correctly withholds the
       *     LABEL — but that branch then writes `out.vestingText` UNCONDITIONALLY
       *     and `break`s, so the reader's quote is replaced by the age-65
       *     clause. *Telling a 40-year-old their match is theirs today because
       *     the plan vests them at 65 is the worst shape this project can
       *     publish*, and v203 made that write unconditional on purpose, for a
       *     population where the quote was the only thing available.
       * So the unconditional write is left exactly as v203 left it and this arm
       * simply does not reach it when a quote is already stored AND the sentence
       * is an acceleration clause. *Adding a WRITER to a first-wins chain
       * RE-ORDERS it* — v211, v212 and v214 each paid for that on this loop, and
       * here it arrives through the one branch that writes without asking.
       * DELIBERATELY NOT the blanket `eemOnly && out.vestingText` guard v214
       * carries: all five plans with a stored quote in this arm's population
       * were read, and that version would help ONE (this plan) and harm FOUR —
       * Cornell Scott-Hill (991) would keep "The amendment did not otherwise
       * change the Plan's eligibility, employer contribution or vesting
       * provisions" instead of its real immediate rule AND lose a correct label,
       * and Gibbons P.C. (483), Kansas City Art Institute (309) and Electrical
       * Construction Industry (5,280) would each keep a worse sentence under an
       * unchanged label. *A guard right for one arm is not right for its
       * neighbour*, and the difference is measured rather than assumed. */
      if (eemOnly && out.vestingText && accelerationOnlyVesting(s)) labelBlocked = blockedButQuotable = true;
      // the immediate-vesting words can sit on EITHER side of "vest"
      // ("immediately vested" vs "vested … at all times"), so this test must
      // be order-independent — the first version required them after, and
      // dropped a correct Immediate whose window happened to reach a loan note
      /* v85: the loan guard needs v82's escape hatch too. Measured over the
       * universe after v84: it still suppressed 26 quotes and ALL 26 carried
       * the plan's real schedule — "Employer contributions are subject to the
       * following vesting schedule: Notes receivable from participants —
       * Participants may borrow from their fund accounts…" is one sentence
       * window spanning the schedule AND the loan heading after it. The label
       * must still be blocked (that text is not a vesting claim), but the
       * schedule is the best evidence the filing offers and has to survive.
       * This is the same escape hatch v82 put on the quote fallback; v84 put
       * the guard on the label path and did not carry it across. */
      if (/loan application|prevailing interest rates|\bborrow\b|obtain loans/i.test(s)
          && !/(?:immediat|at all times|regardless of (?:the )?(?:number of )?years)/i.test(s)) {
        labelBlocked = true;
        if (/years? of (?:vesting |credited |continuous )?service|vesting schedule|\bgraded\b|\bcliff\b|\d{1,2} ?% vested|percentage vested|vested percentage|schedule below|as follows|following schedule/i.test(s)) blockedButQuotable = true;
      }
      if (labelBlocked) {
        if (blockedButQuotable && (!out.vestingText || vestingQuoteUpgrade(out, cap(s))) && !/forfeit/i.test(s)) out.vestingText = cap(s);
        continue;
      }
      /* v203: AN ACCELERATION TRIGGER IS NOT A SCHEDULE, AND "Immediate" OVER
       * ONE IS A WRONG ANSWER. v202's guard twenty lines above stops a
       * spelled-out GRADED schedule being labelled Immediate; this is the SAME
       * defect in a different phrasing, which is the ninth instance on this
       * record of *a fix for one phrasing of a class is not a fix for the
       * class.* 123 plans / 59,316 participants carried the label over their
       * own published quote contradicting it:
       *   Arcosa (5,875 ppl)      "Participants are 100% vested in Company
       *                            contributions … UPON THEIR ATTAINMENT OF AGE
       *                            65, total and permanent disability or death"
       *                            — and the same filing states the real rule,
       *                            "vest in full upon attainment of two years
       *                            of service", which this change promotes.
       *   Weather Shield (1,261)  "Participants WHO ARE EMPLOYED ON OR AFTER
       *                            THEIR NORMAL RETIREMENT AGE (65), or are
       *                            terminated due to death or disability, are
       *                            automatically 100% vested …" — real rule:
       *                            100% after 6 years of credited service.
       * Every such sentence is TRUE and every one answers a different question
       * than the label does: what makes a participant fully vested REGARDLESS
       * of service, not when employer money is earned. Telling a 40-year-old
       * their match is theirs today because the plan vests them at 65 is the
       * worst shape this project can publish — a blank is honest, a label reads
       * as knowledge. `IMMED`'s "always … vested" and "100% vested in all" arms
       * are what match these; the "immediately vested" arms cannot, because a
       * sentence carrying the word `immediate` is refused by the oracle below.
       *
       * THE ORACLE IS THE SHIPPED DISPLAY PREDICATE, DELIBERATELY.
       * `lib-quote`'s `accelerationOnlyVesting` already decides exactly this
       * question for the PUBLISHED quote — a full-vest claim AND an
       * acceleration trigger AND no schedule of any kind, with
       * `AV_VEST_AS_CONDITION` and `AV_INCLUDING` carving out the two shapes
       * that only look like it — and both render surfaces gate its sentence on
       * `!ff.vesting` precisely so the page never prints it under a label
       * saying Immediate (`app.js:3235`, `build-seo-pages.mjs:197`). Reusing it
       * makes the label gate and the reader-facing note ONE predicate, so the
       * two claims cannot contradict each other: a plan either keeps the label,
       * or loses it and gains the note. A second vocabulary here would have
       * been a second thing to drift.
       * The input-shape trap that closed the 29M-participant remedy-(b) class
       * was CHECKED, not assumed: all 19 of its fixtures in
       * `docs/quote-guard-cases.json` are single sentences lifted from audited
       * notes, which is exactly what `s` is — one `clean()`ed
       * `[^.]{0,220}vest[^.]{0,220}\.` window. It is not a substring of one.
       *
       * IT IS ASKED OF THE FULL SENTENCE, NOT OF `cap(s)`. The display sees
       * `quoteTrim(cap(s))`, truncated at 300 characters, so a schedule sitting
       * past that boundary is invisible there and visible here. Asking the full
       * sentence is the CONSERVATIVE direction — a ladder beyond char 300 keeps
       * the Immediate label rather than withdrawing a true one. Withdrawing a
       * TRUE label is this change's failure mode, so every discretionary choice
       * in it runs that way. Measured: 3 of the 123 stored quotes are truncated
       * and all 3 give the same verdict either way.
       *
       * WHY THIS IS NOT A `labelBlocked` ARM, which is where it was written
       * first and which was WRONG BY MEASUREMENT. The guards above set
       * `labelBlocked` and `continue`, where this branch stores the quote
       * unconditionally and `break`s — and that `break` is load-bearing for the
       * QUOTE. Routed through `labelBlocked`, the quote became conditional on
       * `vestingQuoteUpgrade` and the loop ran on, so on **107 plans / 53,317
       * ppl** a later, vacuous sentence displaced the acceleration clause:
       * "The method for crediting vesting service for company matching and
       * profit-sharing contributions is based on vesting periods of service."
       * That trades a true sentence the reader can act on for one that says
       * nothing, and no count would have shown it — only reading the moved
       * quotes did. Withholding the label and nothing else leaves the control
       * flow byte-for-byte as v202 left it: same quote, same `break`, so the
       * post-loop readers see the identical state and the whole delta is one
       * field. *Blocking a wrong ANSWER must never suppress the honest
       * EVIDENCE* — sixth instance, and here the evidence was nearly suppressed
       * by displacement rather than by omission.
       *
       * The post-loop full-vesting-horizon reader still fires on a blank label,
       * and that is where most of the value lands: 29 of the 123 do not merely
       * lose a false label, they gain the REAL schedule out of the same filing
       * (Arcosa "2-year cliff", Weather Shield "6-year schedule").
       * `docs/accuracy-log.md` 2026-10-09. */
      /* v211 adds the second disjunct, and it is NOT redundant with `IMMED`.
       * `IMMED` wants its full-vest marker ADJACENT to its always-marker —
       * `fully vested at all times`, `immediately vested`, `100% vested at all
       * times` — and every large member of the whole-account class puts the
       * ACCOUNT in between: Lowe's "at all times have a 100% vested interest in
       * the balance of their account", Microsoft "fully vested in Plan accounts
       * at all times", IBM "at all times fully vested in their account
       * balance", ABM "the value of the participant's account … is fully vested
       * at all times", U.S. Bancorp "immediately 100 percent vested in their
       * entire account balance". All five are unconditional immediate-vesting
       * statements; without this they would reach the fallback below and
       * publish a quote with no label, which is the gap a reader of the
       * vesting line actually feels.
       *
       * AND THE SENTENCE THAT USED TO END THAT LIST WAS FALSE: "all five fail
       * `IMMED`". Measured against the pinned fixtures rather than against
       * these ellipsised quotes, FOUR of the eight DO match `IMMED` — ABM,
       * U.S. Bancorp, Supplemental Income Trust and Strata Oncology — because
       * eliding the middle of a quote closes the very adjacency gap the arm
       * exists for. The claim is not merely overstated, it names the wrong
       * mechanism, and `IMMED` is not the mechanism: the SCOPE GATE is. The
       * `continue` above fires first, and all eight fixtures read
       * `passes=false` under the pre-v211 gate with every arm at 0, so `IMMED`
       * never saw one of these sentences. Ownership of the population rests on
       * the gate — which is the stronger claim, since a sentence `IMMED`
       * matches is still dropped before the test. Verified both ways: the
       * sliced gate at waPass 0, and the committed store, where all eight
       * plans publish nothing at all, not even a quote.
       * (A paraphrase of a fixture is not the fixture: my first instrument
       * typed these five out of this comment and read 2 of 5 "already
       * matched", which was my reconstruction matching, not the filing.)
       * `accelerationOnlyVesting` is still consulted for the IMMED half and is
       * unreachable from the new half, which carries no trigger by gate. */
      /* v214 adds the third disjunct, and it reaches this line only after EVERY
       * guard between the gate and here has had its turn — which is the reason
       * the arm was put at the GATE rather than given a path of its own. In
       * order: `remainderGraded || carveOut` (another sentence puts employer
       * money behind a service condition — holds the quote), `supersededRule`,
       * `planTermCond`, the spelled-out-ladder guard, the four `labelBlocked`
       * arms and the loan guard. An arm that admitted its sentences straight to
       * a label would have to reproduce all nine, and *a hand-rebuilt predicate
       * measures the re-typing*.
       *
       * NO `uvOnly && SPONSOR_TWO_CLAIM` LABEL GUARD IS ADDED BESIDE v211's,
       * deliberately: `unnarrowedFullVesting` refuses `SPONSOR_TWO_CLAIM`
       * INTERNALLY, so `uvOnly` implies its negation and such an arm would be
       * unreachable by construction — *worse than an inert one, because it
       * reads as a guard and is dead code*. The same is true of
       * `accelerationOnlyVesting` on this line: `AV_TRIGGER` is already a
       * refusal inside the predicate, so for a `uvOnly` sentence that call can
       * only return false. It is left as it stands because it is the IMMED
       * half's guard and v211's note already records the same relationship. */
      /* v221 — "employer contributions ARE 100% VESTED AND NONFORFEITABLE"
       * states an immediate rule in words `IMMED` does not list, and the
       * quote fallback below refuses it too, because /forfeit/ matches
       * NONforfeitable. Costco (279,798 readers) files exactly that in note
       * 1(d), scoped to a hire cohort — "Effective for participants employed
       * on or after August 1, 2024, employer contributions are 100% vested
       * and nonforfeitable" — and the page said the notes were silent. The
       * label carries the cohort or the effective date when the sentence
       * states one, so it is never published as unconditional Immediate.
       * Only sentences through the employer-money gate reach this line, and a
       * condition word (after / upon / until / years of service / death …)
       * refuses it: then the money vests on an event, not now. */
      /* …and the SUBJECT of that verb must be employer money. Cadence Bank
       * files "The employee deferral accounts are 100% vested and
       * non-forfeitable at all times, and employer contributions have a
       * one-year vesting period" — the gate passes on the second clause and
       * the claim belongs to the first. So the clause before the verb must
       * name employer money, and nothing after it may state a vesting period. */
      const nfM = /\b(?:are|is|shall be|will be|be)\s+(?:100 ?(?:%|percent)|fully)\s+vested and non-?forfeitable\b/i.exec(s);
      const nfSubj = nfM ? s.slice(0, nfM.index).split(/[.;:]\s|,\s+(?:and|but)\s/).pop() : "";
      const nfAfter = nfM ? s.slice(nfM.index + nfM[0].length) : "";
      if ((strictGate || employerMoney || universal) && !wholeAcctOnly && !uvOnly && !eemOnly && nfM
          && NF_ER_SUBJ.test(nfSubj.replace(NF_COHORT, " "))
          && !/\bvest\w*\b|\bschedule\b|\byears?\b|\bperiod\b/i.test(nfAfter)
          && !/\b(?:after|upon|until|when|once|following|if|unless|attain\w*|age \d\d|death|disab\w*|retire\w*|terminat\w*|complet\w*|anniversar\w*|in the event|years? of (?:vesting |credited |continuous )?service|except|other than|however|whereas|prior to|before)\b/i.test(s.replace(NF_COHORT, " ").replace(NF_EFFECTIVE, " "))) {
        const coh = s.match(NF_COHORT);
        const eff = !coh && s.match(NF_EFFECTIVE);
        out.vesting = coh ? `Immediate (${coh[1]})` : eff ? `Immediate (effective ${eff[1]})` : "Immediate";
        out.vestingText = cap(s); break;
      }
      if (IMMED.test(s) || wholeAcctOnly || uvOnly) {
        if (!accelerationOnlyVesting(s)) out.vesting = "Immediate";
        out.vestingText = cap(s); break;
      }
      if ((!out.vestingText || vestingQuoteUpgrade(out, cap(s))) && !/forfeit/i.test(s) && !offTopic) out.vestingText = cap(s);
    }
    }
  }
  // LAST of the vesting readers: a 4-6yr full-vesting horizon fills a gap
  // only when nothing better was found. Placed after the immediate-vesting
  // pass on purpose — sitting before it, this overwrote "Immediate" on 11
  // plans whose notes vest deferrals immediately and employer money over
  // years ("Participants are immediately vested in their contributions, and
  // become fully vested in their profit sharing contributions after six").
  /* v93: the held shape-cliff fills a BLANK and nothing else. It does not
   * arbitrate against "Immediate", and that is a deliberate deferral, not an
   * oversight. v92 let it win and produced 157 Immediate -> cliff flips;
   * reading them, most are right (the plan vests deferrals immediately and
   * employer money over years) but the class is not separable by any rule
   * tried here. Two counterexamples from the corpus: United's filing states a
   * plan-wide "100% vested after their third year of service" AND a bullet
   * "Pre-merger Continental and CMI Flight Attendants - Participants are
   * always 100% vested in their Employer Matching Contributions", where the
   * cliff is the general rule and the immediate claim is one cohort; while
   * another plan vests matching immediately and non-matching over three years,
   * where neither single label is complete. Deciding those needs a money-type
   * arbitration pass, sized and evidenced on its own. Until then the blank
   * rows gain a label and the labelled rows keep the one they had. */
  if (!out.vesting && horizonFallback) {
    out.vesting = `${horizonFallback.num}-year schedule (shape not stated)`;
    out.vestingText = horizonFallback.text;
  }
  /* v94: and the HORIZON outranks the held cliff, which is the reverse of the
   * order v93 shipped. A 4-6 year "100% vested after six years" sentence is the
   * plan's own full-vesting horizon; a 1-3 year cliff found elsewhere is
   * usually one money type inside it. Run #183 replaced 19 horizons with a
   * cliff and reading them, three of five sampled were worse: "A participant
   * is 100% vested after six years of credited service" lost to "Participants
   * are vested in THEIR contributions … at two years" (participant money, not
   * employer), and a 20%-a-year six-year schedule lost to an unscoped "2-year
   * cliff" that described only the safe-harbor match. */
  if (shapeCliff && !out.vesting) {
    out.vesting = `${shapeCliff.num}-year cliff`;
    out.vestingText = shapeCliff.text;
  }
  /* v212, LAST of the quote fallbacks and deliberately after the two readers
   * above: the sentence the employer-scope-passing remainder/carve-out guard
   * refused a label to. It FILLS A BLANK. The second disjunct is the siblings'
   * `vestingQuoteUpgrade`, which can only replace a stored quote the renderers
   * REFUSE — so a reader who sees a quote today keeps the one they see, and a
   * reader who sees nothing may gain one. Measured: 609 plans / 1,667,448
   * readers gain a quote, 0 published quotes change, 0 labels move. */
  if (guardHeldQuote && (!out.vestingText || vestingQuoteUpgrade(out, guardHeldQuote)))
    out.vestingText = guardHeldQuote;
  /* v96, LAST of all: whatever schedule the readers above settled on, the
   * filing may have already replaced it. Only a SCHEDULE can be superseded
   * this way — an "Immediate" label is what the replacement says anyway, so
   * there is nothing to correct. The quote becomes the replacement sentence,
   * because that sentence is now the plan's rule and the reader deserves to
   * see the words rather than a table that no longer applies. */
  if (out.vesting && /schedule|cliff|graded/i.test(out.vesting)) {
    const sup = supersededSchedule(text);
    if (sup) {
      out.vesting = "Immediate";
      out.vestingText = cap(sup.text);
    }
  }
  // a DECLARED-RATE discretionary match is not a standing formula: "The
  // Company may make matching contributions, at its discretion, equal to
  // the declared percentage … The Company's discretionary match formula
  // for 2024 was 22.5% of employee deferrals up to a maximum of 6%"
  // (AVI-SPL, owner-submitted). Label it so the year-specific rate can't
  // read as a plan commitment; the verbatim quote carries the details.
  if (out.match && !/^Discretionary/.test(out.match) &&
      /at (?:its|their) discretion,? equal to the declared percentage|discretionary match(?:ing)? formula for (?:the )?(?:first |second )?(?:half of )?\d{4}/i.test(out.matchText || "")) {
    const yr = /formula for [^.]*?(\d{4})/i.exec(out.matchText || "");
    out.match = `Discretionary — ${yr ? yr[1] + " declared: " : "most recent declared rate: "}${out.match}`;
  }
  /* v88: a graded schedule that also states its HORIZON should say so. 104
   * rows in run #172 moved from "N-year schedule (shape not stated)" to a bare
   * "Graded schedule" — more accurate about shape, but it dropped the one fact
   * a participant most wants ("when is it all mine?"). Both are in the filing:
   * "A participant is vested 20% a year beginning in year two and 100% vested
   * after six years of credited service."
   * Held back three times on the belief the frontend constrained the format.
   * It does not: vestingBar() is fed from the CURATED data.js overlay, not the
   * extractor, and the extracted label prints as a free-form string. The one
   * real coupling is app.js's exact-match enrichment of "Graded schedule",
   * updated in the same commit. Done as a single post-pass because nine
   * separate sites set this label. */
  if (out.vesting === "Graded schedule" && out.vestingText) {
    const W = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
    /* Take the year attached to the 100% STEP, not the first "after N years"
     * in the sentence. A ladder names several: "20 percent after two years, 40
     * percent after three years, 60 percent after four years, 80 percent after
     * five years, and 100 percent after SIX years" — a first-match read picked
     * "four" out of the middle of that and labelled a 6-year schedule 4-year.
     * So pair every percentage with its year and use the 100% pair; fall back
     * to the "100% vested … after N years" prose form only when no pair is
     * found. Caught by reading the 71 changed rows, not by the totals. */
    const yrOf = (w) => W[String(w).toLowerCase()] || +w;
    let n = 0;
    for (const m of out.vestingText.matchAll(/(\d{1,3}|one hundred) ?(?:percent|%)[^.]{0,25}?after[^.]{0,20}?\b(\w{3,5}|\d)\s+years?/gi)) {
      const pct = String(m[1]).toLowerCase() === "one hundred" ? 100 : +m[1];
      if (pct === 100) n = Math.max(n, yrOf(m[2]));
    }
    if (!n) {
      const h = out.vestingText.match(/(?:(?:100|one hundred) ?(?:percent|%)|fully)\s+vest\w*[^.]{0,60}?after[^.]{0,30}?\b(\w{3,5}|\d)\s+years?/i);
      if (h) n = yrOf(h[1]);
    }
    if (n >= 2 && n <= 6) out.vesting = `${n}-year graded schedule`;
  }
  /* v221 — vestScopePass: NAME THE MONEY, OR STATE BOTH RULES. See
   * `VEST_SRC_MATCH` for the three filings. Two shapes, both additive:
   *
   * (1) A TABLE label whose introducing clause names a SPECIFIC source gets
   *     that scope — "graded schedule (discretionary contributions)". Where
   *     the notes ALSO state a DIFFERENT named source immediately vested
   *     (Cencora's match, Questec's safe-harbor money), both scoped rules are
   *     stated, and the quote carries the immediate sentence beside the table.
   * (2) An "Immediate" label whose sentence names ONLY specific sources (the
   *     safe-harbor match, a QNEC, the match) while another vesting sentence
   *     states a SCHEDULE for employer money is narrowed to those sources —
   *     "Immediate (safe harbor matching contributions)". An object that also
   *     names employer money generally ("…and the Company's contributions") is
   *     left alone: that claim already covers the money.
   * Neither shape removes a label or a quote, and the rule a reader sees is
   * the one the filing states for the money it names. */
  {
    const immOf = (sx) => {
      if (!IMMED.test(sx) || /forfeit/i.test(sx) || accelerationOnlyVesting(sx) || terminationOnlyVesting(sx)) return null;
      if (/\b(?:not|never|no longer)\b[^.]{0,25}\b(?:immediately|fully|100 ?%)\b/i.test(sx)) return null;
      if (supersededRule(sx)) return null;
      return vestImmObjects(sx);
    };
    if (out.vesting && vestTableAt >= 0 && /^Vesting schedule as filed/.test(out.vestingText || "") && !/\(/.test(out.vesting)) {
      const ph = vestScopePhrase(vestLeadIn(vestTableAt));
      if (ph) {
        let imm = null;
        // the whole text, not `vestSentences`: that list stops at 40 matches and
        // a long filing's form pages can use them all up before the notes
        const immSents = [...t.matchAll(/[^.]{0,220}\b(?:immediately|always)\b[^.]{0,400}\.?/gi)].slice(0, 200)
          .map((m) => clean(m[0])).filter((x) => /\bvest/i.test(x) && !BOILER.test(x));
        for (const sx of immSents) {
          const o = immOf(sx);
          if (!o || o.generic) continue;
          // the immediate source must be a DIFFERENT money from the table's
          if (o.phrase.toLowerCase().includes(ph.toLowerCase()) || ph.toLowerCase().includes(o.phrase.toLowerCase())) continue;
          imm = { s: sx, o }; break;
        }
        const tbl = `${out.vesting.replace(/^Graded/, "graded")} (${ph} contributions)`;
        if (imm) {
          out.vesting = `Immediate (${imm.o.phrase} contributions${imm.o.except ? ", with exceptions stated in the filing" : ""}); ${tbl}`;
          // the sentence window can open mid-clause ("on, participants are…");
          // start it at the clause that states the rule
          let lead = imm.s.replace(/\s+/g, " ");
          const k = lead.search(/\b(?:participants?|employees?|members?|vesting|all|the (?:company|employer)['’]?s?|company|employer|safe harbor|matching)\b[^.]{0,80}?\bvest/i);
          if (k > 0 && k < 140) lead = lead.slice(k);
          lead = lead.replace(/^[a-z]/, (c) => c.toUpperCase());
          out.vestingText = cap(`${cap(lead, 260)} ${out.vestingText}`, 470);
        } else out.vesting = `${out.vesting} (${ph} contributions)`;
      }
    } else if (out.vesting === "Immediate" && out.vestingText) {
      /* v224: a sentence that hands the OTHER money's rule to each adopting
       * employer — "Other employer contributions … vest in accordance with the
       * schedule specified in each employer's adoption agreement" (Paychex
       * PEP, 743,290), "Employers may elect an alternative vesting schedule for
       * additional discretionary contributions" (TriNet). `vestSentences`
       * drops "alternative vesting" on purpose (a top-heavy fallback), so this
       * reads the whole text, and only sentences that name employer money. */
      const ADOPTER_SCHED = /\b(?:other|remaining|all other|additional|discretionary|matching|profit[- ]?sharing|non-?elective|employer)\b[^.]{0,120}?\bvest\w*\b[^.]{0,60}?\b(?:in accordance with|according to|pursuant to|as (?:set forth|specified|provided) in)\b[^.]{0,60}?\b(?:schedule|adoption agreement)\b|\bemployers? (?:may|can) (?:elect|adopt|choose|select)\b[^.]{0,40}?\b(?:an? )?(?:alternative |different |separate |its own )?vesting schedules?\b[^.]{0,60}?\b(?:for|on|applicable to)\b[^.]{0,40}?\b(?:contributions?|match\w*)\b/i;
      const adopterS = (() => {
        for (const m of t.matchAll(/[^.]{0,260}\bvest\w*\b[^.]{0,200}\./gi)) {
          const sx = clean(m[0]);
          if (BOILER.test(sx) || !ADOPTER_SCHED.test(sx)) continue;
          return sx.replace(/^[^A-Z]{0,40}(?=[A-Z])/, "");
        }
        return null;
      })();
      let o = vestImmObjects(out.vestingText);
      // TriNet's quote is a plan-DESIGN sentence ("an option for Employers to
      // adopt a safe harbor plan design whereby a … contribution is made …
      // that will be 100% vested immediately") with no object vestImmObjects
      // can read; its money is the safe-harbor contribution by construction
      if (!o && adopterS && /safe[- ]?harbou?r/i.test(out.vestingText) && !/\ball (?:employer |company )?contributions\b|\baccounts?\b/i.test(out.vestingText))
        o = { phrase: "safe harbor", generic: false, except: false };
      if (o && !o.generic) {
        const q = out.vestingText.replace(/\s+/g, " ");
        const after = (() => { const k = q.toLowerCase().indexOf(o.phrase.split(" and ").pop().toLowerCase()); return k >= 0 ? q.slice(k) : ""; })();
        let otherS = null;
        const other = vestSentences.some((sx) => {
          if (cap(sx) === out.vestingText || /forfeit/i.test(sx) || supersededRule(sx)) return false;
          // a schedule confined to a past ERA ("contributions allocated for plan
          // years PRIOR TO January 1, 2010 … three years") is not a rule any
          // current money follows — the v97 pin, where Immediate is the plan
          if (/\b(?:prior to|before|through|until)\s+(?:[A-Z][a-z]+\s+\d{1,2},?\s+)?(?:19|20)\d\d\b/.test(sx)) return false;
          if (!VEST_OTHER_SCHED.test(sx)) return false;
          if (!/\b(?:match\w*|profit[- ]?sharing|discretionary|non[- ]?elective|employer|company|sponsor|other|remain\w*|balance)\b/i.test(sx)) return false;
          /* v224: a rule a CHANGE replaced — "Prior to the amendment, vesting in
           * employer nonelective contributions was based on years of credited
           * service" (Blacksky) — is not a rule any current money follows.
           * Tense alone is NOT the test: auditors write "was based on" for a
           * live rule (Fiduciary Counselling) and a terminated plan's whole
           * note is past tense (Stuart Petroleum). */
          if (/\bprior to (?:the |this |such |its )?(?:amendment|merger|restatement|change|acquisition|transfer)\b/i.test(sx)) return false;
          // a service-COUNTING rule ("Years of Vesting Service before the
          // Employer maintained the Plan … are excluded") is not a schedule
          if (/\b(?:are|is) (?:excluded|disregarded|not counted)\b/i.test(sx)) return false;
          otherS = sx;
          return true;
        }) || (VEST_OTHER_SCHED.test(after) && /\b(?:profit[- ]?sharing|discretionary|non[- ]?elective|other)\b/i.test(after))
          || !!(adopterS && (otherS = adopterS))
          /* v224: a schedule sentence that runs into its own TABLE has no full
           * stop within reach, so `vestSentences` never holds it — Advantage
           * Controls' "Nonelective contributions and related earnings vest
           * based on Years of Vesting Service under a 2-to-6 year graded vesting
           * schedule as follows: Service Years Nonelective <1 0% …". Read as a
           * window, and only for a money the immediate claim did NOT name. */
          || (() => {
            const named = o.phrase.toLowerCase();
            for (const m of t.matchAll(/\b((?:[A-Za-z’'\-]+ ){0,3}(?:non-?elective|nonelective|profit[- ]?sharing|discretionary)(?: [A-Za-z’'\-]+){0,2} contributions?)\b[^.:]{0,60}?\bvest\w*\b[^.:]{0,60}?\b(?:years? of (?:vesting |credited |continuous )?service|graded|cliff)\b[^.:]{0,80}/gi)) {
              const noun = m[1].toLowerCase();
              if (/safe[- ]?harbou?r|qualified/.test(noun) || named.includes(noun.replace(/ contributions?$/, "").trim())) continue;
              const w = clean(m[0]);
              if (BOILER.test(w) || /forfeit|terminat|prior to/i.test(w)) continue;
              otherS = w.replace(/^[a-z]/, (c) => c.toUpperCase()) + (/[.]$/.test(w) ? "" : " …");
              return true;
            }
            return false;
          })();
        /* v224: STATE THAT THE REST DIFFERS, AND QUOTE IT. v221 narrowed the
         * label to the named money and left the quote holding only that money's
         * sentence, so Capital One read "Immediate (…safe-harbor non-elective
         * contributions)" with nothing on the page saying its MATCH waits two
         * years. The other money's own sentence now follows in the quote, and
         * the label says so — a claim true by construction, because the quote
         * carries it. Nothing is withdrawn. */
        if (other) {
          out.vesting = `Immediate (${o.phrase} contributions${o.except ? ", with exceptions stated in the filing" : ""}); other employer contributions vest as quoted`;
          if (otherS) {
            const os = otherS.replace(/\s+/g, " ").replace(/^[a-z]/, (c) => c.toUpperCase());
            if (!q.includes(os.slice(0, 60))) out.vestingText = cap(`${cap(q, 300)} ${cap(os, 300)}`, 600);
          }
        }
      }
    }
  }

  hireSplitLabel("vesting");
  hireSplitLabel("match");
  srcImmediate();

  // SCOPE FROM THE QUOTE ITSELF. Some filings name the money their schedule
  // covers inside the very sentence shown as evidence: "Participants fully
  // vest in the employer NON-ELECTIVE CONTRIBUTIONS and the related earnings
  // thereon after being credited with three years of vesting service"
  // (Caterpillar, whose matching contributions are fully vested). Labelling
  // that "3-year cliff" over all employer money overstates what a
  // participant forfeits. This is not the inference refused above — the
  // scope is read from the displayed sentence, so the evidence is on screen.
  if (out.vesting && out.vestingText && !/\(/.test(out.vesting) && !/^Immediate/i.test(out.vesting)) {
    // capture the LITERAL phrase the quote uses, not just its first keyword:
    // "employer matching and employer retirement contributions" covers two
    // sources, and naming only the first understates what the schedule
    // reaches. Compounds ("discretionary matching") survive intact this way.
    const sc = out.vestingText.match(/\bvests?(?:ed|s)? in ((?:the |their )?(?:[A-Za-z][A-Za-z-]* ){0,6}?(?:non-?elective|matching|profit[- ]sharing|safe harbor|discretionary)(?: (?:and|or) (?:[A-Za-z][A-Za-z-]* ){0,3}?(?:non-?elective|matching|profit[- ]sharing|safe harbor|discretionary))?) ?(?:contribution|account)/i);
    if (sc) {
      // keep the filing's own capitalisation — lowercasing turned KeyCorp's
      // "Key matching contributions" into "key matching" and "QACA" into
      // "qaca" — and drop pronouns and the hyphen a line-wrap leaves behind
      // ("his or her employer- matching contribution subaccount")
      const scope = sc[1]
        .replace(/^(?:the|their|its|his or her|his|her|in)\s+/i, "")
        .replace(/\b(?:company's|employer's)\b/gi, "")
        .replace(/(\w)-\s+(\w)/g, "$1 $2")
        .replace(/\s{2,}/g, " ").trim();
      if (scope && scope.length <= 60) out.vesting += ` (${scope} contributions)`;
    }
  }

  /* v224 — A SENTENCE RULE FOR ONE MONEY DOES NOT OUTRANK THE MATCH'S TABLE.
   * Cintas (61,019) published "3-year cliff" from "Participants' vesting for
   * their balances in the ESOP contributions account and profit-sharing
   * contributions account are 100% vested after three years of vesting
   * service", and the NEXT sentence — "A Participant is vested in his or her
   * Company matching contribution account with the following schedule: …
   * Fewer than 2 years 0% / 2 years but fewer than 3 years 20% / … 5 years or
   * more 100%" — was never read, because the sentence readers set a label
   * first and every table reader runs only on an empty one. Where the quoted
   * rule names ONLY non-match money and a table introduced as the MATCH's
   * follows, both rules are stated, each scoped to the money its own words
   * name, and the quote carries both. Additive: the first rule stays. */
  if (out.vesting && out.vestingText && !/\(|;/.test(out.vesting) && !/^Immediate|^Vesting schedule as filed/i.test(out.vesting + " " + out.vestingText) &&
      VEST_SRC_OTHER.test(out.vestingText) && !VEST_SRC_MATCH.test(out.vestingText)) {
    const mt = t.match(/\b(?:is|are|become|becomes) (?:\w+ )?vested in (?:his or her |their |the )?(?:company |employer |sponsor )?(match(?:ing)? contributions?(?: accounts?)?)[^.:]{0,80}?\b(?:following schedule|as follows|schedule below)\s*:?/i);
    if (mt) {
      const win = t.slice(mt.index + mt[0].length, mt.index + mt[0].length + 360)
        .replace(/\bfewer than\b/gi, "less than")
        .replace(/\b(\d{1,2})(?: years?)?,? but less than \d{1,2}(?: years?)?/gi, "$1 years")
        .replace(/\b(\d{1,2}) years? or more\b/gi, "$1 or more");
      const rows = [...win.matchAll(/(less than \d{1,2}|\d{1,2}(?: or more)?)(?: years?(?: of (?:vesting )?service)?)? +(\d{1,3}) ?%/gi)].map((r) => [r[1].toLowerCase(), +r[2]]);
      const mono = rows.every(([, pc], i2) => i2 === 0 || pc >= rows[i2 - 1][1]);
      if (rows.length >= 3 && mono && rows[rows.length - 1][1] === 100 && rows[0][1] <= 25) {
        // the money the sentence names, in its own words ("ESOP", "profit-sharing")
        const srcRe = new RegExp(VEST_SRC_OTHER.source, "gi");
        const sc = [...new Set([...out.vestingText.matchAll(srcRe)].map((x) => x[0]))].join(" and ");
        if (sc && VEST_SRC_OTHER.test(sc) && sc.length <= 60) {
          const lead = sentence(mt.index).replace(/\s+/g, " ");
          out.vesting = `Graded schedule (matching contributions); ${out.vesting} (${sc} contributions)`;
          out.vestingText = cap(`${cap(out.vestingText, 260)} ${cap(lead.split(/:/)[0], 160)}: ${rows.map(([y, pc]) => `${y} yr: ${pc}%`).join(", ")}`, 600);
        }
      }
    }
  }

  /* v224 — A UNION GROUP'S RULE IS NOT THE PLAN'S. Lineage (10,204) published
   * "6-year schedule (shape not stated)" from "Union participants are 100%
   * vested in the Company's contribution after six years of credited
   * service"; its non-union safe-harbor money is immediately vested. Where the
   * quoted rule's own subject is a union group, the label names that group —
   * the same scoping the money-source passes above give a money source. */
  if (out.vesting && out.vestingText && !/union/i.test(out.vesting) &&
      /^(?:[^.]{0,40}?\b)?(?:(?<!credit )union participants|(?<!credit )union employees|participants who are (?:members of|covered by) [^.]{0,40}?(?<!credit )union\b|(?:participants|employees) covered by (?:a |the )?collective bargaining)/i.test(String(out.vestingText).replace(/\bnon-?union\b/gi, "x")) &&
      /\bnon-?union\b|\bunless\b[^.]{0,60}\b(?<!credit )union\b|\bcertain union\b/i.test(t))
    out.vesting = /\)$/.test(out.vesting) ? out.vesting.replace(/\(([^()]*)\)$/, "(union participants; $1)") : `${out.vesting} (union participants)`;

  // ---- Roth / voluntary after-tax (only positive evidence counts) ----
  // "designate … deferral contributions as after-tax contributions into a
  // Roth account" (Kast) puts Roth LAST — accept contribution words before
  // "into/to/as a Roth" as positive evidence too
  /* v99: Roth offered as an ALTERNATIVE inside a contribution sentence —
   * "participants may contribute up to 75% of annual compensation (pre-tax or
   * Roth)". Nothing follows "Roth" but a closing paren, so the arms that need
   * a contribution word AFTER it all miss, and a $2.5B plan that plainly
   * offers Roth showed nothing. Requires the pre-tax/Roth pairing AND
   * contribution language, so it cannot fire on a passing mention.
   * Owner-reported 2026-09-01 from the filing itself. */
  /* v208: A FIRST-MATCH ARM CANNOT REFUSE A CANDIDATE — IT CAN ONLY PUBLISH THE
   * FIRST THING IT FINDS, AND THAT IS THE DEFECT.
   *
   * This was five `t.match(...)` alternatives joined by `||`: each takes its
   * FIRST hit anywhere in the document and the chain stops there. Two measured
   * classes of wrong published claim come out of exactly that shape, and
   * neither is fixable by adding a veto BELOW it:
   *
   *  - THE §603/§604 CATCH-UP MANDATE, 330 plans / 571,350 readers. "Effective
   *    January 1, 2026, the Plan implemented the Roth catch-up contribution
   *    requirements under the Internal Revenue Code" matches alternative 1, so
   *    the page published *Roth: available* for a plan year whose only Roth
   *    money is a 2026 statutory requirement on high earners' catch-ups. The
   *    v206 arm below ALREADY carries `CATCHUP_MANDATE` — and it sits inside
   *    `if (!out.roth)`, so it was unreachable whenever this arm fired. *A
   *    guard measured and documented in one arm is not a guard on the class.*
   *    Read in the largest member, Trustees of the National Electrical
   *    (30,463): Roth appears exactly three times, all three the mandate, while
   *    its own contributions note says over-50 catch-ups are PRETAX.
   *  - A FUTURE-EFFECTIVE AMENDMENT, 738 plans / 1,391,058 readers across both
   *    arms. An amendment granting Roth from a date AFTER the plan-year end is
   *    not a feature of the year being reported.
   *
   * AND IT IS A RE-SEARCH, NOT A VETO, BECAUSE THE DIFFERENCE WAS MEASURED.
   * `subsequent-events-size.mjs --published-quote` enumerates what a terminal
   * `if (out.roth && futureEffective(out.rothText)) out.roth = false` would
   * withdraw: 901 roth + 119 after-tax plans / 1,539,670 readers, of which
   * **554 plans / 886,544 readers are CORRECT** — the amendment sentence won
   * the quote while the SAME filing says yes somewhere else. A veto destroys
   * those; skipping the candidate and taking the next one recovers them. *A
   * guard that blocks a wrong answer must not discard the honest evidence.*
   *
   * THE ORDER IS PRESERVED EXACTLY. The alternatives are tried in their
   * original sequence and each is scanned left-to-right, so with no candidate
   * refused the arm selects the identical match the `||` chain did — asserted
   * over the store by `scripts/effective-date-test.mjs --equivalence` and by
   * `tax-flag-gate.mjs`'s own held/moved split.
   *
   * THE TWO REFUSALS ARE PER CANDIDATE AND NOTHING ELSE CHANGES: the accepted
   * match's `.index` still supplies the quote, so a surviving first candidate
   * publishes the sentence it always did. */
  const ROTH_ARMS = [
    /\broth\b[^.]{0,120}(contribut|deferral|option|401)/gi,
    /(designated|make) \broth\b/gi,
    /(?:contribut|deferral)\w*[^.]{0,80}?(?:into|to|as) an? \broth\b/gi,
    /* v124: allow a QUALIFIER between the separator and the word. "pre-tax or
     * after-tax Roth basis" (R.J. Kielty) is the ordinary way to write it and
     * was scoring as no Roth at all, so the page said "not stated" about a
     * filing that states it. Closed set, each glued directly to "roth", so
     * "pre-tax or after-tax" with no Roth still does not match. */
    /(?:contribut|defer)\w*[^.]{0,140}?(?:pre-?tax|before-?tax)\s*(?:,|\bor\b|\band\b|\/)\s*(?:designated\s+|after-?tax\s+|post-?tax\s+)?\broth\b/gi,
    /(?:contribut|defer)\w*[^.]{0,140}?\broth\b\s*(?:,|\bor\b|\band\b|\/)\s*(?:pre-?tax|before-?tax)/gi,
  ];
  for (const re of ROTH_ARMS) {
    /* `null` and not a falsy-string test: v207 set the flag on the MATCH and the
     * quote separately, so a candidate whose sentence came back empty still
     * published a yes. Keeping that is what makes the no-refusal case
     * byte-identical rather than merely similar. */
    let hit = null;
    for (const m of t.matchAll(re)) {
      const s = sentence(m.index);
      if (catchupMandateRefusal(s, "roth")) continue;
      if (futureEffectiveGrant(s, PYE, "roth")) continue;
      hit = s; break;
    }
    if (hit !== null) { out.roth = true; out.rothText = hit; break; }
  }
  /* v206: ROTH NAMED BESIDE A TAX-BASIS WORD — the ordinary way an auditor
   * states Roth, and the shape every arm above misses.
   *
   * Measured over a seeded random draw of 261 filings from the 22,356 plans
   * that have READ notes and no Roth or after-tax flag: of the 33 whose text
   * mentions either word, the single largest class is Roth written as an
   * APPOSITIVE on a tax-basis word — "on a pre-tax or after-tax (Roth)
   * basis", "pretax and/or Roth post tax annual compensation", "or after-tax
   * basis in accordance with the Roth provision", "on a tax-deferred and/or
   * Roth after-tax basis". Each arm above needs Roth to follow a separator
   * DIRECTLY, so a parenthesis, an "and/or", an intervening noun ("savings",
   * "basis", "401(k)") or a line-wrap hyphen ("after- tax") defeats it, and
   * the page told those readers "Roth — not stated in the audited notes"
   * about a filing that states it in the word.
   *
   * THE SHAPE IS SYMMETRIC because the filings are: Roth sits before the tax
   * word as often as after it ("Roth after-tax amounts", "Roth post tax
   * compensation"). The window is tight and excludes `.` and `;` so it cannot
   * reach across a sentence.
   *
   * AND IT MUST REFUSE THREE THINGS, each a filing in that same draw:
   *  - A ROLLOVER FROM ANOTHER PLAN. Amazon (1,428,999 readers) files
   *    "Participants may also roll over amounts representing pre-tax or Roth
   *    after-tax distributions from other qualified plans." That is Roth
   *    money arriving from somewhere else; the sentence makes no claim that
   *    THIS plan offers Roth contributions, and publishing it as the evidence
   *    for one would put a rollover clause under a contribution heading.
   *  - A ROTH IRA, for the same reason one step further out.
   *  - A SENTENCE THAT IS NOT ABOUT MONEY GOING IN. An in-service withdrawal
   *    of "Roth amounts" and an in-plan CONVERSION both presuppose a Roth
   *    account without stating a contribution type; `inPlanRoth` already
   *    carries the conversion fact on its own.
   * A sponsor NAMED Roth (Roth Bros., Inc., 218 readers, whose filing prints
   * the name 26 times) is refused by the adjacency requirement itself — no
   * tax-basis word sits beside it — and is pinned as a gate specimen.
   *
   * AND A FOURTH REFUSAL, MEASURED AT 3 OF THE 37 GAINS AND THE LARGEST BLOCK
   * OF READERS AMONG THEM (133,930 of 437,041): THE SECURE 2.0 CATCH-UP
   * MANDATE. Whole Foods (123,250 readers) files "the Plan required all
   * participants aged 50 and older to make their catch-up contributions on a
   * Roth (after-tax) basis" and its notes say NOTHING else about Roth. Section
   * 603 makes high earners' CATCH-UP contributions Roth; it says nothing about
   * whether a participant may elect Roth for ordinary deferrals, and a reader
   * shown "Roth — yes" would read the opposite of what the filing supports.
   * The discriminator is REQUIREMENT vs PERMISSION, not the word "catch-up":
   * US Acute Care's "May elect to contribute … (plus catch-up contributions as
   * defined in the Plan document) … on a pre-tax basis and/or after-tax (Roth)
   * basis" names catch-up inside a general election and is kept. This is
   * statutory boilerplate entering every 2026 filing, so the population only
   * grows.
   *
   * WHAT EACH CONDITION IS WORTH, MEASURED OVER 497 FILING TEXTS BY DISABLING
   * IT, because this record's own rule is that a guard's blocking population
   * is measured on the data and not imagined:
   *   `!out.roth`        16 QUOTE DISPLACEMENTS prevented, IBM's 144,897
   *                      readers among them, and W. W. Grainger's rothText
   *                      would have become a VESTING sentence. A guard that
   *                      blocks a wrong answer must not discard the honest
   *                      evidence, and this one protects evidence already
   *                      published.
   *   forward adjacency  needed for 26 filings / 248,994 readers
   *   reverse adjacency  needed for 1 filing / 332 readers (Asian Art Museum)
   *   CATCHUP_MANDATE    blocks 3 filings / 133,930 readers, sole protection
   *   money-going-IN     blocks 0 ALONE
   *   the three vetoes   block 0 ALONE
   * THE LAST TWO LINES ARE THE TRAP THIS PROJECT HAS PAID FOR BEFORE: they are
   * MUTUALLY REDUNDANT on Amazon, so pricing them one at a time reads "0" for
   * each while removing BOTH admits Amazon's rollover sentence and its
   * 1,428,999 readers. Neither is dead code; the pair is load-bearing and
   * `roth-pairing-test.mjs` discharges exactly that. The vetoes are kept on
   * measured REACHABILITY rather than on a blocking count: 26 of those 497
   * filings carry a sentence that passes every other condition and trips one
   * of them — "Participants are allowed to withdraw, at any time, any portion
   * of after-tax participant contributions" — one word short of firing. */
  if (!out.roth) {
    const ROLL_IN = /roll(?:ed|ing|s)?[- ]?over|rollover|transferr?ed (?:in|from)|from (?:other|another|a prior|a predecessor|a former)\b/i;
    const NOT_IN = /\bwithdraw|\bdistribut|in[- ]?plan|\bconvert|\bconversion|\brecharacteriz/i;
    /* v208: THIS TEST IS NOW SHARED WITH THE PRIMARY ARM ABOVE, which is where
     * it was needed and where it was not. It was declared here as a local
     * const, measured here as the sole protection for 3 filings / 133,930
     * readers, and documented here — inside a block gated on `!out.roth`, so it
     * could never be reached by the 330 plans whose catch-up sentence had
     * already won the arm above. It is one function in
     * `lib-effective-date.mjs` now; the behaviour of THIS arm is unchanged. */
    const CATCHUP_MANDATE = (s) => catchupMandateRefusal(s, "roth");
    for (const m of t.matchAll(/(?:pre|before|after|post)-? ?tax\b[^.;]{0,32}?\broth\b|\broth\b[^.;]{0,14}?(?:pre|before|after|post)-? ?tax\b/gi)) {
      const s = sentence(m.index);
      /* money going IN. `savings` is here for Xylem's "designate savings as
       * pre-tax savings, after-tax savings, Roth savings", which carries no
       * contribution or deferral word at all — but a bare `savings` token
       * matches every "401(k) Savings Plan" heading this corpus glues into
       * sentences, so it is admitted only in its verb-phrase form. */
      if (!/contribut|\bdefer|designate\w* savings|savings (?:as|on) a/i.test(s)) continue;
      if (ROLL_IN.test(s) || NOT_IN.test(s) || /\broth\s+ira\b/i.test(s)) continue;
      if (CATCHUP_MANDATE(s)) continue;
      /* v208: and the same date test the primary arm applies — this arm is a
       * skipping candidate loop already, so the refusal is one `continue` and
       * the re-search it needs comes free. */
      if (futureEffectiveGrant(s, PYE, "roth")) continue;
      out.roth = true; out.rothText = s; break;
    }
  }
  if (/in.?plan.{0,40}(roth )?(conversion|rollover)|convert.{0,40}(to )?(a )?roth/i.test(t)) out.inPlanRoth = true;
  // "after-tax [deferral] contributions", incl. enumerations like
  // "pre-tax, Roth and after-tax deferral contributions". Veto only the
  // "Roth contributions are made on an after-tax basis" phrasing, where
  // "roth" directly modifies the after-tax words with no list separator.
  // "after-tax contributions to a Roth 401(k) option" is ROTH, not
  // voluntary after-tax — Roth money IS after-tax and auditors say so.
  // 4,149 of 8,173 flags (51%) were this phrasing before the post-window
  // veto: a Roth within reach after the phrase, with no list separator
  // ("and"/"or"/comma) in between, means after-tax feeds Roth rather than
  // standing beside it ("Roth and after-tax contributions" still counts).
  // An elective DEFERRAL made "after-tax" is a Roth deferral by definition —
  // voluntary after-tax contributions are not deferrals. The discriminator is
  // whether the SAME sentence names Roth separately: "pretax salary deferrals,
  // Roth elective deferrals and/or after-tax contributions" lists three things,
  // so its after-tax money is real, while Caterpillar's "elect to defer …
  // through pre-tax and after-tax contributions" names no Roth at all and is
  // its Roth arrangement, spelled out two sentences later as "an after-tax
  // Roth 401(k) arrangement" — too far for the neighbouring windows to see.
  const DEFERRAL_ROTH = (s) => /\bdefer\w*\b[^.]{0,90}?after[- ]tax/i.test(s) &&
    !/\broth\b/i.test(s) &&
    !/(voluntary|traditional|regular|non-?deductible|thrift|additional)/i.test(s);

  /* v224 — THE DEFINITION OF ROTH IS NOT A SECOND CONTRIBUTION TYPE. LG
   * Electronics (4,191) files "Participants may designate all or a portion of
   * their deferral contributions as Roth deferral contributions, WHICH ARE
   * after-tax contributions that are also subject to certain IRC limitations"
   * and says nothing else about after-tax money; the page printed "Voluntary
   * After-Tax: Available". `rothModifies` below looks back only 30 characters
   * from the phrase, and a relative clause puts the Roth word 38 back. So the
   * test here is the DEFINITIONAL clause itself — "Roth … , which/that are",
   * "Roth … contributions are" — ending immediately before the after-tax
   * words. A list separator ("Roth, and after-tax contributions") or a
   * sibling verb ("are also permitted to make after-tax contributions") does
   * not end that way, so neither is refused. Each arm `continue`s, so a REAL
   * after-tax sentence later in the notes still wins. 2026-12-26 integrity
   * draw; `docs/accuracy-log.md` 2026-12-27. */
  // ROTH_DEF_PRE: module scope (exported for audit-data's per-refresh count)
  for (const at of t.matchAll(/(?:voluntary |additional |employee )?after[- ]tax (?:deferral |employee |savings )?contributions?/gi)) {
    const pre = t.slice(Math.max(0, at.index - 40), at.index);
    if (ROTH_DEF_PRE.test(t.slice(Math.max(0, at.index - 140), at.index))) continue;  /* v224 */
    const rothModifies = /roth\b[^.]{0,30}$/i.test(pre) && !/(?:,|\band\b|\bor\b)\s*$/i.test(pre);
    const post = t.slice(at.index + at[0].length, at.index + at[0].length + 45);
    const ri = post.search(/\broth\b/i);
    const rothTarget = ri >= 0 && !/[.,;]|\b(?:and|or)\b/i.test(post.slice(0, ri));
    if (rothModifies || rothTarget) continue;
    // An elective DEFERRAL made "after-tax" is a Roth deferral by
    // definition — voluntary after-tax contributions are not deferrals.
    // Caterpillar's "elect to defer a portion of their eligible
    // compensation through pre-tax and after-tax contributions" is its Roth
    // arrangement, spelled out two sentences later as "an after-tax Roth
    // 401(k) arrangement", too far for the windows above to see. A sentence
    // that also says voluntary/traditional/regular/non-deductible/thrift is
    // describing the separate after-tax money and keeps the flag.
    if (DEFERRAL_ROTH(sentence(at.index))) continue;
    /* v208: THE AFTER-TAX ARMS NEEDED THE DATE TEST AND NOT THE CONVERSION.
     * All three are already `matchAll` candidate loops that `continue` past a
     * refused sentence, so the re-search the roth arm had to be rebuilt for is
     * their existing shape — the only thing missing was the question. Checked
     * rather than assumed, and the asymmetry is the finding: the roth arm was a
     * bare first-match `||` chain and these are not. */
    if (futureEffectiveGrant(sentence(at.index), PYE, "afterTax")) continue;
    out.afterTax = true; out.afterTaxText = sentence(at.index); break;
  }
  // BASIS enumerations never say "after-tax contributions": "Contributions
  // can be made on a tax-deferred (pre-tax) basis, after-tax basis or to a
  // Roth 401(k) on an after-tax basis" (Northrop Grumman). Accept when a
  // contribution verb governs the phrase and Roth doesn't directly modify it.
  if (!out.afterTax) {
    for (const m2 of t.matchAll(/after[- ]tax basis/gi)) {
      const pre = t.slice(Math.max(0, m2.index - 90), m2.index);
      const rothMod = /roth\b[^.]{0,40}$/i.test(pre) && !/(?:,|\band\b|\bor\b)\s*$/i.test(pre);
      // "on an after-tax basis as a Roth contribution" is Roth — same
      // post-window veto as the contributions branch (list separators keep
      // NG's "after-tax basis or to a Roth 401(k)" enumeration genuine)
      const post2 = t.slice(m2.index + m2[0].length, m2.index + m2[0].length + 45);
      const ri2 = post2.search(/\broth\b/i);
      const rothTarget2 = ri2 >= 0 && !/[.,;]|\b(?:and|or)\b/i.test(post2.slice(0, ri2));
      if (rothMod || rothTarget2 || !/contribut\w+[^.]{0,80}$/i.test(pre)) continue;
      if (ROTH_DEF_PRE.test(t.slice(Math.max(0, m2.index - 140), m2.index))) continue;  /* v224 */
      if (futureEffectiveGrant(sentence(m2.index), PYE, "afterTax")) continue;  /* v208 */
      out.afterTax = true; out.afterTaxText = sentence(m2.index); break;
    }
  }
  // list enumerations share ONE noun: "a combination of before-tax,
  // after-tax, and Roth contributions" (Eaton). "contributions" sits after
  // the other list items, so the branches above — which need the noun to
  // follow "after-tax" directly — never fire, and a real voluntary after-tax
  // option reads as "not stated". A separator right after "after-tax" also
  // proves Roth is a sibling item, not a modifier.
  if (!out.afterTax) {
    for (const m3 of t.matchAll(/\bafter[- ]tax\b(?=\s*(?:,|\bor\b|\band\b))[^.]{0,60}?contributions?/gi)) {
      const pre = t.slice(Math.max(0, m3.index - 80), m3.index);
      if (!/(?:before[- ]tax|pre[- ]tax|roth|combination of|may (?:make|contribute|elect)|contribute)\b/i.test(pre)) continue;
      if (ROTH_DEF_PRE.test(t.slice(Math.max(0, m3.index - 140), m3.index))) continue;  /* v224 */
      if (DEFERRAL_ROTH(sentence(m3.index))) continue;
      if (futureEffectiveGrant(sentence(m3.index), PYE, "afterTax")) continue;  /* v208 */
      out.afterTax = true; out.afterTaxText = sentence(m3.index); break;
    }
  }
  // an amendment REMOVING after-tax is an affirmative no, not a feature:
  // "amended the plan document effective June 1, 2023, to remove the
  // option for after-tax employee contributions" (AVI-SPL) shipped as
  // afterTax:true and joined the mega-backdoor chip
  if (out.afterTax &&
      /(?:remov\w+|eliminat\w+|discontinu\w+|no longer (?:permits?|allows?|offers?))[^.]{0,80}after[- ]tax|after[- ]tax[^.]{0,60}(?:was|were|has been|have been|is no longer) (?:remov|eliminat|discontinu|permitt|allow|offer)/i.test(out.afterTaxText || "")) {
    out.afterTax = false; // quote stays — it documents the removal
  }

  /* v207: the same shape as the removal veto above, and placed beside it on
   * purpose — a quote whose own clause DENIES the contribution type cannot
   * license a flag asserting it. The quote stays in both cases, because it is
   * the evidence for the withdrawal and the page's own explanation row reads
   * it. 76 plans / 175,656 readers; enumerated in
   * data/fixtures/{aftertax,roth}-negation-targets.json and gated by
   * scripts/tax-flag-gate.mjs, whose must-keep set is the 3,896 after-tax and
   * 41,172 roth flags that are CORRECT — a guard that blocks a wrong answer
   * must not discard the honest evidence. */
  if (out.afterTax && taxFlagDenialClause(out.afterTaxText, "afterTax")) out.afterTax = false;
  if (out.roth && taxFlagDenialClause(out.rothText, "roth")) out.roth = false;
  if (out.roth && rothOnlyInNonRoth(out.rothText)) out.roth = false;

  // ---- affirmative no-employer-contribution statements ----
  // "The Plan does not provide for employer contributions." (Amphenol) is
  // stronger evidence than a $0 Schedule H line — it's by design, not a
  // skipped year
  const noer = t.match(/plan does not (?:currently )?provide for (?:any )?(?:employer|company|matching)(?: matching)? contributions|no employer (?:matching )?contributions are (?:provided|permitted|made under the plan)/i);
  if (noer) { out.noEmployer = true; out.noEmployerText = sentence(noer.index); }

  // ---- frozen plans: contributions permanently discontinued ----
  const froz = t.match(/(?:plan (?:was|has been|is) (?:amended to )?(?:frozen|freeze)|amended to freeze the plan|permanently discontinu\w+[^.]{0,60}?contributions|(?:board|company|sponsor)[^.]{0,60}?(?:resolved|elected|adopted a resolution|approved a resolution)[^.]{0,40}? to terminate the plan|plan was terminated effective|prior to the plan[’']?s termination)/i);
  /* v123: the words appearing is not the claim being made.
   *
   * `frozen` renders as "the filing states contributions have been
   * discontinued". Measured over the whole full-form universe on 2026-09-10:
   * of 1,378 plans carrying it, 60 are demonstrably false in one of two
   * shapes, and both are visible in the sentence:
   *
   *   CONDITIONAL - Honeywell's "a participant will become 100 percent vested
   *   in the event the Company terminates or permanently discontinues
   *   contributions" is the boilerplate ERISA vesting clause present in
   *   nearly every plan document. It describes nothing that happened.
   *
   *   A DIFFERENT PLAN IS THE SUBJECT - Comcast's notes say "The Solar Energy
   *   World 401k plan was frozen" (a company it acquired); Leggett & Platt's
   *   say "the Hanes Retirement Plan was frozen", while HANES' OWN filing says
   *   "the Plan was frozen" and must be kept. That pair is the whole test.
   *
   * Tie the name to the VERB, not to the sentence. "the Plan was frozen, and
   * the Organization's employees became eligible to participate in the Cayuga
   * Health 401(k)" names another plan as the DESTINATION while this plan is
   * what froze; judging the sentence got 3 of 6 sampled wrong there, judging
   * the subject got 22 of 22 right.
   *
   * The predicate is shared with the display guard in scripts/lib-disclose.mjs
   * (frozenClaimOk), which shipped first because it needed no re-parse. Keep
   * them identical - do not evolve a second copy here. */
  if (froz && frozenClaimIsAboutThisPlan(sentence(froz.index), sponsorName)) {
    out.frozen = true;
    out.frozenText = sentence(froz.index);
  }

  // ---- safe harbor & true-up ----
  /* v221: WHICH safe harbor, asked of the sentences that DESCRIBE THE
   * CONTRIBUTION before the whole text. The old test was "the words `safe
   * harbor match` anywhere", and a vesting sentence names every source the
   * plan document allows: Questec (474 readers) files "amended … to REMOVE the
   * safe harbor match and add a safe harbor non-elective contribution", "the
   * Company made safe harbor non-elective contributions … equal to 7%", and a
   * vesting sentence listing "employer safe harbor matching contributions" —
   * and published "Discretionary — set year to year · safe harbor" on a match
   * that is not safe harbor at all. So: a sentence that is about VESTING or
   * about a REMOVED / PRIOR arrangement is not evidence of the current type;
   * where the contribution sentences name exactly ONE type, that type wins;
   * otherwise the old whole-text rule stands, so no plan loses a tag. */
  {
    const shSents = (t.match(/[^.]{0,240}safe[- ]?harbor[^.]{0,240}/gi) || []).filter((x) => !BOILER.test(x));
    const primary = shSents.filter((x) => !/\bvest/i.test(x)
      && !/\b(?:remov|eliminat|discontinu|replac|no longer|ceas|previously|formerly|prior to|before|until|frozen)\w*/i.test(x));
    const SH_M = /safe[- ]?harbor (?:basic |enhanced |qualified )?match/i;
    const SH_N = /safe[- ]?harbor non[- ]{0,2}elective|non[- ]{0,2}elective safe[- ]?harbor|safe[- ]?harbor nonelective|nonelective safe[- ]?harbor/i;
    const pM = primary.some((x) => SH_M.test(x) && !/non[- ]{0,2}elective safe[- ]?harbor match/i.test(x));
    const pN = primary.some((x) => SH_N.test(x));
    /* only ever CHOOSES between the two types the old rule would tag; it never
     * tags a plan the old rule left untagged (a hyphenated "safe-harbor match"
     * the old literal missed stays untagged — a widening is a separate ship) */
    const old = /safe harbor match/i.test(t) ? "match"
      : /safe harbor non.?elective|non.?elective safe harbor/i.test(t) ? "nonelective" : null;
    if (old) out.safeHarbor = pN && !pM ? "nonelective" : pM && !pN ? "match" : old;
  }
  if (/true[- ]?up/i.test(t)) out.trueUp = true;

  // ---- employer nonelective / core contribution ----
  const nec = t.match(/non.?(?:contributory|elective)[^.]{0,80}?contribution[^.]{0,60}?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i) ||
    t.match(/(?:employer|company|university|college|institution|organization|hospital|health system) (?:core|automatic|basic|retirement) contribution[^.]{0,60}?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i) ||
    t.match(/(?:university|college|institution|organization|hospital|health system|employer|company) (?:also )?contribut(?:es|ed) (?:an amount )?(?:equal to )?(\d{1,2}(?:\.\d+)?) ?(?:percent|%) of/i) ||
    t.match(/contribut\w+ (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of (?:each |eligible |annual )?(?:participant|employee)s?'? (?:eligible )?(?:compensation|pay)[^.]{0,60}?regardless of/i) ||
    // "Company contributions under the safe harbor provision are equal to
    // 3% of compensation" (Eiwa) — a safe-harbor nonelective with neither
    // "nonelective" nor "safe harbor nonelective" in the sentence
    t.match(/(?:company|employer) contributions? under the safe harbor provision (?:is|are) equal to (\d{1,2}(?:\.\d+)?) ?(?:percent|%) of/i);
  /* v224 — A RATE ABOVE 15% IS READ ONLY WHEN THE FILING SAYS IT IS A RATE OF
   * PAY. Delta's pilots' plan (17,776) files "The Company makes monthly
   * nonelective contributions equal to 17% of eligible earnings for each
   * participant" and no match; the 15% ceiling below refused it, so the card
   * said the employer formula "lives in the plan document" over a filing that
   * states it. The ceiling exists because the first arm's 140-character reach
   * can land on an unrelated percentage; the statute allows up to 25% of pay
   * (IRC 404(a)(3)), so 16–25 is admitted only where the number is followed
   * directly by "of <eligible/annual/base> compensation|earnings|pay|salary". */
  const necOfPayHigh = (m) => +m[1] <= 25 &&
    /^\s*of (?:the |each |a |their |his or her )?(?:participant['’]?s?['’]? |employee['’]?s?['’]? |eligible |annual |base |plan |such )*(?:compensation|earnings|pay|salary|wages)\b/i.test(t.slice(m.index + m[0].length, m.index + m[0].length + 80));
  // an ENUMERATED rate ("a non-elective contribution of 3, 4 or 5 percent of
  // eligible compensation", Caterpillar — the rate depends on an age +
  // service point total) must not be reported as its largest member: the
  // single-value patterns above skip to the number that sits directly before
  // "percent", which is always the last one, overstating the contribution for
  // everyone below the top band.
  const necRange = t.match(/non.?(?:contributory|elective)[^.]{0,80}?contribution[^.]{0,80}?\b(\d{1,2})(?:\s*,\s*\d{1,2})*\s*,?\s*or\s+(\d{1,2}) ?(?:percent|%)/i);
  if (necRange && +necRange[1] >= 1 && +necRange[2] <= 15 && +necRange[1] < +necRange[2]) {
    out.nec = `${+necRange[1]}%–${+necRange[2]}% of pay (rate varies per the filing)`;
    out.necText = sentence(necRange.index);
  } else if (nec && +nec[1] >= 1 && (+nec[1] <= 15 || necOfPayHigh(nec))) { out.nec = `${+nec[1]}% of pay`; out.necText = sentence(nec.index); }
  // tenure-graded nonelective tables — "Employer contributes a percentage
  // of base compensation based on the following schedule: ≤7 yrs 6% … >10
  // yrs 10%" (Colorado Academy): state the range, quote the table
  if (!out.nec) {
    const svc = t.match(/(?:employer|company|school|academy|organization|university) contribut\w+ a percentage of [^.]{0,80}?compensation based on the following schedule/i);
    if (svc) {
      const pcts = [...t.slice(svc.index, svc.index + 420).matchAll(/(\d{1,2}(?:\.\d+)?) ?%/g)].map((m) => +m[1]).filter((p) => p > 0 && p <= 25);
      if (pcts.length >= 3) {
        out.nec = `${Math.min(...pcts)}%–${Math.max(...pcts)}% of pay, rising with years of service`;
        out.necText = sentence(svc.index, 380);
      }
    }
  }
  // multiemployer/union plans: the employer contribution is an hourly rate
  // set by the CBA, not a formula — say so instead of showing nothing
  if (!out.nec && !out.match && !out.matchText) {
    const cba = t.match(/(?:contribut\w+|amounts?) [^.]{0,120}?(?:collective bargaining agreements?|rates? specified in the (?:applicable )?(?:labor|bargaining) agreements?|per hour worked)/i) ||
      t.match(/signatory employers? [^.]{0,80}?(?:make|remit) contributions?/i);
    if (cba) {
      const s = sentence(cba.index);
      // Schedule R's multiemployer TABLE mentions the CBA too — only prose counts
      if (!BOILER.test(s) && !/name of contributing employer|dollar amount contributed|date collective bargaining agreement/i.test(s)) {
        out.nec = "Set by collective bargaining agreement"; out.necText = s;
      }
    }
  }

  /* v213 — A THIRD MATCH-QUOTE FALLBACK, SELECTED BY THE MATCH WORD AND JUDGED
   * BY THE PAGE'S OWN GUARD. It FILLS A BLANK and can do nothing else.
   *
   * WHAT WAS MEASURED. Of the match-absent bucket (10,708 plans / 17.80M
   * readers, 98.5% of its readers judged), the parser-addressable part is
   * 3,783 plans / 6.37M — and the CEILING on a quote is far lower than that:
   * `matchQuoteOk(s, false)` requires a RATE IN MATCH POSITION when no formula
   * is parsed, so only 731 plans / 1.35M readers have ANY sentence a reader
   * could lawfully be shown. On 728 of those 731 the shipped selectors are the
   * gap: neither `mre` (which needs an employer noun BEFORE "match", or one of
   * six connectives after "matching contributions") nor `MF_FVERB` reaches the
   * sentence. The guards are the gap on 3 plans / 5,129 readers.
   * So the selector here is the match WORD, and every judgment is made by the
   * guard rather than by the vocabulary.
   *
   * WHY IT IS ADDITIVE BY CONSTRUCTION, which is the whole safety argument.
   * `!out.match && !out.matchText && !out.matchMisread` — so the two shipped
   * loops, the formula arms, the discretionary labels and v210's `discW` all
   * keep priority and NO published quote can change. *Adding a writer to a
   * first-wins chain re-orders it*, and this one is appended rather than
   * inserted.
   * AND IT IS PLACED HERE, AFTER THE CBA ARM, RATHER THAN BESIDE ITS SIBLINGS,
   * because the write set has to be closed under what READS `matchText`:
   * (named rather than numbered, because a line number in a comment goes stale
   * the next time anything above it moves):
   *   the "(none made for plan year N)" append       — needs out.match
   *   the v199/v200 `misread` gate                   — needs out.match
   *   the DECLARED-RATE relabel, which READS matchText and WRITES out.match —
   *     needs out.match, AND runs before this point
   *   hireSplitLabel("match")                        — needs out.match
   *   the CBA arm `out.nec = "Set by collective bargaining agreement"`, gated
   *     on `!out.matchText` — the one reader this arm could SUPPRESS, which is
   *     why it is placed after it. Measured: 0 plans in this arm's population
   *     take their NEC from it today, so the ordering costs nothing and closes
   *     the exposure by construction rather than by that measurement.
   *   app.js's safe-harbor vesting line, suppressed when matchText
   *                mentions QACA. Measured: 4 plans reach it and all four have
   *                `out.vesting` set, so that branch (`!ff.vesting &&
   *                !vestingQuote`) is unreachable on every one.
   *   audit-data.mjs's FORM_QUESTION check — a quote carrying FORM-QUESTION text is a HIGH finding.
   *                Measured ZERO over the whole population.
   * `out.match` is falsy here on every path that reaches this arm and nothing
   * after it writes `out.match`, so no plan can gain or change a match LABEL.
   *
   * AND TWO READERS LIVE IN `fetch-4i.mjs`, WHICH IS WHERE THIS ENUMERATION
   * FIRST STOPPED SHORT — neither the differential nor the gate can see them,
   * because BOTH observe `extractPlanFeatures` and this is the PIPELINE around
   * it. *A write set closed under what READS it has to include the readers in
   * other files.* Both are measured over the arm's own 689 acks:
   *   `notesMissing` (the OCR TRIGGER): a base `matchText` makes it false, so a
   *                plan whose parse is confident and has no image-table pages
   *                loses OCR's only trigger. 629 of 689 already had a vesting
   *                key, so nothing changes for them; 59 FLIP, 55 of those
   *                confident. Cost on today's store is ZERO because **0 of the
   *                59 carry `ocr: 1`** — no stored entry owes anything to OCR.
   *                The standing cost is named rather than hidden: those 55 stop
   *                attempting OCR, so a future `OCR_VERSION` bump cannot reach
   *                them.
   *   `FEATURE_GROUPS` / `mergeFeatures`: `["match", "matchText"]` is ONE
   *                group, skipped when `g.some(k => k in base)`, so a base
   *                `matchText` CLOSES it and an OCR-supplied match is no longer
   *                merged — *adding a writer to a first-wins chain re-orders
   *                it*, met in a second chain in a second file. Nothing can be
   *                displaced: **0 of the 688 resolved entries were parsed from
   *                OCR-combined text**, and all 688 are match-absent, so there
   *                is no OCR formula and no OCR quote to lose.
   *
   * THE REFUSALS ARE EARNED BY READING, never by screening for the absence of
   * the good case — see `MQ3_REFUSE` and the accuracy log for 2026-11-24. */
  if (!out.match && !out.matchText && !out.matchMisread) {
    const welds = matchWeldPhrases(text);
    const mq3 = /\bmatch(?:es|ed|ing)?\b/gi;
    let q3;
    while ((q3 = mq3.exec(t))) {
      const s = sentence(q3.index);
      if (BOILER.test(s)) continue;
      if (!matchQuoteOk(s, false)) continue;
      if (MQ3_REFUSE.some(([, f]) => f(s))) continue;
      if (crossesWeldPhrase(s, welds)) continue;
      out.matchText = s; break;
    }
  }

  // ---- auto-escalation ----
  const esc = t.match(/(?:automatic(?:ally)? increas\w+|escalat\w+)[^.]{0,120}?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)[^.]{0,80}?(?:maximum|up to|cap|not to exceed)[^.]{0,40}?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
  const esc2 = esc || t.match(/annual(?:ly)? [^.]{0,40}?automatic(?:ally)? increas\w+|automatic escalation/i);
  if (esc2) {
    out.autoEscalate = esc ? `+${+esc[1]}%/year up to ${+esc[2]}%` : true;
    out.autoEscalateText = sentence(esc2.index);
  }

  // ---- eligibility ----
  // window excludes % — a match/vesting TABLE ("First 4% of eligible
  // compensation 100 % ... less than 5 years of service") once bridged
  // "eligible" to an unrelated service count (Northrop Grumman); cohort
  // qualifiers like "less than N years" are never eligibility rules
  // A sentence scoped to ONE money source states that source's rule, not the
  // plan's. R.H. White shipped "Upon hire / immediate" from "For purposes of
  // prevailing wage contributions, employees are eligible upon hire" while
  // the plan's actual rule — "who have completed one month of service" — sat
  // in the sentence before it, and BEHIND the word "eligible" where a
  // forward-only scan could never see it.
  // The veto must name a NON-DEFERRAL source. A bare "for purposes of" also
  // trails legitimate rules — KeyCorp is "eligible to participate … as of
  // their first day of employment … for purposes of making pre-tax
  // contributions, Roth contributions" — and vetoing on the phrase alone
  // threw that plan's real eligibility away.
  const SCOPED_ELIG = /prevailing wage|davis[- ]bacon|qualified non-?elective|\bQNEC\b|(?:for purposes of|with respect to) (?:the )?(?:matching|profit[- ]sharing|discretionary|non-?elective|employer) contributions?/i;
  // a rule the filing has already REPLACED is not this plan's rule:
  // "Prior to January 1, 2024, employees … were eligible after completing
  // three calendar months … If this requirement was not met, the employee
  // WOULD HAVE BECOME eligible after completing 12 months and 1,000 hours"
  // (Swinerton) sits one sentence before the rule now in force
  const SUPERSEDED_ELIG = /\bprior to (?:january|february|march|april|may|june|july|august|september|october|november|december|\d)|would have become|were eligible to participate/i;
  // "1,000 hours" lost its leading digits to a bare \d{1,4} and shipped as
  // "000 hours of service"; "three consecutive calendar months" puts
  // adjectives between the number and its unit
  const ENUM = String.raw`\d{1,3}(?:,\d{3})+|\d{1,4}|one|two|three|four|five|six|nine|twelve`;
  const EUNIT = String.raw`(?:consecutive |calendar |full |complete |continuous )*(days?|months?|years?|hours?)`;
  const eligRe = new RegExp(String.raw`eligib\w+[^.%]{0,140}?(?:(?<!(?:less|more|fewer) than )(${ENUM}) ?${EUNIT} of (?:service|employment|continuous)|(?:upon|on) (?:their )?(?:date of )?(?:hire|employment)|first day of (?:employment|the month)|immediately)`, "gi");
  // "…who have completed one month of service" is a plan-wide eligibility
  // idiom on its own; the sponsor list before it is full of "Inc." periods,
  // so no sentence-bounded window can reach back to "The Plan covers".
  // …but "Eligible participants who have completed two years of service … may
  // request an additional withdrawal" is a DISTRIBUTION rule wearing the same
  // words. The idiom only states plan entry inside a coverage clause, and the
  // clause head can sit a few hundred characters back behind a sponsor list
  // ("…LaFleur Electrical Co. (referred to collectively as the Company) who
  // have completed one month of service"), so the context window is wider
  // than a sentence.
  const COVERS = /\b(?:plan covers|covers all|covering|eligible to participate|participate in the plan|becomes? (?:a )?participants?|entry into the plan|eligible employees)\b/i;
  const NOT_ENTRY = /withdraw|hardship|\bloans?\b|distribution|in-?service|rollover|request/i;
  let elig = null;
  // Eligibility to RECEIVE a contribution is not eligibility to JOIN: "who
  // have completed one year of service … are eligible for Employer
  // nonelective contributions" and "…eligible to receive allocations of
  // employer matching contributions" are money-source rules, and one of them
  // displaced a correct "immediately upon the start of employment". Same
  // defect class as the prevailing-wage sentence this release started with.
  const FOR_MONEY = /eligible (?:for|to receive)[^.]{0,80}?(?:matching|non-?elective|profit[- ]sharing|discretionary|employer)\b[^.]{0,20}?contribution|eligible for the employer\b/i;
  // rules written for one workforce slice are carve-outs, not the plan rule
  const SUBGROUP = /\b(?:temporary|part[- ]time|seasonal|per[- ]diem|intern|union|collectively bargained)\b[^.]{0,40}?employees?/i;
  for (const m of t.matchAll(new RegExp(String.raw`who (?:have |has )?complet\w+ (${ENUM}) ?${EUNIT} of (?:service|employment)`, "gi"))) {
    const ctx = t.slice(Math.max(0, m.index - 400), m.index);
    if (!COVERS.test(ctx) || NOT_ENTRY.test(t.slice(Math.max(0, m.index - 250), m.index))) continue;
    if (SCOPED_ELIG.test(sentence(m.index))) continue;
    if (FOR_MONEY.test(t.slice(m.index, m.index + 220))) continue;
    // the money type can also lead: "The Company will provide a matching
    // contribution for participants who have completed one year of service"
    if (/(?:matching|non-?elective|profit[- ]sharing|discretionary) contributions?\b/i.test(t.slice(Math.max(0, m.index - 130), m.index))) continue;
    if (SUBGROUP.test(t.slice(Math.max(0, m.index - 160), m.index))) continue;
    elig = m; break;
  }
  // an EXCLUSION list states who the plan keeps out, and the carve-outs it
  // writes for them are not the plan's entry rule. Meta's notes enumerate ten
  // excluded classes, one of which carries the SECURE long-term part-time
  // rule ("interns or co-op employees, unless they have reached … age 21 and
  // have completed at least 500 hours of service during each of three
  // consecutive 12-month periods"). Read as plan entry that becomes
  // "500 hours of service" for a plan whose actual rule is entry on hire.
  const EXCLUDED = /\b(?:are|is) not eligible to participate|following (?:employees|classes|individuals)[^.]{0,60}?(?:are|is) (?:not|excluded)|excluded from participation/i;
  if (!elig) {
    for (const m of t.matchAll(eligRe)) {
      if (SCOPED_ELIG.test(sentence(m.index)) || SUPERSEDED_ELIG.test(sentence(m.index))) continue;
      // Scoped to the matched SENTENCE, deliberately. I first imported the
      // primary path's NOT_ENTRY/FOR_MONEY/SUBGROUP vetoes here and tested
      // EXCLUDED over a 700-char lookback: that dropped 87 values in the
      // 822-filing corpus, most of them correct — "Full-time and part-time
      // employees … are eligible to participate upon hire" is a plan-wide
      // rule that SUBGROUP reads as a carve-out, and a lookback window
      // catches any filing that merely lists exclusions somewhere nearby.
      // Those vetoes were tuned for the "who completed N units" shape and
      // misfire on this one.
      if (EXCLUDED.test(sentence(m.index))) continue;
      // NOT_ENTRY is the one import that survives review: a rollover, loan or
      // withdrawal rule is never a plan-entry rule, whatever shape it takes
      // ("Employee Rollovers — Employees are eligible to invest amounts from
      // prior eligible employer plans … upon employment" read as entry)
      if (NOT_ENTRY.test(sentence(m.index))) continue;
      elig = m; break;
    }
  }
  if (elig) {
    // "completing six months of service" (Simmons Foods) — spelled-out counts
    const W = { one: 1, two: 2, three: 3, six: 6, nine: 9, twelve: 12 };
    const n = elig[1]
      ? (W[elig[1].toLowerCase()] || (+elig[1].replace(/,/g, "")).toLocaleString("en-US"))
      : null;
    out.eligibility = n ? `${n} ${elig[2]} of service` : "Upon hire / immediate";
    out.eligibilityText = sentence(elig.index);
  }

  // ---- participant loans ----
  const loan = t.match(/participants? may (?:borrow|obtain (?:a )?loans?)|loans? (?:are|is) (?:permitted|available|allowed)|loan provision/i);
  if (loan) { out.loans = true; out.loansText = sentence(loan.index); }

  // ---- brokerage window brand ----
  const brand = t.match(/brokerage ?link/i) ? "Fidelity BrokerageLink"
    : t.match(/personal choice retirement|pcra/i) ? "Schwab PCRA"
    : t.match(/td ameritrade self.?directed/i) ? "TD Ameritrade SDBA" : null;
  if (brand) out.sdbaBrand = brand;

  // ---- named investment menu ----
  // Master-trust plans whose per-fund schedule isn't public still NAME their
  // options in the notes as "Fund Name — description" paragraphs under an
  // "Investment Options/Funds" heading (Northrop: "U.S. Equity Fund — The
  // U.S. Equity Fund primarily consists of..."). Names only, no values.
  const menuHead = t.match(/investment (?:options|funds|programs|line ?up)\b/i);
  if (menuHead) {
    const win = t.slice(menuHead.index, menuHead.index + 9000);
    const menu = [];
    const nameRe = /([A-Z][\w .,&/()'’-]{1,60}?(?:Funds?|Portfolios?|Accounts?|Pools?)) ?[—–] ?(?=["“A-Z(])/g;
    let nm;
    while ((nm = nameRe.exec(win)) && menu.length < 40) {
      // drop any earlier sentence the lazy match dragged in ("...common
      // stock. Balanced Fund" → "Balanced Fund"); lowercase-before-period
      // marks a sentence end, unlike abbreviations ("U.S. Equity Fund")
      const n = nm[1].split(/(?<=[a-z]{2})[.;:] /).pop()
        .replace(/^(?:The|A|An|Each|These|Certain) /, "").trim();
      // generic asset-class rows aren't menu entries
      if (/^(?:mutual|collective|common|pooled|master|trust|investment|the|other|various)\b/i.test(n)) continue;
      if (n.length >= 6 && !menu.includes(n)) menu.push(n);
    }
    if (menu.length >= 3) out.menu = menu;
  }

  // ---- employer-directed (nonparticipant-directed) holdings ----
  // The 4i schedule lists everything the trust owns, including money the
  // EMPLOYER directs. Company stock contributed to an ESOP component is not a
  // menu choice a participant can make, yet it renders in the holdings table
  // with a "% of holdings" share exactly like a fund — Swinerton's company
  // stock is $410,158,397, 49.8% of the filed table, and the filing's own
  // statements separate it from the $413,980,459 participants direct.
  // Report it ONLY where the filing says so, quoted. The phrase also appears
  // in contexts that say nothing about employer-directed holdings —
  // forfeiture suspense accounts, money markets that exist to pay plan
  // expenses, wrap-contract "non-participant directed withdrawal" clauses,
  // "Historical cost is disclosed only for nonparticipant-directed
  // investments" footnotes, section headings glued to unrelated QDIA text
  // (GSK), and flat negations ("There are no non-participant directed
  // investments") — so the sentence must tie the phrase to employer stock or
  // an ESOP, and a 4i/financial-statement TABLE row never qualifies as prose.
  const NPD = /non-? ?participant[- ]directed/i;
  const npdAll = [...t.matchAll(/non-? ?participant[- ]directed/gi)];
  for (const m of npdAll) {
    const s = sentence(m.index);
    if (!/\bstock\b|\bESOP\b/i.test(s)) continue;
    // negations
    if (/\b(?:there (?:are|were|is|was)|had) no\b[^.]{0,40}?non-? ?participant/i.test(s)) continue;
    // wrap/GIC contract boilerplate: the phrase qualifies a WITHDRAWAL, not a holding
    if (/non-? ?participant[- ]directed (?:withdrawal|transfer|loan|event)/i.test(s)) continue;
    // Table rows must be judged on the RAW text around the phrase, not on the
    // quote: sentence() caps at ~300 chars, so a 4i row's dollar columns fall
    // off the end of the string and the row passes as prose (Vertex's
    // statement line and Lennar's 4i row both did). The forward window stays
    // short so a real intro sentence that merely PRECEDES a table survives.
    const raw = t.slice(Math.max(0, m.index - 250), m.index + 150);
    if ((raw.match(/\$/g) || []).length >= 2 || (raw.match(/\b\d{1,3}(?:,\d{3}){2,}\b/g) || []).length >= 2) continue;
    if (/Description of Investment|Identity of Issue|Party Par or Maturity|\(a\)\s*\(b\)|\(c\)\s*\(d\)/i.test(raw)) continue;
    // cost footnotes carry no plan fact
    if (/^\W*(?:\*+\s*)?(?:historical )?cost(?:s)? (?:is|are|of)\b/i.test(s)) continue;
    // v64, from reviewing all 133 quotes the first version shipped: a quote
    // has to READ as a sentence. ESOP filings print a two-column statement
    // whose header stacks the column labels ("Participant Nonparticipant
    // Directed Directed Allocated Unallocated Total"), and a match inside a
    // table leaves sentence() opening mid-word with its "…" truncation
    // marker, dragging in fund rows and share counts. 16 of 133 shipped
    // quotes were one of those two shapes. Skipping the candidate (rather
    // than the filing) lets a later occurrence — usually the real Note —
    // supply the quote instead.
    if (/^…/.test(s)) continue;
    // A lead sentence often runs straight into the statement it introduces.
    // Cut the table off and judge what's left — trimming AFTER the shape
    // guards threw away two correct lead sentences whose only sin was the
    // column header glued to their tail.
    const q = s
      .replace(/(:)\s+(?=(?:As of |For the |20\d\d\b|\$|Net [Aa]ssets\b)).*$/, "$1")
      .replace(/\s+(?=\bDirected\s+Directed\b|\b(?:Non-?)?Participant\s+(?:Non-?)?Participant\b|\bAllocated\s+Unallocated\b|\bStatements? of (?:Changes in )?Net Assets\b).*$/i, "")
      .replace(/\s*[-–—_]{6,}.*$/, "") // the rule line a table draws under its heading
      .trim();
    // The header signature is a REPEATED column label — "Participant
    // Nonparticipant / Directed Directed", "Allocated Unallocated". Matching
    // "participant directed" instead would reject the phrase this whole
    // reader exists to find: the first cut of this guard threw out 65 of 133
    // quotes, including Skyworks' correct one.
    if (/\bDirected\s+Directed\b|\b(?:Non-?)?Participant\s+(?:Non-?)?Participant\b|\bAllocated\s+Unallocated\b/i.test(q)) continue;
    if (/Statements? of (?:Changes in )?Net Assets/i.test(q)) continue;
    // an ALL-CAPS statement heading carries almost no lowercase words
    if ((q.match(/\b[a-z]{3,}\b/g) || []).length < 4) continue;
    // the trim must not have eaten the phrase the quote exists to show
    if (!NPD.test(q)) continue;
    out.nonPartDirected = true;
    out.nonPartDirectedText = q;
    break;
  }
  // A plan can lock the employer's stock contribution and still let
  // participants move it ("participants may diversify the company common
  // stock allocated to their account", Skyworks; NextEra says so in a
  // separate sentence). Quoting only the lock would overstate it, so carry
  // the counter-statement when the filing makes one.
  if (out.nonPartDirected) {
    const dv = t.match(/(?:participants?|employees?)[^.]{0,80}?(?:may|can|are (?:permitted|able|allowed) to|have the option to) (?:elect to )?(?:diversify|reinvest|transfer|redirect|move|reallocate)[^.]{0,160}?\./i);
    if (dv && (NPD.test(dv[0]) || /\bstock\b/i.test(dv[0]))) {
      // anchor the quote at the sentence START — the diversify verb can sit
      // late in a long sentence, and sentence() trims leading context around
      // a far-in match, which opened Regeneron's quote mid-clause
      const head = t.lastIndexOf(". ", dv.index);
      const q = sentence(head === -1 ? dv.index : head + 2);
      // Skyworks states the lock and the escape in ONE sentence — don't
      // print the same quote twice
      if (q && q !== out.nonPartDirectedText && !out.nonPartDirectedText.includes(q.slice(0, 60))) out.nonPartDirectedDiversify = q;
    }
  }

  // ---- automatic enrollment ----
  /* v223: THE ESCALATION STEP AND ITS CAP ARE NOT THE DEFAULT (FedEx, 2026-12-25
   * integrity draw). The first percentage after the head was taken whatever it
   * measured, so FedEx RSP II published "1% default deferral" over "the
   * qualified deferral percentage will be 6% during the first year of automatic
   * enrollment and will increase automatically by 1% each year until it
   * reaches 10%". Unchanged wherever the first percentage is not an increment
   * or a ceiling; where it is, the next one in the window that is neither is
   * taken, then one EARLIER in the same sentence (FedEx states the default
   * before the head), and otherwise no percentage at all — `true`, the label
   * without a figure, which is honest where a wrong figure is not. */
  const AE_HEAD = /automatic(?:ally)? enroll(?:ed|ment|s)?/gi;
  const AE_PCT = /(?<![\d.])(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/gi;
  const aeOk = (s, i) => !AE_NOT_DEFAULT.test(s.slice(Math.max(0, i - 40), i));
  let ae = null, ae2 = null;
  for (const h of t.matchAll(AE_HEAD)) {
    const from = h.index + h[0].length;
    const win = t.slice(from, from + 100 + 8).match(/^[^.]{0,100}?(\d{1,2}(?:\.\d+)?) ?(?:percent|%)/i);
    if (!win) continue;                       // the original's lazy match moves to the next head
    ae2 = h;
    const seg = t.slice(from, from + win[0].length + 200).split(/\.(?!\d)/)[0];
    const cands = [...seg.matchAll(AE_PCT)];
    const okAfter = cands.find((m) => aeOk(seg, m.index));
    if (okAfter) { ae = okAfter; break; }
    const sStart = Math.max(t.lastIndexOf(". ", h.index) + 1, 0);
    const pre = t.slice(sStart, h.index);
    const okBefore = [...pre.matchAll(AE_PCT)].find((m) => aeOk(pre, m.index));
    if (okBefore) ae = okBefore;
    break;
  }
  if (!ae2) ae2 = t.match(/automatic(?:ally)? enroll(?:ed|ment|s)?/i);
  if (ae2) {
    out.autoEnroll = ae ? `${+ae[1]}% default deferral` : true;
    out.autoEnrollText = sentence(ae2.index);
  }

  // v219: a recordkeeper change the notes state (see extractRkChange). Only
  // attached beside other features: a features object holding nothing else
  // would flip every "Source: audit notes" label on the page for no plan fact.
  if (Object.keys(out).length) {
    const rkc = extractRkChange(text);
    if (rkc) out.rkChange = rkc;
  }

  return Object.keys(out).length ? out : null;
}

/* Boot-time index bitmask for a shard entry — the app filters the whole
 * universe on these without fetching shards: 1 lineup, 2 brokerage window,
 * 4 has features, 8 mega backdoor, 16 immediate vesting, 32 after-tax, 64 Roth. */
export function indexFlags(e) {
  const hasLineup = e.confident && e.funds && e.funds.length ? 1 : 0;
  let f = hasLineup | (hasLineup && e.sdba ? 2 : 0);
  const ff = e.features;
  if (ff) {
    f |= 4;
    if (ff.afterTax) f |= 32;
    if (ff.roth) f |= 64;
    if (ff.afterTax && (ff.inPlanRoth || /in.?plan.{0,30}(roth )?(conversion|rollover)/i.test((ff.rothText || "") + " " + (ff.afterTaxText || "")))) f |= 8;
    if (ff.vesting === "Immediate") f |= 16;
    if (ff.sdbaBrand) f |= 2;
    // match-type facet bits: 128 stated formula, 256 discretionary,
    // 512 affirmatively none/frozen, 1024 safe harbor per audited notes
    if (ff.match) f |= /^Discretionary/.test(ff.match) ? 256 : 128;
    if (ff.noEmployer || ff.frozen) f |= 512;
    if (ff.safeHarbor) f |= 1024;
  }
  if (e.sdba) f |= 2;
  return f;
}
