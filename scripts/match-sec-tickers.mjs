#!/usr/bin/env node
/* wampo — resolve filed 4i holding names to registered-fund tickers using the
 * SEC series/class index (sec-funds.json, built by scripts/fetch-sec-funds.mjs).
 *
 * WHY A LOOKUP. Measured 2026-08-23: 248,390 distinct filed fund-name strings
 * across 53,218 confident lineups. Names already matched by fund-er.js patterns
 * average 20.0 holdings each; the rest average 4.5. The high-reuse names are
 * done and the tail is flat — hand-written patterns cannot finish it.
 *
 * ACCURACY RULES (the reason this file is careful rather than clever):
 *  - a match is exact-normalized, or filed-tokens ⊇ series-tokens WITH the
 *    manager token present. Nothing fuzzier.
 *  - never match across managers.
 *  - SHARE CLASS: one series can carry several tickers at different fees
 *    (Vanguard 500 Index = VFINX / VFIAX / VOO / VFFSX). If the filed name
 *    names a class, that class's ticker is exact. If it does not, the holding
 *    is AMBIGUOUS: it gets the comparable asterisk and a representative
 *    ticker — never a silently chosen class presented as fact.
 *
 * Usage:
 *   node scripts/match-sec-tickers.mjs --index sec-funds.json [--sample 40]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const INDEX = arg("--index", path.join(root, "sec-funds.json"));
const SAMPLE = +arg("--sample", 40);

/* ---- HTML entity references ------------------------------------------------
 * THE REGISTRY STORES ITS OWN NAMES HTML-ESCAPED, AND AN ESCAPE IS NOT A WORD.
 * SEC's series-class CSV arrives with entity references intact, so
 * `sec-funds.json` carried `BlackRock Funds III :: iShares S&amp;P 500 Index
 * Fund`. `norm()` strips `&` and `;` as punctuation, so that series tokenises
 * with a spurious `amp` in it and NO filed name written `S&P` could ever reach
 * it. The discriminating pair is the same registrant and the same family:
 * `iShares S&P 500 Index Fund Class K` resolved to NOTHING while its sibling
 * `iShares U.S. Aggregate Bond Index Fund Class K` resolved to WFBIX EXACT —
 * the only difference being the ampersand.
 *
 * THE LIVE POPULATION WHEN THIS SHIPPED WAS 18 ENTRIES OF 29,406, THREE
 * ENTITIES, SIX REGISTRANTS — and the first measurement said SEVEN entries and
 * ONE entity, because it asked a CLOSED LIST (`amp|quot|apos|lt|gt|nbsp|#38|
 * #39|#x27`) instead of asking the file what it contained. An OPEN scan
 * (`&[a-zA-Z#][a-zA-Z0-9]*;`) finds `&reg;` on 16 occurrences and `&#153;` on 3
 * — BOTH MORE FREQUENT THAN `&amp;` — and neither is in that list.
 * *A count keyed on a vocabulary measures the vocabulary, not the population.*
 *
 * AND THE TWO THE CLOSED LIST MISSED ARE THE ONES `norm()` ALREADY TRIED TO
 * HANDLE: it opens with `.replace(/[®™℠]/g, " ")`, so the DECODED character is
 * correctly dropped while the ESCAPED form defeats that very line and leaves
 * `reg` (and, worse, the bare digits `153`) as identity-bearing tokens.
 * `ERShares Global Entrepreneurs&#153;` keyed as `ershares global entrepreneurs
 * 153`. The strip was written for exactly these characters; the escape walked
 * past it.
 *
 * Decoded in ONE pass, deliberately: `&amp;amp;` becomes `&amp;` and not `&`,
 * because re-decoding one's own output is how an escaped literal turns into a
 * live one. A `&` that opens no entity reference is left exactly as filed, so
 * `AT&T`, `S&P 500` and `Dodge & Cox` are untouched — verified over the whole
 * store: of 417,260 distinct published holding names the decode changes TWO,
 * and of 15,714 distinct issuer cells it changes NONE. That identity is what
 * makes the filed side additive by construction rather than by argument. */
const ENT_NAMED = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ",
  reg: "®", trade: "™", copy: "©", sm: "℠", sect: "§",
  mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘",
  rdquo: "”", ldquo: "“", hellip: "…", deg: "°",
};
/* The 0x80-0x9f block is not a legal Unicode code point in an entity reference,
 * but SEC's feed emits `&#153;` for ™ — a Windows-1252 byte written as if it
 * were a code point. Mapped by the Windows-1252 table rather than decoded
 * literally, which would produce an unprintable control character. */
const CP1252 = { 153: 0x2122, 174: 0x00ae, 169: 0x00a9, 147: 0x201c, 148: 0x201d,
  145: 0x2018, 146: 0x2019, 150: 0x2013, 151: 0x2014, 133: 0x2026 };
/* The negative control's drop flag, on the `GATE_DROP` precedent below: a flag
 * the function itself reads is neither a transcription nor an edit of the
 * shipped source, and with it unset this function is byte-identical. It is the
 * only honest way to reproduce the BEFORE state here, because that state is
 * "no decode on EITHER side" — index and filed name — and re-escaping the rows
 * instead would turn `&amp;` into a doubly-escaped string the file never held. */
let ENT_DROP = false;
export function decodeEntities(s) {
  const str = String(s == null ? "" : s);
  if (ENT_DROP) return str;
  if (!str.includes("&")) return str;                      // the common case, untouched
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, g) => {
    const k = g.toLowerCase();
    if (ENT_NAMED[k] !== undefined) return ENT_NAMED[k];
    let cp = null;
    if (k.startsWith("#x")) cp = parseInt(k.slice(2), 16);
    else if (k.startsWith("#")) cp = parseInt(k.slice(1), 10);
    if (cp == null || !Number.isFinite(cp)) return m;
    if (CP1252[cp] !== undefined) return String.fromCodePoint(CP1252[cp]);
    /* Anything below a space or outside Unicode is left as filed: a control
     * character in a fund's name is damage, and inventing one is worse than
     * showing the escape. */
    if (cp < 32 || cp > 0x10ffff || (cp >= 0x7f && cp <= 0x9f)) return m;
    try { return String.fromCodePoint(cp); } catch { return m; }
  });
}

/* ---- normalization ---------------------------------------------------------
 * Both sides get the same treatment. Kept self-contained rather than importing
 * fund-er.js so the matcher can be reasoned about on its own. */
const ABBREV = [
  [/\bvang\b|\bvg\b|\bvngrd\b|\bvngd\b|\bvanguard\b/g, "vanguard"], [/\baf\b|\bam fds\b/g, "american funds"],
  [/\btrp\b/g, "t rowe price"], [/\bvgd\b/g, "vanguard"], [/\bdfa\b/g, "dimensional"], [/\boakmrk\b/g, "oakmark"],
  [/\bidx\b/g, "index"], [/\bintl\b/g, "international"], [/\bmkt\b|\bmk\b/g, "market"],
  [/\btl\b|\btot\b/g, "total"], [/\bbd\b/g, "bond"], [/\bsm\b/g, "small"],
  [/\blg\b/g, "large"], [/\bval\b/g, "value"], [/\bgrwth\b|\bgrth\b/g, "growth"],
  [/\bsoc\b/g, "social"], [/\bstk\b/g, "stock"], [/\brtn\b/g, "return"],
  [/\bmm\b/g, "money market"], [/\badm\b/g, "admiral"], [/\binst\b/g, "institutional"],
  /* `RET` IS RETIREMENT EXCEPT AFTER TOTAL / REAL / ABSOLUTE, where it is
   * RETURN — `PIMCO COMMODITY REAL RET INSTL` is CommodityRealReturn, and the
   * blanket rule below turned it into `real retirement`, a product no house
   * registers. Must precede the blanket rule. (2026-12-22, MasTec.) */
  [/\b(total|tot|tl|ttl|real|absolute) ret\b/g, "$1 return", 1],
  [/\bret\b/g, "retirement"], [/\bsvng\b/g, "savings"], [/\beuropac\b/g, "europacific"],
  /* Measured against the ranked gap list 2026-08-23: these spellings alone
   * account for ~10k unmatched holdings whose SEC series exists verbatim.
   * "Vanguard Tgt Rmt 2030 Inv Fund" and "Vanguard Target Retirement 2030
   * Fund" are the same fund; only the abbreviation stood between them. */
  [/\btgt\b/g, "target"], [/\brmt\b|\brtmt\b|\bretrmnt\b|\brtm\b|\bretire\b/g, "retirement"],
  [/\binstl\b|\binstitution\b/g, "institutional"],
  // SSgA is State Street Global Advisors; SEC registers the funds as "State Street".
  [/\bssga\b|\bssgs\b|\bssb\b/g, "state street"],
  [/\bjpm\b|\bjp morgan\b|\bj p morgan\b|\bjpmorgan\b/g, "jpmorgan"],
  [/\bblk\b/g, "blackrock"],
  // "R-6" survives punctuation-stripping as the two tokens "r" and "6", which
  // no series name contains, so the whole American Funds R-6 family failed the
  // subset test. Rejoin them before anything else looks at the tokens.
  [/\br (\d)\b/g, "r$1"],
  /* AND THE SAME FOR F, 2026-10-09. Adding `f1`/`f2`/`f3` to CLASS_HINTS was
   * NOT sufficient and the probe is why: class DETECTION already worked on
   * both sides (`Class F-2` -> [f2]), but `Class R-6` norms to the single
   * token `class r6` where `Class F-1` stayed `class f 1` — two tokens, of
   * which the stray `f` and `1` survive the subset test as words the series
   * lacks, so the filed name reads as a DIFFERENT product. The rejoin above
   * was written for exactly this and stopped at `r`.
   * *A fix for one phrasing of a class is not a fix for the class* — and the
   * sufficient fix was not the one the symptom pointed at. */
  [/\bf (\d)\b/g, "f$1"],
  [/\btrgt\b/g, "target"],
  /* Spellings measured off the loss sample, 2026-08-23. Each one was costing
   * hundreds to thousands of holdings and none of them is ambiguous:
   * "VANGUARD SMALL CAP INDEX ADMRL", "VAN TARGET RETIRE 2050", "FID 500
   * INDEX", "Fidelity US Bond Index" (SEC registers it "U.S."), "Fidelity Mid
   * Cp Index". "van" is guarded against Van Kampen, a real and different
   * family. */
  [/\badmrl\b/g, "admiral"], [/\bvan\b(?! kampen)/g, "vanguard"], [/\bfid\b/g, "fidelity"],
  [/\bu s\b/g, "us"], [/\bcp\b/g, "cap"],
  /* RECORDKEEPER ABBREVIATIONS, 2026-12-22 — the MasTec report. A Schwab-style
   * 4i writes `BLACKROCK INFLT PROT BOND K`, `CAUSEWAY INTERNATL VALUE INSTL`,
   * `UNDISCOVERED MGRS BEHAV VAL R6`; measured through the page's own
   * renderRow, 36,253 published rows / 14,467 distinct names / ~89.6M
   * reader-slots are all-caps abbreviated names showing no ticker.
   *
   * EVERY ENTRY HERE IS AN UNAMBIGUOUS EXPANSION OR IS CONTEXT-ANCHORED, and
   * the ones LEFT OUT are the point: `div` is dividend AND diversified, `dev`
   * is developed AND developing (`AMERICAN BEACON DEV WORLD INCOME` is
   * Developing World), `est` is estate AND established (`VICTORY S EST VAL`
   * is Sycamore Established Value), `int` is international AND intermediate,
   * `opp` is opportunity AND Oppenheimer, `prem` is premier AND premium — each
   * expands only beside the word that settles it. Norm runs on BOTH sides, and
   * the registry spells these words out, so an expansion cannot merge two
   * registered series; a WRONG expansion yields a token no series carries,
   * which the subset test refuses. Applied in order, after the table above. */
  [/\binternatl\b|\bintrnl\b|\bintnl\b|\bintrntl\b|\bintern\b/g, "international", 1],
  [/\binflt\b|\binfl\b|\binf(?= (?:prot|prt|protd|protected|protection|linked|sec)\b)/g, "inflation", 1],
  [/\bprot\b|\bprt\b|\bprotd\b/g, "protected", 1],
  [/\bhdgd\b|\bhdg\b/g, "hedged", 1],
  [/\bgwth\b|\bgrw\b|\bgro\b|\bgr\b/g, "growth", 1],
  [/\bbehav\b/g, "behavioral", 1], [/\bmgrs\b/g, "managers", 1], [/\bundisc\b/g, "undiscovered", 1],
  [/\bfd\b|\bfnd\b|\bfds\b/g, "fund", 1],
  [/\bemrg\b|\bemg\b|\bemerg\b|\bemmerg\b/g, "emerging", 1],
  [/\bmkts\b|\bmkt s\b/g, "markets", 1],
  [/\bdev(?= (?:market|markets|mkt|mkts)\b)/g, "developed", 1],
  [/\bextd\b|\bext(?= (?:market|mkt|mk)\b)/g, "extended", 1],
  [/\bglb\b|\bglbl\b/g, "global", 1], [/\bbal\b|\bbald\b/g, "balanced", 1],
  [/\beq\b|\beqty\b|\beqt\b/g, "equity", 1], [/\bdivrsn\b/g, "diversification", 1],
  [/\bdiv(?= (?:growth|income|inc|value|yield|appreciation)\b)/g, "dividend", 1],
  [/\bttl\b/g, "total", 1], [/\bfdm\b|\bfrdm\b/g, "freedom", 1],
  [/\byld\b/g, "yield", 1], [/\bhi(?= yield\b)/g, "high", 1],
  [/\bgovt\b|\bgov t\b/g, "government", 1], [/\bbnd\b/g, "bond", 1],
  [/\bapprec\b/g, "appreciation", 1], [/\balloc\b/g, "allocation", 1],
  [/\bopps\b/g, "opportunities", 1], [/\bvl\b/g, "value", 1],
  [/\bsmcap\b|\bsmcp\b/g, "small cap", 1], [/\bsml\b/g, "small", 1],
  [/\bmdcap\b|\bmdcp\b/g, "midcap", 1], [/\bmd(?= cap\b)/g, "mid", 1],
  [/\blgcap\b|\blgcp\b/g, "large cap", 1], [/\blrg\b/g, "large", 1],
  [/\bindx\b|\binx\b/g, "index", 1], [/\bblkrk\b|\bblackrck\b|\bblkrck\b/g, "blackrock", 1],
  [/\bamercent\b|\bamer cent\b/g, "american century", 1], [/\btroweprice\b/g, "t rowe price", 1],
  [/\bgoldmansachs\b/g, "goldman sachs", 1], [/\bamerfds\b/g, "american funds", 1],
  /* `ADV` is ADVISOR, and leaving it short let `CLASS_MARK` excuse it as a
   * class word, so `Fidelity Adv Freedom Ret K6 Fd` landed on the RETAIL
   * Freedom Retirement series' K6 (FYTKX) when Fidelity registers a separate
   * `Fidelity Advisor Freedom` series with its own K6. Spelled out, the
   * Advisor series is the longer subset and wins on its own evidence. */
  [/\badv\b/g, "advisor", 1],
  [/\bnuv\b/g, "nuveen", 1], [/\bputn\b/g, "putnam", 1], [/\bhtfd\b/g, "hartford", 1],
  // `SEC` is securities only beside the words that settle it (a bare `sec`
  // is the regulator in half the filed strings that carry it).
  [/\b(real estate|protected|inflation) sec\b/g, "$1 securities", 1],
  [/\breal est\b/g, "real estate", 1],
  [/\b(total|real) rt\b/g, "$1 return", 1],
  [/\b(emerging|developed|frontier) market\b/g, "$1 markets", 1],
  [/\busd\b/g, "us dollar", 1],
  [/\bcommodity ?real ?return(?! strategy)\b/g, "commodityrealreturn strategy", 1],
  /* THE NUMBERED INSTITUTIONAL CLASSES are ONE token, so they cannot read as
   * bare `institutional`: Columbia registers `Institutional`, `Institutional 2`
   * and `Institutional 3` on one series, and `COLUMBIA DIVIDEND INCOME INST3`
   * must select the third, not tie three ways. PIMCO's `I-2` / `I-3` take the
   * same token on the registry side. */
  [/\b(?:institutional|instl|inst|ins|i) ?([23])\b/g, "institutional$1", 1],
  // `IS PL` / `INST PL` (Vanguard Institutional Plus) and a TRAILING `IS`. NOT `IP`:
  // Vanguard writes it for Institutional PLUS and Fidelity for Institutional PREMIUM.
  [/\binstitutional pl\b|\bis pl\b|\bins pl\b/g, "institutional plus", 1],
  [/ is$/g, " institutional", 1],
];
// words that carry no identity — dropped from BOTH sides before comparison
// "series" is deliberately NOT here: "Fidelity Series Bond Index Fund" is a
// different family from "Fidelity U.S. Bond Index Fund", and treating it as
// noise made the first a token-subset of the second (observed in review).
const NOISE = new Set(["fund", "funds", "the", "inc", "trust", "portfolio", "shares", "share",
  "class", "cl", "account", "of", "and", "co", "company", "lp", "llc", "incorporated"]);

/* Set only by `resolveHolding` while it asks whether an answer needed the
 * 2026-12-22 recordkeeper expansions (entries marked `1` above). */
const NORM_LEGACY = { on: false };
export function norm(s) {
  let t = String(s).toLowerCase()
    .replace(/[®™℠]/g, " ")
    /* `GR&INC`, `GROWTH & INC` are Growth & INCOME; `Worldwide Growth, Inc.`
     * is a corporate suffix. Only the ampersand tells them apart, and it is
     * gone once punctuation is stripped, so this reads it first. */
    .replace(/&\s*inc\b/g, " & income")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ").trim();
  for (const [re, full, isNew] of ABBREV) if (!(isNew && NORM_LEGACY.on)) t = t.replace(re, full);
  /* "TD" is target-date, but only where a vintage year says so. Audited across
   * the universe 2026-08-23: all 3,004 holdings carrying a standalone "td"
   * token are target-date funds ("American Funds 2050 TD Ret R6"), and none is
   * a TD Asset Management fund — but the year condition keeps the expansion
   * from ever reaching one. */
  if (/\b(?:19|20)\d\d\b/.test(t)) t = t.replace(/\btd\b/g, "target date");
  return t.replace(/\s+/g, " ").trim();
}
const tokens = (s) => norm(s).split(" ").filter((w) => w && !NOISE.has(w));

/* class indicators a filed name may state. Order matters — the longest and
 * most specific first, so "institutional select" is not eaten by "institutional". */
const CLASS_HINTS = [
  ["institutional select", /institutional select/],
  ["admiral", /\badmiral\b|\badm\b/],
  ["etf", /\betf\b/],
  /* PREMIER IS NOT INSTITUTIONAL, and collapsing them made a whole family
   * unanswerable. Fidelity Freedom Index runs FOUR classes — `Investor`,
   * `Institutional Premium`, `Premier`, `Premier II` — and with `premier`
   * folded into the `institutional` arm, THREE of them returned the hint
   * `institutional`. The selector needs `hit.length === 1`, so it could never
   * resolve, fell through to the ambiguous branch, and handed back the
   * INVESTOR class behind an asterisk for a filing that says PREMIER. That is
   * a different share class and therefore a different fee.
   * Measured on published lineups: 16,630 rows / 17.4M participant-weighted
   * state a class and get nothing, against 21,706 / 33.3M that state none and
   * must stay blank.
   * Order is longest-first because `hintOf` takes the FIRST match in table
   * order: `Premier II` must be read before `Premier`, and `Institutional
   * Premium` before the bare `Institutional`, or the specific class is eaten
   * by the general one — the same failure one level down. */
  ["premier ii", /\bpremier\s*(?:ii|2)\b/],
  ["institutional premium", /\binstitutional premium\b|\binstl?\s*prem\b|\bins\s*pre\b/],
  /* the specific arm must not also match the general one, or a class name
   * answers to both and set-membership can no longer separate them:
   * `Premier II Class` must not read as `premier`, and `Institutional Premium
   * Class` must not read as bare `institutional`. */
  ["premier", /\bpremier\b(?!\s*(?:ii|2)\b)/],
  /* numbered and Plus institutional classes, each its own class (2026-12-22):
   * read before bare `institutional`, which must not also answer to them. */
  ["institutional3", /\binstitutional3\b/], ["institutional2", /\binstitutional2\b/],
  ["institutional plus", /\binstitutional plus\b/],
  ["institutional", /\binstitutional\b(?!\s*(?:premium|select|plus)\b)|\binst\b/],
  ["investor", /\binvestor\b|\binv\b/],
  ["r6", /\br ?6\b/], ["r5", /\br ?5\b/], ["r4", /\br ?4\b/], ["r3", /\br ?3\b/],
  /* R-2 and R-1, 2026-12-22: American Funds registers both, and without them
   * `AMERICAN FUNDS AMERICAN BAL R1` could only ever read as unstated. `R-2E`
   * norms to `r 2e` and does not match (`\b` fails before the `e`). */
  ["r2", /\br ?2\b/], ["r1", /\br ?1\b/],
  /* THE F CLASSES, ADDED 2026-10-09 — and their absence is the R-6 miss
   * repeated on the same table. The comment above `[/\br (\d)\b/g, "r$1"]`
   * records that "the whole American Funds R-6 family failed the subset test"
   * and was fixed; F-1/F-2/F-3 were left out, so `AMERICAN THE NEW ECONOMY
   * FUND CL F2` resolved to NOTHING while `New Economy Fund Class A` answered
   * ANEFX from the same registrant. *A fix for one phrasing of a class is not
   * a fix for the class* — ninth instance, here met on a share-class letter.
   *
   * F-2 and F-3 are the advisory and retirement classes American Funds uses
   * throughout 401(k) menus, so this is not a corner of the registry: 97
   * published+served rows / 42 plans / 350,506 participants / $3.15B state an
   * F class and ALL 97 publish no ticker today.
   *
   * Safe in the only direction that matters: a class token can make a match
   * STRICTER or enable a correct one, never license a wrong class, because
   * class tokens are used for set-membership separation. A filed name carrying
   * a stray `F1` gains a class the series lacks and is REFUSED, which is the
   * harmless outcome. */
  /* `529` is a class WORD here, not a number: the registry carries
   * `Class 529-F-2` beside `Class F-2`, and without this arm both state
   * only `f2`, two candidates match a filing that says F-2, and the
   * answer falls through to an asterisk on Class A. */
  ["529", /\b529\b/],
  ["f3", /\bf ?3\b/], ["f2", /\bf ?2\b/], ["f1", /\bf ?1\b/],
  ["k6", /\bk ?6\b/],
  /* A BARE TRAILING CLASS LETTER IS A CLASS, 2026-12-22. Recordkeeper-
   * abbreviated 4i names end in the letter alone — `BLACKROCK TOTAL RETURN K`,
   * `JANUS HENDERSON ENTERPRISE N`, `T ROWE PRICE DIV GWTH FD I` — and the
   * arms below required `class k` / `k shares`, so the stated class was
   * invisible and the row fell to an unstated-class comparable (or, where the
   * registry carries one class, to that class AS FACT). `cl` is the same word
   * as `class` (`CL A`). The PIMCO registry spells its classes as the bare
   * letter (`A`, `C`, `R`), which the `^` arm now reads too. Only the LAST
   * token is read this way: a letter mid-name is part of the name. */
  ...["k", "z", "y", "i", "a", "c", "r", "n"].map((L) =>
    [L, new RegExp(`\\b(?:class|cl|cls) ${L}\\b|\\b${L} class$` + (/[kzi]/.test(L) ? `|\\b${L} shares?\\b` : ""))]),
];
/* …and the BARE trailing letter is read only when NOTHING ELSE in the name
 * states a class, because a trailing letter is also the commonest OCR debris
 * on this corpus: `Vanguard 500 Index Adm a`, `Columbia Small Cap Value II
 * Inst i`, `Hermes Institutional High Yield Bond Fund a` — 971 distinct
 * stored names / 1,101 rows end in a stray letter AFTER a stated class, and
 * reading it as a second class turned 971 exact answers into asterisks. */
