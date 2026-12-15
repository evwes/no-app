/* Regenerate app.js's twin of `isGenericTypeName` FROM lib-4i, never by hand.
 *
 * THE RULE THIS FILE EXISTS TO ENFORCE, now stated because four twins have
 * been lost to three regenerations: A PREDICATE app.js TWINS IS SLICED HERE ON
 * THE DAY IT SHIPS, AND NEVER TYPED INTO app.js. `isCollectiveTrustName` and
 * `isLoanAnswerRow` (2026-09-30), then `isLoanVocabularyRow` and
 * `isBankDepositRow` (2026-10-01), were each hand-written INTO the generated
 * block and each deleted by the next run of this generator — because a
 * generator that edits a block in place deletes anything a later hand-edit
 * puts inside its boundaries. The smoke tether caught all four on the very
 * next change, which is the argument for the tether and not an excuse for the
 * habit: between the edit and the catch, the published page lost a suppressor
 * with nothing saying so. Adding a slice costs five lines — the constant's
 * start marker, the function's end marker, the block line, the window hook in
 * MARK_ENDS, and a drift probe.
 *
 * WHY THIS LIVES IN THE REPO, which is the lesson that put it here: it lived
 * in a session scratchpad, a container restart wiped it, and the next change
 * to lib-4i's derivation arrived with no way to regenerate the copy that must
 * track it. A generator the published page depends on is not a scratch file.
 * Twice now that directory has been cleared mid-session.
 *
 * lib-4i builds GENERIC_TYPE_ANY and GENERIC_TYPE_DESPACED from
 * GENERIC_TYPE_NAME by asserted string replacements — they are DERIVED
 * patterns, and transcribing a derived pattern is the move this record says
 * produces wrong answers. So take the COMPILED sources at runtime and write
 * them into app.js as literals. `smoke-test.mjs` then ties the two together,
 * so a change to the derivation shows up as drift rather than as silence.
 *
 * Run it after ANY change to GENERIC_TYPE_NAME, GENERIC_DECO,
 * stripGenericDecoration or isGenericTypeName:
 *     node scripts/gen-generic-twin.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { GENERIC_TYPE_ANY, GENERIC_TYPE_DESPACED, isGenericTypeName,
  isTypoGenericTypeName, gtaLanguage, GTA_MIN_TYPO_LEN } from "./lib-4i.mjs";
import { isValuationNoteRow,
  isNamelessFundRow, isLoanDescriptionRow, isAnnuityContractRow,
  annuityFeeIsGuaranteeOnly, isInvestmentContractRow, isMistypedStockRow,
  mistypedStockFeeIsGuaranteeOnly, issuerPricedER, isCollectiveTrustName,
  isLoanAnswerRow, isLoanVocabularyRow, isLoanAccountRow, isBankDepositRow,
  employerStockSymbolOk, sponsorNameKey, trustScheduleDMenu,
  hasNoFundIdentity, isLabelOnlyName, isSentenceRow, isNonIssuerCell,
  isScheduleHCaption, cleanFiledName, isDateHeaderRow,
  isForfeitureAccountRow, shareClassToken } from "./lib-disclose.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const lib = readFileSync(ROOT + "scripts/lib-4i.mjs", "utf8");
const dis = readFileSync(ROOT + "scripts/lib-disclose.mjs", "utf8");

/* the decoration table, read as TEXT so its arms cannot be retyped */
const ds = lib.indexOf("const GENERIC_DECO = [");
const de = lib.indexOf("];", ds) + 2;
if (ds < 0 || de < 2) throw new Error("gen-generic-twin: GENERIC_DECO markers moved in lib-4i");
const deco = lib.slice(ds, de);

/* v196: `isGenericTypeName`'s BODY, extracted VERBATIM rather than retyped.
 * It was retyped here — two `return` lines copied by hand — and that is the one
 * hand-maintained piece in a generator whose whole purpose is that nothing is
 * hand-maintained. Adding v196's empty-remainder arm to lib-4i would have left
 * the twin one arm short, and the drift check below only catches that if a probe
 * name happens to REACH the new arm, which is the failure v189 paid for. */
const gs = lib.indexOf("export function isGenericTypeName(");
if (gs < 0) throw new Error("gen-generic-twin: isGenericTypeName moved in lib-4i");
const ge = lib.indexOf("\n}\n", gs) + 3;
if (ge < 3) throw new Error("gen-generic-twin: isGenericTypeName's body has no closing brace in lib-4i");
const genericfn = lib.slice(gs, ge).replace(/^export /, "");

/* v197: the one-edit arm, and it travels as TWO verbatim function bodies plus
 * ONE derived literal — the same split the compiled regex sources above
 * already use. `gtaLanguage` enumerates GTA_SOURCE's finite language by
 * recursive descent over regex syntax; shipping that enumerator to the browser
 * would put a parser in the page to rebuild a list that cannot change without
 * a regeneration, so the TERMS are emitted as data and the drift check is what
 * polices them. `oneEdit` and `isTypoGenericTypeName` are sliced, because they
 * are the rule. */
const oes = lib.indexOf("export function oneEdit(");
if (oes < 0) throw new Error("gen-generic-twin: oneEdit moved in lib-4i");
const oneedit = lib.slice(oes, lib.indexOf("\n}\n", oes) + 3).replace(/^export /, "");
const tgs = lib.indexOf("export function isTypoGenericTypeName(");
if (tgs < 0) throw new Error("gen-generic-twin: isTypoGenericTypeName moved in lib-4i");
const typofn = lib.slice(tgs, lib.indexOf("\n}\n", tgs) + 3).replace(/^export /, "");
/* derived HERE from the same enumerator lib-4i uses, so the emitted list is
 * never a hand-kept copy; it is asserted non-trivial for the same reason every
 * other derivation in lib-4i is — a silent empty list would make the arm inert
 * in the browser while the module-side tests all passed. */
const GTA_TYPO_TERMS = [...new Set(gtaLanguage().map((t) => t.toLowerCase().replace(/[^a-z]/g, "")))]
  .filter((t) => t.length >= GTA_MIN_TYPO_LEN);
if (GTA_TYPO_TERMS.length < 100) throw new Error(`gen-generic-twin: only ${GTA_TYPO_TERMS.length} typo terms — the enumeration is a silent no-op`);

/* AND THE FOUR TWINS THAT WERE INSIDE THIS BLOCK'S BOUNDARIES WITHOUT BEING
 * SLICED HERE — found 2026-10-04 while adding the fifth, and this is the same
 * failure this file's header records four times, except that it had become
 * SYSTEMATIC rather than incidental: `hasNoFundIdentity` (2026-10-03),
 * `isLabelOnlyName`, `isSentenceRow` and `isNonIssuerCell` (all 2026-10-04)
 * were each hand-written into app.js between MARK_S and the end marker, so
 * ANY run of this generator deleted all four — together with BOTH
 * compositions, replacing the composed `isGenericName` with the bare
 * `isGenericTypeName` and removing `nameIsGeneric` outright. Measured on the
 * tree of the day: 263 deletions, 7 insertions. That un-publishes four
 * suppressors covering roughly 1,088 published rows and 2.5M participants.
 *
 * It would not have been silent — `nameIsGeneric` and `isNonIssuerCell` are
 * called from the row block, so the page would throw and smoke-test would go
 * red — but a generator that breaks the page on every run is a landmine, not
 * a guard, and the next person to regenerate after a lib-4i change would have
 * had to diagnose four unrelated deletions. The durable answer is the one the
 * header already states: slice it HERE.
 *
 * They travel as the existing slices do, from the CONSTANT that is the rule to
 * the end of the exported function, so a vocabulary can never be retyped. The
 * prose above each constant stays in lib-disclose and no longer ships to the
 * browser, which is why this regeneration shrinks app.js. */
const nis = dis.indexOf("const NO_IDENTITY_FILLER = ");
if (nis < 0) throw new Error("gen-generic-twin: NO_IDENTITY_FILLER moved in lib-disclose");
const nie = dis.indexOf("\n}\n", dis.indexOf("export function hasNoFundIdentity(")) + 3;
if (nie < 3) throw new Error("gen-generic-twin: hasNoFundIdentity moved in lib-disclose");
const noidentity = dis.slice(nis, nie).replace(/^export /gm, "");

const los = dis.indexOf("const LABEL_ONLY_WORD = ");
if (los < 0) throw new Error("gen-generic-twin: LABEL_ONLY_WORD moved in lib-disclose");
const loe = dis.indexOf("\n}\n", dis.indexOf("export function isLabelOnlyName(")) + 3;
if (loe < 3) throw new Error("gen-generic-twin: isLabelOnlyName moved in lib-disclose");
const labelonly = dis.slice(los, loe).replace(/^export /gm, "");

const ses = dis.indexOf("const SENTENCE_PREDICATE = ");
if (ses < 0) throw new Error("gen-generic-twin: SENTENCE_PREDICATE moved in lib-disclose");
const see = dis.indexOf("\n}\n", dis.indexOf("export function isSentenceRow(")) + 3;
if (see < 3) throw new Error("gen-generic-twin: isSentenceRow moved in lib-disclose");
const sentence = dis.slice(ses, see).replace(/^export /gm, "");

const nos = dis.indexOf("const NON_ISSUER_FURNITURE = ");
if (nos < 0) throw new Error("gen-generic-twin: NON_ISSUER_FURNITURE moved in lib-disclose");
const noe = dis.indexOf("\n}\n", dis.indexOf("export function isNonIssuerCell(")) + 3;
if (noe < 3) throw new Error("gen-generic-twin: isNonIssuerCell moved in lib-disclose");
const nonissuer = dis.slice(nos, noe).replace(/^export /gm, "");

/* AND THE AUDITOR'S VALUATION NOTE, sliced on the day it ships (2026-11-06).
 * `isNamelessFundRow` is extracted VERBATIM above and now CALLS this, so
 * without the slice the twin references an undefined symbol and every page
 * throws — the exact landmine this header was written about. The slice runs
 * from the TRIGGER constant through `isValuationNoteRow`, carrying `VN_WORD`,
 * `vnNorm` and `valuationNoteResidue` with it, so the vocabulary can never be
 * retyped into app.js. */
const vns = dis.indexOf("const VN_TRIGGER = ");
if (vns < 0) throw new Error("gen-generic-twin: VN_TRIGGER moved in lib-disclose");
const vne = dis.indexOf("\n}\n", dis.indexOf("export function isValuationNoteRow(")) + 3;
if (vne < 3) throw new Error("gen-generic-twin: isValuationNoteRow moved in lib-disclose");
if (vne <= vns) throw new Error("gen-generic-twin: valuation-note slice is inverted");
const valnote = dis.slice(vns, vne).replace(/^export /gm, "");

/* AND THE FIFTH, SLICED ON THE DAY IT SHIPS: the Schedule H asset-class
 * caption with no type cell (2026-10-04). The VOCABULARY is the rule — every
 * token of the name must come from Schedule H's own caption words, and every
 * token left OUT is a measured protection (`fund` keeps =DFREX on 581,803
 * readers, `assets` keeps `OTHER ASSETS` on 317,547, `index` keeps `US Bond
 * Index` on 947,172) — so a retyped alternation would change which rows the
 * page qualifies and nowhere else. The assembled-regex NOTE travels with it
 * because the quantifier it warns about is what made the first draft miss its
 * own motivating row. */
const cps = dis.indexOf("const CAPTION_WORD = ");
if (cps < 0) throw new Error("gen-generic-twin: CAPTION_WORD moved in lib-disclose");
const cpe = dis.indexOf("\n}\n", dis.indexOf("export function isScheduleHCaption(")) + 3;
if (cpe < 3) throw new Error("gen-generic-twin: isScheduleHCaption moved in lib-disclose");
const caption = dis.slice(cps, cpe).replace(/^export /gm, "");

/* THE SHARE CLASS A NAME STATES, sliced on the day the per-row gate ships
 * (2026-11-16). The page compares this against the `cls` the sourced asset
 * carries, and a published fee turns on the two agreeing — so a retyped copy
 * here would silently re-decide which of 695,144 rows may be priced. The slice
 * runs from the ALIAS table, because the aliases ARE the rule: without them
 * "Institutional" and "Inst'l" read as different classes and every Vanguard
 * row would withhold. */
const scs = dis.indexOf("export const SHARE_CLASS_ALIAS = ");
if (scs < 0) throw new Error("gen-generic-twin: SHARE_CLASS_ALIAS moved in lib-disclose");
/* The slice now runs through `statedInstitutionalFix`, which sits directly
 * below shareClassToken and calls it: one block, so the correction and the
 * token it is keyed on cannot be regenerated apart. */
const sce = dis.indexOf("\n}\n", dis.indexOf("export function statedInstitutionalFix(")) + 3;
if (sce < 3) throw new Error("gen-generic-twin: shareClassToken moved in lib-disclose");
if (sce <= scs) throw new Error("gen-generic-twin: share-class slice is inverted");
const shareclass = dis.slice(scs, sce).replace(/^export /gm, "");

/* `isNamelessFundRow` extracted VERBATIM from lib-disclose, body and all */
const ns = dis.indexOf("export function isNamelessFundRow(");
if (ns < 0) throw new Error("gen-generic-twin: isNamelessFundRow moved in lib-disclose");
const nameless = dis.slice(ns, dis.indexOf("\n}\n", ns) + 3).replace(/^export /, "");

/* the loan-description rule, also VERBATIM: three constants and two functions.
 * It is a residue test, so the vocabulary regex is the rule — a retyped copy
 * of a 60-alternative alternation is a drift waiting to happen. */
const lds = dis.indexOf("const LOAN_DESC_RANGE = ");
if (lds < 0) throw new Error("gen-generic-twin: LOAN_DESC_RANGE moved in lib-disclose");
const lde = dis.indexOf("\n}\n", dis.indexOf("export function isLoanDescriptionRow(")) + 3;
if (lde < 3) throw new Error("gen-generic-twin: isLoanDescriptionRow moved in lib-disclose");
const loandesc = dis.slice(lds, lde).replace(/^export /gm, "");

/* the annuity-contract rule, VERBATIM: one constant and one function. It is a
 * two-cell test (the filed NAME against the stored TYPE), so both halves must
 * travel together — extracting only the regex is how a caller ends up
 * re-deciding the type half from memory. */
