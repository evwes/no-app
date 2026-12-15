/* wampo — WHEN A COMPARABLE SYMBOL IS NOT A COMPARABLE (2026-12-15).
 *
 * Owner decision #2 (2026-11-05) ships an asterisked COMPARABLE symbol, with no
 * fee, where the SEC registry finds the fund and the filing states no share
 * class. The regenerated table went live on 2026-12-14 and a seeded read of it
 * found three ways a comparable names the WRONG thing. Each is measured below
 * against the live table (36,027 keys, 151,693 rows / 37.97M readers):
 *
 *  1. THE FILING STATES A CLASS AND THE SYMBOL IS ANOTHER CLASS'S — 2,780 keys
 *     / 5,154 rows / 3.14M readers. The generator's own refusal asked
 *     `shareClassToken`, which reads a class only at the END of the name, so
 *     `Fidelity Freedom 2040 Z Fund`, `DFA Emerging Markets I Fund`,
 *     `FID VALUE K ¹` and `Freedom Index 2065 Premium` all reached a different
 *     class's symbol. Refused only where the stated class DIFFERS: a filed
 *     `Washington Mutual Investors a` on AWSHX (Class A) is the right class.
 *
 *  2. THE REGISTRY SERIES IS NAMED ONLY BY DESCRIPTION — 398 keys / 1,284 rows
 *     / 1.60M readers, and nearly every member read is a different fund.
 *     American Century registers a series called just `EMERGING MARKETS FUND`
 *     and GuideStone one called `Emerging Markets Equity Fund`, so DFA,
 *     BlackRock, Brandes, Driehaus, JPMorgan, Putnam and Vanguard emerging
 *     markets funds were all handed TWMIX or GEMZX. When the series name LEADS
 *     WITH A DESCRIPTIVE WORD, the filing must name the registrant.
 *     (A broader first attempt — "the series does not name its registrant" —
 *     read 2,013 keys and was mostly right answers: Nuveen under TIAA-CREF,
 *     PGIM under Prudential, Loomis Sayles under Natixis. Legacy registrant
 *     names are common; descriptor-led series names are the defect.)
 *
 *  3. AMERICAN FUNDS' PORTFOLIO SERIES ABSORBS ITS FUND NAMES — `American Funds
 *     Growth Fund` (The Growth Fund of America, AGTHX) reached GWPAX, the
 *     Growth PORTFOLIO. Only the Growth and Growth-and-Income portfolios share
 *     their descriptor with a standalone American Funds fund, so only those
 *     two require the filing to say "portfolio".
 *
 * Returns a short reason when the comparable must be refused, else null.
 * `series` is the registry's "REGISTRANT :: Fund name"; `className` its class.
 */
import { shareClassToken } from "./lib-disclose.mjs";

const CANON = { inv: "investor", adm: "admiral", admiral: "admiral", inst: "inst", instl: "inst",
  institutional: "inst", i: "inst", adv: "adv", advisor: "adv", adviser: "adv", premium: "premier",
  premier: "premier", svc: "service", service: "service", retail: "investor", investor: "investor" };
const canon = (t) => (t == null ? null : CANON[t] || t);

const TRAIL_NOISE = new Set(["fund", "funds", "portfolio", "portfolios", "shares", "share", "class", "cl", "the", "inc", "trust", "series"]);
const CLASS_WORD = /\b(premium|premier|admiral|adm|investor|inv|institutional|instl|inst|service|svc|retail|advisor|adviser)\b/;

/* The class a FILED name states, wherever it sits, or null — read only from
 * the RESIDUE the registry's own fund name does not account for. The first
 * version read the whole name and refused `JPMorgan Investor Conservative
 * Growth`, `Nationwide Investor Destinations` and `Advisor Freedom 2060`,
 * where the class word is part of the FUND's name. */
