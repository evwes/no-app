#!/usr/bin/env node
/* wampo parser gate — REQUIRED green before any pipeline run parses the
 * universe. Ten live specimens cover the failure classes that produced
 * real regressions (see docs/accuracy-log.md 2026-08-04): a fund menu
 * with a wrapped subtotal, a form-only filing that must fall through to
 * OCR, a tiny class-aggregate statement, a trustee class summary, a
 * footnote-lettered schedule, and four byte-match lineups.
 *
 * When a parser change INTENTIONALLY moves a specimen, update its
 * expectation in the same commit — that is the review moment the gate
 * exists to force. Run locally: node scripts/parser-gate.mjs */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parse4i, extractPlanFeatures, frozenClaimIsAboutThisPlan } from "./lib-4i.mjs";

/* FEATURE specimens (added 2026-08-25). Until now the gate protected only
 * lineup parsing: a vesting or match regression could not be seen until the
 * audit ran at the END of a 75-minute re-parse. These seven filings were read
 * by hand against their notes while building v81's vesting work, and they
 * pin the two things that are easy to get backwards — the phrasings that DO
 * state a schedule, and the ones that must state NOTHING because the sentence
 * covers only part of the money.
 * `vesting: null` means "must not claim a schedule" and is as load-bearing as
 * any positive expectation: three of these filings say "immediately vested"
 * in a sentence that does not cover the employer money, and reading them as
 * Immediate tells the user the opposite of the truth. */