const acs = dis.indexOf("export const ANNUITY_CONTRACT_NAME = ");
if (acs < 0) throw new Error("gen-generic-twin: ANNUITY_CONTRACT_NAME moved in lib-disclose");
const ace = dis.indexOf("\n}\n", dis.indexOf("export function isAnnuityContractRow(")) + 3;
if (ace < 3) throw new Error("gen-generic-twin: isAnnuityContractRow moved in lib-disclose");
const annuity = dis.slice(acs, ace).replace(/^export /gm, "");

/* the guarantee-only FEE rule, VERBATIM: one constant and one function. The
 * constant IS the rule — a retyped alternation is a drift waiting to happen,
 * and this one is the minimal vocabulary measured against the store, so a
 * "harmless" extra arm typed into the copy would change which rows lose a fee
 * on the page and nowhere else. */
const gfs = dis.indexOf("export const GUARANTEE_PRICED_WORDS =");
if (gfs < 0) throw new Error("gen-generic-twin: GUARANTEE_PRICED_WORDS moved in lib-disclose");
const gfe = dis.indexOf("\n}\n", dis.indexOf("export function annuityFeeIsGuaranteeOnly(")) + 3;
if (gfe < 3) throw new Error("gen-generic-twin: annuityFeeIsGuaranteeOnly moved in lib-disclose");
const guarfee = dis.slice(gfs, gfe).replace(/^export /gm, "");

/* the investment-contract rule, VERBATIM: two constants and one function. Both
 * constants travel because the rule reads BOTH cells and then STRIPS — a copy
 * carrying the test regex and a retyped strip regex would flag the same rows
 * and keep different ones, which is drift no count could see. */
const ics = dis.indexOf("export const CONTRACT_DESIGNATION_NAME = ");
if (ics < 0) throw new Error("gen-generic-twin: CONTRACT_DESIGNATION_NAME moved in lib-disclose");
const ice = dis.indexOf("\n}\n", dis.indexOf("export function isInvestmentContractRow(")) + 3;
if (ice < 3) throw new Error("gen-generic-twin: isInvestmentContractRow moved in lib-disclose");
const invcontract = dis.slice(ics, ice).replace(/^export /gm, "");

/* the mistyped-employer-stock rule, VERBATIM: three constants and two
 * functions, all travelling together. `POOLED_CONSTRUCTION_NAME` is BUILT from
 * an array of arms, so it is a derived pattern and transcribing one is the move
 * this record says produces wrong answers; and the fee half is a second
 * function over the same rows, so extracting only the row test would leave the
 * browser re-deciding the fee from memory. */
const mss = dis.indexOf("export const EMPLOYER_STOCK_CLAIM = ");
if (mss < 0) throw new Error("gen-generic-twin: EMPLOYER_STOCK_CLAIM moved in lib-disclose");
const mse = dis.indexOf("\n}\n", dis.indexOf("export function mistypedStockFeeIsGuaranteeOnly(")) + 3;
if (mse < 3) throw new Error("gen-generic-twin: mistypedStockFeeIsGuaranteeOnly moved in lib-disclose");
const mistyped = dis.slice(mss, mse).replace(/^export /gm, "");

/* the issuer-priced FEE rule, VERBATIM: two constants and one function, and all
 * three must travel. `ISSUER_FORM_WORDS` decides what the identity cell is
 * allowed to contribute and `NAME_LEAD_NEVER_A_FIRM` decides when gate (2) is
 * asked at all — both were read off the store's own first tokens, so a retyped
 * copy would license a different population while every count stayed still. */
const ips = dis.indexOf("export const ISSUER_FORM_WORDS =");
if (ips < 0) throw new Error("gen-generic-twin: ISSUER_FORM_WORDS moved in lib-disclose");
const ipe = dis.indexOf("\n}\n", dis.indexOf("export function issuerPricedER(")) + 3;
if (ipe < 3) throw new Error("gen-generic-twin: issuerPricedER moved in lib-disclose");
const isspriced = dis.slice(ips, ipe).replace(/^export /gm, "");

/* v196 — THE TWO TWINS A REGENERATION DELETED, now sliced VERBATIM so they
 * cannot be lost again. `isCollectiveTrustName` (2026-09-30 00:5xZ) and
 * `isLoanAnswerRow` (01:2xZ) were hand-written INTO this generated block in
 * their own cycles; the next run of this generator replaced the whole block and
 * took them with it. The smoke tether is what caught it, on the very next
 * change — which is the argument for the tether, and the argument for never
 * hand-writing a twin inside a block a script owns. Sibling of the end-marker
 * failure recorded below: a generator that edits in place deletes anything a
 * later hand-edit puts inside its own boundaries. */
const cts = dis.indexOf("export const CIT_VEHICLE_NAME =");
if (cts < 0) throw new Error("gen-generic-twin: CIT_VEHICLE_NAME moved in lib-disclose");
const cte = dis.indexOf("\n}\n", dis.indexOf("export function isCollectiveTrustName(")) + 3;
if (cte < 3) throw new Error("gen-generic-twin: isCollectiveTrustName moved in lib-disclose");
const citname = dis.slice(cts, cte).replace(/^export /gm, "");

const las = dis.indexOf("export const LOAN_ANSWER_PHRASE = ");
if (las < 0) throw new Error("gen-generic-twin: LOAN_ANSWER_PHRASE moved in lib-disclose");
const lae = dis.indexOf("\n}\n", dis.indexOf("export function isLoanAnswerRow(")) + 3;
if (lae < 3) throw new Error("gen-generic-twin: isLoanAnswerRow moved in lib-disclose");
const loanans = dis.slice(las, lae).replace(/^export /gm, "");

/* A THIRD TWIN A REGENERATION DELETED — 2026-10-01 (14:2xZ). The loan
 * VOCABULARY arm shipped three hours earlier was hand-written into this block
 * and the next run of this generator took it with the rest. The smoke tether
 * caught it on the very next change, exactly as it caught the previous two, so
 * the lesson is not the tether but the habit it keeps having to rescue: a
 * generator that edits in place deletes anything a later hand-edit puts inside
 * its own boundaries, and the only durable answer is to slice the function
 * VERBATIM here on the same day it ships. */
const lvs = dis.indexOf("const LOAN_NOTE_MARKER = ");
if (lvs < 0) throw new Error("gen-generic-twin: LOAN_NOTE_MARKER moved in lib-disclose");
const lve = dis.indexOf("\n}\n", dis.indexOf("export function isLoanVocabularyRow(")) + 3;
if (lve < 3) throw new Error("gen-generic-twin: isLoanVocabularyRow moved in lib-disclose");
const loanvocab = dis.slice(lvs, lve).replace(/^export /gm, "");

/* AND A FOURTH, FOUND BY THE SAME TETHER IN THE SAME CYCLE: the bank-deposit
 * fee suppressor (2026-10-01 01:5xZ). Four hand-written twins deleted by three
 * regenerations is no longer a slip, it is the default outcome of hand-writing
 * one — so the rule is now explicit at the top of this file: a predicate app.js
 * twins is sliced HERE on the day it ships, never typed into app.js. */
const bds = dis.indexOf("export const BANK_DEPOSIT_NAME =");
if (bds < 0) throw new Error("gen-generic-twin: BANK_DEPOSIT_NAME moved in lib-disclose");
const bde = dis.indexOf("\n}\n", dis.indexOf("export function isBankDepositRow(")) + 3;
if (bde < 3) throw new Error("gen-generic-twin: isBankDepositRow moved in lib-disclose");
const bankdep = dis.slice(bds, bde).replace(/^export /gm, "");

/* AND A FIFTH, SLICED ON THE DAY IT SHIPS rather than typed into app.js —
 * 2026-10-01, the employer-stock PROVENANCE rule. It is the largest slice in
 * this file (two vocabularies, three helpers and two exported functions) and
 * every piece must travel: `ESP_CAPTION_WORD` decides when a SHORT token is the
 * whole identification, `espInitials` is a derived set, and `sponsorNameKey` is
 * what the browser's own index builder calls — a retyped key builder would
 * normalise differently from arm II and the contradiction arm would simply
 * never fire while every count stayed still. */
const ess = dis.indexOf("const ESP_FORM_WORD = new Set(");
if (ess < 0) throw new Error("gen-generic-twin: ESP_FORM_WORD moved in lib-disclose");
const ese = dis.indexOf("\n}\n", dis.indexOf("export function employerStockSymbolOk(")) + 3;
if (ese < 3) throw new Error("gen-generic-twin: employerStockSymbolOk moved in lib-disclose");
const empstock = dis.slice(ess, ese).replace(/^export /gm, "");

/* AND A SIXTH, SLICED ON THE DAY IT SHIPS: the trust's Schedule D fund list
 * (2026-10-02). It is not a row-name predicate like its neighbours -- it reads
 * a TRUST record -- but it is twinned here for the same reason they are: four
 * browser twins have been lost to three regenerations of this block because
 * they were typed into app.js by hand, and the tether is what caught every
 * one. The `share` it returns is the honesty of the whole section, so a drifted
 * copy would mis-state how much of a trust the list accounts for. */
const tms = dis.indexOf("export const TRUST_MENU_MIN_FUNDS =");
if (tms < 0) throw new Error("gen-generic-twin: TRUST_MENU_MIN_FUNDS moved in lib-disclose");
/* through `planScheduleDMenu` (2026-12-15), which sits directly below and
 * reuses TRUST_MENU_MIN_FUNDS: one block, so the two lists cannot drift */
const tme = dis.indexOf("\n}\n", dis.indexOf("export function planScheduleDMenu(")) + 3;
if (tme < 3) throw new Error("gen-generic-twin: trustScheduleDMenu moved in lib-disclose");
const trustmenu = dis.slice(tms, tme).replace(/^export /gm, "");

/* AND A SEVENTH, SLICED ON THE DAY IT SHIPS: the custodian's country roll-up
 * caption and the recordkeeper's loan accounting line (2026-10-09). Two arms
 * and five constants, and every one of them is the rule — ARM A's caption
 * regex is what reaches Kohl's $44,362,425 row, and the account-noun
 * alternation is fifteen tokens each measured necessary for at least one live
 * row. A retyped copy of either would change which rows the page labels. */
const lacs = dis.indexOf("const LOAN_ACCT_CAPTION =");
if (lacs < 0) throw new Error("gen-generic-twin: LOAN_ACCT_CAPTION moved in lib-disclose");
const lace = dis.indexOf("\n}\n", dis.indexOf("export function isLoanAccountRow(")) + 3;
if (lace < 3) throw new Error("gen-generic-twin: isLoanAccountRow moved in lib-disclose");
const loanacct = dis.slice(lacs, lace).replace(/^export /gm, "");

/* the DATE-HEADER rule, VERBATIM: one constant and two functions (2026-10-10).
 * It is a TWO-CELL test — the filed name against the row's VALUE — so both
 * halves must travel together, and the arithmetic is the rule: a retyped
 * `<day><year>` loop whose year prefix or day bound drifted would flag a
 * different set of rows and nothing anywhere would notice, because the class is
 * 62 rows in a 1.7M-row store. `dateHeaderDate` travels beside the boolean
 * because it is what the boolean is, and slicing one without the other is how a
 * caller ends up re-deriving the parse from memory. */
const dhs = dis.indexOf("const MONTH_NAME = ");
if (dhs < 0) throw new Error("gen-generic-twin: MONTH_NAME moved in lib-disclose");
const dhe = dis.indexOf("\n}\n", dis.indexOf("export function isDateHeaderRow(")) + 3;
if (dhe < 3) throw new Error("gen-generic-twin: isDateHeaderRow moved in lib-disclose");
const dateheader = dis.slice(dhs, dhe).replace(/^export /gm, "");

/* the FORFEITURE / EXPENSE ACCOUNT rule, VERBATIM: four trigger constants, the
 * 34-word bookkeeping alternation, and both functions (2026-10-12). The word
 * list IS the rule — leave-one-out over the whole published+served store
 * deleted 49 of 83 candidates as necessary-for-0, and each of the 34 survivors
 * is the only protection for at least one live row, so a retyped copy whose
 * alternation drifted by one token would label a different set and the class is
 * 58 rows in a 1.7M-row store. Equally load-bearing is what the list OMITS:
 * `fund`, `trust`, `money`, `market`, `stable`, `guaranteed`, `asset` and
 * `cash` are absent on purpose, and that absence is the only thing refusing a
 * real vehicle's forfeiture sub-balance. `forfeitureAccountResidue` travels
 * beside the boolean because it is what the boolean is. */
const fas = dis.indexOf("const FORF_TRIGGER_WORD =");
if (fas < 0) throw new Error("gen-generic-twin: FORF_TRIGGER_WORD moved in lib-disclose");
const fae = dis.indexOf("\n}\n", dis.indexOf("export function isForfeitureAccountRow(")) + 3;
if (fae < 3) throw new Error("gen-generic-twin: isForfeitureAccountRow moved in lib-disclose");
const forfacct = dis.slice(fas, fae).replace(/^export /gm, "");

