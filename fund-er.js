/* wampo — estimated expense ratios for funds commonly found in 401(k)
 * lineups. Values are approximate published net expense ratios (percent) for
 * the named fund or its typical institutional share class; collective trusts
 * vary by plan pricing. Everything shown from this table is labeled "est."
 * Order matters: first match wins, so specific patterns come first. */

/* ---- T. Rowe Price name shapes ----------------------------------------------
 * TRP is the largest single family in the filed universe ($273B of holdings
 * matched nothing before these rows) and every recordkeeper spells it
 * differently: "T. Rowe Price Retirement 2035 Fund", "T ROWE PRICE RETIRE
 * 2035 TR B", "TROWEPRICE RETRMNT 2035 TRST K", "T. ROWE PRICE RTMT 2035 I
 * FD", "TRP Ret 2035 Active Trust K". One builder per series keeps a row per
 * vintage readable and puts the share-class rules in a single place.
 *
 * A name is REJECTED (left blank) rather than given the Investor ticker when
 * it names:
 *   another sponsor — see TRP_SPONSOR below
 *   advisor / adv, trailing "-R"/" R" — a different share class of the same
 *                fund. Only Investor and I Class tickers were verified, and
 *                a wrong class misstates the fee a participant pays
 *   blend / hybrid / target — separate TRP series with their own tickers
 *                (Blend has its own rows; Hybrid is trust-only, no
 *                registered analogue exists, so it stays blank)
 * The I Class is filed at the END of a name ("... Fund I Class", "... 2040
 * I", "... Bl Chip Gr I Fd"), which is what I_CLASS matches. */
const TRP_MGR = "t\\.? ?rowe(?: ?pr\\w*)?";
/* Another sponsor's fund that merely hires T. Rowe Price as sub-adviser is a
 * DIFFERENT registered fund with its own ticker: "Empower T. Rowe Price Mid
 * Cap Growth Fund", "MM Select T. Rowe Price Rtmt 2040 Fund", "JNL/T. Rowe
 * Price MidCap Growth", "SA/T. Rowe Price Equity Income Strategy". Those get
 * nothing — the universe sweep caught all four claiming TRP's own tickers.
 * A collective trust that names its TRUSTEE first ("Great Gray Trust T. Rowe
 * Price Retirement 2040", "Empower Trust Company, LLC T. Rowe Price
 * Retirement 2040 Fund") IS the TRP strategy in a wrapper, so a sponsor name
 * only disqualifies when no trust word follows it. */
const TRP_SPONSOR = "^(?!.*(?:empower|emp\\b|mm\\b|s(?:el(?:ect|ct)?|lct)\\b|massmutual"
  + "|jnl|sa/|lvip|lincoln|jackson|transamerica|nationwide|voya|vy\\b|john hancock"
  + "|brighthouse|met ?life|pacific life|great.?west)(?![\\s\\S]*\\b(?:tr|trust)\\b))";
const TRP_NOT = TRP_SPONSOR + "(?!.*(?:adv|hybrid|hyb\\b|blend|target|trgt))";
const I_CLASS = "(?:[^a-z0-9]|fund|fd|cl|class|shares?)*i\\b";
// a name ENDING in "- R" / "Class R" is the R share class ("T. ROWE PRICE
// GRTH STK FD - R"), whose ticker is not verified here
const NOT_R_TAIL = "(?![\\s\\S]*(?:[-\\s]r|\\bclass\\s+r|\\br\\s+class(?:es)?)\\s*$)";
const TRP_RET = "(?:retire(?:ment)?|retrmnt|rtmt|rtm)\\s*(?:i |date )?";
// " 2040-R" / " 2040 R" is the R share class; "2040 R1" is a trust class
const NOT_R = "\\b(?!\\s*-?\\s*r\\b)";
// a few recordkeepers file the vintage first ("T. Rowe Price 2030 Retirement Fund")
const trpRet = (y) => new RegExp(TRP_NOT + NOT_R_TAIL + ".*?" + TRP_MGR + ".{0,24}(?:" + TRP_RET + y + NOT_R
  + "|" + y + "\\s+retire(?:ment)?\\b)", "i");
const trpRetI = (y) => new RegExp(TRP_NOT + NOT_R_TAIL + ".*?" + TRP_MGR + ".{0,24}(?:" + TRP_RET + y
  + "|" + y + "\\s+retire(?:ment)?)\\b" + I_CLASS, "i");
const TRP_BL = TRP_SPONSOR + "(?!.*(?:adv|hybrid|hyb\\b)).*?" + TRP_MGR
  + ".{0,24}(?:retire(?:ment)?|ret)\\s*blend\\s*";
const trpBlend = (y) => new RegExp(NOT_R_TAIL + TRP_BL + y + NOT_R, "i");
const trpBlendI = (y) => new RegExp(NOT_R_TAIL + TRP_BL + y + "\\b" + I_CLASS, "i");
const TRP_TGT = TRP_SPONSOR + "(?!.*(?:adv|retire|hybrid|blend)).*?" + TRP_MGR + ".{0,16}target\\s*";
const trpTarget = (y) => new RegExp(NOT_R_TAIL + TRP_TGT + y + NOT_R, "i");
const trpTargetI = (y) => new RegExp(NOT_R_TAIL + TRP_TGT + y + "\\b" + I_CLASS, "i");
// single-strategy funds: "<strategy>" and "<strategy> I" / "... Fund I Class"
const trpFund = (s, no) => new RegExp(
  TRP_SPONSOR + "(?!.*adv)" + NOT_R_TAIL + (no ? "(?!.*" + no + ")" : "") + ".*?" + TRP_MGR + ".{0,24}" + s, "i");
const trpI = (s, no) => new RegExp(
  TRP_SPONSOR + "(?!.*adv)" + NOT_R_TAIL + (no ? "(?!.*" + no + ")" : "") + ".*?" + TRP_MGR + ".{0,16}" + s + I_CLASS, "i");
// "Value" must follow the manager name directly: "Large Cap Value",
// "Mid-Cap Value", "U.S. Value Equity" and "Stable Value" are other funds
const trpValue = (tail) => new RegExp(
  TRP_SPONSOR + "(?!.*adv)" + NOT_R_TAIL + ".*?" + TRP_MGR + "\\s+value\\b" + tail, "i");

/* ---- J.P. Morgan name shapes -------------------------------------------------
 * Every recordkeeper spells this family differently, and the filed universe
 * carries all of these for ONE fund: "JPMorgan Large Cap Growth Fund; Class
 * R6", "JP MORGAN LARGE CAP GROWTH R6", "JPMorgan LgCp Grw Fnd R6",
 * "JPM LG CAP GROWTH R6", "JP Morgan Large Cap Gr R6 Fd".
 *
 * A fund that merely hires J.P. Morgan as SUB-ADVISER is a different
 * registered fund with its own ticker and fee ("JNL/JPMorgan U.S. Government
 * & Quality Bond", "SA JPMorgan MFS Core Bond Strategy"), so a competing
 * sponsor name disqualifies — unless a trust word follows it, which marks the
 * strategy in a wrapper rather than someone else's fund. This is the same rule
 * the T. Rowe Price block already carries, for the same reason. */
const JPM_MGR = "^(?!.*(?:jnl|sa/|sa jpm|lvip|lincoln|jackson|transamerica|nationwide"
  + "|voya|vy\\b|john hancock|brighthouse|met ?life|pacific life|great.?west|empower"
  + "|mm\\b|massmutual|sel(?:ect|ct)?\\b|principal life|pace\\b)(?![\\s\\S]*\\b(?:tr|trust|cit|cf)\\b))"
  + "(?=.*\\b(?:jp\\.? ?morgan|jpmorgan|jpmcb|jpm)\\b)";
// strategy shapes, abbreviation-tolerant: filings drop vowels ("Grw", "Val"),
// split or fuse the cap word ("LgCp", "Lg Cap", "LargeCap") and abbreviate the
// fund word ("Fd", "Fnd")
const JPM_LCG = "l(?:arge|g)\\w*\\.? ?ca?p\\w*\\.? ?gr\\w*";
const JPM_MCV = "mid\\w*\\.? ?ca?p\\w*\\.? ?val\\w*";
const JPM_MCG = "mid\\w*\\.? ?ca?p\\w*\\.? ?gr\\w*";
const JPM_SCG = "sm(?:all)?\\w*\\.? ?ca?p\\w*\\.? ?gr\\w*";
const JPM_EQINC = "eq(?:uity|ty)?\\w*\\.? ?inc\\w*";
const JPM_USEQ = "u\\.? ?s\\.?\\b[^a-z]*eq(?:uity|ty)\\w*";
const JPM_COREPLUS = "core ?plus";
// R6 is the retirement class and the only one whose ticker is claimed here: a
// filed name that states a DIFFERENT class names a different ticker and a
// different fee, and one that states no class does not identify a class at all
const JPM_R6 = "(?:[^a-z0-9]|class|cl|shares?|fd|fund)*r-? ?6\\b";

/* ---- collective-trust class markers -----------------------------------------
 * A recordkeeper rarely writes "Trust". It writes the trust's CLASS at the end
 * of the name: "Vanguard Tgt Retire 2035 Tr I", "... Tr II", "... TR SEL",
 * "... Tr Plus", "T Rowe Price Equity Income TR F". Those are collective
 * trusts — a different vehicle from the mutual fund, with a different fee and
 * NO ticker at all.
 *
 * Found 2026-08-31 by ranking the fund-lookup gap: the guard in
 * fundTickerInfo anchored on "Tr" plus exactly ONE character, so "Tr II" and
 * "TR SEL" walked through it. 308 rows / $13.1B were showing a mutual-fund
 * ticker with no asterisk for a trust the plan actually holds — the precise
 * false claim that guard exists to prevent — and 1,800 rows / $44.8B carried
 * the mutual fund's expense ratio.
 *
 * The class list is CLOSED on purpose. A pattern like "Tr \w+$" would turn
 * every name whose last word follows a stray "Tr" into a trust; only the
 * Roman numerals, the named tiers and a bare single character are trust
 * classes. "TRP" cannot match — \btr\b requires the word boundary. */
const TRUST_CLASS = "\\btr[\\s.-]+(?:i{1,3}|iv|vi{0,3}|sel(?:ect)?|plus|[a-z0-9])\\s*$";

/* A CONSERVATIVE ALLOCATION WAS PUBLISHED AS A GROWTH ALLOCATION, AS FACT.
 *
 * The four LifeStrategy arms (one pair in FUND_ER, one in FUND_TICKER) spelled
 * the allocation word out in full — `conserv(?:ative)?`, `moderate` — while the
 * recordkeepers that file this family drop its vowels. So `Vanguard
 * LifeStrategy Cnsrv Gr Inv` matched neither named arm, fell through to the
 * GROWTH catch-all (whose own lookahead only excluded the literal "conserv"),
 * and published VASGX — the 80/20 LifeStrategy Growth Fund — for a holding the
 * filing names Conservative Growth, which the SEC registers as VSCGX, the 40/60
 * fund. Twice the equity exposure, asserted with no asterisk, and the fee
 * followed it: 0.1 where the table's own Conservative entry, one line above,
 * says 0.12.
 *
 * IT WAS A REACH FAILURE AND NOT A MISSING ENTRY, which is what made it safe to
 * correct with no new source: `Vanguard LifeStrategy Conservative Growth Fund`
 * already resolved to VSCGX at 0.12, so both right answers were in this file
 * and only the abbreviated spellings could not reach them.
 *
 * MEASURED whole-store through the display path, both tables patched together:
 * 422 rows / 410 plans / 323,826 participants / $202,887,862 — 392 VASGX ->
 * VSCGX, 23 VASGX -> VSMGX, 2 gained, 1 VSMGX -> VSCGX; fee 395 at 0.1 -> 0.12
 * and 3 blank -> 0.12, EVERY ONE UPWARD, the direction that cannot be a
 * flattering bias. 0 symbols lost, 0 asterisks moved, 0 shown types moved. All
 * 138 distinct transformations read; 137 state the allocation in the name
 * itself and the 138th carries it in the ISSUER cell.
 *
 * THE RULE IS AN ORDERED SUBSEQUENCE OF THE REGISTERED WORD AND CARRIES NO
 * VOCABULARY OF ABBREVIATIONS. A filing drops whatever vowels it likes, so the
 * pattern accepts the letters it KEPT, in order, anchored on the word's first
 * letter: `cnsrv`, `consv`, `cons`, `consrv`, `csrv`, `cns`, `con`, `cnsv`,
 * `cnserv`, `conserve` and the filer typo `conserative` are all subsequences of
 * `conservative`; `md` and `mod` of `moderate`. This is the shape this record
 * prefers because a closed list of abbreviations is the thing that hid the
 * class in the first place.
 *
 * A NEGATIVE CONTROL PER CONDITION, each variant written directly and run over
 * the whole 7,178-row population, each disagreeing by NAME on exactly its own
 * cases — and two of them corrected a claim this comment made before they were
 * run, so the numbers below are the controls' and not an author's:
 *
 *  - the MANDATORY FIRST LETTER (`c`/`m` before the optionals) is by far the
 *    most load-bearing condition, and NOT for the reason first written here. A
 *    draft of this note said it stops `inv` reading as conservative; `inv` is
 *    not an ordered subsequence of `conservative` at all (there is no `n` after
 *    the `i`), so that was simply false. What the mandatory letter prevents is
 *    the DEGENERATE EMPTY MATCH: with every letter optional the pattern matches
 *    at any word boundary, so `\b…\b` is satisfied by nothing and the
 *    conservative arm claims the whole family — measured, **2,496 rows / 469
 *    names**, including every plain `LifeStrategy Growth` and every
 *    `Moderate Growth`.
 *  - the TRAILING TOKEN BOUNDARY, 19 rows: without it the subsequence may match
 *    a PREFIX of a longer word, which both admits `Mid`/`Modified` as moderate
 *    and — in the lookahead — lets `Companies`, `Account` and `Mutual` refuse
 *    the Growth arm, withdrawing 4 correct answers.
 *  - ORDER (the optionals in the registered word's sequence, rather than a
 *    character class over the same letters), 7 rows. Its COST is named: it
 *    refuses six filer typos a class would have repaired (`Converv`,
 *    `Convervative`, `Consservative`, `Casrv`, `Moderage`, `Mad`). It is kept
 *    because the same class also admits `Vanguard LifeStrat Constant Growth`,
 *    where `Constant` is an ordinary word and asserting VSCGX for it would be a
 *    claim the filing does not make. Refusing a repair is the safe direction.
 *  - the MINIMUM-LENGTH lookahead `(?=[a-z])`, 1 row, and on this store its
 *    only effect is a COST: it refuses `Vanguard LifeStrategy M oderate
 *    Growth`, a broken-font split whose bare `M` really is Moderate. Kept
 *    because a bare `C` or `M` token is otherwise a share-class letter, and
 *    this family has only ever had the Investor class, so such a token would be
 *    someone else's row.
 *  - the widened LOOKAHEADS in the Growth catch-all: **0 rows. DECORATIVE on
 *    this store** and labelled as such below, kept because the spelled-out
 *    originals expressed the same intent and dropping them would quietly
 *    narrow it.
 *
 * RESIDUE, MEASURED AND READ, 16 rows / 9,009 participants keep VASGX where
 * the name states or garbles a non-Growth allocation: six `LifeStrategy Mid
 * Growth`, two `Modified Growth`, seven filer typos and one `Constant Growth`.
 * There is no registered LifeStrategy Mid or Modified fund, so those names are
 * a filer error rather than an abbreviation, and ASSERTING VSMGX from a
 * misspelling is a step beyond expanding a contraction. Named, not silent.
 *
 * THE FILINGS ADJUDICATE IT IN THREE PLACES: `LifeStrat Cnsrv Gr Inv (VSCGX)`,
 * `Vanguard LifeStrategy Consv Growth Inv (VSCGX)` and `1VSCGX Vanguard
 * LifeStrategy Cnsrv Gr Inv` print the symbol we were contradicting, and
 * `Vanguard LifeStrategy 40/60 Cons Gro` prints VSCGX's own registered
 * allocation beside our 80/20 answer.
 *
 * AND A SECOND, INDEPENDENT MECHANISM WAS FOUND WHILE SIZING THIS ONE AND IS
 * NOT FIXED HERE. 114 rows name the fund by its ALLOCATION rather than by the
 * word; this file has no numeric arm, so the stored SEC `stk` is the last stage
 * and wins — and it CONTRADICTS ITSELF: 60/40 publishes VSMGX on 14 rows and
 * VSCGX on 12, 20/80 publishes VASIX on 8 and VASGX on 7. At least one side of
 * each is wrong and the store says so with no external source. Merge-side, so
 * it needs a run; 19 rows / ~5,755 participants. This change makes the 40/60
 * family UNANIMOUS at VSCGX (26 stored rows plus the one corrected here), which
 * is a second route to the same answer. */
const LS_CONSERV = "c(?=[a-z])(?:o)?(?:n)?(?:s)?(?:e)?(?:r)?(?:v)?(?:a)?(?:t)?(?:i)?(?:v)?(?:e)?";
const LS_MODERATE = "m(?=[a-z])(?:o)?(?:d)?(?:e)?(?:r)?(?:a)?(?:t)?(?:e)?";
const LS = "vanguard\\s*life\\s*strat(?:egy)?\\b";
const lsConsGrowth = () => new RegExp(LS + ".*\\b" + LS_CONSERV + "\\b.*growth", "i");
const lsModGrowth = () => new RegExp(LS + ".*\\b" + LS_MODERATE + "\\b.*growth", "i");
const lsIncome = () => new RegExp(LS + ".*income", "i");
/* the catch-all's lookaheads are the SAME patterns, so the two halves cannot
 * drift apart the way the spelled-out pair did. They are not redundant with the
 * named arms above: those require the allocation word to PRECEDE "growth", and
 * a name that states it afterwards is refused here and claimed by nothing,
 * which is the honest answer. Measured on this store: 0 rows take that path, so
 * the lookaheads are DECORATIVE here and kept for the original arms' intent. */
const lsGrowth = () => new RegExp(LS + "(?!.*\\b" + LS_CONSERV + "\\b)(?!.*\\b"
  + LS_MODERATE + "\\b).*growth", "i");

