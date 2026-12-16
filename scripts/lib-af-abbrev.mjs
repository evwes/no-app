/* wampo — AN ABBREVIATED CAPITAL GROUP / AMERICAN FUNDS HOLDING, RESOLVED
 * AGAINST THE REGISTRY RATHER THAN AGAINST A GUESSED EXPANSION. 2026-10-11.
 *
 * THE DEFECT. Sandpiper Property Mgt (448 participants) publishes eight
 * `AMERFUNDS 20XX TARG DATERET R6` rows with no ticker and no fee — 65.6% of
 * its whole menu by value — while row 6 of the SAME menu,
 * `AMERICAN FUNDS 2055 TARGET R6`, resolves RFKTX. Same house, same product
 * family, same share class stated; the only thing that varies is how much of
 * the name the filer typed. Store-wide the control is stark: the house spelled
 * IN FULL resolves on 42.3% of its rows and the contracted spellings on 1.3%.
 *
 * WHY A VOCABULARY IS THE WRONG SHAPE, and this record has measured it twice.
 * Expanding `inv.` -> `Investment` gave 9 false positives of 21 rows, because
 * `2040 INV` is an INVESTOR share class; and a hand-written contraction table
 * is a list of the author's own guesses, which is how `AMER BALANCED`,
 * `TARG DATERET`, `NEW PERSP`, `Bond Fnd Amer` and `SMALLCAP WORLD` would each
 * need their own line and the next filer's spelling would need another.
 *
 * SO THE RELATION IS GENERAL AND THE REGISTRY SUPPLIES THE TARGET. One
 * predicate — can this filed token run ABBREVIATE that registered series
 * name? — asked against the Capital Group family and required to answer
 * EXACTLY ONE series. Nothing here knows that `TARG` means `Target`; it knows
 * that `targ` can abbreviate `target` and that `dateret` can abbreviate
 * `date retirement`, and the registry says which series exists.
 *
 * THE ABBREVIATION RELATION, stated exactly because it is the whole arm:
 * each FILED token consumes one or more CONSECUTIVE series words; its letters
 * must be a subsequence of their concatenation AND must include the FIRST
 * letter of every word it consumes. The first-letter obligation is what makes
 * it an abbreviation rather than a letter game: without it `balanced` would
 * "abbreviate" `funds global balanced` by skipping two words whole, and
 * `AMERFUNDS AMER BALANCED` would match `AMERICAN FUNDS GLOBAL BALANCED FUND`
 * as readily as `AMERICAN BALANCED FUND`. Measured: that condition alone is
 * what refuses the Global Balanced reading of the class's second-largest
 * family.
 *
 * THE HOUSE IS A LEADING RUN AND THAT ANCHOR IS THE DECOY GUARD. The filed
 * name must OPEN with a token run abbreviating `american funds` or
 * `capital group` — by the same relation, so `AMERFUNDS`, `AMERFDS`,
 * `AMER FUNDS`, `Amer Fds`, `Am Funds` and `AMF` all qualify without being
 * listed. `MyCompass Amer Fds 2035 Fd R` does NOT, because `mycompass` is
 * first: this file already records MyCompass American Funds as a WRAPPER lead,
 * CORRECT AS FILED (0 of 608), a platform's own product and not the mutual
 * fund, so asserting a registered symbol on it is the pooled-vehicle harm.
 * ~390 rows over twelve vintages are refused BY STRUCTURE rather than by a
 * blocklist, and pinned.
 *
 * THE FAMILY IS DERIVED FROM THE REGISTRY, NOT NAMED. A registrant belongs if
 * it registers a class called `Class R-2E`, `Class R-5E` or `Class 529-A` —
 * Capital Group's own distinctive share-class ladder. Measured over all 29,406
 * registry rows that is 39 registrants and every one of them is a Capital
 * Group trust by reading: AMCAP FUND, EUPAC FUND, GROWTH FUND OF AMERICA,
 * SMALLCAP WORLD FUND INC, NEW PERSPECTIVE FUND, WASHINGTON MUTUAL INVESTORS
 * FUND, CAPITAL INCOME BUILDER, INVESTMENT CO OF AMERICA and the twenty-odd
 * `AMERICAN FUNDS …` trusts. ZERO foreign houses. So a wrong answer from this
 * arm can only ever be the wrong Capital Group FUND — never another house's —
 * and `assertFamily` throws if that stops being true.
 *
 * THE SHARE CLASS MUST BE STATED AND IS READ OUT OF THE REGISTRY'S OWN
 * `className`. A trailing `R6` is matched against the series' registered class
 * keys, so `R6` -> `Class R-6` and `R4` -> `Class R-4` are the registry's
 * answer and not ours — which matters, because R-4 and R-6 are different
 * tickers and ~130 rows of this class state R-4. A row stating NO class is
 * REFUSED: the honest answer there is a comparable, and comparables are the
 * owner's call.
 *
 * ONLY ASSERTED ANSWERS, one unique series, one unique class.
 *
 * ---------------------------------------------------------------------------
 * WHY THE CALLER EXEMPTS THIS ARM FROM `registrantAttested`, AND WHY THAT IS
 * NOT A WEAKENING. That guard asks whether the REGISTRANT's distinctive
 * vocabulary appears in the FILED name, and it is asked of the filed spelling.
 * For a class DEFINED BY the filed spelling being an abbreviation it is
 * refuting the arm's own premise: `AMERFUNDS AMER BALANCED - R6` -> RLBGX is
 * refused because the registrant's single distinctive word is `american` and
 * the filer typed `AMER`. Measured over all 18,802 gained rows: it refuses
 * **1,557 rows / 456 keys**, and asking it instead of the HOUSE-REPAIRED
 * spelling rescues only 597 of them — **960 rows / 283 keys** stay refused
 * because the PRODUCT is contracted too (`Nw Prspctv`, `Cap Wld Bnd`). This is
 * the MEFS lesson in its general form, and there it is structural rather than
 * incidental.
 *
 * What replaces it is stronger and is computed against the REPAIRED reading:
 * the filing must STATE the house at the lead, the destination must be in the
 * registry-derived Capital Group family, the product must abbreviate exactly
 * ONE of that family's series, and the class must be one that series registers.
 * So a wrong answer from this arm can only ever be the wrong CAPITAL GROUP
 * fund — never another house's. Three measurements support it, all
 * whole-population rather than sampled:
 *   - 22 adversarial probes, every one abstaining: a foreign house welded in
 *     (`American Funds Vanguard 500 Index R6`, `AMERFDS BLACKROCK EQUITY INDEX
 *     R6`), a product too generic to pin (`AMERFUNDS GROWTH R6`, `AMERFUNDS
 *     2030 R6`), another house whose first word is `American` (`American
 *     Century Growth Fund R6`, `American Beacon Bond R6`), and both MyCompass
 *     orderings;
 *   - over ALL gained rows, `namesManager` names 16 distinct managers and
 *     every one is Capital Group's OWN series vocabulary (`new perspective`,
 *     `new world`, `eupac`, `amcap`, `smallcap`) or the structural phrase
 *     `mutual fund`. ZERO foreign houses;
 *   - all 56 leading house runs the relation accepts anywhere in the store
 *     were enumerated and READ, with 0 decoys — the `AMF` method, not the
 *     `tiaa` one.
 * A FOREIGN-HOUSE REFUSAL WAS CONSIDERED AND DELIBERATELY NOT WRITTEN: no
 * single-protection case for it exists, because a foreign token must itself be
 * absorbed by the series for the arm to fire at all, so the condition would be
 * UNREACHABLE BY CONSTRUCTION — worse than inert. The invariant is ASSERTED in
 * `scripts/af-abbrev-test.mjs` instead.
 */