const block = `  /* GENERATED FROM scripts/lib-4i.mjs — DO NOT EDIT BY HAND.
   * lib-4i derives these patterns from GENERIC_TYPE_NAME by asserted
   * replacements, so they are DERIVED and transcribing one is the move this
   * record says produces wrong answers. The sources below are the COMPILED
   * regexes, written here by a script, and \`smoke-test.mjs\` compares this copy
   * against lib-4i's own export on every push — a change to the derivation
   * shows up as drift, not as silence.
   * Regenerate: node scripts/gen-generic-twin.mjs */
  const GENERIC_TYPE_ANY = new RegExp(${JSON.stringify(GENERIC_TYPE_ANY.source)}, "i");
  const GENERIC_TYPE_DESPACED = new RegExp(${JSON.stringify(GENERIC_TYPE_DESPACED.source)}, "i");
${deco.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  function stripGenericDecoration(name) {
    let s = String(name || "").trim();
    for (let i = 0; i < 8; i++) {
      const before = s;
      for (const [re, to] of GENERIC_DECO) s = s.replace(re, to);
      s = s.trim();
      if (s === before) break;
    }
    return s;
  }
  const GTA_MIN_TYPO_LEN = ${GTA_MIN_TYPO_LEN};
  const GTA_TERMS = ${JSON.stringify(GTA_TYPO_TERMS)};
  const GTA_TERM_SET = new Set(GTA_TERMS);
${oneedit.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${typofn.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${genericfn.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${noidentity.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${labelonly.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${sentence.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${nonissuer.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${caption.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
${valnote.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  /* THE TWO COMPOSITIONS, which are part of the rule and not of the call site.
   * \`isGenericName\` is the ISSUER half of the row gate and the NAME half is
   * widened further — the asymmetry is deliberate and measured (the issuer
   * half reaches 0 extra rows). They are emitted HERE because the bare
   * \`isGenericTypeName\` was what this generator used to write, and that alone
   * would un-publish the whole \`hasNoFundIdentity\` family. */
  const isGenericName = (n) => isGenericTypeName(n) || hasNoFundIdentity(n);
  const nameIsGeneric = (n) => isGenericName(n) || isLabelOnlyName(n) || isSentenceRow(n);
  window.__wampoLabelOnly = isLabelOnlyName;  // read by the smoke test only
  window.__wampoSentenceRow = isSentenceRow;  // read by the smoke test only
  window.__wampoNonIssuer = isNonIssuerCell;  // read by the smoke test only
  window.__wampoTrustShare = trustShareBound;  // read by the smoke test only
  window.__wampoCaption = isScheduleHCaption;  // read by the smoke test only
  window.__wampoGenericName = isGenericName;  // read by the smoke test only
${nameless.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoNamelessRow = isNamelessFundRow;  // read by the smoke test only
${loandesc.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoLoanDescRow = isLoanDescriptionRow;  // read by the smoke test only
${annuity.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoAnnuityRow = isAnnuityContractRow;  // read by the smoke test only
${guarfee.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoGuaranteeOnlyFee = (n) => annuityFeeIsGuaranteeOnly(n, fundER);  // read by the smoke test only
${invcontract.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoInvestmentContractRow = (f) => isInvestmentContractRow(f, (f && f.name) || "", namesAFund);  // read by the smoke test only
${mistyped.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoMistypedStockRow = (f) => isMistypedStockRow(f, (f && f.name) || "");  // read by the smoke test only
  window.__wampoMistypedStockGuaranteeFee = (n) => mistypedStockFeeIsGuaranteeOnly(n, fundER);  // read by the smoke test only
${isspriced.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoIssuerPricedER = (n, iss) => issuerPricedER(fundER, n, iss);  // read by the smoke test only
${citname.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoCitName = isCollectiveTrustName;  // read by the smoke test only
${loanans.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoLoanAnswerRow = isLoanAnswerRow;  // read by the smoke test only
${loanvocab.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoLoanVocabRow = isLoanVocabularyRow;  // read by the smoke test only
${bankdep.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoBankDepositRow = (f) => isBankDepositRow(f, (f && f.name) || "");  // read by the smoke test only
${empstock.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoEmployerStockSymbolOk = employerStockSymbolOk;  // read by the smoke test only
  window.__wampoSponsorNameKey = sponsorNameKey;  // read by the smoke test only
${trustmenu.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoTrustScheduleDMenu = trustScheduleDMenu;  // read by the smoke test only
${loanacct.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoLoanAccountRow = isLoanAccountRow;  // read by the smoke test only
${dateheader.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoDateHeaderRow = isDateHeaderRow;  // read by the smoke test only
${forfacct.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoForfeitureAccountRow = isForfeitureAccountRow;  // read by the smoke test only
${shareclass.split("\n").map((l) => (l.trim() ? "  " + l : l)).join("\n")}
  window.__wampoShareClassToken = shareClassToken;  // read by the smoke test only
`;

/* THE END MARKER MUST BE THE BLOCK'S LAST LINE. It was `__wampoGenericName`
 * while the block still ended there; when `isNamelessFundRow` was appended the
 * in-place replace cut at the old marker and left the previous tail in the
 * file, so two declarations of one function coexisted and the STALE one won by
 * hoisting order — invisible to the tether, because the stale copy assigned
 * the same window hook. A generator that edits in place is only as honest as
 * its end marker. */
const MARK_S = "  /* GENERATED FROM scripts/lib-4i.mjs — DO NOT EDIT BY HAND.";
/* EVERY end marker this block has ever ended with, NEWEST FIRST. The current
 * one is index 0; the rest are kept so a block written before a later rule was
 * appended is still found WHOLE and replaced rather than left behind. The
 * stale-duplicate failure this file records happened exactly because the marker
 * moved and the old tail stayed — so the list only ever grows, and the cut must
 * be made at the LAST marker present, not the first one found. */
const MARK_ENDS = [
  "  window.__wampoShareClassToken = shareClassToken;  // read by the smoke test only\n",
  "  window.__wampoForfeitureAccountRow = isForfeitureAccountRow;  // read by the smoke test only\n",
  "  window.__wampoDateHeaderRow = isDateHeaderRow;  // read by the smoke test only\n",
  "  window.__wampoLoanAccountRow = isLoanAccountRow;  // read by the smoke test only\n",
  "  window.__wampoTrustScheduleDMenu = trustScheduleDMenu;  // read by the smoke test only\n",
  "  window.__wampoSponsorNameKey = sponsorNameKey;  // read by the smoke test only\n",
  /* the bank-deposit hook took a second argument on 2026-10-02 (the predicate
   * now reads the ISSUER cell too). BOTH spellings stay: this list is what
   * finds a block written before a later rule was appended, so an older app.js
   * whose last line is the one-argument form must still be found WHOLE. */
  "  window.__wampoBankDepositRow = (f) => isBankDepositRow(f, (f && f.name) || \"\");  // read by the smoke test only\n",
  "  window.__wampoBankDepositRow = (n) => isBankDepositRow(n);  // read by the smoke test only\n",
  "  window.__wampoLoanVocabRow = isLoanVocabularyRow;  // read by the smoke test only\n",
  "  window.__wampoLoanAnswerRow = isLoanAnswerRow;  // read by the smoke test only\n",
  "  window.__wampoIssuerPricedER = (n, iss) => issuerPricedER(fundER, n, iss);  // read by the smoke test only\n",
  "  window.__wampoMistypedStockGuaranteeFee = (n) => mistypedStockFeeIsGuaranteeOnly(n, fundER);  // read by the smoke test only\n",
  "  window.__wampoInvestmentContractRow = (f) => isInvestmentContractRow(f, (f && f.name) || \"\", namesAFund);  // read by the smoke test only\n",
  "  window.__wampoGuaranteeOnlyFee = (n) => annuityFeeIsGuaranteeOnly(n, fundER);  // read by the smoke test only\n",
  "  window.__wampoAnnuityRow = isAnnuityContractRow;  // read by the smoke test only\n",
  "  window.__wampoLoanDescRow = isLoanDescriptionRow;  // read by the smoke test only\n",
  "  window.__wampoNamelessRow = isNamelessFundRow;  // read by the smoke test only\n",
];
const app = readFileSync(ROOT + "app.js", "utf8");
let out;
if (app.includes(MARK_S)) {
  const a = app.indexOf(MARK_S);
  let b = -1;
  for (const m of MARK_ENDS) {
    const i = app.indexOf(m, a);
    if (i >= 0) b = Math.max(b, i + m.length);
  }
  if (b < 0) throw new Error("gen-generic-twin: start marker found but no end marker (current or any previous) — refusing to write a truncated block");
  out = app.slice(0, a) + block + app.slice(b);
} else {
  const anchor = "  window.__wampoCleanFiledName = cleanFiledName;";
  if (!app.includes(anchor)) throw new Error("gen-generic-twin: anchor for the twin not found in app.js");
  out = app.replace(anchor, block + anchor);
}
writeFileSync(ROOT + "app.js", out);

/* Prove the generated copy agrees with its sources before claiming success.
 * The row cases exercise every exclusion; the name cases exercise every arm,
 * INCLUDING the v189 despaced one — a probe set that cannot reach an arm is
 * how a guard passes while doing nothing. */
/* `cleanFiledName` is handed to the drift context from the MODULE rather than
 * sliced: `hasNoFundIdentity` calls it, app.js carries its own twin OUTSIDE
 * this block, and that twin is tethered separately as `__wampoCleanFiledName`.
 * Feeding the module's copy here isolates the slice under test — a drift in the
 * cleaner is a different check's job, and without this the context holds a
 * function it cannot call, which is the v189 failure in another costume. */
const ctx = { console, cleanFiledName }; vm.createContext(ctx);
/* fund-er.js goes into the same context FIRST: the guarantee-only fee rule
 * takes the fee table as an argument, so a context without it can hold the
 * generated function and never be able to call it — a self-check that cannot
 * reach an arm, which is the failure this file already records at v189. */
vm.runInContext(readFileSync(ROOT + "fund-er.js", "utf8"), ctx);
/* the identity probe the investment-contract rule takes, defined ONCE here and
 * mirrored by app.js's own `namesAFund`. It needs BOTH halves and that is
 * measured: `American Funds The Bond Fund of America` resolves to no ticker and
 * IS priced by name, so a ticker-only probe would delete a real fund's fee. */
vm.runInContext("globalThis.__namesAFund = (n) => fundER(n) != null || !!fundTickerInfo(n);", ctx);
vm.runInContext(block
  .replace("window.__wampoGenericName = isGenericName;  // read by the smoke test only", "globalThis.__g = isGenericName; globalThis.__gt = isGenericTypeName; globalThis.__ng = nameIsGeneric;")
  .replace("window.__wampoLabelOnly = isLabelOnlyName;  // read by the smoke test only", "globalThis.__lo = isLabelOnlyName;")
  .replace("window.__wampoSentenceRow = isSentenceRow;  // read by the smoke test only", "globalThis.__sr = isSentenceRow;")
  .replace("window.__wampoNonIssuer = isNonIssuerCell;  // read by the smoke test only", "globalThis.__ni = isNonIssuerCell;")
  .replace("window.__wampoTrustShare = trustShareBound;  // read by the smoke test only", "globalThis.__ts = 1;")
  .replace("window.__wampoCaption = isScheduleHCaption;  // read by the smoke test only", "globalThis.__cp = isScheduleHCaption;")
  .replace("window.__wampoNamelessRow = isNamelessFundRow;  // read by the smoke test only", "globalThis.__n = isNamelessFundRow; globalThis.__vn = isValuationNoteRow;")
  .replace("window.__wampoLoanDescRow = isLoanDescriptionRow;  // read by the smoke test only", "globalThis.__l = isLoanDescriptionRow;")
  .replace("window.__wampoAnnuityRow = isAnnuityContractRow;  // read by the smoke test only", "globalThis.__a = isAnnuityContractRow;")
  .replace("window.__wampoGuaranteeOnlyFee = (n) => annuityFeeIsGuaranteeOnly(n, fundER);  // read by the smoke test only",
    "globalThis.__q = (n) => annuityFeeIsGuaranteeOnly(n, fundER);")
  .replace("window.__wampoInvestmentContractRow = (f) => isInvestmentContractRow(f, (f && f.name) || \"\", namesAFund);  // read by the smoke test only",
    "globalThis.__i = (f) => isInvestmentContractRow(f, (f && f.name) || \"\", __namesAFund);")
  .replace("window.__wampoMistypedStockRow = (f) => isMistypedStockRow(f, (f && f.name) || \"\");  // read by the smoke test only",
    "globalThis.__m = (f) => isMistypedStockRow(f, (f && f.name) || \"\");")
  .replace("window.__wampoMistypedStockGuaranteeFee = (n) => mistypedStockFeeIsGuaranteeOnly(n, fundER);  // read by the smoke test only",
    "globalThis.__mq = (n) => mistypedStockFeeIsGuaranteeOnly(n, fundER);")
  .replace("window.__wampoIssuerPricedER = (n, iss) => issuerPricedER(fundER, n, iss);  // read by the smoke test only",
    "globalThis.__ip = (n, iss) => issuerPricedER(fundER, n, iss);")
  .replace("window.__wampoCitName = isCollectiveTrustName;  // read by the smoke test only",
    "globalThis.__ct = isCollectiveTrustName;")
  .replace("window.__wampoLoanAnswerRow = isLoanAnswerRow;  // read by the smoke test only",
    "globalThis.__la = isLoanAnswerRow;")
  .replace("window.__wampoLoanVocabRow = isLoanVocabularyRow;  // read by the smoke test only",
    "globalThis.__lv = isLoanVocabularyRow;")
  .replace("window.__wampoBankDepositRow = (f) => isBankDepositRow(f, (f && f.name) || \"\");  // read by the smoke test only",
    "globalThis.__bd = (f) => isBankDepositRow(f, (f && f.name) || \"\");")
  .replace("window.__wampoEmployerStockSymbolOk = employerStockSymbolOk;  // read by the smoke test only",
    "globalThis.__es = employerStockSymbolOk;")
  .replace("window.__wampoSponsorNameKey = sponsorNameKey;  // read by the smoke test only",
    "globalThis.__sk = sponsorNameKey;")
  .replace("window.__wampoTrustScheduleDMenu = trustScheduleDMenu;  // read by the smoke test only",
    "globalThis.__td = trustScheduleDMenu;")
  .replace("window.__wampoLoanAccountRow = isLoanAccountRow;  // read by the smoke test only",
    "globalThis.__lac = isLoanAccountRow;")
  .replace("window.__wampoDateHeaderRow = isDateHeaderRow;  // read by the smoke test only",
    "globalThis.__dh = isDateHeaderRow;")
  .replace("window.__wampoForfeitureAccountRow = isForfeitureAccountRow;  // read by the smoke test only",
    "globalThis.__fa = isForfeitureAccountRow;")
  .replace("window.__wampoShareClassToken = shareClassToken;  // read by the smoke test only",
    "globalThis.__sct = shareClassToken;")
  .replace(/^\s{2}/gm, ""), ctx);