const FEATURE_SPECIMENS = [
  /* v124: the QUALIFIED-ROTH class, and the first POSITIVE feature specimen
   * here. R.J. Kielty Plumbing (owner-sent) writes the ordinary sentence
   * "…may contribute up to 100% of their plan compensation on a pre-tax or
   * AFTER-TAX ROTH basis", and it scored as no Roth at all because the
   * pre-tax-first alternative demanded `roth` immediately after the
   * separator. The page then told 204 participants "Roth — Not stated in the
   * audited notes" about a filing that states it in the word.
   * The rest of this table forbids over-claiming; nothing in it could catch an
   * under-claim, which is how a false "not stated" survives. Keep the positive
   * assertion. */
  ["R.J. Kielty ('pre-tax or after-tax Roth basis')", "20251014215017NAL0004971296001",
    { roth: true }],
  ["Novus (universal 'all contributions')", "20260722074735NAL0014440048001",
    { vesting: "Immediate" }],
  ["Safe-harbor possessive ('the Company's safe harbor contributions')",
    "20251015123436NAL0002414595001", { vesting: "Immediate" }],
  // v221 moved this from a bare "Graded schedule": its notes say the BANK'S
  // SAFE HARBOR money is immediately vested and the table is for the Bank's
  // DISCRETIONARY PROFIT SHARING contributions — both rules, each scoped (read)
  ["Bank of Utica (colon-introduced graded TABLE)", "20240826174823NAL0009941537001",
    { vesting: "Immediate (Bank’s safe harbor contributions); graded schedule (Bank’s discretionary profit sharing contributions)" }],
  ["'increasing by 25% per additional year'", "20251103113117NAL0009671920001",
    { vesting: "Graded schedule" }],
  // the three that must stay silent
  ["Remainder graded ('vesting in the remainder … years of credited service')",
    "20251015102315NAL0005785280001", { vesting: null }],
  ["Union cohort vests over three years", "20251006094618NAL0008580162001",
    { vesting: null }],
  ["Carve-out ('except for … Company Non-Matching contributions')",
    "20260714155753NAL0002191952001", { vesting: null }],
  /* OPEN QUESTION, pinned so it cannot drift unnoticed. This filing states
   * TWO real schedules: "100% fully vested after five years of credited
   * service in the Company's discretionary nonelective and prior matching
   * contributions (20% per completed year)" AND "100% vested after 2 years
   * of credited service in safe harbor matching contributions". v80 read the
   * cliff; v81's "per completed year" fix makes the graded sentence match
   * first and it wins on document order. Both labels are true of different
   * money, and the verbatim quote ships with either, so no guard was added —
   * adding an untested one is the mistake this cycle already made once. If a
   * later change decides the ACTIVE match should win, this expectation moves
   * to "2-year cliff" and that is the review moment. */
  // v88 moved this from "Graded schedule" to "5-year graded schedule": the
  // filing states the horizon ("100% fully vested after five years") as well as
  // the shape ("20% per completed year"), and the label now carries both. Which
  // of the two schedules wins is still the open question above — unchanged.
  ["Two schedules, graded wins on document order", "20250716082243NAL0004508352001",
    { vesting: "5-year graded schedule" }],
  /* v82 quote hygiene: no schedule AND no quote. This filing's only sentence
   * mentioning employer money and "vested" is its loan note — "The Plan has a
   * loan feature under which active participants may borrow up to 50% of the
   * current value of…" — which shipped as the plan's vesting disclosure.
   * `quote: null` is what makes this specimen protective: a change that
   * restores the quote passes the vesting check and fails here. */
  ["Loan note shown as the vesting quote", "20251205083856NAL0003062993001",
    { vesting: null, quote: null }],
  /* v91 cross-cohort tier splice. The first filing states a non-union match
   * ("100% of the first 6% of compensation contributed to the Plan.") and then
   * a SEPARATE union formula ("Union employees are eligible for a match equal
   * to 100% of the first 3% …, plus 50% of the next 2% …, plus 20% of the next
   * 1%"). Chaining the union tiers onto the non-union head shipped a formula
   * no participant receives. The second filing is the shape that must keep
   * chaining — one formula, two sentences, same population ("The Company will
   * also contribute 50% of the next 2%"). Both directions are asserted because
   * a guard wide enough to fix the first will silently eat the second. */
  ["Union tiers must not chain onto the non-union head", "20251014104315NAL0001234147001",
    { match: "100% of the first 6% of pay" }],
  /* v95: four ways of stating a vesting period that the reader did not know,
   * every one of them found on a plan with tens of thousands of participants
   * showing no vesting answer at all. Each specimen pins one phrasing. */
  ["Ford: bare verb, hire-date anchor ('vest three years after the original date of hire')",
    "20251009165049NAL0016131874001", { vesting: "3-year cliff" }],
  ["American: 'employed for two years before becoming 100% vested'",
    "20251013090518NAL0001566176001", { vesting: "2-year cliff" }],
  ["J&J: hyphenated 'completed a three-year period of service'",
    "20251015120755NAL0006024272001", { vesting: "3-year cliff (varies by hire date per the filing)" }],
  ["Fidelity: filed table under a TWO-LINE column header",
    "20251010153157NAL0004375043001", { vesting: "Graded schedule" }],
  /* v96: a table the filing had already replaced. This plan shipped as
   * "Graded schedule" and vests IMMEDIATELY — its 20/40/60/80/100 table is
   * introduced as the schedule "through the year ended December 31, 2023",
   * and the note then states that "Effective January 1, 2024, matching
   * contributions and non-elective Employer contributions are 100 percent
   * vested at all times." Every table reader read the table; none read the
   * sentence retiring it. The five specimens below it are genuine graded
   * schedules that must NOT flip — one of them carries an unrelated
   * "Effective January 1, 2023" clause about catch-up contributions, which is
   * exactly the decoy a looser rule would trip on. */
  ["v96: schedule superseded by a dated full-vesting clause",
    "20251006163156NAL0004018177001", { vesting: "Immediate" }],
  // v221: still the genuine graded table, now SCOPED — "immediately vested in
  // … safe harbor matching employer contributions" and the table covers "the
  // Company matching and nonelective contributions" (read 2026-12-25)
  ["v96 control: genuine 6-year graded with an immediate safe-harbor carve-out",
    "20251009074251NAL0006626929001", { vesting: "Immediate (safe harbor matching employer contributions); graded schedule (Company matching and nonelective contributions)" }],
  ["v96 control: genuine graded, unrelated 'Effective January 1, 2023' catch-up clause",
    "20251003165214NAL0003875602001", { vesting: "Graded schedule" }],
  ["v96 control: XPO 'vest after two years of service'",
    "20251009141940NAL0015760994001", { vesting: "2-year cliff" }],
  /* v97: the replacement must cover the money that carries the schedule.
   * Caught by the label diff on run #188, BEFORE it was mirrored. This plan's
   * 2026 amendment freed only the NONELECTIVE discretionary money while the
   * discretionary MATCH kept its three-year cliff, and v96 called the whole
   * plan "Immediate" — telling a participant their match was theirs today
   * when it was not. It must stay a cliff. */
  ["v97: partial replacement — only one money type was freed",
    "20260707164235NAL0032859234001", { vesting: "3-year cliff" }],
  /* …and the genuine case v97 must NOT break: the three-year rule here is
   * confined to "plan years prior to January 1, 2010" while every ongoing
   * money type vests immediately, so Immediate is the plan's actual rule. */
  ["v97: schedule confined to a retired pre-2010 cohort",
    "20250923152523NAL0006535681001", { vesting: "Immediate" }],
  ["Same-population continuation still chains", "20251219112023NAL0003370419001",
    { match: "100% of the first 3% of pay + 50% of the next 2%" }],
  /* v205 — MATCH AS A FINITE VERB. Costco is the largest plan in the whole
   * "attachment read, no match statement found" class (279,798 readers) and
   * states its formula plainly: "The Company matches the lesser of 50% of each
   * employee's deferral contribution or $500 per year." Wabtec puts the verb
   * behind a modal and caps it with a phrase the chain did not accept: "the
   * Company will match 100% of the participant's pre-tax, Roth and/or
   * after-tax contributions to the Plan up to a total of 3% of eligible
   * compensation." Pinnacle Bank states a cap and NO rate, so the honest
   * answer is the sentence and not a fabricated rate. */
  ["v205: Costco, 'matches the lesser of 50% … or $500 per year'",
    "20260723165543NAL0014354289001", { match: "50% of contributions, capped at $500 per year" }],
  ["v205: Wabtec, modal verb + 'up to a total of 3%'",
    "20260904022209NAL0014089154001", { match: "100% of the first 3% of pay" }],
  ["v205: Pinnacle Bank, a cap with no rate — quote, never a formula",
    "20260727133425NAL0028212930001", { match: null, quote: true }],
  /* …AND THE TWO COUNTER-SPECIMENS, WHICH ARE WHY THE VERB TEST IS GRAMMATICAL
   * RATHER THAN LEXICAL. Both were quoted under the match heading by the first
   * version of this arm, and v204 is on this record for adding the positive
   * specimen and not the negative one. Mid-South's hit is the Statement of
   * Changes line caption "Employer Match 4,230,299"; TriNet's is a
   * PARTICIPATING EMPLOYER whose name is "COLLEGE MATCH" (219,334 readers),
   * plus a vesting sentence about voluntary contributions, which are vested by
   * law and are not an employer match at all. */
  ["v205 control: a Statement of Changes line caption is not a match statement",
    "20251014200056NAL0001789283001", { match: null, quote: null }],
  /* THIS EXPECTATION MOVED AT v210, AND THE MOVE IS THE REVIEW MOMENT THIS GATE
   * EXISTS TO FORCE. v205 pinned TriNet HR III as publishing NOTHING, on the
   * strength of the two hits its own arm would find — the participating
   * employer named "COLLEGE MATCH" and a vesting sentence about voluntary
   * contributions. Reading the filing for v210 found a THIRD sentence v205's
   * note never mentions, in the plan-description note itself:
   *   "The Employers may, at their discretion, elect to match up to 100% of
   *    their employees' contributions."
   * That is an affirmative statement that the match is discretionary, so
   * `{match: null}` was a claim about this FILING that only ever had evidence
   * about one ARM. *Scope a pin by the arm it is a pin for* — the v205
   * assertion that survives is the predicate-level one, and it is already
   * pinned by name in `scripts/match-formula-test.mjs`'s FV_SILENT list
   * (`MF_FVERB` must stay silent on both the employer name and the vesting
   * sentence). This row now pins the v210 answer and still fails the moment
   * the verb arm starts quoting "COLLEGE MATCH", because that hit would make
   * the quote a Schedule of Participating Employers row rather than this
   * sentence.
   *
   * WHAT IS DELIBERATELY NOT CLAIMED, and is in the accuracy log as an open
   * question: this is a PEO, and the same note offers employers "an option …
   * to adopt a safe harbor plan design whereby a mandatory matching or
   * nonelective contribution is made". So the plan's match is discretionary
   * for some adopting employers and mandatory for others, and
   * "Discretionary — set year to year" is true of the sentence quoted beside
   * it rather than complete over every worksite employer. The quote says
   * "The Employers", which is what lets a reader see that. */
  ["v210 (was v205 {match:null}): TriNet HR III — \"at their discretion, ELECT to match up to 100%\"",
    "20261015114803NAL0007909523001", { match: "Discretionary — set year to year", quote: true }],
  /* v211 — THE WHOLE ACCOUNT IS NOT "ALL CONTRIBUTIONS". The employer-scope
   * gate's arms all key on a money NOUN, so a filer who says the PARTICIPANT'S
   * ACCOUNT is fully vested satisfied none of them and published nothing at all
   * — not a label, not even a quote, because that gate's `continue` runs ahead
   * of every quote fallback in the loop. Six positives, and every one FAILS
   * `IMMED` on its own: `IMMED` wants its full-vest marker adjacent to its
   * always-marker and all six put the account in between.
   *
   * The sponsor names are supplied because production supplies them (v209's
   * lesson), even though this arm reads none of them — a specimen measured
   * with a different argument than the caller passes is not a pin. */
  ["v211: Lowe's — 'at all times have a 100% vested interest in the balance of their account'",
    "20260903100242NAL0011134784001", { vesting: "Immediate", quote: true }, "Lowe'S Companies, Inc."],
  ["v211: Microsoft — 'fully vested in Plan accounts at all times' (no 'all' before the noun)",
    "20260724135502NAL0012679475001", { vesting: "Immediate", quote: true }, "Microsoft Corporation"],
  ["v211: IBM — 'at all times fully vested in their account balance' (reversed adjacency)",
    "20260717114259NAL0006085105001", { vesting: "Immediate", quote: true }, "International Business Machines Corporation"],
  ["v211: ABM — 'the value of the participant's account … is fully vested at all times' (account BEFORE the copula)",
    "20261016000013NAL0009897697001", { vesting: "Immediate", quote: true }, "Abm Industries Incorporated"],
  ["v211: U.S. Bancorp — 'immediately 100 percent vested in their entire account balance'",
    "20260724143732NAL0023494754001", { vesting: "Immediate", quote: true }, "U.S. Bancorp"],
  /* the single-protection case for the EMPLOYER escape inside
   * `employeeScopedAccount`: a safe-harbor contribution is employer money by
   * statute (IRC 401(k)(12)), so an account list naming it is NOT narrowed to
   * employee money even though "salary deferral" and "rollover" sit beside it.
   * Without that escape this reads as a refusal. */
  ["v211: Strata Oncology — 'salary deferral, rollover, and SAFE-HARBOR accounts are 100% vested at all times'",
    "20251015080523NAL0002004515001", { vesting: "Immediate", quote: true }, "Strata Oncology, Inc."],
  /* …AND THE FIVE COUNTER-SPECIMENS. v204 added the positives and not the
   * negatives and took 21 real funds off a page; each row below is the ONLY
   * protection for one condition of this change, found by asking which other
   * condition also fires rather than by taste. All five publish nothing today
   * and must go on publishing nothing. */
  ["v211 control: St. Luke's — 'vested in their ELECTIVE DEFERRAL AND ROLLOVER accounts' is employee money",
    "20260825121332NAL0025740672002", { vesting: null, quote: null }, "St. Luke'S Health Network, Inc."],
  /* the PER-MENTION test's own case, and the reason it is per mention rather
   * than "no employer word anywhere in the sentence": this sentence names
   * employer money precisely to say it is NOT immediately vested, so a
   * sentence-wide employer test admits it and publishes the opposite of what
   * the filing says. "The employee deferral accounts are 100% vested …, and
   * employer contributions have a ONE-YEAR VESTING PERIOD." */
  ["v211 control: Cadence Bank — employee-narrowed account + employer money on a one-year schedule",
    "20260827100658NAL0002500483001", { vesting: null, quote: null }, "Cadence Bank"],
  /* the `WA_EMP_MAKES` case: the narrowing clause follows the account noun, so
   * no preceding-window test can see it. Largest member of the refusal. */
  ["v211 control: NYU Langone — 'vested in their account balance FOR CONTRIBUTIONS THEY MAKE'",
    "20261014114755NAL0006312577001", { vesting: null, quote: null }, "Nyu Langone Hospitals"],
  /* the acceleration trigger, refused at the GATE rather than at the label —
   * `accelerationOnlyVesting` reads this sentence's own word "immediately" as
   * "a complete answer is present" and would let the label through. */
  ["v211 control: Jmark — '100% vested in their account ONCE THEY ATTAIN Normal Retirement Age … or death or disability'",
    "20261013145532NAL0004720881001", { vesting: null, quote: null }, "Jmark Business Solutions, Inc."],
  /* the new `labelBlocked`/`blockedButQuotable` arm, and the ONLY row in the
   * set where the quote must SURVIVE: the sentence states a real carve-out, so
   * the label must go and the filing's own words must stay. *Blocking a wrong
   * ANSWER must never suppress the honest EVIDENCE.* */
  ["v211 control: Eastman Chemical — carve-out 'SUBJECT TO the former plans' vesting requirements' — no label, quote kept",
    "20261014153917NAL0005932529001", { vesting: null, quote: true }, "Eastman Chemical Company"],
  /* v212 — THE remainder/carve-out GUARD KEEPS THE QUOTE. That guard fires on a
   * sentence that has ALREADY PASSED the employer-scope gate, so it names
   * employer money by construction, and it was a BARE `continue`: the label
   * went and the filing's own sentence went with it. Six positives assert
   * `vesting: null, quote: true` — the label refusal is half the claim, because
   * on these filings no single label is true for every reader.
   * These are the four largest members and two shapes that are NOT the common
   * one: Nationwide Children's carries the filed LADDER inside the window
   * (and opens mid-word on a page break, which is recorded as a residue, not
   * fixed), and American Honda states its MATCH immediate while a second
   * sentence puts "Employer service contributions" on a 2-to-5-year ladder —
   * which is exactly why the label must stay refused. */
  ["v212: ADP TotalSource — vesting 'ranging from immediate to six years graded, as elected by each adopting employer'",
    "20261015093638NAL0007583331001", { vesting: null, quote: true }, "Adp Totalsource Group, Inc."],
  ["v212: Tenet Healthcare — 'based on years of service' with no schedule stated",
    "20261015160338NAL0009889072001", { vesting: null, quote: true }, "Tenet Healthcare Corporation"],
  ["v212: Select Medical — the same shape on 'years of continuous service'",
    "20261012084159NAL0002371058001", { vesting: null, quote: true }, "Select Medical Corporation"],
  ["v212: Coadvantage — immediate on the Adopting Employer's safe harbor money, graded on the rest",
    "20261015104854NAL0008402465001", { vesting: null, quote: true }, "Coadvantage Corporation"],
  ["v212: Nationwide Children's — the filed Years/Percentage ladder inside the refused sentence",
    "20261013145448NAL0004105841001", { vesting: null, quote: true }, "Nationwide Children'S Hospital, Inc."],
  ["v212: American Honda — match immediate, 'Employer service contributions' on a 2-to-5-year ladder",
    "20261014133301NAL0006556961001", { vesting: null, quote: true }, "American Honda Motor Company, Inc."],
  /* …AND THE TWO COUNTER-SPECIMENS, drawn FROM THE DATA rather than invented,
   * by mutating the shipped source and asking which real filings a dropped
   * condition would newly publish. v204 added positives and no negatives and
   * took 21 real funds off a page.
   * Zara USA is `forfeit`'s own case: pure forfeiture ACCOUNTING, which
   * mentions vesting and states no rule. Syensqo is the `offTopic` +
   * `vestingQuoteOk` PAIR's case — priced together on purpose, because both
   * reject loan text and *two mutually redundant guards each read "necessary
   * for 0"*: alone they block 1 plan and 0 plans, and together 4 plans /
   * 10,252 readers, every one a loan or hardship sentence. Syensqo's is the v82
   * defect verbatim: "Participants may borrow up to a maximum of 50% of their
   * vested account balance, excluding the Company's additional retirement
   * contribution." */
  ["v212 control: Zara USA — forfeiture accounting mentions vesting and states no rule",
    "20261015153921NAL0004285843001", { vesting: null, quote: null }, "Zara Usa, Inc."],
  ["v212 control: Syensqo — a LOAN limit that names employer money and the word vested",
    "20261015171959NAL0009877792001", { vesting: null, quote: null }, "Syensqo Usa Llc"],
  /* v214 — A CLOSED VOCABULARY AGAINST AN OPEN CLASS. The employer-scope gate's
   * four arms all key on a money NOUN in a fixed position, and the census of
   * the sentences they refuse found one CAUSE in ten SPELLINGS, each of which
   * would have been its own disjunct. The arm asks the question with no noun
   * list — an unconditional full-or-immediate claim whose OBJECT positively
   * names employer money or the un-narrowed account — and `unnarrowedFull
   * Vesting` carries the refusals that reading its own output earned.
   *
   * NINE POSITIVES, one per spelling, and the first two are the mirror pair
   * that shows v211's `WA_FULL && WA_ALWAYS` is too strong in BOTH directions:
   * Stanford has the always-word and no fullness word, the Cohesity template
   * (242 plans) the fullness word and no always-word. Sponsor names are
   * supplied because production supplies them, even where the arm reads none. */
  ["v214: Stanford — 'immediately vested in their accounts', an ALWAYS word and no FULLNESS word",
    "20261014230000NAL0003474003001", { vesting: "Immediate", quote: true }, "The Board Of Trustees Of The Leland Stanford Junior University"],
  ["v214: Cohesity — 'fully (100%) vested in their account balance', the MIRROR (one auditor template, 242 plans)",
    "20261007142517NAL0035485090001", { vesting: "Immediate", quote: true }, "Cohesity, Inc."],
  ["v214: Electrical Industry — 'a fully vested, nonforfeitable INTEREST IN his (or her) account'",
    "20261015075552NAL0007403651001", { vesting: "Immediate", quote: true }, "Board Of Trustees Of The Deferred Salary Plan Of The Electrical Ind"],
  ["v214: Entertainment Industry — 'nonforfeitable RIGHTS TO their accounts at all times'",
    "20261012161751NAL0002888243001", { vesting: "Immediate", quote: true }, "Board Of Trustees, Entertainment Industry 401(K) Plan"],
  /* Yale is the GLYPH control as well as a positive: its PDF dropped every "ti"
   * ligature to a SPACE ("Ves ng", "contribu ons") and the sentence is still
   * readable and still correct, which is why `UV_GLYPH` keys on a SUBSTITUTED
   * character and never on the damage itself. *A witness that a row is DAMAGED
   * is not a witness to WHICH SIDE the damage is on.* */
  ["v214: Yale — the ligature dropped to a SPACE throughout, and the answer is right anyway",
    "20261013085242NAL0003443633001", { vesting: "Immediate", quote: true }, "Yale University"],
  ["v214: TECO Energy — REVERSED order, 'the contributions OF THE COMPANY'",
    "20251013115848NAL0000564979001", { vesting: "Immediate", quote: true }, "Teco Energy, Inc."],
  ["v214: Turner Industries — 'the Employer PORTION of their accounts'",
    "20261012171957NAL0003292002001", { vesting: "Immediate", quote: true }, "Turner Industries Group, Llc"],
  ["v214: Schwan's — COMMAS inside arm 1's three-word window",
    "20261013100839NAL0001681187001", { vesting: "Immediate", quote: true }, "Schwans Shared Services, Llc"],
  /* the MISSING APOSTROPHE, and the pin that caught a defect in the arm itself:
   * `\bsponsor\b` cannot match "Plan SponsorS", so the plural had to be added
   * to `UV_OBJ_EMPLOYER` — *a class also has a NUMBER.* */
  ["v214: Conservation International — 'the Plan SponsorS contributions', no apostrophe and a PLURAL",
    "20261015120256NAL0007441217001", { vesting: "Immediate", quote: true }, "Conservation International Foundation"],
  /* …AND THE COUNTER-SPECIMENS. Every one of these filings publishes NOTHING
   * today or publishes a BETTER answer today, and must go on doing so. They are
   * not invented: each is a plan that `scripts/vesting-arm-conditions.mjs`
   * names as one its condition is the SOLE protection for, or a mover the
   * differential produced and the reading rejected.
   *
   * THE FIRST FOUR ARE THE SHIP'S SCOPE RATHER THAN A PREDICATE'S REFUSAL, and
   * they are the ones most likely to be broken by a later change, because
   * nothing in `unnarrowedFullVesting` protects them — the guards do. Each
   * vests SAFE-HARBOR or deferral money immediately and DISCRETIONARY or
   * PROFIT-SHARING money over five or six years, so `Immediate` is wrong and
   * the multi-year answer the filing already yields is right. */
  ["v214 control: Dynalec — safe harbor immediate, DISCRETIONARY 20%/yr to six years; keeps its horizon",
    "20260422133349NAL0008043986001", { vesting: "6-year schedule (shape not stated)", quote: true }, "Dynalec Corporation"],
  ["v214 control: Mayer Bros. — '100% vested after six years of credited service' outranks the arm",
    "20261015151413NAL0009094353001", { vesting: "6-year schedule (shape not stated)", quote: true }, "Mayer Bros. Apple Products Inc."],
  /* Lippes Mathias is `remainderGraded`'s blind spot twice over: the schedule
   * sits on "DISCRETIONARY profit sharing" money, and the filing is a
   * TWO-COLUMN audit whose "Basis of Accounting:" text is welded into the
   * middle of the vesting sentence, pushing "is based on years of service"
   * past that guard's 140-character window. */
  ["v214 control: Lippes Mathias — a two-column weld defeats remainderGraded; the horizon must hold",
    "20261015163409NAL0004363907001", { vesting: "6-year schedule (shape not stated)", quote: true }, "Lippes Mathias Llp"],
  ["v214 control: The Beach Club — 'DISCRETIONARY contributions … fully vested after the fifth year'",
    "20261012192421NAL0001294291002", { vesting: "5-year schedule (shape not stated)", quote: true }, "The Beach Club"],
  /* …and the FILLS-A-BLANK scope: a plan that already publishes a QUOTE keeps
   * the quote it publishes and gains no label. All 46 members of that class
   * were read and 8 of the 14 largest were flatly wrong; these two are the
   * clearest. MaineGeneral's stored quote IS its graded schedule, and
   * Trustmark's IS its Years/Percent table. */
  ["v214 control: MaineGeneral — quote today is 'vest 0% … 20% with each subsequent year'; NO label",
    "20260729144934NAL0018952659001", { vesting: null, quote: true }, "Mainegeneral Health"],
  ["v214 control: Trustmark Health Benefits — quote today is the plan's own vesting TABLE; NO label",
    "20240311154808NAL0033287281001", { vesting: null, quote: true }, "Trustmark Health Benefits, Inc."],
  /* the predicate's own single-protection cases, each named by
   * `vesting-arm-conditions.mjs --show <COND>` over the live store */
  ["v214 control: Teamster-UPS — 'vested immediately in their contributions', the DOMINANT correct refusal (451,730 readers)",
    "20261015192424NAL0015288322005", { vesting: null, quote: null }, "Teamster-Ups National 401(K) Tax Deferred Savings Plan"],
  ["v214 control: NYU Langone — employeeScopedAccount's own case, a TRAILING narrowing (50,458)",
    "20261014114755NAL0006312577001", { vesting: null, quote: null }, "Nyu Langone Hospitals"],
  ["v214 control: CommonSpirit — a RANGE of schedules; the noun is PLURAL so SPONSOR_TWO_CLAIM misses it",
    "20261014225210NAL0003471139001", { vesting: null, quote: null }, "Commonspirit Health"],
  ["v214 control: Carnegie Mellon — 'are fully vested' as a HARDSHIP-withdrawal eligibility criterion",
    "20261014154712NAL0006497347001", { vesting: null, quote: null }, "Carnegie Mellon University"],
  ["v214 control: Henry Schein — 'their 401(k) Contributions' IS the employee deferral",
    "20260717133016NAL0007912336001", { vesting: null, quote: null }, "Henry Schein, Inc."],
  ["v214 control: Brown University — 'BEFORE the date of full vesting', a forfeiture-and-transfer mechanic",
    "20261009084112NAL0016572595001", { vesting: null, quote: null }, "Brown University"],
  ["v214 control: Community Foundation of NW Indiana — the 403(b) regulatory criteria boilerplate",
    "20260921121615NAL0018574146001", { vesting: null, quote: null }, "Community Foundation Of Northwest Indiana"],
  ["v214 control: McDermott — the plan has WOUND UP, so 'were fully vested' is its history",
    "20261007170827NAL0031481536001", { vesting: null, quote: null }, "Mcdermott Investments, Llc"],
  /* v215 — THE EMPLOYER NAMED BY ITS ROLE. The scope gate's employer-money
   * vocabulary enumerates six role nouns (matching / employer / company /
   * corporation / bank / partnership / association / plan sponsor), and the
   * filings say "the ORGANIZATION'S contributions", "the FIRM'S", "the
   * HOSPITAL'S", "the AGENCY'S". `sponsorMoneyRe` cannot reach them either: it
   * wants the sponsor's own NAME and these write the role instead. The
   * vocabulary below was ENUMERATED FROM THE DATA — every possessive noun
   * beside `contributions` in the gated bucket, kept only where it is the SOLE
   * reach for a plan — and five more possessors were read and refused.
   *
   * Every expectation here was MEASURED through both module graphs on the real
   * filing, never predicted: `vesting: "Immediate"` where the sentence makes an
   * unconditional claim, and `vesting: null, quote: true` where it states a
   * SCHEDULE or makes two claims — the arm licenses no label of its own, so
   * those plans publish the filing's own words and nothing more, which is this
   * ship's whole position on the honest-evidence rule. */
  ["v215: Children's Hospital of Orange County — `the ORGANIZATION'S contributions`, the sole reach for 282 plans",
    "20261012162702NAL0003079985001", { vesting: "Immediate", quote: true }, "Childrens Hospital Of Orange County"],
  ["v215: Orrick Herrington — `the FIRM'S contributions`",
    "20261008145044NAL0034005811001", { vesting: "Immediate", quote: true }, "Orrick, Herrington & Sutcliffe Llp"],
  ["v215: Woodward Academy — `the SCHOOL'S contributions`",
    "20250708091841NAL0002135459001", { vesting: "Immediate", quote: true }, "Woodward Academy, Inc."],
  ["v215: UChicago Argonne — `the LABORATORY'S contributions`",
    "20260820081454NAL0020267920001", { vesting: "Immediate", quote: true }, "Uchicago Argonne, Llc Argonne National Laboratory"],
  /* `credit union` and not `union`: all five members of that token are CREDIT
   * unions, where the Credit Union is the employer, and a bare `union` would
   * read "the Union's contributions" in a Taft-Hartley plan where the money
   * comes from signatory EMPLOYERS. */
  ["v215: Redstone Federal Credit Union — `the CREDIT UNION'S contributions`, the narrowed token",
    "20260831154349NAL0007225312001", { vesting: "Immediate", quote: true }, "Redstone Federal Credit Union"],
  /* the PLURAL POSSESSIVE, and the pin that caught a defect in the arm itself:
   * a suffix enumerating the four singular spellings read 0 plans for
   * `companies` while the data carries eleven — *a class also has an
   * APOSTROPHE.* Greater Omaha's sentence is a SCHEDULE, so it gains the quote
   * and no label, which is the arm's intended behaviour and not a shortfall. */
  ["v215: Greater Omaha Packing — `the COMPANIES' contribution portion`, a plural possessive and a SCHEDULE",
    "20261007141953NAL0015489427001", { vesting: null, quote: true }, "Greater Omaha Packing Co., Inc."],
  ["v215: Columbia University — ALL-MOD, an intervening word in `all PLAN contributions`",
    "20260930104428NAL0038117954001", { vesting: "Immediate", quote: true }, "Trustees Of Columbia University"],
  ["v215: Dungarvin — ALL-MOD, the `all SOURCES OF contributions` spelling",
    "20260904083903NAL0012291728001", { vesting: "Immediate", quote: true }, "Dungarvin Group, Inc."],
  ["v215: George Washington University — ALL-SUBJ, the un-narrowed phrase is the SUBJECT",
    "20261012170058NAL0003293152001", { vesting: "Immediate", quote: true }, "The George Washington University"],
  ["v215: Worthington Enterprises — ALL-PREFIX, `universal`'s veto firing on `all participantS are`",
    "20260630131415NAL0015685216001", { vesting: "Immediate", quote: true }, "Worthington Enterprises, Inc."],
  ["v215: West Penn Allegheny — the SPONSOR'S OWN INITIALISM, `WPAHS's contributions`, which needs no vocabulary",
    "20261014162109NAL0003203683001", { vesting: "Immediate", quote: true }, "West Penn Allegheny Health System"],
  /* PAST TENSE IS NOT A WIND-DOWN. A `UV_WOUND_UP` label guard was written for
   * this arm and removed by measurement: over the whole gated population it
   * blocked exactly two sentences / 2,935 readers and both are ordinary
   * immediate-vesting statements in the past tense, because audited notes are
   * historical. This specimen is what keeps that decision from being quietly
   * reversed. */
  ["v215: New England Baptist Hospital — `Participants WERE vested immediately … and the HOSPITAL'S contributions`",
    "20241015124014NAL0028450737001", { vesting: "Immediate", quote: true }, "New England Baptist Hospital"],
  /* …AND THE QUOTE-ONLY HALF, which is 93 plans of the class: the admitted
   * sentence is a SCHEDULE, `IMMED` does not match it, and it reaches the
   * quote fallback. The filing's own words under no label is the most
   * informative thing available — v212 shipped exactly this for the
   * strict-gate half of the same loop. */
  ["v215: St. Jude Children's Research Hospital — the HOSPITAL'S ladder as the evidence, NO label",
    "20260910102506NAL0004656881001", { vesting: null, quote: true }, "St. Jude Children'S Reseach Hospital"],
  ["v215: Phoebe Putney — `Vesting in the SYSTEM'S contributions is based on years of continuous service`",
    "20260927202714NAL0014866145002", { vesting: null, quote: true }, "Phoebe Putney Health System, Inc."],
  /* THE TWO-CLAIM GUARD'S OWN SOLE-PROTECTION CASE, and the worst thing this
   * arm could publish. `IMMED` matches "vested immediately"; the employee half
   * is immediate and the employer half is a three-year cliff; and NOTHING ELSE
   * in the loop stops it — `remainderGraded` needs a second sentence or the
   * "is based on years" phrasing, and the ladder guard and `labelBlocked` arm 1
   * both need a percentage this sentence does not carry. */
  ["v215 control: University of Redlands — TWO CLAIMS in one sentence; the quote states the real three-year rule and there must be NO label",
    "20260415214649NAL0021689680001", { vesting: null, quote: true }, "University Of Redlands"],
  ["v215 control: The Metropolitan Museum of Art — `after COMPLETING two plan years`, a real cliff: quote, no label",
    "20260729075745NAL0026474656001", { vesting: null, quote: true }, "The Metropolitan Museum Of Art"],
  /* …AND THE COUNTER-SPECIMENS, every one verified unchanged through both
   * module graphs. Teamsters-UPS (451,730 readers, the single largest member of
   * the gated bucket and a CORRECT refusal) and NYU Langone are already pinned
   * by v214's controls directly above, and so is Procter & Gamble's filing —
   * which is also this ship's QNEC refusal, pinned at `quote: null` since v82.
   * These four are the ones v215 could newly have reached. */
  ["v215 control: UPMC (109,112) — the participant's own pots named one by one, and a Match Account whose schedule the notes never state",
    "20261014120228NAL0006674672001", { vesting: null, quote: null }, "Upmc"],
  ["v215 control: Novant Health (62,825) — `immediately vested in their contributions plus actual earnings thereon`, employee money",
    "20261007085813NAL0031971667001", { vesting: null, quote: null }, "Novant Health, Inc."],
  /* a QNEC is a CORRECTIVE pot and prevailing-wage money is a DAVIS-BACON pot;
   * neither is the plan's general employer money, and v214's own record names
   * the harm (Day & Zimmermann, whose match vests over FIVE YEARS, labelled
   * `Immediate` off a QNEC-and-prevailing-wage sentence). Both arms were built,
   * measured at 54,862 readers and refused. */
  ["v215 control: Inter-Con Security — PREVAILING WAGE money is not the plan's employer money",
    "20261015135455NAL0007712609001", { vesting: null, quote: null }, "Inter-Con Security Systems, Inc."],
  ["v215 control: Qualtek USA — `all participants BECAME 100% vested` upon a resolution to TERMINATE the plan; the tense is what refuses it",
    "20250826135604NAL0008563537001", { vesting: null, quote: null }, "Qualtek Usa, Llc"],
  /* the differential's ONE real regression, and the specimen that pins its
   * repair: this plan publishes "fully vested in their contributions, EMPLOYER
   * MATCHING contributions … AT ALL TIMES" today, and the arm admits a second
   * sentence — "100% vested in all COMPANIES' contributions AFTER ATTAINING
   * NORMAL RETIREMENT AGE of 65" — which `IMMED` matches and v203's
   * acceleration branch writes UNCONDITIONALLY before breaking. The expectation
   * is the quote it has today; a change that lets the age-65 clause through
   * fails here. */
  ["v215 control: Audubon Engineering — an age-65 ACCELERATION clause must not displace the plan's real rule",
    "20260930135320NAL0020763792001", { vesting: null, quote: true }, "Audubon Engineering Company, L.L.C."],
  /* v83: three false-"Immediate" shapes the v81 widening let through, found
   * by self-checking all 3,907 new Immediate labels against their own quotes.
   * Each states a service condition in the SAME sentence as the immediate
   * claim, which is why the sentence-to-sentence guards could not see them. */
  /* "100" has three digits and could not match the [1-9]\d? in the guard that
   * was supposed to catch exactly this: "GEP participants become 100% vested
   * in all Company contributions after five years of credited service" read
   * as Immediate. Blocking it does not leave a blank — the horizon fallback
   * behind the immediate pass then reads the five years correctly. The gate
   * caught this: the expectation was written as null and the run said
   * otherwise, which is a better answer than the one assumed. */
  ["100-percent-after-N-years evades the two-digit guard", "20251014091821NAL0005204978001",
    { vesting: "5-year schedule (shape not stated)" }],
  // the condition OPENS the sentence instead of following the percentage
  /* v92 MOVED this expectation from null to "3-year cliff", deliberately.
   * It was pinned at null in v83 because the sentence was producing a false
   * "Immediate"; null was the correct answer available then — block the wrong
   * label, keep the quote. Reading the filing: "Participants are vested
   * immediately in their contributions … The portion attributable to the
   * Company's profit sharing and matching contributions is NOT VESTED UNTIL the
   * participant reaches three years of service. Upon three years of service,
   * the participant is 100% vested." That is a real 3-year cliff on employer
   * money, so the label is now better than the silence. The specimen keeps its
   * value: it still fails if the label ever returns to "Immediate". */
  ["'Upon three years of service, … 100% vested'", "20251013092109NAL0001025329001",
    { vesting: "3-year cliff" }],
  // a carve-out worded "but do not vest … until", not "except"
  ["'but do not vest in discretionary contributions until after three years'",
    "20260405212116NAL0005689857001", { vesting: null }],
  /* v86: the cliff window between "100% vested" and "after N years" widened
   * 80->130 chars, because the money-type list auditors write is long. These
   * three pin the widening and the two guards it needed. */
  ["Long money-type list bridged by the 130-char window",
    "20250721115147NAL0001839184001", { vesting: "3-year cliff (Company matching contributions)" }],
  // "ratably" means a share each year — calling it an N-year cliff says the
  // participant gets nothing until year N, the opposite of true
  ["'vest ratably … fully vested after three years' is graded, not a cliff",
    "20251009151421NAL0015898770001", { vesting: "Graded schedule" }],
  // a rule the filing has already replaced is not this plan's rule
  ["'Prior to July 1, 2019, participants were fully vested … after three years'",
    "20250522164643NAL0002778387001", { vesting: null }],
  /* v203: AN ACCELERATION TRIGGER UNDER AN "Immediate" LABEL — 123 plans /
   * 59,316 participants were told their employer money was theirs today on the
   * strength of a sentence saying they vest at 65, or on death, or on
   * disability. v202 fixed the GRADED phrasing of the same defect; this is the
   * acceleration phrasing. The guard is `lib-quote`'s shipped
   * `accelerationOnlyVesting`, the same predicate both render surfaces use to
   * qualify such a quote, so the label gate and the reader-facing note are one
   * thing and cannot contradict each other.
   *
   * THREE POSITIVES AND THREE DECOYS, and the decoys are not decoration — each
   * is the single-protection case for one condition of the oracle, measured
   * over all 14,878 Immediate-labelled plans rather than invented:
   *   AV_TRIGGER alone protects 1,442 plans / 2,986,014 ppl (Kroger below is
   *     its largest reproducible member — "fully vested at all times" names no
   *     triggering event, so nothing in the sentence is an acceleration);
   *   AV_SCHEDULE's `immediate` arm alone protects 16 plans / 43,674 ppl
   *     (St. Luke's and Capital Health below are its two largest);
   *   AV_FULL and AV_VEST_AS_CONDITION are the only protection on ZERO plans
   *     in this population, so no honest fixture for them can be drawn from it
   *     — their cases live in `docs/quote-guard-cases.json`, where they were
   *     measured against the population they were written for.
   * Ambrosia asserts `quote: true` on purpose: the label must go and the
   * SENTENCE must stay. *Blocking a wrong ANSWER must never suppress the
   * honest EVIDENCE* — if a later change makes this a `labelBlocked` arm, the
   * quote becomes conditional and a vacuous "the method for crediting vesting
   * service … is based on vesting periods of service" displaces it on 107
   * plans, which is exactly what the first draft of v203 did. */
  ["v203: Arcosa — false Immediate over 'attainment of age 65' becomes the real cliff",
    "20260731105946NAL0021349123001", { vesting: "2-year cliff" }],
  ["v203: Weather Shield — 'employed on or after normal retirement age (65)' → the filed 6-year horizon",
    "20251015163726NAL0005439857001", { vesting: "6-year schedule (shape not stated)" }],
  ["v203: Ambrosia Qsr — label withdrawn, QUOTE RETAINED (nothing better is filed)",
    "20260803211832NAL0001051744001", { vesting: null, quote: true }],
  ["v203 decoy (AV_TRIGGER, 1,442 plans): Kroger 'fully vested at all times' keeps Immediate",
    "20250616133852NAL0002461698001", { vesting: "Immediate" }],
  ["v203 decoy (AV_SCHEDULE `immediate`, 16 plans): St. Luke's immediate-with-a-carve-out keeps Immediate",
    "20260825120902NAL0025739360001", { vesting: "Immediate" }],
  ["v203 decoy (AV_SCHEDULE `immediate`): Capital Health 'vested immediately … 100% at normal retirement' keeps Immediate",
    "20251015083721NAL0004357777001", { vesting: "Immediate" }],
  /* v206 — ROTH NAMED BESIDE A TAX-BASIS WORD. Measured over a seeded random
   * draw of 261 filings from the 22,356 plans whose notes we READ and whose
   * Roth and after-tax are both unset: the largest resolvable class is Roth
   * written as an appositive on a tax word, which every pre-v206 arm misses
   * because it needs Roth to follow a separator DIRECTLY. Four positives, one
   * per shape that defeated a different arm, and each is the measured
   * single-protection case for one condition:
   *   Southwest    the prepositional form, "after-tax basis through a Roth
   *                provision" — nothing follows Roth but a noun
   *   Sealed Air   the LINE-WRAP HYPHEN, "before- tax or Roth basis"
   *   Xylem        the `savings` verb-phrase arm of the money-going-IN test:
   *                "designate savings as pre-tax savings, after-tax savings,
   *                Roth savings" carries no contribution or deferral word at
   *                all, and is the ONLY filing in 497 for which that arm is
   *                load-bearing
   *   Asian Art    the REVERSE order, "Roth after-tax basis" — the only
   *                filing in 497 the reverse alternative is needed for
   * AND TWO NEGATIVES, each the sole protection for its own condition:
   *   Roth Bros.   THE SPONSOR IS NAMED ROTH and the filing prints the name 26
   *                times. Protected only by the adjacency requirement — no tax
   *                word sits beside any of them. *A screen keyed on a
   *                vocabulary measures the vocabulary.*
   *   Whole Foods  THE SECURE 2.0 CATCH-UP MANDATE, 123,250 readers: "the Plan
   *                required all participants aged 50 and older to make their
   *                catch-up contributions on a Roth (after-tax) basis", and
   *                the notes say nothing else about Roth. Section 603 makes
   *                high earners' CATCH-UP contributions Roth and says nothing
   *                about ordinary deferrals; publishing "Roth — yes" from it
   *                tells a reader under 50 something the filing does not
   *                support. Removing `CATCHUP_MANDATE` admits this and two
   *                others (133,930 readers), and nothing else blocks them.
   * The three rollover/withdrawal vetoes have NO single-protection case in
   * that population — they block 0 of 497 filings — so no fixture for them is
   * invented here; their reachability is recorded instead (26 of 497 filings
   * carry a sentence that passes every other condition and trips one of them,
   * one word short of firing). Same position as AV_FULL above. */
  ["v206: Southwest — 'deferring to the Plan on an after-tax basis through a Roth provision'",
    "20260707151841NAL0015672371001", { roth: true }],
  ["v206: Sealed Air — line-wrap hyphen, 'on a before- tax or Roth basis'",
    "20260824135735NAL0018933971001", { roth: true }],
  ["v206: Xylem — 'designate savings as pre-tax savings, after-tax savings, Roth savings'",
    "20261007085527NAL0015242339001", { roth: true }],
  ["v206: Asian Art Museum — reverse order, 'tax-deferred and/or Roth after-tax basis'",
    "20261008084025NAL0026155041001", { roth: true }],
  ["v206 control: the SPONSOR is named Roth (Roth Bros., Inc.) — no Roth claim",
    "20260930073605NAL0011352403001", { roth: null }],
  ["v206 control: Whole Foods — a SECURE 2.0 catch-up mandate is not a Roth offering",
    "20260918110451NAL0012578674001", { roth: null }],
  /* v209 — THE SPONSOR'S OWN NAME IS AN EMPLOYER-MONEY NOUN. The
   * immediate-vesting scope gate asks whether a sentence covers employer money
   * using a closed list of GENERIC nouns (employer / company / corporation /
   * bank / partnership / association / non-elective / profit-sharing / plan
   * sponsor), and a filer who writes the employer's actual NAME satisfies none
   * of them. Boeing is the largest plan in the whole "attachment read, no
   * vesting statement found" class and states its rule in one sentence under a
   * `Vesting` heading. The class is dominated by universities, colleges,
   * hospitals and schools, because an institution's employer noun IS its
   * institution type and the gate's list holds only the commercial ones. */
  ["v209: Boeing — \"Member contributions, Boeing's contributions … are immediately vested\"",
    "20260825123431NAL0021797649001", { vesting: "Immediate" }, "The Boeing Co. And Consolidated Subsidiaries"],
  ["v209: University of Rochester — \"…voluntary contributions, University contributions, and actual earnings\"",
    "20260409045402NAL0015654096001", { vesting: "Immediate" }, "University Of Rochester"],
  /* …AND THE THREE COUNTER-SPECIMENS, which are the reason this arm carries two
   * gates rather than none. v204 is on this record for adding the positive
   * specimen and not the negative one, and the first cut of THIS arm published
   * a false Immediate on each of the first two.
   *
   * Lutheran states both halves in ONE sentence jointed by "however": the
   * immediate clause covers the participant's own voluntary money and the
   * sponsor-named money is behind one year of service. Ithaca states them in
   * TWO sentences split by hire date, and the pre-2019 cohort's immediate
   * sentence is true of a shrinking minority while everyone hired since faces
   * a 1,000-hour-per-anniversary-year rule. Employee Owned Holdings is the
   * ONLY filing in 56,056 cached texts where the sponsor's own name IS an
   * employee-money word (`employee`), and its sentence — "immediately 100%
   * vested in their employee and rollover contributions" — is exactly what the
   * exclusion list exists to refuse; its real rule is the six-year graded
   * schedule on employer money, which must survive. */
  ["v209 control: Lutheran University Assoc. — \"however, are required to complete one year of service\" keeps its cliff",
    "20261014134221NAL0007145728001", { vesting: "1-year cliff" }, "The Lutheran University Association, Inc."],
  ["v209 control: Ithaca College — a pre-2019 HIRE COHORT is not the plan's rule",
    "20260910080439NAL0004968161001", { vesting: null }, "Ithaca College"],
  ["v209 control: Employee Owned Holdings — the sponsor's own name is an EMPLOYEE-money word",
    "20261009094416NAL0035029843001", { vesting: "Graded schedule" }, "Employee Owned Holdings, Incorporated"],
  /* v210 — THE MATCH IS DISCRETIONARY IN A SPELLING THE SIX SHIPPED ONES MISS.
   * "Discretionary — set year to year" is the complete and correct answer for a
   * plan whose employer decides the match each year, and the `disc` trigger's
   * six spellings each want a token these filers did not write. The three arms
   * are pinned one specimen each, by the shape that is theirs alone.
   *
   * AND THE FOUR COUNTER-SPECIMENS ARE THE REASON THIS ARM SHIPS AT ALL. v204
   * is on this record for adding a positive specimen and not a negative one and
   * taking 21 real funds off a page; here the cost of over-reach is telling a
   * reader their plan's match is at the employer's whim when the filing states
   * a fixed safe-harbor formula. Each counter-specimen is the case where ONE
   * guard is the only protection, and each pins `quote: null` as well as the
   * label — these four filings publish NEITHER today, so a widening that
   * reached them would set both and a label-only assertion would miss the
   * junk quote. */
  ["v210: Nexstar Media — \"at its discretion, MAY ELECT to match participant contributions\"",
    "20260827135226NAL0002869106001", { match: "Discretionary — set year to year", quote: true }],
  ["v210: Innova Solutions — \"Discretionary matching OR NONELECTIVE contributions\"",
    "20261015072919NAL0006868017001", { match: "Discretionary — set year to year", quote: true }],
  ["v210: Kforce — the discretion clause TRAILS the match noun",
    "20261015135704NAL0004121251001", { match: "Discretionary — set year to year", quote: true }],
  ["v210: Select Rehabilitation — \"one year of service\" is ELIGIBILITY on a real grant, not a vesting schedule",
    "20261013095543NAL0004081153001", { match: "Discretionary — set year to year", quote: true }],
  /* TWO OF THESE FOUR MOVED AT v213, ON PURPOSE, AND THE MOVE IS IN THE QUOTE
   * AND NOT THE LABEL — which is exactly the distinction these controls exist
   * to hold. v213's third quote fallback reaches Gilead's "non-discretionary
   * match of 100% of the first $15,000 of compensation" and Compass Health's
   * "safe harbor matching contribution … of 100% of the participants'
   * contributions, up to a limit of 6% of the participants' monthly base
   * salary". Both were READ; both are the plan's real formula; and `match`
   * stays null on both, so the claim these specimens guard — that a NON
   * discretionary match never takes the discretionary LABEL — is untouched.
   * Medisys and Major League Soccer keep `quote: null`, so the junk-quote half
   * of the comment above is still exercised by two of the four. */
  ["v210 control: Gilead — a NON-discretionary match is the opposite claim (v213 adds its real quote)",
    "20260730163631NAL0022760017001", { match: null, quote: true }],
  ["v210 control: Compass Health — a SECONDARY match beside a stated safe-harbor formula (v213 adds its real quote)",
    "20261015121554NAL0003966483001", { match: null, quote: true }],
  ["v210 control: Medisys — a vesting sentence whose vest word is MISSPELLED (\"fully bested\")",
    "20261015184529NAL0004502675001", { match: null, quote: null }],
  ["v210 control: Major League Soccer — a FORFEITURE sentence",
    "20261005093330NAL0031800162001", { match: null, quote: null }],

  /* v213 — THE THIRD MATCH-QUOTE FALLBACK. The selector is the match WORD and
   * every judgment is `matchQuoteOk` plus four refusals, so the counter
   * specimens outnumber the positives on purpose: the risk here is not a wrong
   * LABEL (the arm writes none) but a sentence published under "Match formula,
   * as filed" that says something the filing does not say.
   *
   * Each control is the case where ONE refusal is the only protection, which
   * `scripts/match-quote3-gate.mjs` asserts BY NAME over the same filings. */
  ["v213: Aecom — \"are matched 50% by the Company\", a PASSIVE verb no shipped selector reaches",
    "20260917145749NAL0006535586001", { match: null, quote: true }],
  ["v213: Geico — \"the Companies' match is one dollar for each dollar of the first 6 percent\", a BARE noun",
    "20261009091506NAL0035004579001", { match: null, quote: true }],
  ["v213: Jubitz — \"The Company matches 50%, up to 6%, of employee deferrals.\", refused by the loops' 60-char floor",
    "20261015100011NAL0007631235001", { match: null, quote: true }],
  ["v213: Producers Dairy — a CAP stated as a negative must still publish",
    "20260715104425NAL0002846225001", { match: null, quote: true }],
  ["v213 control: Goldman Sachs — a TWO-COLUMN weld reads as prose and says nothing the filing says",
    "20261014162515NAL0003209059001", { match: null, quote: null }],
  ["v213 control: JHM Hotels — the weld INVENTED a number (\"match of 100 4 percent\")",
    "20260922162735NAL0006264451001", { match: null, quote: null }],
  ["v213 control: Intermountain — a flattened RATE TABLE is not a sentence",
    "20261013142219NAL0004040769001", { match: null, quote: null }],
  ["v213 control: Qualcomm — a VESTING schedule whose rate passes matchQuoteOk",
    "20261013181921NAL0002232355001", { match: null, quote: null }],
  ["v213 control: Quarles & Brady — the match was REMOVED and the 7% belongs to profit sharing",
    "20260714071539NAL0000767267002", { match: null, quote: null }],
  ["v213 control: Univ. of San Francisco — a COMBINED heading over a profit-sharing rate",
    "20261008141403NAL0032682272001", { match: null, quote: null }],
  ["v213 control: Delta Air Lines — a WITHDRAWAL sentence with no rate in match position",
    "20261014140340NAL0010782050001", { match: null, quote: null }],
  /* v221 — the four classes the 2026-12-23 integrity draw found wrong
   * (docs/accuracy-log.md 2026-12-25). Each motivating plan is pinned, and
   * each class carries a COUNTER-specimen for what must not move (v204
   * shipped a fix without one and took 21 funds off a page). NW Ohio
   * Orthopedics is read through OCR in production and cannot be a live
   * specimen here; its sentences are pinned in scripts/vesting-scope-test.mjs. */
  // (A) a vesting label must name the money it describes
  ["v221: Omnicom — the MATCH table, not the prior-employer profit-sharing one",
    "20261103112814NAL0012301008001", { vesting: "Graded schedule (employer matching contributions)" }, "Omnicom Group Inc."],
  ["v221: Cencora — match immediate, discretionary graded: both rules, each scoped",
    "20260625102007NAL0011046144001", { vesting: "Immediate (Company matching contributions, with exceptions stated in the filing); graded schedule (discretionary contributions)" }, "Cencora, Inc."],
  ["v221 control: Whataburger — an already-scoped label is left alone",
    "20260916164455NAL0004450704001", { vesting: "3-year cliff (non safe harbor matching and profit-sharing contributions)" }, "Whataburger Restaurants Llc"],
  ["v221 control: Child Care Resource — Immediate with no second scheduled source stays Immediate",
    "20261113095308NAL0005171281001", { vesting: "Immediate" }, "Child Care Resource & Referral, Inc."],
  // (B) "not stated" over notes that state it
  ["v221: Costco — a cohort-scoped 'vested and nonforfeitable', never unconditional",
    "20260723165543NAL0014354289001", { vesting: "Immediate (participants employed on or after August 1, 2024)" }, "Costco Wholesale Corporation"],
  ["v221 control: Cadence Bank — 'nonforfeitable' belongs to the EMPLOYEE clause",
    "20260827100658NAL0002500483001", { vesting: null }, "Cadence Bank"],
  ["v221: Cencora match — a typographic apostrophe hid a safe-harbor-basic formula",
    "20260625102007NAL0011046144001", { match: "100% of the first 3% of pay + 50% of the next 2%" }, "Cencora, Inc."],
  // (C) a second tier spelled "on the next"
  ["v221: FedEx — '200% … and 100.0% on the next 4.0%'",
    "20261011132447NAL0000495187001", { match: "200% of the first 2% of pay + 100% of the next 4%" }, "Fedex Corporation"],
  ["v221 control: Smithbucklin — a misread head must not ride a tier past the gate",
    "20261014174629NAL0003300051001", { match: "100% of the first 4% of pay + 50% of the next 6%" }, "Smithbucklin Corporation"],
  ["v221 control: Child Care Resource — an 'additional profit sharing' rate is not a tier",
    "20261113095308NAL0005171281001", { match: "100% of the first 2% of pay" }, "Child Care Resource & Referral, Inc."],
  // (D) which safe harbor
  ["v221: Questec — the safe harbor is NONELECTIVE; the match was removed",
    "20261015160030NAL0009382722001", { safeHarbor: "nonelective" }, "Questec Constructors, Inc."],
  ["v221 control: a genuine safe-harbor MATCH sentence keeps 'match'",
    "20261015133831NAL0004091395001", { safeHarbor: "match" }],
  /* v222 — the safe-harbor sentence's own formula (owner, 2026-12-25). The
   * first four MOVE off "Discretionary — set year to year" / no label; each
   * was read in its filing. A plan with BOTH matches states both. */
  ["v222: Capstone — a 'safe harbor contribution' of deferrals 'between 3% and 5%', beside a discretionary match",
    "20261013131431NAL0004743618001", { match: "100% of the first 3% of pay + 50% of the next 2% (safe harbor match); a discretionary match may also be made, set year to year" }, "Capstone Logistics, Llc"],
  ["v222: Streator — 'one hundred (100) percent … not exceeding three (3) percent … in excess of three (3) percent, but not in excess of five (5) percent'",
    "20241010161751NAL0034734480001", { match: "100% of the first 3% of pay + 50% of the next 2% (safe harbor match); a discretionary match may also be made, set year to year" }, "Streator Industrial Handling, Inc."],
  ["v222: Omnia — 'the ﬁrst 3 percent' with a U+FB01 ligature, quote-only before",
    "20260804131425NAL0001819265001", { match: "100% of the first 3% of pay + 50% of the next 2%" }, "Omnia Partners, Llc"],
  ["v222: Captech — the safe-harbor sentence states no number; the rates are two sentences on",
    "20260924130548NAL0012867841001", { match: "100% of the first 3% of pay + 50% of the next 2% (safe harbor match); a discretionary match may also be made, set year to year" }, "Captech Ventures, Inc."],
  // read: "…has adopted an enhanced safe harbor matching contribution provision. The Employer
  // matches 100 percent, up to 3 percent, and an additional 50 percent for the next 3 percent…"
  ["v222: One Community Health — 'enhanced', with the rates in the NEXT sentence",
    "20260622164108NAL0006528033001", { match: "100% of the first 3% of pay + 50% of the next 3%" }, "One Community Health"],
  // read: "…a safe harbor enhanced matching contribution provision. For eligible employees, the
  // employer contributions are equal to the first 5% of wages deferred" — no RATE is stated
  ["v222: Crown Bakeries — 'enhanced' with no rate stated publishes the scoped label, never rates",
    "20261014173543NAL0006702867002", { match: "Safe harbor enhanced match — rates not stated in the audited notes; a discretionary match may also be made, set year to year" }, "Crown Bakeries, Llc"],
  ["v222: Alloya — the filing NAMES the basic formula",
    "20260521141130NAL0002263537001", { match: "100% of the first 3% of pay + 50% of the next 2% (the statutory basic safe harbor match the filing names); a discretionary match may also be made, set year to year" }, "Alloya Corporate Federal Credit Union"],
  // counter-specimens: what must NOT gain rates
  ["v222 control: Wolff — 'safe harbor matching provision up to the first 4%' states no rate and stays Discretionary",
    "20261009165949NAL0000084897001", { match: "Discretionary — set year to year" }, "Wolff Principal Holdings, L.P."],
  ["v222 control: Woods Oviatt — 'safe harbor matching contribution of 3% of compensation' is a rate of PAY: no formula, quote kept",
    "20260903140350NAL0012516867001", { match: null, quote: true }, "Woods Oviatt Gilman, Llp"],
  ["v222 control: NWL — a NONELECTIVE safe harbor (3% of pay) must not become a match formula",
    "20261005131135NAL0032092322001", { match: "Discretionary — set year to year" }, "Nwl, Inc."],
  // (F) an auto-escalation is not a match; (G) a head that ran past its first tier
  // read: "The Company contributes, as a safe-harbor contribution, 100% of the first 4% of base
  // compensation that a participant contributes to the Plan. Additional match amounts may be
  // contributed at the discretion of the Company’s board of directors."
  ["v222: Power Engineers — 'auto-escalate by 1% up to 10%' was published as '1% of the first 10% of pay'",
    "20261015113940NAL0003915683001", { match: "100% of the first 4% of pay (safe harbor match); a discretionary match may also be made, set year to year" }, "Power Engineers, Inc."],
  ["v222: Sensata — the escalation misread gives way to the safe-harbor match the filing states",
    "20260729125352NAL0021068481001", { match: "100% of the first 4% of pay" }, "Sensata Technologies, Inc."],
  ["v222: English Language Institute/China — '100% of the first 13%' was a head that ran past 'first 5%'",
    "20260825092646NAL0031634034001", { match: "100% of the first 5% of pay + 50% of the next 8%" }, "English Language Institute/China"],
  /* v224 — the 2026-12-26 integrity draw's plan-term shapes. Each was read in
   * its filing; each counter-specimen is a filing the change must NOT move. */
  // (1) "Discretionary" over a stated rate. Read: "During 2025, the Company matched 100% of each
  // eligible participant's salary deferral contribution up to levels ranging from 2% to 12% of
  // compensation, based on position …" and, separately, "an ADDITIONAL discretionary matching contribution"
  ["v224: SkyWest — the stated 2%–12% formula, not 'Discretionary'",
    "20260611175353NAL0005489521001", { match: "100% of deferrals up to 2%–12% of pay (the cap varies, per the filing); a discretionary match may also be made, set year to year" }, "Skywest, Inc."],
  // read: five per-employer formulas ("For employees of Allegis Employers, … 100% of the first
  // $1,000 …"); the old label quoted an HCE-only "separate discretionary matching contribution"
  ["v224: Allegis III — five per-employer formulas: no label, the first formula quoted",
    "20261015153832NAL0008007281001", { match: null, quote: true }, "Allegis Group, Inc."],
  ["v224: Allegis I — Erickson's formula is one participating employer's, not the plan's",
    "20261015153410NAL0009296162001", { match: "Varies by employer group" }, "Allegis Group, Inc."],
  ["v224 control: Full Swing Golf — a discretionary CEILING ('up to a maximum of 4%') stays Discretionary",
    "20261009120036NAL0038535874001", { match: "Discretionary — set year to year" }, "Full Swing Golf, Inc."],
  // (2) vesting that covers part of the employer money
  ["v224: Capital One — safe-harbor nonelective immediate; the match 'vest[s] after two years' is quoted",
    "20260908121459NAL0002933393001", { vesting: "Immediate (basic safe-harbor non-elective contributions); other employer contributions vest as quoted" }, "Capital One Financial Corporation"],
  ["v224: Paychex PEP — other employer money follows each adopting employer's schedule",
    "20261015111317NAL0013482034001", { vesting: "Immediate (traditional safe harbor contributions); other employer contributions vest as quoted" }, "Paychex Retirement Llc"],
  ["v224: TriNet III — 'Employers may elect an alternative vesting schedule for additional discretionary contributions'",
    "20261015114803NAL0007909523001", { vesting: "Immediate (safe harbor contributions); other employer contributions vest as quoted" }, "Trinet Hr Iii, Inc."],
  ["v224: Cintas — the match's 2-to-5-year table beside the ESOP / profit-sharing cliff",
    "20260630074922NAL0012464977001", { vesting: "Graded schedule (matching contributions); 3-year cliff (ESOP and profit-sharing contributions)" }, "Cintas Corporation"],
  ["v224 control: eBay — safe-harbor money only, vested immediately: stays Immediate",
    "20260929163749NAL0018522433001", { vesting: "Immediate" }, "Ebay Inc."],
  ["v224 control: Redstone Federal Credit Union — a NAME is not a union scope",
    "20260831154349NAL0007225312001", { vesting: "Immediate" }, "Redstone Federal Credit Union"],
  // (3) after-tax from the Roth definition
  ["v224: LG — 'Roth deferral contributions, which are after-tax contributions' is not after-tax money",
    "20261013102621NAL0004368994001", { afterTax: null }, "Lg Electronics Usa, Inc."],
  ["v224 control: Ryan Specialty — a Roth definition AND 'further after-tax contributions': stays",
    "20261007121711NAL0035266098001", { afterTax: true }, "Ryan Specialty, Llc"],
  // (4) a union group's rule
  ["v224: Alltech — the non-union formula, not the Huron union plant's 50%/8%",
    "20261117100531NAL0011371568001", { match: "100% of the first 6% of pay (non-union participants; union locations' formulas differ, per the filing)" }, "Alltech, Inc."],
  ["v224 control: Ametek — a quote naming the non-union group itself does not move",
    "20260728084943NAL0030290578001", { match: "100% of the first 4% of pay" }, "Ametek, Inc."],
  ["v224: Lineage — 'Union participants are 100% vested … after six years' is the union group's rule",
    "20261014121446NAL0006934032001", { vesting: "6-year schedule (union participants; shape not stated)" }, "Lineage Logistics Holdings, Llc"],
  // (5) a 17% nonelective rate of pay (read: "monthly nonelective contributions equal to 17% of eligible earnings")
  ["v224: Delta Pilots — a 17% nonelective contribution, above the old 15% ceiling",
    "20261014140340NAL0010782050001", { nec: "17% of pay" }, "Delta Air Lines, Inc."],
];