/* ---------- tokens ---------- */
export const afToks = (s) =>
  String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

/* series words the filer may leave out entirely. `american`/`funds`/`capital`/
 * `group` are here because the SERIES name often repeats the house the filed
 * name already stated in its leading run — `American Funds 2055 Target Date
 * Retirement Fund` against a filed rest of `2055 TARG DATERET`. Skipping is a
 * PERMISSION, never an obligation, so `AMERICAN BALANCED FUND` can still be
 * matched by a filed `AMER BALANCED`. */
const BASE_SKIP = ["the", "of", "and", "inc", "incorporated", "fund", "funds", "series",
  "trust", "company", "co"];
const SKIP = new Set([...BASE_SKIP, "american", "capital", "group"]);

/* ---------- noise in the leftover run, tested BY THE SAME RELATION ----------
 * MY FIRST DRAFT LISTED THE SPELLINGS AND THE LIST COST 276 ROWS ON ITS FIRST
 * MEASUREMENT: it held `fd` and `fds` and not `fnd`, so
 * `American Funds NewPrsp R6 Fnd` abstained while `American Funds NewPrsp R6`
 * answered RNPGX. ***A count keyed on a vocabulary measures the vocabulary***,
 * met inside the very arm written to avoid a vocabulary — so the noise test is
 * the ABBREVIATION RELATION against a handful of vehicle words, which reaches
 * `fnd`, `fnds`, `fd`, `shs`, `cl` and the next filer's spelling alike.
 *
 * `the`, `of` and the bare `a` are LITERAL on purpose. `a` is also a real share
 * class, and letting a bare `A` tail be read as `Class A` would assert a retail
 * class's symbol — the relation would never drop it (`a` cannot abbreviate
 * `shares`, whose first letter is mandatory), so it is listed, and the arm
 * ABSTAINS on a row whose only designation is `A`. That is the conservative
 * direction and its cost is named rather than hidden. */
const NOISE_WORDS = ["fund", "funds", "shares", "share", "units", "unit", "class", "classes"];
const NOISE_LITERAL = new Set(["the", "of", "a", "an", "and"]);
function isNoiseTok(t) {
  if (NOISE_LITERAL.has(t)) return true;
  for (const w of NOISE_WORDS) if (absorbs(t, [w])) return true;
  return false;
}

/* ---------- can `t` abbreviate the concatenation of `words`? ----------
 * `t`'s letters must appear in order inside the concatenation, and every word's
 * FIRST character must be one of the matched positions. */
function absorbs(t, words) {
  const concat = words.join("");
  if (t.length > concat.length) return false;
  const mandatory = new Set();
  let off = 0;
  for (const w of words) { mandatory.add(off); off += w.length; }
  /* DP: can t[i..] match concat[j..] using every mandatory position >= j? */
  const memo = new Map();
  const go = (i, j) => {
    if (i === t.length) {
      for (const m of mandatory) if (m >= j) return false;
      return true;
    }
    if (j === concat.length) return false;
    const k = i * (concat.length + 1) + j;
    if (memo.has(k)) return memo.get(k);
    let ok = false;
    if (t[i] === concat[j]) ok = go(i + 1, j + 1);
    if (!ok && !mandatory.has(j)) ok = go(i, j + 1);   // skip a non-mandatory char
    memo.set(k, ok);
    return ok;
  };
  return go(0, 0);
}
export const __absorbs = absorbs;

/* ---------- can filed tokens T abbreviate series tokens S? ----------
 * Returns true only if every filed token is consumed and every series token is
 * either consumed or skippable. `maxWords` bounds how many series words one
 * filed token may weld (`DATERET` = date + retirement needs 2). */
export function abbreviates(T, S, maxWords = 3, skip = SKIP) {
  const memo = new Map();
  const go = (i, j) => {
    if (i === T.length) {
      for (let x = j; x < S.length; x++) if (!skip.has(S[x])) return false;
      return true;
    }
    if (j >= S.length) return false;
    const k = i * (S.length + 1) + j;
    if (memo.has(k)) return memo.get(k);
    let ok = false;
    if (skip.has(S[j])) ok = go(i, j + 1);             // leave this series word out
    for (let w = 1; !ok && w <= maxWords && j + w <= S.length; w++)
      if (absorbs(T[i], S.slice(j, j + w))) ok = go(i + 1, j + w);
    memo.set(k, ok);
    return ok;
  };
  return go(0, 0);
}
const NO_SKIP = new Set();

/* ---------- the VINTAGE may sit anywhere; nothing else may move ----------
 * 2026-10-16. `abbreviates` consumes series words IN ORDER, which is what stops
 * it treating a name as a bag of letters — and a target-date filer routinely
 * writes the year at the END where the registry puts it in the MIDDLE:
 * `American Funds Trgt Date Ret 2050 R6` against
 * `American Funds 2050 Target Date Retirement Fund`. So one token, and only
 * one, is allowed out of position: a four-digit year, which must appear EXACTLY
 * ONCE on each side and be THE SAME YEAR. The remainder must still abbreviate
 * in order, so this is not a permutation — it is the vintage lifted out of both
 * sides before the ordered match.
 *
 * THE RECORDED FRAMING OF THIS CLASS WAS HALF WRONG AND THE PROBE SAID SO
 * BEFORE A LINE WAS WRITTEN. It was filed as "blocked by the SINGULAR house
 * AND a reordered vintage": `houseRun` reads 2 for `American Fund` and for
 * `American Funds` alike, and the two spellings resolve IDENTICALLY, so the
 * singular house blocks nothing. The vintage's position blocks both.
 *
 * Why a year is the one token that may float, and nothing else: it is the most
 * discriminating token in the whole name — requiring it to be identical on both
 * sides keeps the match pinned to one vintage of one ladder — and a four-digit
 * year carries no letters, so it can never be the thing an abbreviation is
 * standing in for. Every hazard was probed and abstains: two vintages in one
 * name, no vintage, a vintage the registry does not carry, a foreign house with
 * a year welded on, and the 2010-2025 vintages the registry carries only as
 * `… Target Date Retirement INCOME Fund`, which still refuse because `income`
 * is left unconsumed. */