const names = ["Mutual funds", "Mutual Fund Shares", "Sub-total: Registered Investment Companies",
  "Commingled funds", "Pooled separate account funds", "Collective trust funds",
  /* v189 kerned arm */ "M utual Fund", "Regi s tered i nves tment compa ni es",
  "Colle ctive Trust", "Registered Investm ent Com pany", "Group Annuity C ontrac t",
  /* v190 bare trust designation. ADDED BECAUSE NOT ONE OF THE NAMES ABOVE
   * REACHES THAT ARM — the twin would have agreed here whether or not it
   * carried v190, which is v189's failure repeating one version later. The
   * must-KEEP half below is where the cost of this rule being wrong lives:
   * a designation at the END of a longer name is a real fund's name. */
  "Master Trust", "Trust", "Interest in Master Trust",
  "Plan interest in master trust", "Master Trust Fund",
  /* must stay real */ "Fidelity 500 Index Fund", "AMERICAN FUNDS BLANC MUTUAL FUND",
  "Mutual of America MUTUAL FUND", "Separate Account A, at fair value", "Not Required",
  "Korn Ferry Master Trust", "Investment in BNSF 401(k) Plans Master Trust",
  "Vanguard Retirement Savings Trust II", "Great Gray Trust",
  "T. Rowe Price Retirement 2035 Trust", "Fidelity Freedom Index 2030 Trust",
  /* v191 the wrapped sentence's tail. ADDED FOR THE SAME REASON THE v190
   * probes were: none of the names above reaches this arm, so the twin would
   * agree whether or not it carried v191. The must-KEEP half is where the
   * cost of an unanchored draft would land — three of these are real
   * published names that merely CONTAIN the word. */
  "statements", "Statements", "statement",
  /* must stay real */ "(See Attached Statement)", "Misstatements net of tax impact",
  "Real Estatement Index Fund - Admiral",
  "Statement of Net Assets Available for Benefits",
  /* v192 the bare preferred-stock designation, added for the third cycle
   * running for the same reason: not one probe above reaches this arm. The
   * must-KEEP half is the whole safety argument — 200 of the 205 distinct
   * published names containing `preferred` are real funds, and these five
   * stand for them. */
  "Preferred stock", "PREFERRED STOCK", "Preferred Stocks", "PREFERRED STOCK 795",
  /* must stay real */ "Cohen & Steers Preferred Securities and Income Fund",
  "Nuveen Preferred Securities & Income I", "iShares Preferred & Income Securities ETF",
  "Principal Stable Value Preferred Fund", "Invesco Variable Rate Preferred ETF",
  "Preferred Securities",
  /* v196 the measurement basis, added for the fifth cycle running for the same
   * reason: not one probe above reaches these arms. Two of these reach the
   * EMPTY-REMAINDER arm specifically, which is the one the vocabulary cannot
   * express — the name is nothing but decoration, so there is no word to add. */
  "At fair value", "at Fair Value", "At contract value", "Contract Value",
  "Investments", "Investments measured at NAV", "Collective Trusts(1) at NAV",
  "Investment measured at NAV(A)", "measured at NAV 1", "dividends/interest reinvested",
  "Investments Mutual funds, at fair value", "Assets Investments", "Total assets at fair value",
  /* must stay real */ "Managed Income Portfolio, at fair value",
  "Voya Fixed Account, at contract value", "TIAA Traditional (contract value)",
  "PIMCO Short-Term Floating NAV Portfolio II", "Acuity DC Trust at fair value",
  "Investment Company Of America", "Fidelity MIP CL 1 (Fair Value)",
  /* v197 — ONE KEYSTROKE FROM THE VOCABULARY, and ONE LEADING WORD. Added for
   * the sixth cycle running for the same reason, and this time MEASURED rather
   * than assumed: of the 64 probes above, exactly TWO reach the new arms
   * (`Group Annuity C ontrac t` via the bare form, `Plan interest in master
   * trust` via the leading strip) and NEITHER changes verdict, because both
   * were already true through an older arm. So the existing set cannot
   * discriminate either rule and the twin would agree whether or not it
   * carried them.
   *
   * The must-KEEP half is where the whole safety argument lives: `Truist` is a
   * BANK one edit from `trust`; `Common Stock B` and `Class E Common Stock`
   * are real employer-stock designations; `Separate Account A, at fair value`
   * is v188's own named cost, which this arm reaches by a side door that never
   * touches the case-sensitive footnote arm; and the four real funds and three
   * firms below stand for the 3,296-row leading-word population a general
   * strip would have destroyed. */
  "Registered invesmtent company", "Mutuai Fund", "Mututal Fund", "Matual Funds",
  "Guranteed Investment Contract", "Pooled Seperate Account", "Common/Coliective Trust",
  "Commen Stock", "Collectve Trust Funds", "Registered Investmnet Companies",
  "TUTUAL FUNDS", "Group Annuity Contact", "“otalMutualFunds",
  "Plans Master Trust", "Plan's Interest in Master Trust", "Plan Assets",
  /* must stay real */ "Truist", "Tru ist", "Truist, at fair value",
  "Common Stock B", "Class E Common Stock", "Plan Loan Default Fund",
  "Plan's interest in the Hilton Stable Value Fund", "Plan Fidelity 500 Index",
  "Target Retirement 2035 Trust", "American Mutual Fund", "INVESCO QQQ TRUST",
  "iShares Gold Trust", "Northern Trust", "Wilmington Trust",
  "Plans Participating In Master Trust: 35497 75441"];
const rows = [
  { name: "Mutual funds", type: "Mutual fund" }, { name: "M utual Fund", type: "" },
  { name: "COMMON STOCK", type: "Employer security" },
  { name: "Mutual funds", type: "Subtotal (not a holding)" },
  { name: "Mutual funds", type: "Brokerage window" },
  { name: "Fidelity 500 Index Fund", type: "Mutual fund" },
  /* the caption arm, both directions and every exclusion it rides on */
  { name: "CORPORATE STOCK - COMMON", type: "" },
  { name: "CORPORATE STOCK - COMMON", type: "subtotal (not a holding)" },
  { name: "INTEREST-BEARING CASH (CASH & CASH EQUIVALENT)", type: "Cash / short-term" },
  { name: "Company Stock", type: "" },
  { name: "Real Estate Securities Fund", type: "" }];
/* the loan-description arm, both directions — a probe set that cannot reach an
 * arm is how a guard passes while doing nothing, and the must-KEEP half is
 * where the cost of this rule being wrong lives */
const loans = [
  "at rates of interest ranging from 4.25% to", "from 3.21% to", "Rates from 4.25% to",
  "INTEREST RATES BETWEEN 4.25% AND 9.50% ANNUALLY", "4.25% to 9.50% (cost $0)",
  "Promissory notes* Varying maturity dates with interest rates ranging from 4.25% to",
  "General Account (interest at 3.05%)", "Short term investment fund (interest rate 4.4393%)",
  "Interest Rate of 0.15% to 0.62% (Maturing in 2023) Principal", "Interest rate 1.75%",
  "Fixed annuity at 1.41% interest rate -0", "Bank Loan Fund", "Fidelity 500 Index Fund",
  "(Interest rates up to 5.56%; maturing 2024 - 2030) Morley Stable Value VI Fund",
  /* the 2026-09-30 truncation arm: not one probe above reaches it, so without
   * these the twin would agree whether or not it carried the rule. */
  "Plan participants Notes with interest rates ranging from 3.25% to 10.50%, with various mat",
  "Inte re st from 4.25% to", "Bear interest at 5.0\u20149.50% at varying maturity dates",
  "Bear Stearns High Yield 4.25% to 9.50%",
  "Columbia Short Term Bond rates ranging from 4.25% to 9.50%"];
/* the annuity-contract arm, BOTH CELLS and both directions. Not one probe above
 * reaches it — every one of them passes a bare name — so without these the twin
 * would agree whether or not it carried the rule, which is the decorative-guard
 * failure this record has now caught at v189, v190, v191 and v192. The must-KEEP
 * half is where the cost lives: a row that says "annuity contract" and is typed
 * something MORE specific must not be re-typed, and a real registered fund must
 * never be reached at all. */
const annuityRows = [
  /* must FLAG */
  { name: "Traditional Fixed Annuity Contracts - Non-Fully Benefit Responsive", type: "Mutual fund" },
  { name: "TIAA Traditional Annuity Contract - Nonbenefit-Responsive", type: "Mutual fund" },
  { name: "Group annuity contract - TIAA Traditional Annuity", type: "Mutual fund" },
  { name: "Group Annuity Contract PRIAC Guaranteed Income Fund", type: "Mutual fund" },
  { name: "Variable Annuity Contracts CREF", type: "Mutual fund" },
  { name: "Lincoln Financial Multi-Fund Group Variable Annuity Contract American Funds Global Growth", type: "Mutual fund" },
  /* must KEEP — the type is already honest or more specific */
  { name: "TIAA Traditional Annuity Contract - Fully Benefit-Responsive", type: "Stable value / GIC" },
  { name: "MetLife Group Annuity Contract", type: "Collective trust" },
  { name: ". GROUP ANNUITY CONTRACT Mutual of America", type: "Cash / short-term" },
  { name: "Fidelity VIP Contrafund Portfolio GROUP ANNUITY CONTRACT", type: "" },
  /* must KEEP — typed `Mutual fund` and the name does NOT say annuity contract */
  { name: "Fidelity 500 Index Fund", type: "Mutual fund" },
  { name: "Schwab Government Money Market Portfolio", type: "Mutual fund" },
  { name: "TIAA Traditional Annuity", type: "Mutual fund" },
  { name: "Vanguard Variable Annuity Balanced Portfolio", type: "Mutual fund" },
];
/* the guarantee-only FEE arm, both directions, and it needed its own probes for
 * the fifth cycle running: NOT ONE row above reaches it, because that rule reads
 * the TYPE cell first and this one never reads a type at all. The must-KEEP half
 * is the entire safety argument — every one of those four is a real registered
 * fund held through a group annuity contract, whose published fee comes from the
 * fund's own name and must survive. */
const guarFeeNames = [
  /* must SUPPRESS — the guarantee is the only thing that priced the row */
  "Guaranteed Annuity Contract", "Guaranteed annuity contract - contract value",
  "Group Annuity Contract Lincoln Stable Value Account",
  "Group fixed annuity contracts Empower Select Guaranteed Fund",
  "SAGIC Group Annuity Contract 21016", "Annuity Contracts TIAA Stable Value",
  /* must SUPPRESS — 2026-10-01, the gate now reads all three contract
   * wordings, and not one probe above says `investment` or `insurance`
   * contract, so the twin would have agreed either way */
  "Unallocated investment contract - Guaranteed Income Fund",
  "Fully benefit-responsive investment contract Principal Fixed Income Guaranteed Option",
  "Guaranteed insurance contract",
  "Investment Contract With Insurance Company Lincoln Financial Group Stable Value Account",
  "Fully benefit-responsive investment contract Key Guaranteed Portfolio Fund",
  /* must SUPPRESS — 2026-10-02, the gate now reads the filing's own WORD, and
   * NOT ONE of the 21 probes above reaches that arm: every one of them says
   * `annuity`, `investment` or `insurance` contract, so the twin would have
   * agreed whether or not the vocabulary was replaced. Measured, not assumed.
   * The first is the drawn row (Walsh University, 690 ppl); the fourth is the
   * sharpest boundary on the list, because `Key Guaranteed Portfolio Fund`
   * sits below as a must-KEEP and the filing's own word is the whole
   * difference; the fifth and sixth are two of the SEVEN misspellings of
   * `investment` this population carries, which is why a vocabulary was the
   * wrong shape. The last is the one real fund in the whole widened
   * population: the PREDICATE flags it and app.js's call site KEEPS it via
   * `!tk`, as it already does for `isBankDepositRow` — so a `SUPPRESS` here is
   * the predicate's answer and not what the page does. */
  /* must SUPPRESS — 2026-10-16, the gate now reads the designation as an
   * ACRONYM, and NOT ONE of the probes above reaches that arm: every one of
   * them spells the word `contract`, so the twin would have agreed whether or
   * not `GIC_ACRONYM` existed. A probe set that cannot reach an arm is how a
   * guard passes while doing nothing, and that has been caught here at v189,
   * v190, v191, v192 and twice since. Each of these six says NO form of the
   * word and is reachable by the new disjunct alone. The first is the
   * motivating row (Coadvantage Corporation, 81,703 ppl, and 41 plans file
   * that exact string); the fifth is the sharpest boundary, because its name
   * ALSO says `stable value` — the owner-gated item's own vocabulary — and it
   * ships here only because `GIC` spells out a guaranteed investment
   * CONTRACT, which is the condition this project already decided on. */
  "SAGIC Diversified Bond II", "SAGIC Core Bond I", "10-YEAR GIC ACCOUNT",
  "GIC UNITED OF OMAHA INS CO", "Stable Value (GIC) Fund",
  "TIAA Traditional GIC Fund (Fully benefit-responsive)",
  "TIAA Stable Value Contract - Fully Benefit-Responsive",
  "Guaranteed Income Contract", "Guaranteed Interest Balance Contract",
  "Key Guaranteed Portfolio Fund, at contract value",
  "Guaranteed Investement Contract", "GUARANTEED INVESTMNT CONTRACT",
  "Stable value contract", "Lincoln Stable Value (at contract value)",
  "Change in contract value versus fair value in Morley Stable Value Fund",
  "Contract BlackRock Russell 1000 Growth CIT",
  /* must KEEP — the contract words are there and the remainder still names a
   * fund, so the strip leaves something that prices */
  "Fully benefit responsive investment contract Dodge & Cox Income Fund",
  "Investment contract Fidelity 500 Index Fund",
  /* must KEEP — a real fund held THROUGH the contract, priced by its own name */
  "Vanguard VIF Real Estate Index Portfolio GROUP ANNUITY CONTRACT",
  "Mutual of America Group Annuity Contract Equity Index Fund",
  "Neuberger Berman AMT Sustainable Equity Portfolio GROUP ANNUITY CONTRACT",
  "MoA US Government Money Market Fund GROUP ANNUITY CONTRACT",
  /* must KEEP — the name never says "annuity contract", so the gate is shut */
  "Guaranteed Income Fund", "Key Guaranteed Portfolio Fund",
  "Principal Stable Value Preferred Fund", "Fidelity 500 Index Fund",
  /* must KEEP — 2026-10-02: the 2026-09-29 population the TYPE rule refused
   * the bare word FOR, which is exactly what the residue test absorbs. Each is
   * a real fund wearing a `contract` caption our parse welded on, and each
   * still prices once the guarantee words come out. These are the reason the
   * second condition, not the first, is this gate's safety. */
  "at contract value Fidelity 500 Index", "Contract Fidelity International Index",
  "Contract Vanguard Value Index Fund Adm", "Contract T. Rowe Price Retirement 2045 Fund",
  "at contract value JPMorgan Large Cap Growth Fund",
  /* must KEEP — and this one marks the line that must NOT be crossed. Its RAW
   * filed name says `contract`; the unclosed-parenthetical strip took the word
   * off the end, so the CLEANED name the gate reads does not. A row whose name
   * says only `guaranteed` is the owner-gated stable-value item, and widening
   * a NAME condition must never reach it. */
  "Guaranteed Income Fund - Empower Annuity Insurance Company",
  /* must KEEP — 2026-10-16, the two single-protection cases for the acronym
   * arm, and the FIRST was found by reading the differential's own output
   * rather than imagined.
   *
   * `\b` IS THE ONLY THING BETWEEN `\bgic\b` AND EVERY FUND WHOSE NAME SAYS
   * `STRATEGIC`. Spelled correctly there is no boundary and the gate is shut,
   * which is what this probe pins. The live store holds two rows where OCR put
   * a SPACE inside the word — `V anguard A trate gic Sm all-Cap Equity Fund`,
   * `Lazard Inte rnational Strate gic Equity Fund` — and the arm DOES reach
   * those. It is not a harm and it is not an argument for the arm either: the
   * 0.35 they publish today was itself an accident of the same broken spacing
   * matching a GIC pattern, so neither number is the fund's, and what those
   * rows actually need is the NAME repaired. Named rather than rounded away.
   *
   * The second is the residue test doing the work on the new arm specifically:
   * strip the acronym and a registered fund is still there to price, so the
   * fee stays. Without that condition this gate would be a name vocabulary,
   * which is the shape this record has measured harmful. */
  "Vanguard Strategic Small-Cap Equity Fund",
  "SAGIC Fidelity 500 Index Fund",
];
/* the investment-contract arm, BOTH CELLS and both directions, and it needed
 * its OWN probes for the sixth cycle running: not one row above reaches it,
 * because every annuity probe's name says `annuity contract` and none says
 * `investment contract` or `insurance contract`. A probe set that cannot reach
 * an arm is how a guard passes while doing nothing — caught at v189, v190,
 * v191, v192 and again here. The must-KEEP half is the whole safety argument:
 * five published rows say `investment contract` and ALSO name a registered
 * fund, and typing those would destroy a correct answer AND a correct fee. */