const SPECIMENS = [
  // [label, ack, assetsEOY, expect]
  ["GE Vernova (footnote letters)", "20251014171116NAL0004605680001", 8206402143,
    { found: true, n: 17, sum: 8083350345, twin: { fullName: 0, series: 0 } }],
  /* v219: THE SCHEDULE FILED TWICE, ONCE IN FULL. MasTec's PDF carries the
   * recordkeeper's abbreviated 4i (which the contest publishes) AND the
   * auditor's full-name 4i with the same values. `twinScheduleNames` pairs the
   * two by value and adds `fullName` / `series` as identification evidence,
   * never touching name, value or row set — so n and sum are the v218 figures.
   * `twin` pins the counts and one named pair of each kind; the Freedom series
   * row is the exact sum of the fourteen FIDELITY FREEDOM 20xx INSTL rows,
   * which is the filing's own proof they are the INDEX series. */
  ["MasTec (abbreviated + audited twin schedules)", "20260629150942NAL0011863169002", 917610978,
    { found: true, n: 39, sum: 887836384,
      twin: { fullName: 17, series: 14,
        pair: ["INVESCO OPPENHEIMER DISC R6", "Invesco Discovery Fund Class R6"],
        seriesOf: ["FIDELITY FREEDOM 2050 INSTL", "Fidelity Freedom Index Target Date Series"] } }],
  /* v100: the WRAPPED-IDENTITY class, and the only specimen here that guards
   * against publishing a fund that does not exist. Amgen wraps its collective
   * trust names across two lines, leaving "Lending*" on the value line. The
   * product/house predicates read that fragment instead of the joined name,
   * judged it not-a-product, and let the generic description win — so six rows
   * were all named "Collective Trust Fund" and merged on that shared name into
   * a single $3,587,717,422 holding, 47% of the plan's shown assets. Sister
   * rows survived only because their fragment happened to contain "Fund" or
   * "Trust", which is how half the menu stayed correct and hid the rest.
   * Expectation is deliberately the row COUNT and SUM: if the merge returns,
   * n drops and the fake row reappears at the top of the lineup. */
  /* v220: THE FOLD MUST NOT SWALLOW A HOLDING THAT IS NOT A SLEEVE, and the
   * real sleeve beside it must STAY folded — each specimen pins both sides.
   * Old Republic's ESOP allocation sub-rows, Ameriprise's nine Voya vintages
   * (`TRUST 2035` read as a securitisation year), AT&T's own $335M stock (an
   * ampersand sponsor name with no token), and Edison's three core
   * `company stock fund`s were each published as "Managed account holdings". */
  ["Old Republic (ESOP allocation sub-rows are employer stock)", "20261007152045NAL0015535075001", 2478986065,
    { found: true, n: 29, sum: 2397862034, sponsor: "Old Republic International Corp.",
      has: ["Employer stock (non-participant directed, unallocated, participant directed)"], lacks: [/^Managed account holdings/] }],
  ["Ameriprise (target-date trust vintages are not securitisations)", "20260713103137NAL0000053585001", 3897752471,
    { found: true, n: 28, sum: 3857689312, sponsor: "Ameriprise Financial, Inc.",
      has: ["VOYA Target Solution Trust 2035 (Class 4)", "Managed account holdings (37 positions)"] }],
  ["AT&T (ampersand sponsor's own stock stays out of the sleeve)", "20261001134807NAL0027263378001", 2410790000,
    { found: true, n: 64, sum: 2347083000, sponsor: "At&T Inc.",
      has: ["AT&T INC", "Managed account holdings (159 positions)"] }],
  ["Southern California Edison (company stock funds; no 1-position managed account)", "20261012154258NAL0003176128001", 7073704457,
    { found: true, n: 80, sum: 7610107000, sponsor: "Southern California Edison Company",
      has: ["Common stock - no par value"], lacks: [/^Managed account holdings/] }],
  /* v220: NOTE TEXT AND THE FILING's OWN EIN published as holdings. */
  ["S&P Global (auditor letterhead phone numbers)", "20261008143513NAL0033980419001", 6381194000,
    { found: true, n: 30, sum: 6286374000, has: ["Mass Mutual – MM 30173, 3.12%"], lacks: ["One Manhattan West", "Ernst & Young LLP"] }],
  ["NewMarket (bare statement captions)", "20260608073110NAL0002783073001", 599229990,
    { found: true, n: 26, sum: 394626133, lacks: ["Appreciation", "Employees"] }],
  ["Ropcor (note sentence quoting money)", "20261007132212NAL0027605649001", 9446740757,
    { found: true, n: 18, sum: 9317819598, lacks: [/^common stock of \$1\.2 million/] }],
  ["National Fuel Gas (wrapped loan-rate tail)", "20260908132427NAL0002978641001", 149212713,
    { found: true, n: 24, sum: 151002774, lacks: ["9.50%, with"] }],
  ["Microsoft (EIN 91-1144442 read as a $1,144,442 stable-value row)", "20260724135502NAL0012679475001", 77853223310,
    { found: true, n: 49, sum: 76584088820, sponsor: "Microsoft Corporation", lacks: ["401(K) ADMINISTRATIVE COMMITTEE"],
      has: ["Vanguard S&P 500 Index Trust"] }],
  ["Enviri stock-fund trust (EIN 23-1483991 read as a $1,483,991 row)", "20260708101823NAL0019937953003", 9111393,
    { found: true, n: 2, sum: 9110987, lacks: ["ENVIRI CORPORATION"] }],
  ["Amgen (wrapped identity, generic description)", "20251009163950NAL0007320609001", 7720000000,
    { found: true, n: 33, sum: 7685297822 }],
  /* v104: the TARGET-DATE VINTAGE class. "American Funds | American Funds 2010
   * R6" — house in the identity, real fund in the description. v69's
   * duplicate-identity guard removed the identity from the description and
   * asked whether letters survived; "2010 r6" has one, so the description was
   * blanked and all twelve vintages fell back to "American Funds" and merged
   * into a single holding worth 43% of the plan. A vintage year is
   * information. Measured: 272 published lineups carry a house-only row worth
   * ≥25% of the shown sum; this recovers about 29% of them, none made worse.
   * The decoy that must NOT move is the v69 case itself — a description that
   * only repeats the identity plus a maturity date still yields the identity. */
  ["W. L. Gore (house identity, vintage description)", "20250730154304NAL0002504883001", 2009619555,
    { found: true, n: 31, sum: 1988919337 }],
  /* v103: the GROUP-HEADER + COST-COLUMN class. "* Vanguard | Registered
   * Investment Company" is a valueless group header, not the first line of a
   * wrapped name, and "Participant Directed" is the Cost column's standing
   * answer, not a description. Together they renamed all fifteen of this
   * plan's funds and merged them into one $16.2M row, 75% of the plan. */
  // v193 (intentional): this filing also carries a Schedule H line 4a
  // delinquent-contributions row — `included: Corrected VFCP VFCP 2002-51`
  // $124,842 — which the compliance vocabulary now refuses. 32 -> 31 rows,
  // ratio 1.000 -> 0.994. The row is a checkbox grid cell, not a holding.
  ["Physician's Computer (group header + cost column)", "20251010104425NAL0012869808001", 21684776,
    { found: true, n: 31, sum: 21547216 }],
  /* v105: a NEGATIVE specimen — this parse must never be publishable. Comcast's
   * public filing contains no Schedule H 4i table at all; its money sits in a
   * master trust. We published a confident five-row lineup whose top row was
   * "At fair value" at 91% of the shown sum, a dot-leader line lifted off the
   * Statement of Net Assets, on a $19.69B plan. stmt:true is the assertion
   * that matters here — the row count is beside the point, because the whole
   * parse is the defect. */
  ["Comcast (no 4i table; statement line published as a lineup)", "20251007174512NAL0008660608001", 19692061354,
    { found: true, stmt: true }],
  /* v107: the winner's own TOTAL row, dropped post-selection. Marriott filed a
   * clean 31-fund menu plus one mangled total ("Participants $", $861.8M,
   * 95.4% of the plan) that v101's 2% window missed — region sat at ratio
   * 1.88, menu withheld. The wider drop requires the remainder alone to land
   * in-band AND the remainder's top row under 50% of it, and runs on the
   * WINNER only: applied per-candidate it flipped Capital Group's honest
   * 73-row menu to a junk sibling, and without the remainder-shape test it
   * shipped HCA's trust-note aggregates as a confident $19B lineup. Both
   * live as pinned specimens in docs/defect-specimens.json. */
  ["Marriott Vacations (mangled total row dropped post-selection)", "20241015175511NAL0015204099001", 903033467,
    { found: true, n: 30, sum: 837352887 }],
  /* v109: "Portfolio" joined typeOnly's strip vocabulary. State Farm's
   * description column reads "Common Collective Trust Portfolio" on all 18
   * CCT rows; the residue "Portfolio" kept it from reading as type-only, the
   * description won the name, and 18 real Vanguard trusts merged into one
   * $18.0B row — the stmt guard withheld the merge, so the cost was the
   * hidden 20-fund menu, not a fabrication. 19.0B plan, 128k participants. */
  ["State Farm (description 'CCT Portfolio' outranked 18 Vanguard names)", "20251010104106NAL0007965633001", 19010164147,
    { found: true, n: 20, sum: 18810732199 }],
  /* v110: dominance split between aggregates + auditor letterhead as rows.
   * This is MetLife Group's PRIOR-YEAR (2023) filing — the one the fallback
   * ladder rescues when the newest copy has no readable schedule — reporting
   * two disclosure-in-aggregate lines (58% + 41%, together 99.7%) padded to
   * five rows by "Tel:", "Fax:" and a Deloitte address fragment ($8.3M/
   * $7.7M/$3.6M "holdings"). Shipped once as a confident $8.3B lineup on
   * run #223 and caught in the mirror-gate review. The assets given are the
   * CURRENT plan year's, exactly as the fallback path judges its ratio. */
  ["MetLife 2023 fallback (split-aggregate dominance + letterhead rows must stay stmt)", "20241008081623NAL0017271841001", 8316000000,
    { found: true, stmt: true }],
  /* v111 control: v110's split test used the full NOT_FUND_SHAPED list,
   * whose `total\b.*` arm made all three rows of a genuine three-fund
   * Vanguard menu read as aggregates ("Total Stock Market Index" starts
   * with "Total") — five honest tiny-plan menus were withdrawn on run
   * #224 and caught in loss triage. This one must stay CONFIDENT. */
  ["Hari Donuts (three-fund 'Total ...' Vanguard menu is a menu, not aggregates)", "20260228103447NAL0002165200001", 119600,
    { found: true, n: 3, sum: 101395 }],
  /* v204: ONE TABLE READ AS THREE, AND A PHANTOM ROW TO MAKE IT PUBLISHABLE.
   * Merus repeats its 4i page banner three times inside a 23-row schedule, so
   * the table seeds three regions (11, 4 and 8 rows). The merge that exists to
   * rejoin them ran 620 lines PAST the attachment — through the table of
   * contents and the auditor's report into the notes — and came back at ratio
   * 2.583 counting the holdings AND the fair-value note's totals of them, so
   * it lost to the 8-row FRAGMENT at 0.442. That fragment is below the 0.45
   * confidence floor; what carried it over was a row the parser then appended
   * from the note, `hierarchy Investments measured at net`, whose $10,639,220
   * is the 2025 and 2024 columns ADDED TOGETHER and appears in no filing.
   * The reader got 8 of 23 holdings and a $10.6M holding that does not exist.
   * Owner-reported. Must stay at 23 rows: that is the whole schedule, and the
   * sum is Schedule H to within 0.6%. */
  ["Merus (4i split by its own page banner; merged span must stop at the audit)",
    "20260827112658NAL0001578688001", 28530388, { found: true, n: 23 }],
  /* v111: a GENERIC TYPE as the dominant row. Premier Care's 2023 fallback
   * filing reports "Mutual Funds" at 99.4% of the sum — a category, not a
   * holding — and v110's letterhead cleanup promoted the region into the
   * confidence band (removing junk can promote a still-junky region: the
   * Galliano lesson). Assets are the CURRENT plan year's, as the fallback
   * path judges ratio. */
  ["Premier Care 2023 fallback ('Mutual Funds' at 99% is a category, stmt)", "20241007155035NAL0016364977001", 54677749,
    { found: true, stmt: true }],
  /* v112: a tiny fair-value NOTE ("Mutual funds / GIC" 3 rows, ratio ~0.99)
   * out-scored Erlanger's real 14-row menu (ratio 0.859) on the closeness
   * term alone; the post-selection swap prefers a >=7-row product-named
   * candidate in the wide band when the winner is <=4 category-named rows.
   * Controls held: Master-PSA pointers and trust-participation two-liners
   * stay non-confident (no menu candidate exists to swap to). */
  /* v131 moved this expectation by ONE ROW on purpose: the row it lost is a
   * participant-LOAN description published as a holding — "from 4.25% to 11.5% maturing through June 2029". The
   * unanchored loan guard removes 7,052 such rows from 6,970 published
   * plans (12,750,205 participants); nothing else about this specimen moved. */
  ["Erlanger (14-row menu beats the 3-row fair-value note)", "20251002152713NAL0000650817001", 236963285,
    /* v168: 13 -> 14 rows, sum 201,345,581 -> 234,792,545, ratio 0.850 ->
     * 0.991. The recovered row is `Harbor Capital Advisors, Inc. Harbor
     * Capital Appreciation` at $33,446,964 = 14.2% of this plan, deleted
     * until now by an UNANCHORED `appreciat` arm in SKIP_ROW. The ratio
     * moving to 0.991 is the evidence the row belongs; note the specimen's
     * own label has said "14-row menu" the whole time. */
    { found: true, n: 14, sum: 234792545 }],
  /* v68: the filler-column class. Before the fix, all 28 of this plan's
   * holdings were stored as "VARIABLE 1,056,601 sh" — the (c) sub-columns
   * ("N/A  VARIABLE  N/A  ... sh  #") beat the real name in column (b).
   * After: FIDELITY 500 INDEX, PIMCO REALPATH BLEND vintages, VANGUARD
   * GROWTH INDEX INSTITUTIONAL. Guards the whole SMART Local 265 class. */
  // assets corrected 2026-08-25: the specimen had been running against a rounded
  // 1.4e9 while the filing reports 2,125,326,350, which made its stored sum look
  // like ratio 1.49 instead of 0.98 and drew a spurious prefix-split repair
  ["Old Republic (N/A filler columns)", "20250911133230NAL0000243699001", 2125326350,
    { found: true, n: 30, sum: 2079074463 }],
  // v59 +1: "CREF Money Market Account | Registered Investment Companies |
  // 1,193" is a filed holding the sub-$10k residue floor used to hide
  ["UPenn Health (wrapped subtotal)", "20251015190140NAL0007224432001", 1110204528,
    { found: true, n: 31, sum: 1108625287 }],
  ["Verizon trust (class summary)", "20250922070418NAL0002030595001", 41099764177,
    { found: true, n: 12, sum: 38926187308 }],
  // v51's cluster suffix candidates unlocked this filing's REAL 27-fund
  // menu (Contrafund, TRP target dates, ratio 0.995) — the 4-row class
  // aggregate this specimen originally locked in was second-best all along
  ["CCT (real menu via suffix candidates)", "20250912103135NAL0003410034001", 139583948,
    { found: true, n: 27, sum: 138922286 }],
  ["form-only (must leave OCR open)", "20251010094924NAL0012761840001", 74759678,
    { found: false }],
  ["Cochrane (OCR-sourced menu)", "20250924093907NAL0002944403001", 19416362,
    { found: false }],
  ["TK Elevator", "20251008093049NAL0005343377001", 667683248,
    { found: true, n: 34, sum: 658091857 }],
  // v42: spaced dot-leaders (". . . .") between issuer and description
  // columns — counted as "words", they tripped the prose filter and emptied
  // the whole menu (1 junk row from a $41.5B plan)
  ["Costco (spaced leaders)", "20260723165543NAL0014354289001", 41523678630,
    // v138: ROW_CAP 80 -> 120 lets the managed-account fold see 39 more
    // positions (50 -> 89, $930M -> $1.29B); the menu rows are unchanged
    // v144: the fold runs BEFORE the display cap, so it sees all 389
    // positions ($2.10B) and the sum is the whole schedule, not the capped
    // prefix; four real T. Rowe Price trusts that sat past the cap surface
    // v193 (intentional, +$480,000): six securities whose Current Value is
    // one or two digits behind the cost column's marker were being read as
    // valueless and welding their names onto the next row; they are now rows
    // and land in the managed-account fold (420 -> 426 positions). The 35
    // MENU rows are unchanged — this is the securities flood, not the menu.
    { found: true, n: 35, sum: 40217908000 }],
  // v56: the REAL "$ in thousands" schedule ($39.3B master-trust
  // participation + $4.6B BrokerageLink) replaced a fair-value-note
  // fragment — trust-pointer flagged, so it can never display as a lineup
  ["Northrop Grumman", "20260616115726NAL0000593907005", 44357243320,
    { found: true, n: 3, sum: 43943483000 }],
  ["Kohler (trust interest)", "20251014134011NAL0002916849001", 781346186,
    { found: true, n: 1, sum: 845895707 }],
  // v43: a trust-POINTER page ("Interest in Eaton Savings Trust Master
  // Trust" + stable value) hit 3 rows at ratio 0.99 — incl. a $44k "fund"
  // that was really the sponsor's zip code — and displayed as a confident
  // lineup while the trust's real menu failed on cents-formatted values
  ["Eaton plan (trust pointer)", "20251014081726NAL0003409184002", 8394581291,
    { found: true, n: 2, sum: 8313440378 }],
  ["Eaton trust (cents values)", "20251014082229NAL0001120627001", 8537015596,
    { found: true, n: 51, sum: 8530688968 }],
  // v44: double-rendered schedule whose second rendition glues a "0" cost
  // column onto names — same-name dedup missed it and the region summed
  // both copies (ratio 2.02, lost the lineup)
  /* v131 moved this expectation by ONE ROW on purpose: the row it lost is a
   * participant-LOAN description published as a holding — "Participant's Loan Various Rates and Maturities". The
   * unanchored loan guard removes 7,052 such rows from 6,970 published
   * plans (12,750,205 participants); nothing else about this specimen moved. */
  ["Plexsys (glued-0 dedup)", "20260706150053NAL0023514192001", 36432027,
    // v145: `Standard Stable Asset Fund` and `Standard Stable Asset Fund 1`
    // at the same $1,260,327 are one holding rendered twice (a glued digit
    // the v74 key could not see); the stem key drops the second render
    { found: true, n: 30, sum: 36370333 }],
  // v44: page carry-forward subtotals ("Forward $21,786,094 ...") summed
  // across pages into a fake $197M top "fund" on a statement-page win.
  // v46: brokerage vocabulary demoted its statement region. v51's suffix
  // candidates reach the honest result: managed-account rollup (74
  // positions) + real rows (Vanguard 500, Pershing cash)
  ["Carry-forward subtotals", "20251008154534NAL0005779537001", 295570079,
    // v138: the fold sees 108 positions instead of 74, and six itemized
    // bonds that sat past the old cap now surface beside the one that
    // already did; no subtotal re-enters (the carry-forward guard's point)
    // v144: fold before the cap sees 148 positions and the section-typed
    // bonds (`Wells Fargo & Company 5.875% Due 12-31-49`) fold as securities;
    // the sum is the whole schedule less two deep `Accrued interest` /
    // `Accrued dividend` rows the cap keeps in the tail; two Transcanada
    // Trust bonds stay itemized because `trust` reads as pooled (REIT trap)
    // v145 part 2: two bonds whose names carry `transfer` mid-line (the
    // Energy Transfer trap — SKIP_ROW's unanchored `transfers?` arm) are no
    // longer skipped and join the fold — 225 -> 227 positions, +$655,835
    // v152: a coupon with a maturity date is a bond whatever noun it
    // carries — the two `Transcanada Trust 5.300% Due 03-15-77` rows join
    // the fold (9 -> 7 rows, same sum); the REIT-trap cost above is closed
    { found: true, n: 7, sum: 289159027 }],
  // v45: recordkeeper "SUMMARY OF NET TRUST ASSETS" page appended after
  // the real 4i table — same menu in ALL CAPS with cents; v43's cents fix
  // made it readable and the doubled region lost a real 29-fund menu
  /* v131 moved this expectation by ONE ROW on purpose: the row it lost is a
   * participant-LOAN description published as a holding — "interest rates of 5.25% to". The
   * unanchored loan guard removes 7,052 such rows from 6,970 published
   * plans (12,750,205 participants); nothing else about this specimen moved. */
  ["Sierra Space (rk summary after 4i)", "20251015115746NAL0005999248001", 293042847,
    { found: true, n: 28, sum: 290220425 }],
  // v46: Galliano — raw text has no readable schedule (all-scanned); its
  // OCR'd statement page ("Mutual funds" $584M > plan assets) got
  // confident when v44 removed the OTHER junk rows. Text parse must stay
  // found=false; the OCR-path fix is the STMT_ROW brokerage vocabulary.
  ["Galliano (scanned, OCR statement)", "20251013201846NAL0000931539001", 380897686,
    { found: false }],
  // v52: Empower group-annuity CODE page ("1NTSPI4", "1GGCG50") files
  // under its own SCHEDULE OF ASSETS heading and tied the real schedule
  // at ratio ~0.97 once v43 made its cents columns readable — 28 fund
  // codes displayed as names (Power Design, owner report). The code-page
  // penalty must keep the NAMED rendition winning.
  // v73 +1 row: "Northern Trust Asset Management | NT ACWI ex US IMI Fd DC NL
  // Tier 4  1,985,195" is 15 words with no $, so the whole-line prose guard
  // was eating it. Verified in the filing at line 2155; ratio 0.93 -> 0.95.
  ["Power Design (Empower code page)", "20251015163402NAL0010660226001", 79416197,
    { found: true, n: 28, sum: 75516844 }],
  // v144 NEGATIVE CONTROL: `Self-Directed Brokerage Account $214M` is a
  // HOLDING LINE that the section tracker takes for a heading; a rule that
  // folded every row under a brokerage heading swallowed the seventeen
  // Vanguard trusts after it ($11.07B, 88% of the plan) into one row with
  // the ratio untouched. The menu must stay 26 rows.
  ["U.S. Bancorp (menu after an SDBA holding line)", "20260724143732NAL0023494754001", 12980765724,
    { found: true, n: 26, sum: 12581841596 }],
  // v53: section subtotals spelled as class descriptions ("Interest in
  // common/collective trusts $4.47B", "Assets Held for Investment")
  // double-counted the whole schedule to ratio 3.0 — a clean $5.95B
  // trust menu lost (Sempra, owner report)
  ["Sempra trust (class-worded subtotals)", "20260710080100NAL0000893043001", 5960266194,
    { found: true, n: 31, sum: 5951844380 }],
  // v59 +1: "Schwab U.S. Treasury Money Fund 2,784" — the notes confirm the
  // holding ("the Plan held Schwab U.S. Treasury Money Fund of $2,784")
  ["Black Hills", "20260623190115NAL0012535394001", 933735584,
    { found: true, n: 22, sum: 911788553 }],
  /* v73 specimens — four filings whose real menus lost to a class-label or
   * house-total page. Each pins a different half of the fix; all four were
   * found by reading the v69->v71 confidence losses one by one. */
  // wide laid-out rows read as prose: twelve "GREAT GRAY CAP GROUP 20XX
  // TARGET DATE TR CL CT" rows are 16 words with no $ (Ramos Oil)
  /* v130 moved this expectation 27 -> 26 rows, ON PURPOSE, and the row it lost
   * was never a holding: Ramos files
   *   * PARTICIPANT LOANS   Interest rates range from 3.25% to 8.50%,
   *                           maturing through March 2043    -$0-   205,746
   * and the continuation line used to arrive orphaned, so "maturing through
   * March 2043" was published as a $205,746 fund. v130 reunites the wrapped
   * description with its row, the loan classifier then recognises it, and the
   * row is skipped as a loan. The twelve Great Gray rows this specimen exists
   * to protect are all still here. */
  ["Ramos Oil (wide rows read as prose)", "20260105123510NAL0007177842001", 17544597,
    { found: true, n: 26, sum: 17331980 }],
  // "Vanguard | Total Intl Bd Idx Admiral" died on the spaced-letter subtotal
  // guard's "Bd"; losing that $5,394 row broke arithmetic subtotal detection
  // downstream and doubled the region (Reliance One)
  /* v131 moved this expectation by ONE ROW on purpose: the row it lost is a
   * participant-LOAN description published as a holding — "from 4.50% to 9.50% with various maturities". The
   * unanchored loan guard removes 7,052 such rows from 6,970 published
   * plans (12,750,205 participants); nothing else about this specimen moved. */
  ["Reliance One (Total-prefixed fund name)", "20250926115624NAL0003997507001", 4979584,
    { found: true, n: 25, sum: 4741012 }],
  /* v216: a SHARED DESCRIPTION merged different funds. Polaris files each
   * Vanguard Target Retirement vintage beside "CCT lifecycle"; the vintages
   * summed into one $657,429,862 row. TopBuild did the same with 13 Fidelity
   * Freedom Index trusts ("Lifecycle fund") and its mutual funds ("Domestic
   * equity fund"). JD Machine's spelled-out empty cost column ("Not
   * required") glued onto "Mutual Fund" and merged real funds the same way.
   * Found by the SEC 11-K cross-check, whose tagged schedule lists each. */
  ["Polaris (vintages under a shared 'CCT lifecycle')", "20260817114931NAL0011954355001", 1286000000,
    { found: true, n: 33, sum: 1267315757 }],
  ["TopBuild (funds under 'Lifecycle fund' / 'Domestic equity fund')", "20260623150048NAL0005527075001", 694792405,
    { found: true, n: 26, sum: 674592317 }],
  ["JD Machine ('Not required' cost cell glued to the type)", "20260413164334NAL0014929265001", 16200000,
    { found: true, n: 30, sum: 16231901 }],
  // ...and a group proven to hold different funds splits WHOLE: abbreviated
  // identities ("Vangrd Trgt Retire 2035 Fd") under the custodian's name in
  // the description once stayed merged into a 55.5% "Voya Reitrement
  // Insurance & Annuity" row that then won the region contest (Triangle)
  /* v217: a "$ in millions" schedule keeps its one decimal ("75.6" is
   * $75,600,000, not $75,000,000), and a plan-number / exhibit header line is
   * never a holding ("ERISA Plan # 040" once read as a $40M row). */
  ["Louisiana-Pacific (millions with a decimal; 'ERISA Plan # 040' header)", "20260806111335NAL0004827874001", 594891288,
    { found: true, n: 28, sum: 578900000 }],
  ["Trinity Industries (millions with a decimal; 'Exhibit' header)", "20261013084044NAL0006470514001", 440927906,
    { found: true, n: 25, sum: 432300000 }],
  ["Triangle Chemical (half-split group must not win)", "20261012095001NAL0000838435001", 64991830,
    { found: true, n: 38, sum: 64980306 }],
  // a recordkeeper page of bare house totals ("Fidelity $8,971,947") beat the
  // filed 21-fund schedule on closeness (Producers Rice Mill)
  ["Producers Rice (house-total page)", "20251009155148NAL0006843793001", 23935999,
    { found: true, n: 10, sum: 21945392 }],
  // broken font encoding injects spaces inside words, so a per-cell word cap
  // still ate seven holdings worth $18.4M (Ebara)
  ["Ebara (spaced-letter wide rows)", "20251010185246NAL0004866995001", 53096393,
    { found: true, n: 23, sum: 52038566 }],
  /* v74 specimens, both from one filing-test batch the tester scored clean —
   * its verdicts check that stored names appear in the filing, not that they
   * are funds. Row-quality review is what found these. */
  // displayed four "holdings": two class labels and two EXPENSE lines
  // ("Advisory fees", "Professional fees"). Also the suffix-subtotal case: a
  // cash section with no subtotal of its own broke the running group, so two
  // class subtotals survived and doubled the region to ratio 1.96.
  ["St. Louis Auto Dealers (expense rows + suffix subtotal)", "20251014103524NAL0001241955001", 11319490,
    { found: true, n: 20, sum: 11080906 }],
  // "Dividend and interest income" as a holding, and "PLAN ID #002; EIN:
  // 16-1187872" read as a $1,187,872 holding
  ["Hydro-Air (EIN digits as a value)", "20251008065619NAL0005202321001", 10456947,
    { found: true, n: 15, sum: 10448933 }],
  // v74: money-market units are $1.00, so the share count equals the value and
  // lands in front of the name ("12,553,193 Money Market Fund"). Stripping it
  // makes two DIFFERENT money funds collide, so this pins both: the names are
  // clean AND Vanguard Treasury / Janus Henderson stay separate rows.
  ["Janus (share count glued to the name)", "20250917145716NAL0000658547001", 544769954,
    { found: true, n: 57, sum: 541264001 }],
  // v74: the sponsor's address block wraps across form-page lines, so the
  // ABCDEFGHI placeholder and the value land on DIFFERENT lines and the
  // line-level guard never saw it. "3326ABCDEFGHI c/o 160th Avenue SE …" was
  // this plan's 5th largest holding at $623,000 — a NAICS business code.
  ["Regency Pacific (address block as a holding)", "20251014143740NAL0004250880001", 6877199,
    { found: true, n: 28, sum: 6786907 }],
  /* v77 — the PREFIX SPLIT. Both filings print the schedule twice with no 4i
   * heading between the copies, so no candidate region covers just one and
   * every candidate double-counted. The second copy re-states the first with
   * the plan's own name prefixed and values rounded to thousands, which is why
   * neither the name view nor the value-pair view could reach them. */
  // 18 real rows summing to $7,540,902 against $7.78M, then the same funds as
  // "4 Bears Casino & Lodge 401(k) Plan AVUVX Avantis…" at $753,000, $546,000
  ["4 Bears (second rendering, plan-name prefix)", "20251013153937NAL0003409698001", 7781659,
    { found: true, n: 17, sum: 7540902 }],
  // same shape; also the filing whose Schedule H line 2d text was its largest
  // "holding" until v75
  ["Westlie Motor (rounded second rendering)", "20250821150052NAL0002159299001", 11337379,
    { found: true, n: 18, sum: 11308642 }],
  /* v220 — FOUR WAYS A CONFIDENT MENU DROPPED A HOLDING THE FILING LISTS, each
   * found by the SEC 11-K cross-check rather than by anything here, because
   * every one published at a ratio the confidence band accepts. Each sum is
   * the filing's own 4i total less loans, to the dollar or the cent. */
  // `Northern Trust Collective S&P 500` / `3,324,485  Index Fund*  …  1,056,355,076`:
  // the `500` read as a $500 holding and the $1.06B row lost its name (was 29r @ 0.665)
  ["Northern Trust (index number in a wrapped name)", "20260702092049NAL0014613409001", 3763780191,
    { found: true, n: 31, sum: 3732255892 }],
  // value on the cell's FIRST line, identity on its second: three names sat
  // one row off and BlackRock Equity Index M ($122M) vanished (was 26r @ 0.821)
  ["Spire (name printed below its value)", "20260715081429NAL0003596050001", 776989280,
    { found: true, n: 27, sum: 760079576 }],
  // Empower legend code `1P1495A` has two letters and was dropped as residue (was 12r @ 0.845)
  ["Balchem (two-letter legend code)", "20260623090836NAL0005393027001", 148038151,
    { found: true, n: 13, sum: 146125473 }],
  // same template, nineteen `1P0797A`-shaped codes: 8 of 27 holdings shown (was 8r @ 0.506)
  ["Flushing Bank (legend codes, 19 of 27 rows)", "20260601142019NAL0012101219001", 135553002,
    { found: true, n: 27, sum: 132200868 }],
  // `… BlackRock LifePath Index 2030` / `Company   1,657,330`: four vintages lost (was 24r @ 0.842)
  ["BCB Community Bank (vintage, value on the wrap line)", "20260717133549NAL0004615795001", 21848048,
    { found: true, n: 28, sum: 21488206 }],
  /* v220 COUNTER-SPECIMENS — what the new arms must NOT do. Power Design
   * (above) is the legend-page one and it fired during development: an
   * outright exemption let its legend page beat the named 4i at a near tie.
   * Top Gun: `VANGUARD INTERNATIONAL GROWTH` / `ADM  Registered Investment
   * Company  15,101` is an Admiral wrap, and the initialism arm must not
   * publish `ADM Registered Investment Company` (it did, before the
   * share-class refusal). Acuity: `Master Trust Balances  No. 067  No. 070`
   * over a four-column note table must not be read as a wrapped name — it
   * turned two $70 junk rows into $12.6M and $11.1M ones before the
   * plan-number refusal. Both pin the baseline parse exactly. */
  ["Top Gun (ADM is a share class, not an issuer)", "20251015170525NAL0006859216001", 2903758,
    { found: true, n: 23, sum: 2796048 }],
  ["Acuity (No. 070 is a plan number, not a name)", "20261014102028NAL0002695683001", 671986341,
    { found: true, n: 20, sum: 443535835 }],
  /* v220: SEVERAL FUNDS SUMMED UNDER ONE NAME — found by the SEC 11-K
   * cross-check, which tags each vintage separately. `names` must appear,
   * `noNames` must not, `maxRow` bounds the largest row (a merge returns as a
   * row above it). Every dollar was present before, so n/sum alone moved
   * little; the fabricated row is what these assert. */
  // the vintage wraps BELOW its value line ("…Retirement ** $ 136,060" / "2020
  // Trust" / blank): twelve trusts summed into $2,157,874,000
  ["v220 ConocoPhillips (name wraps below its value line)", "20260713132200NAL0000302272001", 7844774970,
    { found: true, n: 44, sum: 7761127000, maxRow: 1058562000,
      names: ["Vanguard Target Retirement 2030 Trust", "Vanguard Target Retirement Income Trust"],
      noNames: ["Vanguard Target Retirement"] }],
  // "The Vanguard Group Collective Trust - Vanguard Target Retirement 2030
  // Trust I": the type-phrase cut kept the house, thirteen trusts summed
  ["v220 BellRing (house + type + dash + fund, one cell)", "20260708130721NAL0016356643002", 60359860,
    { found: true, n: 31, sum: 59941593, maxRow: 10947946,
      names: ["Vanguard Target Retirement 2030 Trust I"], noNames: ["The Vanguard Group"] }],
  // the group's FIRST row carries no identity, so v216's pairwise proof never
  // fired and the LifePath vintages summed into "Blend of stocks, fixed income"
  ["v220 FirstEnergy (shared category description, head row without identity)", "20260728160852NAL0019747153001", 4216225284,
    { found: true, n: 78, sum: 4090218781, maxRow: 864768717,
      names: ["BLACKROCK LIFEPATH INDEX 2030 FUND W", "DODGE & COX INTERNATIONAL FUND CLASS X"] }],
  // the auditor's two-up letterhead: "Ernst & Young LLP   Tel: +1 212 773 3000"
  // in a thousands region published $3,000,000 and $6,350,000 holdings
  ["v220 S&P Global (letterhead phone/fax as holdings)", "20261008143513NAL0033980419001", 6381194000,
    { found: true, n: 30, sum: 6286374000, noNames: ["Ernst & Young LLP", "One Manhattan West"] }],
  /* COUNTER-SPECIMENS — what v220 must NOT change. Applied Industrial's
   * `LARGE CORE STOCK FUND` is a white-label menu option (the filing lists
   * its four underlying funds beneath it and the option at their sum);
   * Renasant files short names with the house in column (b) and the same fund
   * across managed sleeves, which DO sum; Amgen's managed account itemizes
   * `Amphenol Corporation Class A` under `Common and Preferred Stock` and H-E-B
   * its partnerships under `NON-PUBLICLY TRADED LPs` — deliberate roll-ups an
   * unguarded group proof split into 17 and 47 published securities. */
  ["v220 control: Applied Industrial white-label options", "20260617135239NAL0002893008001", 935908846,
    { found: true, n: 33, sum: 926877867, names: ["LARGE CORE STOCK FUND", "LARGE GROWTH STOCK FUND"] }],
  ["v220 control: Renasant short names, sleeves sum", "20260624170152NAL0010186784001", 387525228,
    { found: true, n: 48, sum: 345548000, maxRow: 26082000 }],
  ["v220 control: Amgen managed-account roll-up stays one row", "20261008142254NAL0016178787001", 8956404644,
    { found: true, n: 24, sum: 8911871043, names: ["Common and Preferred Stock"] }],
  ["v220 control: H-E-B partnership roll-up stays one row", "20261012174537NAL0003178993001", 5083060496,
    { found: true, n: 34, sum: 4970271935, names: ["NON-PUBLICLY TRADED LPs"] }],
  /* v222: JUNK ROWS from the 2026-12-23 scored draw (docs/accuracy-log.md
   * 2026-12-25). Each `noNames` entry is the row v221 published. */
  // the fair-value note's label, its 2025 + 2024 figures ADDED ($27,957,904);
  // the 4i names the holding GALLIARD STBLE RTN C at 13,141,911
  ["v222 Whataburger (fair-value note label as a holding)", "20260916164455NAL0004450704001", 301863882,
    { found: true, n: 26, sum: 283147261, names: ["GALLIARD STBLE RTN C"], noNames: ["Investments measure at NAV(A)"] }],
  // the whole "menu" is the master trust's fair-value note: the NAV label at
  // 86.8% beside category captions — removing it takes the parse out of the band
  ["v222 Eli Lilly (a published menu that was the fair-value note)", "20260930165558NAL0011666275001", 15623922586,
    { found: true, n: 8, sum: 2699062564, noNames: ["measured at NAV"] }],
  // line 4a's "Check here if late participant loan Repayments are included"
  // caption, valued at the LATE CONTRIBUTIONS ($96,135; loans are $225,050)
  ["v222 Terrible Herbst (line-4a repayment caption as a loan)", "20261015122949NAL0003984195001", 10167076,
    { found: true, n: 18, sum: 9877617, noNames: ["Repayments are"] }],
  ["v222 Mfib (repayment caption with its amount glued on)", "20251230091711NAL0010413715001", 5289090,
    { found: true, n: 18, sum: 5183939, noNames: ["Repayments are included: $519,719"] }],
  // `Mutual Fund   6,975,899   a`: the share count and the cost footnote kept
  // the description from reading as type-only, so it won the NAME
  ["v222 Omnicom (description cell published as the name)", "20261103112814NAL0012301008001", 4965272607,
    { found: true, n: 30, sum: 4915757108, maxRow: 707678562,
      names: ["T. Rowe Price Institutional Large Cap Value Fund", "Fidelity Freedom Blend 2050", "Spartan 500 Index Pool Class D"],
      noNames: ["Mutual Fund 6,975,899 a", "Common/Collective Trust 10,541,597 a"] }],
  // `Dodge & Cox | Income` published as the bare house; `Northern | Global
  // Real Estate` must keep the v67 reading (name from the description)
  ["v222 Priority Ambulance (house + one-word product)", "20261124152510NAL0016290433001", 33026425,
    { found: true, n: 27, sum: 32048526, names: ["Dodge & Cox Income", "Global Real Estate", "Moderate R6"], noNames: ["Dodge & Cox"] }],
  /* COUNTER-SPECIMENS — what v222 must NOT change. Svp Sewing's two Dodge &
   * Cox rows were already told apart by the v160 collision split (`Stock
   * Fund` / `International`), and composing ONE of them must not leave the
   * other bare. Huntington Learning's `Investments valued at NAV Morley Stable
   * Value` is the caption WELDED onto the real $123,164 holding (the 4i's
   * Morley row) — `isFvNoteLabel`'s residue test is the only thing sparing it. */
  ["v222 control: Svp Sewing — both Dodge & Cox rows keep their product", "20260728151325NAL0023660336001", 20099437,
    { found: true, n: 31, sum: 20037479, names: ["Dodge & Cox Stock Fund", "Dodge & Cox International", "Fidelity Contrafund"], noNames: ["Dodge & Cox"] }],
  ["v222 control: Huntington Learning — a fund welded to the NAV caption survives", "20260918165508NAL0005569569001", 14192579,
    { found: true, n: 23, sum: 14020003, names: ["Investments valued at NAV Morley Stable Value"] }],
  /* v224: ROW-CORRECTNESS pins from the 2026-12-25/26 integrity draws
   * (docs/accuracy-log.md 2026-12-27). Each `noNames` entry is the row v223
   * published. */
  // a wrapped class line welded onto the NEXT row: nine `Trust Vanguard …`
  // names, and an annuity owner's name merged into a $101M Vanguard fund
  // that published as "Participant brokerage holdings (2 positions)"
  ["v224 Nelnet (wrapped class line attached to the row ABOVE)", "20260929094829NAL0019246896001", 808463883,
    { found: true, n: 31, sum: 808455128, maxRow: 101066278,
      names: ["Vanguard Growth Index Fund Instl", "Vanguard Mid Cap Growth Index Fund Admiral Shares", "Vanguard Target Retirement 2050 Trust II"],
      noNames: ["Participant brokerage holdings (2 positions)", "Trust Vanguard Target Retirement 2050 Trust II", "Admiral Vanguard Emerging Markets Stock Index Fund"] }],
  // the same shift in the DESCRIPTION column, each with a sourced fee: VIMAX
  // where the filing says Institutional, VSCIX where it says Admiral
  ["v224 Lineage (wrapped class line, description column)", "20261014121446NAL0006934032001", 591954766,
    { found: true, n: 29, sum: 566732361,
      names: ["Vanguard Mid-Cap Index Fund Institutional Shares", "Vanguard Small-Cap Index Fund Admiral Shares", "Pioneer Strategic Income Fund; Class K", "MFS Mid Cap Value Fund; Class 2W"],
      noNames: ["Retail Class Vanguard Mid-Cap Index Fund", "Institutional Shares Vanguard Small-Cap Index Fund"] }],
  // `Institutional Shares BlackRock Small Cap Value Fund II` reached PPVIX
  // (Principal); `Premium Class` dropped off Fidelity Government MM (SPAXX)
  ["v224 Amentum (wrapped class line + identity wrap)", "20261012085016NAL0000790339001", 4900959807,
    { found: true, n: 32, sum: 2927441320,
      names: ["BlackRock Small Cap Value Fund II Institutional Shares", "Fidelity Government Money Market Premium Class", "Victory Sycamore Established Value Fund Class R6"],
      noNames: ["Institutional Shares BlackRock Small Cap Value Fund II", "Fund Class R6 Vanguard Real Estate Index Fund"] }],
  // the 4i read together with its "Appendix to Schedule H, Line 4i": the
  // $4.38B State Street fund and the $602M stock counted twice, appendix
  // fragments in place of the white-label funds; the sum is the filing's
  // own "Total investments 14,436,378,403"
  ["v224 Capital One (schedule + its appendix, read once)", "20260908121459NAL0002933393001", 18348489170,
    { found: true, n: 30, sum: 14436378403,
      names: ["U.S. Small/Mid Cap Equity Fund", "International Equity Fund", "State Street S&P 500 Index Fund"],
      noNames: ["$4,377,590,614.97 857444590 Series Fund", "FINANCIAL CORP", "ICB482000", "CO AMERICA ACT", "Self-managed funds"] }],
  // a trustee income statement's sale-proceeds caption, ten accounts summed
  ["v224 Delta DC master trust (income caption as a $7.8B holding)", "20261014141202NAL0006248755001", 43193314761,
    { found: true, n: 61, sum: 34405434945,
      noNames: ["NET GAIN(LOSS) ON SALE OF ASSETS AGGREGATE PROCEEDS", "AGGREGATE PROCEEDS"] }],
  /* COUNTER-SPECIMENS — what v224 must NOT change. Museum of Flight files the
   * sponsor in column (b), the fund in (c) and the TYPE on the line below
   * (`Registered Investment Company`); Iberia files a two-line type
   * (`Participation in an insurance company pooled` / `separate account (group
   * annuity contract)`). Appending either type line to the row above moved the
   * name to the wrong column and MERGED the menus (Museum 52 -> 45 rows, Iberia
   * 35 -> 9), so a multi-word type line leaves the group as filed. */
  ["v224 control: Museum of Flight — type line below the fund stays put", "20261013173815NAL0008171538001", 17687215,
    { found: true, n: 52, sum: 17527172, names: ["Mid Cap Strategic Gwth", "Mid Cap Index Fund"] }],
  ["v224 control: Iberia — two-line pooled-account type stays put", "20260313111547NAL0008904210001", 11831959,
    { found: true, n: 35, sum: 11740306, names: ["JH Lifetime Blend 2045", "JH Lifetime Blend 2025"] }],
];