const FUND_ER = [
  // --- Fidelity index ---
  [/fidelity (500|s&p 500) index/i, 0.015],
  [/fidelity total market index/i, 0.015],
  [/fidelity extended market index/i, 0.035],
  [/fidelity mid ?cap index/i, 0.025],
  [/fidelity small ?cap index/i, 0.025],
  [/fidelity total international index/i, 0.06],
  [/fidelity international index/i, 0.035],
  [/fidelity (us|u\.s\.) bond index/i, 0.025],
  [/fidelity freedom index/i, 0.12],
  // --- Fidelity active ---
  [/fidelity freedom/i, 0.5],
  [/fidelity contrafund/i, 0.45],
  [/fidelity growth company/i, 0.5],
  [/fidelity balanced/i, 0.39],
  [/fidelity low[- ]priced stock/i, 0.6],
  [/fidelity diversified international/i, 0.65],
  [/fidelity blue chip growth/i, 0.55],
  [/fidelity otc/i, 0.6],
  [/fidelity puritan/i, 0.47],
  [/fidelity managed income/i, 0.4],
  [/fidelity government cash reserves|fidelity treasury/i, 0.25],
  // --- Vanguard ---
  /* Order is the whole point here: the TRUST editions must be tested before
   * the mutual fund, because they are a different vehicle at a different
   * price. Recordkeepers abbreviate the trust to a class marker rather than
   * the word — "Vanguard Tgt Retire 2035 Tr I", "MFO VANGUARD TARGET RET 2035
   * TR SEL" — so TRUST_CLASS carries that vocabulary and the plain word
   * "trust" is only one of the spellings. Measured 2026-08-31: 1,800 rows /
   * $44.8B of collective trusts were being priced as the mutual fund. */
  /* Lookaheads, not a sequence: the trust word is as often BEFORE the strategy
   * as after it, because the filing names the TRUSTEE first — "Vanguard
   * Fiduciary Trust Vanguard Target 2050 N/R", "Fidelity Management Trust
   * Company - Vanguard Target 2030". Both are collective trusts ("N/R" is the
   * filer saying not registered), and an ordered pattern priced all 26 of them
   * as the mutual fund. */
  [new RegExp("(?=[\\s\\S]*vanguard)(?=[\\s\\S]*t(?:ar)?g(?:e)?t)"
    + "(?:(?=[\\s\\S]*(?:trust|collective|commingled|pool\\b))|(?=[\\s\\S]*" + TRUST_CLASS + "))", "i"), 0.045],
  /* "Retirement" is optional because 8,201 filed rows spell the series
   * "Vanguard Target 2045" with no such word, and the ticker table already
   * resolves those to VTIVX — a name identified well enough to earn a ticker
   * must not be denied its fee. "Institutional" is optional because Vanguard
   * merged the Institutional Target Retirement funds into these on
   * 2022-02-11; every filing in this universe post-dates that merger, so the
   * surviving fund's 0.08% is the right answer for both spellings. */
  [/vanguard (?:instl?|institutional)? ?target (?:retire(?:ment)? )?(?:20\d\d|income)/i, 0.08],
  [/vanguard target retire(ment)?/i, 0.08],
  /* Added 2026-09-17, second Ocala Breeders pass (see the ABBREV note above):
   * one verified rate per specific fund, placed ABOVE the general
   * index/value/cap-alternation rows further down so an exact figure wins
   * over a blanket estimate for the same holding — several of these names,
   * once expanded, would otherwise fall through to that blanket guess (e.g.
   * "Small Cap Value Index" already matches the 0.06% generic row below at
   * line ~187, but the verified Admiral rate is 0.07%). "Inc"/"Em"/"Est"/
   * "Yld"/"Corp" are matched directly here rather than expanded in ABBREV —
   * see the note there. Sources: Vanguard advisor/investor fund profile
   * pages, verified 2026-09-17. */
  [/vanguard equity inc(?:ome)?\b/i, 0.17],
  [/vanguard real est(?:ate)? index/i, 0.13],
  [/vanguard hi(?:gh)?[\s-]*(?:yld|yield)\s*corp(?:orate)?/i, 0.12],
  [/vanguard inflation protected(?: securities)?/i, 0.10],
  [/vanguard em(?:erging)?(?:\s+mkts?|\s+markets?)? stock index/i, 0.13],
  [/vanguard small[- ]?cap value index.*\badmiral\b/i, 0.07],
  [/vanguard mid[- ]?cap value index/i, 0.07],
  [/vanguard mid[- ]?cap growth index/i, 0.07],
  [/vanguard small[- ]?cap growth index/i, 0.07],
  [/vanguard intermediate[- ]?(?:term)? bond index/i, 0.06],
  [/vanguard total world stock index/i, 0.09],
  [/vanguard international growth\b/i, 0.26],
  [/vanguard treasury money market/i, 0.07],
  // see the LifeStrategy note above FUND_ER: the allocation word is matched as
  // an ordered subsequence, so a vowel-dropped filing reaches the same figure
  // the spelled-out name already reached
  [lsConsGrowth(), 0.12],
  [lsModGrowth(), 0.10],
  [lsIncome(), 0.10],
  [lsGrowth(), 0.10],
  [/metwest total return/i, 0.45],
  [/vanguard (500|institutional) index/i, 0.02],
  [/vanguard russell \d+ .*(index|trust)/i, 0.05],
  [/vanguard total (stock|bond|international)/i, 0.04],
  [/vanguard (extended|mid[- ]?cap|small[- ]?cap|developed|growth|value) .*index/i, 0.05],
  [/vanguard short[- ]term bond index/i, 0.05],
  [/vanguard wellington/i, 0.17],
  [/vanguard primecap/i, 0.31],
  [/vanguard windsor/i, 0.3],
  [/vanguard cash reserves federal money market/i, 0.10],
  [/vanguard federal money market/i, 0.11],
  [/vanguard explorer/i, 0.30],
  [/vanguard ftse social index/i, 0.12],
  [/vanguard small[- ]?(cap )?value index/i, 0.06],
  // --- BlackRock ---
  [/blackrock lifepath index/i, 0.09],
  [/blackrock lifepath/i, 0.2],
  [/blackrock (equity|russell \d+|s&p 500|acwi|msci) .*index/i, 0.03],
  [/blackrock (short[- ]term investment|stif|liquidity)/i, 0.1],
  [/blackrock (us|u\.s\.) debt index/i, 0.03],
  [/blackrock total return/i, 0.4],
  [/blackrock high yield/i, 0.5],
  // --- State Street / SSGA / Northern Trust / Geode ---
  [/(ssga|ssg?a|state street).*(s&p 500|500 index|equity index)/i, 0.02],
  [/(ssga|state st(reet)?).*target (retire(ment)?|date)/i, 0.09],
  [/(ssga|state street).*(bond|aggregate).*index/i, 0.04],
  [/(ssga|state street).*index/i, 0.05],
  /* `nt ` had NO LEADING WORD BOUNDARY, so it matched the last two letters of
   * any ordinary word before a space and published Northern Trust's collective-
   * index estimate on another house's fund: 970 rows / 506 plans / 1,291,747
   * participants / $3,688,721,567, across 730 distinct names, 0 of which lose
   * their fee (every one resolves to a correctly attributed house or to the
   * generic estimate). The live triggers are the filing abbreviations rather
   * than anything exotic -- `INT ` for International or Intermediate (VANGUARD
   * TOTAL INT STOCK INDEX, NUVEEN INT EQ INDEX R6, SCHWAB FUNDMTL INT SMMID
   * INDEX), `Government `, `Management ` (Fidelity Management Trust Company's
   * whole index range), `Retirement ` (MyWayRetirement Index 2060), `Quant `
   * (PGIM Quant Solutions) and `Installment `.
   *
   * THIS IS THE SAME MECHANISM AS THE 2026-09-29 `gic` FIX IN THIS FILE, which
   * had its boundary on the END and none at the START and so matched the tail of
   * "strateGIC" across 5,604 rows. An audit of every short alternative in the
   * table found six reachable from inside a longer word, and `nt` is the only
   * one whose tail-matches are ordinary words: measured against the store's
   * 415,861 distinct published names, `nt` appears as a word tail in 67,603 of
   * them while `ssga` reaches 4, `dfa` 8, `acwi` 1, `msci` 3 and `ntgi` 0.
   * OCCURRENCE IS NOT RESOLUTION, and asking the second question is what settled
   * it: of those twelve, SEVEN actually resolve through the unbounded token --
   * all six `dfa` ones plus `Lincoln National Life Insurance Co. SALASSgA S&P
   * MidCp Idx Non-Ln` -- and every one is an OCR weld of the house's OWN name
   * (`IDFA Real Estate Securities Portfolio`, `Empower Annuity Insurance
   * CompaDFA Emerging Markets Core Equity I`), so there the missing boundary is
   * RESCUING a damaged name and bounding it would withdraw a correct fee. The
   * other five never reach the pattern. So the boundary is added here and
   * deliberately NOT swept across the others.
   *
   * THE SIBLING RULE'S STRICTER FORM WAS MEASURED AND REJECTED. `ntSp500Re`
   * nine lines below trusts a bare `nt` only next to "collective", and applying
   * that here costs 52 rows / 37,289 participants of GENUINE Northern Trust
   * attribution -- `NT Agg Bond Index Fund NL T4` (15 rows) is a real NT
   * collective index fund that does not say "collective" -- and withdraws one
   * entry's fee entirely ($424,363,958). The distinction is principled: that
   * pattern asserts a TICKER, which is a claim about identity, where this one
   * supplies a labelled estimate, and in this population a standalone `NT`
   * beside `index` really is Northern Trust. */
  [/(northern trust|\bnt\b|ntgi).*index/i, 0.05],
  [/(northern trust|ntgi).*(government|short[- ]term|stif)/i, 0.15],
  [/geode/i, 0.05],
  // --- T. Rowe Price ---
  // Retirement Blend is priced as ONE all-inclusive fee across every vintage:
  // 0.41% Investor, 0.24% I Class (2035/2040 prospectus + fact sheets).
  [trpI("(?:retire(?:ment)?|ret)\\s*blend\\s*(?:20\\d\\d)?", null), 0.24],
  [/t\.? ?rowe(?: ?pr\w*)?.{0,24}(?:retire(?:ment)?|ret)\s*blend/i, 0.41],
  /* Retirement (active) collective-trust editions — negotiated per plan class.
   *
   * TRUST_CLASS is here for the same reason it is in the Vanguard rows, and
   * this family proves the point with its own inconsistency. Measured
   * 2026-09-01, these two sat side by side in the shipped data:
   *   "T. Rowe Price Retirement 2040 Trust"  ->  0.37   (the trust fee)
   *   "TRP Retirement 2040 TR-E"             ->  0.59   (the MUTUAL FUND fee)
   * Same manager, same strategy, same vintage, same vehicle — two different
   * answers, because this row demanded the word "trust" spelled out and the
   * recordkeeper wrote the trust's CLASS instead ("TR-E", "TR-D", "Trust E").
   *
   * Nothing is invented here: the marker-spelled names are routed to the
   * trust estimate this table already carries, rather than being given the
   * fee of a different vehicle. */
  [new RegExp("t\\.? ?rowe(?: ?pr\\w*)?.{0,24}retire(?:ment)?"
    + "(?:[\\s\\S]*(?:trust|\\bcit\\b|collective|commingled)|[\\s\\S]*" + TRUST_CLASS + ")", "i"), 0.37],
  // Retirement (active) mutual funds — Investor class net ER, per vintage
  // (fact sheets; the series runs 0.49 short-dated to 0.64 long-dated).
  // I Class names get the Investor figure as an upper bound: only the 2060
  // I Class ER (0.46) could be verified, so no I-class row is asserted.
  [trpRet("2005"), 0.49],
  [trpRet("2020"), 0.51],
  [trpRet("2025"), 0.53],
  [trpRet("2030"), 0.55],
  [trpRet("2035"), 0.58],
  [trpRet("2040"), 0.59],
  [trpRet("2045"), 0.60],
  [trpRet("2050"), 0.62],
  [trpRet("2055"), 0.64],
  [trpRet("2060"), 0.64],
  [trpRet("2065"), 0.64],
  // Retirement Balanced / 2010 / 2015 all file 0.49 (fact sheets)
  [new RegExp(TRP_SPONSOR + ".*?t\\.? ?rowe price retirement", "i"), 0.49],
  [trpI("bl(?:ue)? chip\\s*(?:growth|gr\\w*)"), 0.57],        // I Class TBCIX
  [trpFund("(?:bl(?:ue)? chip|bc grwth)"), 0.70],  // Investor TRBCX
  [trpI("growth stock"), 0.52],                          // I Class PRUFX
  [trpFund("growth stock"), 0.66],  // Investor PRGFX
  [trpFund("large[- ]?cap core growth"), 0.56],  // TPLGX
  [trpFund("(?:large|lrg)[- ]?ca?p growth"), 0.55],  // TRLGX
  [trpI("mid[- ]?cap growth", "diversified"), 0.63],                    // I Class RPTIX
  [trpFund("mid[- ]?cap growth", "diversified"), 0.77],  // Investor RPMGX
  [trpFund("mid[- ]?cap value"), 0.65],
  [trpFund("new horizons"), 0.64],
  [trpFund("equity income"), 0.68],
  [trpFund("institutional small[-. ]?\\s*cap stock"), 0.66],
  [trpFund("small[-. ]?\\s*cap value"), 0.79],
  [trpFund("small[-. ]?\\s*cap stock"), 0.92],
  [/t\.? ?rowe price spectrum conservative/i, 0.62],
  [/t\.? ?rowe price stable value/i, 0.3],
  // --- American Funds (R6) ---
  [/american funds.*europacific/i, 0.46],
  [/american funds.*new world/i, 0.57],
  [/american funds.*washington mutual/i, 0.26],
  [/american funds.*growth fund of america/i, 0.3],
  [/american funds.*target date/i, 0.32],
  // filings sometimes drop the n ("America Funds American Balanced") —
  // match on the fund name itself
  [/american balanced/i, 0.28],
  [/american funds/i, 0.4],
  // --- other managers ---
  [/dodge & cox stock/i, 0.51],
  [/dodge & cox international/i, 0.62],
  [/dodge & cox income/i, 0.41],
  [/mfs value/i, 0.44],
  [/mfs .*(growth|international)/i, 0.6],
  [/undiscovered managers behavioral value/i, 0.8],
  [/fidelity.*total bond/i, 0.45],
  [/fidelity.*government money market/i, 0.42],
  [/vanguard federal(?! reserve)/i, 0.11],
  [/vanguard equity income/i, 0.17],
  [/blackrock mid cap growth equity/i, 0.71],
  /* J.P. Morgan, added 2026-08-31 after an owner report that JMVYX showed no
   * ticker or fee. The family was the fourth largest blank in the filed
   * universe: 32,964 plan-appearances across 6,913 distinct spellings and
   * $128.3B, and the table held exactly two JPMorgan rows. Net expense ratios
   * below are the R6 class, which is what a 401(k) menu almost always holds;
   * every one was read from a fund-level source and cross-checked, after a
   * quote aggregator returned 0.84% for JLGMX — a different share class, and
   * the reason each of these was confirmed twice rather than once. */
  [new RegExp(JPM_MGR + ".*" + JPM_LCG, "i"), 0.44],
  [new RegExp(JPM_MGR + ".*" + JPM_EQINC, "i"), 0.45],
  [new RegExp(JPM_MGR + ".*" + JPM_MCV, "i"), 0.6],
  [new RegExp(JPM_MGR + ".*" + JPM_MCG, "i"), 0.65],
  [new RegExp(JPM_MGR + ".*" + JPM_SCG, "i"), 0.74],
  [new RegExp(JPM_MGR + ".*" + JPM_USEQ, "i"), 0.44],
  [new RegExp(JPM_MGR + ".*" + JPM_COREPLUS, "i"), 0.38],
  [new RegExp(JPM_MGR + ".*(?:smartretirement|target)", "i"), 0.29],
  [new RegExp(JPM_MGR + ".*core bond", "i"), 0.34],
  [/pimco (total return|income)/i, 0.51],
  [/pimco inflation/i, 0.45],
  [/pimco all asset/i, 0.87],
  [/victory sycamore/i, 0.55],
  [/clearbridge international growth/i, 0.85],
  [/janus henderson/i, 0.7],
  [/principal high yield/i, 0.61],
  [/boston partners large cap value/i, 0.45],
  [/dfa |dimensional/i, 0.3],
  [/schwab .*index/i, 0.04],
  [/schwab .*money/i, 0.26],
  [/galliard|putnam stable|invesco stable/i, 0.35],
  [/harbor capital appreciation/i, 0.59],
  [/artisan (mid cap|international)/i, 0.95],
  [/neuberger berman/i, 0.65],
  [/wells fargo|allspring/i, 0.45],
  [/eagle|carillon/i, 0.75],
  [/oakmark/i, 0.8],
  [/hartford core equity/i, 0.39],
  [/baird (aggregate|core)/i, 0.3],
  [/metropolitan west total return/i, 0.44],
  [/loomis sayles/i, 0.6],
  [/columbia (dividend|contrarian)/i, 0.65],
  [/columbia emerging markets/i, 1.0],
  [/lord abbett growth leaders/i, 0.55],
  [/diamond hill large cap/i, 0.55],
  [/goldman sachs stable value/i, 0.35],
  // --- generic fallbacks (keep last) ---
  [/target (retirement|date) .*index|index target/i, 0.1],
  [/s&p ?500 index|500 index/i, 0.03],
  [/equity index|stock index|bond index|aggregate index|russell \d+ index|msci .*index|acwi/i, 0.06],
  [/\bindex\b/i, 0.1],
  [/money market|cash reserves|treasury only/i, 0.2],
  /* `gic\b` HAD NO LEADING WORD BOUNDARY, so it matched the last three letters
   * of "strateGIC". Found 2026-09-29 by the participant-weighted draw, sizing
   * what was left of the fabricated 0.35 after every display guard: 5,604 rows
   * / 5,028 plans / 7,324,367 participants / $7,110,334,527 were being priced
   * as guaranteed investment contracts because their name says "Strategic" --
   * `Vanguard Strategic Equity Fund`, `Fidelity Strategic Income`, `BlackRock
   * Strategic Global Bond`, `Thornburg Strategic Income R6`. All 1,904 distinct
   * names were read and every one is a real registered fund.
   *
   * app.js's own `gicRow` has always been `/stable value|\bgic\b/i` -- the same
   * concept, written correctly in one file and not in this one, which is why no
   * display guard could see it: they suppress by TYPE and this fabricates by
   * NAME.
   *
   * THE `(?:sa)?` IS NOT DECORATION. A SAGIC is a Separate Account GIC and
   * really is a guarantee product; a naive `\bgic\b` stops matching it. 114
   * distinct names / 292 rows depend on it -- `SAGIC Diversified Bond II`,
   * `MassMutual SAGIC Core Bond I` -- and they must keep the number. */
  [/stable value|managed income|guaranteed|\b(?:sa)?gic\b/i, 0.35],
];

/* ---- recordkeeper abbreviations ---------------------------------------------
 * Big plans file the recordkeeper's SHORT name, not the fund's: Amazon's 4i
 * lists "VANG EXPLORER ADM", "VANG FTSE SOC IDX IS", "AF EUROPAC GROWTH R6".
 * Every pattern below expects the written-out name, so these rows matched
 * nothing and showed a blank ticker and no ER. Expansion happens only for
 * LOOKUP — the filed name is what the table still displays.
 * Only unambiguous contractions are listed. "IS" is expanded solely at the end
 * of a name (a share class there, but the verb anywhere else), and no entry
 * invents a share class the filed name doesn't state. */
const ABBREV = [
  [/\bVANG\b|\bVG\b/gi, "Vanguard"],
  [/\bAF\b/gi, "American Funds"],
  [/\bAM ?FDS\b/gi, "American Funds"],
  [/\bTRP\b/gi, "T. Rowe Price"],
  [/\bOAKMRK\b/gi, "Oakmark"],
  [/\bSVNG\b/gi, "Savings"],
  [/\bRET\b/gi, "Retirement"],
  [/\bIDX\b/gi, "Index"],
  [/\bINTL\b/gi, "International"],
  [/\bMKT\b|\bMK\b/gi, "Market"],
  [/\bTL\b/gi, "Total"],
  [/\bTOT\b/gi, "Total"],
  [/\bBD\b/gi, "Bond"],
  [/\bSM\b/gi, "Small"],
  [/\bLG\b/gi, "Large"],
  [/\bVAL\b/gi, "Value"],
  [/\bGRWTH\b|\bGRTH\b/gi, "Growth"],
  [/\bSOC\b/gi, "Social"],
  [/\bSTK\b/gi, "Stock"],
  [/\bRTN\b/gi, "Return"],
  // "INC" is Incorporated almost everywhere; inside a target-date name it is
  // the Income vintage ("VANGUARD TARGET INC")
  [/\bTARGET INC\b/gi, "Target Retirement Income"],
  [/\bEUROPAC\b/gi, "EuroPacific"],
  [/\bCR FED MM\b/gi, "Cash Reserves Federal Money Market"],
  [/\bMM\b/gi, "Money Market"],
  [/\bADM\b/gi, "Admiral"],
  [/\bINST\b/gi, "Institutional"],
  [/\bIS$/i, "Institutional Shares"],
  /* Added 2026-08-31 from the ranked blanks, after an owner report about a
   * missing ticker. Every contraction below was taken from filed names that
   * matched nothing, and each one names a fund the table ALREADY carries — so
   * these are spelling gaps, not missing funds:
   *   "Vanguard Tgt Rmt 2050 Inv Fund"   549 plans
   *   "Fid 500 Ind" / "Fid Govt Mmkt"    512 / 490 plans
   *   "Fidelity Total Bond K6"           392 plans
   *   "BlackRock Md-Cp Gr Eq K Fd"       179 plans
   * "INV" is deliberately absent: it is the Investor share class in a Vanguard
   * name and "Investment"/"Investors" in a hundred others, and inventing a
   * share class is the one thing this table must not do. */
  [/\bTGT\b/gi, "Target"],
  [/\bRMT\b|\bRTMT\b|\bRETIRE\b/gi, "Retirement"],
  [/\bFID\b/gi, "Fidelity"],
  [/\bIND\b(?! ?fd)/gi, "Index"],
  [/\bGOVT\b|\bGVT\b/gi, "Government"],
  [/\bMMKT\b|\bMMKTS\b/gi, "Money Market"],
  [/\bMD-?CP\b/gi, "Mid Cap"],
  [/\bMID-?CAP\b/gi, "Mid Cap"],
  [/\bSM-?CP\b|\bSMCP\b/gi, "Small Cap"],
  [/\bLGCP\b|\bLG-?CP\b/gi, "Large Cap"],
  [/\bGR\b|\bGRW\b|\bGRO\b/gi, "Growth"],
  [/\bEQ\b/gi, "Equity"],
  [/\bFND\b|\bFD\b/gi, "Fund"],
  [/\bDIVID\b/gi, "Dividend"],
  [/\bAPPREC\b|\bAPPR\b/gi, "Appreciation"],
  [/\bDEVELOP\b|\bDEVLP\b/gi, "Developed"],
  [/\bEMRG\b|\bEMERG\b|\bEMG\b/gi, "Emerging"],
  [/\bMKTS\b/gi, "Markets"],
  [/\bINFL\b/gi, "Inflation"],
  [/\bPROT\b|\bPROTECT\b/gi, "Protected"],
  [/\bSECS\b|\bSEC\b/gi, "Securities"],
  [/\bBAL\b/gi, "Balanced"],
  [/\bMOD\b/gi, "Moderate"],
  [/\bALLOC\b|\bALLOCTN\b/gi, "Allocation"],
  [/\bGLBL\b|\bGLB\b/gi, "Global"],
  [/\bOPPTY\b|\bOPP\b/gi, "Opportunity"],
  [/\bSTRAT\b/gi, "Strategic"],
  /* Added 2026-09-15 after the whole-store measurement that found 80% of
   * published holding rows carrying no fund identity. Every contraction below
   * was taken from filed names that matched nothing and that reach a fund the
   * table ALREADY carries once the word is written out — the REPAIR half of
   * that gap. Funds the table does not carry at all (RNWGX, VIGAX, VGSLX …)
   * are a different problem and nothing here invents one.
   * Each row was checked against the flip list it produces, not just added:
   * a rewrite that reached a DIFFERENT fund was dropped rather than kept. */
  [/\bINDX\b/gi, "Index"],
  [/\bTTL\b|\bTOTL\b/gi, "Total"],
  [/\bINSTL\b|\bINSTI\b|\bINSTIT\b|\bINSTITL\b/gi, "Institutional"],
  [/\bMRKT\b/gi, "Market"],
  [/\bMRKTS\b/gi, "Markets"],
  [/\bSML\b/gi, "Small"],
  [/\bCHP\b/gi, "Chip"],
  [/\bEQTY\b|\bEQUTY\b/gi, "Equity"],
  [/\bINTNL\b|\bINTERNATL\b/gi, "International"],
  [/\bAGGR\b/gi, "Aggregate"],
  [/\bPRTCT\b|\bPRTCTD\b/gi, "Protected"],
  [/\bRTRN\b/gi, "Return"],
  // found in a random draw of PUBLISHED lineups rather than in the gap list:
  // "Vgd Trgt Rtmt 2030 Trust II" is a whole target-date menu the table
  // already carries, spelled in a way no rule reached
  [/\bVGD\b|\bVGRD\b|\bVNGRD\b/gi, "Vanguard"],
  [/\bTRGT\b/gi, "Target"],
  [/\bRTRMT\b/gi, "Retirement"],
  [/\bINTERNTL\b/gi, "International"],
  // the Income vintage of a target-date series: "Vanguard Tgt Rmt Inc Inv"
  // expands to "… Retirement Inc", which no pattern spells that way
  [/\bRetirement Inc\b(?!ome)/gi, "Retirement Income"],
  /* Added 2026-09-17 from an owner-sent page (Ocala Breeders Sales Co.,
   * 123 participants, ADP): "Van Target Retire 2030" and seven sibling
   * vintages with no ticker. "VANG" and "VGD" were listed; the plainest
   * Vanguard contraction of all, "VAN", was not. Measured on the live store
   * BEFORE adding it: 11,580 published rows / 1,941 plans / 4,213,740
   * participants begin "Van " or "Vang ", and 8,624 of those rows resolved
   * to nothing — "Van Target Retire YYYY" 3,734 rows, "Van Targ Retire YYYY"
   * 781, "Van Target Retire Inc" 391, "Van Target Retire YYYY - Inv" 221.
   * Negative control kept in the sizer: VanEck / Van Eck rows (commodity
   * index, gold) resolve to nothing before and after, because "Vanguard Eck"
   * names no fund in the table. */
  [/\bVAN\b/gi, "Vanguard"],
  [/\bTARG\b/gi, "Target"],
  /* Added 2026-09-17, second pass over the same Ocala Breeders Sales Co.
   * population: "Van Target Retire YYYY" is fixed, and what remains blank in
   * that plan's lineup is Vanguard funds the table never carried at all —
   * "Vang Equity Inc Adm", "Vang Hi Yld Corp Adm", "Van Infl Protected Sec -
   * Admr" and a dozen more "... Idx Adm" spellings. Each contraction below is
   * a single glued token with no internal word boundary for the existing
   * per-word rules to catch ("Smcpvl" has no boundary between CP and VL for
   * the standalone SM/CP/VAL rules to reach), or a share-class-tail spelling
   * ("Admr", "Admir") the plain "\bADM\b" rule does not cover. Ambiguous
   * tokens ("Inc", "Em", "Est", "Yld", "Corp") are deliberately NOT expanded
   * here — same rule as "INC" above — and are instead matched directly by
   * the new FUND_ER/FUND_TICKER regexes, which can afford to be narrow
   * because they already require "vanguard" and the rest of the fund's own
   * words. */
  [/\bSMCPVL\b/gi, "Small Cap Value"],
  [/\bMDCPVAL\b/gi, "Mid Cap Value"],
  [/\bMDCPGR\b/gi, "Mid Cap Growth"],
  [/\bINTM\b/gi, "Intermediate"],
  [/\bWLD\b/gi, "World"],
  [/\bDev Market\b/gi, "Developed Market"],
  [/\bADMR\b|\bADMIR\b/gi, "Admiral"],
  [/\bFED\b/gi, "Federal"],
  // "Vmmr-" is a recordkeeper feed prefix in front of "Fed Mmkt" ("Vang
  // Vmmr-Fed Mmkt", 105 rows) that names no fund on its own; stripping it
  // (with its trailing hyphen, so no orphan "-" is left behind) lets the
  // existing "vanguard federal money market" rule reach the fund it is
  // actually naming. Nothing else in the filed universe uses this token —
  // it stands for nothing else a stripped-empty rule could misname.
  [/\bVMMR-?\b/gi, ""],
];
/* Contractions that stand for TWO different words, which is why they cannot
 * live in the list above: "Mid Cp Index" is Cap and "Blue Cp Growth" is Chip.
 * Rather than guess from context, expandFundVariants tries both and the fund
 * table decides — a spelling that names no fund matches nothing, and a
 * spelling that names one is the fund the filing meant. */
const ABBREV_ALT = [[/\bCP\b/gi, ["Cap", "Chip"]]];
/* Nouns that carry no identity: a filed name may have them where a pattern
 * does not ("PIMCO Income FUND Institutional CLASS" vs /pimco income inst/),
 * so one variant drops them. Dropping cannot invent a fund — it can only let
 * a pattern that already names this manager and strategy see them adjacent. */
const FILLER_NOUN = /\b(?:fund|fd|shares|shs|class|cl)\b/gi;
/* …and the mirror case: a registered fund is "<Strategy> Fund Class R6", so a
 * filed "MFS Value R6" has the noun dropped instead. Only a name ENDING in a
 * bare share class gets it back, and only when it says "fund" nowhere. */
const CLASS_TAIL = /\s(?:class\s+)?(?:r[1-6]|k6?|y|z|adm|admiral|investor)\s*$/i;
// eslint-disable-next-line no-unused-vars
function expandFundName(name) {
  // (R)/(TM)/(SM) marks sit mid-name in recordkeeper feeds and broke every
  // contiguous pattern: "Fidelity(R) Growth Company" never matched
  // /fidelity growth company/ -- $43.5B of holdings across the universe.
  let s = String(name).replace(/[\u00ae\u2122\u2120]/g, " ");
  for (const [re, full] of ABBREV) s = s.replace(re, full);
  return s.replace(/\s{2,}/g, " ").trim();
}

/* Every spelling of one filed name that is worth looking up, base first.
 *
 * WHY A LIST AND NOT ONE STRING. Expansion used to be a single deterministic
 * rewrite, which forces a guess whenever a contraction is ambiguous and makes
 * a pattern's word order law. Trying a handful of spellings instead lets the
 * fund table adjudicate: a variant that names no fund matches nothing and
 * costs a regex test, and a variant that names one is what the recordkeeper
 * abbreviated. Nothing here can invent a fund \u2014 every variant is the same
 * words, respelled \u2014 and the caller still tests the RAW filed name too.
 *
 * PARTIAL EXPANSION IS THE HAZARD, measured: rewriting "INTL"->International
 * and leaving "SM" alone turns "OAKMARK INTL SM CAP INST" into a string that
 * satisfies /oakmark international(?!\s+small)/ and claims OAKIX, which is
 * Oakmark International \u2014 a DIFFERENT fund from the Small Cap one the filing
 * names. So every variant here is fully expanded through ABBREV before any
 * further rewrite, and the negative-control list in the tests pins that case. */
// eslint-disable-next-line no-unused-vars
function expandFundVariants(name) {
  const base = expandFundName(name);
  const seeds = [base];
  for (const [re, words] of ABBREV_ALT) {
    if (!re.test(base)) continue;
    const next = [];
    for (const s of seeds) for (const w of words) next.push(s.replace(re, w));
    seeds.length = 0;
    for (const s of next.slice(0, 4)) seeds.push(s);
  }
  const out = [];
  for (const s of seeds) {
    if (!out.includes(s)) out.push(s);
    const stripped = s.replace(FILLER_NOUN, " ").replace(/\s{2,}/g, " ").trim();
    if (stripped.length > 6 && !out.includes(stripped)) out.push(stripped);
    if (!/\bfunds?\b/i.test(s) && CLASS_TAIL.test(s)) {
      const withNoun = s.replace(CLASS_TAIL, (m) => " Fund" + m);
      if (!out.includes(withNoun)) out.push(withNoun);
    }
  }
  return out;
}

// eslint-disable-next-line no-unused-vars
/* THE AMERICAN FUNDS BLOCK IS CALIBRATED FOR ONE SHARE CLASS AND WAS APPLIED TO
 * ALL OF THEM. Its own section header at the top of FUND_ER reads
 * `--- American Funds (R6) ---`, and not one pattern beneath it tests the
 * class — so a holding the filing names `American Funds Eupac R4` or
 * `American Balanced Fund Class A` published the R6 number.
 *
 * Measured on the v188 store through this table: 10,396 rows / 2,240 plans /
 * 2,072,706 participants / $9,239,809,172 state a class that pays a 12b-1 fee
 * (R-1, R-2, R-3, R-4, A, C, F-1) and were priced as if it did not. R-5, R-6
 * and F-2 pay none, which is why those keep the number.
 *
 * NO REPLACEMENT NUMBER IS PUBLISHED, and that is deliberate rather than lazy.
 * The real per-class figures could not be SOURCED — capitalgroup.com and the
 * Voya fact sheets are both blocked by the egress proxy — and this project's
 * rule is that a fee is sourced, never derived. So the claim is withdrawn
 * instead of replaced: a blank cell says "we cannot identify this", which is
 * true, where 0.32% on an R-2 holding says something false. `A blank is
 * honest; a name reads as knowledge` is already on this record about
 * recordkeepers, and it applies to fees at least as strongly.
 *
 * Deliberately NOT generalised to other houses. The evidence here is the
 * table's own comment, in this repository; MFS, Putnam and the rest have share
 * classes too, but nothing in the table states which class their numbers are,
 * so refusing them would be a guess in the other direction. */