const investmentContractRows = [
  /* must FLAG — the type asserts `Mutual fund` and the name says a contract */
  { name: "Fully benefit responsive investment contracts American General Life Insurance", type: "Mutual fund" },
  { name: "Unallocated Insurance Contracts", type: "Mutual fund" },
  { name: "Investment contract - Empower Guaranteed Income Fund", type: "Mutual fund" },
  { name: "Investment Contracts with Insurance Companies", type: "Mutual fund" },
  { name: "Unallocated investment contract - Key Guaranteed Portfolio Fund", type: "Mutual fund" },
  { name: "Investment Contract with Insurance Company Great-West Funds", type: "Mutual fund" },
  { name: "Insurance contracts", type: "Mutual fund" },
  /* must KEEP — the contract words are a caption and the row names a real fund */
  { name: "investment contract Dodge & Cox Income Fund Class X", type: "Mutual fund" },
  { name: "Investment Contract American Funds Europacific GR R6", type: "Mutual fund" },
  { name: "Responsive Investment Contract American Funds The Bond Fund of America", type: "Mutual fund" },
  /* must KEEP — the filer's type is MORE SPECIFIC than this label. A
   * benefit-responsive contract held inside a stable-value collective trust is
   * a real structure and the filer's word for it is not ours to replace. */
  { name: "Unallocated Insurance Contracts", type: "Stable value / GIC" },
  { name: "Investment contract - Lincoln Stable Value Account", type: "Collective trust" },
  /* must KEEP — the type cell is BLANK, and a blank is honest. SIZED 2026-10-16
   * rather than left as one example, because the relaxation is tempting and the
   * reason it is refused is a judgment rather than a defect:
   *   - relaxing the gate to `if (type && !/^mutual fund/i.test(type))` reaches
   *     823 published+served rows, of which 683 / 637 plans / 1,213,651 ppl /
   *     $7,371,212,924 would gain the label (139 keep `Filing names no specific
   *     fund`, which the arm ORDER already decides; 1 is held by the remainder
   *     test). `Fully Benefit-Responsive Investment Contract` alone is 67 rows.
   *   - and the FEE is NOT the prize: `annuityFeeIsGuaranteeOnly` is asked
   *     `(f.name, fundER)` and reads NO type, so it already covers every one of
   *     these rows. 0 of the 823 publish a fee today and 0 publish a ticker, so
   *     the change would move the TYPE CELL ALONE.
   * So the two halves of one shipped rule do disagree about their reach — the
   * fee gate's own note is titled "THE FEE GATE MUST NEVER AGAIN BE NARROWER
   * THAN THE TYPE RULE" and the inverse was never checked — but what the TYPE
   * half would gain is a cell filled from a claim the NAME COLUMN already
   * prints, against app.js's recorded position that for a row whose filing
   * states no type "the cell reads what it reads: nothing." That is the owner's
   * call to reverse, not a cycle's, which is why these pins stay must-KEEP and
   * carry their own price. */
  { name: "Fully Benefit-Responsive Investment Contract VALIC", type: "" },
  { name: "Fully Benefit-Responsive Investment Contract", type: "" },
  /* must KEEP — typed `Mutual fund`, and the name says no contract at all.
   * `contract value` is a MEASUREMENT BASIS and must never reach this arm. */
  { name: "Fidelity 500 Index Fund", type: "Mutual fund" },
  { name: "at contract value Fidelity 500 Index", type: "Mutual fund" },
  { name: "Contract Vanguard Value Index Fund Adm", type: "Mutual fund" },
  { name: "Lincoln Stable Value (at contract value)", type: "Mutual fund" },
  { name: "Group Annuity Contract PRIAC Guaranteed Income Fund", type: "Mutual fund" },
];
/* the mistyped-employer-stock arm, BOTH CELLS and both directions, and it
 * needed its OWN probes for the seventh cycle running: not one row above
 * reaches it, because every one of them is typed `Mutual fund` and this arm
 * gates on `Company stock`. A probe set that cannot reach an arm is how a
 * guard passes while doing nothing.
 * The must-KEEP half is the entire safety argument and has three parts: a
 * genuine employer security whose name states a portfolio word (`JOHNSON
 * CONTROLS INTERNATIONAL`, `Freedom Bank Unitized Stock`, `Schwab 401(k)
 * Equity Unit Fund`); a row whose own NAME says company/employer stock, which
 * the shipped name arm must go on deciding; and any row not typed employer
 * stock at all. */
const mistypedStockRows = [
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
  /* must KEEP — real employer stock carrying a word that can also be a firm's */
  { name: "JOHNSON CONTROLS INTERNATIONAL", type: "Company stock" },
  { name: "Freedom Bank Unitized Stock", type: "Company stock" },
  { name: "Schwab 401(k) Equity Unit Fund", type: "Company stock" },
  { name: "S&P GLOBAL INC", type: "Company stock" },
  { name: "Real Estate Investment Trust", type: "Company stock" },
  { name: "Oceaneering International, Inc.", type: "Company stock" },
  { name: "Titan International, Inc.", type: "Company stock" },
  /* must KEEP — the NAME arm of `stockRow` decides these, not this rule */
  { name: "Fidelity Leveraged Company Stock Fund", type: "Company stock" },
  { name: "Marriott International, Inc. Common Stock Fund", type: "Company stock" },
  { name: "Employer Security Knight Stock", type: "Company stock" },
  /* must KEEP — not typed employer stock at all, so the gate is shut */
  { name: "Vanguard Target Retirement 2045 Fund", type: "Mutual fund" },
  { name: "Fidelity 500 Index Fund", type: "" },
  { name: "US Equity S&P 500 Index Fund", type: "Collective trust" },
];
/* the FEE half, both directions. The must-SUPPRESS names are the rows that
 * would newly publish fund-er.js's generic guarantee fallback once the
 * employer-stock claim is withdrawn; the must-KEEP names are real funds whose
 * published fee comes from their own name and must survive, INCLUDING two that
 * carry no guarantee word at all, where the rule must be inert rather than
 * accidentally true. */
const mistypedStockFeeNames = [
  /* must SUPPRESS — the guarantee is the only thing that priced the row */
  "NOV Stable Value Fund", "Lincoln Stable Value Fund",
  "Principal Fixed Income Guaranteed Option", "Fixed Income Guarantee Option",
  "Managed Income Portfolio",
  /* AND THE PIN THAT CAUGHT MY OWN DRAFT, moved here WITH ITS EVIDENCE rather
   * than deleted: `Principal Stable Value Preferred Fund` was written as a
   * must-KEEP, copied from the annuity rule's list where it is kept for a
   * different reason (that gate needs the words `annuity contract`, which this
   * name does not carry). The control failed, and it was the control that was
   * wrong: `fundER` prices this name at exactly 0.35 — the generic
   * /stable value|managed income|guaranteed|gic/ fallback — and the remainder
   * `Principal Preferred Fund` prices at null. The guarantee IS the only thing
   * priced, so suppression is correct. */
  "Principal Stable Value Preferred Fund",
  /* must KEEP — a guarantee word is PRESENT and the remainder still names a
   * fund, which is the whole cost of this rule being wrong. All three are real
   * published names, found by asking the store for them rather than invented. */
  "TRP BLUE CHIP GR T2 Stable value",
  "Vanguard Total Bond Market Index Admiral 1TRSV-A T. Rowe Price Stable Value Common Trst A",
  "PIMCO INCOME INSTL $35.42 GUARANTEED INCOME FUND",
  /* must KEEP — no guarantee word at all, so the rule must be INERT here
   * rather than accidentally true; `Target Retirement Date Fund 2045` prices
   * at null and must still come back false. */
  "Vanguard 500 Index Admiral", "Fidelity 500 Index Fund",
  "Vanguard Total Bond Market Index Fund", "Target Retirement Date Fund 2045",
];
/* the issuer-priced FEE arm, both directions, and it needed its OWN probes for
 * the eighth cycle running: NOT ONE case above takes an issuer at all, so
 * without these the twin would agree whether or not it carried the rule — the
 * decorative-guard failure caught at v189, v190, v191, v192 and twice since.
 *
 * The must-REFUSE half is the entire safety argument and every row in it was
 * READ out of the store, not invented: three are the recorded false positives
 * where the issuer's own house arm answers by itself, six are a SECOND HOUSE
 * leading the filed name while a house-anchored arm ignores it, one is the
 * trustee's corporate form satisfying a pattern's VEHICLE condition, and three
 * are the generic guarantee fallback firing on a caption in the identity cell —
 * the exact 0.35% this record withdrew from 89 rows and from 34 before that. */
const issuerFeeCases = [
  /* must PRICE — the identity column supplies the house and nothing else */
  ["Retirement 2030 Active Fund", "T. Rowe Price", 0.55],
  ["Explorer Value Fund Investor Shares", "Vanguard", 0.3],
  ["Europac Growth R6", "American Funds", 0.46],
  ["2040 Target Date Retirement Fund", "American Funds", 0.32],
  ["The Growth Fund of America", "American Funds", 0.3],
  ["Advisor Total Bond Z", "Fidelity", 0.45],
  ["Blue Chip Growth K6", "Fidelity", 0.55],
  ["International Stock Fund", "Dodge & Cox", 0.62],
  ["Large Cap Growth Fund", "JPMorgan", 0.44],
  /* must PRICE — a REAL fund whose own name carries its SUB-ADVISER. 274 of the
   * 282 rows a house vocabulary would flag are this shape, which is why no
   * house vocabulary ships here. */
  ["Wellington Fund", "Vanguard", 0.17],
  ["Wellington Admiral Fund", "Vanguard", 0.17],
  /* must REFUSE — gate (1), the issuer's house arm answers by itself */
  ["American Century Small Cap Growth R6", "American Funds", null],
  ["DODGE & COX GLOBAL BOND - I", "American Funds Plans", null],
  ["Schwab Fundamental International", "Dimensional Fund Advisors", null],
  ["Columbia Select Large Cap Value ol", "— The American Funds Group", null],
  /* must REFUSE — gate (2), a second house leads the filed name */
  ["MFS Mid Cap Value R6", "T. Rowe Price", null],
  ["MFS Mid Cap Value", "T. Rowe Price Trust Company", null],
  ["AB Large Cap Growth I", "JP Morgan", null],
  ["American Century Equity Income", "JPMorgan", null],
  ["Parnassus Equity Income Inst", "T. Rowe Price", null],
  ["Putnam Large Cap Growth R6", "T. Rowe Price", null],
  ["Western Asset Core Plus Bond Fund", "JP Morgan", null],
  /* must REFUSE — gate (2) past a leading share-class designation */
  ["Class R6 PGIM New World Fund Class R6", "American Funds", null],
  /* must REFUSE — gate (0), the trustee's corporate form supplied `trust` and
   * published the COLLECTIVE TRUST price for a registered fund */
  ["Vanguard Retirement Target 2045", "Fidelity Management Trust Company", null],
  /* must REFUSE — the generic guarantee fallback, fired by the identity cell */
  ["UNALLOCATED INSURANCE CONTRACTS", "GUARANTEED INTEREST OPTION", null],
  ["Traditional", "Guaranteed Annuity Contracts TIAA", null],
  ["Fully-benefit responsive investment contract", "Principal Fixed Income Guaranteed Option", null],
  /* must REFUSE — no issuer to add, so there is nothing to ask */
  ["Fidelity 500 Index Fund", "", null],
  ["", "Vanguard", null],
];
let bad = 0;
for (const [n, iss, want] of issuerFeeCases) {
  const twin = ctx.__ip(n, iss), lib = issuerPricedER(ctx.fundER, n, iss);
  if (twin !== lib) { bad++; console.log(`  ISSUER-FEE DRIFT {${iss}} ${JSON.stringify(n)} twin=${twin} lib=${lib}`); }
  if (lib !== want) { bad++; console.log(`  ISSUER-FEE rule moved: {${iss}} ${JSON.stringify(n)} want=${want} got=${lib}`); }
}
for (const r of mistypedStockRows) {
  const twin = ctx.__m(r), lib = isMistypedStockRow(r, r.name);
  if (twin !== lib) { bad++; console.log(`  MISTYPED-STOCK DRIFT ${JSON.stringify(r)} twin=${twin} lib=${lib}`); }
}
for (const r of mistypedStockRows.slice(0, 9)) if (!isMistypedStockRow(r, r.name)) {
  bad++; console.log(`  MISTYPED-STOCK rule no longer withdraws an employer-stock claim from a pooled fund: ${JSON.stringify(r)}`);
}
for (const r of mistypedStockRows.slice(9)) if (isMistypedStockRow(r, r.name)) {
  bad++; console.log(`  MISTYPED-STOCK rule would withdraw a claim it must leave alone: ${JSON.stringify(r)}`);
}
for (const n of mistypedStockFeeNames) if (ctx.__mq(n) !== mistypedStockFeeIsGuaranteeOnly(n, ctx.fundER)) {
  bad++; console.log(`  MISTYPED-STOCK FEE DRIFT ${JSON.stringify(n)} twin=${ctx.__mq(n)} lib=${mistypedStockFeeIsGuaranteeOnly(n, ctx.fundER)}`);
}
for (const n of mistypedStockFeeNames.slice(0, 6)) if (!mistypedStockFeeIsGuaranteeOnly(n, ctx.fundER)) {
  bad++; console.log(`  MISTYPED-STOCK FEE rule would publish a fabricated guarantee fee: ${JSON.stringify(n)}`);
}
for (const n of mistypedStockFeeNames.slice(6)) if (mistypedStockFeeIsGuaranteeOnly(n, ctx.fundER)) {
  bad++; console.log(`  MISTYPED-STOCK FEE rule would withdraw a fee a fund's own name supports: ${JSON.stringify(n)}`);
}
for (const r of investmentContractRows) {
  const twin = ctx.__i(r), lib = isInvestmentContractRow(r, r.name, ctx.__namesAFund);
  if (twin !== lib) { bad++; console.log(`  INVESTMENT-CONTRACT DRIFT ${JSON.stringify(r)} twin=${twin} lib=${lib}`); }
}
for (const r of investmentContractRows.slice(0, 7)) if (!isInvestmentContractRow(r, r.name, ctx.__namesAFund)) {
  bad++; console.log(`  INVESTMENT-CONTRACT rule no longer types a contract the filing names: ${JSON.stringify(r)}`);
}
for (const r of investmentContractRows.slice(7)) if (isInvestmentContractRow(r, r.name, ctx.__namesAFund)) {
  bad++; console.log(`  INVESTMENT-CONTRACT rule would retype a row it must leave alone: ${JSON.stringify(r)}`);
}
for (const r of annuityRows) if (ctx.__a(r, r.name) !== isAnnuityContractRow(r, r.name)) {
  bad++; console.log(`  ANNUITY DRIFT ${JSON.stringify(r)} twin=${ctx.__a(r, r.name)} lib=${isAnnuityContractRow(r, r.name)}`);
}
for (const n of guarFeeNames) if (ctx.__q(n) !== annuityFeeIsGuaranteeOnly(n, ctx.fundER)) {
  bad++; console.log(`  GUARANTEE-FEE DRIFT ${JSON.stringify(n)} twin=${ctx.__q(n)} lib=${annuityFeeIsGuaranteeOnly(n, ctx.fundER)}`);
}
/* THE SPLIT IS POSITIONAL, SO IT IS ASSERTED — 2026-10-16. The must-SUPPRESS
 * half is a PREFIX of this array, which means an entry appended in the wrong
 * place silently changes what it claims rather than failing: a must-KEEP case
 * inserted before the boundary would be required to suppress, and the table
 * would still pass if the rule happened to suppress it. The boundary moved
 * 21 -> 27 when the acronym arm's six probes went in, and a wrong total is a
 * mis-edited table, so say the number out loud.
 * (`parser-gate.mjs` cost two months of false passes to exactly this shape:
 * a fixture table that dispatches positionally tests the DISPATCHER too.) */