const work = mkdtempSync(path.join(tmpdir(), "gate-"));
/* Remove the specimen PDFs on exit. The gate never did, and 100 local runs
 * in one day left 100 `gate-*` directories of 233 MB each — 23 GB — which
 * filled the sandbox disk twice on 2026-09-17. On a CI runner the leak is
 * invisible; locally every gate run must leave nothing behind. */
process.on("exit", () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* nothing to clean */ } });
let failed = 0;

for (const [label, ack, assets, expect] of SPECIMENS) {
  const url = `https://efast2-filings-public.s3.amazonaws.com/prd/${ack.slice(0, 4)}/${ack.slice(4, 6)}/${ack.slice(6, 8)}/${ack}.pdf`;
  const pdf = path.join(work, ack + ".pdf");
  let text = null;
  for (let attempt = 0; attempt < 3 && text === null; attempt++) {
    try {
      execFileSync("curl", ["-sf", "--retry", "2", "-o", pdf, url]);
      text = execFileSync("pdftotext", ["-layout", "-q", pdf, "-"],
        { encoding: "utf8", maxBuffer: 200 * 1024 * 1024 });
    } catch { await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); }
  }
  if (text === null) {
    // an unreachable specimen must not block the pipeline — S3 removals
    // happen (withdrawn filings); report loudly and move on
    console.log(`GATE SKIP  ${label}: specimen unreachable after retries`);
    continue;
  }
  /* v220 `sponsor` / `has` / `lacks`: a ROW-CORRECTNESS pin. Row count and
   * sum cannot see a junk row that replaced a real one at a similar value, nor
   * a real holding folded into a parser-made aggregate — the fold preserves
   * the sum by construction. `has` names rows that must be present exactly;
   * `lacks` names that must not be (a string matches exactly, a /regex/ by
   * test). `sponsor` is passed because the employer-stock test reads it. */
  const p = parse4i(text, assets, expect.sponsor || "", "");
  const n = (p.funds || []).length;
  const sum = (p.funds || []).reduce((s, f) => s + (f.value || 0), 0);
  /* `stmt` lets a specimen assert that a parse must NOT be publishable. Some
   * of the worst defects are not a wrong row count but a plausible-looking
   * lineup that should never have been shown at all — Comcast's filing has no
   * 4i table and we published five rows off its Statement of Net Assets. Row
   * count and sum cannot express that; the flag can. */
  let ok = p.found === expect.found &&
    (expect.n === undefined || n === expect.n) &&
    (expect.sum === undefined || sum === expect.sum) &&
    (expect.stmt === undefined || !!p.stmt === expect.stmt);
  let rowNote = "";
  if (expect.has || expect.lacks) {
    const names = (p.funds || []).map((f) => String(f.name));
    const hit = (pat) => (pat instanceof RegExp ? names.some((x) => pat.test(x)) : names.includes(pat));
    const missing = (expect.has || []).filter((x) => !hit(x));
    const present = (expect.lacks || []).filter((x) => hit(x));
    if (missing.length || present.length) {
      ok = false;
      rowNote = (missing.length ? ` MISSING ${missing.map(String).join(" | ")}` : "") + (present.length ? ` PRESENT ${present.map(String).join(" | ")}` : "");
    }
  }
  /* v219 `twin`: counts of rows carrying `fullName` / `series`, plus named
   * pairs. A 0/0 expectation is the counter-specimen: a filing with ONE
   * schedule (or whose twin is the abbreviation) must gain nothing. */
  let twinNote = "";
  if (ok && expect.twin) {
    const fs = p.funds || [];
    const nF = fs.filter((f) => f.fullName).length, nS = fs.filter((f) => f.series).length;
    let tOk = nF === expect.twin.fullName && nS === expect.twin.series;
    if (tOk && expect.twin.pair) tOk = fs.some((f) => f.name === expect.twin.pair[0] && f.fullName === expect.twin.pair[1]);
    if (tOk && expect.twin.seriesOf) tOk = fs.some((f) => f.name === expect.twin.seriesOf[0] && f.series === expect.twin.seriesOf[1]);
    twinNote = ` twin=${nF}/${nS}` + (tOk ? "" : ` (expected twin=${expect.twin.fullName}/${expect.twin.series}${expect.twin.pair ? " with named pairs" : ""})`);
    if (!tOk) ok = false;
  }
  /* v220 `names` / `noNames` / `maxRow`: a merge keeps n and sum plausible and
   * shows up only as a row that is in no filing — so name it. */
  let nameNote = "";
  if (ok && (expect.names || expect.noNames || expect.maxRow)) {
    const fs = p.funds || [];
    const have = new Set(fs.map((f) => String(f.name)));
    const miss = (expect.names || []).filter((x) => !have.has(x));
    const bad = (expect.noNames || []).filter((x) => have.has(x));
    const mx = Math.max(0, ...fs.map((f) => +f.value || 0));
    if (miss.length) nameNote += ` MISSING ${JSON.stringify(miss)}`;
    if (bad.length) nameNote += ` FORBIDDEN ${JSON.stringify(bad)}`;
    if (expect.maxRow && mx > expect.maxRow) nameNote += ` maxRow ${mx} > ${expect.maxRow}`;
    if (nameNote) ok = false;
  }
  console.log(`GATE ${ok ? "OK  " : "FAIL"} ${label}: found=${p.found} n=${n} sum=${sum}${twinNote}${rowNote}${nameNote}` +
    (expect.stmt === undefined ? "" : ` stmt=${!!p.stmt}`) +
    (ok ? "" : ` (expected found=${expect.found} n=${expect.n ?? "-"} sum=${expect.sum ?? "-"}${expect.stmt === undefined ? "" : ` stmt=${expect.stmt}`})`));
  if (!ok) failed++;
}