const AF_HOUSE = /american funds?|americanfunds|\bam(?:er)?\.? ?f(?:un)?ds?\b|amerfds|american balanced|europacific|eupac|washington mutual|growth fund of america/i;
/* `A-CLASS` IS A CLASS, and this arm read only `class a`. Found 2026-09-29 by
 * reading a random 60 of the rows the new issuer-priced fee arm would add:
 * `{AMERICAN FUNDS} EUROPACIFIC GROWTH FUND A-CLASS` came back 0.46, the R-6
 * number, for a holding whose own name states Class A. One filer writes the
 * designation reversed, and the whole-store cost of closing it is exactly ONE
 * published cell (555 participants, the same plan) — withdrawn, never
 * re-priced, for the reason the block above gives. */
const AF_LOAD_CLASS = /\b(?:r-? ?[1234]|class ?[ac]|cl ?[ac]|[ac][- ]class|f-? ?1)\b/i;
const AF_NOLOAD_CLASS = /\b(?:r-? ?[56]|r-?5e|f-? ?2|class ?f-?2)\b/i;

function fundER(name) {
  if (!name) return null;
  if (/self-directed|brokerage|individually listed|participant loan/i.test(name)) return null;
  if (/common stock|company stock|employer stock/i.test(name)) return null;
  if (AF_HOUSE.test(name) && AF_LOAD_CLASS.test(name) && !AF_NOLOAD_CLASS.test(name)) return null;
  const vs = expandFundVariants(name);
  for (const [re, er] of FUND_ER) if (re.test(name) || vs.some((v) => re.test(v))) return er;
  return null;
}

/* A FILING STATING INSTITUTIONAL PLUS GOT A DIFFERENT AND USUALLY RETAIL CLASS.
 * The bare `vanguard institutional index` / `… total stock market index` arms
 * below assert a class the filed name never states, and where the name DOES
 * state one they were asserting a different one: measured through app.js's own
 * lookupTicker on the pv-196 store, 394 rows / 263 plans / 3,303,464
 * participants / $41,960,090,164 name an Institutional Plus share class, 296 of
 * them are answered with a symbol, and only the 4 carrying the filing's own
 * printed symbol (#528's `ftk`) get it right. VINIX is the INSTITUTIONAL class;
 * the other six answers — VSMAX, VIMAX, VEXAX, VBTLX, VTIAX, VTSAX — are
 * ADMIRAL, a retail class, so the number beside them errs in the flattering
 * direction.
 *
 * Every corrected symbol is READ OUT OF sec-funds.json, the SEC's own series and
 * class registry, not recalled: VANGUARD INSTITUTIONAL INDEX FUNDS :: Vanguard
 * Institutional Index Fund registers VINIX "Institutional Shares" and VIIIX
 * "Institutional Plus Shares"; VANGUARD INDEX FUNDS :: Small-Cap VSCPX, Mid-Cap
 * VMCPX, Extended Market VEMPX, Total Stock Market VSMPX; VANGUARD BOND INDEX
 * FUNDS :: Total Bond Market VBMPX; VANGUARD STAR FUNDS :: Total International
 * Stock VTPSX. A fee is SOURCED, never derived, and so is a share class.
 *
 * THE MATCH IS ORDER-FREE AND THAT WAS MEASURED RATHER THAN ASSUMED. The filer
 * writes the class first on 5 rows (`Institutional Plus Shares Vanguard Mid Cap
 * Index`), and the obvious objection — that such a lead is the PREVIOUS row's
 * tail — is refuted by the stored filed order on 0 of 5. The risk order-free
 * matching carries is a row naming TWO of the seven funds, where whichever entry
 * sits first in the table would win: across the whole population that is 0 rows.
 *
 * THE REGISTRY REFUSES THE TWO WELDS BY ITSELF, which is why no vocabulary of
 * weld shapes is needed. `Instl Plus Shares Vanguard PRIMECAP Fund` and
 * `Institutional Plus Shares Fidelity Contrafund Class K` carry a leading marker
 * for a series that registers NO Institutional Plus class — PRIMECAP has only
 * Investor and Admiral, Contrafund only its base class and Class K — so there is
 * no entry for them to reach and both keep the answer they have. The Contrafund
 * row is the separate owner-gated wrong-class item, not this one.
 *
 * THE CONTRADICTING-CLASS LOOKAHEAD CANNOT FIRE TODAY AND IS LABELLED AS SUCH.
 * Exactly one row states two different classes — `Inst'l Plus Vanguard Intl.
 * Growth Fund Admiral Shr`, whose sibling row above it is `Instl Class Vanguard
 * Equity Inc. Fund Admiral Shr`, the same filer's house style — and it already
 * resolves to null because no entry names Intl. Growth. The guard stays because
 * the shape is real and one wrong class is worse than one refused repair; it is
 * recorded here as unable to fire rather than carried as if it were load-bearing.
 */
const VG_IPLUS = String.raw`(?:institutional|inst'?l?)\s*(?:plus|\+)`;
const vgIPlus = (fund) => new RegExp(
  String.raw`^(?!.*\b(?:admiral|investor)\b)(?=.*\bvanguard\b)(?=.*${fund})(?=.*${VG_IPLUS})`, "i");

/* ---- PIMCO RealPath Blend: the builder, the two class tokens, and the veto --
 * See the entries in FUND_TICKER for the placement argument (a pooled row never
 * reaches that table, which is how the collective-trust rows stay blank) and
 * for why `realpath` rather than `pimco` is the house token.
 *
 * `RP_INST` accepts `Institutional`, `Institutional Class`, the welded
 * `InstitutionalClass` (a real filed spelling, 990 readers — `\s*` matching
 * empty is what reaches it), `Inst` and `Instl`. `RP_A` wants the word `Class`
 * before the letter: a bare trailing `A` after a vintage is a footnote marker
 * in this corpus, measured on the Vanguard trusts the same day. */
const RP_HOUSE = String.raw`(?=.*\brealpath\b)(?=.*\b(?:blend|bld)\b)`;
const RP_INST = String.raw`\binstitutional(?:\s*class)?\b|\binstl?\b`;
const RP_A = String.raw`\bclass\s*a\b|\bcl\.?\s*a\b`;
const RP_VINTAGES = ["2030", "2035", "2040", "2045", "2050", "2055", "2060", "2065", "2070"];
/* [vintage token, Institutional ticker, Class A ticker]. 2025 is ABSENT on
 * purpose — PIMCO sells it and nobody has sourced either class, so a 2025 name
 * matches no row here and publishes nothing. */
const RP_TICKERS = {
  income: ["PBRNX", "PBRAX"], 2030: ["PBPNX", "PBPAX"], 2035: ["PDGZX", "PDGAX"],
  2040: ["PVPNX", "PVPAX"], 2045: ["PVQNX", "PVQAX"], 2050: ["PPQZX", "PPQAX"],
  2055: ["PRQZX", "PRQAX"], 2060: ["PRBMX", "PRBAX"], 2065: ["PBLIX", "PBLLX"],
  2070: ["PAJDX", "PAJEX"],
};
const rpVintageToken = (v) => v === "income" ? String.raw`\b(?:income|inc)\b` : String.raw`\b${v}\b`;
/* THE CLASS MUST FOLLOW THE VINTAGE, AND THAT ORDERING IS A MEASURED REFUSAL
 * RATHER THAN A STYLE CHOICE. Written as two independent lookaheads this arm
 * reached three filed names in which the class token belongs to a DIFFERENT
 * FUND — they are parser WELDS, two menu rows glued together:
 *
 *   Sec Instl PIMCO RealPath Blend 2030
 *   Opportunities Fund Institutional Shares PIMCO RealPath Blend 2040 Fund
 *   Strategies Fund Class R6 Institutional Fund PIMCO RealPath Blend - 2030
 *
 * Each would have published a RealPath Institutional ticker, fee and return off
 * another product's share class. Requiring the class AFTER the vintage refuses
 * all three and costs nothing: measured over every published+served RealPath
 * row, the class-before-vintage shape is **3 names / 3 rows / 965 readers** and
 * all three were read. *A resolver GAIN is evidence the string reaches a fund,
 * not evidence it reaches THIS fund.* */
const rpRe = (v, cls) => new RegExp(
  `^${RP_HOUSE}(?=.*${rpVintageToken(v)}.*(?:${cls}))`, "i");
/* Institutional FIRST, so that a name somehow carrying both class tokens takes
 * the cheaper, more common one — though `rpTwoClaims` below refuses that name
 * outright before this table is ever consulted, which is the real protection. */
const rpBlendRows = () => Object.entries(RP_TICKERS).flatMap(([v, [inst, a]]) =>
  [[rpRe(v, RP_INST), inst], [rpRe(v, RP_A), a]]);
/* A NAME STATING TWO VINTAGES, OR TWO CLASSES, NAMES NEITHER — the refusal the
 * Vanguard target-date arm has carried since its weld census, carried here
 * before a weld arrives rather than after. It is asked through `hit()` so that
 * ANY spelling revealing the problem can veto, which is the conservative
 * direction and the reason the Vanguard veto is written the same way. */
const RP_FAMILY_RE = /\brealpath\b/i;
const rpVintages = (s) => {
  const out = [];
  for (const v of RP_VINTAGES) if (new RegExp(String.raw`\b${v}\b`).test(s)) out.push(v);
  if (/\b(?:income|inc)\b/i.test(s)) out.push("income");
  return out;
};
const rpTwoClaims = (s) => new Set(rpVintages(s)).size > 1
  || (new RegExp(RP_INST, "i").test(s) && new RegExp(RP_A, "i").test(s));

/* ---- ticker identification --------------------------------------------------
 * A ticker is attached ONLY when the filed name identifies a specific
 * registered fund (mutual fund/ETF). Institutional vehicles — collective
 * trusts, commingled pools, separate accounts, annuity contracts — have no
 * public ticker and never get one. First match wins. */
/* A FIDELITY ACTIVE FUND'S K6 IS A SEPARATE REGISTERED FUND, NOT A CLASS OF
 * IT (2026-12-22, the MasTec report). `FIDELITY LOW PRICED STK FND K6` was
 * published as FLPSX — the RETAIL Low-Priced Stock fund — with FLPSX's sourced
 * 0.59% under a check mark, on a row whose filing states K6; the SEC registers
 * `Fidelity Low-Priced Stock K6 Fund` as its own series (FLKSX, its sole
 * class, 0.50%). This is the Contrafund K6 defect of 2026-12-14 (FLCNX, above
 * in the table) in seven more funds, and the arm comment that read "class
 * suffixes K/K6 share the strategy" is FALSE for every one of them: each pair
 * below is the registry's own `Fidelity <X> K6 Fund` series against the
 * retail ticker the table maps the name to (sec-funds.json, read 2026-12-22),
 * and every K6 ticker is already sourced in fund-facts, so a corrected row
 * prints its own fund's dated fee. A K6-stated row reaching a Fidelity active
 * arm with NO registered K6 fund (OTC) gets nothing rather than the retail
 * symbol. Applied where the table is consulted, so `fundER` (the estimate,
 * keyed on the name) is untouched by construction. */
const FID_K6_RE = /\bk[- ]?6\b/i;       // `K6`, `K 6`, `K-6`
const FID_K6_FUND = {
  FLPSX: "FLKSX",   // Fidelity Low-Priced Stock K6 Fund
  FDGRX: "FGKFX",   // Fidelity Growth Company K6 Fund
  FBGRX: "FBCGX",   // Fidelity Blue Chip Growth K6 Fund
  FPURX: "FPKFX",   // Fidelity Puritan K6 Fund
  FBALX: "FBKFX",   // Fidelity Balanced K6 Fund
  FDIVX: "FKIDX",   // Fidelity Diversified International K6 Fund
  FTBFX: "FTKFX",   // Fidelity Total Bond K6 Fund
  FOCPX: "FOKFX",   // Fidelity OTC K6 Portfolio
  FCNTX: "FLCNX",   // Fidelity Contrafund K6 (also caught by its own arm above)
};
const FUND_TICKER = [
  // Fidelity index funds (single retail class)
  [/fidelity (500|s&p 500) index/i, "FXAIX"],
  [/fidelity total market index/i, "FSKAX"],
  [/fidelity extended market index/i, "FSMAX"],
  [/fidelity mid ?cap index/i, "FSMDX"],
  [/fidelity small ?cap index/i, "FSSNX"],
  [/fidelity total international index/i, "FTIHX"],
  [/fidelity international index/i, "FSPSX"],
  [/fidelity global ex.?u\.?s\.? index/i, "FSGGX"],
  [/fidelity (us|u\.s\.) bond index/i, "FXNAX"],
  [/fidelity infl.*(protected|pr).*(bond|bd).*(index|idx)/i, "FIPDX"],
  // Fidelity active (name = one fund; a K suffix is a class of it, but a K6 is
  // a SEPARATE registered fund — see FID_K6_FUND, applied where this is read)
  // Contrafund K6 is a SEPARATE registered fund (FLCNX, its sole class), not a
  // class of Contrafund: mapping it to FCNTX published retail Contrafund's
  // sourced 0.74% on K6 rows (0.45%). Found by the 2026-12-14 integrity draw.
  [/contrafund k6/i, "FLCNX"],
  [/fidelity contrafund/i, "FCNTX"],
  [/fidelity growth company/i, "FDGRX"],
  [/fidelity blue chip growth/i, "FBGRX"],
  [/fidelity low[- ]priced stock/i, "FLPSX"],
  [/fidelity puritan/i, "FPURX"],
  [/fidelity balanced/i, "FBALX"],
  [/fidelity diversified international/i, "FDIVX"],
  [/fidelity otc/i, "FOCPX"],
  // Vanguard — only class-explicit or single-purpose names
  [/vanguard 500 index.{0,12}(adm|admiral)/i, "VFIAX"],
  /* Institutional Plus FIRST, on the same class-explicit-above-bare idiom the
   * VFIAX line one above already uses. See the registry citations at the head of
   * this block; the bare arms beneath each of these stay exactly as they were. */
  [vgIPlus("institutional index"), "VIIIX"],
  [vgIPlus(String.raw`total stock market index`), "VSMPX"],
  [vgIPlus(String.raw`total(?: international| intl\.?) stock index`), "VTPSX"],
  [vgIPlus(String.raw`total bond market index`), "VBMPX"],
  [vgIPlus(String.raw`extended market i(?:nde|d)x`), "VEMPX"],
  [vgIPlus(String.raw`small[- ]?cap index`), "VSCPX"],
  [vgIPlus(String.raw`mid[- ]?cap index`), "VMCPX"],
  /* THE CLASS MARKER IS NOT ALWAYS ADJACENT, AND THE BARE ARM BELOW IS WHAT
   * CATCHES WHAT FALLS THROUGH. VG_IPLUS demands `institutional` and `plus`
   * touching; these filers put the fund between them — "Vanguard Institutional
   * Index Plus Fund", "… Index Fund Plus Shares", "… Index Fund, Plus" — or
   * quote the word, or spell `Inst’l` with a CURLY apostrophe that
   * `inst'?l?` cannot match. All of them then fell to /vanguard institutional
   * index/ and were answered VINIX, the INSTITUTIONAL class, where the filing
   * states INSTITUTIONAL PLUS: VIIIX. Since both classes are now sourced in
   * data/fund-facts.json the page printed 0.035% with a VERIFIED TICK on a
   * fund that charges 0.020%, so this is a wrong published claim, not a gap.
   * Found on Black Hills Corporation's $143.5M top holding.
   *
   * A DEDICATED DISJUNCT, not a relaxation of VG_IPLUS: its blast radius is
   * this one series' phrase, so it cannot compose with the six arms above.
   * Licensed by READING every name it reaches — 62 groups store-wide, 26 of
   * them new, enumerated by scripts/vg-plus-names.mjs. Twenty-five are
   * unmistakably this class. The twenty-sixth, "VANGUARD TARGET INSTITUTIONAL
   * INDEX PLUS" (136,132 readers, $658M), is refused BY NAME here: `target`
   * leaves the vehicle unsettled, and it carries no symbol today, so refusing
   * it publishes nothing rather than guessing. */
  [/^(?!.*\b(?:admiral|investor)\b)(?!.*\btarget\b)(?=.*\bvanguard\b)(?=.*institutional\s+index)(?=.*\bplus\b)/i, "VIIIX"],
  [/vanguard institutional index/i, "VINIX"],
  [/vanguard total stock market index/i, "VTSAX"],
  [/vanguard total international stock (index|market)/i, "VTIAX"],
  [/vanguard total bond market index/i, "VBTLX"],
  [/vanguard extended market index/i, "VEXAX"],
  [/vanguard small[- ]cap index/i, "VSMAX"],
  [/vanguard mid[- ]cap index/i, "VIMAX"],
  [/vanguard wellington/i, "VWENX"],
  [/vanguard primecap/i, "VPMAX"],
  [/vanguard windsor ii/i, "VWNAX"],
  [/vanguard cash reserves federal money market.{0,12}(adm|admiral)/i, "VMRXX"],
  [/vanguard federal money market/i, "VMFXX"],
  [/vanguard explorer.{0,12}(adm|admiral)/i, "VEXRX"],
  [/vanguard ftse social index.{0,24}institutional/i, "VFTNX"],
  [/vanguard small[- ]?(cap )?value index.{0,16}institutional/i, "VSIIX"],
  /* Added 2026-09-17, second Ocala Breeders pass (see the ABBREV note near
   * the top of the file): funds the table never carried, verified against
   * Vanguard's own advisor/investor fund profile pages 2026-09-17. Two rows
   * (total bond market, total international stock) are ADDED beside the
   * existing index-worded rows above rather than replacing them — those two
   * filed names ("Vang Tot Bd Mkt Adm", "Vang Tot Intl Stk Ad") drop "Index"
   * entirely, so the admiral-tail check below is the only way to reach them;
   * the original index-worded row still stands for filings that keep the
   * word. A stray "-ii" guard on both stops a hypothetical "... II ..."
   * share class of a DIFFERENT fund (Total Bond Market II, Total
   * International Stock II) from being claimed by the tolerant match. */
  [/vanguard total bond market(?!.*\bii\b).*\b(?:adm|admiral)\b/i, "VBTLX"],
  [/vanguard total international stock(?!.*\bii\b).*\b(?:adm(?:iral)?|ad)\b\s*$/i, "VTIAX"],
  [/vanguard hi(?:gh)?[\s-]*(?:yld|yield)\s*corp(?:orate)?.*\b(?:adm|admiral)\b/i, "VWEAX"],
  [/vanguard inflation protected(?: securities)?.*\badmiral\b/i, "VAIPX"],
  [/vanguard real est(?:ate)? index.*\b(?:adm|admiral)\b/i, "VGSLX"],
  [/vanguard value index.*\b(?:adm|admiral)\b/i, "VVIAX"],
  [/vanguard growth index.*\b(?:adm|admiral)\b/i, "VIGAX"],
  [/vanguard em(?:erging)?(?:\s+mkts?|\s+markets?)? stock index.*\b(?:adm|admiral)\b/i, "VEMAX"],
  [/vanguard mid[- ]?cap value index.*\b(?:adm|admiral)\b/i, "VMVAX"],
  [/vanguard mid[- ]?cap growth index.*\b(?:adm|admiral)\b/i, "VMGMX"],
  [/vanguard small[- ]?cap growth index.*\b(?:adm|admiral)\b/i, "VSGAX"],
  [/vanguard small[- ]?cap value index.*\badmiral\b/i, "VSIAX"],
  [/vanguard developed market.*\b(?:adm|admiral)\b/i, "VTMGX"],
  [/vanguard intermediate[- ]?(?:term)? bond index.*\b(?:adm|admiral)\b/i, "VBILX"],
  [/vanguard ftse social index.*\b(?:adm|admiral)\b/i, "VFTAX"],
  [/vanguard total world stock index.*\b(?:adm|admiral)\b/i, "VTWAX"],
  [/vanguard international growth.*\b(?:adm|admiral)\b/i, "VWILX"],
  [/vanguard treasury money market/i, "VUSXX"],
  // LifeStrategy has only ever had one share class (Investor); a filed
  // "- Inv" tail states that class explicitly, and the table's own
  // convention (T. Rowe Price Investor rows above) is to give the ticker
  // when the filing states the class the ticker actually is
  [lsConsGrowth(), "VSCGX"],
  [lsModGrowth(), "VSMGX"],
  [lsIncome(), "VASIX"],
  [lsGrowth(), "VASGX"],
  // other managers with distinctive single-strategy names
  [/dodge & cox stock/i, "DODGX"],
  [/dodge & cox income/i, "DODIX"],
  [/dodge & cox international/i, "DODFX"],
  /* --- added 2026-08-31 from the ranked blanks (see the ABBREV note) --- */
  // Fidelity Total Bond: one strategy. (The K6 suffix is NOT a share class of
  // it — `Fidelity Total Bond K6 Fund` is its own registered series, FTKFX —
  // and `FID_K6_FUND` above remaps a K6-stated row; 2026-12-22.)
  // "Fidelity Advisor" is a separate product line with its own tickers and
  // fees — "Fidelity Advisor Total Bond Z" is not FTBFX — so the exact ticker
  // excludes it while the ER row below still estimates the strategy
  /* The exclusion is "\badv\b" as well as the spelled word: recordkeepers file
   * the Advisor line as "Fid Adv Ttl Bd Inst", and the 2026-09-15 variant work
   * made that string reach /fidelity.*total bond/ for the first time — a guard
   * written against the spelled-out word is not a guard against the filed
   * spelling of it. Fidelity Advisor Total Bond is not FTBFX and its fee is
   * higher; blocking is the conservative direction, so an unrelated "Adv"
   * costs a blank rather than a wrong number. */
  [/^(?!.*\badv(?:isor|isors)?\b).*fidelity.*total bond/i, "FTBFX"],
  [/^(?!.*\badv(?:isor|isors)?\b).*fidelity.*government money market/i, "SPAXX"],
  // "Vanguard Federal" is filed truncated by 1,972 plans; Federal Money Market
  // is the only Vanguard fund that name can mean
  [/vanguard federal(?! reserve)/i, "VMFXX"],
  // widened 2026-09-17: "Vang Equity Inc Adm" (304 rows) files the bare
  // contraction "Inc" rather than "Income" — deliberately not expanded in
  // ABBREV (same "INC is ambiguous" rule as elsewhere), so the pattern
  // itself accepts either spelling instead
  [/vanguard equity inc(?:ome)?.*admiral/i, "VEIRX"],
  [/blackrock mid cap growth equity.*\bk\b/i, "BMGKX"],
  /* --- J.P. Morgan, R6 class only (see JPM_MGR above) --- */
  [new RegExp(JPM_MGR + ".*" + JPM_LCG + ".*" + JPM_R6, "i"), "JLGMX"],
  [new RegExp(JPM_MGR + ".*" + JPM_EQINC + ".*" + JPM_R6, "i"), "OIEJX"],
  [new RegExp(JPM_MGR + ".*" + JPM_MCV + ".*" + JPM_R6, "i"), "JMVYX"],
  [new RegExp(JPM_MGR + ".*" + JPM_MCG + ".*" + JPM_R6, "i"), "JMGMX"],
  [new RegExp(JPM_MGR + ".*" + JPM_SCG + ".*" + JPM_R6, "i"), "JGSMX"],
  [new RegExp(JPM_MGR + ".*" + JPM_USEQ + ".*" + JPM_R6, "i"), "JUEMX"],
  [new RegExp(JPM_MGR + ".*" + JPM_COREPLUS + ".*" + JPM_R6, "i"), "JCPUX"],
  [/american funds.*europacific.*r6|europacific growth r6/i, "RERGX"],
  [/american funds.*washington mutual.*r6/i, "RWMGX"],
  [/american funds.*growth fund of america.*r6/i, "RGAGX"],
  [/pimco income (inst|institutional)/i, "PIMIX"],
  [/pimco total return (inst|institutional)/i, "PTTRX"],
  /* --- PIMCO RealPath Blend, the two classes that are SOURCED --------------
   * 20 tickers were sourced on 2026-11-17 (ten vintages x Institutional and
   * Class A) and this table had no PIMCO target-date arm at all.
   *
   * THESE SIT IN `FUND_TICKER` AND NOT IN `FUND_COMPARABLE`, AND THAT PLACEMENT
   * IS THE WHOLE REFUSAL. `fundTickerInfo` consults this table only inside
   * `if (!pooled)`, so a row the filing types as a collective trust — or whose
   * name says trust, commingled, CTF or CIT — never reaches it and keeps its
   * blank. That is required rather than tidy: **PIMCO publishes no per-class
   * RealPath COLLECTIVE TRUST fee anywhere** (its 1,405-URL sitemap holds 20
   * RealPath URLs and all 20 are `/investments/mutual-fund/` pages), so putting
   * the registered fund's price on `PIMCO REALPATH BLEND 2045 TR` would launder
   * one vehicle's price onto another. The refusal is by construction, not by a
   * deny-list, and it costs the 330 collective-trust-typed RealPath rows
   * nothing they could honestly have had.
   *
   * THE CLASS MUST BE STATED. `PIMCO Realpath Blend 2040` with no class word
   * matches BOTH the Institutional (0.37%) and the A (0.82%) fund — a factor of
   * 2.2 on the fee — so it resolves nothing. Same for `2025`, which PIMCO sells
   * and nobody has sourced: there is no 2025 entry here and a 2025 name
   * therefore matches nothing, which is a named gap rather than a near-miss.
   * `Ins Fd` is refused too — `Inst` and `Instl` are accepted abbreviations of
   * Institutional, `Ins` is a guess, and it is worth 608 readers across two
   * plans.
   *
   * `realpath` RATHER THAN `pimco` IS THE HOUSE TOKEN, deliberately: two filed
   * names drop the house (`RealPath Blend Inc Inst`, `RealPath Blend 2065
   * Inst`) and `RealPath` is PIMCO's own product mark, not a word. Every name
   * the pair reaches was read before this shipped. */
  ...rpBlendRows(),
  [/metropolitan west total return|metwest total return/i, "MWTIX"],
  [/baird aggregate bond/i, "BAGIX"],
  [/baird core plus/i, "BCOIX"],
  // --- T. Rowe Price, I Class (verified per vintage/fund; these must sit
  // above the Investor-class rows in FUND_COMPARABLE, which double as the
  // exact match for a mutual fund that does not state a class) ---
  [trpRetI("2005"), "TRAJX"],
  [trpRetI("2010"), "TRPUX"],
  [trpRetI("2015"), "TRUBX"],
  [trpRetI("2020"), "TRDBX"],
  [trpRetI("2025"), "TREHX"],
  [trpRetI("2030"), "TRFHX"],
  [trpRetI("2035"), "TRFJX"],
  [trpRetI("2040"), "TRHDX"],
  [trpRetI("2045"), "TRIKX"],
  [trpRetI("2050"), "TRJLX"],
  [trpRetI("2055"), "TRJMX"],
  [trpRetI("2060"), "TRLNX"],
  [trpRetI("2065"), "TRMOX"],
  [trpI("retirement balanced"), "TRJWX"],
  [trpBlendI("2020"), "TBLDX"],
  [trpBlendI("2025"), "TBLEX"],
  [trpBlendI("2030"), "TBLGX"],
  [trpBlendI("2035"), "TBLHX"],
  [trpBlendI("2040"), "TBLJX"],
  [trpBlendI("2045"), "TBLKX"],
  [trpBlendI("2050"), "TBLLX"],
  [trpBlendI("2055"), "TBLMX"],
  [trpBlendI("2060"), "TBLNX"],
  // Target series (a lower-equity glide path than Retirement — different
  // funds, different tickers). Only the vintages whose ticker was verified
  // appear; the rest stay blank.
  [trpTargetI("2015"), "TTRTX"],
  [trpTargetI("2025"), "TRVVX"],
  [trpTargetI("2030"), "TWRRX"],
  [trpTargetI("2035"), "TPGPX"],
  [trpTargetI("2040"), "TRXRX"],
  [trpTargetI("2045"), "TRFWX"],
  [trpTargetI("2050"), "TOORX"],
  [trpTargetI("2055"), "TRPPX"],
  [trpTargetI("2060"), "TTOIX"],
  [trpTarget("2010"), "TRROX"],
  [trpTarget("2015"), "TRRTX"],
  [trpTarget("2035"), "RPGRX"],
  [trpTarget("2040"), "TRHRX"],
  [trpTarget("2050"), "TRFOX"],
  [trpTarget("2060"), "TRTFX"],
  // Single-strategy funds, I Class
  [trpI("bl(?:ue)? chip\\s*(?:growth|gr\\w*)"), "TBCIX"],
  [trpI("growth stock"), "PRUFX"],
  [trpI("mid[- ]?cap growth", "diversified"), "RPTIX"],
  [trpI("mid[- ]?cap value"), "TRMIX"],
  [trpI("new horizons"), "PRJIX"],
  [trpI("equity income"), "REIPX"],
  [trpI("dividend growth"), "PDGIX"],
  [trpI("small[-. ]?\\s*cap value"), "PRVIX"],
  [trpI("small[-. ]?\\s*cap stock"), "OTIIX"],
  [trpI("overseas stock"), "TROIX"],
  [trpI("all[- ]?cap opportunities"), "PNAIX"],
  [trpI("capital appreciation"), "TRAIX"],
  [trpI("equity index 500"), "PRUIX"],
  // Value Fund I Class — "value" must follow the manager name directly, or
  // this eats "Large Cap Value I" (a different fund)
  [trpValue(I_CLASS), "TRPIX"],
  // Single-strategy funds with no collective-trust edition in the filed
  // universe (and so no comparable row): Investor class.
  [trpFund("mid[- ]?cap value"), "TRMCX"],
  [trpFund("dividend growth"), "PRDGX"],
  [trpFund("overseas stock"), "TROSX"],
  [trpFund("all[- ]?cap opportunities"), "PRWAX"],
  [trpFund("capital appreciation(?! equity etf)"), "PRWCX"],
  [trpFund("equity index 500"), "PREIX"],
  [trpFund("health sciences"), "PRHSX"],
  // "Value Fund" only when Value follows the manager name — "Large Cap
  // Value", "Mid-Cap Value", "U.S. Value Equity" and "Stable Value" are
  // different funds (or no fund at all)
  [trpValue(""), "TRVLX"],
  // plain Balanced Fund, never "Retirement Balanced"
  [/^(?!.*retire).*?t\.? ?rowe(?: ?pr\w*)?\s+balanced(?:[^a-z0-9]|fund|fd|cl|class|shares?)*i\b/i, "RBAIX"],
  [/^(?!.*retire).*?t\.? ?rowe(?: ?pr\w*)?\s+balanced/i, "RPBAX"],
  [/harbor capital appreciation/i, "HACAX"],
  // "Oakmark International Small Cap" is a different fund (OAKEX); the
  // unqualified pattern claimed it as OAKIX until the universe sweep
  [/oakmark international(?!\s+small)/i, "OAKIX"],
  [/mfs value fund/i, "MEIKX"],
];