const GUAR_SUPPRESS = 27;
if (guarFeeNames.length !== 45) {
  bad++; console.log(`  GUARANTEE-FEE TABLE: ${guarFeeNames.length} probes, expected 45 — an entry was added without`
    + ` moving GUAR_SUPPRESS (${GUAR_SUPPRESS}), so the must-SUPPRESS/must-KEEP boundary may now be wrong`);
}
for (const n of guarFeeNames.slice(0, GUAR_SUPPRESS)) if (!annuityFeeIsGuaranteeOnly(n, ctx.fundER)) {
  bad++; console.log(`  GUARANTEE-FEE rule no longer suppresses a fabricated annuity fee: ${JSON.stringify(n)}`);
}
for (const n of guarFeeNames.slice(GUAR_SUPPRESS)) if (annuityFeeIsGuaranteeOnly(n, ctx.fundER)) {
  bad++; console.log(`  GUARANTEE-FEE rule would withdraw a fee a fund's own name supports: ${JSON.stringify(n)}`);
}
for (const n of loans) if (ctx.__l(n) !== isLoanDescriptionRow(n)) {
  bad++; console.log(`  LOAN DRIFT ${JSON.stringify(n)} twin=${ctx.__l(n)} lib=${isLoanDescriptionRow(n)}`);
}
for (const n of names) if (ctx.__gt(n) !== isGenericTypeName(n)) {
  bad++; console.log(`  NAME DRIFT ${JSON.stringify(n)} twin=${ctx.__gt(n)} lib4i=${isGenericTypeName(n)}`);
}
/* the COMPOSED gates, each compared against the module's own composition. The
 * bare `isGenericTypeName` is checked above through `__gt`; these two are what
 * the row block actually passes, and the block used to emit the bare function
 * for the first of them. */
const modGenericName = (n) => isGenericTypeName(n) || hasNoFundIdentity(n);
const modNameGeneric = (n) => modGenericName(n) || isLabelOnlyName(n) || isSentenceRow(n);
for (const n of names) {
  if (ctx.__g(n) !== modGenericName(n)) {
    bad++; console.log(`  ISSUER-GATE DRIFT ${JSON.stringify(n)} twin=${ctx.__g(n)} lib=${modGenericName(n)}`);
  }
  if (ctx.__ng(n) !== modNameGeneric(n)) {
    bad++; console.log(`  NAME-GATE DRIFT ${JSON.stringify(n)} twin=${ctx.__ng(n)} lib=${modNameGeneric(n)}`);
  }
}
for (const r of rows) if (ctx.__n(r, r.name, ctx.__ng) !== isNamelessFundRow(r, r.name, modNameGeneric)) {
  bad++; console.log(`  ROW DRIFT ${JSON.stringify(r)} twin=${ctx.__n(r, r.name, ctx.__ng)} lib=${isNamelessFundRow(r, r.name, modNameGeneric)}`);
}
/* 2026-10-04: a probe set per newly-sliced twin, because a probe set that
 * cannot reach an arm is how a guard passes while doing nothing — this file
 * has paid for that at v189, v190, v191, v192, v196 and v197. Each list is
 * both directions, and the must-KEEP halves are the measured single-protection
 * cases rather than cases that came to mind. */
const noIdNames = ["shares", "Fund", "UNIT", "Institutional Class", "E.I.N. 23-", "E.LN. 81-",
  /* must stay real */ "Fidelity 500 Index Fund", "Vanguard Wellington Fund Admiral", "Dodge & Cox Income"];
for (const n of noIdNames) if (ctx.__g(n) !== modGenericName(n)) {
  bad++; console.log(`  NO-IDENTITY DRIFT ${JSON.stringify(n)}`);
}
const labelNames = ["Registered investment company funds", "Registed Investment Co.", "companies",
  "Trust Company", "Common Collective Trusts (Pages 165-166)", "(page 166)",
  /* must stay real */ "Vanguard Institutional Index Fund", "Shares", "Investment in", "T. Rowe Price"];
for (const n of labelNames) if (ctx.__lo(n) !== isLabelOnlyName(n)) {
  bad++; console.log(`  LABEL-ONLY DRIFT ${JSON.stringify(n)} twin=${ctx.__lo(n)} lib=${isLabelOnlyName(n)}`);
}
const sentNames = ["Separately managed account which includes: Corporate Common Stocks, Registered Investment",
  "Loan Repayments are included", "Repayments are Included Yes", "consisting of Cash, Money Market and",
  /* must stay real */ "BLACKROCK SP 500 IDX (IS)", "VANG IS TL STK MK IP", "Income Fund",
  "American Funds The Income Fund of America R6"];
for (const n of sentNames) if (ctx.__sr(n) !== isSentenceRow(n)) {
  bad++; console.log(`  SENTENCE DRIFT ${JSON.stringify(n)} twin=${ctx.__sr(n)} lib=${isSentenceRow(n)}`);
}
const issCells = ["Shares of", "SHARES OF", "Investments in shares of", "Shares in", "Interests in",
  /* must stay real */ "Alerus Financial, N.A.", "Leidos Stable Value, A", "Shares", "Dodge & Cox",
  "Voya Retirement Insurance and"];
for (const n of issCells) if (ctx.__ni(n) !== isNonIssuerCell(n)) {
  bad++; console.log(`  NON-ISSUER DRIFT ${JSON.stringify(n)} twin=${ctx.__ni(n)} lib=${isNonIssuerCell(n)}`);
}
const capNames = ["CORPORATE STOCK - COMMON", "CORPORATE STOCKS COMMON", "Government Bond", "CASH",
  "PARTNERSHIP/JOINT VENTURE INTEREST", "Corporate Stock : Common",
  /* must stay real — each the measured SINGLE protection for one excluded token */
  "Real Estate Securities Fund", "US Bond Index", "OTHER ASSETS", "Employer Common Stock",
  "Total Bond", "Stable Value", "Government Bond A", "Investment Company of America",
  "Fidelity Government", "Vanguard Institutional Index Plus",
  /* the WITHDRAWAL-TERMS disjunct, 2026-10-12 — cases that REACH BOTH ARMS of
   * it, because a probe on one arm is silent on the other: two that the
   * vocabulary alone cannot reach, and two that the `respons` requirement is
   * the ONLY protection for (`Security Benefit` is an insurance HOUSE). */
  "Fully Benefit-Responsive Investment Contract", "Benefit Responsive",
  "Security Benefit", "Fully Benefit", "TIAA Traditional Benefit Responsive",
  /* the MEASUREMENT-BASIS disjunct, 2026-10-12 — same reason, a third time:
   * two the other two arms cannot reach, and the two DECOYS whose only
   * protection is a token this disjunct leaves out. Both decoys are names WE
   * CUT (`Company Investment - contract value` is the second half of `New York
   * Life Insurance Company Investment - contract value`; `Contract — shares`
   * lost its product name to a column artifact), so a drift that admitted them
   * would publish "names no specific fund" about a filing that named one. */
  "At contract value", "Investment Contract",
  "Company Investment - contract value", "Contract \u2014 shares",
  "Guaranteed Investment Contracts"];
/* THE VALUATION NOTE, 2026-11-06 — the twin must agree with lib on every
 * member, and the list REACHES BOTH SIDES of the residue rule: strings the
 * trigger alone would admit, and the welded-real-fund rows whose residue is
 * the ONLY thing keeping TRRAX and NOSIX on the page. */
const valNames = ["Other investments measured at NAV(b)", "value hierarchy Investments measured at",
  "Instruments measured at NAV", "Investments at net asset value $ 0",
  ". Total assets in the fair value hierarchy", "Assets Measured at Net Asset Value(?)",
  "Investments measured at NA V", "Pooled separate account valued at NAV",
  "Collective investment trusts (NAV)",
  "Mutual funds $ 17,026,003 $ 17,026,003 $ - $ - Investment measured at net",
  /* must stay real — each publishes a ticker or a fee today */
  "Common Collective Trusts, at Net Asset Value T. Rowe Price Retirement 2010",
  "Collective investment trust funds, at net asset value Northern Trust Colle",
  "Common Trust Funds (at net asset value) T. Rowe Price Retirement Blend Fun",
  "Reliance stable value fund using NAV as a practical expedient",
  "Pooled separate account, at net asset value New York Life Anchor Account",
  /* and the acronym normalisation must not reach a real fund */
  "Nuveen All-Cap Value Fund", "Vanguard Institutional Index Fund"];
for (const n of valNames) if (ctx.__vn(n) !== isValuationNoteRow(n)) {
  bad++; console.log(`  VALUATION-NOTE DRIFT ${JSON.stringify(n)} twin=${ctx.__vn(n)} lib=${isValuationNoteRow(n)}`);
}
for (const n of capNames) if (ctx.__cp(n) !== isScheduleHCaption(n)) {
  bad++; console.log(`  CAPTION DRIFT ${JSON.stringify(n)} twin=${ctx.__cp(n)} lib=${isScheduleHCaption(n)}`);
}
if (!ctx.__cp("CORPORATE STOCK - COMMON") || ctx.__cp("Vanguard Institutional Index Plus")) {
  bad++; console.log("  CAPTION PROBE INERT — the twin reaches neither direction");
}
/* the SECOND arm needs its own inert check: the pair above is satisfied
 * entirely by CAPTION_WORD, so it stays green if the withdrawal-terms disjunct
 * is dropped from the slice altogether. These two cases are reachable ONLY
 * through that disjunct and its `respons` requirement. */
if (!ctx.__cp("Benefit Responsive") || ctx.__cp("Security Benefit")) {
  bad++; console.log("  WITHDRAWAL-CAPTION PROBE INERT — the twin is missing that disjunct or its house refusal");
}
/* and the THIRD arm likewise — neither pair above can see it, so without this
 * the measurement-basis disjunct could vanish from the slice and every check
 * here would stay green. `At contract value` is reachable only through it and
 * `Contract — shares` only refused by the token it leaves out. */
if (!ctx.__cp("At contract value") || ctx.__cp("Contract \u2014 shares")) {
  bad++; console.log("  BASIS-CAPTION PROBE INERT — the twin is missing that disjunct or its column-artifact refusal");
}
/* v196: the two twins a regeneration had deleted now carry drift checks of
 * their own, with cases that REACH both arms of each rule. Without these the
 * slices above would be silent the next time either rule changed — and a twin
 * with no drift check is the decorative guard this file already records. */
const citNames = ["Vanguard Target Retirement 2040 Trust II", "Voya Stable Value Fund 20 CIT",
  "Great Grey Trust - T. Rowe Price Stable Value CIT", "Invesco Stable Value Trust III",
  /* must stay FALSE */ "MFS Series Trust II - MFS Growth Fund", "JPMorgan Trust II - Core Bond",
  "American Funds American High-Income Trust", "Neuberger Berman Genesis Fund Trust Class",
  "Fidelity 500 Index Fund", "CIT Group Inc",
  /* the flexPATH platform arm, 2026-10-11 — a must-FLAG spelling that states no
   * vehicle phrase, the separator and lookbehind cases, and the bare-`flex`
   * decoy the arm must refuse (a REGISTERED fund) */
  "flexPATH Index Moderate 2045 Fund R1", "FLEX PATH IDX AGG 2035 R1",
  "Transamerica Financial Life Ins Co _FLEXPATH MODERATE 2045 RET ACCT",
  "Fidelity Flex Government Money Market Fund"];