const KNOWN_LETTER = new Set("a b c d e f i k l m n p r s t y z".split(" "));
export function statedClass(raw, fundName = "") {
  const tok = (x) => String(x || "").toLowerCase().replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰*®™]/g, " ").replace(/[‐-―]/g, "-")
    .replace(/&/g, " ").replace(/[^a-z0-9-]+/g, " ").split(/\s+/).filter(Boolean);
  const fund = new Set(tok(fundName).flatMap((w) => [w, ...w.split("-")]));
  /* FAMILY BRANDS, not classes: `Fidelity Advisor …` and `Fidelity Select …`
   * name a fund line. Dropped before any class reading, because
   * `shareClassToken` reads a trailing `advisor` / `select` itself. */
  const lraw = String(raw || "").toLowerCase();
  const brand = new Set();
  if (/\b(fidelity|fid|fa)\.?\s+adv(is[eo]r)?\b/.test(lraw)) { brand.add("advisor"); brand.add("adviser"); brand.add("adv"); }
  if (/\b(fidelity|fid)\.?\s+select\b|\bselect\b.*\bportfolio\b/.test(lraw)) brand.add("select");
  let toks = tok(raw).flatMap((w) => (fund.has(w) || brand.has(w) ? [] : [w]));
  if (!toks.length) return null;
  const direct = shareClassToken(toks.join(" "));
  if (direct) return canon(direct);
  while (toks.length && TRAIL_NOISE.has(toks[toks.length - 1])) toks.pop();
  const t2 = shareClassToken(toks.join(" "));
  if (t2) return canon(t2);
  const m = toks.join(" ").match(CLASS_WORD);
  if (m) {
    return canon(m[1]);
  }
  // a lone class letter in the residue; two or more single letters are initials (J P Morgan)
  const singles = toks.filter((w) => /^[a-z]$/.test(w));
  if (singles.length === 1 && KNOWN_LETTER.has(singles[0])) return canon(singles[0]);
  return null;
}

/* The class a REGISTRY class name denotes ("Class A", "Investor Class",
 * "Fidelity Advisor Asset Manager 40%: Class A", or the fund's own name for a
 * single-class fund, which reads as no class at all). */
export function registryClass(className) {
  const s = String(className || "").toLowerCase();
  const t = shareClassToken(s);
  if (t) return canon(t);
  const m = s.match(CLASS_WORD);
  return m ? canon(m[1]) : null;
}

const DESC = new Set(("emerging small mid large core global international total high short intermediate long "
  + "ultra government income growth value equity bond real balanced strategic diversified limited multi tax "
  + "municipal inflation money treasury dividend stock opportunities aggressive conservative moderate target "
  + "retirement sustainable focused enhanced select capital u us world foreign developed frontier asia europe "
  + "latin china japan technology health energy financial utilities natural precious gold commodity "
  + "commodities floating corporate investment quality smallcap midcap largecap").split(" "));
const GEN = new Set(("the funds fund trust series inc incorporated company co corp corporation mutual world "
  + "investment investments investors investor portfolios portfolio group global international institutional "
  + "variable insurance strategic select equity income growth value index advisors advisers asset management "
  + "capital american america national first new street llc lp ltd of and for").split(" "));
const words = (s) => String(s || "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w.length >= 3);

export function comparableRefusal(raw, iss, series, className) {
  const [registrant = "", fundName = ""] = String(series || "").split("::").map((x) => x.trim());
  // 1. a stated class that is not the symbol's class
  const st = statedClass(raw, fundName);
  if (st && st !== registryClass(className)) return "class-differs";
  // 2. a descriptor-led series the filing does not attribute to its registrant
  const first = words(fundName)[0] || "";
  if (DESC.has(first)) {
    const hw = words(registrant).filter((w) => !GEN.has(w));
    const filed = new Set(words(raw + " " + iss));
    if (hw.length && !hw.some((w) => filed.has(w))) return "descriptor-series";
  }
  // 3. American Funds' Growth / Growth-and-Income PORTFOLIO without "portfolio"
  if (/american funds portfolio series/i.test(registrant)
      && /^american funds growth( and income)? portfolio$/i.test(fundName.replace(/&/g, "and").replace(/\s+/g, " ").trim())
      && !/\bport(folio)?\b/i.test(raw)) return "af-portfolio";
  return null;
}