/* A third-party WRAPPER's product is not the underlying manager's fund.
 * "LVIP SSGA S&P 500 Index" is a Lincoln separate account, "Principal/
 * BlackRock S&P 500 Index" is Principal's, "MM S&P 500 Index Fd(Northern
 * Trust)" is MassMutual's. Each tracks the same index through the same
 * sub-adviser, so naming the sub-adviser's fund looks harmless -- but the
 * wrapper's fee is materially higher than the underlying fund's, and this
 * site exists to show fees. Measured across the universe: 356 holdings, LVIP
 * 225 of them. They get nothing rather than a fee that understates what the
 * participant pays.
 * A bare TRUSTEE name is not a wrapper in this sense -- "Great Gray Trust Co.
 * BlackRock EAFE Eq. Index" is BlackRock's strategy in a collective trust,
 * with no registered product of its own to name, so it is left alone. */
const WRAPPER = /\b(?:lvip|jnl|principal|transamerica|nationwide|voya|vy|john hancock|brighthouse|met ?life|metropolitan|pacific life|lincoln|empower|great.?west|mm|massmutual|prudential|talcott|corebridge|equitable)\b/i;

/* ---- BlackRock Institutional Trust Company collective index trusts ----------
 * "BlackRock Equity Index Fund", "BlackRock EAFE Equity Index Fund" and
 * "BlackRock Mid Cap Equity Index Fund" are collective trusts managed by
 * BlackRock Institutional Trust Company (now BlackRock Fund Advisors)
 * tracking the S&P 500, MSCI EAFE and S&P MidCap 400 respectively — each
 * fund's own objective/strategy language names its index (BTC fund
 * descriptions, verified per strategy, 2026-08-24). Their registered
 * analogues are filed under the ISHARES brand, not "BlackRock", so the SEC
 * name-matcher's same-manager gate cannot bridge the two automatically;
 * these are hand-verified comparables instead.
 * A long tail of OTHER "BlackRock ... Equity Index" strategies exists in the
 * filed universe (Emerging Markets, ACWI, Global, Extended Market, Russell,
 * Small-Cap, Non-U.S.) that were NOT individually verified against a specific
 * registered fund — deliberately excluded below rather than guessed. */
const BR_EI_OTHER = "(eafe|international|emerging|acwi|global|extended|russell|small|non-?u\\.?s|debt|advantage|value|multi.?cap|opportunit|investment|strategic|bond|msci|total)";
const BR_MIDCAP_RE = "(?:mid.{0,3}cap|\\bmd\\b.{0,8}c[ap])";
const brEquityIndexEafe = new RegExp("(?=[\\s\\S]*blackrock)(?=[\\s\\S]*index)(?=[\\s\\S]*(?:eafe|international))"
  + "(?![\\s\\S]*(?:total|advantage|multi.?cap|value|opportunit|investment|strategic|bond|small|emerging))", "i");
const brEquityIndexMidCap = new RegExp("(?=[\\s\\S]*blackrock)(?=[\\s\\S]*index)(?=[\\s\\S]*" + BR_MIDCAP_RE + ")"
  + "(?![\\s\\S]*(?:eafe|international|emerging|acwi|global|russell|advantage|value|opportunit|investment|strategic|bond|extended))", "i");
const brEquityIndexPlain = new RegExp("(?=[\\s\\S]*blackrock)(?=[\\s\\S]*index)(?=[\\s\\S]*(?:equity|s ?& ?p|500))"
  + "(?!" + "[\\s\\S]*" + BR_MIDCAP_RE + ")(?![\\s\\S]*" + BR_EI_OTHER + ")", "i");

/* ---- SSGA / State Street S&P index collective trusts -------------------------
 * "SSGA S&P 500 Index NL Series", "State Street S&P 500 Index", "State Street
 * S&P Mid Cap Index" are collective trusts managed by State Street Global
 * Advisors tracking the S&P 500 and S&P MidCap 400 respectively (SSGA fund
 * descriptions). The registered mutual-fund editions are SSGA's own — State
 * Street Equity 500 Index Fund (formerly "SSgA S&P 500 Index Fund") — and the
 * SPDR S&P MidCap 400 ETF Trust for the mid-cap strategy (State Street runs
 * no registered MID-CAP *mutual fund*, only the SPDR ETF).
 * "SSGA Russell Small/Mid Cap Index" ($31.9B across 600+ filed spellings —
 * "SSGA Russ Sm Md Cp Idx", "State Street Sm Md Cp Eq Idx K", "STATE STREET
 * SM MD CAP IND NLC" — is a DIFFERENT benchmark (Russell Small Cap
 * Completeness, confirmed by one filing's own longhand "SSGA RUSS SM/MD CAP
 * INDX SER A RUSSELL SMALL CAP COMPLETENESS"), not S&P MidCap 400. The
 * abbreviations for "Russell" and "Small" here are too varied to exclude by
 * name (Russ/Rsl/RSL, Sm/SM), so the mid-cap comparable requires "S&P"
 * literally stated instead of merely excluding the Russell family's words —
 * every verified S&P MidCap 400 filed name states "S&P" (or "SP"); the
 * Russell Small/Mid family does not. Caught by the universe sweep review
 * 2026-08-24: the word-exclusion version wrongly mapped "SSGA Russ Sm Md Cp
 * Idx Cl II" to the S&P MidCap 400 ETF. */
const ssMidCapRe = new RegExp("(?=[\\s\\S]*(?:ssga|ssgs|state street))(?=[\\s\\S]*s ?& ?p)"
  + "(?![\\s\\S]*russ)(?=[\\s\\S]*" + BR_MIDCAP_RE + ")", "i");
const ssSp500Re = new RegExp("(?=[\\s\\S]*(?:ssga|ssgs|state street))(?![\\s\\S]*(?:russ|" + BR_MIDCAP_RE + "))"
  + "(?=[\\s\\S]*(?:s ?& ?p ?500|equity ?500|500 ?index))", "i");

/* ---- Northern Trust collective S&P index funds --------------------------------
 * "Northern Trust Collective S&P 500 Index Fund" / "NT Collective S&P 500
 * Index Fund" are collective trusts managed by Northern Trust Asset
 * Management tracking the S&P 500 and S&P MidCap 400. Their registered
 * mutual-fund editions are Northern Funds' own "Stock Index Fund" (NOSIX)
 * and "Mid Cap Index Fund" (NOMIX) — same manager, same benchmark (Northern
 * Trust / Northern Funds fund descriptions). The bare "NT" abbreviation is
 * only trusted next to "collective", since "NT" alone is too short to be an
 * unambiguous manager token. */
const ntSp500Re = new RegExp("(?=[\\s\\S]*(?:northern trust|\\bnt\\b\\s{0,3}collective))"
  + "(?=[\\s\\S]*s ?& ?p.{0,15}500)", "i");
const ntSp400Re = new RegExp("(?=[\\s\\S]*(?:northern trust|\\bnt\\b\\s{0,3}collective))"
  + "(?=[\\s\\S]*s ?& ?p.{0,15}400)", "i");

/* ---- BlackRock Russell index collective trusts --------------------------------
 * "BlackRock Russell 1000 Index Non-Lendable Fund" / "BlackRock Russell 2500
 * Index Non-Lendable Fund" are collective trusts run by BlackRock tracking
 * the Russell 1000 and Russell 2500 respectively. The Growth/Value tilts are
 * separate iShares ETFs (IWF/IWD). No BlackRock/iShares Russell 2500 MUTUAL
 * FUND exists, so the iShares Russell 2500 ETF (SMMD) stands in for that one,
 * and the plain Russell 1000 strategy takes the iShares Russell 1000 ETF
 * (IWB) for the same reason -- BRGNX, the "iShares Russell 1000 Large-Cap
 * Index Fund" mutual fund, is ABSENT from the current SEC series/class
 * snapshot and is not a live ticker to quote.
 * A handful of filings drop the "BlackRock" prefix entirely ("Russell 1000
 * Index Non-Lendable Fund") — those state no manager and are deliberately
 * left unmatched, same rule as "TARGET RETIREMENT 2030" above. */
const brRussell1000GrowthRe = new RegExp("blackrock russell 1000 (?:index )?growth", "i");
const brRussell1000ValueRe = new RegExp("blackrock russell 1000 (?:index )?value", "i");
const brRussell1000Re = new RegExp("blackrock russell 1000 (?:index|large.?cap)", "i");
const brRussell2500Re = new RegExp("blackrock russell 2500 index", "i");

/* ---- comparable registered funds --------------------------------------------
 * A collective trust has NO ticker and NO public expense ratio — its fee is
 * negotiated per plan. But most large-plan CITs are the trust edition of a
 * named retail fund, and naming that fund tells a participant what they
 * actually hold. Those are marked "*" and labelled "comparable fund"; the
 * comparable's expense ratio is the RETAIL fund's, and a plan's CIT class is
 * usually cheaper, so it is shown as an upper-bound reference, never as the
 * plan's own fee.
 * Strict rule for entries here: the filed name must identify the same manager
 * AND the same strategy as one specific registered fund. Generic index trusts
 * whose benchmark the name never states (e.g. "SSGA LG CAP GROWTH") get
 * nothing — guessing their index would be invention. */
/* A comparable must be a fund that still EXISTS. Three entries here first
 * named funds that are absent from the current SEC series/class snapshot --
 * BSPIX and MAIIX (iShares S&P 500 / MSCI EAFE International index mutual
 * funds) and BRGNX (iShares Russell 1000 Large-Cap Index Fund) -- share
 * classes and funds BlackRock has since consolidated or wound up. Quoting a
 * dead ticker is the same error as quoting a wrong one. Each was replaced
 * with the same manager's surviving vehicle for the same index, verified
 * present in the snapshot: the S&P 500 index fund's Class K (WFSPX), and the
 * iShares MSCI EAFE (EFA) and Russell 1000 (IWB) ETFs. Their expense ratios
 * are left null -- the fund is identified, the fee is not verified, and the
 * table renders "--" rather than a number nobody checked. */
/* ---- Vanguard target-date: THE FEE HALF OF THIS FAMILY WAS CONVERTED TO
 * LOOKAHEADS ON 2026-08-31 AND THE TICKER HALF WAS NOT -----------------------
 *
 * FUND_ER's own Vanguard target-date rows carry the comment
 * "Lookaheads, not a sequence: the trust word is as often BEFORE the strategy
 * as after it, because the filing names the TRUSTEE first", and the arm it
 * justifies prices every one of these names. The twelve FUND_COMPARABLE rows
 * below it stayed an ORDERED SEQUENCE
 * (`vanguard (?:instl?|institutional)? ?target (?:retirement )?YYYY`), which
 * demands the literal word `retirement` or nothing at all between `target` and
 * the vintage and the house word immediately before `target`. So ANYTHING
 * standing in either gap blocks the ticker while the fee still publishes —
 * which is this record's fee-asserts-where-the-ticker-refuses asymmetry inside
 * a single family, and the reason 2,246 rows of it carried a number with no
 * symbol beside it.
 *
 * Measured whole-store, the gap is ONE structural fact with many surfaces, not
 * the two mechanisms the item was queued as:
 *   - the HOUSE spelled a way the sequence cannot reach: `Vangrd Trgt Retire
 *     2050 Fd` (2,400 rows — `VANG`, `VG`, `VGD`, `VGRD`, `VNGRD` and `VAN`
 *     are all in ABBREV and `VANGRD` is not), plus the filer misspellings
 *     `Vangaurd` and `Vangurad`;
 *   - a CLASS DESIGNATION infixed between the family and the vintage:
 *     `Vanguard Target Retirement Trust Plus 2040`, `… Trust 2040`;
 *   - the word `retirement` MISSPELLED, so the optional literal cannot match
 *     it and the vintage is no longer adjacent: `RETIREMNT` (1,200 rows),
 *     `Retirem't`, `Retiremnt`, `Retment`, `Rtrmnt`, `RETIREMT`, `RETMT`;
 *   - a TRUSTEE between the house and the family: `Vanguard Fiduciary Trust
 *     Company Target Retirement 2035 Trust II` — the exact shape FUND_ER's
 *     comment names;
 *   - the VINTAGE BEFORE the family: `VANGUARD 2045 TARGET RETIREMNT`;
 *   - `Date` where the series says `Retirement`: `Vanguard Target Date 2060`.
 * Lookaheads reach all six at once because none of them is about order.
 *
 * THE RETIREMENT WORD CARRIES NO INFORMATION and is therefore not required —
 * FUND_ER's sibling arm already says so ("`Retirement` is optional because
 * 8,201 filed rows spell the series `Vanguard Target 2045` with no such
 * word"). Vanguard registers exactly one dated target series, so the house
 * plus the family plus the vintage name it.
 *
 * THE FAMILY TOKEN IS A CLOSED LIST AND MUST STAY ONE. An ordered-subsequence
 * form (the LifeStrategy ship's rule) would admit `Tr`, and this record's own
 * measurement says `Tr` abbreviates TRUST before it abbreviates Target
 * Retirement — 1,191 published `Tr`+vintage rows resolve at 0% because they
 * are T. Rowe / Voya / State Street collective trusts with no registered
 * symbol BY DESIGN. `tar` is in the list and is safe ONLY because the house
 * lookahead is: measured store-wide, a bounded `TAR` is overwhelmingly
 * American Funds' and State Street's own target-date contraction, so putting
 * `TAR`->Target into ABBREV would be a far wider change than this one.
 *
 * `tr` IS IN THE LIST AND THAT IS THE ONE ENTRY THE TRUST TRAP ARGUES AGAINST,
 * so it was priced against the WHOLE STORE before being added rather than
 * reasoned about. Every published row naming a Vanguard token, a vintage and a
 * standalone `TR` with no other family token is 196 rows across 162 distinct
 * (issuer,name) pairs, and ALL 162 WERE READ: not one is a different fund.
 * `Vanguard TR 2045 Trust II` settles it from inside the data — the trust word
 * is spelled out in the same name, so the `TR` cannot be it. The three
 * `Tr`-is-TRUST cases this record names (`T Rowe Price Ret Blend Slct Tr 2030
 * Cl 5`, `Voya Trgt Solution Tr: 2030 8`, `STATE ST TR 2050 K`) are refused by
 * the HOUSE lookahead and are pinned as must-be-null for that reason. */
const VGTD_HOUSE = "(?=[\\s\\S]*vang)";
const VGTD_FAMILY = "(?=[\\s\\S]*\\b(?:target|targe|targt|targ|trgt|tgt|tar|tr)\\b)";
/* 2005/2010/2015 have no arm — Vanguard merged those funds into Income and
 * quoting a dead ticker is the error the BlackRock note above describes — but
 * they are vintages for the AMBIGUITY test, so a name quoting one of them
 * beside a live one still names no single fund. */
const VGTD_VINTAGE = { income: "\\bincome\\b" };
for (const y of [2005, 2010, 2015, 2020, 2025, 2030, 2035, 2040, 2045, 2050, 2055, 2060, 2065, 2070])
  VGTD_VINTAGE[y] = "(?<!\\d)" + y + "(?!\\d)";
const vgTarget = (v) => new RegExp(VGTD_HOUSE + VGTD_FAMILY + "(?=[\\s\\S]*" + VGTD_VINTAGE[v] + ")", "i");
/* The family alone, for the ambiguity veto in fundTickerInfo. */
const VGTD_FAMILY_RE = new RegExp(VGTD_HOUSE + VGTD_FAMILY, "i");
const vgTargetVintages = (s) =>
  Object.keys(VGTD_VINTAGE).filter((v) => new RegExp(VGTD_VINTAGE[v], "i").test(s));
/* A HOLDING THAT NAMES TWO FUND HOUSES NAMES NEITHER. Reusing AF_HOUSE rather
 * than typing a second American Funds list; measured store-wide, American
 * Funds is the ONLY competing target-date house that co-occurs with both a
 * Vanguard token and a family token, and it does so on exactly 2 rows
 * (`American Funds 2040 Trgt Date Retire R6` and `Admiral Shares American
 * Funds 2065 Target Date`, each filed with the issuer cell reading
 * `Vanguard`). Every other collision — `BlackRock Lifepath Index 2065 K
 * Fund`, `Great Gray Trust American Funds 2065` — is refused by the FAMILY
 * condition instead, because those names carry no target token at all. */
const VGTD_OTHER_HOUSE = AF_HOUSE;
/* A DIFFERENT PRODUCT INSIDE THE SAME FAMILY, AND THE STORE IS WHAT SAYS SO.
 *
 * `Vanguard Target Retirement Income AND GROWTH Trust` is not the Target
 * Retirement Income Fund — it is a separate, higher-equity collective trust
 * with no registered mutual-fund edition at all. That was not taken from
 * memory: 112 published lineups hold an `Income and Growth` row AND a plain
 * `Income` row at completely different values (Vanguard Target Retirement
 * Income and Growth Trust II $3,812,244 beside Income Trust II $186,129;
 * $363,355 beside $4,814,538), and two rows at two values in one menu cannot
 * be one fund. 133 published rows / $2,124,567,476 across 69 distinct
 * spellings, 132 of them typed `Collective trust`.
 *
 * THEY RESOLVE TO VTINX TODAY — the pre-change `target (?:retirement )?income`
 * arm matches straight through `and Growth` — so this refusal WITHDRAWS a
 * published claim rather than declining a new one, and it is the LifeStrategy
 * Conservative-Growth defect verbatim: a higher-equity allocation published as
 * the lower-equity fund's symbol with its fee following.
 *
 * `blend` IS DELIBERATELY NOT HERE, AND THAT IS A REFUTATION OF MY OWN FIRST
 * READING RATHER THAN AN OMISSION. `T. Rowe Price Target Retirement Blend 2035`
 * is a real and different house's product, so the word looked like the same
 * kind of evidence — and in the FILINGS it is an asset-class CATEGORY and not a
 * product name: `Large Blend`, `Mid Cap Blend`, `Foreign Large Blend`, `Small
 * Blend` are Morningstar category labels that filers put in the identity column
 * all over this store. Refusing it was measured and cost 2 published rows where
 * the ISSUER cell names the fund correctly and `Blend` is OCR debris
 * (`{Vanguard Target Retirement 2050 Fund} Blend bad`, `{… 2055 Fund} Blend
 * LO`), plus 8 correct gains inside a 23-row menu holding NINE Vanguard rows
 * and ZERO T. Rowe rows — so `Vanguard Target Retirement Blend 2045 Inv` there
 * is the Vanguard fund wearing a category word. T. Rowe's own 20 rows are
 * refused by the HOUSE lookahead, which is where that protection belongs.
 * *A word that names another house's product in its catalogue can be an
 * asset-class category in a filing*, and only reading the members inside their
 * own menus said so. */
const VGTD_OTHER_PRODUCT = /\bincome\s*(?:and|&)\s*growth\b/i;