// `Series I` / `Series II` are insurance-trust CLASS NAMES (John Hancock VIT
// registers `Series I` beside `Class I` of the same fund), so a letter after
// `series` is that word's numeral, not a class letter.
const TRAILING_CLASS = /(?:^|[\s\-–])(?<![Ss][Ee][Rr][Ii][Ee][Ss] )([KZYIACRN])\s*$/;
/* Words that change WHICH product a name refers to. A series may legitimately
 * be shorter than the filed name, but not by one of these. */
const DISCRIMINATORS = new Set(["value", "growth", "index", "blend", "international",
  "global", "small", "mid", "large", "short", "intermediate", "long", "income",
  "emerging", "developed", "aggressive", "conservative", "moderate", "inflation",
  "municipal", "corporate", "government", "treasury", "highyield", "high", "yield",
  "russell", "socially", "esg", "sustainable", "hedged", "unhedged"]);

/* The superset pass drops every filed word the series lacks, so any word that
 * changes WHAT THE FUND HOLDS has to be checked. DISCRIMINATORS alone was too
 * narrow: "PIMCO Commodity Real Return Strategy Fund" resolved to PRRIX, the
 * PIMCO REAL RETURN fund — a TIPS fund standing in for a commodities fund,
 * because neither "commodity" nor "strategy" was on the list. Asset class,
 * sector and region words all belong here. */
const ASSET_WORDS = new Set([...DISCRIMINATORS, "bond", "stock", "stocks", "equity",
  "equities", "money", "market", "return", "real", "estate", "reit", "tips", "balanced",
  "commodity", "commodities", "strategy", "strategies", "currency", "gold", "precious",
  "energy", "technology", "healthcare", "health", "utilities", "financial", "financials",
  "natural", "resources", "infrastructure", "convertible", "floating", "science",
  "world", "pacific", "europe", "european", "japan", "china", "asia", "asian",
  "dividend", "fixed", "allocation", "target", "retirement", "total", "core", "plus"]);

/* A WORD THAT SAYS WHAT A FUND HOLDS CAN NEVER BE EXCUSED AS A HOUSE WORD.
 *
 * The leftover check in the superset pass excuses a filed token when it is
 * part of a house name the filing states — which is right for `American Funds
 * Growth Fund of America`. But `house` is built from `MANAGERS`, and MANAGERS
 * is deliberately permissive: it is scraped from every registrant name in the
 * SEC file, so it holds `short term`, `smallcap`, `world` and `capital world`
 * beside `vanguard`. Those tokens then excused themselves, and the superset
 * pass dropped the very words that say WHICH product the filing means — the
 * exact failure the leftover check's own comment was written to prevent:
 *
 *   `Vanguard SmallCap Value Index Fund`            -> Vanguard VALUE Index
 *   `Vanguard Smallcap Index Fund Institutional`    -> Vanguard INSTITUTIONAL
 *                                                      Index, an S&P 500 fund
 *   `Vanguard Short-Term Inflation-Protected Sec…`  -> the INTERMEDIATE TIPS
 *                                                      fund
 *   `American Funds World Growth and Income Fund`   -> American Funds GROWTH
 *                                                      AND INCOME Portfolio
 *
 * Every one of those was returned with no issuer involved at all, so it is a
 * defect in `resolve` and not in how a caller composes the string.
 * The concatenated forms matter: a filing writes `SmallCap` as one token and
 * `small` and `cap` are both asset words, so the test has to try the splits. */
/* `cap` is not a discriminator on its own — "Cap" says nothing — but it is
 * half of one when a filing welds it: `SmallCap`, `MidCap`, `LargeCap`. It
 * belongs to the SPLIT test only, never to ASSET_WORDS itself, whose members
 * are judged whole elsewhere. */
const CONCAT_PART = new Set([...ASSET_WORDS, "cap", "caps"]);

/* VEHICLE NOUNS, for the magnet-key rule below. They are members of NOISE, so
 * `tokens()` throws them away on both sides before anything is compared — the
 * whole point of NOISE being that they carry no identity. `fund` and `funds`
 * are deliberately ABSENT: they are universal furniture, present in most
 * registered names and absent from most filed ones, so requiring them to
 * agree would refuse thousands of correct answers (`Fidelity Balanced Fund`
 * against a filed `Fidelity Balanced K`). What is left is the small set of
 * words a registrant uses to say this product is NOT the plain fund. */
const VEHICLE_NOUN = new Set(["portfolio", "portfolios", "trust", "trusts", "account", "accounts"]);
const vehiclesOf = (s) => new Set(norm(s).split(" ")
  .filter((w) => VEHICLE_NOUN.has(w)).map((w) => w.replace(/s$/, "")));
export function isAssetWord(w) {
  if (ASSET_WORDS.has(w)) return true;
  for (let i = 3; i <= w.length - 3; i++)
    if (CONCAT_PART.has(w.slice(0, i)) && CONCAT_PART.has(w.slice(i))) return true;
  return false;
}

/* Is `a` a SUBSEQUENCE of `b` — every token of `a` present in `b` IN THE SAME
 * RELATIVE ORDER, gaps allowed? The superset pass already establishes the SET
 * relation; this is the only thing it cannot see, and it is what separates
 * `Vanguard LifeStrategy 20/80` from its 80/20 sibling. Exported so a test can
 * pin it directly rather than only through `resolve`.
 *
 * GREEDY IS CORRECT HERE AND IS NOT CORRECT IN GENERAL: a greedy left-to-right
 * walk can fail a pair that a backtracking matcher would accept when `a`
 * repeats a token (`x y x` against `x x y`). The series keys this is asked
 * about are token sets by construction — `tokens(series).join(" ")` over names
 * that do not repeat a word — so the hazard is named rather than ignored, and
 * the function is only ever a TIE-BREAK, so a false `false` costs nothing it
 * was not already costing. */
export function subseqOf(a, b) {
  let i = 0;
  for (let j = 0; j < b.length && i < a.length; j++) if (b[j] === a[i]) i++;
  return i === a.length;
}

/* Share-class markers: words a filing adds that name a class, not a fund. */
const CLASS_MARK = /^(?:r[1-6]|f[123]|k6|cl|cls|[akyzcinr]|institutional[23]|inv|investor|adm|admrl|admiral|adv|advisor|institutional|instl|inst|premier|premium|retail|service|select|shares?)$/;
/* …and the subset of those that also NAME A SEPARATE SERIES, which is the only
 * reason the interrupting-token guard below exists. Measured, not guessed: on
 * the v189 store, restricting the guard to this word costs 954 names / 1,551
 * rows of previously-resolved holdings and keeps 569 names / 3,277 rows of
 * genuinely wrong ones. The words left out are the reason it is restricted —
 * `advisor` and `select` are ordinary parts of a fund's name (`Fidelity Select
 * Natural Resources`, `MassMutual Select Mid Cap Growth`, `Fidelity Adv Total
 * Bond Z`), and guarding on them withdrew correct answers, including some the
 * SEC's own class names would have excused had the filing not abbreviated
 * `Advisor` to `Adv`. */
const INTERRUPT_WORD = /^(?:institutional|instl|inst)$/;

const hintOf = (s) => { const t = norm(s); for (const [k, re] of CLASS_HINTS) if (re.test(t)) return k; return null; };
/* The REPRESENTATIVE class of an unstated-class comparable is chosen by the
 * hint as it was read before 2026-12-22 (`Class A`, never `A-Class` or a
 * bare `A`). Reading more class spellings must not re-pick which symbol an
 * asterisked row shows: that would move published comparables for no new
 * evidence about the row (measured: 61 names, Guggenheim `A-Class`, Royce
 * `A Class`). */
const LEGACY_REP = new Map([
  ["k", /\bclass k\b|\bk shares?\b/], ["z", /\bclass z\b|\bz shares?\b/], ["y", /\bclass y\b/],
  ["i", /\bclass i\b|\bi shares?\b/], ["a", /\bclass a\b/], ["c", /\bclass c\b/], ["r", /\bclass r\b/],

]);
const repHintOf = (s) => {
  const t = norm(s);
  for (const [k, re] of CLASS_HINTS) {
    if (k === "n" || k === "institutional3" || k === "institutional2" || k === "institutional plus") continue;
    if (k === "institutional" ? /\binstitutional\b(?!\s*(?:premium|select)\b)|\binst\b|\binstl\b|\binstitution\b/.test(String(s).toLowerCase())
      : (LEGACY_REP.get(k) || re).test(t)) return k;
  }
  return null;
};
/* EVERY class word a name states, not just the first one CLASS_HINTS happens
 * to list. `hintOf` returns the earliest match in table order, so "Principal
 * Real Estate Securities Instl R6" answered "institutional" — the table lists
 * it above r6 — and the Institutional ticker PIREX was returned AS FACT for a
 * holding whose filed name says R-6. The ticker is wrong and so is the fee
 * beside it, which is the whole reason the class is read at all. */
const hintsRaw = (s, registry) => {
  const t = norm(s);
  const hit = CLASS_HINTS.filter(([, re]) => re.test(t)).map(([k]) => k);
  if (hit.length) return hit;
  /* On the REGISTRY side only a class name that IS the bare letter (PIMCO's
   * `A`, `C`, `R`) reads this way: `Class ABLE-A` and `Class 529-A` end in a
   * letter too, and reading them as Class A tied American Funds' money
   * market three ways and asterisked AFAXX. */
  if (registry && !/^\s*[A-Z]\s*$/.test(String(s))) return hit;
  /* Read on the RAW string and UPPER CASE only: the debris letter is
   * lower case on this corpus (`Target Retirement 2050 Fund a`, `DFA
   * International Value a`, `Van Target Retire 2055 (i)`), the class letter
   * is not (`BLACKROCK TOTAL RETURN K`, `iShares S&P 500 Index A`). A
   * bracketed letter never reaches here — `hintsOf` strips brackets first
   * and the `)` blocks the anchor on its fallback. */
  const m = TRAILING_CLASS.exec(String(s));
  if (!m) return hit;
  const out = [m[1].toLowerCase()]; out.trailing = true;   // the weakest reading; see hintsOf
  return out;
};
/* A STATED CLASS IS "ABSENT" ONLY WHEN NO CLASS COULD BE WHAT THE FILER
 * WROTE. Recordkeepers abbreviate `Institutional` to `I` (every DFA
 * portfolio: `DFA US Targeted Value I` is the `- Institutional Class`, the
 * only class registered) and PIMCO's `Administrative` to `ADM`; read
 * literally, both would make 2,653 correct stored answers "absent". This is
 * a COMPATIBILITY test for the absence rule only — it never SELECTS a class,
 * so it cannot turn a comparable into an exact answer. */
/* The class words a filing STATES for the absence rule are the TRAILING
 * run of class words only — where a 4i schedule puts the class. Two things
 * that are NOT a statement about this row's class sit elsewhere: a LEADING
 * class word is the previous row's class rotated in front of this row's
 * name (`Admiral Shares Vanguard Target Retirement 2020`, whose only
 * registered class is Investor — recorded in CLAUDE.md as the commonest
 * collateral of a name repair), and a MID-NAME class word is often a fund's
 * former NAME (`Vanguard Admiral Treasury Money Market Fund` is VUSXX's old
 * name; `MassMutual Premier U.S. Government Money Market Fund` is MKSXX's).
 * A word outside the trailing run may still SELECT a class exactly as it
 * always has; it may not DEMOTE or REFUSE one. */
const TRAIL_CLASSISH = /^(?:admiral|adm|admrl|institutional|institution|instl|inst|ins|investor|inv|premium|prem|premier|plus|pl|select|shares?|class|cl|cls|fund|fd|fds|r-?[1-6]|[akizycnr]|k6|f-?[123]|(?:inst|instl|i)-?[23]|advisor|adv|service|retail|is)$/i;
const statedForAbsence = (filedName) => {
  const t = String(filedName).replace(/\([^)]*\)/g, " ").trim().split(/\s+/).map((w) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9-]+$/g, "")).filter(Boolean);
  let i = t.length; while (i > 1 && TRAIL_CLASSISH.test(t[i - 1])) i--;
  return i < t.length ? hintsOf(t.slice(i).join(" ")) : [];
};
const classCompatible = (k, className) => {
  const h = regHintsOf(className);
  if (h.includes(k)) return true;
  if (k === "i" || k === "institutional") return h.some((x) => x === "i" || x.startsWith("institutional"));
  if (k === "admiral") return /\badministrative\b|\badmin\b/.test(norm(className));
  return false;
};
/* A CLASS WORD INSIDE PARENTHESES LOSES TO ONE OUTSIDE THEM, because a 4i
 * schedule's parentheses are usually a FOOTNOTE MARKER and not a class.
 * `Invesco Diversified Dividend Fund R5 Class (i)` states R-5 in the open and
 * carries a footnote `(i)`; norm strips the brackets, `\bclass i\b` then
 * matched, and the R-5 ticker DDFIX was replaced by Class A behind an
 * asterisk — a correct answer lost to a marker this project has already
 * recorded costing 1.17M readers in another guise. Where the brackets hold the
 * only class word there is nothing to prefer, so the full name is used. */
const hintsOf = (s, registry) => {
  const open = hintsRaw(String(s).replace(/\([^)]*\)/g, " "), registry);
  if (open.length && !open.trailing) return open;
  /* A bare trailing letter outside brackets loses to a class WORD inside
   * them: `Principal Funds Inc. Small Cap Growth Fund I (Instl Class)` ends
   * in the series' own roman numeral, and the bracket states the class. */
  const full = hintsRaw(s, registry);
  if (full.length && !full.trailing) return full;
  return open.length ? open : full;
};
const regHintsOf = (s) => hintsOf(s, true);

/* Manager vocabulary, derived from the SEC entity names rather than hand-listed
 * so it covers every registrant in the file. A token counts as a manager word
 * when it leads an entity name and is not a generic finance word. */
const MANAGERS = new Set();

/* ---------- THE HOUSE A REGISTRANT SELLS UNDER, FROM ITS OWN N-CEN ----------
 * 2026-11-17. The manager gate can only test `managerPhrase(REGISTRANT)` and
 * `managerPhrase(SERIES)`, and `filedMgrs` is drawn from MANAGERS, which is
 * built from REGISTRANT LEGAL NAMES alone — the fault the gate's own comment
 * at `resolve` names as "unreachable BY CONSTRUCTION". PGIM is the largest
 * live instance: every one of the 138 PGIM series is REGISTERED under an
 * entity still legally named `PRUDENTIAL …` or `TARGET PORTFOLIO TRUST`, so
 *
 *   resolve("PGIM Total Return Bond Fund Class R6")            -> null
 *   resolve("Prudential PGIM Total Return Bond Fund Class R6") -> PTRQX
 *
 * and a filing writes the brand, never the trust. 11,494 published+served rows
 * / 9,465 plans / 10,807,278 readers publish no symbol for a PGIM holding.
 *
 * ***THE OBVIOUS ROUTE WAS MEASURED AND REFUTED, so it is recorded rather than
 * retried: THERE IS NO REGISTRANT RENAME.*** `data.sec.gov/submissions/
 * CIK<10>.json` carries `formerNames` as structured data, it was read for all
 * 29 registrants, and **0 of them has ever been named PGIM** — the two that
 * are (`PGIM ETF TRUST`, `PGIM Rock ETF Trust`) were incorporated that way and
 * carry no former name at all. What renamed in 2019 was the SERIES, and the
 * registry already carries the new names, so a former-NAME map of any shape is
 * inert here BY CONSTRUCTION. *A queued prescription names a STAGE as well as a
 * fix, and this one had the symptom right and the stage wrong.*
 *
 * SO THE SOURCED FACT IS NOT A RENAME BUT AN ADVISER. Each registrant states,
 * on its own most recent **Form N-CEN** — the SEC's annual report for a
 * registered fund, structured XML, one field —
 *   <investmentAdviserName>PGIM INVESTMENTS LLC</investmentAdviserName>
 *   <investmentAdviserCrdNo>000105670</investmentAdviserCrdNo>
 *   <investmentAdviserFileNo>801-31104</investmentAdviserFileNo>
 * and that is the whole claim: this registrant's funds are PGIM's. Read for
 * all 29, **one adviser each, ONE CRD across all 29, no sub-adviser named on
 * any of them**, filings dated 2025-12-11 .. 2026-11-16. Source URL per row is
 *   https://www.sec.gov/Archives/edgar/data/<cik>/<accession-no-dashes>/primary_doc.xml
 * and `data.sec.gov` plus `www.sec.gov/Archives` both answered 200 here.
 *
 * AND THE SAFETY PROPERTY IS A MEASUREMENT IN BOTH DIRECTIONS, over the whole
 * 12,328-key registry, not an argument:
 *   (a) PGIM-named series at a registrant OUTSIDE this list: **0**
 *   (b) non-PGIM-named series AT a registrant IN this list:  **0**
 * So `pgim` reaches exactly these 138 series and nothing else, and the bucket
 * is SINGLE-HOUSE by the same standard `houseLeads` demands — which that test
 * cannot see, because it asks whether each registrant is NAMED after the token
 * and these are named after the parent company (`pgim` -> {prudential:66,
 * target:3, pgim:69}, the cost its own comment names).
 *
 * `assertRegistrantHouses` throws if a key stops naming a live registrant, so a
 * registry refresh that renames one reddens a gate instead of going quietly
 * inert — the `assertFamily` precedent in `lib-af-abbrev.mjs`.
 *
 * ENUMERATED BY WHOLE REGISTRANT NAME, deliberately. A generic `pgim ->
 * prudential` token rewrite is the "token added to a closed vocabulary"
 * move this record warns about: it would also reach `PGIM Rock ETF Trust`'s 42
 * buffer ETFs and any future registrant whose name merely contains the string,
 * with no filing behind it. The blast radius of a line here is the registrant
 * it names. Columns: registrant (as `sec-funds.json` spells it), house token,
 * CIK, N-CEN accession, filing date. */