for (const [label, ack, expect, sponsor] of FEATURE_SPECIMENS) {
  const url = `https://efast2-filings-public.s3.amazonaws.com/prd/${ack.slice(0, 4)}/${ack.slice(4, 6)}/${ack.slice(6, 8)}/${ack}.pdf`;
  const pdf = path.join(work, ack + ".pdf");
  let text = null;
  for (let attempt = 0; attempt < 3 && text === null; attempt++) {
    try {
      execFileSync("curl", ["-sf", "--retry", "2", "-o", pdf, url]);
      text = execFileSync("pdftotext", ["-layout", "-q", pdf, "-"],
        { encoding: "utf8", maxBuffer: 200 * 1024 * 1024 });
    } catch { await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); }
  }
  if (text === null) { console.log(`GATE SKIP  ${label}: specimen unreachable after retries`); continue; }
  /* v209: THE GATE WAS CALLING THIS WITH ONE FEWER ARGUMENT THAN PRODUCTION
   * DOES. `fetch-4i.mjs` calls
   *   extractPlanFeatures(text, plan.sponsorName || plan.label || "", planYear)
   * and this loop called `extractPlanFeatures(text)`, so every path that reads
   * the sponsor's name was being measured with it empty — *measure through the
   * function the caller calls, WITH THE ARGUMENT THE CALLER PASSES*, which is
   * on this record at least six times. It surfaced as two v209 specimens
   * failing here while passing in a harness that did pass the name.
   *
   * The name is carried in the specimen row rather than looked up, on purpose:
   * this gate runs BEFORE build-data.mjs in the prep job, so a store lookup
   * would read the PREVIOUS run's plans-all.json, and a specimen whose input
   * depends on data the gate is meant to protect is not a pin. Specimens that
   * declare no name keep passing "" and therefore keep their exact previous
   * verdicts — this change adds an argument where a specimen asks for it and
   * nowhere else. */
  const ff = extractPlanFeatures(text, sponsor || "") || {};
  // a match specimen asserts the match label (and that its quote survives) —
  // the same loop, a different field
  if ("match" in expect) {
    const gotM = ff.match || null;
    let okM = gotM === expect.match && (expect.match === null || !!ff.matchText);
    /* v205: `quote` works here exactly as it does on the vesting branch below.
     * It did not before, and the match branch `continue`d past it — so a
     * specimen pinning "no formula AND no quote" asserted only the formula,
     * which is the same shape as the two-month hole the comment below records.
     * The v205 counter-specimens need it: their defect WAS a junk quote (a
     * Statement of Changes line caption, and a participating employer whose
     * name is "COLLEGE MATCH"), and no formula assertion can see one. */
    if (okM && "quote" in expect) okM = expect.quote === null ? !ff.matchText : !!ff.matchText;
    console.log(`GATE ${okM ? "OK  " : "FAIL"} ${label}: match=${gotM === null ? "(none)" : gotM}` +
      (`quote` in expect ? ` quote=${ff.matchText ? "yes" : "(none)"}` : "") +
      (okM ? "" : ` (expected ${expect.match === null ? "(none)" : expect.match}${ff.matchText || !("quote" in expect) ? "" : ", quote missing"})`));
    if (!okM) failed++;
    continue;
  }
  /* v124: any OTHER feature — roth, loans, autoEnroll, eligibility. Before
   * this the table spoke only "match" and "vesting", so the assertion that
   * would have caught the qualified-Roth miss could not be written down.
   * Demands the quote too: a flag with no filed sentence behind it is the one
   * thing this project must never publish. */
  /* `quote` is NOT an "other feature" — it is a modifier on the vesting
   * assertion below, and leaving it out of this exclusion list meant any
   * specimen carrying it was routed through this branch instead. FOUND
   * 2026-10-09 BY A NEW SPECIMEN FAILING: v203 pinned Ambrosia Qsr as
   * `{vesting: null, quote: true}` and the gate read `ff.quote` — undefined —
   * against `true` and failed a correct parse. Worse in the other direction:
   * the v82 specimen `{vesting: null, quote: null}` has been taking this path
   * since 2026-08, where `got === want` is `null === null` and passes
   * UNCONDITIONALLY — so for two months that specimen asserted neither its
   * label nor its quote while printing `GATE OK`. *A gate that passes for the
   * wrong reason is worse than no gate*, and the tell was in its own output
   * line: it printed `quote=(none)` with no `vesting=` in front of it. */
  const otherKey = Object.keys(expect).find((k) => k !== "match" && k !== "vesting" && k !== "quote");
  if (otherKey) {
    const got = ff[otherKey] === undefined ? null : ff[otherKey];
    const want = expect[otherKey];
    const quoteKey = otherKey + "Text";
    /* v221: `safeHarbor` is a TYPE read from the contribution sentences and has
     * no quote field of its own; demanding one would fail every correct parse */
    const okO = got === want && (want === null || otherKey === "safeHarbor" || !!ff[quoteKey]);
    console.log(`GATE ${okO ? "OK  " : "FAIL"} ${label}: ${otherKey}=${got === null ? "(none)" : got}` +
      (okO ? "" : ` (expected ${want === null ? "(none)" : want}${ff[quoteKey] ? "" : ", quote missing"})`));
    if (!okO) failed++;
    continue;
  }
  const got = ff.vesting || null;
  const gotQuote = ff.vestingText || null;
  let ok = expect.vesting === null ? got === null : got === expect.vesting;
  // `quote: null` asserts NO quote either — a change that restores a
  // wrong-topic quote passes the vesting check and must still fail here
  if (ok && "quote" in expect) ok = expect.quote === null ? gotQuote === null : !!gotQuote;
  console.log(`GATE ${ok ? "OK  " : "FAIL"} ${label}: vesting=${got === null ? "(none)" : got}` +
    ("quote" in expect ? ` quote=${gotQuote === null ? "(none)" : "present"}` : "") +
    (ok ? "" : ` (expected ${expect.vesting === null ? "(none)" : expect.vesting}${"quote" in expect ? ` / quote ${expect.quote === null ? "(none)" : "present"}` : ""})`));
  if (!ok) failed++;
}