const FUND_COMPARABLE = [
  // BlackRock BTC index trusts (order matters: EAFE and Mid Cap before plain)
  [brEquityIndexEafe, ["EFA", null, true]],
  [brEquityIndexMidCap, ["IJH", 0.05, true]],
  [brEquityIndexPlain, ["WFSPX", null, true]],
  [brRussell1000GrowthRe, ["IWF", 0.18, true]],
  [brRussell1000ValueRe, ["IWD", 0.18, true]],
  [brRussell1000Re, ["IWB", null, true]],
  [brRussell2500Re, ["SMMD", 0.15, true]],
  // SSGA / State Street (order matters: mid cap before plain S&P 500)
  [ssMidCapRe, ["MDY", 0.23, true]],
  [ssSp500Re, ["SSSYX", 0.02, true]],
  // Northern Trust / Northern Funds (order matters: 400 before 500 is moot —
  // the digit itself discriminates — but 500 leads since it is the larger family)
  [ntSp500Re, ["NOSIX", 0.05, true]],
  [ntSp400Re, ["NOMIX", 0.15, true]],
  /* State Street Target Retirement collective trusts -> the same-vintage
   * Class K mutual funds (State Street Institutional Investment Trust).
   * Same manager, same strategy, same vintage — the bar for a comparable.
   * Owner request 2026-08-24 (Westinghouse review): a target-date trust row
   * should carry its manager's public edition below the name. Every ticker
   * verified present in the current SEC series/class snapshot; 0.09% is the
   * K-class fee as published (matches this table's long-standing series
   * estimate). Marked always-comparable: the plan holds the TRUST, never
   * this fund. */
  [/(state street|ssga).*target retirement income/i, ["SSFOX", 0.09, true]],
  [/(state street|ssga).*target retirement 2020/i, ["SSBOX", 0.09, true]],
  [/(state street|ssga).*target retirement 2025/i, ["SSBSX", 0.09, true]],
  [/(state street|ssga).*target retirement 2030/i, ["SSBYX", 0.09, true]],
  [/(state street|ssga).*target retirement 2035/i, ["SSCKX", 0.09, true]],
  [/(state street|ssga).*target retirement 2040/i, ["SSCQX", 0.09, true]],
  [/(state street|ssga).*target retirement 2045/i, ["SSDEX", 0.09, true]],
  [/(state street|ssga).*target retirement 2050/i, ["SSDLX", 0.09, true]],
  [/(state street|ssga).*target retirement 2055/i, ["SSDQX", 0.09, true]],
  [/(state street|ssga).*target retirement 2060/i, ["SSDYX", 0.09, true]],
  [/(state street|ssga).*target retirement 2065/i, ["SSFKX", 0.09, true]],
  [/(state street|ssga).*target retirement 2070/i, ["SSGNX", 0.09, true]],
  /* BlackRock LifePath Index trusts get NO comparable, deliberately: the
   * LifePath Index MUTUAL funds are absent from the current SEC snapshot
   * (0 entries — the series was consolidated), and the surviving public
   * LifePath Dynamic funds are actively managed, a different product. The
   * dead-ticker rule (BSPIX/MAIIX/BRGNX, above) applies: quoting a fund
   * that no longer exists — or a wrong one that does — is invention. */
  /* "Institutional" is optional, and that is a statement about a merger, not
   * a spelling. Vanguard reorganised the Vanguard Institutional Target
   * Retirement Funds into these funds on 2022-02-11, which is why the
   * surviving series costs 0.08%. Every plan year in this universe (2023-2025)
   * post-dates that merger, so a filing still headed "Vanguard Institutional
   * Target Retirement 2040 Fund" — 4,894 rows, $43.9B — is an auditor using
   * the old name for the fund the plan now holds. Quoting the dead
   * institutional ticker would name a fund that no longer exists; the
   * successor's ticker is the honest answer. */
  /* order is immaterial here and that is a property of the ambiguity veto, not
   * luck: a name reaching more than one of these twelve is refused outright by
   * fundTickerInfo before the loop is entered, so no arm can win a contest
   * with another by sitting above it. */
  [vgTarget("income"), ["VTINX", 0.08]],
  [vgTarget(2020), ["VTWNX", 0.08]],
  [vgTarget(2025), ["VTTVX", 0.08]],
  [vgTarget(2030), ["VTHRX", 0.08]],
  [vgTarget(2035), ["VTTHX", 0.08]],
  [vgTarget(2040), ["VFORX", 0.08]],
  [vgTarget(2045), ["VTIVX", 0.08]],
  [vgTarget(2050), ["VFIFX", 0.08]],
  [vgTarget(2055), ["VFFVX", 0.08]],
  [vgTarget(2060), ["VTTSX", 0.08]],
  [vgTarget(2065), ["VLXVX", 0.08]],
  [vgTarget(2070), ["VSVNX", 0.08]],
  [/vanguard (institutional )?(500|s&p 500) index/i, ["VFIAX", 0.04]],
  [/vanguard.*total international stock.*(index|market)/i, ["VTIAX", 0.09]],
  [/vanguard.*total bond market index/i, ["VBTLX", 0.05]],
  [/vanguard.*total stock market index/i, ["VTSAX", 0.04]],
  [/oakmark international(?!\s+small)|harris.*oakmark.*international(?!\s+small)/i, ["OAKIX", 0.98]],
  [/pimco total return/i, ["PTTRX", 0.46]],
  // Fidelity files its CIT editions as "... Pool Class S/K" — same manager and
  // same strategy as the registered fund, which is the bar for a comparable
  [/fidelity.{0,4} ?contrafund/i, ["FCNTX", 0.39]],
  [/fidelity.{0,4} ?growth company/i, ["FDGRX", 0.61]],
  [/fidelity.{0,4} ?low[- ]priced stock/i, ["FLPSX", 0.58]],
  [/fidelity.{0,4} ?diversified international/i, ["FDIVX", 0.60]],
  [/fidelity.{0,4} ?blue chip growth/i, ["FBGRX", 0.48]],
  // Vanguard's Russell index trusts map 1:1 to the institutional funds
  [/vanguard russell 1000 growth/i, ["VRGWX", 0.07]],
  [/vanguard russell 1000 value/i, ["VRVIX", 0.07]],
  [/vanguard russell 1000(?! growth| value)/i, ["VRNIX", 0.07]],
  [/vanguard russell 2000 growth/i, ["VRTGX", 0.08]],
  [/vanguard russell 2000 value/i, ["VRTVX", 0.08]],
  [/vanguard russell 2000(?! growth| value)/i, ["VRTIX", 0.08]],
  [/dodge & cox stock/i, ["DODGX", 0.51]],
  /* T. Rowe Price. The Retirement / Retirement Blend collective trusts are
   * the trust editions of the identically named registered funds — same
   * manager, same strategy, same vintage — so they are comparables; the
   * mutual funds themselves match here too and are returned as exact.
   * Investor class throughout: these rows are only reached when the filed
   * name states no share class (I Class is handled in FUND_TICKER above).
   * NOT here, deliberately: Retirement HYBRID trusts (no registered
   * edition exists), stable value / common trust vehicles, and bare
   * "Retirement 2045 Class T6" names that never say who manages them. */
  // 2005 reuses the 0.49 the 2010/2015 fact sheets show (same short-dated
  // end of one fee schedule); its own current figure was not published
  [trpRet("2005"), ["TRRFX", 0.49]],
  [trpRet("2010"), ["TRRAX", 0.49]],
  [trpRet("2015"), ["TRRGX", 0.49]],
  [trpRet("2020"), ["TRRBX", 0.51]],
  [trpRet("2025"), ["TRRHX", 0.53]],
  [trpRet("2030"), ["TRRCX", 0.55]],
  [trpRet("2035"), ["TRRJX", 0.58]],
  [trpRet("2040"), ["TRRDX", 0.59]],
  [trpRet("2045"), ["TRRKX", 0.60]],
  [trpRet("2050"), ["TRRMX", 0.62]],
  [trpRet("2055"), ["TRRNX", 0.64]],
  [trpRet("2060"), ["TRRLX", 0.64]],
  [trpRet("2065"), ["TRSJX", 0.64]],
  [new RegExp(TRP_NOT + NOT_R_TAIL + ".*?" + TRP_MGR + "\\s+retirement balanced", "i"), ["TRRIX", 0.49]],
  [trpBlend("2020"), ["TSBAX", 0.41]],
  [trpBlend("2025"), ["TBLVX", 0.41]],
  [trpBlend("2030"), ["TBLWX", 0.41]],
  [trpBlend("2035"), ["TBLYX", 0.41]],
  [trpBlend("2040"), ["TRBLX", 0.41]],
  [trpBlend("2045"), ["TRBQX", 0.41]],
  [trpBlend("2050"), ["TRBSX", 0.41]],
  [trpBlend("2055"), ["TRBOX", 0.41]],
  [trpBlend("2060"), ["TRBNX", 0.41]],
  [trpBlend("2065"), ["TRBPX", 0.41]],
  // single-strategy funds whose CIT editions show up in filings
  // ("Blue Chip Growth Trust T4", "US Mid Cap Growth Equity Trust Z")
  [trpFund("(?:bl(?:ue)? chip|bc grwth)"), ["TRBCX", 0.70]],
  [trpFund("growth stock"), ["PRGFX", 0.66]],
  [trpFund("large[- ]?cap core growth"), ["TPLGX", 0.56]],
  // the Large-Cap Growth Fund was the Institutional Large-Cap Growth Fund
  // until 2020 and TRLGX is still the class plans hold
  [trpFund("(?:large|lrg)[- ]?ca?p growth"), ["TRLGX", 0.55]],
  [trpFund("mid[- ]?cap growth", "diversified"), ["RPMGX", 0.77]],
  [trpFund("new horizons"), ["PRNHX", 0.64]],
  [trpFund("equity income"), ["PRFDX", 0.68]],
  [trpFund("institutional small[-. ]?\\s*cap stock"), ["TRSSX", 0.66]],
  [trpFund("small[-. ]?\\s*cap value"), ["PRSVX", 0.79]],
  [trpFund("small[-. ]?\\s*cap stock"), ["OTCFX", 0.92]],
  // "T. Rowe Price Structured Research Tr-C" / "... Common Trust Fund" — the
  // CIT edition of the "U.S. Structured Research Equity" strategy, whose
  // registered mutual fund is "T. Rowe Price U.S. Equity Research Fund"
  // (PRCOX): both are described identically (30+ analysts allocated capital
  // in proportion to the S&P 500 weight of the stocks they cover). The
  // "... Extended" trust is a different, unverified strategy and is excluded.
  [trpFund("structured research", "extended"), ["PRCOX", 0.45]],
];

/* A POOLED VEHICLE IS NOT THE REGISTERED FUND — hoisted out of
 * `fundTickerInfo` 2026-10-11 so that app.js's `lookupTicker` can ask the
 * same question of its LAST arm, the generated `sec-tickers.js` table.
 *
 * WHY IT HAD TO MOVE, AND IT IS A STAGE ARGUMENT SETTLED BY MEASUREMENT.
 * `gen-sec-tickers.mjs` applies this rule PER ROW and refuses 51,491 of
 * them — but it then writes a table keyed on `(issuer, nameRaw)` alone,
 * and THIS PREDICATE READS A THIRD INPUT THE KEY DOES NOT CARRY. So a plan
 * filing `VALIC Government Securities Fund` typed `Government securities`
 * (not a vehicle) writes the key, and eight plans filing the identical two
 * cells typed `Pooled separate account` then read VCGSX out of it and
 * publish it ASSERTED. Store-wide that leak is **1,750 rows / 307 keys /
 * 840 plans / 1,019,442 participants / $16,466,055,303**, every one of them
 * unasterisked, 168 distinct symbols, the largest being Navy Federal Credit
 * Union's `Fidelity Freedom Blend 2050` typed `Collective trust` publishing
 * FHAPX — the registered MUTUAL fund — on $417,764,837, 10.58% of its menu.
 *
 * REFUSING THE CONTESTED KEYS IN THE GENERATOR WAS MEASURED AND IS 14x
 * HARMFUL: 24,094 rows / 12,654 plans / 13,925,559 participants publish one
 * of those 307 keys on a row that is NOT pooled, 17,643 of them typed
 * `Mutual fund`, and deleting the key withdraws their correct symbol too.
 * *A verdict that reads an input outside the key cannot be expressed by
 * deleting the key — it must be asked where that input is in hand.*
 *
 * `fundTickerInfo` calls this and nothing else changes for it, so the
 * expression below is BYTE-IDENTICAL to the one that lived inside it,
 * comments included — including the 2-space indent, which is what keeps
 * `gen-sec-tickers.mjs`'s slice (anchored `^  const pooled = ` … `.test(type
 * || "");$`) matching, so the generator and the page cannot drift apart. */
/* A CORRECT IDENTIFICATION PUBLISHED AS AN APPROXIMATION (2026-10-12).
 *
 * The twelve State Street target-date arms below, and the S&P 500 arm, are
 * marked ALWAYS-COMPARABLE -- `["SSDEX", 0.09, true]` -- because the plans
 * that file these names overwhelmingly hold the collective trust edition. But
 * the third element is hardcoded, so a filing that STATES `Class K` gets the
 * Class K symbol back wearing an asterisk, and an asterisk is a whole category
 * of claim: the page tells the reader "a comparable registered fund, not the
 * one held" about the fund itself.
 *
 * Paychex Retirement Llc (661,036 ppl) files `State Street Target Retirement
 * 2045 Fund Class K` on $170,115,724 and we publish `~SSDEX` -- and the SEC
 * registers SSDEX as exactly `Class K` of exactly that series. Nine rows of
 * that one menu, $1.17B.
 *
 * THE CONTROL IS INSIDE THAT MENU AND THE DISCRIMINATOR WAS OUR OWN TABLE:
 * eleven of its rows state `Class K` on a filer-typed `Mutual Fund` (read out
 * of the filing itself, which also confirms every value to the dollar), and
 * TWO published their Class K symbol as FACT -- `… Aggregate Bond Index Fund
 * Class K` -> SSFEX, `… Global All Cap Equity ex-U.S. … Class K` -> SSGLX --
 * because no arm here carries them and they fall through to sec-tickers.js,
 * which ships assertions only. One house, one class word, two verdicts.
 *
 * MEASURED, 469 published+served rows / 122 acks / 122 plans / 869,224 ppl /
 * $2,707,517,686, and it moves NO FEE CELL: `info.er` and `fundERRow` agree on
 * all 469, so the `star ? info.er : fundERRow(f)` branch switch is a no-op
 * here. That is not luck -- see the one-column note below.
 *
 * IT IS A PROMOTION, WHICH IS THE UNSAFE DIRECTION, so the witness is the
 * strongest available and all three conditions are required:
 *   (1) the resolved symbol is one the SEC REGISTERS AS CLASS K. The set is
 *       closed and attested in `scripts/fund-er-test.mjs` against
 *       `sec-funds.json` -- the browser must never download the 29,406-row
 *       index, so the attestation lives in the test and reddens CI if the
 *       registry ever stops agreeing.
 *   (2) the FILED name states that class, tested on the name as given and
 *       NEVER through `hit()`. `hit()` ORs the expanded variants, which is
 *       right for a VETO (any spelling may reveal a problem) and wrong for a
 *       promotion: a variant that invented `Class K` would manufacture the
 *       evidence. A bare trailing `K` is deliberately refused -- this record's
 *       own abbreviation trap, where `A`/`IN`/`AS`/`IS` are share classes.
 *   (3) the name is not State Street's own COLLECTIVE TRUST naming, asked
 *       through `hit()` because it IS a veto. `State Street S&P 500 Index
 *       Non-Lending Series Fund Class K` is a CIT, and the `Class K` it states
 *       is the TRUST'S OWN UNIT CLASS -- a trust names its unit classes the
 *       way a fund names share classes, so a stated class word is not evidence
 *       of a REGISTERED share class until the vehicle is settled. 3 rows /
 *       17,643 ppl / $264,712,802, Nutrien at 11.94% of its own menu, and
 *       every other instrument read clean on them: `pooledVehicleRow` has no
 *       token to catch, the type cell is BLANK so the type half cannot fire
 *       either, the registry really does register SSSYX as Class K and the
 *       filing really does say Class K. Only reading all 57 distinct names of
 *       the class found it.
 *
 * ONE COLUMN BY CONSTRUCTION, not by choice: the houseless spellings
 * (`Target Retirement 2045 Fund Class K`, `Equity 500 Index Fund - Class K`)
 * return NULL from this function -- their asterisked symbol comes from the
 * stored `stk` -- so the 194 further rows / 45,781 ppl whose fee WOULD move
 * are outside any change here. They stay as they are, with the owner-gated
 * fee families. */
const CLASS_K_REGISTERED = new Set([
  "SSBOX", "SSBSX", "SSBYX", "SSCKX", "SSCQX", "SSDEX",
  "SSDLX", "SSDQX", "SSDYX", "SSFKX", "SSGNX", "SSFOX", "SSSYX",
]);
const STATES_CLASS_K = /\bclass\s+k\b/i;
/* State Street's own collective-trust naming, and the direction of this
 * pattern is the SAFE one: it only ever refuses a promotion. `Series Fund`,
 * `Series N`, `NL` and `Ser A` are all CIT series naming -- the existing
 * comparable arm for `SSGA S&P 500 Index NL Series N` is marked
 * always-comparable precisely because that spelling "names no trust anywhere",
 * so a copy of it that also said `Class K` must not be read as the registered
 * fund's share class. MEASURED over all 579 rows the promotion moves: this
 * token set refuses 0 of them, and not one of them contains `NL` or `Series`
 * as a token at all, so the width is free. */
const SS_TRUST_NAME = /non[-\s]?lending|\bnl\b|\bseries\s+(?:fund|[a-z])\b|\bser\s+[a-z]\b/i;
function classStatedAndRegistered(name, tk, hit) {
  if (!CLASS_K_REGISTERED.has(String(tk || "").toUpperCase())) return false;
  if (!STATES_CLASS_K.test(String(name || ""))) return false;
  if (hit(SS_TRUST_NAME)) return false;
  return true;
}

function pooledVehicleRow(name, type) {
  /* `tiaa access` IS A VEHICLE NAME, NOT A PRODUCT NAME (2026-10-09). The
   * TIAA Access platform is a set of sub-accounts inside TIAA's variable
   * annuity: the plan holds a separate account that invests in a registered
   * fund, at the separate account's higher cost — the same claim this arm's
   * own `separate account` disjunct exists to refuse. The name carries the
   * vehicle, so the NAME is the witness and the TYPE cell is not needed.
   *
   * IT HAD TO BE THE NAME, because the type cell cannot answer: our own store
   * files `TIAA ACCESS NUV INTL EQUITY T4` and each of the seven next most
   * common products under ALL FOUR of `Pooled separate account`,
   * `Separate account`, `Mutual fund` and blank. 651 of 2,399 distinct TIAA
   * Access product names are filed as a separate account by at least one plan,
   * and the page's verdict was therefore decided by which plan filed the row:
   * The St. Paul's Schools filed `TIAA Access TRP Institutional Large-Cap
   * Growth T3` as a pooled separate account and got `TRLGX*`, while Liberty
   * Science Center filed `TIAA Access TRP Inst Large Cap Growth T4` as a
   * `Mutual fund` and got **TRLGX asserted** — one product, two verdicts.
   *
   * REGISTRY WITNESS: `sec-funds.json` registers 589 TIAA/CREF/Nuveen rows and
   * **0 of 29,406** series matching both `tiaa` and `access`, so no row in this
   * family is a registered fund that an assertion could be right about.
   *
   * ONE-DIRECTIONAL BY CONSTRUCTION — `pooled` can only withdraw an assertion
   * or downgrade it to a comparable; the `!pooled` branch is the only one that
   * returns `comparable:false` from FUND_TICKER. Measured through
   * `scripts/apppath.mjs` over all 1,721,920 published+served rows: 13 rows /
   * 11 plans / 10,967 participants / $2,689,702 move — 7 rows / 4,490 ppl lose
   * a ticker (VWENX, DODFX), 6 rows / 7,358 ppl go asserted -> comparable
   * (TRLGX*) — with ticker GAINED 0, SWAPPED 0, fee changed 0, name 0,
   * shownType 0, and 341,327 sampled non-candidate rows differing on 0.
   *
   * THE FEE DOES NOT MOVE, and that is a limit rather than a feature:
   * `er = star ? info.er : fundERRow(f)` prices the NAME either way, so
   * Association Of Independent Maryland And Dc Schools still publishes
   * Wellington Admiral's 0.17 on a row that now names no fund. 1,000 rows /
   * 596 plans / 431,094 ppl carry a pattern-table fee here (503 at 0.06, 343
   * at 0.1, 65 at 0.2 — index and money-market patterns), which belongs with
   * the owner-gated stable-value and fee-pre-emption families: a fee is
   * SOURCED, never derived, and `data/fund-facts.json` holds no TIAA Access
   * figures. `docs/accuracy-log.md` 2026-10-09.
   *
   * THE DECOYS ARE MEASURED, NOT IMAGINED: of 8,714 distinct stored
   * (issuer, name) strings carrying `tiaa` and outside this family, the token
   * wrongly takes **0** — `TIAA Real Estate`, `TIAA Traditional`, `TIAA Stable
   * Value` and the 474 `CREF Lifecycle Index` rows (registered mutual funds)
   * are all untouched. That last set is why the token is the two-word phrase
   * and not a bare brand: a bare `CREF`/`TIAA` token admitted 474 registered
   * funds when the CREF class was sized one cycle earlier. */
  const pooled = /trust|commingled|collective|pool\b|unitized|separate account|\bcit\b|annuity|tiaa traditional|tiaa access|guaranteed|\bgic\b|stable value|separately managed/i.test(name)
    || new RegExp(TRUST_CLASS, "i").test(name)
    /* `FLEX` IS VANGUARD'S COLLECTIVE-TRUST EDITION, AND ONE SPELLING OF IT
     * CARRIES NO `TRUST` TOKEN (2026-10-09). `Vanguard Target Retirement Trust
     * Flex` is a collective trust sold to retirement plans; the SEC registers
     * no series for it, so it has no ticker and no public expense ratio. The
     * `trust` disjunct above already catches the two spellings that say
     * "Trust", which is why our own page publishes `VFIFX*` for
     * `Vanguard Target Retirement 2050 Trust Flex` and nothing at all for
     * `VFTC Target Retirement 2050 Trust Flex`. The third spelling,
     * `VANGUARD TARGET RET 2030 FLEX`, says neither `Trust` nor a vehicle in
     * its TYPE cell -- so General Dynamics published VTHRX..VLXVX ASSERTED,
     * er 0.08, on $11.5B. One product, three verdicts, and the only thing that
     * varied was a cell the filer left blank: the `gicRow` shape for the
     * fourth time after Accenture's stable value, the Fidelity Freedom ladder
     * and the CREF accounts.
     *
     * REGISTRY WITNESS: `sec-funds.json` registers VTHRX as `VANGUARD CHESTER
     * FUNDS :: Vanguard Target Retirement 2030 Fund`, class `Investor Shares`,
     * and `FLEX` appears 145 times in the file with NOT ONE a Vanguard
     * target-date series -- every hit is Janus Henderson Short Duration
     * Flexible Bond and kin.
     *
     * A BARE `\bflex\b` IS WRONG AND WAS MEASURED SO, not assumed: over all
     * 1,730,931 stored rows it takes 495 rows / 333 distinct names of
     * genuinely different products, among them `Fidelity Flex International
     * Index Fund` (a REGISTERED fund) and the `Flex Focus` and `Janus Henderson
     * Flex Bond` families. That is the recorded CREF lesson -- a bare brand
     * token admitted 474 registered Lifecycle Index funds -- so the anchor is
     * the conjunction with the Vanguard target-date context, which takes 42
     * rows / 33 names and NOTHING else. `Flexible` cannot match it at all:
     * there is no word boundary after `flex` inside the word.
     *
     * NECESSITY, AND LEAVE-ONE-OUT IS BLIND TO HALF OF IT. Measured over the
     * 1,617,526 stored rows the shipped name arms do NOT already pool: `flex`
     * is load-bearing for **84,877 rows** — without it this disjunct pools
     * every Vanguard Target Retirement MUTUAL fund and downgrades 84k correct
     * assertions. The other two each read **necessary for 0**, and that is an
     * artifact of the test rather than a finding: they are MUTUALLY REDUNDANT,
     * each blocking the rows the other blocks, so dropping either ALONE costs
     * nothing and dropping BOTH routes 479 further rows / 317 names into the
     * pooled branch. So both stay: jointly necessary, individually redundant.
     * *A conjunction's conditions cannot be priced one at a time when two of
     * them block the same population.*
     *
     * AND THE PUBLISHED COST OF DROPPING BOTH IS 6 ROWS, NOT 479 — measured
     * through the renderer rather than read off the routing, and it runs the
     * OPPOSITE way to the one I assumed. Pooling does not merely downgrade:
     * the pooled branch never consults FUND_TICKER at all, only
     * FUND_COMPARABLE, so a row the TICKER table carries and the comparable
     * table does not loses its symbol outright. `Fidelity Flex Government
     * Money Market Fund` is a REGISTERED Fidelity fund, and dropping both
     * conditions WITHDRAWS its correct, unasterisked SPAXX from 6 rows / 6
     * plans / 1,843 participants / $847,023. *A count of what a condition
     * admits is not a count of what the page publishes* — and a guard whose
     * job is to withhold a false assertion can cost a true one. */
    || (/\bflex\b/i.test(name) && /vanguard|\bvftc\b/i.test(name)
        && /target\s*(?:ret\b|retirement)/i.test(name))
    /* The TYPE column is the filing's own statement of the vehicle, and it is
     * a controlled vocabulary of 13 values -- so it can be matched exactly
     * rather than guessed at. This arm listed only two of the five that name
     * a NON-REGISTERED vehicle, and the gap was not cosmetic: the plain
     * `Separate account` value (12,061 rows) matched neither this arm nor the
     * name arm above, so an insurance separate account filed as `VALIC
     * Vanguard Windsor II Fund` resolved to VWNAX with comparable:false --
     * the claim that the plan holds the Vanguard fund itself. It does not; it
     * holds a separate account that invests in it, at the separate account's
     * higher cost. Measured through app.js's own lookupTicker on the v180
     * store: 878 rows / 207 plans / 311,893 participants made that claim. */
    || /collective trust|separate account|managed account|master trust/i.test(type || "");
  return !!pooled;
}

/* Ticker for a holding. Returns {tk, comparable} or null.
 * comparable=true means "this is what the holding tracks", not "this is the
 * holding" — the caller must render the asterisk and the footnote. */