export const REGISTRANT_HOUSES = [
  ["PGIM ETF TRUST",                                   "pgim", "0001727074", "0000940400-26-042128", "2026-11-16"],
  ["PGIM Rock ETF Trust",                              "pgim", "0001992104", "0000940400-26-000178", "2026-01-13"],
  ["PRUDENTIAL GLOBAL TOTAL RETURN FUND, INC.",        "pgim", "0000793159", "0000940400-26-000153", "2026-01-13"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 12",              "pgim", "0001051562", "0000940400-26-023400", "2026-06-11"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 16",              "pgim", "0001067442", "0000940400-26-000154", "2026-01-13"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 18",              "pgim", "0001052118", "0000940400-26-002995", "2026-02-10"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 2",               "pgim", "0001099692", "0000940400-26-039269", "2026-10-13"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 3",               "pgim", "0001104631", "0000940400-26-016195", "2026-05-12"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 4",               "pgim", "0000807394", "0000940400-26-042134", "2026-11-16"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 5",               "pgim", "0001090155", "0000940400-26-039268", "2026-10-13"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 6",               "pgim", "0000746518", "0000940400-26-042129", "2026-11-16"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 7",               "pgim", "0000803191", "0000940400-26-042131", "2026-11-16"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 8",               "pgim", "0000887991", "0000940400-25-012227", "2025-12-11"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS 9",               "pgim", "0001070287", "0000940400-26-000151", "2026-01-13"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS, INC.",           "pgim", "0000949512", "0000940400-25-012226", "2025-12-11"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS, INC. 10",        "pgim", "0001035018", "0000940400-26-000160", "2026-01-13"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS, INC. 14",        "pgim", "0000717819", "0000940400-26-016196", "2026-05-12"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS, INC. 15",        "pgim", "0000278187", "0000940400-26-042130", "2026-11-16"],
  ["PRUDENTIAL INVESTMENT PORTFOLIOS, INC. 17",        "pgim", "0000929523", "0000940400-26-000155", "2026-01-13"],
  ["PRUDENTIAL JENNISON BLEND FUND, INC.",             "pgim", "0000356683", "0000940400-26-042133", "2026-11-16"],
  ["PRUDENTIAL JENNISON MID-CAP GROWTH FUND, INC.",    "pgim", "0001022624", "0000940400-26-042132", "2026-11-16"],
  ["PRUDENTIAL JENNISON NATURAL RESOURCES FUND, INC.", "pgim", "0000816753", "0000940400-26-000152", "2026-01-13"],
  ["PRUDENTIAL JENNISON SMALL CO FUND, INC.",          "pgim", "0000318531", "0000940400-25-012225", "2025-12-11"],
  ["PRUDENTIAL NATIONAL MUNI FUND, INC.",              "pgim", "0000314612", "0000940400-26-042135", "2026-11-16"],
  ["PRUDENTIAL SECTOR FUNDS, INC.",                    "pgim", "0000352665", "0000940400-26-002994", "2026-02-10"],
  ["PRUDENTIAL SHORT-TERM CORPORATE BOND FUND, INC.",  "pgim", "0000834126", "0000940400-26-010051", "2026-03-13"],
  ["PRUDENTIAL WORLD FUND, INC.",                      "pgim", "0000741350", "0000940400-26-000156", "2026-01-13"],
  ["Prudential Government Money Market Fund, Inc.",    "pgim", "0000067590", "0000940400-26-039267", "2026-10-13"],
  ["TARGET PORTFOLIO TRUST",                           "pgim", "0000890339", "0000940400-26-039264", "2026-10-13"],
];
const REGISTRANT_HOUSE = new Map(REGISTRANT_HOUSES.map(([reg, house]) => [reg, house]));

/* THE GATE ON THE MAP, on `assertFamily`'s precedent: a sourced entry whose
 * registrant the registry no longer carries is INERT, and an inert entry reads
 * exactly like a working one. It also re-asserts, over whatever registry is
 * loaded, the two-directional property the map's whole safety argument rests
 * on — so a refresh that gives some OTHER house a `PGIM …` series reddens here
 * rather than laundering one house's fund onto another's name.
 *
 * Returns the number of entries checked, so a caller printing it cannot report
 * a silent zero. Called by `gen-sec-tickers.mjs` and `sec-tickers-test.mjs`,
 * NOT by `buildIndex`: a throw inside the index builder would also stop
 * `audit-data` and the merge, and the thing being protected is the published
 * table, not the data pipeline. */
export function assertRegistrantHouses(idx) {
  if (!idx || !idx.entities) throw new Error("assertRegistrantHouses: index carries no entity set");
  const missing = REGISTRANT_HOUSES.filter(([reg]) => !idx.entities.has(reg)).map(([reg]) => reg);
  if (missing.length)
    throw new Error(`assertRegistrantHouses: ${missing.length} sourced registrant(s) are absent from the registry, so their entry is INERT: ${missing.join(" | ")}`);
  const byHouse = new Map();
  for (const [, h] of REGISTRANT_HOUSES) byHouse.set(h, (byHouse.get(h) || 0) + 1);
  for (const [house] of byHouse) {
    const re = new RegExp(`\\b${house}\\b`, "i");
    const outside = [], inside = [];
    for (const [key, list] of idx.bySeries) for (const c of list) {
      const named = re.test(c.series);
      const sourced = REGISTRANT_HOUSE.get(c.entity) === house;
      if (named && !sourced) outside.push(`${c.entity} :: ${c.series}`);
      if (!named && sourced) inside.push(`${c.entity} :: ${c.series}`);
      void key;
    }
    if (outside.length)
      throw new Error(`assertRegistrantHouses: ${[...new Set(outside)].length} series NAME "${house}" at a registrant that is not sourced to it — the house no longer identifies one adviser: ${[...new Set(outside)].slice(0, 5).join(" | ")}`);
    if (inside.length)
      throw new Error(`assertRegistrantHouses: ${[...new Set(inside)].length} series at a sourced "${house}" registrant do NOT name it, so the key reaches series the source does not cover: ${[...new Set(inside)].slice(0, 5).join(" | ")}`);
  }
  return REGISTRANT_HOUSES.length;
}
const GENERIC_LEAD = new Set(["etf", "etfs", "variable", "insurance", "mutual", "funds",
  "american", "global", "national", "first", "us", "u", "core", "total",
  "government", "income", "growth", "value", "equity", "bond", "index", "international", "capital",
  "select", "strategic", "advisors", "advisor", "investors", "investment", "investments", "target",
  "retirement", "large", "small", "mid", "short", "long", "high", "real", "new", "north"]);

/* A manager is a PHRASE long enough to name a house, and a one- or two-letter
 * "manager" names every house. Taking the entity's leading token alone put
 * "t" (from "T. Rowe Price Growth Stock Fund, Inc."), "j", "x", "m" and the
 * English word "for" (from "TRUST FOR PROFESSIONAL MANAGERS") into the
 * vocabulary. "t" is a token of every normalized T. Rowe Price name, so the
 * manager gate below admitted the entire index for every T. Rowe Price
 * holding in the universe — the gate was doing nothing exactly where it was
 * most needed. Extend the phrase until it is distinctive: keep taking tokens
 * while the phrase so far is generic or three characters or shorter.
 *
 * The phrase is built from the entity name WITHOUT the NOISE list applied,
 * because "funds" is noise inside a series name but is half the house name in
 * "American Funds". Stripping it produced the phrase "american target date"
 * for the American Funds Target Date Retirement Series, which no filed name
 * contains (the vintage year sits between "funds" and "target"), and the whole
 * 20k-row family failed the gate. Filed names are matched against the same
 * un-stripped normalization, so both sides keep the house word. */
export const STRUCTURAL = new Set(["trust", "trusts", "fund", "funds", "portfolio", "portfolios",
  "series", "company", "companies", "group", "the", "of", "for", "and", "inc", "llc", "lp",
  "plc", "corporation", "corp", "holdings", "shares", "class", "account", "ii", "iii", "iv"]);
/* Share-class and role words. A registrant named "INSTITUTIONAL FIDUCIARY
 * TRUST" contributed the single-token manager "institutional", which is a
 * token of every institutional share class in the universe -- the same failure
 * as "t" and "bond fund", one level along. These extend to a second token
 * rather than being dropped, so that registrant stays usable as "institutional
 * fiduciary" while the bare word stops naming every house. */
export const CLASS_WORDS = new Set(["institutional", "investor", "premier", "premium", "advisor",
  "advisors", "adviser", "retail", "service", "services", "fiduciary", "admiral", "select",
  "administrative", "signal", "founders", "flagship"]);
/* Words that describe what a fund HOLDS. A registrant named after its own
 * product ("BOND FUND OF AMERICA", "INCOME FUND OF AMERICA") yields a phrase
 * made only of these, and such a phrase names no house — "bond fund" matched
 * the filed "High Yield Bd Fund", which states no manager at all, and handed
 * it a ticker. Same failure as the single-letter "t", one level up. A phrase
 * built entirely from description is rejected; a single long token is kept,
 * because that is how genuine houses whose name is also a word appear
 * ("Russell", "Oakmark"). */
export const DESCRIPTIVE = new Set([...DISCRIMINATORS, "bond", "stock", "stocks", "equity",
  "equities", "money", "market", "return", "estate", "cap", "balanced", "date",
  "dividend", "fixed", "opportunity", "opportunities", "asset", "allocation",
  "target", "retirement", "total",
  /* `term` belongs here for the same reason every other word does, and leaving
   * it out cost 232 rows. `managerPhrase("Short-Term Bond Fund")` extends past
   * the generic lead `short` to `short term`, and that two-word phrase is not
   * ALL-descriptive only because `term` was missing from this set — so it was
   * kept as a manager. HOMESTEAD FUNDS INC registers its series under the bare
   * name `Short-Term Bond Fund`, so its manager keys became ["homestead",
   * "short term"], and `short term` is a token of EVERY house's short-term
   * bond fund. The manager gate then admitted Homestead for Vanguard, Victory,
   * TIAA-CREF, PIMCO, Allspring, Virtus, Schwab and American Funds holdings,
   * and HOSBX was published as fact on 171 of them. */
  "term"]);
function managerPhrase(entity) {
  const t = norm(entity).split(" ").filter(Boolean);
  if (!t.length) return null;
  let n = 1;
  // extend while the phrase so far cannot stand for a house on its own
  while (n < 3 && t.length > n
    && (t.slice(0, n).join(" ").length <= 4
      || (n === 1 && (GENERIC_LEAD.has(t[0]) || STRUCTURAL.has(t[0]) || CLASS_WORDS.has(t[0]))))) n++;
  const parts = t.slice(0, n);
  const p = parts.join(" ");
  if (parts.length > 1 && parts.every((w) => DESCRIPTIVE.has(w) || STRUCTURAL.has(w))) return null;
  return p.length >= 5 || p.includes(" ") ? p : null;
}

export function buildIndex(indexPath) {
  const j = JSON.parse(fs.readFileSync(indexPath, "utf8"));
  /* ENTITY REFERENCES ARE DECODED ONCE, HERE, AND EVERY LATER PASS READS THE
   * DECODED ROWS — so the series key, the manager phrases, the `words` witness
   * and the house-lead test cannot disagree about what the registry says. Doing
   * it at the point of use instead would have left `words` holding `amp` and
   * `reg` as registry-attested "words", which is the witness that licenses a
   * JOIN; a half-applied decode is how one repair feeds another's mistake.
   *
   * It is applied in the INDEX rather than only at ingest deliberately: the
   * committed `sec-funds.json` is the shipped artifact and SEC is reachable only
   * from Actions, so decoding here is what makes the existing file resolve
   * correctly with no re-fetch. `fetch-sec-funds.mjs` decodes too, so a future
   * rebuild stops carrying them at all — and this stays, because a stored file
   * that was correct once is not thereby correct forever. */
  const funds = j.funds.map((r) => [decodeEntities(r[0]), r[1], r[2], decodeEntities(r[3])]);
  // series key -> [{ticker, className, hint, entity}]
  const bySeries = new Map();
  for (const [name, ticker, , className] of funds) {
    const [entity, series] = String(name).includes(" :: ") ? String(name).split(" :: ") : ["", String(name)];
    const key = tokens(series).join(" ");
    if (!key) continue;
    const list = bySeries.get(key) || [];
    /* The manager keys are the registrant's own name and the name the SERIES
     * LEADS with -- never a name appearing anywhere inside the series. A fund
     * sponsored by one house and sub-advised by another puts the sub-adviser
     * mid-name ("Virtus DFA 2015 Target Date Retirement Income Fund"), and a
     * substring test read that as Dimensional's own fund. It is Virtus's, at
     * Virtus's fee. Same failure as "Empower T. Rowe Price Mid Cap Growth". */
    /* The sourced house joins the registrant's own phrase rather than replacing
     * it, so every answer the gate gives today still passes: `Prudential PGIM
     * Total Return Bond R6` keeps working through `prudential` and `PGIM Total
     * Return Bond R6` now works through `pgim`. It is NOT run through
     * `managerPhrase`, which would return null for `pgim` — a four-letter
     * single word fails its `p.length >= 5 || p.includes(" ")` floor, and that
     * floor is about DERIVING a phrase from a legal name, not about a token a
     * filing is sourced to state. */
    const house = REGISTRANT_HOUSE.get(entity);
    list.push({ ticker, className: className || "", hint: repHintOf(className || ""), entity, series,
      mgrKeys: [managerPhrase(entity), managerPhrase(series), house].filter(Boolean) });
    bySeries.set(key, list);
  }
  // Inverted index on the series' LEADING token (the manager/family word).
  // Without it the superset pass is 1.25M filed rows x 29k series and simply
  // does not finish; with it a filed name only considers series from a manager
  // whose name it actually contains.
  const byLead = new Map();
  for (const [key, list] of bySeries) {
    const st = key.split(" ");
    const arr = byLead.get(st[0]) || [];
    arr.push([st, list]);
    byLead.set(st[0], arr);
  }
  for (const arr of byLead.values()) arr.sort((a, b) => b[0].length - a[0].length);
  /* THE SUPERSET SCORE IS A PACKED INTEGER AND A FIELD THAT OVERFLOWS CHANGES
   * THE RANKING SILENTLY. `(9-left)*1e9 + st.length*1e6 + chars*10 + inOrder`
   * only means what it says while `chars*10 < 1e6` and `st.length*1e6 < 1e9`,
   * so the two bounds are ASSERTED over the registry that is actually loaded
   * rather than assumed from the names in it. A registry refresh that
   * registers a 100,000-character series name reddens here instead of
   * reordering two funds with nothing to see. */
  let maxTok = 0, maxChars = 0;
  for (const key of bySeries.keys()) {
    const st = key.split(" ");
    if (st.length > maxTok) maxTok = st.length;
    if (key.length - st.length + 1 > maxChars) maxChars = key.length - st.length + 1;
  }
  if (maxTok >= 1000 || maxChars >= 100000)
    throw new Error(`match-sec-tickers: a series key exceeds the superset score's field widths (max ${maxTok} tokens / ${maxChars} chars); widen the multipliers in resolve() before trusting any ranking`);
  // Series carrying a vintage year, bucketed by that year, for the year-pinned
  // pass in resolve(). Keeps that pass to a few dozen candidates instead of
  // every series in the file.
  const byYear = new Map();
  for (const [key, list] of bySeries) {
    const st = key.split(" ");
    for (const w of st) {
      if (!/^(19|20)\d\d$/.test(w)) continue;
      const arr = byYear.get(w) || [];
      arr.push([st, list]);
      byYear.set(w, arr);
      break;
    }
  }
  // "American Funds" and "American Century" are real managers even though
  // "american" is a generic lead -- a two-word manager phrase is kept whole.
  // Managers are PHRASES, not words. Taking the second token when the first is
  // generic put "growth" in the vocabulary (from "AMERICAN GROWTH TRUST"), and
  // "growth" then satisfied the manager gate for "American Funds The Growth
  // Fund of America" -- which resolved to the wrong fund entirely -- and for
  // the manager-less "Large Cap Growth II". A phrase cannot do that: the filed
  // name must literally contain "american growth" to match that registrant.
  for (const [name] of funds) {
    const p = managerPhrase(String(name).split(" :: ")[0]);
    if (p) MANAGERS.add(p);
  }
  /* A SOURCED HOUSE IS ALSO A MANAGER THE FILED NAME MAY STATE. Without this
   * the key added to `mgrKeys` above is unreachable — `filedMgrs` is drawn
   * from MANAGERS alone, which is the very fault the map exists to repair, and
   * adding the key without the vocabulary would have read as a working change
   * with a 0-row delivery. */
  for (const [reg, house] of REGISTRANT_HOUSES) if (REGISTRANT_HOUSE.has(reg)) MANAGERS.add(house);
  /* THE REGISTRY'S OWN WORDS, for the join repair below: every token of three or
   * more letters the SEC spells as ONE word anywhere in a registrant, series or
   * share-class name. It is the SAME witness v529's all-caps arm uses to REFUSE
   * splitting `SMALLCAP`, read here in the opposite direction to license JOINING
   * `Small Cap` — one witness, both directions.
   *
   * THREE LETTERS, AND SIX SHIPPED FIRST AND WAS REFUTED BY ITS OWN CONTROL.
   * Six looked safe — "a shorter join is not evidence of anything" — and at a
   * six-letter floor the witness changed 0 verdicts, which made it decoration.
   * Lowered to one letter on the SEAM it then refused 135 correct repairs in 80
   * plans, every one a broken font splitting a SHORT word: `M id` -> Mid,
   * `C ap` -> Cap, `Stoc k` -> Stock, `DF A` -> DFA, `FID GNM A` -> GNMA,
   * `Ins T` -> Inst. A guard can fire in the WRONG DIRECTION, and only the
   * whole-store control shows which.
   *
   * AND IT READS THE CLASS-NAME COLUMN TOO, which the first version did not —
   * so `Class`, `Inst` and `Admiral` were missing from a set meant to be "the
   * registry's own spelling", and the control named them: `C lass R5`,
   * `Clas s R6`, `CLA SS R6` all stood refused. Half a registry is not the
   * registry. */
  const words = new Set();
  for (const row of funds)
    for (const field of [row[0], row[3]])
      for (const t of String(field || "").split(/[^A-Za-z]+/))
        if (t.length > 2) words.add(t.toLowerCase());
  /* WHICH SERIES-LEADING TOKENS NAME A HOUSE, asked of the registry and of
   * nothing else, for the manager-gate arm in `resolve` below.
   *
   *   A SERIES-LEADING TOKEN IS A HOUSE WHEN EVERY REGISTRANT THAT REGISTERS A
   *   SERIES UNDER IT IS ITSELF NAMED AFTER IT.
   *
   * 234 of 1,256 series-leading tokens qualify. No vocabulary and no threshold:
   * `mfs` -> {mfs}, `vanguard` -> {vanguard}, `dodge` -> {dodge}, while
   * `floating` -> {variable, john}, `short` -> {russell, permanent, john,
   * american, glenmede} and `american` -> {american, john, morgan, tidal, etf}.
   *
   * TWO SIMPLER RULES WERE WRITTEN FIRST AND EACH WAS REFUTED BY READING ITS
   * OWN OUTPUT, which is why this one is shaped the way it is:
   *   - "the series leads with its OWN registrant's leading token" is satisfied
   *     for free by a registrant named after its product, and admitted
   *     `American Funds Washington Mutual R6` -> AMERICAN MUTUAL FUND, a
   *     DIFFERENT FUND.
   *   - "the series-leading token is RARE across registrants" measures rarity
   *     and not house-ness, and admitted `BlackRock Floating Rate Income
   *     Portfolio Class K` -> John Hancock's `Floating Rate Income Fund`.
   *   - "the token leads SOME registrant" is polluted by registrants named
   *     after products, and admitted `{Goldman Sachs} Short Duration Fund` ->
   *     American Century's `SHORT DURATION FUND`.
   *
   * AND IT CARRIES A SAFETY PROPERTY THE GATE OTHERWISE SUPPLIES BY HAND: a
   * bucket is shared by every registrant with the same series key, and the
   * gate's own comment records a DFA filing satisfying it while an American
   * Century class was handed back. Under this test every registrant in the
   * bucket is named after the same word, so the bucket is SINGLE-HOUSE by
   * construction and no competitor's class can be returned.
   *
   * COST NAMED: a house that renamed, or registers under two brands, fails it
   * — `pgim` -> {prudential, target, pgim}, `ab` -> {ab, bernstein}, `nuveen`
   * -> {nuveen, tiaa, nushares}. Refusing a repair is the safe direction. */
  const leadRegs = new Map();
  for (const [name] of funds) {
    const s = String(name);
    if (!s.includes(" :: ")) continue;
    const [ent, ser] = s.split(" :: ");
    const st = tokens(ser), et = norm(ent).split(" ").filter(Boolean);
    if (!st.length || !et.length) continue;
    if (!leadRegs.has(st[0])) leadRegs.set(st[0], new Set());
    leadRegs.get(st[0]).add(et[0]);
  }
  const houseLeads = new Set();
  for (const [t, regs] of leadRegs) if (regs.size === 1 && regs.has(t)) houseLeads.add(t);
  /* ticker -> the series it is registered under, for resolveFiledTicker below.
   * The symbol is the key here rather than a derived name, which is the one
   * place in this file where a lookup is exact by construction. */
  const byTicker = new Map();
  for (const [name, ticker, , className] of funds) {
    if (!ticker) continue;
    const [entity, series] = String(name).includes(" :: ") ? String(name).split(" :: ") : ["", String(name)];
    byTicker.set(String(ticker).toUpperCase(), { ticker, entity, series, className: className || "" });
  }
  const entities = new Set();
  for (const [name] of funds) if (String(name).includes(" :: ")) entities.add(String(name).split(" :: ")[0]);
  return { bySeries, byLead, byYear, byTicker, words, houseLeads, entities, managers: MANAGERS, memo: new Map(), generated: j.generated, source: j.source, rows: funds.length, indexPath };
}

/* THE FILING PRINTS THE TICKER, SO READING IT IS READING THE FILING.
 *
 * `VITSX - Vanguard Total Stock Market Index Inst.` publishes VTSAX, the
 * ADMIRAL class; `MWTSX - Metropolitan West Total Return Cl P` publishes MWTIX,
 * Class I; `MEIJX - MFS Value Fund Cl R4` publishes MEIKX, R6. In every case
 * the filer has typed the symbol of the exact share class it holds and we
 * answer with a different one — this record's own share-class defect, with the
 * answer sitting in the filed text.
 *
 * It is the one route out of that problem that needs no source the project
 * lacks. A fee is SOURCED and never derived, and a share class cannot be
 * inferred from a name that does not state one; but a symbol the filing prints
 * states the class exactly, and using it adds no claim of ours.
 *
 * THE NAIVE RULE IS DEAD AND A CONTROL KILLED IT: `INDEX` IS a registered
 * ticker (CYBER HORNET S&P 500 and Bitcoin 75/25 Strategy ETF), so one of the
 * commonest words in a fund's name is a symbol, and "a five-letter token that
 * is registered" would read it as one. Two structural conditions survive, and
 * neither is a vocabulary:
 *
 *   (1) the symbol must LEAD the name. A filer writing the ticker writes it
 *       first, in its own column or ahead of the name; a word that merely
 *       happens to be a symbol sits anywhere.
 *   (2) the registered SERIES must share a content word with the REMAINDER —
 *       the filing corroborating its own symbol. `INDEX`'s series shares
 *       nothing with `Fund Institutional Plus Shares` and is refused.
 *   (3) that shared token must be a WORD — three letters or more, no digits.
 *       The first draft had only (1) and (2) and `INDEX` still got through
 *       TWICE: `INDEX TR 500 ADMIRAL SHS` corroborated on the numeral `500`
 *       against CYBER HORNET S&P 500, and `INDEX R6 Fid Infl-P Bd Idx` on the
 *       single letter `p` out of `S&P`. A digit and a letter are the two things
 *       a fund name is full of and neither identifies a fund. Caught by reading
 *       the transformations, not by the control, which had pinned the one
 *       spelling of the collision I had already imagined.
 *
 * Condition (2) asks only the registrant and the series, never the CLASS name:
 * a class word agreeing proves nothing about which fund is meant, and the
 * whole point of the symbol is that it already states the class. The stop set
 * is `VEHICLE_WORD` — an existing vocabulary, used here for the same reason
 * `leadManager` uses it — so a shared `fund`, `index` or `trust` cannot
 * corroborate anything.
 *
 * 1,232 rows already AGREE with the symbol they print, which is the control
 * that this shape is common and usually read right. */
const FILED_TICKER_LEAD = /^([A-Z]{5})\b/;
/* Lifted to module scope so BOTH filed-symbol arms ask one question. It was
 * local to `resolveFiledTicker`; the trailing arm below needs the identical
 * split, and a second copy of a rule is how two copies disagree. */
const ftContent = (str) => tokens(str).filter((w) => /^[a-z]{3,}$/.test(w) && !VEHICLE_WORD.has(w));
export function resolveFiledTicker(idx, filedName) {
  if (!idx || !idx.byTicker) return null;
  const s = String(filedName || "").trim();
  const m = FILED_TICKER_LEAD.exec(s);
  if (!m) return null;
  const rec = idx.byTicker.get(m[1]);
  if (!rec) return null;
  const own = new Set([...ftContent(rec.entity), ...ftContent(rec.series)]);
  if (!own.size) return null;
  for (const w of ftContent(s.slice(m[1].length))) if (own.has(w)) return rec.ticker;
  return null;
}

/* THE SAME SYMBOL IN THE OTHER POSITION — `Fidelity Contrafund K6 (FLCNX)`.
 *
 * `resolveFiledTicker` is anchored on the symbol LEADING the name, and that
 * anchor is load-bearing: it is what stops a word that merely happens to be a
 * registered symbol (`INDEX`) being read as one. So the trailing parenthetical
 * is outside it BY CONSTRUCTION, not by oversight — and it is the whole of
 * what `audit-data`'s repaired `ticker-conflict` check still finds, 15 of 15.
 * A fix for one POSITION of a class is not a fix for the class.
 *
 * THE EXTENSION NEEDS NO NEW PREDICATE, WHICH IS THE WHOLE DESIGN: rotate the
 * parenthetical to the front and ask the SHIPPED function, so all three of its
 * conditions apply unchanged and nothing is restated. A rotation also DELETES
 * NOTHING — the bound a strip never has.
 *
 * Measured whole-store: 659 rows resolve, and on 0 of them does
 * `resolveFiledTicker` already answer, so the arm is ADDITIVE BY MEASUREMENT
 * and not merely by argument. 186 of the 659 AGREE with the symbol the page
 * already publishes, which is the control that the shape is read right.
 *
 * AND IT CARRIES ONE GUARD THE LEADING ARM DOES NOT, because the population
 * forced it: St. Jude Children's Research files `Vanguard Total Bond Market
 * Index Fund Institutional (VBITX)` and the registry says VBITX is the
 * SHORT-TERM bond fund while VBTIX is Total Bond Market. The filer TRANSPOSED
 * TWO LETTERS, so the rotation alone would publish a different FUND to 11,703
 * readers. v528's recorded principle does not cover it and the difference is
 * exact: its named cost is "the filer wrote both and the symbol is the more
 * precise", and every case behind that sentence is a share-CLASS disagreement
 * WITHIN one fund. A transposition names a different fund, where the symbol is
 * not more precise but wrong.
 *
 * THE GUARD IS A CONTRADICTION TEST AND NOT A CORROBORATION TEST, and that
 * distinction is what three earlier candidates died on. Ask the filer's WORDS
 * what fund they name, independently of the symbol, and refuse only when they
 * name one INCOMPATIBLE with the symbol's — neither series' content tokens a
 * subset of the other's. It is silent when the words resolve to nothing, which
 * is the whole GAIN population's shape, so it costs neither the renames nor
 * the abbreviations:
 *
 *   `TIAA-CREF LIFECYCLE INDEX 2030 INSTL (TLHIX)` — the words name no
 *       registered fund (the series is now `Nuveen Lifecycle Index 2030`), so
 *       there is nothing to contradict and the rename family survives.
 *   `Target Retire 2045 Inv (VTIVX)`, `Federated GOVT Obligations PRM (GOFXX)`
 *       — abbreviated past recognition, likewise silent.
 *   `Fidelity Contrafund K6 (FLCNX)` — the words resolve to the SAME series.
 *       The K6 family is this arm's main prize and it is KEPT.
 *
 * THREE SIMPLER GUARDS WERE BUILT AND KILLED BY THEIR WHOLE-POPULATION COST,
 * recorded so they are not retried. (a) Requiring a shared token the SERIES
 * carries and the ENTITY does not — *refuses `Fidelity Contrafund K6`*, because
 * `contrafund` is in both, so it destroys the main prize; it was "correct on
 * all four pinned cases" only because K6 was never pinned. (b) Requiring no
 * series token to be ABSENT from the filed name — refuses 71 of the 186 AGREE
 * rows, i.e. 38% of the rows whose answer we independently know, because the
 * registry abbreviates and renames too. (c) Requiring the symbol's series to
 * EQUAL the series the name resolves to — refuses the K6 family again, that
 * being the entire point of the K6 defect.
 *
 * The contradiction test refuses 2 rows of 659 and **0 of the 186 AGREE rows**,
 * against 29 and 71 for (a) and (b). Both refusals are read: St. Jude's
 * transposition, and `Fidelity Freedom Index 2055 Fund Investor Class (FIDFX)`
 * where FIDFX registers as `Fidelity Mid Cap Value Fund` (941 ppl) — a second
 * instance of exactly the class the guard was written for, which the guard
 * found rather than the reading.
 *
 * FAILS OPEN: the guard only ever removes rows from this arm, and this arm
 * only ever fills a blank. */
const FILED_TICKER_TRAIL = /\(\s*([A-Z]{5})\s*\)\s*$/;
/* A WELDED VALUE COLUMN IS NOT A DIFFERENT NAME, 2026-11-24.
 *
 * The arm below is `$`-anchored, and a 4i row often arrives with its VALUE cell
 * glued onto the end of the name — `PIMCO Total Return A (PTTAX) 236,653 il`,
 * where `236,653` is the shares column and `il` is the suffix debris the name
 * repairs already strip elsewhere. So the symbol the filing PRINTS was invisible
 * to this resolver on exactly the rows whose names the parser damaged, and the
 * page answered from the pattern table instead: IBEW Local 4 published PTTRX,
 * the INSTITUTIONAL class, on a row whose own name says `A` and prints PTTAX.
 * That was one of the two `ticker-conflict` findings the audit raises.
 *
 * WHY THE RETRY RATHER THAN A WIDER REGEX. Dropping the `$` would take the
 * FIRST of two parentheticals in a WELDED row, and `audit-data`'s suppression B
 * records the case that breaks: I Am Boundless reads
 * `CLASS (CMTFX) FEDERATED … (FIHBX)` and the correct answer is the LAST one,
 * FIHBX. Stripping only a value-shaped tail and re-asking keeps the `$` anchor,
 * so the last parenthetical still wins.
 *
 * ADDITIVE BY CONSTRUCTION: the raw string is tried FIRST and the retry runs
 * only where it declined, so this can fill a blank and can never change an
 * answer. MEASURED over all 1,789,712 stored rows — 14 rows gain an `ftk`,
 * **0 change**. Through `lookupTicker`, the page's own resolver: 1 CORRECTION
 * (PTTRX -> PTTAX), 12 rows that published NOTHING gain a symbol, 1 no-op. All
 * 14 were read against the SEC registry's own series name, and the target-date
 * vintages are the check that would have caught a transposition — the rows
 * naming 2045 / 2050 / 2055 / 2060 resolve to the 2045 / 2050 / 2055 / 2060
 * funds.
 *
 * AND THE CORROBORATION IS UNTOUCHED, which is the whole point of retrying into
 * the SHIPPED body rather than widening it: St. Jude files
 * `Vanguard Total Bond Market Index Fund Institutional (VBITX)` where VBITX is
 * registered to the SHORT-TERM Bond fund, and `trailAttempt`'s two-funds test
 * refuses it both before and after this change. *A witness that a row is
 * damaged is not a witness to which side the damage is on*, and here the
 * FILING carries the transposition. */
const FILED_TICKER_DEBRIS_TAIL = /\s+\(?\$?[\d][\d.,]*\)?(?:\s+[A-Za-z]{1,4})?\s*$/;
export function resolveTrailingFiledTicker(idx, filedName, issuer) {
  if (!idx || !idx.byTicker) return null;
  const s = String(filedName || "").trim();
  const direct = trailAttempt(idx, s, issuer);
  if (direct) return direct;
  const stripped = s.replace(FILED_TICKER_DEBRIS_TAIL, "").trim();
  if (!stripped || stripped === s) return null;
  return trailAttempt(idx, stripped, issuer);
}
function trailAttempt(idx, filedName, issuer) {
  const s = String(filedName || "").trim();
  const m = FILED_TICKER_TRAIL.exec(s);
  if (!m) return null;
  const rest = s.slice(0, m.index).trim();
  if (!rest) return null;
  const ftk = resolveFiledTicker(idx, m[1] + " " + rest);   // the SHIPPED rule
  if (!ftk) return null;
  const rec = idx.byTicker.get(String(ftk).toUpperCase());
  if (!rec) return null;
  const words = resolveHolding(idx, rest, issuer || "");
  if (!words || !words.ticker || String(words.ticker).toUpperCase() === String(ftk).toUpperCase()) return ftk;
  const other = idx.byTicker.get(String(words.ticker).toUpperCase());
  if (!other) return ftk;
  const A = new Set(ftContent(rec.series)), B = new Set(ftContent(other.series));
  if (!A.size || !B.size) return ftk;
  const sub = (x, y) => [...x].every((w) => y.has(w));
  if (sub(A, B) || sub(B, A)) return ftk;    // one names the other more precisely
  return null;                               // two funds; the symbol is not merely more precise
}

/* Does this string name a fund house the SEC file knows? */
export function namesManager(idx, s) {
  const hay = " " + norm(s) + " ";
  for (const m of idx.managers) if (hay.includes(" " + m + " ")) return m;
  return null;
}

/* THE ONE WAY A HOLDING SHOULD BE LOOKED UP, so every caller shares the rule.
 *
 * A 4i row has two name cells and `app.js` tries both. The issuer cell is the
 * problem: it OFTEN HOLDS A TRUSTEE rather than the fund house — `Principal
 * Trust Company`, `Empower Trust Company, LLC` — which this project already
 * recorded on 2026-09-16 when the same prefix was BREAKING matches in
 * `fund-er.js`. Here it does the opposite and worse: a trustee is a registrant
 * in the SEC file, so prefixing it SUPPLIES a manager to the gate and licenses
 * a series that belongs to the trustee rather than to the fund.
 *
 * Measured case, found by a random draw of 30 and the only clear false
 * positive in it: `BlackRock High Yield Portfolio K Fund` with the issuer cell
 * `Principal Trust Company` resolved to CPHYX — a Class A of a series
 * registered as the bare `High Yield Fund`. The filed name says BlackRock. The
 * answer contradicted the row's own words.
 *
 * So the issuer may ADD a manager and may never REPLACE one: when the filed
 * name already names a house, the bare name is the only string asked. */
/* `of American` IS A FILED TYPO FOR `of America`, AND IT NAMES A DIFFERENT
 * REAL FUND, which is why it is repaired here rather than left alone.
 *
 * `American Funds The Growth Fund of American R6` resolved EXACTLY to RGWGX —
 * `American Funds Growth Portfolio`, the Portfolio Series fund-of-funds — and
 * the matcher was right to: after structural words that series' key is only
 * {american, growth}, so the misspelled `american` IS one of its tokens while
 * the right series (`GROWTH FUND OF AMERICA`) needs `america`, which the
 * filing never types. Nothing in the matcher can see the difference; the
 * string is wrong, so the string is repaired.
 *
 * THE TEST IS A POSITIVE VOCABULARY OF WHAT MAY FOLLOW, never a blocklist of
 * entity names. The American Funds forms end the entity at `America` and are
 * followed by nothing, a share class, or a vehicle word; a real entity
 * continues with a proper noun, and all four in the store do — `of American
 * Airlines, Inc.`, `of American United Life Insurance Company`, `of American
 * Trust Company`, `Best of American Fixed`. A blocklist would have to name
 * every entity that could ever follow; this names the handful of things that
 * may.
 *
 * UNDER-REPAIR IS THE SAFE DIRECTION AND IT IS TAKEN: `Mutual of American
 * Small Cap Growth Fund` is genuinely Mutual of America misspelled, and is
 * refused here because `Small` continues like a name. Those rows are typed
 * `Pooled separate account`, which the merge's own gate excludes anyway. */
const OF_AMERICAN = /\bof American\b(?=\s*$|\s*[-–,]|\s+(?:fund|funds|class|cl|shares?|r\b|r\s*-?\s*\d|[a-f]\d?\b|return\b))/i;
export function repairFiledName(s) {
  const t = String(s || "");
  return OF_AMERICAN.test(t) ? t.replace(OF_AMERICAN, "of America") : null;
}

export function resolveHolding(idx, filedName, issuer) {
  const r = resolveHoldingInner(idx, filedName, issuer);
  if (!r || !r.comparable) return r;
  /* AN EXPANDED NAME EARNS AN EXACT ANSWER OR NOTHING, 2026-12-22 — the rule
   * `joinCandidates` already applies to a joined word, for the same reason: a
   * comparable is an approximation of a name we have ALREADY ALTERED, two
   * inferences deep. It is also a pre-emption: `gen-sec-tickers` takes the
   * first answer this function gives, so a new asterisk here would shadow a
   * house arm's exact answer further down its chain (`FIDELITY Gov't Income`
   * is FGOVX exact through the Fidelity single-class arm, and expanding
   * `gov t` made this function answer it first with FVIAX* — the Advisor A
   * class, behind an asterisk). So the comparable stands only if the name
   * resolves WITHOUT the new expansions too. */
  if (!idx.indexPath) return r;                    // a hand-built index: no witness, keep the old behaviour
  NORM_LEGACY.on = true;
  let legacy;
  try {
    /* The witness is the WHOLE pre-2026-12-22 pipeline, index included: the
     * registry side is normalised by the same table, so asking the new index
     * with a legacy-normalised name would refuse `PGIM Global Total Return
     * (USD Hedged) Fund` merely because the INDEX now spells `us dollar`. */
    if (!idx.legacyIdx) {
      // `MANAGERS` is module-global and buildIndex adds to it; the witness
      // must not widen the vocabulary the LIVE index answers with.
      const saved = new Set(MANAGERS);
      try { idx.legacyIdx = buildIndex(idx.indexPath); }
      finally { MANAGERS.clear(); for (const m of saved) MANAGERS.add(m); }
    }
    legacy = resolveHoldingInner(idx.legacyIdx, filedName, issuer);
  } finally { NORM_LEGACY.on = false; }
  return legacy ? r : null;
}
function resolveHoldingInner(idx, filedName, issuer) {
  /* THE DEFECT IS SYMMETRIC AND THE FILED SIDE IS WHERE THE ONLY LOSS WAS, so
   * the decode is applied to BOTH. Three published rows reaching 988 people are
   * named `iShares S&amp;P 500 Index Fund Class K Shares` — the escape is in the
   * STORED HOLDING NAME — and they resolve today only because the registry
   * carried the SAME damage. Two wrongs were making a right: decode one side
   * alone and those three rows LOSE a correct ticker.
   *
   * THAT LOSS IS ALSO THE METHOD FINDING. The handoff's before/after harness
   * recorded a `gain` bucket and a `change` bucket and had NO LOSS BUCKET AT
   * ALL, so it reported "0 lost" by construction and the regression was
   * invisible to the measurement written to police it. *A before/after harness
   * that cannot express a loss has not measured one.*
   *
   * ADDITIVE BY CONSTRUCTION, and measured rather than argued: `decodeEntities`
   * is the identity on any string containing no entity reference, and over the
   * whole store it changes 2 of 417,260 distinct published names and 0 of
   * 15,714 issuer cells. So this cannot reach a row that does not carry an
   * escape. The DISPLAYED name is untouched — only the lookup is decoded,
   * exactly as `repairFiledName` does for `of American` and `repairHouse` does
   * for `Vangaurd` on the display side.
   *
   * THE ISSUER HALF IS DECORATIVE ON THIS STORE (0 of 15,714) and is labelled
   * so rather than quietly carried: it costs nothing, it is the same one-line
   * call, and an issuer cell is free to acquire an escape on any DOL refresh.
   * It is NOT evidence that the arm fires. */
  filedName = decodeEntities(filedName);
  issuer = decodeEntities(issuer);
  /* The repair is asked FIRST, and only when the vocabulary above fires. Once
   * it has, the filed string is established as a misspelling, so an answer it
   * resolves to is an answer to a name no fund has — which is how the two
   * flips below were being published as fact. It can still only improve: when
   * the repaired name resolves to nothing, the faithful path runs unchanged
   * and nothing is withdrawn. Measured whole-store: 15 rows gained a ticker,
   * 2 moved off `American Funds Growth Portfolio` onto the Growth Fund of
   * America class the filing states, 0 lost, and nothing outside the phrase
   * moved. The DISPLAYED name is untouched — only the lookup is repaired,
   * exactly as `repairHouse` does for `Vangaurd` on the display side.
   *
   * The repaired name gets the WHOLE faithful path, issuer cell included — a
   * first draft only re-asked `resolve`, which is inert, because the issuer
   * branch is where `Bond Fund of American R6` [iss American Funds] is
   * decided. */
  const fixed = repairFiledName(filedName);
  if (fixed) {
    const r = resolveFaithful(idx, fixed, issuer);
    if (r) return r;
  }
  const faithful = resolveFaithful(idx, filedName, issuer);
  if (faithful) return faithful;
  /* THE FILING SPLIT A WORD THE REGISTRY JOINS, and this runs LAST rather than
   * first — which is the whole difference from the misspelling repair above.
   * `of American` is ESTABLISHED as a typo by its own vocabulary, so an answer
   * the faithful path gives it is an answer to a name no fund has, and the
   * repair must pre-empt. A JOIN is speculative: `Small Cap World` is a
   * perfectly ordinary spelling, so the faithful answer is always preferred and
   * this arm only ever fills a blank. Strictly additive BY CONSTRUCTION — it is
   * unreachable unless `resolveFaithful` returned null.
   *
   * Penn Engineering & Manufacturing's ten `JPMorgan Smart Retirement <year>
   * Fund` rows are 55.9% of its menu and resolve to nothing, because the SEC
   * registers the series as `JPMorgan SmartRetirement 2035 Fund`, one word.
   *
   * ONLY AN EXACT ANSWER IS TAKEN. A comparable answer is an approximation of a
   * name we have already altered, which is two inferences deep, and the merge
   * would not store it anyway. */
  for (const cand of joinCandidates(idx, filedName)) {
    const r = resolveFaithful(idx, cand, issuer);
    if (r && !r.comparable) return r;
  }
  return null;
}

/* Candidate spellings in which ONE adjacent token pair has been joined, where
 * the registry spells that join as a word. Bounded: a name yields at most one
 * candidate per seam and the seams are few.
 *
 * THE OBVIOUS GUARD — "both halves are registered words on their own, so
 * joining might destroy a real name" — WAS MEASURED AND REFUSED. It splits the
 * population 1,526 / 180 and its *risky* half is dominated by CORRECT repairs:
 * `Small` and `Cap`, `Smart` and `Retirement` are each registered words
 * somewhere, yet joining them is right every time. Do not reinstate it.
 * What makes the arm safe is not a guard on the seam but the OUTCOME: the
 * original must resolve to nothing and the join must resolve EXACTLY. */
function joinCandidates(idx, filedName) {
  const out = [];
  if (!idx || !idx.words) return out;              // fail closed, no witness
  const toks = String(filedName || "").trim().split(/\s+/);
  if (toks.length < 3) return out;                 // a two-token name has no remainder to corroborate
  for (let k = 0; k < toks.length - 1; k++) {
    const a = toks[k].replace(/[^A-Za-z]/g, ""), b = toks[k + 1].replace(/[^A-Za-z]/g, "");
    /* BOTH HALVES NEED ONLY ONE LETTER, and a floor of three was shipped first
     * and REFUTED BY ITS OWN NEGATIVE CONTROL. Dropping the floor admitted 196
     * rows / 91 plans / 110,706 participants and all 181 distinct were read: a
     * broken font splits a word anywhere, so the short half is the common case
     * — `Grow th`, `T arget`, `M arket`, `Schw ab`, `FIDELIT Y`, `Admira l`,
     * `Investo r`, `V anguard`, `Incom e`, `U .S. A ggregate`. ZERO of the 196
     * changed an existing answer; every one filled a blank. The floor was
     * protecting nothing and costing all of them. */
    if (!a.length || !b.length) continue;
    if (!idx.words.has((a + b).toLowerCase())) continue;
    out.push([...toks.slice(0, k), a + b, ...toks.slice(k + 2)].join(" "));
  }
  return out;
}

/* A HOUSE THE FILING LEADS WITH, ABSORBED BY A DESCRIPTOR-ONLY SERIES OF A
 * DIFFERENT HOUSE, 2026-12-22. Found reading the gains of the abbreviation
 * pass: `PIMCO EMMERG MKTS FD INST CL` resolved EXACTLY to DFEMX, DFA's
 * `Emerging Markets Portfolio`, and the spelled-out `PIMCO Emerging Markets
 * Portfolio Institutional` already did so before any expansion — so the
 * defect is older than the pass and the pass only widened its reach. The
 * registry carries series named by DESCRIPTION alone (DFA `Emerging Markets
 * Portfolio`, American Century `EMERGING MARKETS FUND`, Principal `SmallCap
 * Value Fund II`, Homestead `Intermediate Bond Fund`, GuideStone `Emerging
 * Markets Equity Fund`), and `MANAGERS` is permissive by design, so the
 * series' own words pass the manager gate for ANY house's filing.
 * `resolveFaithful` already applied this question to the ISSUER branch; the
 * DIRECT branch never asked it.
 *
 * THREE CONDITIONS, AND THE THIRD IS WHAT SPARES AMERICAN FUNDS. Refuse only
 * when (1) the filed name LEADS with a house that the answer's series, class
 * and registrant do not carry, (2) the answer's series is descriptor-only,
 * and (3) the answer's REGISTRANT names a house of its own. American Funds'
 * `INTERNATIONAL GROWTH & INCOME FUND` is registered under a registrant of
 * the same descriptive name, which names no house, so `AM FDS INTL GR INC`
 * keeps IGAAX; DFA's registrant is `DFA INVESTMENT DIMENSIONS GROUP`. A
 * platform prefix (`Transamerica – Vanguard Target Retirement 2035`,
 * `Charles Schwab & Company Schwab S&P 500`) is spared by (2): the series
 * names its own house. */
const DESCRIPTOR_EXTRA = /^(?:i|ii|iii|iv|v|vi|\d+|smallcap|midcap|largecap|s|p|sp|cap|caps|markets|market|core|plus|select|fund|portfolio|limited|duration|managed|volatility|financial|services|allocation|asset|strategy|strategies|commodity|technology|health|care|energy|utilities|real|estate|securities|opportunities|opportunity|discovery|appreciation|capital|dividend|return|total|balanced|stock|equity)$/;
/* The second half of that list was MEASURED, not imagined: widening it over
 * every name the page or the merge asks moved exactly four stored answers, and
 * all four were another house's descriptor series — Cavanal Hill's `Limited
 * Duration Fund` (AASTX, AISTX) for `Columbia Limited Duration Credit`,
 * Bridgeway's `Managed Volatility Fund` (BRBPX) for `John Hancock Managed
 * Volatility`, Saratoga's `Financial Services Portfolio` (SFPIX) for `Fidelity
 * Advisor Financial Services Fund - Class I`. */
function wrongHouseDescriptor(idx, filedName, ans) {
  const lead = leadManager(idx, filedName);
  if (!lead) return false;
  const ent = entityOfTicker(idx, ans.ticker);
  const hay = " " + norm(ans.series || "") + " | " + norm(ans.className || "") + " | " + norm(ent) + " ";
  if (hay.includes(" " + lead + " ")) return false;
  const st = tokens(ans.series || "");
  if (!st.length || !st.every((w) => DESCRIPTIVE.has(w) || STRUCTURAL.has(w) || CLASS_WORDS.has(w) || DESCRIPTOR_EXTRA.test(w))) return false;
  const own = managerPhrase(ent);
  return !!own && !(" " + norm(filedName) + " ").includes(" " + own + " ");
}
/* Is there a series whose tokens are a strict superset of `series`', sharing
 * its first token, with a class compatible with one of `stated`? */
function siblingHasClass(idx, series, stated) {
  const st = tokens(series || "");
  if (!st.length) return false;
  const key = st.join(" ") + "\u0000" + stated.join(",");
  if (!idx.siblingMemo) idx.siblingMemo = new Map();
  if (idx.siblingMemo.has(key)) return idx.siblingMemo.get(key);
  let hit = false;
  for (const [k, list] of idx.bySeries) {
    const kt = k.split(" ");
    if (kt.length <= st.length || kt[0] !== st[0] || !st.every((w) => kt.includes(w))) continue;
    if (list.some((c) => stated.some((h) => classCompatible(h, c.className)))) { hit = true; break; }
  }
  idx.siblingMemo.set(key, hit);
  return hit;
}
function entityOfTicker(idx, t) {
  if (!idx.entityOf) { idx.entityOf = new Map(); for (const list of idx.bySeries.values()) for (const c of list) if (!idx.entityOf.has(c.ticker)) idx.entityOf.set(c.ticker, c.entity || ""); }
  return idx.entityOf.get(t) || "";
}
function resolveFaithful(idx, filedName, issuer) {
  const direct = resolve(idx, filedName);
  if (direct) return wrongHouseDescriptor(idx, filedName, direct) ? null : direct;
  const iss = String(issuer || "").replace(/\*+/g, "").trim();
  if (!iss) return null;
  const out = resolve(idx, iss + " " + filedName, new Set(norm(iss).split(" ").filter(Boolean)));
  if (!out) return null;
  /* ASKING "DOES THE FILED NAME NAME A HOUSE" IS THE WRONG QUESTION, and the
   * measurement said so before this shipped. `MANAGERS` is built permissive on
   * purpose — a wrong manager merely fails the gate — so it holds `emerging`,
   * `intermediate`, `selected`, `world` and `mutual fund` beside `blackrock`.
   * Refusing the issuer whenever the name matched any of them cost 1,758 names
   * / 3,330 rows of CORRECT answers (`Emerging Markets Index` [iss Fidelity]
   * → FPADX, 74 rows).
   * A COUNT THRESHOLD DOES NOT SEPARATE THEM EITHER, and that is worth
   * recording so it is not tried again: `emerging` carries 18 series and
   * `mutual fund` 44, while `blackrock` carries 39 and `american funds` 49.
   * No cut exists.
   * The question that does work is about the ANSWER, not the name: a house
   * that LEADS the filed name must be accounted for by the series the match
   * landed on, or by the issuer itself. `BlackRock High Yield Portfolio K` led
   * with blackrock and landed on a series registered as the bare `High Yield
   * Fund` under a `Principal Trust Company` issuer — the answer contradicted
   * the row's own first word. `Emerging Markets Index` landing on `Fidelity
   * Emerging Markets Index Fund` contradicts nothing. */
  const lead = leadManager(idx, filedName);
  if (!lead) return out;
  const hay = " " + norm(out.series || "") + " | " + norm(out.className || "") + " | " + norm(iss) + " ";
  return hay.includes(" " + lead + " ") ? out : null;
}

/* A house LEADS a fund's name. Returns the manager phrase the filed name
 * opens with, or null — and never a phrase built only from vehicle words,
 * because `Mutual Fund, 500 Index` opens with the registrant phrase
 * `mutual fund` and names no house at all. */
const VEHICLE_WORD = new Set(["mutual", "fund", "funds", "shares", "share", "trust", "trusts",
  "portfolio", "portfolios", "series", "account", "accounts", "collective", "common", "pooled",
  "separate", "index", "the", "of", "and", "class", "investment", "investments"]);
function leadManager(idx, filedName) {
  const t = norm(filedName).split(" ").filter(Boolean);
  for (let n = 3; n >= 1; n--) {
    if (t.length < n) continue;
    const p = t.slice(0, n).join(" ");
    if (!idx.managers.has(p)) continue;
    if (t.slice(0, n).every((w) => VEHICLE_WORD.has(w))) return null;
    return p;
  }
  return null;
}

/* Resolve one filed holding name. Returns null, or
 * { ticker, comparable, why, series, className } */
export function resolve(idx, filedName, issuerWords) {
  const memoKey = norm(filedName) + (issuerWords ? "\u0000i" : "");
  if (idx.memo && idx.memo.has(memoKey)) return idx.memo.get(memoKey);
  const out = resolveUncached(idx, filedName, issuerWords);
  if (idx.memo) idx.memo.set(memoKey, out);
  return out;
}

function resolveUncached(idx, filedName, issuerWords) {
  // A collective trust is never the mutual fund, however well the names line
  // up: "Vanguard Target Retirement 2025 Trust I" resolved to VTTVX and was
  // reported EXACT because "trust" is stripped as noise. Its fee is negotiated
  // per plan; the registered fund is only its comparable.
  const pooled = /\btrust\b|\bcollective\b|\bcommingled\b|\bpool\b|\bcit\b|separate account|\bunitized\b/i.test(filedName);
  const ft = tokens(filedName);
  if (ft.length < 2) return null;                    // too generic to identify anything
  const fset = new Set(ft);
  const key = ft.join(" ");

  // The manager is needed before the year-pinned pass below, not only after,
  // so it is resolved up front. Un-stripped normalization, to match
  // managerPhrase's un-stripped entity normalization.
  const filedNorm = " " + norm(filedName) + " ";
  const filedMgrs = [];
  for (const m of MANAGERS) if (filedNorm.includes(" " + m + " ")) filedMgrs.push(m);
  const mgrHit = (c) => c.mgrKeys.some((k) => filedMgrs.includes(k));
  /* A SERIES WHOSE REGISTRANT NAMES NO HOUSE, MATCHED BY A FILED NAME THAT
   * NAMES NO HOUSE EITHER. `SHORT-TERM BOND FUND OF AMERICA` and `GROWTH FUND
   * OF AMERICA` are American Funds funds whose legal names say so nowhere, so
   * they carry no manager key; a filing that writes only `Short-Term Bond Fund
   * of America R4` then names no manager either and the gate refused both
   * sides. Allowed only when the SERIES KEY IS NOT ENTIRELY DESCRIPTIVE —
   * `short term bond america` keeps `america`, while Homestead's `short term
   * bond` keeps nothing, which is exactly the pair that must be separated. */
  const anonDistinct = (st, list) => list.every((c) => !c.mgrKeys.length)
    && st.some((w) => !DESCRIPTIVE.has(w) && !STRUCTURAL.has(w));
  // tokens of the houses the filing names, and share-class markers: the two
  // kinds of filed word a series is allowed to leave unaccounted for
  /* A word the ISSUER cell contributed is not part of the filed name and can
   * never be the filing's own discriminator — `Prudential Financial, Inc.`
   * puts `financial` into the string, and `financial` is a SECTOR word, so
   * stripping it cost eight correct PGIM answers before this exemption. */
  const house = new Set(filedMgrs.flatMap((m) => m.split(" "))
    .filter((w) => !isAssetWord(w) || (issuerWords && issuerWords.has(w))));

  let classes = idx.bySeries.get(key);
  let why = "exact";
  if (!classes) {
    // token-superset: every series token present in the filed name, and the
    // series' leading (manager/family) token among them. Longest series wins,
    // so "vanguard 500 index" beats "vanguard index".
    /* Score = token count first, then characters matched. Token count alone
     * ties, and the tie was broken by iteration order: "American Funds
     * EuroPacific Growth Fund R6" matched BOTH "EuroPacific Growth" and
     * "American Funds Growth Portfolio" at two tokens each, and returned the
     * second -- a different fund. The character tie-break prefers the series
     * that explains more of the filed name, which is the one that named
     * "europacific". */
    let best = null, bestLen = 0, bestKey = [], bestScore = 0;
    for (const w of fset) {
      const cands = idx.byLead.get(w);
      if (!cands) continue;
      for (const [st, list] of cands) {              // sorted longest-first
        if (st.length < 2 || st.length < bestLen) break;
        let all = true;
        for (const x of st) if (!fset.has(x)) { all = false; break; }
        if (!all) continue;
        /* Rank by how much of the FILED name the series leaves unexplained,
         * before token count or length. "American Funds Growth Fund of America
         * R6" matches both "american growth" (leaving "america" dangling) and
         * "growth america" (leaving only the house word and the class); the
         * second is the fund. Ranking by size alone picked the first, and an
         * earlier attempt to fix it by discarding all-generic series keys threw
         * away "New World Fund" and "American Balanced Fund" too -- real funds
         * whose names happen to be ordinary words. Counting what is left over
         * separates them without a vocabulary judgement. */
        const st1 = new Set(st);
        let left = 0;
        for (const w of ft) if (!st1.has(w) && !house.has(w) && !CLASS_MARK.test(w)) left++;
        /* THE SUBSET TEST IS A SET TEST, SO IT IS ORDER-BLIND, AND FOUR
         * VANGUARD FUNDS DIFFER ONLY BY TOKEN ORDER.
         *
         *   Vanguard LifeStrategy 20/80 Fund  VASIX    40/60  VSCGX
         *   Vanguard LifeStrategy 60/40 Fund  VSMGX    80/20  VASGX
         *
         * `{vanguard, lifestrategy, 20, 80}` is the SAME SET as `{vanguard,
         * lifestrategy, 80, 20}`, and the two keys also tie on token count and
         * on character count — they are anagrams — so the winner was decided by
         * iteration order over `byLead`, which is registry file order. Measured
         * on the committed table: 67 published+served rows / 50 plans /
         * 29,710 readers / $39.3M were handed the WRONG sibling's symbol, and
         * because a sourced fee and a sourced YTD now hang off the symbol they
         * read a conservative fund's row at the growth fund's return (20/80 at
         * +8.66% where its own is +1.38%). One menu published VASGX twice, on
         * its 80/20 row and on its 20/80 row.
         *
         * The repair is the LOWEST-SIGNIFICANCE term of the existing score, and
         * that position is the whole safety argument: it can only break a tie
         * that was previously broken by file order, so it cannot refuse a match
         * or displace a strictly better one. The ORDER TEST ITSELF is deliberately
         * not a condition — made one, it would reject `Fidelity Index 500`
         * against the registered `Fidelity 500 Index`, a correct answer whose
         * filer simply wrote the words the other way round, and there is no
         * sibling there for the order to be evidence about.
         *
         * Permutation siblings are 11 groups in the whole 12,328-key registry
         * (LifeStrategy x2, MassMutual Allocation x2, Defiance ETFs x2, equity/
         * income, 500/index, tax-exempt/California, Ladenburg, Capital Advisors)
         * so the term is almost always 0 on both sides and inert — which is why
         * it is priced by a differential and not by argument. */
        const inOrder = subseqOf(st, ft) ? 1 : 0;
        const score = (9 - Math.min(left, 9)) * 1e9 + st.length * 1e6 + st.join("").length * 10 + inOrder;
        if (score <= bestScore) continue;
        best = list; bestLen = st.length; bestKey = st; bestScore = score;
      }
    }
    /* YEAR-PINNED PASS. The superset test requires the registered name to be
     * SHORTER than the filed one, and target-date filings are routinely the
     * other way round: "American Funds 2040 Retirement" is filed for
     * "American Funds 2040 Target Date Retirement Fund", and the 2010-2025
     * vintages register as "... Retirement INCOME Fund" — a word the filing
     * omits. 35,546 holdings sat in that gap.
     *
     * Running the subset in the other direction is only safe because a vintage
     * year pins the product: within ONE manager and ONE year, a target-date
     * series is unique. All four conditions are required — the filed name
     * carries a year, names a manager, is a token-subset of the series, and
     * exactly one series in that manager+year survives. Two candidates (say
     * Vanguard's "Target Retirement 2025" and "Institutional Target Retirement
     * 2025") means the filing did not say which, so it resolves to nothing. */
    if (!best) {
      const yr = ft.find((w) => /^(19|20)\d\d$/.test(w));
      // The subset test runs on the fund's name, not its share class. R-6 is
      // the dominant 401(k) class for American Funds, and "American Funds 2025
      // Target Date Retirement R6" failed only because "r6" is absent from the
      // registered series name. Drop the class markers here; the class-hint
      // step below is what turns them back into the right ticker.
      const core = ft.filter((w) => !/^(?:r[1-6]|f[123]|k6|cl|cls|[akyzci]|investor|admiral|adv|advisor)$/.test(w));
      if (core.length === ft.length && ft.length > 3) {
        // a trailing bare class letter the strip above does not name
        const last = ft[ft.length - 1];
        if (last.length === 1 || /^[a-z]\d$/.test(last)) core.pop();
      }
      if (!yr || core.length < 3) return null;
      const uniq = new Map();
      for (const [st, list] of idx.byYear.get(yr) || []) {
        if (st.length - core.length > 3) continue;     // series may add a little, not a lot
        const sset = new Set(st);
        let all = true;
        for (const w of core) if (!sset.has(w)) { all = false; break; }
        if (!all || !(list.some(mgrHit) || anonDistinct(st, list))) continue;
        uniq.set(st.join(" "), list);
        if (uniq.size > 1) break;
      }
      if (uniq.size !== 1) return null;
      classes = [...uniq.values()][0];
      why = "year-pinned";
    } else {
    classes = best; why = "superset";
    /* A MAGNET SERIES KEY: A HOUSE TOKEN PLUS ASSET WORDS AND NOTHING ELSE.
     *
     * `AMERICAN FUNDS PORTFOLIO SERIES :: American Funds Growth Portfolio`
     * keeps only {american, growth} once NOISE is dropped — a house word and
     * an asset word — and EVERY American Funds growth-ish filed name is a
     * superset of that pair. So `American Funds Growth Fund R6` and
     * `American Funds Growth and Income R6` were both handed a Growth
     * Portfolio ticker, asserted as fact, for filings naming a different fund.
     * Measured on the v191 store: 57 rows / 30,965 participant-weighted are
     * SHOWN such an answer through `stk`, which `app.js` reads when
     * `fund-er.js` has none.
     *
     * THE OBVIOUS FIX IS DEAD AND WAS KILLED BY MEASUREMENT, so it is recorded
     * rather than retried: taking `portfolio` out of NOISE costs 5,901 correct
     * rows / 5,830,477 participant-weighted / 1,196 names, because Dimensional
     * registers `U.S. Targeted Value Portfolio` while filings write `DFA US
     * Targeted Value I`, and the whole DFA family withdraws. `portfolio` stays
     * in NOISE. This is the exact mirror of that list's own comment on why
     * `series` must stay OUT of it.
     *
     * So the NOISE words are not restored — they are ASKED TO AGREE, and only
     * where the key has nothing else left to discriminate with. A registrant
     * that says `Portfolio` or `Trust` where the filing says neither is
     * naming a different product, and with an all-descriptive key that is the
     * only evidence there is. `fund`/`funds` are excluded because they are
     * furniture on both sides (see VEHICLE_NOUN).
     *
     * THE GATE IS "WHAT IS LEFT OF THE KEY ONCE THE HOUSE IS ACCOUNTED FOR",
     * and two weaker forms were written first and killed by the same
     * whole-store diff, so they are recorded rather than left to be retried:
     *
     *   (1) "the key is house tokens plus asset words" — fires on nearly
     *       everything, because `mgrKeys` holds `managerPhrase(series)` as
     *       well as the registrant's, and a series' own phrase is built from
     *       its own leading words. `U.S. Targeted Value Portfolio` yields
     *       `us targeted`, which covered two thirds of its own key. 2,510
     *       rows / 2.68M participant-weighted withdrawn, overwhelmingly DFA.
     *   (2) the vehicle test on its own, however the house tokens are built —
     *       992 rows / 1.17M still withdrawn, because DIMENSIONAL REGISTERS
     *       EVERYTHING AS `Portfolio` AND FILINGS WRITE `Fund` OR NOTHING.
     *       `DFA Global Equity I` and `DFA International Small Company Fund`
     *       are correct answers whose registrant simply uses the other word.
     *
     * What separates them is not the vehicle noun but how much the key still
     * says. `global equity` and `international small` keep TWO asset words
     * after DFA's house is removed, and two asset words name a product;
     * `american growth` keeps ONE, and one asset word cannot choose between
     * the dozens of growth funds a house registers. So the vehicle noun is
     * asked ONLY where the key has nothing else left — where it is the last
     * evidence there is rather than a preference between two readings.
     * `fidelity balanced` also keeps one, and is untouched, because Fidelity
     * registers that series as a `Fund` and the filing says `Fund` too.
     *
     * It FILTERS the bucket rather than refusing it, because one key can hold
     * two registrants' products: `american growth` holds John Hancock's
     * `American Growth Trust` beside American Funds' `Growth Portfolio`, and a
     * filed name stating `Trust` should reach the first and not the second. */
    const rest = bestKey.filter((w) => !house.has(w));
    if (rest.length <= 1 && rest.every(isAssetWord)) {
      const fv = vehiclesOf(filedName);
      const kept = best.filter((c) => [...vehiclesOf(c.series)].every((v) => fv.has(v)));
      if (!kept.length) return null;
      classes = kept; best = kept;
    }
    // A superset match must not drop a DISCRIMINATOR. "BLACKROCK RUSSELL 2000
    // VAL IDX FD" is not "Russell 2000 Fund" -- value/index change which
    // product it is, and a subset match silently discards them. If the filing
    // states a discriminator the series does not, they are different funds.
    const sset = new Set(bestKey);
    /* Every filed token the series does not account for has to be explained by
     * something. A word left over is either a different product or a different
     * sponsor's version of one, and both were shipping wrong tickers:
     *   "VANGUARD MIDCAP INDEX INSTL" -> Vanguard INSTITUTIONAL INDEX (VINIX),
     *      an S&P 500 fund, because "midcap" was simply dropped
     *   "LVIP SSGA S&P 500 Index"     -> State Street's own fund, when it is a
     *      Lincoln Variable Insurance Products fund sub-advised by SSgA, with
     *      Lincoln's fee
     * Only two kinds of leftover are legitimate: a share-class marker, and a
     * house name the filing states and the registrant's legal name omits
     * ("American Funds Growth Fund of America"). Anything else and we do not
     * know what we are looking at. */
    /* A SHARE CLASS NEVER INTERRUPTS THE FUND NAME, and that is the only
     * signal that separates a class marker from a word that is part of a
     * DIFFERENT product's name. "Vanguard Institutional Target Retirement
     * 2070" matched the series "vanguard target retirement 2070" with
     * "institutional" excused as a class marker, and was returned as VSVNX
     * WITH NO ASTERISK — asserted as fact. The Institutional Target Retirement
     * funds are a separate series and are not in the SEC file at all, so the
     * honest answer is a refusal, not a better pick. Same shape reached
     * "Vanguard Institutional Target Retire 2020" -> VTWNX.
     *
     * The test is positional AND evidential, because the positional half alone
     * costs real matches: "Fidelity Advisor Mid Cap Value Fund Class Z" leaves
     * "advisor" sitting between "fidelity" and "mid", and it IS a class — the
     * SEC's own class name for it reads "Fidelity Advisor Mid Cap Value Fund:
     * Class Z". So an interrupting word is excused only when some class of
     * this very series NAMES it. Vanguard's 2070 classes read "Investor
     * Shares" and nothing else, which is the index saying it does not know
     * this product. */
    const pos = [];
    for (let i = 0; i < ft.length; i++) if (sset.has(ft[i])) pos.push(i);
    const lo = pos.length ? pos[0] : -1, hi = pos.length ? pos[pos.length - 1] : -1;
    let classWords = null;
    for (let i = 0; i < ft.length; i++) {
      const w = ft[i];
      if (sset.has(w) || house.has(w)) continue;
      if (!CLASS_MARK.test(w)) return null;
      if (!INTERRUPT_WORD.test(w)) continue;            // not a word that renames a series
      if (i <= lo || i >= hi) continue;                 // trailing/leading: an ordinary class marker
      if (!classWords) {
        classWords = new Set();
        for (const c of best) for (const t of tokens(c.className)) classWords.add(t);
      }
      if (!classWords.has(w)) return null;              // part of another product's name
    }
    }
  }

  // MANAGER GATE. Two failures in review forced this: a series' leading token
  // is not its manager, so "VNGRD TOT STK MK IDX FD AD" matched a non-Vanguard
  // "Total Stock Market Index Trust", and "Government Bond Fund R6" -- which
  // names no manager at all -- was handed to American Century. A fund name
  // without an identifiable manager is not identifiable, full stop.
  // Series names are NOT unique across managers -- "SMALL CAP GROWTH FUND"
  // exists at American Century, DFA and others, and they all share one bucket.
  // Checking that SOME class in the bucket matches the manager let a DFA
  // filing satisfy the gate while an American Century class was handed back as
  // the answer. Filter the bucket to the manager the filing names, and let
  // only those classes supply the ticker.
  // The comparison must be on WHOLE TOKENS. `hay.includes("t")` is true of
  // almost every fund name in existence, so a substring test let a manager
  // gate built from short phrases pass anything; pad both sides so a phrase
  // only matches at token boundaries.
  let mine = classes.filter(mgrHit);
  /* Some registrants' legal names omit the house entirely: "GROWTH FUND OF
   * AMERICA" and "INVESTMENT COMPANY OF AMERICA" are American Funds funds and
   * say so nowhere, so they carry no manager key and the gate refuses them --
   * two of the largest funds held in 401(k) plans. Accept when the filed name
   * is exactly the series name plus a house name we DO recognise: every filed
   * token is either in the series, part of that house's name, or a share-class
   * marker. Nothing looser -- this is what keeps it from also accepting
   * "American Funds EuroPacific Growth Fund R6", whose "europacific" belongs
   * to none of the three and which is absent from the SEC file entirely. */
  if (!mine.length && classes.every((c) => !c.mgrKeys.length)
      && (filedMgrs.length || anonDistinct(tokens(classes[0].series), classes))) {
    const sset = new Set(tokens(classes[0].series));
    const house = new Set(filedMgrs.flatMap((m) => m.split(" ")));
    const ok = ft.every((w) => sset.has(w) || house.has(w)
      || /^(?:r[1-6]|f[123]|k6|cl|cls|[akyzci]|investor|admiral|adv|advisor)$/.test(w));
    if (ok) mine = classes;
  }
  /* THE GATE REFUSES ITS OWN EXACT MATCHES. `MFS Mid Cap Growth Fund` matches
   * the series `MFS Mid Cap Growth Fund` as an exact string and is then thrown
   * away, because the only key `mgrHit` can test is `managerPhrase(REGISTRANT)`
   * and for `MFS SERIES TRUST IV` that phrase is `mfs series` — THE KEY IS THE
   * REGISTRANT'S LEGAL ENTITY NAME AND A FILING WRITES THE BRAND. `mgrKeys`
   * already carries `managerPhrase(SERIES)` as a second key, but `filedMgrs` is
   * drawn from MANAGERS, which is built from registrants ALONE, so that key is
   * unreachable BY CONSTRUCTION. Only 57 of 12,323 series have no live key at
   * all: these are live and unreachable, which is a narrower fault than absent.
   *
   * Two conditions, both read out of the registry and neither a vocabulary:
   * the series' leading token is one the registry attests as a HOUSE (see
   * `houseLeads` in buildIndex, where the two rules that were refuted first are
   * recorded), and the series' OWN manager phrase appears in the filed name as
   * a whole phrase.
   *
   * THE PHRASE CONDITION IS LOAD-BEARING AND ITS CONTROL NAMES WRONG ANSWERS,
   * not merely weak ones: without it `MFS Massachusetts Investor Growth Fund`
   * resolves to `MFS Growth Fund` — a DIFFERENT MFS FUND — and `Principal Real
   * Estate Securities SA-Z` to SA Funds' own fund. It costs correct answers
   * too, all of them a house named in a bracket or an issuer cell rather than
   * in front of the fund (`Utilities (MFS)`, `{AQR Capital Management} Managed
   * Futures Strategy Fund`), and those are accepted as the price. */
  if (!mine.length && idx.houseLeads) {
    const lead = tokens(classes[0].series)[0];
    const house = GATE_DROP === "house" || (lead && idx.houseLeads.has(lead));
    const sp = house ? managerPhrase(classes[0].series) : null;
    if (sp && (GATE_DROP === "phrase" || filedNorm.includes(" " + sp + " "))) mine = classes;
  }
  if (!mine.length) return null;
  classes = mine;

  const uniq = [...new Map(classes.map((c) => [c.ticker, c])).values()];
  if (uniq.length === 1) {
    /* A STATED CLASS THE ONLY REGISTERED CLASS DOES NOT CARRY IS NOT THAT
     * CLASS, 2026-12-22. The registry lists `iShares S&P 500 Index Fund` with
     * ONE class, `Class K Shares` (WFSPX), and `ISHARES S&P 500 INDEX FD
     * INSTL` was returned as WFSPX EXACT — the K symbol asserted, with the K
     * fee, for a filing that says Institutional. A single registered class is
     * the registry's coverage, not the fund's. Only where the class name
     * STATES a class of its own (`Class K Shares`, `Investor Shares`): a class
     * name that is merely the series name (`Fidelity 500 Index Fund`, the
     * fund's only class since its classes merged) says nothing a filed legacy
     * label could contradict. Demoted to a COMPARABLE, never refused: the
     * series is right, only the class is unknown. */
    if (!pooled) {
      const own = new Set(hintsOf(uniq[0].series));
      const clsStates = regHintsOf(uniq[0].className).some((k) => !own.has(k));
      if (clsStates && statedForAbsence(filedName).some((k) => !own.has(k) && !classCompatible(k, uniq[0].className)))
        return { ticker: uniq[0].ticker, comparable: true, why: why + "+classabsent1", series: uniq[0].series, className: uniq[0].className };
    }
    return { ticker: uniq[0].ticker, comparable: pooled, why: pooled ? why + "+pooled" : why, series: uniq[0].series, className: uniq[0].className };
  }
  // several share classes -> does the filed name name one?
  /* A CLASS WORD THAT IS PART OF THE SERIES NAME CANNOT DISCRIMINATE BETWEEN
   * THAT SERIES' CLASSES. `Royce Premier Fund` and `Invesco Premier Portfolio`
   * are fund NAMES carrying the word; once `premier` became a class hint in
   * its own right it competed with the class those filings actually state, so
   * `ROYCE PREMIER INSTL` — which says Institutional in as many words — fell
   * through to the ambiguous branch and lost a correct answer. The series
   * already owns the word, so it carries no information about the class.
   * Same idiom as the leftover rule: a word is excused only when the index's
   * own evidence accounts for it.
   *
   * IT ONLY BREAKS TIES, and that restriction was forced by the pins. A first
   * draft filtered unconditionally and broke two of them: `Federated Hermes
   * Instl High Yield Bond` sits in the series `Institutional High Yield Bond
   * Fund`, so the series owns `institutional` and the filed name's ONLY class
   * signal was removed, dropping a pinned exact answer to an asterisk. When
   * the filing states one class word there is nothing to disambiguate and the
   * word is taken at face value; the filter fires only where a SECOND word
   * can carry the class instead. */
  let hs = hintsOf(filedName);
  /* TWO CLASS WORDS, ONE OF THEM DEBRIS: `Class R1 MFS International Growth
   * Fund Class R6` carries the previous row's class in front. Where the
   * TRAILING run states exactly one of them, that is the row's class — the
   * same position rule as `statedForAbsence`. `Principal Real Estate
   * Securities Instl R6` states both IN the trailing run and still ties. */
  if (hs.length > 1) {
    const tail = statedForAbsence(filedName);
    if (tail.length === 1 && hs.includes(tail[0])) hs = tail;
  }
  if (hs.length > 1) {
    const seriesOwns = new Set(regHintsOf(uniq[0].series || ""));
    const kept = hs.filter((k) => !seriesOwns.has(k));
    if (kept.length) hs = kept;
  }
  if (hs.length === 1) {
    /* MEMBERSHIP, NOT `c.hint`. `c.hint` is the FIRST hint in table order, and
     * a class name that embeds the fund name answers to the fund's words
     * first: every class of `Alger Capital Appreciation Institutional Fund`
     * is stored as `… Institutional Fund Class Y`, so all four carried the
     * hint `institutional` and a filing naming Class Y could not be matched.
     * Asking whether the class STATES the hint reads the whole name. */
    let hit = uniq.filter((c) => regHintsOf(c.className).includes(hs[0]));
    /* A FILING STATING ONE CLASS WORD MEANS THE CLASS THAT STATES ONLY THAT
     * WORD. `Class F-2` and `Class 529-F-2` both state `f2`, so a filing
     * saying F-2 matched two candidates and fell through to the ambiguous
     * branch, returning Class A behind an asterisk for a holding whose class
     * the filing named exactly. Narrowing to the class whose hint set EQUALS
     * what the filing said is the same principle the `premier ii` / `premier`
     * split already encodes: a more specific class is a different class, and
     * it is not what a bare mention selects. Only applied when it leaves
     * exactly one, so a genuine tie still asterisks. */
    if (hit.length > 1) {
      const exact = hit.filter((c) => regHintsOf(c.className).length === 1);
      if (exact.length === 1) hit = exact;
    }
    if (hit.length === 1) {
      return { ticker: hit[0].ticker, comparable: pooled, why: why + (pooled ? "+pooled" : "+class"), series: hit[0].series, className: hit[0].className };
    }
  } else if (hs.length > 1) {
    /* The filed name states TWO class words. Only a class that accounts for
     * BOTH is an answer; anything else is a guess between them, and a guess
     * about the class is a guess about the FEE. When none does, this falls
     * through to the ambiguous branch below and the asterisk goes on, which
     * is the honest form of "the fund is identified and the class is not". */
    const hit = uniq.filter((c) => { const s = new Set(regHintsOf(c.className)); return hs.every((k) => s.has(k)); });
    if (hit.length === 1) {
      return { ticker: hit[0].ticker, comparable: pooled, why: why + (pooled ? "+pooled" : "+class"), series: hit[0].series, className: hit[0].className };
    }
  }
  // AMBIGUOUS: the fund is identified, the class is not. Prefer a retail class
  // as the representative and mark it comparable so the page shows the asterisk.
  // a retail class is the honest representative when the filing names none;
  // American Funds has no Investor class, so Class A is its retail face and
  // picking uniq[0] handed back whichever R-class happened to sort first
  /* A STATED CLASS THAT NO CLASS OF A MULTI-CLASS SERIES CAN BE, WHERE A
   * LONGER SIBLING SERIES DOES HAVE IT, IS EVIDENCE THE SERIES IS WRONG,
   * 2026-12-22, and the answer is REFUSED rather than asterisked. `FIDELITY FREEDOM 2050 INSTL` matched the ACTIVE `Fidelity
   * Freedom 2050 Fund` (retail, K, K6, Premier — no Institutional) and
   * published FFFHX* as its comparable; MasTec's own audited schedule names
   * these holdings `Fidelity Freedom INDEX`, whose Institutional Premium class
   * is the one the filing states. With the series' full class list in hand,
   * a class it does not have says the filer meant another product, and a
   * comparable would still name the wrong FUND. `classCompatible` keeps the
   * recordkeeper spellings (`I` for Institutional, `ADM` for Administrative)
   * from reading as absence.
   *
   * THE SIBLING CONDITION IS WHAT KEEPS THIS FROM REFUSING A REGISTRY GAP.
   * The registry does not carry every class (`ROYCE PREMIER FUND INV CL`:
   * Royce Premier is registered without an Investor class, and the series is
   * right), so absence alone is not evidence of a wrong series. It becomes
   * evidence when a series whose name CONTAINS the matched one — `Fidelity
   * Freedom INDEX 2050` contains `Fidelity Freedom 2050` — carries the stated
   * class: then the filer's abbreviation dropped the word that separates
   * them, and the matched series is the one it did not mean. Without a
   * sibling the answer stays the unstated-class comparable it always was. */
  if (!pooled) {
    const sOwn = new Set(hintsOf(uniq[0].series || ""));
    const stated = statedForAbsence(filedName).filter((k) => !sOwn.has(k));   // `Royce Premier Fund` names itself
    if (stated.length && !uniq.some((c) => stated.some((k) => classCompatible(k, c.className)))
        && siblingHasClass(idx, uniq[0].series, stated)) return null;
  }
  const rep = uniq.find((c) => c.hint === "investor") || uniq.find((c) => c.hint === "a")
    || uniq.find((c) => c.hint === "admiral") || uniq.find((c) => c.hint === "institutional") || uniq[0];
  return { ticker: rep.ticker, comparable: true, why: why + "+ambiguous", series: rep.series, className: rep.className, classes: uniq.length };
}

/* PINNED CASES — must-change and must-keep in ONE table, so a control that
 * stops reaching the rule it guards is visible rather than silently green.
 * Run: node scripts/match-sec-tickers.mjs --selftest
 * Negative control: check out the previous revision of this file and run the
 * same table against it — it must fail by name on the four `null` rows and
 * hold every other. A guard whose negative control passes has not been tested.
 * `*` means comparable (the asterisk the page renders), `—` means refused. */
const SELFTEST = [
  /* ORDER IS THE ONLY DISCRIMINATOR BETWEEN FOUR VANGUARD FUNDS, and the
   * superset pass compares SETS. All four vintages, in both directions, plus
   * the two must-NOTs that keep the repair a tie-break rather than a condition
   * (`Fidelity Index 500` is a transposed filed spelling with no sibling for
   * the order to be evidence about, and refusing it is what a plausible wrong
   * implementation does). Full table and the reader measurement are in
   * `sec-tickers-test.mjs` (8d). */
  ["Vanguard LifeStrategy 20/80 Investor", "VASIX"],
  ["Vanguard LifeStrategy 40/60 Investor", "VSCGX"],
  ["Vanguard LifeStrategy 60/40 Investor", "VSMGX"],
  ["Vanguard LifeStrategy 80/20 Investor", "VASGX"],
  ["Fidelity Index 500", "FXAIX"],
  /* THE HOUSE A FILING WRITES IS NOT THE HOUSE A REGISTRANT IS NAMED AFTER.
   * See REGISTRANT_HOUSES: sourced per registrant from its own N-CEN. */
  ["PGIM Total Return Bond R6", "PTRQX"],
  ["PGIM Stable Value Fund", "—"],
  // the institutional series published as the retail one, asserted as fact
  ["Vanguard Institutional Target Retirement 2070 Fund Institutional Shares", "—"],
  ["Vanguard Institutional Target Retire 2020", "—"],
  ["Vanguard Institutional Target Retirement 2040 Fund", "—"],
  // two class words stated; neither class accounts for both
  ["Principal Real Estate Securities Instl R6", "PRRAX*"],
  // a footnote marker in brackets is not a share class
  ["Invesco Diversified Dividend Fund R5 Class (i)", "DDFIX"],
  ["Fidelity Freedom Index 2050 Fund Investor Class (i)", "FIPFX"],
  // …but two REAL class words still refuse
  ["Fidelity Freedom Index 2050 Fund Investor Class K", "FIPFX*"],
  /* MOVED FROM PRRIX* TO A REFUSAL, deliberately, and the pin records why so
   * the change is not read later as drift. There is no "PIMCO Real Return
   * Strategy Fund": there is PIMCO Real Return (PRRIX) and PIMCO COMMODITY
   * Real Return STRATEGY (PCRIX), and this file's own comment already names
   * that pair as a shipped defect. `strategy` is an asset word, so it stopped
   * being excusable as a house word — and a leftover asset word means the
   * filing may mean the other fund. */
  ["Pimco Real Return Strategy Fund Inst Class A", "—"],
  // "Premier" is this fund's NAME; recorded as a residual, pinned so a later
  // change to the institutional arm of CLASS_HINTS shows up here
  ["ROYCE PREMIER FUND INV CL", "RPFIX*"],
  // the class name itself carries both stated words -> assertable
  ["Alger Capital Appreciation Institutional Fund Class I", "ALARX"],
  ["Alger Capital Appreciation Institutional Fund - Class Y", "ACAYX"],
  // controls: an interrupting word that IS a class, per the index's own naming
  ["Fidelity Advisor Mid Cap Value Fund Class Z", "FIDFX"],
  ["Fidelity Advisor Equity Income Fund - Class A", "FEIAX"],
  // controls: ordinary resolutions that must not move
  ["Vanguard Explorer Fund: Admiral Shares", "VEXRX"],
  ["Federated Hermes Instl High Yield Bond", "FIHBX"],
  ["American Funds Capital World Growth and Income R-6", "RWIGX"],
  /* THE F CLASSES. The first is the filed string EXACTLY as UnitedHealth
   * (262,812 ppl) publishes it, pinned as the must-see case so a later change
   * to CLASS_HINTS cannot make this family quietly read null again. The
   * Class A control sits beside it because it resolved BEFORE this fix and
   * must still resolve after — it is what proved the registrant was reachable
   * and the share class was the only thing missing. */
  /* NAMED RESIDUE, pinned to its CURRENT answer so a later fix shows up as a
   * change rather than passing silently. A bare leading `AMERICAN` without
   * `FUNDS` still refuses: it reads as a manager that does not match the
   * registrant `NEW ECONOMY FUND`, and the cross-manager rule is right to
   * be strict, because `American Beacon` and `American Century` are
   * genuinely different houses and both file into this store (`AMERICAN
   * BEACON SMALL CAP VALUE CIT CLASS F1` is in the same 97-row class).
   * Mapping bare `american` to American Funds would be a house claim on no
   * evidence. UnitedHealth (262,812 ppl) files exactly this string, so the
   * residue is not academic -- it needs a witness, not a wider rule. */
  ["AMERICAN THE NEW ECONOMY FUND CL F2", "\u2014"],
  ["AMERICAN FUNDS THE NEW ECONOMY FUND CL F2", "NEFFX"],
  ["American Funds The New Economy Fund Class F-2", "NEFFX"],
  ["New Economy Fund Class F-1", "ANFFX"],
  ["New Economy Fund Class A", "ANEFX"],
  ["Fidelity 500 Index Fund", "FXAIX"],
  ["Pimco Income Institutional Fund", "PIMIX"],
  ["Vanguard Small Cap Value Index Admiral", "VSIAX"],
  ["Fidelity Freedom Index 2035 Fund;Investor", "FIHFX"],
  ["Vanguard Target Retirement 2070 Fund", "VSVNX"],
  // a trust edition is the comparable, never the fund
  ["VANGUARD TGT RET 2025 TRUST", "VTTVX*"],
  ["Massachusetts Investors Trust Class R4", "MITDX*"],
  /* A WORD THAT SAYS WHAT THE FUND HOLDS IS NOT A HOUSE WORD. Each of these
   * returned a DIFFERENT fund because the junk manager vocabulary excused the
   * discriminator: the answer is named in the comment beside it. */
  ["Vanguard SmallCap Value Index Fund", "—"],              // was VIVAX, the LARGE-cap value fund
  ["Vanguard Smallcap Index Fund Institutional", "—"],      // was VINIX, an S&P 500 fund
  ["Vanguard Short-Term Inflation-Protected Securities", "—"], // was VIPSX, the INTERMEDIATE TIPS fund
  ["American Funds World Growth and Income Fund", "—"],     // was the Growth AND INCOME Portfolio
  // …and the controls that prove it is not a blanket refusal
  ["American Funds SMALLCAP World Fund R6", "RLLGX"],       // `smallcap` is IN this series' name
  ["Vanguard Small-Cap Value Index Fund Admiral Shares", "VSIAX"],
  /* VMCIX since 2026-12-22: `Institutional Plus` became its own class hint,
   * so `Institutional` no longer ties Institutional with Institutional Plus. */
  ["Vanguard Mid-Cap Index Fund Institutional", "VMCIX"],
  ["Vanguard Short Term Bond Index Fund", "VBISX*"],
  ["American Funds Capital World Growth and Income R6", "RWIGX"],
  /* A DESCRIPTIVE SERIES NAME MUST NOT MANUFACTURE A HOUSE. Homestead's series
   * is the bare `Short-Term Bond Fund`, and while `short term` counted as one
   * of its manager keys every house's short-term bond fund satisfied the gate
   * and was handed HOSBX. The first three must refuse; the fourth is the
   * must-keep control, a real Vanguard series that states the same words. */
  ["Vanguard Short-Term Bond", "—"],
  ["Victory Short Term Bond Fund R6 Shares", "—"],
  ["Short Term Bond Fund", "—"],
  ["TIAA-CREF Short-Term Bond Inst", "—"],
  /* …and these must keep, because their series names are NOT all-descriptive:
   * `new world` and `american balanced` survive the same rule that removes
   * `short term`, which is what keeps two of the largest funds held in 401(k)
   * plans resolving from registrants that name no house. */
  ["American Funds New World R6", "RNWGX"],
  ["American Funds American Balanced R6", "RLBGX"],
  ["American Funds Growth Fund of America R6", "RGAGX"],
  /* THE FILED NAME NAMES NO HOUSE AND NEITHER DOES THE REGISTRANT. American
   * Funds' three flagships are registered as `GROWTH FUND OF AMERICA`, `BOND
   * FUND OF AMERICA` and `INCOME FUND OF AMERICA`, and a filing that writes
   * only that plus a class names no manager either — so both sides of the gate
   * were empty and 203 rows resolved to nothing. They are safe because the
   * series key keeps `america`; Homestead's `short term bond` keeps nothing,
   * which is the pair the rule has to separate and the reason the four
   * refusals above are pinned beside these. */
  ["GROWTH FUND OF AMERICA R6", "RGAGX"],
  ["The Bond Fund of America R6", "RBFGX"],
  ["INCOME FUND OF AMERICA R6", "RIDGX"],
  ["Short-Term Bond Fund Of America;R4", "RAMEX"],
  ["The Growth Fund of America R3", "RGACX"],
  /* …and the must-keeps that a first draft of the same rule DESTROYED: the
   * distinctive-key test is asked only when the filed name names no house,
   * because `International Growth and Income` is three descriptive words and
   * demanding a distinctive key there withdrew 127 correct rows. */
  ["American Funds International Growth and Income R6", "RIGGX"],
  /* The same fund with the house NOT in the filed name refuses on its own —
   * `international growth income` is entirely descriptive and names nobody —
   * and is resolved by the issuer cell instead, pinned in the issuer table.
   * This expectation was written the other way round and the selftest caught
   * it: the rule is about what the STRING can discriminate, not about which
   * fund a reader knows is meant. */
  /* THE MASTEC REPORT, 2026-12-22 (EIN 650829355 PN 002, ack
   * 20260629150942NAL0011863169002, shard data/lineups/52.json). Its 4i names
   * are recordkeeper-abbreviated capitals; the audited schedule in the same
   * PDF names them in full. Every expected symbol below was read against
   * sec-funds.json, not written from memory. */
  ["COLUMBIA DIVIDEND INCOME INST3", "CDDYX"],            // Institutional 3 Class, not Institutional
  ["JANUS HENDERSON ENTERPRISE N", "JDMNX"],              // bare trailing class letter
  ["CAUSEWAY INTERNATL VALUE INSTL", "CIVIX"],
  ["UNDISCOVERED MGRS BEHAV VAL R6", "UBVFX"],
  ["PIMCO COMMODITY REAL RET INSTL", "PCRIX"],            // REAL RET is Return, not Retirement
  ["T ROWE PRICE DIV GWTH FD I", "PDGIX"],                // `-I Class` read as Class I
  ["PRINCIPAL REAL ESTATE SEC R6", "PFRSX"],
  ["PIMCO INTL BOND USD HDGD INSTL", "PFORX"],
  ["FIDELITY LOW PRICED STK FND K6", "FLKSX"],            // the K6 FUND, not FLPSX
  ["FID EMERGING MKTS K", "FKEMX"],                       // was an Advisor Class A asterisk in the prototype
  ["FID DIVIDEND GR K", "FDGKX"],
  /* A STATED CLASS THE MATCHED SERIES DOES NOT HAVE IS NEVER EXACT. */
  ["FIDELITY FREEDOM 2050 INSTL", "—"],                   // was FFFHX*, the ACTIVE series; the plan holds Freedom INDEX
  ["iShares S&P 500 Index Instl", "WFSPX*"],              // was WFSPX EXACT: the registry lists only Class K
  ["ISHARES S&P 500 INDEX K", "WFSPX"],                   // …and the K the registry does list stays exact
  ["ROYCE PREMIER FUND INV CL", "RPFIX*"],                // no sibling series has Investor: a registry gap, not a wrong series
  ["Vanguard Mid-Cap Growth Admiral", "VMGRX*"],          // the registry lists only Investor; was VMGRX exact
  ["Fidelity 500 Index Institutional Premium", "FXAIX"],  // a classless single class: a legacy label cannot contradict it
  /* ONLY THE TRAILING RUN DEMOTES: debris in front, a former NAME mid-string,
   * and a lower-case stray letter must each leave the exact answer alone. */
  ["Admiral Shares Vanguard Target Retirement 2020", "VTWNX"],
  ["Vanguard Admiral Treasury Money Market Fund", "VUSXX"],
  ["Vanguard Target Retirement 2050 Fund a", "VFIFX"],
  ["Vanguard 500 Index Adm a", "VFIAX"],
  ["Class R1 MFS International Growth Fund Class R6", "MGRDX"],   // the trailing run breaks the tie
  ["American Funds U.S. Government Money Market Fund Class A", "AFAXX"],    // registry `Class ABLE-A` is not Class A
  /* the controls for `wrongHouseDescriptor` (its refusals are pinned in the
   * issuer table, because the guard lives in `resolveHolding`'s caller path) */
  ["Transamerica – Vanguard Target Retirement 2035", "VTTHX"],      // (2) the series names its own house
  ["Principal American Century Small Cap Growth R6", "ANODX"],      // (3) the registrant's house is in the filed name
  /* `& INC` is Income; a corporate `, Inc.` is not; and `Real Estate Inc` is
   * left alone because Invesco registers both readings. */
  ["FID GROWTH & INC K", "FGIKX"],                        // was FDGRX*, Growth COMPANY
  ["BNY Mellon Worldwide Growth, Inc. A", "PGROX"],
  ["Invesco Global Real Estate Inc R6", "FGREX"],
  ["PGIM Global Total Return (USD Hedged) Fund", "PHEAX*"],         // the legacy witness asks a LEGACY index
  ["Fidelity Adv Freedom Ret K6 Fd", "FEGLX"],            // ADV is Advisor: the Advisor series' own K6
  ["AMERICAN FUNDS AMERICAN BAL R1", "RLBAX"],            // R-1 is a class hint now
  ["VANG DEV MKT IDX IP", "—"],                           // IP is Vanguard Plus AND Fidelity Premium: not expanded
];

/* THE ISSUER CELL, pinned separately because it is a CALLER rule and the
 * table above tests `resolve` alone. Negative control: the old caller pattern
 * (`resolve(name) || resolve(issuer + " " + name)`) must fail on the first. */
const SELFTEST_ISS = [
  /* 2026-12-22, the MasTec report — the rules that live in `resolveHolding`
   * and its caller path rather than in `resolve`, so they are pinned HERE. */
  // A HOUSE THE FILING LEADS WITH, ABSORBED BY A DESCRIPTOR-ONLY SERIES OF A
  // DIFFERENT HOUSE, IS REFUSED (`wrongHouseDescriptor`):
  ["PIMCO EMMERG MKTS FD INST CL", "", "—"],              // was DFEMX, DFA's `Emerging Markets Portfolio`
  ["PIMCO Emerging Markets Portfolio Institutional", "", "—"], // the same defect spelled out, older than any expansion
  ["BlackRock Emerging Markets Instl", "", "—"],          // was DFEMX
  ["Transamerica – Vanguard Target Retirement 2035", "", "VTTHX"],   // control: the series names its own house
  ["Principal American Century Small Cap Growth R6", "", "ANODX"],   // control: the registrant's house is filed too
  ["American Funds International Growth and Income R6", "", "RIGGX"],// control: the registrant names no house
  // AN EXPANDED NAME EARNS AN EXACT ANSWER OR NOTHING: `gov t` expands and the
  // answer would be an Advisor-A asterisk; gen-sec-tickers' Fidelity
  // single-class arm is what answers this row (FGOVX).
  ["FIDELITY Gov't Income", "", "—"],
  ["Principal Funds Inc. Small Cap Growth Fund I (Instl Class)", "", "PGRTX"], // a series roman numeral is not Class I
  ["EMG MKT CORE EQ 2 I", "", "DFCEX"],                    // control for condition (1): the `house` is the answer's own words
  ["Principal MFS Value R6", "", "MEIKX"],                  // control for condition (2): a platform prefix, the series names MFS
  ["Columbia Limited Duration Credit Class A", "", "—"],    // was AASTX, Cavanal Hill's `Limited Duration Fund`

  ["BlackRock High Yield Portfolio K Fund", "Principal Trust Company", "—"],
  ["Columbia Small Cap Value Fund", "Empower Trust Company, LLC", "—"],
  ["Invesco Core Bond r6", "Vanguard", "—"],
  ["Janus Balanced Fund", "Fidelity", "—"],
  ["American Century Growth R6", "American Funds", "—"],
  // the issuer ADDING a manager the filed name does not state — all must keep
  ["Core Plus BD R6", "Carillon Reams", "SCPWX"],
  ["S&P Small Cap 600 Index Fund Inv", "Empower", "MXISX"],
  /* WAS PINNED FFPFX* AND THE EXPECTATION WAS WRONG, not the code. FFPFX is
   * `Premier Class`; FFFHX is the base `Fidelity Freedom 2050 Fund` share
   * class. The filing names no class, so this branch is choosing a
   * REPRESENTATIVE, and its own comment says to prefer a retail one. FFPFX
   * only won because `premier` used to answer the `institutional` finder. */
  ["Freedom Fund 2050", "Fidelity", "FFFHX*"],
  ["Fidelity Inflation Protected Bond Index Fund", "Empower Trust Company, LLC", "FIPDX"],
  ["Fidelity 500 Index Fund", "Empower Trust Company, LLC", "FXAIX"],
  /* WAS PINNED FIHAX*, which is `Class A Shares` behind an asterisk — a
   * representative guess for a filing that states R6 in as many words. FIHLX
   * IS `Class R6 Shares` of that series. Reading the stated class is the whole
   * point of reading the class at all. */
  ["Institutional High Yield Bond Fund R6", "Federated Hermes", "FIHLX"],
  // the issuer's own words must not be stripped as asset words: `financial`
  // is a SECTOR word and is half of Prudential's legal name
  ["PGIM High Yield Fund", "Prudential Financial, Inc.", "PBHAX*"],
  ["PGIM Total Return BD R6", "Prudential Financial", "PTRQX"],
  /* Once the filed name stops resolving to Homestead on its own, the issuer
   * path reaches the house the filing actually names. All three were HOSBX. */
  ["Short Term Bond Fund", "Fidelity", "FBNAX*"],
  ["Short-Term Bond Fund", "T. Rowe Price", "PRWBX*"],
  ["Short Term Bond Fund Class R6", "Transamerica", "TASTX"],
  // the house-less registrant reached through the issuer cell instead
  ["International Growth and Income Fund R6", "American Funds", "RIGGX"],
  /* SHARE CLASSES THAT COLLAPSED ONTO ONE HINT. Fidelity Freedom Index runs
   * Investor / Institutional Premium / Premier / Premier II; with `premier`
   * folded into the `institutional` arm, three of them answered the same hint
   * and none could be selected. must-CHANGE: */
  ["FID FREEDOM INDEX 2050 PREMIER", "", "FRLPX"],
  ["Fidelity Freedom Index 2050 Fund Institutional Premium Class", "", "FFOPX"],
  /* PINNED AS A KNOWN RESIDUE, NOT FIXED HERE. `Instl Prem` is refused before
   * the class stage: `prem` is not a class marker, so the leftover check
   * rejects the whole name. Widening CLASS_MARK is its own change with its own
   * blast radius and does not belong in this commit. Roughly 1,350 rows across
   * the Freedom Index vintages wait on it; when it is fixed this pin fails and
   * should become FFOPX. */
  ["Fidelity Freedom Index 2050 Instl Prem", "", "—"],
  /* must-KEEP AMBIGUOUS — the filing states NO class, and asserting one here
   * is the defect that withdrew 10,387 fee cells on 2026-09-28: */
  ["Fidelity Freedom Index 2050 Fund", "", "FIPFX*"],
  ["T. Rowe Price Retirement 2040 Fund", "", "TRRDX*"],
  /* the series OWNS the word `premier`, so it cannot name a class of itself;
   * the class the filing really states must still win: */
  ["ROYCE PREMIER INSTL", "", "RPFIX"],
  ["Invesco Premier US Government Money Inst", "", "IUGXX"],
  ["Royce Premier Fund", "", "RPFIX*"],
  /* and Premier must never be handed to a filing that says Institutional:
   * this series has NO institutional class (R6 / Premier / Retirement / I) */
  ["Nuveen Lifecycle Index 2030 Inst", "", "TLHIX*"],
  /* `of American` — a FILED typo that names a different real fund. The first
   * two were published as RGWGX / RGPCX, classes of `American Funds Growth
   * Portfolio`; the rest had no ticker at all. The issuer-cell cases are here
   * rather than in SELFTEST because the repaired name has to reach the whole
   * caller rule, which a first draft did not. */
  ["American Funds the Growth Fund of American Class R-6", "", "RGAGX"],
  ["Growth Fund of American-R3", "American Funds", "RGACX"],
  ["American Funds Bond Fund of American R6", "", "RBFGX"],
  ["Bond Fund of American R6", "American Funds", "RBFGX"],
  ["Income Fund of American R6", "", "RIDGX"],
  ["American Growth Fund of American R4", "American Funds", "RGAEX"],
  ["The Bond Fund of American R-6", "", "RBFGX"],
  /* MUST REFUSE THE REPAIR — every one continues a real entity with a proper
   * noun, which is the whole discriminator. `Best of American Fixed` is a
   * genuine misspelling of Nationwide's `Best of America` and is refused
   * anyway: under-repair is the safe direction. */
  ["of American Airlines, Inc. and Affiliates, at fair value", "", "—"],
  ["Group Annuity Contract of American United Life Insurance Company AUL Fixed Fund", "", "—"],
  ["The Premier Trust Fund of American Trust Company", "", "—"],
  ["Best of American Fixed", "", "—"],
  ["Mutual of American Small Cap Growth Fund", "", "—"],
  /* and the correct spelling must be untouched by any of it */
  ["American Funds The Growth Fund of America R6", "", "RGAGX"],

  /* THE MAGNET SERIES KEY. `American Funds Growth Portfolio` keeps only
   * {american, growth}, so every American Funds growth-ish filed name is a
   * superset of it. Must REFUSE — none of these says `Portfolio`: */
  ["American Funds Growth Fund R6", "", "—"],
  /* THE HOUSE COMES FROM THE ISSUER CELL ON THIS ONE, and the pin carries it
   * for that reason: written with an empty issuer the bare `Growth Fund R6`
   * refuses on its own and the case never reaches the new rule at all — it
   * would have passed both before and after, the decorative control this
   * record has now been caught writing twice. The store's row has
   * `iss = "American Funds"`, which supplies the house and makes it resolve. */
  ["Growth Fund R6", "American Funds", "—"],
  ["Growth Fund R4", "American Funds", "—"],
  ["American Funds Growth R3", "", "—"],
  /* RGNGX since 2026-12-22, and NOT the magnet: `& INC` is now read as
   * Growth & INCOME (an ampersand before `inc` is never the corporate
   * suffix), so the filed words are {american funds, growth, income, r6} and
   * the series they land on is `American Funds Growth and Income Portfolio`,
   * R-6 — every filed word accounted for. The magnet this pin guarded was
   * `Growth Portfolio`, {american, growth}, which no longer wins. */
  ["AF GRTH & INC R6", "", "RGNGX"],
  ["American Funds EUPAC Growth R6", "", "—"],
  ["American Funds New Perspective Growth Fund", "", "—"],
  ["JPMORGAN GRWTH ADV FUND SELECT CLASS af", "", "—"],
  /* …and must KEEP, because the filing states the registrant's own word: */
  ["American Funds Growth Portfolio R6", "", "RGWGX"],
  ["American Funds Growth Portfolio Class R-4", "", "RGWEX"],
  /* TWO ASSET WORDS AFTER THE HOUSE IS REMOVED NAME A PRODUCT, so the rule is
   * never asked. These are the family whose withdrawal killed two earlier
   * drafts of it: Dimensional registers every series as a `Portfolio` and
   * filings write `Fund` or nothing at all. */
  ["DFA Global Equity I", "", "DGEIX"],
  ["DFA International Small Company Fund", "", "DFISX"],
  ["DFA US Targeted Value I", "", "DFFVX"],
  ["DFA International Value I Fund", "", "DFIVX"],
  /* ONE asset word left, and untouched, because the registrant's own word is
   * `Fund` and so is the filing's — the pair that shows the gate is the
   * vehicle noun and not the key length. */
  ["Fidelity Balanced Fund Class K", "", "FBAKX"],
  /* a Growth and Income filing still reaches Growth and Income: two asset
   * words survive the house, so the rule does not fire */
  ["American Funds Growth and Income Portfolio R6", "", "RGNGX"],
];

/* THE FILED-TICKER TABLE — `resolveFiledTicker`, one case per condition and per
 * shape read in the store. `—` means refused.
 *
 * Negative control is PER CONDITION and each variant is built DIRECTLY rather
 * than by surgery on the shipped source: `--selftest-ft-nolead` drops the
 * LEADING anchor, `--selftest-ft-nocorrob` drops the corroboration test, and
 * `--selftest-ft-noword` drops the three-letter floor. Each must fail by name
 * on exactly the cases it reaches, and the third exists only because the first
 * draft had conditions (1) and (2) and `INDEX` still got through twice. */
const SELFTEST_FT = [
  // the shape, read in the store: the symbol leads and its series corroborates
  ["VITSX - Vanguard Total Stock Market Index Inst.", "VITSX"],
  ["VIIIX Vanguard Inst Idx Inst Plus", "VIIIX"],
  ["MWTSX - Metropolitan West Total Return Cl P", "MWTSX"],
  ["MEIJX - MFS Value Fund Cl R4", "MEIJX"],
  ["DOXGX - Dodge & Cox Stock Fund", "DOXGX"],
  ["VMRXX - Vanguard Federal", "VMRXX"],
  // the price and share columns welded onto the name do not reach the lead
  ["VLCAX Vanguard Large-Cap Index Adm $144.120000 2,273.7551", "VLCAX"],
  // a renamed series still corroborates through the house it kept
  ["PRWAX - T. Rowe Price New American Growth Fund", "PRWAX"],
  // CONDITION (1): the symbol must LEAD. A real ticker sitting mid-name is a
  // reference, not the row's identity — and `lookupTicker` is free to resolve
  // the name itself, which is what these rows already do.
  ["Vanguard Total Stock Market Index VITSX", "—"],
  ["Fidelity 500 Index Fund FXAIX Institutional", "—"],
  // CONDITION (2): the series must corroborate. `INDEX` IS registered (CYBER
  // HORNET S&P 500) and must never be read as this row's symbol.
  ["INDEX Fund Institutional Plus Shares", "—"],
  // CONDITION (3): the shared token must be a WORD. Both of these corroborated
  // in the first draft — one on the numeral 500, one on the `p` of S&P.
  ["INDEX TR 500 ADMIRAL SHS", "—"],
  ["INDEX R6 Fid Infl-P Bd Idx", "—"],
  // never a candidate: no five-capital token bounded on both sides, or the
  // five capitals are not a registered symbol at all (`TOTAL` is not one, so
  // that row is refused before any condition is asked and tests none of them)
  ["VANGUARD TOTAL BOND MARKET INDEX FUND", "—"],
  ["Vitsx Vanguard Total Stock Market", "—"],
  ["TOTAL Return Bond Fund Class I", "—"],
];

/* THE TRAILING-PARENTHETICAL ARM. Pinned on both sides, and added because NOT
 * ONE of the cases above reaches it — every one of them puts the symbol FIRST,
 * which is the condition this arm exists to complement, so the existing pins
 * agreed whether or not the arm was present.
 *
 * `—` means refused. Negative control is PER CONDITION and each variant is
 * written out in full in the runner: `--notrail-contra` drops the
 * contradiction test and `--notrail-anchor` drops the terminal anchor. Each
 * must fail by name on exactly the cases it reaches.
 *
 * The anchor's control is NOT decorative, which was checked before it was
 * written: 80 store rows carry a bracketed five-capital token that is not
 * terminal, and 30 of them would resolve if the anchor were dropped. They are
 * a DIFFERENT class — the bracket is trailing and OCR debris follows it
 * (`(AMCPX) 125,380 +e`, `(RFFTX) NIA`) — so they are recorded as adjacent
 * coverage rather than silently swept in here. */
const SELFTEST_FTT = [
  // the shape: a share class stated in words and the symbol in brackets
  ["Fidelity Contrafund K6 (FLCNX)", "FLCNX"],
  ["JPMorgan Mid Cap Growth Fund Class R6 (JMGZX)", "JMGZX"],
  ["Fidelity OTC Portfolio Class K (FOCKX)", "FOCKX"],
  ["Fidelity Growth Company Fund Class K (FGCKX)", "FGCKX"],
  ["T. Rowe Price Dividend Growth Fund (PDGIX)", "PDGIX"],
  // the Institutional/Admiral pair the filing's own symbol adjudicates
  ["Vanguard Extended Market Index Fund Institutional (VIEIX)", "VIEIX"],
  ["Vanguard Total International Stock Index Fund Inst (VTSNX)", "VTSNX"],
  // THE GUARD: a two-letter transposition names a DIFFERENT FUND. The registry
  // registers VBITX as Short-Term and VBTIX as Total Bond Market, so the words
  // and the symbol name two funds that cannot both be this holding.
  ["Vanguard Total Bond Market Index Fund Institutional (VBITX)", "—"],
  // the same holding correctly spelled must still resolve, so the guard is
  // shown to turn on the DISAGREEMENT and not on the fund
  ["Vanguard Short-Term Bond Index Fund Institutional (VBITX)", "VBITX"],
  // the second instance the guard found rather than the reading
  ["Fidelity Freedom Index 2055 Fund Investor Class (FIDFX)", "—"],
  // SILENT where the words name no registered fund — which is what keeps the
  // rename family and the abbreviations, the two populations that killed the
  // subset guard
  ["TIAA-CREF LIFECYCLE INDEX 2030 INSTL (TLHIX)", "TLHIX"],
  ["Target Retire 2045 Inv (VTIVX)", "VTIVX"],
  ["Federated GOVT Obligations PRM (GOFXX)", "GOFXX"],
  // the shipped conditions still apply after the rotation: (2) corroboration
  ["Fund Institutional Plus Shares (INDEX)", "—"],
  // (1) the anchor: a bracketed symbol that is not terminal is not this arm's
  ["American Funds AMCAP A (AMCPX) 125,380 +e", "—"],
  ["Vanguard Int-Tm Bd Idx Adm Fd (VBILX) NIA", "—"],
  // not a candidate at all
  ["Vanguard Total Stock Market Index Fund", "—"],
  ["Fidelity Contrafund K6 (FLCNX", "—"],
];

/* The join arm with ONE of its conditions dropped, written out in full rather
 * than produced by patching the shipped function, so a control cannot quietly
 * repair what it is meant to detect — the failure this file already records on
 * the lead control. Exported so the SAME variant can be run over the whole
 * store, because every one of the four controls was DECORATIVE against pins I
 * chose from memory: a pin set tests the cases its author already imagined, and
 * the store is what says which cases exist. */
/* THE GATE ARM'S NEGATIVE CONTROL, and it is shaped differently from the join
 * arm's below ON PURPOSE. That one re-implements its conditions in full,
 * because the rule here is that a variant must never be produced by SURGERY ON
 * THE SHIPPED SOURCE — a sliced-and-edited copy once broke the condition it was
 * meant to widen and convicted the must-flag side, a control failing in the
 * direction that looks like success. This arm sits four lines deep inside
 * `resolve`, so re-implementing it would mean duplicating `resolve` itself and
 * the copy would rot; a drop flag the arm reads is neither a transcription nor
 * an edit, and the shipped path with no flag set is byte-identical. */
let GATE_DROP = "";
export function gateVariantFor(idx, name, iss, gdrop) {
  /* AND THE MEMO IS CLEARED ON BOTH SIDES, which is not housekeeping — it is
   * what keeps the control able to fail. `resolve` memoizes on the filed name
   * alone, so a name an earlier table already resolved would hand the variant
   * the SHIPPED answer out of the cache, and every drop would pass. */
  if (idx.memo) idx.memo.clear();
  GATE_DROP = gdrop || "";
  try { return resolveHolding(idx, name, iss); } finally {
    GATE_DROP = "";
    if (idx.memo) idx.memo.clear();
  }
}

/* The entity arm's negative control, on the `gateVariantFor` pattern: the flag
 * is set around the shipped call rather than around a copy of it, and cleared in
 * a `finally` so a throwing case cannot leave the module in the dropped state. */
export function entityVariantIndex(indexPath) {
  ENT_DROP = true;
  try { return buildIndex(indexPath); } finally { ENT_DROP = false; }
}
export function entityVariantFor(idx, name, iss, edrop) {
  if (!edrop) return resolveHolding(idx, name, iss);
  if (idx.memo) idx.memo.clear();
  ENT_DROP = true;
  try { return resolveHolding(idx, name, iss); } finally {
    ENT_DROP = false;
    if (idx.memo) idx.memo.clear();
  }
}

export function joinVariantFor(idx, name, iss, jdrop) {
  if (!jdrop) return resolveHolding(idx, name, iss);
  /* The variant mirrors `resolveHolding`'s body, so it mirrors the decode too —
   * otherwise the join controls would silently test a DIFFERENT input string
   * than the shipped path for any name carrying an escape, which is the
   * transcription rot this record has paid for five times. */
  name = decodeEntities(name);
  iss = decodeEntities(iss);
  const fixed = repairFiledName(name);
  if (fixed) { const r = resolveFaithful(idx, fixed, iss); if (r) return r; }
  const faithful = resolveFaithful(idx, name, iss);
  /* "faithless" asks the join FIRST, which is the ordering the misspelling
   * repair uses and the wrong one here: a join is speculative, so a faithful
   * answer must always win. */
  if (faithful && jdrop !== "faithless") return faithful;
  const toks = String(name || "").trim().split(/\s+/);
  if (toks.length >= 3) {
    for (let k = 0; k < toks.length - 1; k++) {
      const a = toks[k].replace(/[^A-Za-z]/g, ""), b = toks[k + 1].replace(/[^A-Za-z]/g, "");
      /* the shipped floor is ONE letter; the "floor" control raises it to three,
       * which is what the arm shipped with until the control priced it */
      const floor = jdrop === "floor" ? 3 : 1;
      if (a.length < floor || b.length < floor) continue;
      if (jdrop !== "witness" && !idx.words.has((a + b).toLowerCase())) continue;
      const cand = [...toks.slice(0, k), a + b, ...toks.slice(k + 2)].join(" ");
      const r = resolveFaithful(idx, cand, iss);
      if (r && (jdrop === "takecomparable" || !r.comparable)) return r;
    }
  }
  return faithful || null;
}

/* THE JOIN ARM. Pinned on both sides, and added because NOT ONE of the cases
 * above reaches it — every one of them already resolves, and this arm runs only
 * where nothing does, so the existing tables could not have seen it.
 *
 * The must-gains are the families read whole in the 1,638-row population: the
 * brand joins (SmartRetirement, SmallCap, LargeCap, MassMutual, AllSpring,
 * CommoditiesPlus) and the OCR SPLITS, which are the half that closes the
 * 2026-09-30 residue item (`Adm iral`, `Retirem ent`, `PRINCI PAL`).
 *
 * The must-keeps are each refused by a DIFFERENT condition, so each control
 * below has something that can fail:
 *   - `Variation Margin Receivable` — `Vari`+`ation` is NOT a registered word,
 *     so the witness refuses it; without the witness this becomes `Vari ation`
 *     and the whole v529 destruction list reopens.
 *   - `Mid Cap Index Fund` — the halves are under three letters, and `midcap`
 *     IS registered, so only the floor refuses it.
 *   - `American Funds Growth Fund of America R6` — resolves faithfully, so the
 *     arm is never reached; it pins the ordering.
 *   - `Fidelity Contrafund` — resolves COMPARABLE (the class is unstated), and
 *     a comparable answer must not be taken from an altered name. */
/* THE MANAGER-GATE ARM. Pinned on both sides, and added because NOT ONE of the
 * tables above reaches it — every case there already resolves, and this arm
 * runs only where the gate refused, so the existing pins could not have seen
 * it. The must-keeps are not invented: each is the answer one of the two
 * REFUTED earlier rules would have published, read out of the store and kept
 * so the refutation cannot be undone silently.
 * `—` means refused. */
const SELFTEST_GATE = [
  // the acronym houses the gate could never reach: a lead of four characters
  // or fewer is exactly what `managerPhrase` extends past, into the corporate
  // form, so `MFS SERIES TRUST IV` yields `mfs series` and a filing writes MFS
  ["MFS Mid Cap Growth Fund R6", "", "OTCKX"],
  ["MFS Value Fund Class R6", "", "MEIKX"],
  ["MFS International Diversification R6", "", "MDIZX"],
  ["AQR Large Cap Defensive Style Fund Class R6", "", "QUERX"],
  ["AMG Yacktman Fund I", "", "YACKX"],
  ["GMO Quality Fund R6", "", "GQESX"],
  ["RBC Emerging Markets Equity Fund R6", "", "RREMX"],
  ["CRM Mid Cap Value Fund Class Institutional", "", "CRIMX"],
  /* THESE THREE WERE PINNED FROM MEMORY FIRST AND TWO WERE WRONG — I wrote
   * TGIFX and BBBIX and the registry says TGLMX and BBBIX, and the resolver
   * says neither is reached EXACTLY. A pin written from memory is a guess; the
   * value here is the one the code produced, verified against the registry.
   *
   * And the asterisks name a RESIDUAL this arm does not fix and does not
   * cause. `TCW Securitized Bond Fund Class I` is registered `I CLASS`, and
   * `BBH ... Class Institutional` is registered `CLASS I SHARES` — the class
   * step matches neither, so the bucket stays ambiguous and the representative
   * is picked by hint order, which lands BBH on the N class. That is the
   * share-class gap this record has named repeatedly, visible here only
   * because the arm now gets far enough to reach it, and it reaches NO READER:
   * `merge-4i` stores a ticker only when the answer is not comparable. */
  /* TGLMX and MWTIX EXACT since 2026-12-22: `I CLASS` (the letter BEFORE the
   * word, at the end) is now read as Class I, which is the residual named
   * above. BBH's `CLASS I SHARES` against a filed `Class Institutional`
   * still ties, and stays pinned as the asterisk. */
  ["TCW Securitized Bond Fund Class I", "", "TGLMX"],
  ["BBH Limited Duration Fund Class Institutional", "", "BBBMX*"],
  ["TCW MetWest Total Return Bond Fund I", "", "MWTIX"],
  /* must KEEP — "the series leads with its OWN registrant's leading token",
   * refuted: a registrant named after its product satisfies it for free, and
   * this is the row it would publish — AMERICAN MUTUAL FUND for a WASHINGTON
   * MUTUAL holding, a DIFFERENT FUND. */
  ["American Funds Washington Mutual R6", "", "—"],
  /* must KEEP — "the series-leading token is RARE", refuted: rarity is not
   * house-ness. `floating` is a rare DESCRIPTIVE word and the answer is John
   * Hancock's fund for a BlackRock holding. */
  ["BlackRock Floating Rate Income Portfolio Class K", "", "—"],
  /* must KEEP — "the token leads SOME registrant", refuted the same way:
   * American Century's SHORT DURATION FUND for a Goldman Sachs holding. */
  ["Short Duration Fund", "Goldman Sachs", "—"],
  /* must KEEP — the PHRASE condition, and these are the reason it is in the
   * rule at all. Both are a house-attested lead reaching the WRONG FUND:
   * MFS Massachusetts Investors Growth Stock is not MFS Growth Fund, and a
   * Principal holding is not SA Funds' own. */
  ["MFS Massachusetts Investor Growth Fund", "", "—"],
  ["Principal Real Estate Securities SA-Z", "", "—"],
  /* must KEEP, and these are a NAMED COST rather than a save: the house is
   * named in a bracket or an issuer cell instead of in front of the fund, so
   * the phrase is absent and a correct answer is refused. Refusing a repair is
   * the safe direction. */
  ["Utilities (MFS)", "", "—"],
  ["Managed Futures Strategy Fund", "AQR Capital Management", "—"],
  /* must KEEP — a bare generic name, with and without a house in the issuer
   * cell. `Total Return Bond Fund` is the name of a dozen houses' funds. */
  ["Total Return Bond Fund", "", "—"],
  ["International fund", "MFS", "—"],
  ["Capital Appreciation Fund", "John Hancock", "—"],
];

const SELFTEST_JOIN = [
  ["JPMorgan Smart Retirement 2035 R6", "", "SRJYX"],
  ["JP Morgan Smart Retirement Income R6", "", "JSIYX"],
  ["American Funds Small Cap World R6", "", "RLLGX"],
  ["Principal Small Cap Growth I R6", "", "PCSMX"],
  ["Principal Large Cap Growth I R6 Fund", "", "PLCGX"],
  ["Mass Mutual US Government Money Market Fund", "", "MKSXX"],
  ["PIMCO Commodities Plus Strategy Instl", "", "PCLIX"],
  ["Vanguard 500 Index Adm iral", "", "VFIAX"],                       // OCR split
  ["Vanguard Short-Term Treas ury Adm", "", "VFIRX"],                 // OCR split
  ["PRINCI PAL BLUE CHIP CL R6", "", "PGBHX"],                        // OCR split
  ["American Funds New Perspec tive R6", "", "RNPGX"],                // OCR split
  ["Large Cap Index Adm iral", "Vanguard", "VLCAX"],                  // split + issuer
  /* ONE CASE PER CONDITION, AND EVERY ONE WAS TAKEN FROM THE STORE BY THE
   * CONTROL THAT NAMED IT. The four pins written here from memory first —
   * `Variation Margin Receivable Account`, `Mid Cap Index Fund`, a faithful
   * American Funds name and a bare `Fidelity Contrafund` — ALL FOUR PASSED
   * under every variant, which made all four controls decoration: a pin set
   * tests the cases its author already imagined.
   *
   * the FLOOR: with a three-letter floor this is refused, because the split
   * left `Grow` beside a two-letter `th` */
  ["Vanguard Grow th Index Adm", "", "VIGAX"],
  /* the ORDERING: a faithful answer must win. Asking the join first moves this
   * to PSSIX — Principal's fund — for a holding whose filing says Empower, and
   * does the same to 66 rows across 66 plans. */
  ["Empower S&P Small Cap 600 Index Inst", "", "MXERX"],
  /* ONLY AN EXACT ANSWER: the join offers FCNTX*, the retail class of a name
   * that states no class, and a comparable answer to a name we have already
   * altered is two inferences deep. 2,599 rows sit behind this condition. */
  ["Fidelity Contra Fund", "", "—"],
  /* THE WITNESS, AND THIS PIN IS A COST RATHER THAN A WIN. Dropping the witness
   * resolves this to BAGIX, correctly — `Ins T` is `Inst`. It stays refused
   * because `inst` is a FILER abbreviation the registry never spells, and the
   * witness is what bounds the candidate set to the registry's own vocabulary.
   * Its whole measured cost is 7 rows in 7 plans, all abbreviations of this
   * shape: `M KT`, `T ot`, `AD M`, `M M`, `A Dm`, `A F`. Named, not rounded
   * away — and the pin exists so that if the witness is ever widened, the 7
   * are what moves. */
  ["Baird Aggregate Bond Ins T", "", "—"],
];

/* THE ENTITY ARM, pinned on both sides — and ADDED BECAUSE NOT ONE OF THE 134
 * CASES ABOVE REACHES IT. Checked rather than assumed: zero pinned names carry
 * an entity reference, and zero pins expect an answer from any of the 18
 * affected registry entries, so every existing control was green whether or not
 * the decode existed.
 *
 * THE FIRST PAIR IS THE WHOLE DEFECT AND ITS OWN CONTROL: one registrant, one
 * family, one difference. `iShares S&P 500 Index Fund Class K` must resolve;
 * `iShares U.S. Aggregate Bond Index Fund Class K` must be UNCHANGED, and it is
 * what says the decode repaired a key rather than loosened the matcher. */
const SELFTEST_ENT = [
  // must RESOLVE — the registry stored the series as `iShares S&amp;P 500 ...`
  ["iShares S&P 500 Index Fund Class K", "", "WFSPX"],
  ["iShares S&P 500 Index Fund", "", "WFSPX"],
  ["ISHARES S&P 500 INDEX K", "", "WFSPX"],
  ["S&P 500 Index K", "iShares", "WFSPX"],
  ["iShares S&P 500 Index K Fund", "BlackRock", "WFSPX"],
  // must RESOLVE — the FILED name carries the escape; 3 published rows do
  ["iShares S&amp;P 500 Index Fund Class K Shares", "", "WFSPX"],
  // must RESOLVE — the ampersand is mid-series, not in a house name
  ["iShares U.S. Broker-Dealers & Securities Exchanges ETF", "", "IAI"],
  ["Principal Core Plus Bond Fund fka Bond & Mortgage Securities Fund Institutional Class", "", "PMSIX"],
  /* must RESOLVE — `&reg;`, the entity the first measurement's closed list
   * MISSED and which is MORE FREQUENT in the file than `&amp;`. The series is
   * `Return Stacked&reg; Balanced Allocation & Systematic Macro Fund`, so it
   * carries BOTH an escape and a bare ampersand: the bare one was always
   * harmless (punctuation on both sides) and the escape left `reg` keyed into
   * the series. `norm()` opens by stripping the DECODED ® — the escape walked
   * past the very line written for it. */
  ["Mutual Fund Return Stacked Balanced Allocation & Systematic Macro Fund Class A", "", "RDMAX"],
  /* must be UNCHANGED — the sibling with no ampersand, which resolved all along.
   * A decode that changed this would be loosening the matcher, not repairing a key. */
  ["iShares U.S. Aggregate Bond Index Fund Class K", "", "WFBIX"],
  /* must be REFUSED, AND PINNED AS LATENT RATHER THAN AS A WIN. The decode
   * repairs these two keys — instrumented, not assumed: the bucket is reached
   * and the filed name IS a superset of the repaired key in both — and they
   * still refuse, for a reason that has nothing to do with entities. The
   * MANAGER GATE declines them: `ershares` and `pfg jpmorgan` are
   * `managerPhrase(SERIES)` keys, and `filedMgrs` is drawn from `MANAGERS`,
   * which is built from REGISTRANT names alone (`EntrepreneurShares Series
   * Trust`, `Northern Lights Fund Trust`) — so those keys are unreachable BY
   * CONSTRUCTION. That is the 2026-10-01 09:4xZ defect in a family its
   * `houseLeads` test does not qualify.
   * So `&#153;` and the PFG half of `&reg;` change 0 published rows today, which
   * is what the whole-store diff independently said: every gained row is WFSPX
   * or IAI. Pinned here so that when the gate widens, these are what move —
   * *a repair whose key lands and whose gate refuses is latent, not shipped.* */
  ["ERShares Global Entrepreneurs Institutional Class", "", "—"],
  ["PFG JPMorgan Tactical Moderate Strategy Fund Class I", "", "—"],
  /* must be UNCHANGED — a bare `&` that opens no entity reference is left
   * exactly as filed, so the decode cannot touch an ordinary house name. */
  ["Dodge & Cox Stock Fund Class I", "", "DODGX"],
  ["Dodge & Cox Income Fund Class I", "", "DODIX"],
  /* must be REFUSED — an escaped literal must not be re-decoded into a live
   * one. `&amp;amp;` decodes to `&amp;` in ONE pass and stays unresolvable;
   * decoding twice would turn it into `S&P` and manufacture an answer for a
   * string the filing does not contain. */
  ["iShares S&amp;amp;P 500 Index Fund Class K", "", "—"],
  /* must be REFUSED — a non-entity that merely looks like one. `&notafund;` is
   * left as filed rather than guessed at. */
  ["iShares S&notanentity;P 500 Index Fund Class K", "", "—"],
];

if (process.argv.includes("--selftest")) {
  const idx = buildIndex(INDEX);
  let bad = 0, n = 0;
  for (const [name, want] of SELFTEST) {
    n++;
    const r = resolve(idx, name);
    const got = r ? r.ticker + (r.comparable ? "*" : "") : "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}`); }
  }
  for (const [name, iss, want] of SELFTEST_ISS) {
    n++;
    const r = resolveHolding(idx, name, iss);
    const got = r ? r.ticker + (r.comparable ? "*" : "") : "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}  [iss ${iss}]`); }
  }
  /* The filed-ticker table, run against the shipped predicate or against one of
   * the three deliberately-broken variants. Each variant is written out in full
   * rather than produced by editing the shipped source, so a control cannot
   * silently repair the thing it is meant to detect. */
  const drop = process.argv.includes("--nolead") ? "lead"
    : process.argv.includes("--nocorrob") ? "corrob"
    : process.argv.includes("--noword") ? "word" : "";
  const ftVariant = (name) => {
    if (!drop) return resolveFiledTicker(idx, name);
    const s = String(name || "").trim();
    const m = drop === "lead" ? /\b([A-Z]{5})\b/.exec(s) : /^([A-Z]{5})\b/.exec(s);
    if (!m) return null;
    const rec = idx.byTicker.get(m[1]);
    if (!rec) return null;
    if (drop === "corrob") return rec.ticker;
    const keep = (w) => (drop === "word" ? true : /^[a-z]{3,}$/.test(w)) && !VEHICLE_WORD.has(w);
    const own = new Set([...tokens(rec.entity).filter(keep), ...tokens(rec.series).filter(keep)]);
    /* THE WHOLE REMAINDER, both sides of the symbol — and the first version of
     * this variant sliced only what FOLLOWED it, which made the lead control
     * DECORATIVE: `Vanguard Total Stock Market Index VITSX` was then refused
     * for want of a remainder rather than for want of an anchor, so dropping
     * the anchor changed no verdict. A control that cannot fail is decoration. */
    const rest = s.slice(0, m.index) + " " + s.slice(m.index + m[1].length);
    for (const w of tokens(rest).filter(keep)) if (own.has(w)) return rec.ticker;
    return null;
  };
  if (drop) console.log(`NEGATIVE CONTROL: condition "${drop}" dropped — it must fail by name on exactly the cases it reaches`);
  for (const [name, want] of SELFTEST_FT) {
    n++;
    const got = ftVariant(name) || "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}`); }
  }
  /* The trailing arm, shipped or with ONE of its two conditions dropped. Both
   * variants are written out in full rather than produced by patching the
   * shipped function, so a control cannot quietly repair what it is meant to
   * detect — the failure this file already records on the lead control. */
  const dropT = process.argv.includes("--notrail-contra") ? "contra"
    : process.argv.includes("--notrail-anchor") ? "anchor" : "";
  const fttVariant = (name) => {
    if (!dropT) return resolveTrailingFiledTicker(idx, name, "");
    const s = String(name || "").trim();
    const m = dropT === "anchor" ? /\(\s*([A-Z]{5})\s*\)/.exec(s) : /\(\s*([A-Z]{5})\s*\)\s*$/.exec(s);
    if (!m) return null;
    const rest = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).trim();
    if (!rest) return null;
    const ftk = resolveFiledTicker(idx, m[1] + " " + rest);
    if (!ftk) return null;
    if (dropT === "contra") return ftk;                 // the transpositions return
    const rec = idx.byTicker.get(String(ftk).toUpperCase());
    if (!rec) return null;
    const words = resolveHolding(idx, rest, "");
    if (!words || !words.ticker || String(words.ticker).toUpperCase() === String(ftk).toUpperCase()) return ftk;
    const other = idx.byTicker.get(String(words.ticker).toUpperCase());
    if (!other) return ftk;
    const A = new Set(ftContent(rec.series)), B = new Set(ftContent(other.series));
    if (!A.size || !B.size) return ftk;
    const sub = (x, y) => [...x].every((w) => y.has(w));
    return (sub(A, B) || sub(B, A)) ? ftk : null;
  };
  if (dropT) console.log(`NEGATIVE CONTROL: trailing condition "${dropT}" dropped — it must fail by name on exactly the cases it reaches`);
  for (const [name, want] of SELFTEST_FTT) {
    n++;
    const got = fttVariant(name) || "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}`); }
  }
  /* The join arm, shipped or with ONE of its conditions dropped. Every variant
   * is written out here in full rather than produced by patching the shipped
   * function, so a control cannot quietly repair what it is meant to detect —
   * the failure this file already records on the lead control. */
  /* The manager-gate arm, shipped or with ONE of its two conditions dropped.
   * `--nohouse` lets any series lead qualify; `--nophrase` stops requiring the
   * series' own manager phrase in the filed name. Each must fail BY NAME on
   * exactly the cases it reaches. */
  const gdrop = process.argv.includes("--nohouse") ? "house"
    : process.argv.includes("--nophrase") ? "phrase" : "";
  if (gdrop) console.log(`NEGATIVE CONTROL: gate condition "${gdrop}" dropped — it must fail by name on exactly the cases it reaches`);
  for (const [name, iss, want] of SELFTEST_GATE) {
    n++;
    const r = gateVariantFor(idx, name, iss, gdrop);
    const got = r ? r.ticker + (r.comparable ? "*" : "") : "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}${iss ? `  [iss ${iss}]` : ""}`); }
  }
  const jdrop = process.argv.includes("--nowitness") ? "witness"
    : process.argv.includes("--nofloor") ? "floor"
    : process.argv.includes("--faithless") ? "faithless"
    : process.argv.includes("--takecomparable") ? "takecomparable" : "";
  const joinVariant = (name, iss) => joinVariantFor(idx, name, iss, jdrop);
  if (jdrop) console.log(`NEGATIVE CONTROL: join condition "${jdrop}" dropped — it must fail by name on exactly the cases it reaches`);
  for (const [name, iss, want] of SELFTEST_JOIN) {
    n++;
    const r = joinVariant(name, iss);
    const got = r ? r.ticker + (r.comparable ? "*" : "") : "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}${iss ? `  [iss ${iss}]` : ""}`); }
  }
  /* The entity arm, shipped or with the decode dropped. `--nodecode` is the
   * BEFORE state written out in full — an index built from the raw rows and a
   * filed name passed through untouched — rather than produced by patching
   * `decodeEntities`, so the control cannot quietly repair what it is meant to
   * detect. It must fail BY NAME on exactly the nine must-resolve cases while
   * every must-KEEP and must-REFUSE case holds. */
  const nodecode = process.argv.includes("--nodecode");
  let entIdx = idx;
  if (nodecode) {
    console.log("NEGATIVE CONTROL: the entity decode is dropped on BOTH sides — it must fail by name on exactly the cases it reaches");
    /* The index is REBUILT with the flag set, because the decode happens at
     * build time: dropping it only on the filed side would leave the repaired
     * keys in place and the control could not fail on the registry half. */
    entIdx = entityVariantIndex(INDEX);
  }
  for (const [name, iss, want] of SELFTEST_ENT) {
    n++;
    /* The memo is keyed on the filed name alone, so reusing a warm index would
     * hand the variant the shipped answer out of the cache and every drop would
     * pass — the failure `gateVariantFor` already records. */
    if (entIdx.memo) entIdx.memo.clear();
    const r = entityVariantFor(entIdx, name, iss, nodecode);
    const got = r ? r.ticker + (r.comparable ? "*" : "") : "—";
    if (got !== want) { bad++; console.log(`FAIL want ${want.padEnd(8)} got ${got.padEnd(8)} ${name}${iss ? `  [iss ${iss}]` : ""}`); }
  }
  console.log(bad ? `\n${bad} of ${n} FAILED` : `selftest: ${n}/${n} ok`);
  process.exit(bad ? 1 : 0);
}