/* SHAPE CONTRACT (2026-09-10). parse4i must always return a `funds` ARRAY,
 * including from its not-found exits. This is not decoration: fetch-4i's OCR
 * trigger calls isConfident(parsed) before checking .found, and when `funds`
 * was absent that threw a TypeError on every filing whose schedule could not
 * be located — 11,366 per run, $548B, 9.68M participants, misfiled as
 * download failures for three runs, and the same throw destroyed the
 * prior-year rescue behind Lowe's 31-fund menu.
 *
 * No filing needed: text that cannot contain a 4i schedule exercises exactly
 * the exits that used to omit the field. */
for (const [label, text] of [
  ["empty input", ""],
  ["prose with no schedule", "This page is ordinary prose and carries no schedule of assets at all."],
  ["4i heading but no table", "Schedule H, line 4i — Schedule of Assets (Held at End of Year)\n\n(none reported)"],
]) {
  const p = parse4i(text, 1e6, "Test Sponsor", "");
  const ok = p && Array.isArray(p.funds);
  console.log(`GATE ${ok ? "OK  " : "FAIL"} shape contract — ${label}: found=${p && p.found} funds=${ok ? `array(${p.funds.length})` : typeof (p && p.funds)}`);
  if (!ok) failed++;
}

/* THE FROZEN PREDICATE NOW EXISTS THREE TIMES: lib-4i (the parser),
 * lib-disclose (the static pages) and app.js (the browser). The smoke test
 * ties the last two together; this ties the parser to them. Three copies of a
 * rule is how the match-quote guard came to publish a false heading on 615
 * pages, so every copy gets a tether. */
{
  const { frozenClaimOk } = await import("./lib-disclose.mjs");
  const pairs = [
    ["As amended on December 31, 2024, the Plan was frozen and all participants of the Plan became fully vested.", "Hanes Companies, Inc."],
    ["As of December 31, 2024, the Hanes Retirement Plan was frozen.", "Leggett & Platt, Incorporated"],
    ["The Solar Energy World 401k plan was frozen to new contributions as of January 31, 2025.", "Comcast Corporation"],
    ["A participant will become 100 percent vested in the event the Company permanently discontinues contributions to the Plan.", "Honeywell International Inc"],
    ["As of January 1, 2025, the Plan was frozen, and employees became eligible to participate in the Cayuga Health 401(k).", "Cayuga Medical Associates"],
    ["The Plan was terminated effective December 31, 2023.", "Capital Region Medical"],
    ["The TDA Plan was frozen December 31, 2008 and no further contributions were made.", "St. Ambrose University"],
  ];
  let drift = 0;
  for (const [t, sp] of pairs) {
    const parserSide = frozenClaimIsAboutThisPlan(t, sp);
    const displaySide = frozenClaimOk(true, t, sp);
    if (parserSide !== displaySide) {
      drift++;
      console.log(`GATE FAIL frozen predicate drift — parser ${parserSide} vs display ${displaySide}: "${t.slice(0, 80)}"`);
    }
  }
  console.log(`GATE ${drift ? "FAIL" : "OK  "} frozen predicate: lib-4i and lib-disclose agree on ${pairs.length - drift}/${pairs.length} pinned filings`);
  if (drift) failed++;
}

if (failed) {
  console.error(`\nparser gate: ${failed} specimen(s) regressed — refusing to parse the universe.`);
  console.error("If the change is intentional, update the expectation in scripts/parser-gate.mjs in the same commit.");
  process.exit(1);
}
console.log("\nparser gate: all specimens green");