const VINTAGE = /^(?:19|20|21)\d{2}$/;
const lift = (toks) => {
  const v = toks.filter((t) => VINTAGE.test(t));
  return v.length === 1 ? { v: v[0], rest: toks.filter((t) => !VINTAGE.test(t)) } : null;
};
function abbreviatesVintageLifted(T, S, skip) {
  const a = lift(T), b = lift(S);
  if (!a || !b || a.v !== b.v) return false;
  return abbreviates(a.rest, b.rest, 3, skip);
}
export const __liftedMatch = abbreviatesVintageLifted;

/* ---------- the leading house run ----------
 * Returns how many leading filed tokens abbreviate `american funds` or
 * `capital group`, or 0.
 *
 * BOTH WORDS MUST BE COVERED, AND `NO_SKIP` IS WHY — MY FIRST DRAFT PASSED THE
 * SKIP SET IN AND `American Century Growth R6` WAS ACCEPTED WITH A HOUSE RUN OF
 * ONE. `funds` is in `SKIP` for the series side, so `american` alone satisfied
 * the phrase by skipping the second word whole, and the arm's whole house claim
 * — this filing says American FUNDS — collapsed to "this filing says American".
 * American Century, American Beacon, American Century Investments and
 * `Bank of America` are all other houses. The comment above this function
 * asserted the opposite of what the code did until a control printed it.
 *
 * AND THERE IS NO LETTER FLOOR ON THE RUN, WHICH IS A MEASUREMENT AND NOT AN
 * OVERSIGHT — I shipped a four-letter floor in the first draft on the reasoning
 * that `CG` is a code rather than an abbreviation, and then PRICED IT BY THE
 * OUTCOME instead of by the rows a predicate matches. A floor of 4 loses **684
 * rows** and every one was read: `AF AMER MUTUAL R6` (92), `AF BOND FD AMER R6`
 * (67), `AMF BOND FUND OF AMERICA R6` (62), `AMF INCOME FD OF AMERICA R6`,
 * `AFS Interm Bond Fund of America R6` — all unambiguously Capital Group. A
 * floor of 2 against a floor of 1 changes **0** rows, because a one-letter
 * token cannot satisfy the relation anyway, so any floor at or below 2 is
 * UNREACHABLE BY CONSTRUCTION and a condition unreachable by construction is
 * worse than an inert one. The single leading run the floor would have been
 * for, `CG LONG DUR CREDIT TRST (US) CL DB` — not a Capital Group mutual fund —
 * is refused by the SERIES MATCH on its own and never reaches an answer.
 * `af-abbrev-test.mjs` asserts that rather than leaving it to a comment. */
const HOUSE_PHRASES = [["american", "funds"], ["capital", "group"]];
function houseRunAsFiled(T, phrases) {
  for (let n = Math.min(3, T.length); n >= 1; n--) {
    const head = T.slice(0, n);
    for (const ph of phrases) if (abbreviates(head, ph, 2, NO_SKIP)) return n;
  }
  return 0;
}

/* ---------- THE LEADING HOUSE TOKEN MAY CARRY A TRAILING DIGIT RUN ----------
 * 2026-11-16. `JHCOCK3 DISCIPLINED VAL MCP R6` is John Hancock Funds III's
 * Disciplined Value Mid Cap Fund, Class R6 — JVMRX — and `houseRun` read 0 on
 * it. The relation is right and the TOKEN is not: `jhcock` abbreviates
 * `john hancock` by the relation above, and the `3` the filer welded on names
 * the TRUST (Funds III), not a word the house phrase contains. Measured:
 * stripping it takes `houseRun` from 0 to 1 and the row resolves.
 *
 * THREE NARROWINGS, AND EACH IS PRICED RATHER THAN ASSERTED:
 *
 *  - THE LEADING TOKEN ONLY. ***AND THE REASON I FIRST WROTE HERE WAS FALSE,
 *    which is worse than absent because it was an argument for the shape of
 *    the code.*** It read: "because a VINTAGE is never the house — stripping
 *    every token would destroy `AMERFUNDS 2035 TARG DATERET R6`." It would
 *    not. `houseRun` returns a token COUNT and `afAbbrevAsk` slices `rest` out
 *    of the ORIGINAL tokens, so nothing here can rewrite a vintage in position
 *    2 — the mutation that was supposed to prove this left every Capital Group
 *    verdict intact, which is how the claim was caught. What protects the
 *    vintage is that `houseRun` renames nothing, and the one case where the
 *    digits really are discarded is the leading token, because that token is
 *    CONSUMED as the house.
 *    So this narrowing is a SCOPE choice with a MEASURED COST, not a
 *    protection, and the cost is ONE ROW: over all 406,979 reader-visible
 *    blank keys, stripping every head token instead would additionally
 *    forgive `J HANCOCK3 DISCIPLINED VAL I` -> JVLIX (1 key / 1 row / 354
 *    readers) and nothing else, with 0 keys lost and 0 symbols changed.
 *    It is that small because the boundary is only REACHABLE where the
 *    leading token cannot satisfy a TWO-WORD phrase by itself: `AMERICAN`
 *    cannot cover the mandatory `f` of `american funds`, so the as-filed pass
 *    reads 0 there and the second token's digits matter — while `JOHN` DOES
 *    cover the `h` of `john hancock` (j-o-h-n spread over `johnhancock` at
 *    0,1,4,6), so every `JOHN HANCOCK3 …` already has a house run of 1 and
 *    this condition never sees it. `af-abbrev-test.mjs` pins the boundary in
 *    the direction it actually runs — the mutant ANSWERS where the shipped arm
 *    abstains — because a control pointed the other way reads as a clean
 *    no-difference, which is exactly what the false version produced.
 *  - TRAILING digits only, so a digit anywhere else in the token still has to
 *    be explained by the phrase.
 *  - AFTER the as-filed pass, so a token that already satisfies the relation
 *    is never rewritten. ***That ordering is a SCOPE LIMIT, NOT A GUARD, and
 *    it is labelled as one.*** A filed token carrying a digit can NEVER
 *    satisfy `absorbs` against a letters-only house phrase: every filed token
 *    in the head must consume at least one phrase word, and a digit has
 *    nothing in `johnhancock` / `americanfunds` / `vanguard` / `fidelity` to
 *    match. So the as-filed pass is unreachable-with-digits BY CONSTRUCTION,
 *    and *a condition unreachable by construction reads as a guard and is dead
 *    code* — hence a FALLBACK rather than an `if`, with the unreachability
 *    ASSERTED (`af-abbrev-test.mjs` INVARIANT (10), and again in the
 *    generator's own control block) instead of claimed here: a digits-only
 *    leading token strips to the empty string and is refused by the relation
 *    itself, which is why no non-empty guard is written either.
 *
 * AND THE DIGITS ARE DISCARDED, NOT RE-READ. `houseRun` returns a token COUNT
 * and every caller does `T.slice(h)`, so the whole leading token leaves with
 * the house. A filer who welds the VINTAGE onto the house — `AMERFUNDS2040
 * TARG DATERET R6` — therefore loses the year, and the product match then
 * fails for want of it: the arm ABSTAINS rather than picking a vintage, which
 * is the conservative direction and is pinned as a must-not-fire case. */