// eslint-disable-next-line no-unused-vars
function fundTickerInfo(name, type) {
  if (!name) return null;
  if (/brokerage|self-directed|common stock|company stock|employer (security|stock)|participant loan|maturing through/i.test(name)) return null;
  /* Every spelling worth looking up, base expansion first. The RAW filed name
   * is still tested separately below — a variant only ever ADDS a spelling. */
  const vs = expandFundVariants(name);
  /* `EUPAC` IS AMERICAN FUNDS' OWN ABBREVIATION OF ITS OWN FUND, AND IT IS
   * EXPANDED HERE RATHER THAN IN `expandFundVariants` ON PURPOSE (2026-10-10).
   * The shared list already carries `EUROPAC -> EuroPacific` and `AF_HOUSE`
   * already lists `eupac`, so the mechanism and the token were both in the
   * file; the candidate looked like one entry beside its own sibling.
   *
   * BUT THE SHARED LIST IS UPSTREAM OF BOTH TABLES — `fundER` expands with the
   * same function — so putting it there moves 806 FEE cells beside 681
   * symbols: 748 from the house-wide 0.4 to the fund-specific 0.46, and 58
   * from nothing to 0.46. One of those 58 is typed `Separate account` (Rusken
   * Packaging's `EUPAC R6 (American)`, $386,538 / 1.18% of its menu), where
   * the symbol column correctly refuses the vehicle and the fee column would
   * not. *Ask which tables a normalisation feeds before calling a name repair
   * single-celled*, and *a fee is SOURCED, never derived.* So the expansion
   * lives in the TICKER resolver alone: `vs` feeds only `hit`, `pooled` tests
   * the RAW name, and `fundER` never sees it — no fee cell can move BY
   * CONSTRUCTION, measured at 0 of 737.
   *
   * `EUPAC` MEANS EXACTLY ONE THING, checked over the whole population and not
   * a sample: all 274 distinct published names carrying it are American Funds
   * / Capital Group / Great Gray EuroPacific Growth. Two filers spell it out
   * in the same cell (`EUROPACIFIC GROWTH (EUPAC-R3)`) and one carries the
   * house's own `RERHX`.
   *
   * THE EXPANSION WRITES `EuroPacific Growth` AND NOT `EuroPacific`, which is
   * 94 further rows: `American Eupac R6` (the house word truncated to
   * `American`), `Am Funds EUPAC R6 Fund`, `American Finds EUPAC R6` (the
   * filer's typo). All 94 were read and all 94 state the class.
   *
   * THE SEC MATCHER CANNOT REACH THIS: `resolveHolding` returns null for BOTH
   * spellings, so `gen-sec-tickers`'s `secAsk` — where the last two name
   * repairs went — is the wrong stage. *There are two resolvers, and the stage
   * follows the one that can answer.* `lookupTicker` already resolves the
   * spelled-out `American Funds EuroPacific Growth Fund R6` to RERGX, which is
   * the control that the blank is ours.
   *
   * ONE-DIRECTIONAL AND MEASURED through `scripts/apppath.mjs` over every
   * published+served row: 737 rows / 733 acks / 942,088 participants /
   * $1,685,895,634 gain RERGX — ticker lost 0, swapped 0, ASTERISKED 0, fee 0,
   * name 0, shownType 0, and 9,203 sampled non-`EUPAC` rows differing on 0.
   * Every gaining row's filed name STATES `R6` (0 of 737 do not), so the
   * assertion is licensed by the filing itself and not by this table; none is
   * typed a non-registered vehicle (549 `Mutual fund`, 188 blank); and a
   * seeded uniform draw of 24 reads 24 of 24 correct. */
  if (/\bEUPAC\b/i.test(name)) vs.push(name.replace(/\bEUPAC\b/gi, "EuroPacific Growth"));
  /* `AMF` IS A RECORDKEEPER'S ABBREVIATION OF AMERICAN FUNDS, AND IT IS
   * UNAMBIGUOUS IN THIS STORE (2026-10-11). `AMF GROWTH FUND OF AMERICA R6` —
   * 256 rows, the family's largest spelling — published no ticker and no fee
   * while stating its share class outright. Same stage and same reason as the
   * two pushes above: `vs` feeds only `hit`, `pooled` tests the RAW name, and
   * `fundER` never sees the seed, so no FEE cell and no displayed NAME can move
   * BY CONSTRUCTION (measured 0 and 0).
   *
   * THE DECOY QUESTION WAS ANSWERED BEFORE THE SIZE, AND IT IS WHY A BARE
   * HOUSE TOKEN IS SAFE HERE WHERE THE RECORD NORMALLY REFUSES ONE: all **254**
   * distinct stored names beginning with an `AMF` token were read, and **every
   * one is an American Funds / Capital Group product** — AMCAP, New Economy,
   * Bond Fund of America, Income Fund of America, Investment Company of
   * America, US Government Securities, Inflation Linked Bond, Small Cap World,
   * Capital World Growth & Income, Global Balanced, Multi-Sector Income,
   * Preservation Portfolio, Retirement Income Portfolio and every target-date
   * vintage. **0 decoys**, where the `tiaa` sizing found the same answer for the
   * two-word phrase and the bare brand took 474 registered funds.
   *
   * ANCHORED AT THE START AND ON A WORD BOUNDARY, both pinned: `^` keeps
   * `Vanguard AMF Growth Fund of America R6` out and `\b` keeps `AMFIELD …`
   * out, so the token cannot be picked up mid-name where it is some other
   * firm's initials.
   *
   * Measured as a DIFFERENTIAL over all 1,721,920 published+served rows,
   * narrowed to the 1,359 whose raw or cleaned name begins with the token (a
   * superset BY CONSTRUCTION) and discharged on 19,117 sampled non-candidates
   * differing on 0: **325 rows / 325 acks / 325 plans / 156,373 participants /
   * $191,329,641 gain RGAGX**, with ticker lost 0, swapped 0, ASTERISKED 0,
   * fee 0, name 0, shownType 0. All 325 STATE `R6` and RGAGX is registered as
   * `Class R-6`, so the assertion is the filing's; 0 name a pooled vehicle
   * (319 typed `Mutual fund`, 6 blank). All 9 distinct moved spellings read.
   *
   * ONLY THE GROWTH FUND OF AMERICA FAMILY GAINS, out of 254 spellings — the
   * rest are contractions `fund-er.js`'s table does not carry (`INFL LINKED
   * BOND`, `TD RET INC`, `AMCAP`), which is the recorded contraction class and
   * needs the registry rather than a wider screen. The expansion is general in
   * FORM with one live product family, exactly as the recordkeeper-brand rule
   * is general with one live house. */
  if (/^\s*AMF\b/i.test(name)) vs.push(name.replace(/^\s*AMF\b/i, "American Funds"));
  /* ORDER IS LOAD-BEARING: this push must run BEFORE the hyphen collapse below,
   * because that loop snapshots `vs.slice()` — a seed added after it never gets
   * its hyphen collapsed, so `AMF … Class R-6` would resolve to nothing. The
   * composition fixture in `fund-er-test.mjs` is what caught the wrong order,
   * one commit after the hyphen arm had to be rewritten for the same reason in
   * the opposite direction. *Two normalisations in one list compose only in the
   * direction the later one reads.* */
  /* A SHARE CLASS WRITTEN WITH A HYPHEN, WHERE THE TABLE SPELLS IT WITHOUT ONE
   * (2026-10-11). `American Funds EuroPacific Growth Fund (Class R-6)` was
   * publishing a 0.46 fee and NO symbol, and the queue entry blamed the
   * PARENTHESES. One probe refuted that: `(Class R6)` resolves RERGX,
   * while `(Class R-6)`, `Class R-6`, `R-6` and `(R-6)` all resolve nothing,
   * and the in-menu control `Baird Aggregate Bond Fund (Institutional Shares)`
   * resolves BAGIX under EVERY variant because its class word is spelled out.
   * So the blocker is the HYPHEN — `FUND_TICKER`'s EuroPacific arm requires a
   * literal `r6` — and the parentheses were never involved. *A fix for one
   * phrasing of a class is not a fix for the class*, met on a HYPHEN.
   *
   * THE SEC MATCHER CANNOT REACH THIS AND IT IS NOT A REGISTRY GAP EITHER:
   * `norm` already collapses the hyphen, so `resolveHolding` sees the IDENTICAL
   * token string for both spellings and answers null for both — because the
   * registry registers RERGX under the fund's legal name `EUPAC FUND :: EUPAC
   * Fund`, which shares no tokens with the filed name. *There are two
   * resolvers, and the stage follows the one that can answer.*
   *
   * THE COLLAPSE IS APPLIED TO EVERY SEED ALREADY IN `vs`, NOT TO `name`, AND
   * THAT IS WORTH 138 ROWS / 224,314 READERS. Written against `name` alone it
   * does not COMPOSE with the `EUPAC` expansion one line above: that push
   * yields `... EuroPacific Growth Class R-6` (hyphen intact) and this one
   * yields `... EUPAC Class R6` (EUPAC intact), so `American Funds EUPAC Class
   * R-6` — 56 rows, plus 41 of `EUPAC Fund Class R-6` — needs BOTH transforms
   * and neither push supplies them. Found by reading the INERT candidates, not
   * by a count: *when two normalisations each produce a seed the other's
   * transform was needed for, neither reaches the names that need both.*
   *
   * SAME STAGE AND SAME REASON AS THE `EUPAC` PUSH ABOVE: `vs` feeds only
   * `hit`, `pooled` tests the RAW name, and `fundER` never sees these seeds, so
   * NO FEE CELL CAN MOVE BY CONSTRUCTION and the displayed NAME cannot either.
   * Measured through `scripts/apppath.mjs` as a DIFFERENTIAL — two renderers
   * from one tree with only this block varying — over all 1,721,920
   * published+served rows: 636 rows / 628 acks / 636 plans / 1,878,821
   * participants / $3,664,621,842 GAIN a symbol, with ticker lost 0, swapped 0,
   * ASTERISKED 0, fee 0, name 0, shownType 0. Narrowed to the 9,492 rows whose
   * raw or cleaned name matches the gate (a superset BY CONSTRUCTION, since the
   * push is gated on exactly that test) and DISCHARGED on 19,026 sampled
   * non-candidates differing on 0.
   *
   * THE ASSERTION IS LICENSED BY THE FILING, checked over the WHOLE population
   * rather than a sample: all 636 gaining rows STATE `R-6` (0 do not), 0 name a
   * pooled vehicle in either the name or the type cell, and both destinations
   * are registered as that exact class — RERGX `Class R-6` (615 rows) and
   * RWMGX `R-6` (21). All 106 distinct filed spellings were read and not one is
   * a false positive; one filer even writes `... Class R-6 (RERGX)`. Largest:
   * Prohealth Physicians $689,915,011 / 92,924 ppl, Publix 225,961 ppl.
   *
   * THE DECOY IS MEASURED AND IT RESOLVES, so its pin can fail: of the 1,120
   * distinct candidate names where the token is NOT behind a class word,
   * `GraniteShares Bloomberg Commodity Broad Strategy No K-1 ETF` publishes
   * COMB — and `K-1` there is a TAX FORM, not a share class. It survives
   * because a seed is only ever ADDED. The `\b` after the digit is what keeps
   * `R-2000` out, asserted in the fixtures rather than argued. */
  for (const v of vs.slice()) if (/\b[A-Za-z]-\d\b/.test(v))
    vs.push(v.replace(/\b([A-Za-z])-(\d)\b/g, "$1$2"));
  const hit = (re) => re.test(name) || vs.some((v) => re.test(v));
  // "Tr" (never "TRP", which is the T. Rowe Price manager abbreviation) is a
  // recordkeeper-shortened "Trust" when it carries a trailing trust-class
  // letter at the END of the name ("... 2035 TR B", "... Structured Research
  // Tr-C") -- discovered via the universe sweep: 1,141 distinct T. Rowe Price
  // filed names spelled this way were falling through as if they were the
  // exact mutual fund, with no asterisk, because "trust" never appears
  // spelled out. The trailing anchor is what keeps this from also matching
  // "TRP RETIRE 2030 F" (a bare class letter, no "Tr" marker at all).
  /* the vehicle question, hoisted to `pooledVehicleRow` above so app.js's
   * own last resolver arm can ask it too — see that function's comment */
  const pooled = pooledVehicleRow(name, type);
  /* Tested against the RAW name, never the expanded one: expandFundName
   * rewrites "MM" (to "Money Market"), which silently defeated this guard when
   * it lived inside the individual patterns, and "MM S&P 500 Index Fd(Northern
   * Trust)" kept resolving to Northern's own fund. */
  const wrapped = WRAPPER.test(name);
  /* VANGUARD TARGET-DATE: TWO VINTAGES NAME NO FUND, AND TWO HOUSES NAME NO
   * FUND EITHER. Both are vetoes rather than conditions inside the twelve arms
   * above, and that placement is forced rather than tidy: `hit()` ORs the
   * variant spellings, so a negative lookahead written into an arm is defeated
   * by any ONE spelling that happens not to contain the thing being excluded.
   * Measured: with the test written as a lookahead, `Vanguard Target Inc. 2035`
   * matched the 2035 arm off its RAW spelling (no `income` in it) while the
   * expanded spelling — ABBREV turns `TARGET INC` into `Target Retirement
   * Income` — carried both. A veto asked through `hit()` cannot be dodged that
   * way, which is exactly why the stable-value rejection below is written the
   * same way and says so in its own comment: a rejection is the conservative
   * direction, so any spelling that reveals the problem must be able to veto.
   *
   * It WITHDRAWS as well as refuses: 185 published rows across 28 lineups /
   * 38,538 participants name a vintage AND `Income` (`Vanguard Target
   * Retirement Income 2040`, `Target Retirement 2035 Income Trust II`,
   * `Vanguard Target Retirement 2020-2065 Fund`) and publish the Income fund's
   * symbol today. One of the two statements in each of those names is wrong and
   * nothing in the filing says which, so the honest cell is blank. */
  if (hit(VGTD_FAMILY_RE)
      && (hit(VGTD_OTHER_HOUSE) || hit(VGTD_OTHER_PRODUCT)
          || new Set([name, ...vs].flatMap(vgTargetVintages)).size > 1)) return null;
  /* THE SAME VETO FOR PIMCO REALPATH, and in the same place for the same
   * reason: a rejection written as a lookahead inside an arm is defeated by any
   * one spelling that happens not to contain the thing being excluded, where a
   * veto asked through `hit()` cannot be dodged. Two vintages, or both class
   * tokens, and the row names neither product. */
  if (hit(RP_FAMILY_RE) && [name, ...vs].some(rpTwoClaims)) return null;
  if (!pooled) {
    for (const [re, tk] of FUND_TICKER) if (hit(re)) {
      if (!FID_K6_RE.test(name)) return { tk, comparable: false };
      const k6 = FID_K6_FUND[tk];
      return { tk: k6 || tk, comparable: false };
    }
    if (wrapped) return null;
    // The comparable table lists retail funds. When the holding is NOT a
    // pooled vehicle, a match there is the fund itself, not an analogue --
    // exact, no asterisk. Without this, every target-date MUTUAL fund
    // ("Vanguard Target Retirement 2040 Fund", $197B universe-wide) fell
    // through to nothing while its trust edition resolved fine.
    /* A third element marks a pattern that can ONLY ever be a collective
     * trust -- "BlackRock Equity Index F" and "SSGA S&P 500 Index NL Series N"
     * name no trust anywhere, so the pooled test above misses them, and they
     * were being returned as the iShares/State Street MUTUAL fund with no
     * asterisk. That is a false claim about what the plan holds. */
    for (const [re, pair] of FUND_COMPARABLE) {
      if (!hit(re)) continue;
      if (pair[2] && classStatedAndRegistered(name, pair[0], hit))
        return { tk: pair[0], comparable: false, er: pair[1] };
      return pair[2] ? { tk: pair[0], comparable: true, er: pair[1] } : { tk: pair[0], comparable: false };
    }
    return null;
  }
  // a stable value / guaranteed vehicle has no registered analogue at all.
  // Tested against EVERY variant, not just the base: a rejection is the
  // conservative direction, so a spelling that reveals "stable value" must be
  // able to veto even when another spelling would have matched a fund.
  if (hit(/stable value|guaranteed|\bgic\b|annuity|tiaa traditional|retirement savings trust/i)) return null;
  if (wrapped) return null;
  for (const [re, pair] of FUND_COMPARABLE) if (hit(re)) return { tk: pair[0], comparable: true, er: pair[1] };
  return null;
}

// eslint-disable-next-line no-unused-vars
function fundTicker(name) {
  const info = fundTickerInfo(name, "");
  return info && !info.comparable ? info.tk : null;
}

/* ---- SOURCED VEHICLES: a collective trust that DOES have a public price ----
 *
 * The premise this file has worked under, and the one app.js states in prose,
 * is that a collective trust has no public ticker, fee or return of its own
 * because its class is negotiated per plan. For a negotiated separate account
 * that is right. For Vanguard's Target Retirement Trusts it is WRONG, and the
 * refutation is the issuer's own API: it serves a profile PER UNIT CLASS, each
 * with its own CUSIP, its own dated expense ratio and its own dated returns.
 * Target Retirement 2020 Trust I is CUSIP 92202V591 at 0.065%.
 *
 * The filings NAME the class — "... Fund TR I", "... Trust Plus" — so where
 * they do, the published class figure is that plan's actual price. Where they
 * do not, this returns null and nothing is published, which is the behaviour
 * the comparable asterisk already gives.
 *
 * THIS RESOLVES AN IDENTITY ONLY. It returns a key into
 * data/fund-facts.json's `vehicles`; it carries no figure and asserts no
 * price. Whether a key's figures may be printed is decided downstream, by
 * freshness and by `erBasis` — Vanguard also serves DORMANT classes (every
 * Trust III vintage reads 0.4000 as of 2014-03-31 with no current return at
 * all), and those must never reach a page.
 *
 * THE VINTAGE AND CLASS ARE READ FROM THE FUND NAME, NEVER FROM THE ISSUER
 * CELL, and that is not fastidiousness. `lookupTicker` is asked
 * `fundTickerInfo(iss + name, type)`, and a great many of these rows carry
 * `The Vanguard Group, Inc.` as the issuer: an `\binc\b` arm reading the
 * combined string turns every classless "Vanguard Target Retirement Trust
 * Plus" into the INCOME vintage. So the house may come from either cell and
 * the facts may come only from the name. The income token is additionally
 * anchored to the family phrase (`retirement income`, `retire inc`) rather
 * than floating free, because `Inc` is a corporate suffix before it is a
 * vintage.
 */
const VG_TRUST_FAMILY = /vanguard/i;
/* THE FAMILY WORD IS NOT ALWAYS SPELLED "TARGET", AND FOR 730,320 READERS IT
 * WAS NOT — found 2026-11-17. This demanded `target` spelled in full and sat
 * directly before the retirement word, so three filed shapes resolved nothing
 * while the issuer's own per-class figure sat in the store: the abbreviation
 * (`Vanguard Tgt Retire 2055 Tr I`, `Vanguard Tar Ret 2070 Tr Plus`), the
 * OCR typo (`Tat`, `Targel`, `Targ`), and the omission (`VANGUARD RET INCOME
 * TRUST II`, `Retirement 2040 Trust II` with Vanguard in the ISSUER cell).
 * 516 rows / 92 menus / $15.4B, every one of 127 distinct spellings READ
 * before the widening shipped — which is the whole licence for widening a
 * closed vocabulary — and 0 rows that already resolved changed key.
 *
 * THE VINTAGE IS WHAT MAKES THE BARE RETIREMENT WORD SAFE, not this token.
 * `Vanguard Retirement Savings Trust III` is a stable-value fund, carries a
 * retirement word and a class, and still resolves nothing because it states
 * no year and no "retirement income"; it is additionally refused by name
 * below, because a weld put it in front of a real vintage. */
const VG_TRUST_TARGET =
  /\b(?:target|tgt|tar|tat|targ|targe?l)\.?\s*(?:date|retirement|retire|ret\b|rmt\b)|\bretire(?:ment)?\b|\brmt\b|\bret\b/i;
/* ALTERNATION IS FIRST-MATCH, NOT LONGEST-MATCH, so `iii` must precede `ii`
 * and `ii` precede `i` or every Trust III is silently filed as a Trust I.
 * The trailing \b is what keeps `TR 2060` from reading its `2` as a class:
 * there is no word boundary inside `2060`. */
/* `A`, `CT` AND THE ABBREVIATED `SEL` JOIN THE LIST (2026-11-18), and all three
 * were already SOURCED and reaching nobody. 66 Vanguard unit classes were
 * sourced, dated and checker-validated on 2026-11-17 and published 0 rows,
 * because this alternation knew only the roman, Plus and Select spellings.
 * Measured over the published+served store before the widening:
 *
 *   Trust A   77 names / 113 rows / 15 plans / 617,725 readers / $32.8B
 *   Tr Sel    45 names /  54 rows / 13 plans / 189,879 readers / $11.1B
 *   Trust CT  12 names /  12 rows /  1 plan  /   2,893 readers / $0.10B
 *
 * `ct` AND `a` ARE DELIBERATELY NOT IN `VG_TRUST_CLASS_TAIL` BELOW, and the
 * reason is a measurement rather than caution: a BARE trailing `a` after a
 * vintage takes **54 names / 71 rows / 23 plans / 128,761 readers**, and every
 * one of them is a FOOTNOTE MARKER, not a class. `VANGUARD TARGET RETIRE TRUST
 * PLUS 2035 a` states class PLUS and ends with the marker; `Vanguard Target
 * Retirement 2040 a` carries a lowercase `a` on every vintage of the same menu.
 * That is the recorded rule — a digit (and here a letter) after a VINTAGE is a
 * footnote where a token after the word TRUST is a class — so only the
 * `trust|tr` form may carry them. A bare `CT` after a vintage takes 0 rows, so
 * adding it there would be machinery with no data behind it.
 *
 * ALTERNATION IS FIRST-MATCH, so `sel(?:ect)?` must be written with the
 * optional tail greedy (it is) or `Trust Select` captures `sel` — harmless here
 * only because VG_CLASS_SLUG maps both, which is the belt the brace needs. */
const VG_TRUST_CLASS = /\b(?:trust|tr)\.?\s*(iii|ii|i|plus|sel(?:ect)?|ct|a|[123])\b/i;
/* AND THE SPELLING THAT OMITS THE WORD "TRUST" ALTOGETHER — found 2026-11-16
 * on Black & Veatch, where ten rows worth $404M (25.7% of the master trust)
 * showed a blank fee and return while the issuer's own figures sat in the
 * store under keys the resolver never built. The filed names read
 * `VANGUARD TARGET RET 2040 II`: the vintage, then the unit class, and no
 * `Trust` anywhere. `VG_TRUST_TARGET` already accepts the abbreviated `RET`,
 * so that conjunct passed and only this one failed.
 *
 * It is the SAME DEFECT SHAPE as the T. Rowe `Ret` miss fixed earlier the
 * same day on Costco, in a different family — which is the recorded rule that
 * *a fix for one phrasing of a class is not a fix for the class*, met again
 * and now met across two families.
 *
 * TWO NARROWINGS, both load-bearing, and the second is the whole safety case:
 *
 *  - the class must END the name. A designator floating mid-name is not a
 *    class statement, and the T. Rowe fix needed the same anchor to stop
 *    `Great Gray Trust T. Rowe Price…` reading its `T` as a class.
 *  - the BARE DIGITS ARE EXCLUDED HERE though `VG_TRUST_CLASS` accepts them.
 *    A digit after the word `Trust` is a class; a digit after a VINTAGE is a
 *    FOOTNOTE MARKER, and these filings carry them constantly
 *    (`Vanguard Target Retirement 2040 1` is a footnote, not Trust I). With
 *    `Trust` present the word does the disambiguating; without it, nothing
 *    does, so only the roman and named classes may travel. */
const VG_TRUST_CLASS_TAIL = /\b(?:20(?:0[05]|[1-6][05]|70)|income|inc)\s+(iii|ii|i|plus|select)\s*$/i;
const VG_TRUST_VINTAGE = /\b(20(?:0[05]|[1-6][05]|70))\b/;
const VG_TRUST_INCOME = /\b(?:retirement|retire|ret|rmt)\.?\s*(?:income|inc)\b/i;
/* `Target Retirement INCOME AND GROWTH Trust` is a DIFFERENT PRODUCT from
 * `Target Retirement Income Trust`, and "Retirement Income" is a proper prefix
 * of it, so 17 filed rows of Income and Growth resolved to the Income trust's
 * key and would have published another fund's fee and return. *A fragment of a
 * longer name is not thereby that name*, met again.
 *
 * THE FIRST FIX WAS A LOOKAHEAD AFTER `income`, AND THE DATA REFUTED IT: a
 * residue scan — strip every token the resolver accounts for and read what is
 * left — turned up `Target retirement income growth trust II` with no
 * connector at all, and `Vanguard Target Retirement Income Trust II and Growth
 * Trust II` with the phrase AFTER the class. One positional guard cannot see
 * both. *A fix for one phrasing of a class is not a fix for the class.*
 *
 * So the test is positional only in that it applies to the INCOME vintage: if
 * the name says growth anywhere, this is not the Income trust. Nothing is
 * sourced for Income and Growth, so null and a blank cell is the right answer
 * — and the real Income trust's name never contains the word. */
/* AND THE ABBREVIATIONS DEFEAT IT, which only mattered once the family gate
 * above was relaxed: `\bgro?w?th\b` requires the letters `th`, so `Gr` and
 * `Grow` walk straight past. Five newly reached rows were Income AND GROWTH
 * filed as `Vanguard Tgt Ret Inc Gr Tr I`, `Vanguard Tgt Retire Inc & Grow Tr
 * I` and `Vanguard TGT Ret Inc & Gr Trust I`, every one of which would have
 * published the plain Income trust's fee and return — a DIFFERENT PRODUCT's
 * price, which is the laundering this file refuses elsewhere. *A fix for one
 * phrasing of a class is not a fix for the class*, met here on the GUARD
 * rather than on the matcher: the guard had been written for the spelled-out
 * word and the filings abbreviate everything.
 *
 * The blast radius is one vintage: this is consulted only when the vintage
 * resolved to `income`, so `\bgr\b` cannot reach a dated trust. Income and
 * Growth stays refused rather than redirected — only its Trust A is priced,
 * so a key for it would point at nothing for every other class. */
const VG_TRUST_GROWTH = /\bgro?w?th\b|\bgrow?\b|\bgr\b/i;
/* AND NOW THE SAME TOKENS AS AN ASSIGNMENT RATHER THAN A REFUSAL — 2026-11-18,
 * because Vanguard's `Target Retirement Income and Growth Trust` A / CT / I /
 * II / Plus / Select were SOURCED on 2026-11-17 and the resolver still refused
 * the whole family, so 0 of those rows published anything.
 *
 * THE REFUSAL ABOVE SURVIVES FOR EVERY NAME THAT IS NOT ADJACENT, and that is
 * the whole safety case for turning a refusal into an answer. `VG_TRUST_GROWTH`
 * is deliberately loose — `gr`, `grow`, `grwth` — which is the right shape for
 * saying "this row might not be the plain Income trust" and the WRONG shape for
 * saying "this row IS the Income and Growth trust". The two products' FEES are
 * identical class for class (0.0375 / 0.045 / 0.055 / 0.065 / 0.075), so no fee
 * check could ever catch a mis-assignment; the RETURNS are not (YTD 2.51 vs
 * 4.25 on Trust A), so the whole cost of a loose token lands on the return.
 *
 * So the product is claimed only when the growth token IMMEDIATELY FOLLOWS the
 * income token, with nothing between but a connector. Everything else keeps
 * today's blank. The case that forces it is real and filed:
 *
 *   Vanguard Target Retirement Income Trust II and Growth Trust II
 *
 * which is two adjacent menu rows WELDED by the parser — the row's value
 * belongs to one of two different products and nothing says which. Adjacency
 * refuses it; the loose token alone would have priced it as Income and Growth.
 * *A witness that a row is damaged is not a witness to which side the damage is
 * on.* The accepted spellings were all read out of the store first:
 * `Income and Growth`, `Income & Growth`, `income growth` (no connector),
 * `Inc Gr`, `Inc & Grow`, `Income&Grwth`. */
const VG_TRUST_INCOME_GROWTH =
  /\b(?:income|inc)\b[\s.,&+/-]*(?:and\b[\s.,&+/-]*)?(?:gro?w?th|grow?|gr)\b/i;