for (const n of citNames) if (ctx.__ct(n) !== isCollectiveTrustName(n)) {
  bad++; console.log(`  CIT-NAME DRIFT ${JSON.stringify(n)} twin=${ctx.__ct(n)} lib=${isCollectiveTrustName(n)}`);
}
const loanAnsNames = ["Loan Repayments are included:", "loan repayments: 240,932",
  "included", "Included", "Yes", "no",
  /* the 02:5xZ widening: the leading `Loan` lands on the row ABOVE when the
   * layout gives each fragment its own value */
  "Repayments are Included", "Repayments are", "repayments are included: X",
  "Repayments are Included Yes",
  /* must stay FALSE */ "Included Value Fund", "Yes Bank Ltd", "Bank Loan Fund",
  "Loan Repayment (Interest)", "Participant loans", "Loan Fund",
  "repayment schedules through August 2029 with interest rates ranging from 2.88% to",
  "Repayment Holdings Ltd"];
for (const n of loanAnsNames) if (ctx.__la(n) !== isLoanAnswerRow(n)) {
  bad++; console.log(`  LOAN-ANSWER DRIFT ${JSON.stringify(n)} twin=${ctx.__la(n)} lib=${isLoanAnswerRow(n)}`);
}
/* the loan VOCABULARY arm, 2026-10-01, and it needed its own probes for the
 * same reason every block above did: not one loan-ANSWER name reaches it. The
 * must-KEEP half is where this rule's cost lives — a NOTE is a security before
 * it is a loan, and a fund whose own name carries the word is not a loan line. */
const loanVocabNames = ["Outstanding Loan Balance", "Outstanding Plan Loans",
  "Loans to Plan Participants", "Participant's Loan Account",
  "Notes receivable from participants", "Promissory notes - participants",
  /* must stay FALSE */ "Bank Loan Fund", "Senior Loan Portfolio",
  "Invesco Senior Loan ETF", "Note @ 1.500% Maturing 2/15/2030",
  "Note 3.150% due 03/15/2027", "FEDERAL HOME LOAN BANK OF BOSTON",
  "Interest rate 1.75%"];
for (const n of loanVocabNames) if (ctx.__lv(n) !== isLoanVocabularyRow(n)) {
  bad++; console.log(`  LOAN-VOCAB DRIFT ${JSON.stringify(n)} twin=${ctx.__lv(n)} lib=${isLoanVocabularyRow(n)}`);
}
/* THE LOAN ACCOUNTING LINE (2026-10-09). Two arms, and NOT ONE of the probes
 * above reaches either — every name here that must read TRUE is refused by
 * `isLoanVocabularyRow`, which is the whole reason the rule exists. So the
 * probe set is built from the live store: both ARM A routes (the `&&&`
 * delimiter and the bare country caption), four account nouns that are each
 * necessary for a named handful of rows, and the ONE measured
 * single-protection case for the parenthesis refusal. */
const loanAcctNames = ["Other United States - USD &&&KROGER LOAN ASSET",
  "United States - USD KOHL'S LOAN ACCOUNT", "United States - USD &&&HD SUPPLY LOAN ASSET",
  "MCDONALD'S LOAN ASSETS McDonald’s Loan Asset&&& (4.25-9.50%, 2024-2029)",
  "PLAN LOAN ASSET", "LOAN ASSET", "Plan Loan Default Fund", "Loan Collateral Fund",
  "LOAN ESCROW FUND", "EMPLOYEE LOANS", "PLDF# Plan Loan Default Fund",
  "Pooled Loan Default Fund", "Loans Issued at", "Other - Loan Reserve",
  /* must stay FALSE */ "Interest Account (Loan Collateral)", "Bank Loan Fund",
  "Invesco Senior Loan ETF", "Collateralized Loan Obligation",
  "LOANS SECURED BY MTGES-RESID.", "FEDERAL HOME LOAN BANK OF BOSTON",
  "United States - USD &&&MFO INVESCO SENIOR LOAN FUND",
  "Fidelity VIP ContraFund Portfolio (includes loan collateral fund)",
  "VALIC Loan Collateral Fund", "BEACH POINT LOAN FUND LTD"];
for (const n of loanAcctNames) if (ctx.__lac(n) !== isLoanAccountRow(n)) {
  bad++; console.log(`  LOAN-ACCOUNT DRIFT ${JSON.stringify(n)} twin=${ctx.__lac(n)} lib=${isLoanAccountRow(n)}`);
}
/* THE DATE-HEADER PROBES ARE PAIRS, not names (2026-10-10): the predicate reads
 * the row's VALUE as well, and a bare-string probe could not reach the half
 * that does the work — the same miss the bank-deposit note below records. Both
 * directions, and the FALSE side is where the twin could drift silently: the
 * `<day><year>` arithmetic is the rule, so a copy whose year prefix or day
 * bound had been retyped would still agree on every December row and disagree
 * only on the four real target-date holdings. */
const dateRows = [["DECEMBER", 312024], ["December", 312024], ["December", 312023],
  ["December", 312025], ["August", 172026], ["September", 312024],
  /* must stay FALSE */ ["December", 342024], ["DECEMBER", 624049],
  ["December", 312024.37], ["December", 0], ["December", -312024],
  ["Vanguard Target Retirement 2065", 252179], ["FID FDM IDX 2060 IPR", 62009],
  ["Schwab Target 2055 Fund", 72095], ["Fidelity Freedom Index 2015 Fund", 32093],
  ["December Street Partners Fund", 312024], ["Dec", 312024], ["", 312024],
  ["December", null], ["December", "312024"]];
for (const [n, v] of dateRows) if (ctx.__dh(n, v) !== isDateHeaderRow(n, v)) {
  bad++; console.log(`  DATE-HEADER DRIFT ${JSON.stringify(n)} @ ${v} twin=${ctx.__dh(n, v)} lib=${isDateHeaderRow(n, v)}`);
}
/* and the twin must actually DECIDE rather than agree by being inert in both
 * copies — the recorded trap that a broken arm and an inert arm read the same
 * zero, here applied to a cross-check that would pass if both sides returned
 * false for everything. */
if (!ctx.__dh("December", 312024) || ctx.__dh("December", 342024)) {
  bad++; console.log("  DATE-HEADER TWIN DECIDES NOTHING — it agrees with lib-disclose while answering the same way on both sides");
}
/* THE FORFEITURE / EXPENSE ACCOUNT twin, cross-checked on real filed strings
 * from both sides of the live split. The must-KEEP half is the load-bearing
 * one: it is held by what the 34-word list OMITS, so a transcription that
 * added `fund`, `asset` or `cash` would relabel a real vehicle's forfeiture
 * sub-balance and every count would still read clean. */
const forfRows = [
  "Master Expense Account 4", "Fees paid by participants", "Nonvested forfeited accounts",
  "12(b)(1) Fee Account", "Unallocated Forfeitures", "Forfeiture Account", "FORFEITURES",
  "Forfeitures in suspense", "Expense Budget Suspense Account", "Audit and accounting",
  "Forfeitures of Participant Non-Vested Amounts", "General Forfeiture Account",
  "Key Guaranteed Portfolio Fund (including forfeiture $708,522)",
  "Vanguard Federal MMKT Fund - Forfeitures", "AIG Government Money Market Forfeiture",
  "Gov Money Market Forfeiture", "Guaranteed Long-Term Account - forfeitures/asset holding",
  "Forfeiture Holding Account Empower Trust Company, LLC", "FORFEITURE/ASSET HOLDING ACCOUNT",
  "Forfeiture Cash Account", "MUTUAL FUND - FORFEITURES",
  "Large Cap Growth Fund II Fee Class R1", "PIMCO Total Return Fund Administrative Class",
  "Fidelity 500 Index Fund",
];
for (const n of forfRows) if (ctx.__fa(n) !== isForfeitureAccountRow(n)) {
  bad++; console.log(`  FORFEITURE-ACCOUNT DRIFT ${JSON.stringify(n)} twin=${ctx.__fa(n)} lib=${isForfeitureAccountRow(n)}`);
}
if (!ctx.__fa("Master Expense Account 4") || ctx.__fa("Vanguard Federal MMKT Fund - Forfeitures")) {
  bad++; console.log("  FORFEITURE-ACCOUNT TWIN DECIDES NOTHING — it agrees with lib-disclose while answering the same way on both sides");
}
/* THE SHARE-CLASS TOKEN, both directions and one probe per arm. A published
 * fee turns on this agreeing with the sourced asset's `cls`, so a drifted twin
 * would re-decide which rows may be priced — silently, because the fee would
 * simply fall back to the estimate and no count would move. The must-be-NULL
 * half is the safety argument: `Great Gray Trust T. Rowe Price Retirement
 * 2030` must not read "T" as a class (343 rows / 248 names), and a word that
 * is merely IN a fund name is not a class either. */
const classNames = [
  /* the `Class`/`Cl` arm */ "Dodge & Cox Stock Fund Class X", "Dodge & Cox Stock Fund Class I",
  "American Funds Capital Income Builder Class R-6", "MFS Mid Cap Value Fund Class R3",
  /* the bare R-n arm */ "Neuberger Genesis R6", "Franklin Utilities R6", "JPMorgan Small Cap Value R6",
  /* the trailing-word arm */ "Vanguard Total Bond Market Index Fund Admiral Shares",
  "Vanguard Total Bond Market Index Fund Institutional Shares", "Artisan Mid Cap Fund Institutional",
  "Schwab Prime Advantage Money Fund Investor Shares",
  /* the alias arm — these three must all reduce to the SAME token or every
   * Vanguard row withholds */ "Conestoga Small Cap Inst'l", "DFA US Micro Cap Portfolio Institutional",
  "Federated Hermes Instl High Yield Bond",
  /* must stay NULL */ "Great Gray Trust T. Rowe Price Retirement 2030",
  "Fidelity 500 Index Fund", "Fidelity Select Semiconductors Portfolio",
  "T. Rowe Price Value Fund", "Vanguard Wellington Fund", "Intermediate Bond Fund",
];
for (const n of classNames) if (ctx.__sct(n) !== shareClassToken(n)) {
  bad++; console.log(`  SHARE-CLASS DRIFT ${JSON.stringify(n)} twin=${ctx.__sct(n)} lib=${shareClassToken(n)}`);
}
if (ctx.__sct("Great Gray Trust T. Rowe Price Retirement 2030") !== null
    || ctx.__sct("Vanguard Total Bond Market Index Fund Admiral Shares") !== "admiral"
    || ctx.__sct("Conestoga Small Cap Inst'l") !== ctx.__sct("DFA US Micro Cap Portfolio Institutional")) {
  bad++; console.log("  SHARE-CLASS TWIN DECIDES NOTHING — it answers the same way on both sides, or the alias table did not travel");
}
/* THE BANK-DEPOSIT PROBES ARE ROWS AS OF 2026-10-02, not names — the predicate
 * reads the ISSUER cell as well, and every probe here was a bare string, so
 * not one of them would have reached the issuer half or the money-market-
 * account conjunction. A probe that cannot reach an arm lets the arm be inert
 * while the table still passes, which is this file's own recorded failure at
 * v189 and v190. One probe PER ARM, in both directions. */
const bankDepNames = [
  /* arm 1, the word `deposit` as a noun — wider than the `deposit account` /
   * `bank deposit` pair it replaced */
  { name: "Money Market Deposit Account" }, { name: "Money Market Deposit" },
  { name: "Merrill Lynch Bank Deposit Program" }, { name: "Certificates of deposit" },
  /* arm 2, a savings ACCOUNT */
  { name: "Wells Fargo Savings Account" },
  /* arm 3, the deposit PROGRAM idiom, in the issuer cell and in the name */
  { iss: "Schwab Bank Savings", name: "Money Market / Cash Equivalent" },
  { iss: "Charles Schwab Trust Bank", name: "Schwab Bank Money Market Savings" },
  { iss: "MONEY MARKET DEPOSIT ACCOUNT", name: "Money Market / Cash Equivalent" },
  /* arm 3 through the control-character normalisation — one live row files the
   * issuer as `Schwab\u0003Bank\u0003Savings`, where 0x03 is the broken font's
   * space and `\s` does not match it */
  { iss: "Schwab\u0003Bank\u0003Savings", name: "Money market fund" },
  /* arm 4, the CONJUNCTION: a bank's money market account */
  { iss: "El Dorado Savings Bank", name: "Short-Term Money Market Account" },
  { iss: "Alliance Bank", name: "Money market account" },
  /* must stay FALSE from here down */
  { name: "Gabelli U.S. Treasury Money Market Fund Class AAA" },
  { name: "Vanguard Federal Money Market Fund" }, { name: "Fidelity 500 Index Fund" },
  /* ...a money market ACCOUNT with no bank: the conjunction's whole purpose */
  { name: "CREF Money Market Account" }, { iss: "TIAA-CREF", name: "Money Market Account R2" },
  { name: "Vanguard Prime Money Market Account" },
  /* ...the word `savings` inside a PLAN's own name, and a TRUSTEE's bank */
  { iss: "BlackRock", name: "P&G Savings Short-Term Invested Unitized Account (money market fund)" },
  { iss: "Charles Schwab Trust Bank", name: "Schwab S&P 500 Index Fund" },
  { iss: "Capital Bank and Trust Company", name: "American Funds 2030 Target Date Retirement Fund" },
  /* ...and `deposit` inside a longer word */
  { name: "SPDR S&P 500 Depository Receipt" }];
for (const f of bankDepNames) if (ctx.__bd(f) !== isBankDepositRow(f, f.name || "")) {
  bad++; console.log(`  BANK-DEPOSIT DRIFT ${JSON.stringify(f)} twin=${ctx.__bd(f)} lib=${isBankDepositRow(f, f.name || "")}`);
}
/* ...and the table is asserted in BOTH DIRECTIONS here too, not only in the
 * smoke test: the drift check above compares two copies and would pass if both
 * were wrong together, which is exactly what a verbatim slice guarantees. */