const LEAD_DIGITS = /\d+$/;
export function houseRun(T, phrases = HOUSE_PHRASES) {
  const n = houseRunAsFiled(T, phrases);
  if (n) return n;
  if (!T.length || !LEAD_DIGITS.test(T[0])) return 0;
  return houseRunAsFiled([T[0].replace(LEAD_DIGITS, ""), ...T.slice(1)], phrases);
}

/* ---------- the registry-derived family and its series index ---------- */
const FAMILY_CLASSES = new Set(["class r-2e", "class r-5e", "class 529-a"]);
const classKey = (cn) => String(cn || "").toLowerCase()
  .replace(/\b(class|shares|share)\b/g, " ").replace(/[^a-z0-9]+/g, "").trim();

/* ---------- A FAMILY IS A CONFIGURATION, NOT A SECOND COPY OF THE ARM -------
 * 2026-10-16. The Fidelity Freedom ladder has the identical defect — a filer
 * contracts the name and the page publishes no symbol — and the relation above
 * already accepts all four observed Fidelity spellings (`FID FDM IDX 2050`,
 * `FID FREEDOM 2050`, `FID FRDM IDX 2050`, spelled out) against the registered
 * series names. So nothing about the relation is Capital Group's; what is
 * Capital Group's is the registry marker that derives the family, the house
 * phrase the filing must open with, and the series words a filer may omit.
 * Those three are a config, and `buildAfIndex`/`assertAfFamily` stay as thin
 * wrappers so there is exactly ONE copy of each shipped predicate.
 *
 * ONE THING GENUINELY DIFFERS AND IT IS THE CLASS. Capital Group's class
 * designations are CODES that survive normalisation (`R6` -> `Class R-6`), so
 * the equality test reaches them. Fidelity's are WORDS, and filers contract
 * them: `IPR` for `Institutional Premium Class`, `PRM` and `PREMIE` for
 * `Premier Class`, `INSTP`, `INV`. `classKey("Institutional Premium Class")` is
 * `institutionalpremium` and a filed `IPR` can never equal it. So this family
 * opts into matching the class BY THE SAME RELATION, and the tokens stay
 * DISTINCT under it rather than needing a guard: `IPR` reaches Institutional
 * Premium and NOT Premier (the `p` of `premier` is a mandatory first letter the
 * `i` cannot match), `PRM` reaches Premier and not Institutional Premium, and
 * neither reaches `Premier II Class` because the `ii` is left unconsumed. The
 * conflation that would publish the wrong class as fact on ~6,000 rows is
 * absent by construction. Measured over all 70 registered Freedom series.
 *
 * AND THE RELATION IS REFUSED WHERE THE TOKEN IS ITSELF A REGISTERED
 * DESIGNATION. A bare `K` is `Class K`, and `absorbs("k", ["k6"])` is true, so
 * in the 14 `Fidelity Advisor Freedom` series — which register `Class K6` and no
 * `Class K` — the relation alone would read a filed `K` as K6 and publish a
 * different class's ticker as fact. The rule is not a blocklist: if the token
 * EQUALS a class key anywhere in the family then the filer stated that class,
 * and a series that does not register it must ABSTAIN rather than be offered the
 * nearest one. Equality still runs first, so the 4,988 `K` rows whose series
 * does register `Class K` are unaffected.
 *
 * THE PER-SERIES CLASS UNIQUENESS CONDITION IS INERT ON TODAY'S REGISTRY AND IS
 * KEPT ANYWAY, LABELLED. Over the whole live family, 0 tails derived from class
 * words match two classes of one series — the designations are far enough apart
 * that the relation separates them — so no real single-protection case exists.
 * It is retained because the inertness is a property of `sec-funds.json`, which
 * refreshes from the SEC, not a property of this code, which is the same reason
 * the sliced `pooledVehicleRow` call is kept and labelled rather than deleted.
 * `af-abbrev-test.mjs` carries a CONSTRUCTED series (`Premier Class` beside
 * `Premium Class`, both reachable by `prm`) so the condition is tested on the
 * nearest reachable shape rather than claiming to have a live one. */
/* CAPITAL GROUP'S SOURCED FORMER NAMES (2026-12-16). Same rule as the
 * Fidelity table below: an ENUMERATED map keyed on the whole registered series
 * name, one line per fund, each with the source. 2,032 filed rows name
 * `EuroPacific Growth Fund` (in some spelling) and every one fails the product
 * match, because the registry carries only the new name.
 *   EUPAC Fund — SEC EDGAR company record for CIK 0000719603
 *   (https://data.sec.gov/submissions/CIK0000719603.json): name "EUPAC FUND",
 *   formerNames [{ name: "EUROPACIFIC GROWTH FUND", from 1995-06-22,
 *   to 2025-05-01 }]. A single-series registrant, so the registrant's former
 *   name IS the series' former name.
 * NOT YET HERE, deliberately: the near-dated target-date funds now registered
 * as `… Target Date Retirement INCOME Fund`. Their registrant carries many
 * series, so its company record cannot speak for one fund; they wait for the
 * issuer's own 497 supplement. */
export const AF_SERIES_FORMER_NAMES = {
  "EUPAC Fund": "EuroPacific Growth Fund",
};
export const AF_FAMILY = {
  key: "af", label: "Capital Group", why: "af-abbrev",
  markers: FAMILY_CLASSES, house: HOUSE_PHRASES, skip: SKIP, classRelation: false,
  formerNames: AF_SERIES_FORMER_NAMES,
  band: [30, 55], nameTest: null,
  must: ["EUPAC FUND", "NEW PERSPECTIVE FUND", "AMERICAN BALANCED FUND",
    "SMALLCAP WORLD FUND INC", "American Funds Target Date Retirement Series"],
};
/* ---------- A SERIES' FORMER NAME, TAKEN FROM THE ISSUER'S OWN FILING -------
 * 2026-11-13. A filing dated BEFORE a fund is renamed states the OLD name, and
 * the registry carries only the NEW one, so the product match fails on a name
 * that is perfectly correct as filed. Measured on the live store: 283 plans /
 * 318,936 readers publish `Fidelity Freedom Index Income Fund Institutional
 * Premium Class` and its contractions with NO ticker, because the registry
 * registers that fund as `Fidelity Freedom Index RETIREMENT Fund` (FFGZX).
 *
 * ***A RENAME IS A FACT AND IS SOURCED, NEVER INFERRED.*** This record's rule,
 * and the reason this is an ENUMERATED map keyed on the WHOLE registered series
 * name rather than a token rule. A generic `Retirement -> Income` rewrite would
 * reach 13 series of this family, inventing `Fidelity Managed Income 2015 Fund`
 * and `Fidelity Sustainable Target Date Income Fund` — names no filing has ever
 * stated — and *a token added to a closed whole-string vocabulary multiplies
 * with every token already in it*. Each line below is one fund, with the
 * issuer's own 497 supplement and its effective date; the blast radius of an
 * entry is the series it names.
 *
 * Every one of these says, verbatim: "Effective September 9, 2025, <OLD> will
 * be renamed <NEW>. All references to the former name are replaced with the new
 * name as appropriate." FIDELITY ABERDEEN STREET TRUST, CIK 0000880195.
 *
 * `assertFamily` requires every KEY to be a series the registry still carries,
 * so a registry refresh that renames one of these again fails a gate instead of
 * silently making the entry inert. */