/* The contradiction test needs a LOOSER income marker than the one that
 * ASSIGNS the income vintage. VG_TRUST_INCOME demands the family word right
 * before it ("Retirement Income"), which is correct for assigning — but in
 * "...Retirement 2025 Income Trust II" the word before Income is the YEAR, and
 * in "Income Trust Plus Vanguard Target Retirement 2020" there is no word
 * before it at all. Both are welds and both would have slipped through.
 * Spelled-out `income` only: `inc` is a corporate suffix before it is a
 * vintage, and every weld measured in this class writes the word in full. */
const VG_TRUST_TWO_VINTAGE = /\bincome\b/i;
/* FLEX is a real Vanguard trust class and is deliberately NOT resolved: the
 * issuer publishes no expense ratio for it, so a key would point at nothing.
 * Named here so the refusal is visible rather than accidental. */
const VG_TRUST_UNPRICED = /\bfle?x\b/i;
/* A DIFFERENT VANGUARD PRODUCT, WELDED IN FRONT OF A REAL ONE. `Savings Trust
 * III Vanguard Tgt Retire 2020` is Vanguard Retirement SAVINGS Trust — a
 * stable-value fund — glued by the parser to a target-date row, and the class
 * token it contributes (`Trust III`) is the savings trust's, not the target
 * trust's. It published nothing only because Vanguard's Trust III vintages are
 * dormant and the freshness gate drops them; the day that gate lets one
 * through, the weld would price a stable-value fund as a 2020 target trust.
 * *A witness that a row is damaged is not a witness to which side the damage
 * is on*, so the row is refused rather than assigned to either side. */
const VG_TRUST_OTHER_PRODUCT = /\bsavings\b/i;
/* `sel` and `select` BOTH map, because the alternation above can capture
 * either; a slug missing for a spelling the matcher accepts is a class the
 * resolver "states" and cannot key, which reads as a blank cell rather than as
 * a bug. `a` and `ct` are the two classes sourced 2026-11-17 that nothing
 * could reach. */
const VG_CLASS_SLUG = { i: "i", ii: "ii", iii: "iii", 1: "i", 2: "ii", 3: "iii",
  plus: "plus", select: "select", sel: "select", a: "a", ct: "ct" };

/* ---- T. ROWE PRICE -------------------------------------------------------
 * Its own quarterly fact sheets state a "Trustee Fee" per named unit class,
 * footnoted on the sheet itself: "Figure is equivalent to the annual operating
 * expense ratio". Read by hand on Retirement 2030 Trust (Class A): 0.38%, YTD
 * 7.04, as of 2026-09-30, matching the stored entry exactly. The CIT brochure
 * gives a CUSIP per class, and the two sources agree on the fee for all 247
 * fact-sheet classes with 0 mismatches.
 *
 * THREE PRODUCT LINES, AND ONLY TWO ARE RESOLVED HERE. Retirement and
 * Retirement Blend each have a reachable sheet carrying that footnote.
 * RETIREMENT HYBRID does NOT: its fee is in the brochure but no Hybrid sheet is
 * reachable, so the equivalence between "trustee fee" and an expense ratio is
 * carried over from a sibling product rather than stated for it. *A fee is
 * SOURCED, never inferred* — so the Hybrid keys exist in the data, carry a note
 * saying exactly that, and are deliberately NOT reachable from here. They
 * publish nothing until someone reads a Hybrid sheet.
 *
 * WHAT MUST NOT RESOLVE, each for its own reason and each a real filed name:
 * "Retirement Blend SELECT Trust ... Cl 5" is a different product absent from
 * the brochure; "GGT TRP RETIRE DATE 2030 TR R1" is Great Gray's vehicle, not
 * T. Rowe's; "T. Rowe Price Target 2030 Trust" is the Target line, not
 * Retirement; and "TRP RETIREMENT HYB 2025 TR-114" states a marker T. Rowe
 * does not use — probably a garbled "T14", which is a guess and so is refused.
 */
const TRP_HOUSE = /\bt\.?\s*rowe\s*price\b|\btrp\b|\btroweprice\b/i;
/* `ret` as well as `retire`/`retirement`: filers abbreviate, and "TRP Ret 2055
 * Active Trust K" is how Costco (279,798 readers) writes it. Widened only
 * after reading EVERY name it newly reaches -- 33 distinct shapes, 581 rows,
 * each one a T. Rowe Retirement or Retirement Blend trust stating a class and
 * a vintage. The token is safe here because it is the weakest gate of six:
 * the house, the word TRUST, a class in A-K, a vintage, and the Great Gray /
 * Select refusals all have to pass as well. */
const TRP_FAMILY = /\bretire(?:ment)?\b|\bret\b/i;
/* `select` is a different trust; `ggt`/`great gray` is a different TRUSTEE */
const TRP_VEH_NOT = /\bselect\b|\bggt\b|great\s*gray/i;
const TRP_LINE = [["blend", /\bblend\b/i], ["hybrid", /\bhybrid\b|\bhyb\b/i]];
/* A..K only. The Hybrid classes are T1..T18 and are not matched at all, which
 * is what holds that line; and a bare digit ("Cl 5") belongs to Select. */
const TRP_CLASS = /\b(?:class|cl)\.?\s*([a-k])\b/i;
/* A BARE CLASS LETTER AT THE END OF THE NAME, which is how most filers write
 * it: "T. Rowe Price Retirement 2040 Trust C", not "... Trust Cl. C". Costco
 * (279,798 readers) files "TRP Ret 2055 Active Trust K" and every T. Rowe row
 * on its page showed a dash, which is what the owner reported.
 *
 * ANCHORED AT THE END, AND THE ANCHOR IS THE WHOLE SAFETY ARGUMENT. The
 * obvious form -- a letter anywhere after "trust" -- reads the "T" of
 * "T. Rowe" out of `Great Gray Trust T. Rowe Price Retirement Date 2025` and
 * calls it share class T. Measured before writing this: that shape is 343 rows
 * across 248 distinct names, every one a GREAT GRAY trust, which is a
 * different provider whose own products this house must never answer for. A
 * character class written for a concept picks up everything that shares its
 * shape, so the letter must be the LAST token and nothing may follow it.
 *
 * `[a-k]` rather than `[a-z]` because T. Rowe's CIT unit classes run A to K;
 * the sourced set holds exactly those. The end anchor also drops 14 rows of
 * "Retirement Blend 2040 Trust B Cit", where a trailing "Cit" follows the
 * letter -- correctly, since this cannot tell that B from a truncation. */
const TRP_CLASS_TAIL = /\btrusts?\s+([a-k])\s*$/i;
/* AND THE SPELLINGS THAT OMIT "TRUST", ABBREVIATE IT, OR NAME A T-SERIES CLASS
 * — found 2026-11-17 by bucketing what the page does with classless trust rows.
 * 20,536 rows / 9,156,026 readers are typed as a collective trust, carry a
 * STARRED comparable ticker and publish NO fee, and the dominant spellings are
 * `T. Rowe Price Retirement 2060 A`, `T. Rowe Price Retirement Blend 2045 A`
 * and `T Rowe Price Retire 2040 Tr K`. The unit class is stated in every one;
 * only the word `Trust` is missing, or shortened to `Tr`.
 *
 * THIS IS THE SAME DEFECT AS THE VANGUARD `VANGUARD TARGET RET 2040 II` MISS
 * FIXED YESTERDAY, in a second house — the recorded rule that *a fix for one
 * phrasing of a class is not a fix for the class*, now met across three
 * families (Vanguard trusts, T. Rowe trusts, and the `Ret` family word).
 *
 * `t\d{1,2}` joins `[a-k]` because the sourced set holds T4 through T14 as
 * well as A-K; `TRP_CLASS` and the older tail were written when only the
 * letters were known, so a `Trust T6` row could not resolve a key we hold.
 *
 * THE NARROWING, and it is the whole safety case. The class must IMMEDIATELY
 * follow the vintage — a year, `balanced` or `income` — with at most an
 * abbreviated `Tr`/`Trust` between, and must END the name. A letter floating
 * anywhere else is not a class statement: this is the same end-anchoring that
 * stops `Great Gray Trust T. Rowe Price Retirement 2030` reading its `T` as a
 * class, and it keeps `Retirement Blend 2040 Trust B Cit` refused, where a
 * trailing `Cit` means the `B` cannot be told from a truncation. */
const TRP_TRUST_WORD = /\btrusts?\b/i;
/* the filed TYPE cell, as the filer stated it. Deliberately narrow: these are
 * the words a 4i type column uses for a pooled vehicle, and nothing else. */
const VEHICLE_TYPE_IS_TRUST = /\b(?:collective|commingled|pooled|trust|cit)\b/i;
const TRP_CLASS_AFTER_VINTAGE =
  /\b(?:20(?:0[05]|[1-6][05]|70)|balanced|income)\s+(?:trusts?\.?\s+|tr\.?\s+)?([a-k]|t\d{1,2})\s*$/i;
const TRP_VINTAGE = /\b(20(?:0[05]|[1-6][05]|70))\b/;
const TRP_BALANCED = /\bbalanced\b/i;

// eslint-disable-next-line no-unused-vars
function trowePriceVehicleParts(n, house, type) {
  if (!TRP_HOUSE.test(house)) return null;
  if (!TRP_FAMILY.test(n)) return null;
  if (TRP_VEH_NOT.test(house)) return null;
  /* THE FILING MUST SAY *TRUST*, AND READING THE REACHED NAMES IS WHAT FOUND
   * THIS. T. Rowe Price sells a registered RETIREMENT 2040 FUND alongside the
   * Retirement 2040 Trust, and the filings name both. Without this the arm
   * mapped "T. Rowe Price Retirement 2040 Fund Class I" onto the TRUST's key —
   * publishing nothing today only because Class I happens to be unsourced,
   * which is luck and not a design. One word separates the two vehicles and
   * the filer writes it. */
  /* THE NAME SAYS TRUST, **OR THE FILER'S OWN TYPE CELL DOES**. 2026-11-17.
   *
   * This guard is what separates the TRUST from the identically-named MUTUAL
   * FUND, and it must not be deleted: without it `T. Rowe Price Retirement
   * 2060 Fund` would be priced as a collective trust. But as a NAME-only test
   * it also made `TRP_CLASS_AFTER_VINTAGE` UNREACHABLE BY CONSTRUCTION — the
   * 20,536 rows / 9,156,026 readers that state a unit class and omit the word
   * `Trust` could never reach the class match, so a new arm added for exactly
   * them would have shipped inert and read as a clean zero.
   *
   * The type cell is the FILER'S OWN STATEMENT about the vehicle, and the page
   * already relies on it to treat these rows as trusts at all — it is what
   * makes their ticker a starred comparable rather than an assertion. So a row
   * the filer typed as a collective trust may have a bare trailing class token
   * read as a UNIT class. A row typed as a mutual fund may not, and a row that
   * states no class token still resolves nothing. */
  if (!TRP_TRUST_WORD.test(n) && !VEHICLE_TYPE_IS_TRUST.test(String(type || ""))) return null;
  const line = TRP_LINE.find(([, re]) => re.test(n));
  if (line && line[0] === "hybrid") return null;      // held: see the note above
  /* "Class K" wins over a trailing bare letter: a name carrying both states
   * its class explicitly, and the explicit statement is the better evidence. */
  const cls = n.match(TRP_CLASS) || n.match(TRP_CLASS_TAIL) || n.match(TRP_CLASS_AFTER_VINTAGE);
  const yr = n.match(TRP_VINTAGE);
  const vintage = yr ? yr[1] : (TRP_BALANCED.test(n) ? "balanced" : null);
  if (!vintage) return null;
  /* A NAME STATING TWO VINTAGES NAMES NEITHER — the refusal Vanguard's arm has
   * carried since the weld census, now mirrored here because the hazard is the
   * same and the arm never had it. Found by a seeded draw over the band rows,
   * not by reading: `T. Rowe Price Retire 2025 Trust Income Fund`,
   * `Retirement 2020 Trust Income - E`, 5 rows / 4 menus / 12,473 readers,
   * each naming a dated vintage AND an income/balanced one.
   *
   * It would not have shown up in the FEE, which is why no fee check could
   * catch it: every T. Rowe Retirement class band is 0.26–0.38% whatever the
   * vintage. The RETURN is where it bites — 2020 reads 5.39–5.48% and Balanced
   * 4.18–4.3% — so the row would have published a plausible return belonging
   * to the other product. *A witness that a row is damaged is not a witness to
   * which side the damage is on*, so neither vintage is chosen. */
  if (yr && /\bincome\b|\bbalanced\b/i.test(n)) return null;
  const seg = line ? `retirement-${line[0]}` : "retirement";
  const tail = vintage === "balanced" ? "balanced" : vintage;
  /* THE FAMILY IS RETURNED EVEN WHEN NO CLASS IS STATED, and the `!cls` refusal
   * that used to sit above the vintage now lives in `vehicleKeyFor` as
   * `parts.key`. The class key this produces is byte-identical to what the old
   * function returned — asserted over every name in the store, not assumed —
   * and the family is what a classless trust row needs for its fee BAND. */
  const family = `t-rowe-price::${seg}-${tail}`;
  return { family, classStated: !!cls, key: cls ? `${family}-trust-class-${cls[1].toLowerCase()}` : null };
}

// eslint-disable-next-line no-unused-vars
function vanguardVehicleParts(n, house) {
  if (!VG_TRUST_FAMILY.test(house)) return null;
  if (!VG_TRUST_TARGET.test(n)) return null;
  if (VG_TRUST_UNPRICED.test(n)) return null;
  if (VG_TRUST_OTHER_PRODUCT.test(n)) return null;
  /* the explicit `Trust <class>` statement wins; the tail form is the fallback
   * for names that omit the word, exactly as TRP_CLASS_TAIL backs TRP_CLASS */
  const cls = n.match(VG_TRUST_CLASS) || n.match(VG_TRUST_CLASS_TAIL);
  const slug = cls ? VG_CLASS_SLUG[cls[1].toLowerCase()] : null;
  const yr = n.match(VG_TRUST_VINTAGE);
  const vintage = yr ? yr[1] : (VG_TRUST_INCOME.test(n) ? "income" : null);
  if (!vintage) return null;
  /* INCOME AND GROWTH IS ITS OWN FAMILY, AND EVERYTHING SHORT OF ADJACENCY IS
   * STILL REFUSED — see VG_TRUST_INCOME_GROWTH above for why the loose token
   * may refuse and only the adjacent one may assign. */
  let incomeGrowth = false;
  if (vintage === "income" && VG_TRUST_GROWTH.test(n)) {
    if (!VG_TRUST_INCOME_GROWTH.test(n)) return null;
    incomeGrowth = true;
  }
  /* A NAME STATING TWO VINTAGES NAMES NEITHER. A seeded draw turned up
   * "Vanguard Target Retirement 2025 Income Trust II Fund", published as the
   * 2025 trust (YTD 5.24) when it could as easily be the Income trust (YTD
   * 3.21). Reading the whole class showed what they are: WELDS. "Income Trust
   * Plus Vanguard Target Retirement 2020" and "Target Retirement 2060 Trust II
   * Vanguard Target Retirement In…" are two adjacent menu rows glued together
   * by the parser, so the row's VALUE belongs to one of them and we cannot say
   * which. *A witness that a row is damaged is not a witness to which side the
   * damage is on.* A legitimate name states exactly one vintage — a year or
   * Income, never both — so requiring that costs nothing real and refuses 35
   * rows that were each a coin flip. */
  if (yr && VG_TRUST_TWO_VINTAGE.test(n)) return null;
  /* `classStated` is TRUE whenever a class TOKEN matched, even if it mapped to
   * no slug — a name that states its class and states one we cannot read is a
   * blank cell, never a band. The band is for names that state NO class. */
  const family = `vanguard::target-retirement-${incomeGrowth ? "income-and-growth" : vintage}`;
  return { family, classStated: !!cls, key: slug ? `${family}-trust-${slug}` : null };
}

/* ---- VANGUARD'S INSTITUTIONAL INDEX TRUSTS -------------------------------
 * A SECOND VANGUARD PRODUCT LINE, AND A DIFFERENT MECHANISM FROM THE TARGET
 * TRUSTS ABOVE — 2026-11-18. Vanguard publishes a dated fee and a return per
 * named UNIT CLASS for six index collective trusts (500, Total Stock Market,
 * Extended Market, Total Bond Market, Total International Stock Market,
 * Developed Markets); 22 of those classes were sourced on 2026-11-17 and
 * reached 0 published rows, because `vanguardVehicleParts` answers only for a
 * target-date vintage and these have none.
 *
 * THE UNIT TOKEN IS WHAT SETTLES THE VEHICLE, and that is why this arm does not
 * carry the "the name says Trust, or the filer's own TYPE cell does" conjunct
 * that T. Rowe's and Schwab's arms need. Theirs read a BARE TRAILING LETTER,
 * which a registered mutual fund also uses for its share classes — `Class A` is
 * the reason that guard exists. `Unit A`..`Unit D` is not a mutual-fund share
 * class at all: Vanguard's registered classes are Investor, Admiral,
 * Institutional, Institutional Plus and ETF, and its CITs are the only Vanguard
 * products sold in numbered UNIT classes. So the class token here IS the
 * vehicle statement. It matters, because 2 of the live shapes state neither a
 * trust word nor a type — `Vanguard Institutional 500 Index Unit D`, type blank
 * — and those two rows publish VFIAX's pattern-estimated 0.03 today.
 *
 * `app.js` applies its own `typeContradictsTrust` guard on top, so a row whose
 * filer typed it `Mutual fund` still publishes nothing from here.
 *
 * THE SIX LINES MUST BE MUTUALLY EXCLUSIVE OR THIS LAUNDERS ONE INDEX'S PRICE
 * ONTO ANOTHER, and three of the six names are proper substrings of each other
 * in token terms: "Total International STOCK MARKET" contains the Total Stock
 * Market line's tokens, and "Extended MARKET" contains Total Bond MARKET's. So
 * the list is ORDERED most-specific first and the two that need a conjunction
 * get one. The YTDs are 9.42 / 9.56 / 8.73 / -1.41 / 8.02 / 10.16 — a bond
 * trust priced as an equity trust is not a rounding error.
 *
 * AND THE BARE `BOND INDEX` IS REFUSED BY CONSTRUCTION, which costs 3 rows /
 * 24,127 readers / $125.0M (`VANGUARD BOND INDEX UNIT D`). Only the TOTAL bond
 * trust is sourced, and Vanguard's institutional bond CIT shelf is not one
 * product — requiring the `total` token is what keeps a short-term or
 * inflation-protected bond trust from taking Total Bond's fee. A named gap
 * rather than a guess. */
const VG_IDX_UNIT_CLASS = /\bunits?\s*(?:class\s*)?([a-d])\b/i;
/* every live spelling states one of these two; requiring it stops a
 * non-index Vanguard trust that happens to carry a unit class from being
 * priced off an index trust's sheet */