for (const f of bankDepNames.slice(0, 11)) if (!isBankDepositRow(f, f.name || "")) {
  bad++; console.log(`  BANK-DEPOSIT MISSES A DEPOSIT ${JSON.stringify(f)}`);
}
for (const f of bankDepNames.slice(11)) if (isBankDepositRow(f, f.name || "")) {
  bad++; console.log(`  BANK-DEPOSIT CLAIMS A FUND IS A DEPOSIT ${JSON.stringify(f)}`);
}
/* THE EMPLOYER-STOCK PROVENANCE ARM, 2026-10-01: all six arguments and both
 * directions, and it needed its own probes for the ninth cycle running —
 * NOT ONE case above passes a sponsor name or a ticker, so without these the
 * twin would agree whether or not it carried the rule. Every name is READ out
 * of the live store, and the must-KEEP half is the whole safety argument: it
 * holds the two short forms, the OCR'd caption, the descriptive prose an
 * employer-stock row legitimately carries, and both sides of the GE spin-off,
 * which is the one pair no single arm separates. */
const espIdx = new Map([
  ["uber technologies", new Set(["UBER"])],
  ["murphy oil", new Set(["MUR"])],
  ["murphy usa", new Set(["MUSA"])],
  ["coca cola", new Set(["KO"])],
  ["keysight technologies", new Set(["KEYS"])],
  ["agilent technologies", new Set(["A"])],
]);
const espCases = [
  /* [name, issuer, sponsor, ticker, curated public name, may publish, why] */
  /* must WITHDRAW — arm I, the row names another company outright */
  ["INTERNATIONAL BUSINESS MACHS", "", "Bank Of America Corporation", "BAC", "Bank of America", false,
    "IBM in BofA's brokerage window, printed as BAC for 250,040 readers"],
  ["EXXON MOBIL CORP", "", "Bank Of America Corporation", "BAC", "Bank of America", false, "same row set"],
  ["The J.M. Smucker Company", "", "The Procter & Gamble Company", "PG", "Procter & Gamble", false, "SJM at P&G"],
  ["LXP INDUSTRIAL TRUST", "", "American Express Company And Its Participating Subsidiaries", "AXP", "American Express", false,
    "a REIT at Amex — `trust` is not caption vocabulary here"],
  ["ONEOK, Inc.", "", "One Gas, Inc.", "OGS", "", false, "the former parent at the spun-off company"],
  ["Albemarle Corporation", "", "Newmarket Corporation", "NEU", "", false, "ALB at NewMarket"],
  ["FORD MOTOR COMPANY", "", "Cleveland-Cliffs Inc.", "CLF", "", false, "F at Cleveland-Cliffs"],
  ["ESAB Corporation", "", "Enovis Corporation", "ENOV", "", false, "the spin-off at its former parent"],
  ["Emerson Stock Fund", "", "Esco Technologies Inc.", "ESE", "", false, "EMR at ESCO"],
  ["Vitesse", "", "Jefferies Financial Group, Inc.", "JEF", "", false, "a one-word spin-off"],
  /* must WITHDRAW — arm I, the row names no company at all */
  ["Master Trust", "", "Fedex Corporation", "FDX", "FedEx", false,
    "a master-trust interest printed as FDX for 310,374 readers across two plans"],
  ["MFS International Equity Fund Class 3A", "", "H&R Block Management, Llc", "HRB", "", false, "a mutual fund"],
  ["Fidelity Cash Reserves", "Fidelity Investments", "Powell Industries, Inc.", "POWL", "", false, "a money-market fund"],
  ["Cash on hand", "", "Arrow Financial Corporation", "AROW", "", false, "cash is not a share"],
  ["Participant directed brokerage accounts", "", "Entegris, Inc.", "ENTG", "", false, "a brokerage aggregate"],
  ["Corporate Stocks (other than Employer Securities)", "", "Crane Nxt, Co.", "CXT", "", false,
    "the caption says in words that it is NOT employer securities"],
  /* must WITHDRAW — the GE spin-off, BOTH directions, which is the pair the
   * rest-is-caption condition on the short-form arm exists for */
  ["GE Vernova Common Stock", "GE Vernova Inc.", "General Electric Company", "GE", "GE Aerospace", false,
    "GE Vernova is GEV; `GE` is both GE's symbol and a prefix of `General`"],
  ["GE Common Stock", "", "Ropcor, Inc.", "GEV", "GE Vernova", false,
    "General Electric at GE Vernova's own filer — the same defect reversed"],
  /* must WITHDRAW — arm II, the row names another plan's SPONSOR even though
   * arm I is satisfied by a shared industry or family word */
  ["Uber Technologies Inc", "", "Agilent Technologies, Inc.", "A", "", false,
    "arm I is satisfied by `technologies`; the row names Uber"],
  ["Keysight Technologies Inc", "", "Agilent Technologies, Inc.", "A", "", false, "the spin-off at its former parent"],
  ["Murphy USA Stock Fund 1", "", "Murphy Oil Corporation", "MUR", "", false, "arm I satisfied by `murphy`"],
  ["Murphy Oil Corporation", "", "Murphy Usa Inc.", "MUSA", "", false, "the same pair reversed"],
  ["The Coca Cola Company", "", "Coca-Cola Consolidated, Inc.", "COKE", "", false,
    "the bottler is not The Coca-Cola Company"],
  /* must PUBLISH — the row names the sponsor by a content token */
  ["Walmart Inc. Equity Securities", "", "Walmart Inc.", "WMT", "Walmart", true, "the plain shape"],
  ["Common and preferred stocks BANK OF AMERICA CORPORATION", "", "Bank Of America Corporation", "BAC", "Bank of America", true,
    "a caption prefix before the sponsor's own name"],
  ["International Business Machines Corporation - Managed by Independent Fiduciary - State Str", "", "International Business Machines Corporation", "IBM", "IBM", true,
    "149,818 readers — an employer-stock row carries arbitrary prose about the FUND, which is why a residue test is not available as evidence"],
  ["Investment in PPG Industries, Inc.", "", "Ppg Industries, Inc.", "PPG", "", true, "a leading `Investment in`"],
  ["Interest-bearing cash within the Cintas Corporation", "", "Cintas Corporation", "CTAS", "", true, "the stock fund's cash sleeve"],
  ["Schwab Ameritrade Converted Equity Unit Fund", "", "The Charles Schwab Corporation", "SCHW", "Charles Schwab", true,
    "`schwab` is the sponsor's SECOND token, so a leading-token rule would destroy this"],
  ["MCDONALD'S CORPORATION", "", "Mcdonalds Corporation And Subsidiaries", "MCD", "McDonald's", true,
    "the apostrophe must be DELETED and not spaced — the third time punctuation in a sponsor name cost this record a match"],
  ["GE Vernova", "", "Ropcor, Inc.", "GEV", "GE Vernova", true,
    "the CURATED public name behind the ticker is what corroborates a filer whose own name shares nothing with it"],
  /* must PUBLISH — a SHORT FORM that is the whole identification */
  ["IFF Common Stock", "", "International Flavors & Fragrances Inc.", "IFF", "", true, "the plan's own symbol"],
  ["FBIN STOCK", "", "Fortune Brands Innovations, Inc.", "FBIN", "", true, "the plan's own symbol"],
  ["UPC Common Stock", "", "Union Pacific Railroad Company", "UNP", "Union Pacific", true,
    "an acronym skipping an interior word: Union Pacific [Railroad] Company"],
  ["CFSI ESOP", "", "Community Financial System, Inc", "CBU", "", true, "an acronym including the corporate form's initial"],
  ["EZ Corp", "", "Ezcorp, Inc.", "EZPW", "", true, "a two-character prefix of the sponsor's own word"],
  /* must PUBLISH — a bare employer-stock caption identifies nothing and so
   * claims nothing beyond what the TYPE cell already says */
  ["COMMON STOCK", "", "Pepsico, Inc.", "PEP", "PepsiCo", true, "167,015 readers"],
  ["EMPLOYER RELATED SECURITIES", "", "Verizon Communications Inc.", "VZ", "Verizon", true, "119,145 readers"],
  ["Common Stock, $.01 par value per share", "", "Sei Investments Company", "SEIC", "", true, "a caption with a par value in it"],
  ["INC. COMMON STOCK FUND", "", "Hawaiian Electric Industries, Inc.", "HE", "", true, "a truncated caption"],
  ["COMPANY STOCK PENDING FUND", "", "Educational Development Corp.", "EDUC", "", true, "a caption with a status word"],
  ["C OM PA N Y ST OC K TOYOTA ADR FUND", "", "Toyota Motor North America, Inc", "TM", "Toyota", true,
    "52,368 readers — an OCR'd caption whose only content token is the sponsor's"],
];
for (const [n, iss, sp, tk, pub, want, why] of espCases) {
  const twin = ctx.__es(n, iss, sp, tk, pub, espIdx);
  const lib = employerStockSymbolOk(n, iss, sp, tk, pub, espIdx);
  if (twin !== lib) { bad++; console.log(`  EMPLOYER-STOCK DRIFT ${JSON.stringify(n)} twin=${twin} lib=${lib}`); }
  if (lib !== want) { bad++; console.log(`  EMPLOYER-STOCK rule moved: ${JSON.stringify(n)} {${sp}/${tk}} want=${want} got=${lib} — ${why}`); }
}
/* the key builder must agree too: the browser's index is built with it and arm
 * II looks the name up in that index, so a drifted key makes the arm inert */
for (const sp of ["Uber Technologies Inc", "Murphy Usa Inc.", "Coca-Cola Consolidated, Inc.",
  "Mcdonalds Corporation And Subsidiaries", "The Charles Schwab Corporation", "Ropcor, Inc."]) {
  if (ctx.__sk(sp) !== sponsorNameKey(sp)) {
    bad++; console.log(`  SPONSOR-KEY DRIFT ${JSON.stringify(sp)} twin=${ctx.__sk(sp)} lib=${sponsorNameKey(sp)}`);
  }
}
/* THE TRUST'S SCHEDULE D LIST. Four cases and not one of them is reached by any
 * probe above, so the twin would have agreed whether or not it carried this
 * function — the v189 decorative failure, which this file has now recorded
 * three times. The SHARE is pinned as well as the gate, because the share is
 * what makes the section honest: a drifted copy that mis-states how much of a
 * trust the list accounts for publishes a false claim while every count holds.
 * `psegCct` is the owner's own filing, values as filed. */
const psegCct = [
  { n: "VFTC INSTITUTIONAL 500 INDEX TRUST", v: 1216710409 },
  { n: "VANGUARD FID TR CO RET 2050 TR INST", v: 120938037 },
  { n: "VANGUARD FID TR CO TGT RET 2045 TR", v: 102505829 },
];
const trustMenuCases = [
  [{ name: "PSEG", assetsEOY: 4417985729, cct: psegCct }, false, false, 3,
    "three funds, a live plan with no menu of its own — the shipped case"],
  [{ name: "PSEG", assetsEOY: 4417985729, cct: psegCct }, true, false, 0,
    "the plan publishes its own rows — the trust list must never override a menu"],
  [{ name: "PSEG", assetsEOY: 4417985729, cct: psegCct }, false, true, 0,
    "$0 year-end: 4 plans / 14,514 ppl, where the money has already left"],
  [{ name: "Northrop-shaped", assetsEOY: 11400000000, cct: [{ n: "ONE FUND", v: 11400000000 }] }, false, false, 0,
    "a trust holding a single collective trust is not a menu — 28 plans / 235,635 ppl"],
  /* EXACTLY TWO is the only case that tests the floor ITSELF. Without it,
   * drifting 3 -> 2 changes no verdict here and the control passes while
   * testing nothing -- measured, not assumed. */
  [{ name: "two funds", assetsEOY: 1e9, cct: [{ n: "A", v: 6e8 }, { n: "B", v: 3e8 }] }, false, false, 0,
    "two funds is still not a menu, and it is what makes the floor testable"],
  [{ name: "no cct", assetsEOY: 1e9, cct: [] }, false, false, 0, "379 of 508 trusts carry a list; 129 do not"],
];
for (const [t, own, zero, wantN, why] of trustMenuCases) {
  const twin = ctx.__td(t, own, zero), lib = trustScheduleDMenu(t, own, zero);
  if (JSON.stringify(twin) !== JSON.stringify(lib)) {
    bad++; console.log(`  TRUST-MENU DRIFT ${t.name} own=${own} zero=${zero}`);
  }
  const got = lib ? lib.rows.length : 0;
  if (got !== wantN) { bad++; console.log(`  TRUST-MENU rule moved: ${t.name} want ${wantN} rows, got ${got} — ${why}`); }
}
/* the share, to the digit, on the owner's own trust and on a filing that
 * reports its list $2 ABOVE the trust's own total (one of the 29 does) */
{
  const m = trustScheduleDMenu({ assetsEOY: 4417985729, cct: psegCct }, false, false);
  if (!m || Math.abs(m.share - 1440154275 / 4417985729) > 1e-12) {
    bad++; console.log(`  TRUST-MENU share wrong: ${m && m.share}`);
  }
  const over = trustScheduleDMenu({ assetsEOY: 294275601,
    cct: [{ n: "A", v: 294275601 }, { n: "B", v: 1 }, { n: "C", v: 1 }] }, false, false);
  if (!over || over.share !== 1) { bad++; console.log(`  TRUST-MENU share must clamp at 1, got ${over && over.share}`); }
}
if (bad) { console.error(`generated with ${bad} DRIFT — do not commit`); process.exit(1); }
console.log(`generated; twin agrees with lib-4i on ${names.length} names, with lib-disclose on ${rows.length} rows, ${loans.length} loan-description names, ${annuityRows.length} annuity-contract rows, ${guarFeeNames.length} guarantee-only fee names, ${investmentContractRows.length} investment-contract rows, ${mistypedStockRows.length} mistyped-employer-stock rows and ${mistypedStockFeeNames.length} mistyped-stock fee names and ${issuerFeeCases.length} issuer-priced fee cases, ${citNames.length} collective-trust names and ${loanAnsNames.length} loan-answer names and ${loanVocabNames.length} loan-vocabulary names and ${loanAcctNames.length} loan-account names and ${bankDepNames.length} bank-deposit names and ${espCases.length} employer-stock provenance cases, ${noIdNames.length} no-identity names and ${labelNames.length} label-only names and ${sentNames.length} sentence names and ${issCells.length} issuer-cell strings and ${capNames.length} caption names and ${dateRows.length} date-header rows, and both composed gates over all ${names.length} names`);