export const FID_SERIES_FORMER_NAMES = {
  /* https://www.sec.gov/Archives/edgar/data/880195/000088019525001032/filing11000.htm */
  "Fidelity Freedom Index Retirement Fund": "Fidelity Freedom Index Income Fund",
  /* https://www.sec.gov/Archives/edgar/data/880195/000088019525000868/filing9663.htm */
  "Fidelity Freedom Retirement Fund": "Fidelity Freedom Income Fund",
  /* https://www.sec.gov/Archives/edgar/data/880195/000088019525000865/filing9662.htm */
  "Fidelity Advisor Freedom Retirement Fund": "Fidelity Advisor Freedom Income Fund",
  /* https://www.sec.gov/Archives/edgar/data/880195/000088019525000898/filing9664.htm */
  "Fidelity Freedom Blend Retirement Fund": "Fidelity Freedom Blend Income Fund",
  /* https://www.sec.gov/Archives/edgar/data/880195/000088019525000865/filing9662.htm */
  "Fidelity Flex Freedom Blend Retirement Fund": "Fidelity Flex Freedom Blend Income Fund",
};
export const FID_FAMILY = {
  key: "fid", label: "Fidelity", why: "fid-abbrev",
  markers: new Set(["class k6"]), house: [["fidelity"]],
  skip: new Set([...BASE_SKIP, "fidelity"]), classRelation: true,
  band: [2, 10], nameTest: /fidelity/i,
  must: ["FIDELITY SALEM STREET TRUST", "FIDELITY ABERDEEN STREET TRUST"],
  formerNames: FID_SERIES_FORMER_NAMES,
};
/* ---------- THE VANGUARD FAMILY, 2026-11-16 ----------
 * The same defect again and in the largest house on the store: a filer
 * contracts `Vanguard` to `VGD` and the product with it, and the page publishes
 * no symbol. `VGD DEVELOPED MARKETS INDEX FUND INSTITUTIONAL` is VTMNX and read
 * blank. Nothing about the relation needed changing — `vgd` -> vanguard,
 * `mkts` -> markets, `indx` -> index, `instl` -> institutional, `intl` ->
 * international and `mcp` -> mid cap are all already accepted — so this is a
 * CONFIGURATION, like Fidelity's, and the three family-specific facts are:
 *
 * THE MARKER IS `Admiral Shares` AND IT IS EXACTLY VANGUARD. Measured over all
 * 29,406 registry rows: 28 registrants, 204 series, and every one of the 28 is
 * a Vanguard trust by reading (`VANGUARD INDEX FUNDS`, `VANGUARD CHESTER
 * FUNDS`, `Vanguard Charlotte Funds`, …). ZERO foreign houses, so a wrong
 * answer from this arm can only ever be the wrong VANGUARD fund — and
 * `assertFamily`'s band plus the `/vanguard/i` name test is what keeps that a
 * measured fact rather than an assumption.
 *
 * FIVE VANGUARD REGISTRANTS ARE OUT OF REACH AND THAT IS NAMED, NOT HIDDEN:
 * `VANGUARD ADMIRAL FUNDS` (which registers no class CALLED Admiral),
 * `VANGUARD INSTITUTIONAL INDEX FUNDS` (VINIX / VIIIX), `Vanguard Montgomery
 * Funds`, `VANGUARD OHIO TAX-FREE FUNDS` and `VANGUARD MASSACHUSETTS
 * TAX-EXEMPT FUNDS` carry no Admiral class, so the marker does not derive them.
 * ***The obvious widening was MEASURED AND REFUSED.*** `Institutional Plus
 * Shares` would bring VINIX's registrant in and it also brings `FORUM FUNDS`,
 * a foreign house, which makes `assertFamily` THROW — correctly. `ETF Shares`
 * is Vanguard-exclusive today (20 registrants) and would reach both of the big
 * two, but it trades a DISTINCTIVE registry witness for a GENERIC class name
 * that any registrant may adopt, and the failure mode is a hard throw that
 * blocks every future regeneration of the whole table. So the family stays
 * keyed on the distinctive marker and the gap is reported.
 *
 * THE CLASS IS MATCHED BY THE RELATION, like Fidelity's and unlike Capital
 * Group's, because Vanguard's designations are WORDS that filers contract:
 * `ADM`, `INSTL`, `INV`, `INSTL PLUS`. And the shipped prefix rule is what
 * makes that safe — a filed `INST` is a legitimate truncation of BOTH
 * `Institutional Shares` and `Institutional Plus Shares`, which are different
 * classes at different fees, so `VGD DEVELOPED MKTS INDX INST` ABSTAINS. That
 * abstention is the arm's whole value: a share class is never guessed, because
 * the point of resolving a ticker here is that a SOURCED fee and a SOURCED
 * return get hung on it.
 *
 * AND A COLLECTIVE TRUST IS NOT ITS NAMESAKE FUND. Vanguard's Target
 * Retirement TRUSTS are filed in thousands of menus and the registry holds only
 * the mutual funds, whose single registered class is `Investor Shares`. Every
 * trust spelling abstains, and by CONSTRUCTION rather than by a blocklist: the
 * unit designations `I`, `II`, `III`, `Plus` and `Select` are none of them
 * abbreviations of `Investor`, and a filed `Trust` token has no series word
 * left to consume. Probed: `… 2040 Trust`, `Trust I`, `Trust II`, `Trust
 * Plus`, `Trust Select`, `VGD TGT RETIRE 2040 TR II` and `VANGUARD TARGET RET
 * 2040 II` all answer nothing, which matters doubly now that `fund-er.js`
 * resolves that last spelling to a SOURCED trust unit-class price. The call
 * site's `pooledRow` is the second, type-keyed protection. */
export const VG_FAMILY = {
  key: "vg", label: "Vanguard", why: "vg-abbrev",
  markers: new Set(["admiral shares"]), house: [["vanguard"]],
  skip: new Set([...BASE_SKIP, "vanguard"]), classRelation: true,
  band: [22, 36], nameTest: /vanguard/i,
  must: ["VANGUARD INDEX FUNDS", "VANGUARD CHESTER FUNDS", "VANGUARD TAX-MANAGED FUNDS",
    "VANGUARD WINDSOR FUNDS", "VANGUARD WORLD FUND"],
};