if (process.argv[1] && process.argv[1].endsWith("match-sec-tickers.mjs")) {
  const idx = buildIndex(INDEX);
  console.log(`SEC index: ${idx.rows.toLocaleString()} class rows, ${idx.bySeries.size.toLocaleString()} distinct series`);
  console.log(`  generated ${idx.generated}\n  ${idx.source}\n`);

  const excl = (f) => /brokerage|self-directed|participant loan|company stock|employer (security|stock)|stable value|guaranteed|\bgic\b|annuity/i.test((f.type || "") + " " + f.name) || !f.type || f.type === "-";
  let rows = 0, exact = 0, amb = 0;
  const hits = [];
  for (let i = 0; i < 64; i++) {
    const p = path.join(root, "data/lineups", String(i).padStart(2, "0") + ".json");
    if (!fs.existsSync(p)) continue;
    const shard = JSON.parse(fs.readFileSync(p, "utf8"));
    for (const ack of Object.keys(shard)) {
      const e = shard[ack];
      if (!e.confident || !e.funds) continue;
      for (const f of e.funds) {
        if (excl(f)) continue;
        rows++;
        const r = resolve(idx, f.name);
        if (!r) continue;
        if (r.comparable) amb++; else exact++;
        if (hits.length < 200000) hits.push([f.name, r]);
      }
    }
  }
  console.log(`fund-like rows: ${rows.toLocaleString()}`);
  console.log(`  exact ticker : ${exact.toLocaleString()}  (${(100 * exact / rows).toFixed(1)}%)`);
  console.log(`  ambiguous(*) : ${amb.toLocaleString()}  (${(100 * amb / rows).toFixed(1)}%)`);
  console.log(`  TOTAL matched: ${(exact + amb).toLocaleString()}  (${(100 * (exact + amb) / rows).toFixed(1)}%)\n`);

  // deterministic pseudo-random sample for hand review
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = [];
  for (let i = 0; i < SAMPLE && hits.length; i++) pick.push(hits[Math.floor(rnd() * hits.length)]);
  console.log(`RANDOM SAMPLE OF ${pick.length} — check each filed name against the SEC series it resolved to:\n`);
  for (const [name, r] of pick) {
    console.log(`  filed : ${name}`);
    console.log(`  SEC   : ${r.series}${r.className ? "  [" + r.className + "]" : ""}`);
    console.log(`  ->      ${r.ticker}${r.comparable ? "*" : ""}   (${r.why}${r.classes ? ", " + r.classes + " classes" : ""})\n`);
  }
}