const VG_IDX_INDEX_WORD = /\bindex\b|\bidx\b/i;
const VG_IDX_LINE = [
  ["developed-markets-index", /\bdeveloped\b/i],
  ["institutional-total-international-stock-market-index", /\binternational\b|\bintl\b|\bint'l\b|\bintrntl\b/i],
  ["institutional-total-bond-market-index", /^(?=.*\bbonds?\b)(?=.*\b(?:total|ttl|tot)\b)/i],
  ["institutional-extended-market-index", /\bextended\b|\bextnd\b|\bextd\b|\bext\b/i],
  ["institutional-500-index", /\b500\b/],
  ["institutional-total-stock-market-index", /^(?=.*\b(?:stock|stk)\b)(?=.*\b(?:total|ttl|tot)\b)/i],
];
// eslint-disable-next-line no-unused-vars
/* A BARE TRAILING UNIT LETTER, read only where the FILER'S OWN TYPE CELL says
 * the vehicle is pooled (2026-12-16). Lennar's 4i files `VANG INST 500 IDX D`
 * and `VG IS EXT MKT IDX D` under "Collective Trusts", and its Schedule D names
 * the same strings as CCTs — the `Unit` word is simply abbreviated away, so
 * the sourced Unit D figures sat unread beside a dash. Gated on the type cell
 * for the reason the T. Rowe arm is: a bare letter on a row typed as a mutual
 * fund is a share-class question, not a unit class. */
/* Three refusals, each READ off the 72 distinct names the bare letter newly
 * reached: a LOWERCASE letter is a footnote marker (`Vanguard 500 Index Fund
 * Adm a`, `…Ret Opt a`, `…VIF Total Bond Market Index Portfolio a`), an
 * insurer's SEPARATE ACCOUNT wraps some other vehicle and is not the trust,
 * and a REGISTERED share-class word (`Institutional Plus Shares B`) says the
 * row is a mutual fund whatever the type cell says. */
const VG_IDX_CLASS_TAIL = /\s([A-D])\s*$/;
const VG_IDX_TAIL_TYPE_REFUSED = /separate account/i;
const VG_IDX_TAIL_NAME_REFUSED = /\b(?:shares|plus|admiral|adm|investor|inv|etf|portfolio|ret opt)\b/i;
function vanguardIndexVehicleParts(n, house, type) {
  if (!VG_TRUST_FAMILY.test(house)) return null;
  const t = String(type || "");
  const cls = n.match(VG_IDX_UNIT_CLASS)
    || (VEHICLE_TYPE_IS_TRUST.test(t) && !VG_IDX_TAIL_TYPE_REFUSED.test(t)
        && !VG_IDX_TAIL_NAME_REFUSED.test(n) ? n.match(VG_IDX_CLASS_TAIL) : null);
  if (!cls) return null;                       /* only a STATED unit class */
  if (!VG_IDX_INDEX_WORD.test(n)) return null;
  const line = VG_IDX_LINE.find(([, re]) => re.test(n));
  if (!line) return null;
  /* NO FAMILY IS RETURNED. `vehicleFamilyOfKey` cannot parse a `-trust-unit-x`
   * key into a family, so `gen-fund-facts-asset.mjs` builds no band for these
   * lines, and a family this arm invented would ask the page for a range that
   * does not exist. A classless index-trust row keeps its blank, which is the
   * honest answer while only four of the unit classes are sourced. */
  return { family: null, classStated: true,
    key: `vanguard::${line[0]}-trust-unit-${cls[1].toLowerCase()}` };
}

/* VANGUARD RETIREMENT SAVINGS TRUST — the stable value CIT (2026-12-16).
 * Vanguard's workplace fund list publishes a dated NET ratio for each class
 * (II 0.23, III 0.28, IV 0.33, V 0.38, VIII 0.53, B-F 0.22-0.25, base 0.43), so
 * the class a filing states IS the plan's price. 804 served rows / 3.63M
 * readers named it with a blank fee. Read only a STATED class: a bare
 * `Retirement Savings Trust` is refused rather than mapped to the base class,
 * because filers drop the numeral and the base class is the dearest one.
 * Every spelling in the regex is live: `Ret Sav Tr III`, `RET SAVINGS TR IV`,
 * `Trst III`, and the OCR misread `Trust Ill`. A trailing `(i)` is a footnote,
 * which is why the class must END at a boundary rather than run on. Letter
 * classes must be UPPERCASE, like the index arm's bare letter. */
const VG_RST = /\b(?:retirement|ret)\.?\s+(?:savings|sav)\.?\s+(?:trust|trst|tr)\.?\s+(viii|iii|ill|ii|iv|v|[b-f])(?=$|[\s(,])/i;
const VG_RST_TYPE_REFUSED = /separate account|mutual fund|insurance|annuity/i;
// eslint-disable-next-line no-unused-vars
function vanguardRstVehicleParts(n, house, type) {
  if (!VG_TRUST_FAMILY.test(house)) return null;
  if (VG_RST_TYPE_REFUSED.test(String(type || ""))) return null;
  /* `Vanguard Target Retirement Savings Trust III` is read as ambiguous, not
   * fixed: no such product exists, and a damaged Target Retirement name is as
   * likely as a damaged Retirement Savings one */
  if (/\btarget\b|\btgt\b/i.test(n)) return null;
  const m = n.match(VG_RST);
  if (!m) return null;
  let c = m[1];
  if (c.length === 1 && !/^[B-F]$/.test(c)) return null;   /* lowercase = footnote */
  c = c.toLowerCase() === "ill" ? "iii" : c.toLowerCase();
  return { family: null, classStated: true, key: `vanguard::retirement-savings-trust-${c}` };
}

/* GREAT GRAY TRUST COMPANY — its own collective
 * trusts, priced per class on Great Gray's fact sheets (2026-12-16). Three
 * lines, each published with ONE class: Great Gray Trust American Funds <yr>
 * Fund Class I, RetirePilot American Funds <yr> Fund Class R1, and Great Gray
 * Trust T. Rowe Price Retirement Date <yr> Trust Class R1.
 * NOT the same vehicles as the funds they hold: a Great Gray trust wraps an
 * American Funds or T. Rowe portfolio and adds its own trustee fee, so its
 * figure may only reach a row whose name or issuer names Great Gray (or the
 * RetirePilot brand), and only where the filing STATES the class. Great Gray's
 * sibling lines — MyGuide, MyCompass, RetirementTrack, the Blend and Capital
 * Group lines — are refused by name, because several carry the same vintage
 * and the same class letters. */
/* `Wilmington Trust American Fds 2045 CL I` is refused: Great Gray was
 * formerly Wilmington Trust's retirement business, but no Great Gray sheet
 * states that this fund was renamed, and a rename is a fact to be sourced */
const GG_HOUSE = /great\s*gr[ae]y|\bret(?:ire)?\s*pilot\b/i;
const GG_PILOT = /\bret(?:ire)?\s*pilot\b/i;
const GG_AF = /\bam(?:er|eri|erican)?\.?\s+f(?:un)?ds\b/i;
const GG_TRP = /\bt\.?\s*rowe\b|\btrp\b/i;
const GG_SIBLING = /myguide|mycompass|my\s*way|retirement\s*track|\bblend\b|hybrid|journey|capital\s*group|\bcptl\b|\bcap\s+group|\bincome\b|\bmod(?:erate)?\b|\bagg(?:ressive)?\b|\bcons(?:ervative)?\b|\bidx\b|\bindex\b/i;
const GG_TYPE_REFUSED = /mutual fund|separate account|\betf\b|insurance|annuity/i;
const GG_YEAR = /\b(20(?:0[5-9]|[1-6]\d|70))\b/;
const GG_CLASS_I = /(?:\bclass|\bcl\.?|\bfund)?\s+I\s*$/;            /* uppercase, final, not II */
const GG_CLASS_R1 = /\b(?:class|cl|ci|fee\s+class)?\.?\s*R-?1\b/i;
// eslint-disable-next-line no-unused-vars
function greatGrayVehicleParts(n, iss, type) {
  const hay = `${iss || ""} ${n}`;
  if (!GG_HOUSE.test(hay)) return null;
  if (GG_TYPE_REFUSED.test(String(type || ""))) return null;
  if (GG_SIBLING.test(n)) return null;
  const y = (n.match(GG_YEAR) || [])[1];
  if (!y || y % 5) return null;
  if (GG_PILOT.test(n)) {
    if (!GG_AF.test(n) || !GG_CLASS_R1.test(n)) return null;
    return { family: null, classStated: true, key: `great-gray::retirepilot-american-funds-${y}-r1` };
  }
  if (GG_AF.test(n)) {
    if (!GG_CLASS_I.test(n.trim())) return null;
    return { family: null, classStated: true, key: `great-gray::trust-american-funds-${y}-i` };
  }
  if (GG_TRP.test(n)) {
    /* the house must be in the NAME here: an issuer column reading Great Gray
     * beside `T. Rowe Price Retirement 2035 Trust A` is T. Rowe's own trust */
    if (!/great\s*gr[ae]y/i.test(n) || !GG_CLASS_R1.test(n)) return null;
    return { family: null, classStated: true, key: `great-gray::trp-retirement-date-${y}-r1` };
  }
  return null;
}

/* ONE DEFINITION OF THE FAMILY RELATION, called by both sides. The resolver
 * derives a family from a filed NAME; the asset generator has to group
 * PUBLISHED CLASS KEYS by family to build each band. Those are the same
 * relation, and this project has already paid for implementing one relation
 * twice: `tkExact`/`tkComparable` re-implement `lookupTicker` instead of
 * calling it and went blind twice when an arm moved, because *nothing executes
 * a comment asserting equivalence*. So the generator loads this file and calls
 * this function rather than doing its own string surgery on the key. */
function vehicleFamilyOfKey(key) {
  const m = String(key || "").match(/^(.*?)-trust(?:-class)?-[a-z0-9]+$/);
  return m ? m[1] : null;
}

/* THE NAME MUST SAY TRUST, and this is the narrowest of the three conditions a
 * band could have used — chosen because it is the only one that settles WHICH
 * VEHICLE the row is without a judgement call.
 *
 * Measured over the classless trust-typed population (26,027 rows):
 *   name carries a trust word   5,309 rows / 4,402,080 readers  <- banded
 *   name ends "Fund"            7,263 rows / 2,427,744 readers  <- refused
 *   name states neither        13,455 rows / 6,649,948 readers  <- refused
 *
 * `Vanguard Target Retirement 2050 Fund` is the EXACT registered name of the
 * mutual fund VFIFX, on a row whose type cell says collective trust. One of
 * those two statements is wrong and nothing here says which, so putting the
 * TRUST's fee band on it would launder one vehicle's price onto another — the
 * same error, in the opposite direction, as putting a mutual fund's fee on a
 * trust row. The "neither" group is the same question with weaker evidence on
 * both sides. Both stay blank until the vehicle is settled. */
const VEHICLE_NAME_SAYS_TRUST = /\btrusts?\b|\bcit\b|\bcollective\b|\bnon-?lend/i;
/* AND THE WITNESS MUST BE THE VEHICLE, NOT THE TRUSTEE. The test above is
 * satisfied by "Empower Trust Company, LLC", "Charles Schwab Trust Bank",
 * "Fidelity Management Trust Company" and "Vanguard Fiduciary Trust Company" —
 * the CUSTODIAN's corporate name, which says nothing about which vehicle the
 * row is. Measured: 156 rows / 24 menus / 33,639 readers reach the band this
 * way, and almost every one names its vehicle as a FUND:
 *
 *   Vanguard Fiduciary Trust Company Vanguard Target Retirement 2045 Fund
 *   Fidelity Management Trust Company Vanguard Target Retirement 2030 Fund
 *   T. Rowe Price Trust Company Retirement 2035 Fund
 *   Empower Trust Company, LLC VANGUARD TARGET RETIREMENT 2040 INV
 *
 * So they are the very rows the band refuses — a name whose vehicle word is
 * "Fund" — arriving through a name inside a name. The last of them states
 * `INV`, an Investor share class, which belongs to the mutual fund and is not
 * a trust unit class at all. *A classifier keyed on a name inside a name
 * measures the name, not the vehicle*, met again.
 *
 * The phrase is STRIPPED before the question is asked, rather than used as a
 * refusal, because a row can legitimately name both: "Vanguard Fiduciary Trust
 * Company Vanguard Target Retirement 2045 Trust II" is the trustee AND the
 * vehicle, and refusing on the trustee would cost it. Only used with
 * `.replace()`; `.test()` on a /g regex is stateful and would answer
 * differently on alternate calls. */
const VEHICLE_CUSTODIAN_PHRASE =
  /\btrust\s+(?:company|co\.?|bank|bank\s*,?\s*n\.?a\.?|services|svcs)\b|\bbank\s+(?:&|and)\s+trust\b|\bfiduciary\s+tr(?:ust)?\.?\s*(?:co\.?|company)?\b|\btrust\s*,?\s*n\.?a\.?\b/gi;

/* ---- SCHWAB ---------------------------------------------------------------
 * Schwab publishes a month-end workbook stating an expense ratio AND a full
 * 1/3/5/10-year annualised return per NAMED UNIT CLASS for three CIT families:
 * SMRT (Managed Retirement), SIRT (Indexed Retirement) and ITF (Institutional).
 * `docs/sources/` carries the owner-supplied copy and `docs/sources/README.md`
 * says why it is not fetched live — the site answers 403 to this client.
 *
 * ONLY SIRT AND SMRT ARE RESOLVED, and that is a measurement rather than
 * laziness. ITF's five funds appear in the store once, as `SCHWAB INST LCP VAL
 * TRUST CL I` (83,961 readers), and `CL I` is not one of ITF's three published
 * class names — they are `Retirement`, `Institutional` and `Select`. Mapping
 * `I` onto `Institutional` is a guess, so that row resolves nothing and keeps
 * its blank. An ITF arm waits for a filed name that states a class ITF has.
 *
 * THE LOOK-ALIKES ARE THE WHOLE DESIGN PROBLEM, and all three are in the store:
 *   SCHWAB TARGET 2045                 typed `Mutual fund`      the registered fund
 *   SCHWAB CAPITAL TRUST TARGET 2045   typed `Exchange-traded`  the registered fund
 *   Charles Schwab Trust Bank | Schwab Bank Savings             a bank deposit
 * The first two are the same house's REGISTERED products at different prices,
 * so pricing them from this workbook would put one vehicle's price on another.
 * They are refused BY CONSTRUCTION rather than by a deny-list: the family word
 * must be present (`Idx`/`Indexed`/`SIRT`, or `Managed`/`SMRT`), and neither
 * `TARGET 2045` nor `CAPITAL TRUST TARGET 2045` carries one. The trust
 * requirement is then the same shape as T. Rowe's — the NAME says trust, or
 * the FILER'S OWN TYPE CELL does. */
const SCHWAB_HOUSE = /\bschwab\b/i;
/* `Idx` is how the largest filed cohort writes it — `Schwab Idx Ret Trust 2030 I`,
 * 122,833 readers per vintage across twelve vintages. */
/* `Mng` and `Mngd` are how two live SMRT Income cohorts spell Managed —
 * `Schwab Mng Ret Income III`, `Schwab Mngd Ret Trust Income Cl IV`, 12,931
 * readers — and they resolved nothing while the figure sat in the workbook.
 * Safe only because `SCHWAB_NOT_OURS` above now refuses another house's name
 * on its own: the neutering measurement showed this exact widening would
 * otherwise have let a Vanguard row through. */
const SCHWAB_LINE = [["sirt", /\bsirt\b|\bidx\b|\bindex(?:ed)?\b/i],
                     ["smrt", /\bsmrt\b|\bmanaged\b|\bmngd?\b/i]];
const SCHWAB_FAMILY = /\bretire(?:ment)?\b|\bret\b/i;
const SCHWAB_VINTAGE = /\b(20(?:0[05]|[1-6][05]|70))\b/;
const SCHWAB_INCOME = /\bincome\b|\binc\b/i;
/* ALTERNATION IS FIRST-MATCH, so the longer roman numerals precede the shorter
 * ones or `IV` is read as `I`. End-anchored, because a designator floating
 * mid-name is not a class statement — the same anchor the other two arms need. */
const SCHWAB_CLASS = /\b(?:unit\s+)?(?:class|cl)?\.?\s*(iii|iv|vi|ii|v|i|[1-6])\s*$/i;
const SCHWAB_CLASS_SLUG = { i: "i", ii: "ii", iii: "iii", iv: "iv", v: "v", vi: "vi",
  1: "i", 2: "ii", 3: "iii", 4: "iv", 5: "v", 6: "vi" };
/* SCHWAB IN THE ISSUER CELL MEANS SCHWAB IS THE CUSTODIAN, NOT THE MANAGER —
 * and this arm would have been unsafe without saying so. `SCHWAB_HOUSE` is
 * tested against issuer-plus-name like the other arms, but `Charles Schwab
 * Trust Bank` is a recordkeeper for plans holding EVERY house's funds, so the
 * house test alone admits them. Found by neutering each guard over all 6,672
 * distinct Schwab (name, issuer, type) triples in the store: removing the line
 * word resolved `VGD TARGET RET INCOME GROWTH I` — a VANGUARD fund — to
 * `schwab::sirt-income-trust-class-i`.
 *
 * Today the line word blocks it, which is the state this record calls
 * incidental rather than designed: *a case protected by two conditions cannot
 * fail for either*, and the moment the line word is widened (it is, below, for
 * `Mng`) the Vanguard row becomes reachable. So the refusal is explicit and
 * keyed on the NAME naming someone else's house. Same shape as T. Rowe's
 * `TRP_VEH_NOT`, which refuses Great Gray's vehicle for the same reason. */
const SCHWAB_NOT_OURS =
  /vanguard|\bvgd\b|t\.?\s*rowe|\btrp\b|fidelity|blackrock|\bishares\b|state\s*street|\bssga\b|american\s*funds|capital\s*group|great\s*gray|\bggt\b|principal|invesco|\bsei\b|putnam|\bpimco\b|nuveen|\btiaa\b|j\.?p\.?\s*morgan|jpmorgan/i;
function schwabVehicleParts(n, house, type) {
  if (!SCHWAB_HOUSE.test(house)) return null;
  if (SCHWAB_NOT_OURS.test(n)) return null;
  const line = SCHWAB_LINE.find(([, re]) => re.test(n));
  if (!line) return null;
  if (!SCHWAB_FAMILY.test(n)) return null;
  if (!TRP_TRUST_WORD.test(n) && !VEHICLE_TYPE_IS_TRUST.test(String(type || ""))) return null;
  const yr = n.match(SCHWAB_VINTAGE);
  const vintage = yr ? yr[1] : (SCHWAB_INCOME.test(n) ? "income" : null);
  if (!vintage) return null;
  /* a name stating two vintages names neither — the refusal both other arms
   * carry, and it costs nothing to carry it here before a weld arrives */
  if (yr && SCHWAB_INCOME.test(n)) return null;
  const family = `schwab::${line[0]}-${vintage}`;
  const cls = n.match(SCHWAB_CLASS);
  const slug = cls ? SCHWAB_CLASS_SLUG[cls[1].toLowerCase()] : null;
  return { family, classStated: !!cls, key: slug ? `${family}-trust-class-${slug}` : null };
}

/* NORTHERN TRUST'S COLLECTIVE INDEX FUNDS — the THIRD index-CIT house measured
 * to publish per-class fees on its own site, against two that do not (State
 * Street and BlackRock both circulate their per-class sheets through
 * recordkeepers, and every recordkeeper host tried refused this client).
 * `ntam.northerntrust.com` answers 200 and its core-index-dc-funds page links 44
 * per-class fact sheets, each stating a `Total Fees and Expenses` line — the
 * expense-ratio equivalent, exactly as T. Rowe's footnoted Trustee Fee is.
 *
 * THE VEHICLE WITNESS IS NOT THE HOUSE NAME, and here that distinction is
 * load-bearing rather than decorative. `VEHICLE_NAME_SAYS_TRUST` is satisfied by
 * the word `Trust` inside `Northern Trust` itself, and
 * `VEHICLE_CUSTODIAN_PHRASE` strips only `trust company|co|bank`, so every row
 * of this family passes the band's gate on the HOUSE's name while saying nothing
 * about which vehicle it is. So this arm requires its own witness: the filed
 * TYPE is a trust, or the NAME carries a collective/lending word. Leaning on
 * that accidental pass would price a Northern Trust MUTUAL fund off a collective
 * trust's sheet — the laundering two earlier runs correctly refused.
 *
 * THE TIER IN THE FILED NAME IS THE UNIT CLASS, and only NUMERIC tiers are
 * published. Measured over the store: tier CT appears on 192 rows, J on 11, H on
 * 2 and C on 5, and NO sheet exists for any of them — so those rows state a
 * class we cannot price and are REFUSED with `classStated: true, key: null`,
 * the shape T. Rowe's Hybrid line already uses. 182 rows / 586,573 readers keep
 * a blank on that account. A band would be the wrong answer there: the filing
 * pins a class, and a range over the classes it is NOT is not information. */
/* THE HOUSE TOKEN INCLUDES A BARE `NT`, and that widening was measured before it
 * was made rather than after. Requiring `NT Col…` missed every filed spelling
 * that abbreviates the product without the word Collective — `NT AGG BOND INDEX
 * FUND NL T4`, `NT ACWI EX US IMI FD DC NL TIER 4`, `NT CIT S&P 500 INDEX DC
 * NL T4` — and three of the test's own must-resolve cases failed on it.
 *
 * The widening newly reaches 91 distinct names that also carry a vehicle witness
 * AND one of the sheet lines, and ALL 91 WERE READ: every one is a Northern
 * Trust collective index fund, two of them rescued from a misspelt house cell
 * (`Nothern Trust`, `Northem Trust`) that no `northern trust` pattern can match.
 * A bare two-letter token is safe here only because it is one conjunct of three
 * — house AND vehicle witness AND a published index line — and that is the
 * reason it is stated as a conjunction rather than widened alone. */
const NT_HOUSE = /\bnorthern\s+trust\b|\bnt\s+col(?:l|lv|lective|tv)?\b|\bmfb\s+nt\b|\bnt\b/i;
/* AND THE ONE NAME IN THOSE 91 THAT MUST NOT RESOLVE, found by reading them:
 *   INVESTMENT OPTION | FIAM Core Plus Commingled Pool Class I 1NTBIT4
 *   NT Agg Bond Index Fund NL T
 * a parser weld of a Fidelity commingled pool and a Northern Trust bond trust.
 * It names two houses' vehicles, so it names neither, and pricing it off either
 * sheet puts one manager's fee on another's product. Same refusal the RealPath
 * arm carries for the same reason; `\bnt\b` is what made this row reachable, so
 * the veto ships WITH the widening rather than after it. */
const NT_OTHER_HOUSE = /\bfiam\b|\bfidelity\b|\bvanguard\b|\bblackrock\b|\bstate\s+street\b|\bssga\b|\bt\.?\s*rowe\b|\bschwab\b|\bpimco\b|\bgalliard\b|\binvesco\b/i;
/* The vehicle witness, asked of the NAME. `nl` is deliberately absent: it is two
 * letters that collide with ordinary words, and the lending status is read
 * separately by NT_LEND_* where a false positive costs a wrong class rather than
 * a wrong vehicle. */
const NT_IS_TRUST_NAME = /\bcollective\b|\bcoltv\b|\bcol\b|\bnon-?lend\w*\b|\bnonlen\b|\blending\b/i;
const NT_TIER_ANY = /\btier\s*[-:(]?\s*([0-9a-z]{1,2})\b/i;
const NT_TIER_NUM = /\btier\s*[-:(]?\s*(\d)\b/i;
/* LENDING STATUS, AND THE TRAP THAT COST 35 ROWS AN EXACT FIGURE BEFORE IT WAS
 * MEASURED. The first version read `\blending\b` for the lending class, which
 * also matches the LENDING inside NON LENDING — so every ordinary non-lending
 * name tripped both tests, hit the weld refusal below, and was withheld. The
 * population was 35 rows across 29 spellings and READING them is what settled
 * it: not one was a weld. A count alone would have looked like a guard working.
 *
 * So the lending test carries a negative lookbehind, and the separator is
 * `[\s-]{0,4}` rather than one optional character on BOTH tests, because the
 * filings spell it `Non-Lending`, `Non- lending`, `Non lending`, `Non-lending-`
 * and `NON- LENDING`. Two of the 29 survived a one-character version — *a fix
 * for one phrasing of a class is not a fix for the class.* */
const NT_NONLEND = /\bnon[\s-]{0,4}lend\w*\b|\bnonlen\b|\bnl\b/i;
const NT_LEND = /(?<!\bnon[\s-]{0,4})\blending\b/i;
/* The index lines Northern Trust publishes a sheet for, each slug spelled as the
 * fact sheet's own filename spells it so a key is traceable to its source.
 * LONGEST-FIRST, because alternation is first-match and not longest-match: the
 * ACWI-ex-US *IMI* branch must be asked before the plain ACWI-ex-US one, or
 * every IMI row is priced off the non-IMI sheet.
 *
 * `All Country World Investable Market` WITHOUT an ex-US qualifier is
 * DELIBERATELY ABSENT. It is ACWI *including* the US — a different index from
 * ACWI ex-US IMI, which is the only one with a sheet — and mapping it would put
 * one index's price on another. One row / 209,633 readers keeps its blank for
 * that reason, and that is the correct trade. */
const NT_LINE = [
  /* THE IMI MARKER IS SPELLED TWO WAYS and one of them is not an abbreviation:
   * `NT Collective ACWI ExUS Investable Mkt Idx – Non Lending Tier 4` carries no
   * `IMI` token at all, and an IMI branch keyed only on that token handed the
   * row to the plain ACWI-ex-US sheet — a different index. */
  ["all-cntry-wrld-ex-us-imi",
    /\ball\s+country\s+world\b(?=.*\bex[\s-]*us\b)(?=.*\b(?:imi|investable\s+(?:market|mkt))\b)|\bacwi\s*ex[\s-]*us\b(?=.*\b(?:imi|investable\s+(?:market|mkt))\b)/i],
  ["acwi-ex-us", /\ball\s+country\s+world\b(?=.*\bex[\s-]*us\b)|\bacwi\s*ex[\s-]*us\b|\bacwi\s+ex\s+us\b|\bmsci\s+acwi\s+ex[\s-]*us\b/i],
  ["r1000-growth", /\brussell\s*1000\s*growth\b|\br1000\s*growth\b/i],
  ["r1000-value", /\brussell\s*1000\s*value\b|\br1000\s*value\b/i],
  ["r2000", /\brussell\s*2000\b|\br2000\b/i],
  /* THE CAP-SIZE SPELLINGS SHIP TOGETHER. `NT S&P MidCap 400 Index DC
   * Non-Lending Fund-Tier 3` puts a size word between the `S&P` and the index
   * number, which a `s&p\s*400` pattern cannot reach — and `S&P SmallCap 600
   * Index Fund` does the same to the 600. Adding one and not the other is the
   * failure mode this record names as worse than adding neither, so both are
   * here. The index NUMBER is still required: `Northern Mid Cap Index` with no
   * 400 is a Northern Funds MUTUAL fund and must not reach a trust's sheet. */
  ["sp400", /\bs\s*&?\s*p\s*400\b|\bsp\s*400\b|\bmid\s?cap\s*400\b/i],
  ["sp500", /\bs\s*&?\s*p\s*500\b|\bsp\s*500\b|\bs&p500\b/i],
  ["sp600", /\bs\s*&?\s*p\s*600\b|\bsp\s*600\b|\bsmall\s?cap\s*600\b/i],
  ["agg-bond", /\baggregate\s+bond\b|\bagg\s+bond\b/i],
  ["eafe", /\beafe\b/i],
  ["em", /\bemerging\s+market\w*\b/i],
  ["ext-equity-mkt", /\bextended\s+equity\s+(?:market|mkt)\b|\bext\s+eq\s+mkt\b|\bextended\s+equity\b/i],
  ["lt-govt-bond", /\blong-?\s?term\s+gov\w*\b/i],
  ["tips", /\btips\b|\binflation-?\s?protected\b/i],
];
// eslint-disable-next-line no-unused-vars
function northernTrustVehicleParts(n, house, type) {
  if (!NT_HOUSE.test(house)) return null;
  /* a name carrying another manager's vehicle names neither */
  if (NT_OTHER_HOUSE.test(n)) return null;
  /* the witness must be the VEHICLE, never the house's own `Trust` */
  if (!NT_IS_TRUST_NAME.test(n) && !VEHICLE_TYPE_IS_TRUST.test(String(type || ""))) return null;
  const line = NT_LINE.find(([, re]) => re.test(n));
  if (!line) return null;
  const family = `northern-trust::${line[0]}`;
  const anyTier = n.match(NT_TIER_ANY);
  if (!anyTier) return { family, classStated: false, key: null };
  const num = n.match(NT_TIER_NUM);
  /* a tier is stated but it is not one Northern Trust publishes (CT / J / H / C)
   * — the class is pinned and unpriceable, so withhold rather than range */
  if (!num) return { family, classStated: true, key: null };
  const nonlend = NT_NONLEND.test(n), lend = NT_LEND.test(n);
  /* A NAME CANNOT BE BOTH, and one that reads as both names neither — that shape
   * is a parser weld of two menu rows, not a class. Reads 0 rows on the store
   * today, by construction of the lookbehind above rather than by luck: it is
   * reachable only by a name carrying a second, independent `lending` not
   * preceded by `non`, which is exactly the weld it is here to refuse. */
  if (nonlend && lend) return { family, classStated: true, key: null };
  /* LENDING STATUS UNSTATED leaves the class only partly determined, so the
   * honest answer is the family RANGE and not a guessed class: 42 rows /
   * 387,653 readers. `classStated` is false here on purpose — it means "the
   * filing pins the class", and a tier without a lending status does not. */
  if (!nonlend && !lend) return { family, classStated: false, key: null };
  return { family, classStated: true,
    key: `${family}-trust-class-${nonlend ? "nl" : "l"}${num[1]}` };
}

/* A KEYED ANSWER WINS OVER A FAMILY-ONLY ONE, which is what preserves the old
 * fall-through EXACTLY. `vehicleKeyFor` used to read `if (trp) return trp` over
 * a KEY, so a T. Rowe name stating no class returned null and the Vanguard arm
 * still got its turn. Now the T. Rowe arm returns a truthy object in that case,
 * and a plain `||` would short-circuit it — silently changing the answer on a
 * name that mentions BOTH houses, which in this store means a parser weld.
 * Ordering on `key` keeps `vehicleKeyFor` byte-identical; asserted over all
 * 1.78M rows rather than argued. */
function vehicleParts(name, iss, type) {
  const n = String(name || "");
  const house = `${iss || ""} ${n}`;
  const trp = trowePriceVehicleParts(n, house, type);
  if (trp && trp.key) return trp;
  const vg = vanguardVehicleParts(n, house);
  if (vg && vg.key) return vg;
  /* Schwab is asked LAST and only for a keyed answer first, so adding it cannot
   * move an answer either of the older arms already gives — the ordering is the
   * safety argument, and `vehicleKeyFor` is asserted unchanged on every row of
   * the store that does not newly resolve. */
  const sch = schwabVehicleParts(n, house, type);
  if (sch && sch.key) return sch;
  /* The index-trust arm is asked LAST and answers a KEY or null — it never
   * returns a family-only object, so it has nothing to contribute to the
   * fallback below and is deliberately absent from it. Adding it there would be
   * a branch unreachable by construction, which this record rates worse than an
   * inert one. Asking it last also means it cannot move an answer any older arm
   * already gives. */
  const idx = vanguardIndexVehicleParts(n, house, type);
  if (idx && idx.key) return idx;
  /* key-or-null like the index arm, asked after every older arm so it cannot
   * move an answer one of them already gives */
  const rst = vanguardRstVehicleParts(n, house, type);
  if (rst && rst.key) return rst;
  /* Northern Trust is asked AFTER every older arm, keyed-answer-first like the
   * rest, so it cannot move an answer any of them already gives. Unlike the
   * Vanguard index arm it DOES return family-only objects — a band over its
   * sourced tiers is the designed answer for a name that states no tier — so it
   * must also join the fallback below, or `vehicleFamilyKeyFor` would never see
   * it and 1,465 rows / 2.98M readers would keep a blank the sourcing paid for.
   * It is placed LAST in that chain for the same reason it is asked last. */
  const nt = northernTrustVehicleParts(n, house, type);
  if (nt && nt.key) return nt;
  /* asked after every older keyed arm, key-or-null, so it moves no existing answer */
  const gg = greatGrayVehicleParts(n, iss, type);
  if (gg && gg.key) return gg;
  return trp || vg || sch || nt;
}

function vehicleKeyFor(name, iss, type) {
  const p = vehicleParts(name, iss, type);
  return p ? p.key : null;
}

/* The family whose BAND may be shown for this row, or null. A row that
 * resolves a class key never reaches here — the exact figure outranks a range
 * — and neither does one whose family is a deliberately withheld line, because
 * `trowePriceVehicleParts` refuses Hybrid before it builds a family at all. */
function vehicleFamilyKeyFor(name, iss, type) {
  const n = String(name || "");
  if (!VEHICLE_NAME_SAYS_TRUST.test(n.replace(VEHICLE_CUSTODIAN_PHRASE, " "))) return null;
  const p = vehicleParts(name, iss, type);
  if (!p || p.classStated || p.key) return null;
  return p.family;
}