/* ---------- THE JOHN HANCOCK FAMILY, 2026-11-16 ----------
 * `JHCOCK3 DISCIPLINED VAL MCP R6` is JVMRX. Two things stood between that row
 * and its symbol and only one of them was a configuration: the family did not
 * exist, and `houseRun` read 0 on the trailing `3` (see LEAD_DIGITS above).
 *
 * THE MARKER IS `Class NAV` AND IT IS JOHN-HANCOCK-EXCLUSIVE: 3 registrants —
 * `John Hancock Funds II`, `John Hancock Funds III` and `JOHN HANCOCK
 * INVESTMENT TRUST` — 87 series, 0 foreign. Class NAV is the designation John
 * Hancock sells to its own insurance separate accounts, and no other registrant
 * in the file registers a class by that exact name.
 *
 * TEN OTHER JOHN HANCOCK REGISTRANTS ARE OUT OF REACH, and the trade is
 * deliberate. `JOHN HANCOCK BOND TRUST`, `… SOVEREIGN BOND FUND`, `… CAPITAL
 * SERIES`, `… STRATEGIC SERIES`, `… MUNICIPAL SECURITIES TRUST` and the rest
 * register no Class NAV, and the only designation they share with the three is
 * `Class R5`/`Class A`-style codes that dozens of foreign houses also
 * register — so there is no wider marker that stays John Hancock. ***And
 * `JOHN HANCOCK VARIABLE INSURANCE TRUST` is excluded on purpose:*** it
 * registers `NAV`, `NAV Class`, `Series I`, `Series II` and `Series NAV` — a
 * VARIABLE-ANNUITY ladder, not a fund a plan buys, and its exclusion is a
 * property of requiring the exact string `class nav`.
 *
 * THE CLASS IS NOT MATCHED BY THE RELATION, unlike Vanguard's and Fidelity's,
 * because John Hancock's designations are CODES that survive normalisation:
 * `R6` -> `Class R-6`... `classKey("Class R6")` is `r6` and a filed `R6` or
 * `R-6` reaches it by EQUALITY, which is the registry's answer and not ours.
 * Opting out is the stricter choice and it is what refuses `John Hancock
 * Disciplined Value Mid Cap NAV`: that series registers A, C, I, R2, R4 and R6
 * and NO Class NAV, so the honest answer is nothing rather than the nearest
 * class — the harm this file already records for a bare Fidelity `K`.
 *
 * `portfolio` IS IN THE SKIP SET AND IT IS LOAD-BEARING: 62 of the 87 series
 * are `… Portfolio` rather than `… Fund` (the Lifetime, Lifestyle and
 * Preservation Blend ladders), and a filer writing `JOHN HANCOCK MULTIMANAGER
 * 2040 LIFETIME R6` leaves that word out. Without it the whole target-date
 * half of this family abstains; `af-abbrev-test.mjs` mutates it away and
 * watches the ladder go. It is a PERMISSION, never an obligation, so the
 * spelled-out name still matches. */
export const JH_FAMILY = {
  key: "jh", label: "John Hancock", why: "jh-abbrev",
  markers: new Set(["class nav"]), house: [["john", "hancock"]],
  skip: new Set([...BASE_SKIP, "john", "hancock", "portfolio"]), classRelation: false,
  band: [3, 6], nameTest: /john\s*hancock/i,
  must: ["John Hancock Funds II", "John Hancock Funds III", "JOHN HANCOCK INVESTMENT TRUST"],
};
const CLASS_SKIP = new Set(["class", "shares", "share"]);

export function buildFamilyIndex(funds, fam) {
  const family = new Set();
  for (const r of funds) {
    const reg = String(r[0]).split("::")[0].trim();
    if (fam.markers.has(String(r[3] || "").trim().toLowerCase())) family.add(reg);
  }
  /* series -> { tokens, classes: Map(classKey -> ticker), classList, name, reg } */
  const series = new Map();
  const famClassKeys = new Set();
  for (const r of funds) {
    const parts = String(r[0]).split("::");
    const reg = parts[0].trim();
    if (!family.has(reg)) continue;
    const name = (parts[1] || parts[0]).trim();
    const id = `${reg}\u0000${name}`;
    /* `altToks` holds the SAME series under a sourced former name, so a filing
     * written before the rename matches the fund it names. One token set per
     * alias and they are tried as alternatives for ONE series, which is why an
     * alias can never turn a unique hit into an ambiguous one by itself. */
    if (!series.has(id)) {
      const former = fam.formerNames && fam.formerNames[name];
      const toks = afToks(name);
      const altToks = former ? [afToks(former)] : [];
      /* the word(s) the FORMER name has and the registered one does not —
       * `income` for every entry on today's map. Carried per series because the
       * class run must not be read as one of them; see `afAbbrevAsk`. */
      const formerOnly = former ? afToks(former).filter((t) => !toks.includes(t)) : [];
      series.set(id, { name, reg, toks, altToks, formerOnly, former: former || "",
        classes: new Map(), classList: [] });
    }
    const ck = classKey(r[3]);
    if (!ck) continue;
    series.get(id).classes.set(ck, r[1]);
    series.get(id).classList.push({ ck, cn: String(r[3] || ""), toks: afToks(r[3]), ticker: r[1] });
    famClassKeys.add(ck);
  }
  return { family, series, famClassKeys, fam };
}
export const buildAfIndex = (funds) => buildFamilyIndex(funds, AF_FAMILY);
export const buildFidIndex = (funds) => buildFamilyIndex(funds, FID_FAMILY);
export const buildVgIndex = (funds) => buildFamilyIndex(funds, VG_FAMILY);
export const buildJhIndex = (funds) => buildFamilyIndex(funds, JH_FAMILY);

/* THE FAMILY IS ASSERTED, NOT TRUSTED. If a refresh of `sec-funds.json` ever
 * puts a registrant in here that is not a Capital Group trust, the arm's whole
 * safety claim — that a wrong answer can only be the wrong Capital Group fund —
 * is void, so this throws rather than shipping it. The band is wide enough for
 * a trust to be added or wound up and narrow enough to catch a house. The
 * Fidelity family carries a NAME TEST as well, because its marker derives four
 * registrants rather than thirty-nine and a single foreign one would be a
 * larger share of it. */
export function assertFamily(idx) {
  const fam = idx.fam;
  const n = idx.family.size;
  const [lo, hi] = fam.band;
  if (n < lo || n > hi)
    throw new Error(`lib-af-abbrev: the registry-derived ${fam.label} family is ${n} registrants, outside ${lo}-${hi} — read the list before widening this band:\n  ${[...idx.family].sort().join("\n  ")}`);
  if (fam.nameTest) {
    const foreign = [...idx.family].filter((r) => !fam.nameTest.test(r));
    if (foreign.length)
      throw new Error(`lib-af-abbrev: the ${fam.label} family carries ${foreign.length} registrant(s) the name test refuses — the safety claim that a wrong answer can only be the wrong ${fam.label} fund is VOID:\n  ${foreign.join("\n  ")}`);
  }
  for (const must of fam.must)
    if (!idx.family.has(must))
      throw new Error(`lib-af-abbrev: ${must} is no longer in the derived ${fam.label} family (${n} registrants) — the class-ladder witness has moved`);
  /* EVERY SOURCED FORMER NAME MUST STILL NAME A LIVE SERIES. Without this the
   * map goes inert on a registry refresh — the quiet failure this record names
   * as worse than a loud one, because an entry that reaches no series reads
   * exactly like an entry that was never needed. */
  if (fam.formerNames) {
    const live = new Set([...idx.series.values()].map((s) => s.name));
    const gone = Object.keys(fam.formerNames).filter((k) => !live.has(k));
    if (gone.length)
      throw new Error(`lib-af-abbrev: ${gone.length} sourced former-name entr(ies) name a series the registry no longer carries, so the alias is INERT and its readers are silently back to a blank:\n  ${gone.join("\n  ")}`);
    const aliased = [...idx.series.values()].filter((s) => s.altToks && s.altToks.length).length;
    if (aliased !== Object.keys(fam.formerNames).length)
      throw new Error(`lib-af-abbrev: ${aliased} series carry an alias against ${Object.keys(fam.formerNames).length} sourced entries`);
  }
  return n;
}
export const assertAfFamily = (idx) => assertFamily(idx);

/* ---------- the arm ----------
 * `afAbbrevAsk(idx, filedName)` -> { ticker, series, className, why } or null.
 * ASSERTED answers only, and only where ONE series and ONE class answer. */
export function afAbbrevAsk(idx, filedName) {
  const fam = idx.fam || AF_FAMILY;
  const T = afToks(filedName);
  if (T.length < 3) return null;                 // house run plus a product plus a class
  const h = houseRun(T, fam.house);
  if (!h) return null;
  let rest = T.slice(h);
  /* trailing vehicle words sit BEHIND the class as often as in front of it
   * (`… R6 Fnd`), and a filer may write both */
  while (rest.length && isNoiseTok(rest[rest.length - 1])) rest = rest.slice(0, -1);
  if (!rest.length) return null;
  /* the trailing run is the share class; try the shortest leftover first so the
   * product keeps as much of the name as it can */
  for (let c = 1; c <= Math.min(3, rest.length - 1); c++) {
    const head = rest.slice(0, rest.length - c);
    const tail = rest.slice(rest.length - c).filter((x) => !isNoiseTok(x));
    if (!tail.length) continue;
    const ck = classKey(tail.join(""));
    if (!ck) continue;
    /* a product run must carry real words, not one letter */
    if (head.join("").length < 4) continue;
    /* the token is a registered designation in its own right, so the relation
     * must not reinterpret it as an abbreviation of a different class */
    const stated = idx.famClassKeys ? idx.famClassKeys.has(ck) : true;
    const hits = [];
    for (const s of idx.series.values()) {
      /* the registered name, then any SOURCED former name of the SAME series */
      let prodOk = false, via = "";
      for (const S of [s.toks, ...(s.altToks || [])]) {
        if (abbreviates(head, S, 3, fam.skip) || abbreviatesVintageLifted(head, S, fam.skip)) {
          prodOk = true; via = S === s.toks ? "" : "+former"; break;
        }
      }
      if (!prodOk) continue;
      if (s.classes.has(ck)) { hits.push({ ticker: s.classes.get(ck), series: s.name, reg: s.reg, ck, how: "equal" + via }); continue; }
      if (!fam.classRelation || stated || ck.length < 2) continue;
      /* ---------- A NAME THAT STATES THE PRODUCT TWICE STATES NO CLASS ------
       * 2026-11-13. `Fidelity Freedom Index Income Inc` reaches the Investor
       * class, because `inc` abbreviates `investor`'s designation under the
       * relation — and it equally abbreviates `INCOME`, the word the former
       * name supplies, so the run is as likely to be the filer writing the
       * PRODUCT twice. This project's own position on that exact shape is
       * already on the record: `gen-sec-tickers.mjs` refuses
       * `Fidelity Freedom Index Retirement Inc` -> FIKFX through `classStated`
       * because "the filing almost certainly means INCOME".
       *
       * So where a run could be the former name's own word, the arm abstains.
       * It is confined to the RELATION branch: an EQUALITY match means the
       * filer typed a designation the series really registers, which is the
       * strong case — `Fidelity Advisor Freedom Income I` is Class I and the
       * Advisor ladder registers no Investor class at all, and the rule would
       * cost that answer if it ran there. Measured over the whole live family:
       * this refuses ONE key, and that key is the reason to have it. */
      if (s.formerOnly && s.formerOnly.length && absorbs(ck, s.formerOnly)) continue;
      const cm = s.classList.filter((c) => abbreviates(tail, c.toks, 3, CLASS_SKIP));
      if (cm.length !== 1) continue;             // ambiguous within the series: abstain
      /* A TRUNCATION IS A PREFIX AND AN ABBREVIATION NEED NOT BE. The relation
       * answers `IN` -> Investor correctly by its own definition — `in` cannot
       * abbreviate `Institutional Premium`, whose `p` is a mandatory first
       * letter — and a filer cutting `INSTITUTIONAL PREMIUM` at a field width
       * produces those same two characters. So where the run is also a PREFIX of
       * a DIFFERENT class the same series registers, the two readings cannot be
       * told apart and the arm abstains. Measured: this is the only condition
       * refusing `IN` (Investor vs Institutional Premium) and `PREMIE` (Premier
       * vs Premier II), and it costs nothing on `IPR`, `IP`, `INSTP`, `INV` or
       * `PRM`, none of which is a prefix of a sibling class.
       *
       * IT IS NOT A SUBSTITUTE FOR THE LENGTH FLOOR ABOVE, and I wrote exactly
       * that claim into this comment before measuring it and it was FALSE. Over
       * the whole live family **34 single-character runs reach an answer** with
       * the floor removed — `P` -> Premier in the 28 Freedom series that
       * register no Premier II, and `E` -> ETF Class — so the floor's
       * single-protection population is real and live, not hypothetical. The two
       * conditions catch different things: the floor refuses a run too thin to
       * be anyone's abbreviation, and the prefix rule refuses a run that is
       * thick enough and still ambiguous (`PREMIE`, 275 rows, is six characters).
       * Each has its own live case in `af-abbrev-test.mjs`. */
      if (s.classList.some((c) => c.ck !== cm[0].ck && c.ck.startsWith(ck))) continue;
      /* ---------- A TRUNCATION OF A DESIGNATION THE SERIES DOES NOT HAVE -----
       * 2026-11-16, and the Vanguard family walked straight into it. `inst` is a
       * SUBSEQUENCE of `investor` — i-n-s-t at positions 0,1,4,5 — so the
       * relation reads `Vanguard Target Retirement 2040 Inst` as the INVESTOR
       * class and answers VFORX. That series registers Investor Shares and
       * NOTHING ELSE, so the within-series uniqueness test sees one match and
       * the prefix test above sees no sibling to be confused with: both pass,
       * and the arm would publish a share class the filing does not state. The
       * filer who types `Inst` means INSTITUTIONAL — a designation this family
       * registers sixty-odd times and this series does not carry at all — and
       * the honest answer is therefore nothing. Vanguard's Target Retirement
       * ladder is filed in thousands of menus, so the difference between
       * abstaining and guessing here is a wrong fee and a wrong return under a
       * verified tick, which is the one thing this arm exists to make safe.
       *
       * SO THE CONDITION IS: the run truncates some designation the FAMILY
       * registers, other than the one it matched, AND IS NOT A TRUNCATION OF THE
       * ONE IT MATCHED. That second clause is what keeps it a DEDICATED DISJUNCT
       * whose blast radius is the phrase, rather than a widening that swallows
       * three shipped conditions — and it was derived from their own single-
       * protection cases rather than from taste. Asked of the whole family
       * WITHOUT it, `PRE` (`stated`), `P` (the length floor), `PREMIE` and `IN`
       * (the prefix rule above) are all refused a second time, every one of
       * those conditions stops being the only thing deciding its verdict, and
       * `stated` becomes unreachable by construction — a key always starts with
       * itself. With it, each keeps its own live case and this one has its own:
       * `inst`, where the matched `investor` is NOT what the run truncates.
       *
       * It is a PREFIX test and not "the run abbreviates another designation",
       * which was the first draft and was too broad by one shipped family: `prm`
       * abbreviates `premierii` without being a prefix of it, so that version
       * abstained on the 28 Fidelity Freedom series registering Premier and no
       * Premier II — refusing a run that is unambiguous inside its own series.
       * *A truncation is a prefix and an abbreviation need not be*, on both
       * halves of the question. */
      if (!cm[0].ck.startsWith(ck) && idx.famClassKeys
        && [...idx.famClassKeys].some((fk) => fk !== cm[0].ck && fk.startsWith(ck))) continue;
      hits.push({ ticker: cm[0].ticker, series: s.name, reg: s.reg, ck: cm[0].ck, how: "relation" + via });
    }
    if (hits.length !== 1) continue;             // ambiguous or nothing: abstain
    const hit = hits[0];
    return { ticker: hit.ticker, series: hit.series, registrant: hit.reg,
      className: hit.ck, comparable: false, how: hit.how, why: fam.why };
  }
  return null;
}

/* ---------- A FIDELITY FUND REGISTERED WITH ONE CLASS, 2026-12-16 ----------
 * `FID EXTD MKT IDX` is Fidelity Extended Market Index Fund, and that series
 * registers exactly ONE class: FSMAX. Naming the fund therefore names the
 * ticker, and no class needs stating. The family arm above cannot reach it:
 * it is confined to the Freedom class ladder and demands a stated class.
 * Measured on the live store: 31,661 Fidelity mutual-fund rows publish no
 * symbol, and the commonest are exactly this shape (`FID LG CAP GR IDX`,
 * `Fidelity Mid Cap Gr Idx Fd`, `FID SEL SOFTWARE`).
 *
 * THE RELATION IS THE SAME ONE — each filed token must ABBREVIATE consecutive
 * registered words, first letters obligatory — asked against EVERY series a
 * Fidelity registrant files. Two conditions make it safe:
 *   1. the product must abbreviate EXACTLY ONE series across ALL of Fidelity's
 *      series, multi-class ones included, so a name that could equally be a
 *      multi-class fund abstains rather than picking the single-class one;
 *   2. that one series must register EXACTLY ONE ticker. A fund with several
 *      classes stays the class arms' question (or the owner's comparable one).
 * A `Fidelity Advisor` series is a separate share-class ladder sold under its
 * own name, so `Advisor` in the filed name must be matched like any word. */
export function buildFidSingleIndex(funds) {
  const series = new Map();
  for (const r of funds) {
    if (!Array.isArray(r) || !r[1]) continue;
    const parts = String(r[0]).split("::");
    const reg = parts[0].trim();
    if (!/fidelity/i.test(reg)) continue;
    const name = (parts[1] || parts[0]).trim();
    const id = `${reg}\u0000${name}`;
    if (!series.has(id)) series.set(id, { name, reg, toks: afToks(name), tickers: new Set() });
    series.get(id).tickers.add(String(r[1]).toUpperCase());
  }
  return { series };
}
const FID_CLASS_TOKEN = /^(?:[aciktmz]|k6|z6|r[1-6])$/;
export function fidSingleClassAsk(idx, filedName) {
  const T = afToks(filedName);
  const h = houseRun(T, FID_FAMILY.house);
  if (!h) return null;
  let head = T.slice(h);
  while (head.length && isNoiseTok(head[head.length - 1])) head = head.slice(0, -1);
  if (head.join("").length < 6 || head.length < 2) return null;
  /* A TOKEN THAT READS AS A SHARE CLASS MUST BE IN THE SERIES NAME VERBATIM.
   * `Fidelity Contrafund K` is Contrafund's Class K (a multi-class series); the
   * relation let `k` abbreviate `k6` and answered FLCNX, the separate
   * `Contrafund K6` fund. A class letter is a designation, not an abbreviation. */
  const classToks = head.filter((t) => FID_CLASS_TOKEN.test(t));
  const hits = [];
  for (const s of idx.series.values()) {
    if (classToks.some((t) => !s.toks.includes(t))) continue;
    /* and the converse: a class word IN THE REGISTERED NAME (`K6`) must be
     * matched by that exact filed token — `FID BLUE CHIP GRK` let `grk` span
     * `growth k6` and answered the K6 fund for what reads as Class K */
    if (s.toks.some((t) => FID_CLASS_TOKEN.test(t) && !head.includes(t))) continue;
    /* a `Series` fund is sold only inside Fidelity's own funds-of-funds; a
     * filing that does not SAY Series means the ordinary fund. Measured: three
     * wrong answers (FFHCX, FIFZX, FMFMX) before this line. */
    if (s.toks.includes("series") && !head.includes("series")) continue;
    if (abbreviates(head, s.toks, 3, FID_FAMILY.skip)) hits.push(s);
  }
  if (hits.length !== 1) return null;
  const s = hits[0];
  if (s.tickers.size !== 1) return null;
  return { ticker: [...s.tickers][0], series: s.name, registrant: s.reg, comparable: false, how: "single-class", why: "fid-single" };
}
