#!/usr/bin/env node
/* wampo — does `vehicleKeyFor` name the right vehicle?
 *
 * It decides which collective trust a filed holding IS, and the page then
 * prints that vehicle's own expense ratio and return. So a wrong answer here
 * is not a missing cell, it is a published fee belonging to a different
 * product — the error this project spends most of its effort refusing.
 *
 * Until now its pins lived inside a measurement script that CI never ran. A
 * gate that is not run is indistinguishable from no gate, so this is the gate.
 *
 * THE MUST-NOT LIST IS THE INTERESTING HALF, and every entry is a REAL filed
 * name that was reached, or nearly reached, by a version of the resolver:
 *
 *   - "T. Rowe Price Retirement 2040 Fund Class I" is the registered MUTUAL
 *     FUND, sold beside the Retirement 2040 Trust. An early version mapped it
 *     onto the trust's key; it published nothing only because that class was
 *     unsourced, which is luck rather than design. One word separates the two
 *     vehicles and the filer writes it.
 *   - "Target Retirement Income and Growth Trust" is a different product whose
 *     name CONTAINS the Income trust's. 17 rows resolved to the wrong key.
 *   - "Vanguard Target Retirement 2050 Trust FLX" is a real class Vanguard
 *     publishes no fee for, so a key would point at nothing.
 *   - "Retirement Blend Select Trust ... Cl 5" is absent from T. Rowe's
 *     brochure; "GGT TRP RETIRE DATE ..." is Great Gray's vehicle, not T.
 *     Rowe's; "TRP RETIREMENT HYB ... TR-114" states a marker the issuer does
 *     not use.
 *   - "Vanguard Institutional TR 2060" ends in a VINTAGE, not a class: the
 *     trailing word boundary is what stops its `2` being read as Trust II.
 *
 * Usage: node scripts/vehicle-key-test.mjs      (exit 1 on any failure)
 */
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ""; };
const SRC_FILE = arg("--file") || path.join(ROOT, "fund-er.js");
const src = readFileSync(SRC_FILE, "utf8");

/* `which` defaults to vehicleKeyFor so every call written before the band
 * existed keeps its meaning; the band block asks for vehicleFamilyKeyFor. A
 * name the file does not define comes back null, and calling null throws
 * loudly here rather than reading as a clean "no band". */
const load = (text, which) => {
  const fn = which || "vehicleKeyFor";
  const c = { console: { log() {}, warn() {}, error() {} }, window: {} };
  vm.createContext(c);
  vm.runInContext(text + `\nglobalThis.__fn = typeof ${fn} === 'function' ? ${fn} : null;`, c);
  return c.__fn;
};
const vk = load(src);
if (typeof vk !== "function") { console.log("FAIL vehicleKeyFor is not defined in fund-er.js"); process.exit(1); }

let bad = 0;
const fail = (m) => { bad++; console.log(`  FAIL  ${m}`); };
const ok = (m) => console.log(`  ok    ${m}`);

/* [filed name, issuer cell, expected key or null] */
const CASES = [
  /* ---- Vanguard: the class marker in each of its filed shapes ---- */
  ["Vanguard Target Retirement 2020 Fund TR I", "", "vanguard::target-retirement-2020-trust-i"],
  ["Vanguard Target Retirement 2040 Trust Plus", "", "vanguard::target-retirement-2040-trust-plus"],
  ["Vanguard Target Retirement 2035 Trust II", "", "vanguard::target-retirement-2035-trust-ii"],
  ["Vanguard Target Retirement 2030 Trust III", "", "vanguard::target-retirement-2030-trust-iii"],
  ["Vanguard Target Retirement 2065 Trust Select", "", "vanguard::target-retirement-2065-trust-select"],
  ["Target Retirement Income Trust Plus", "Vanguard", "vanguard::target-retirement-income-trust-plus"],
  ["Vanguard Target Retirement Inc Trust Plus", "", "vanguard::target-retirement-income-trust-plus"],
  ["VANGUARD TARGET RET 2070 TR I", "", "vanguard::target-retirement-2070-trust-i"],
  ["Target Retirement 2045 Trust 1", "Vanguard", "vanguard::target-retirement-2045-trust-i"],
  /* ---- the family word ABBREVIATED, MISSPELLED or ABSENT (2026-11-17) ----
   * 509 rows / 91 menus / 722,574 readers / $15.4B resolved nothing because
   * the family gate demanded `target` spelled in full and adjacent to the
   * retirement word. All 121 newly reached spellings were read; these are the
   * distinct shapes among them. */
  ["Vanguard Tgt Retire 2055 Tr I", "", "vanguard::target-retirement-2055-trust-i"],
  ["Vanguard Tgt Retire Inc Tr II", "", "vanguard::target-retirement-income-trust-ii"],
  ["VANGUARD RET INCOME TRUST II", "", "vanguard::target-retirement-income-trust-ii"],
  ["Retirement 2040 Trust II", "Vanguard", "vanguard::target-retirement-2040-trust-ii"],
  ["Vanguard Tar Ret 2070 Tr Plus", "", "vanguard::target-retirement-2070-trust-plus"],
  ["Vanguard Targel Retirement 2030 II", "", "vanguard::target-retirement-2030-trust-ii"],
  ["Vanguard Tat Retire 2060 Tr II", "", "vanguard::target-retirement-2060-trust-ii"],
  ["Target 2045 Retirement Trust I", "Vanguard", "vanguard::target-retirement-2045-trust-i"],
  ["VANGUARD FIDUCIARY TR CO RETIREMENT 2055 TR I", "", "vanguard::target-retirement-2055-trust-i"],
  /* ---- THE CLASSES SOURCED 2026-11-17 THAT NOTHING COULD REACH (2026-11-18)
   * `A`, `CT` and the abbreviated `Sel`. Measured over published+served rows
   * before the widening: Trust A 113 rows / 617,725 readers / $32.8B, Tr Sel
   * 54 rows / 189,879 readers / $11.1B, Trust CT 12 rows / 2,893 readers.
   * The `Tr A` and `Tr Sel` spellings are the live ones, not invented. */
  ["Vanguard Target Retirement 2040 Trust A", "", "vanguard::target-retirement-2040-trust-a"],
  ["VANGUARD TARGET RET 2035 TR A", "", "vanguard::target-retirement-2035-trust-a"],
  ["VANGUARD TARGET RET INC TR A", "", "vanguard::target-retirement-income-trust-a"],
  ["Target Retirement 2050 Trust A of interest", "Vanguard Fiduciary Trust Company", "vanguard::target-retirement-2050-trust-a"],
  ["Vanguard Target Retirement 2040 Trust CT", "", "vanguard::target-retirement-2040-trust-ct"],
  ["Vanguard Target Retirement Income Trust CT", "", "vanguard::target-retirement-income-trust-ct"],
  ["Vanguard Tgt Retire 2045 Tr Sel", "", "vanguard::target-retirement-2045-trust-select"],
  ["MFO VANGUARD TARGET RET 2030 TR SEL CUSIP : 92204E605", "", "vanguard::target-retirement-2030-trust-select"],
  /* ---- INCOME AND GROWTH IS ITS OWN FAMILY NOW, not a refusal (2026-11-18).
   * Six of its unit classes were sourced on 2026-11-17 — A, CT, I, II, Plus,
   * Select — so the resolver can name the product instead of refusing it. These
   * five abbreviations were MUST-NOT entries until today for the right reason
   * at the time (nothing was sourced, so the only available key was the plain
   * Income trust's, which is a different product). */
  ["Vanguard Target Retirement Income and Growth Trust I", "", "vanguard::target-retirement-income-and-growth-trust-i"],
  ["Vanguard Target Retirement Income & Growth Trust II", "", "vanguard::target-retirement-income-and-growth-trust-ii"],
  ["Target retirement income growth trust II", "Vanguard", "vanguard::target-retirement-income-and-growth-trust-ii"],
  ["Vanguard Tgt Ret Inc Gr Tr I", "", "vanguard::target-retirement-income-and-growth-trust-i"],
  ["Vanguard Tgt Retire Inc & Grow Tr I", "", "vanguard::target-retirement-income-and-growth-trust-i"],
  ["Vanguard TGT Ret Inc & Gr Trust I", "", "vanguard::target-retirement-income-and-growth-trust-i"],
  ["Vanguard Tgt Ret Inc Gr Tr II", "", "vanguard::target-retirement-income-and-growth-trust-ii"],
  ["Vanguard Tgt Ret Inc & Grow TrI", "", "vanguard::target-retirement-income-and-growth-trust-i"],
  ["Vanguard Target Retirement Income and Growth Trust A", "", "vanguard::target-retirement-income-and-growth-trust-a"],
  ["Vanguard Tgt Retire Income & Gr Tr Sel", "", "vanguard::target-retirement-income-and-growth-trust-select"],
  /* and the plain Income trust must still be the plain Income trust — the
   * product whose name is a proper PREFIX of the one above */
  ["Vanguard Tgt Retire Inc Tr II", "", "vanguard::target-retirement-income-trust-ii"],
  /* ---- VANGUARD'S INSTITUTIONAL INDEX TRUSTS, a second product line with no
   * vintage at all (2026-11-18). 22 unit classes sourced 2026-11-17, 0 rows
   * published. Every spelling below is live; `Unit Class C`, `UNIT B`,
   * `Unit D Fund` and the OCR-split `M arket` are each a filed shape. */
  ["Vanguard Institutional 500 Index Trust Unit D", "", "vanguard::institutional-500-index-trust-unit-d"],
  /* A BARE TRAILING UNIT LETTER, licensed only by a pooled TYPE cell
   * (2026-12-16). Lennar files both below under "Collective Trusts" and names
   * them as CCTs on Schedule D. Each refusal is a READ member of the 72 names
   * the bare letter first reached: lowercase = footnote marker, separate
   * account = an insurer's wrapper, registered class word = a mutual fund. */
  ["VANG INST 500 IDX D", "Vanguard", "vanguard::institutional-500-index-trust-unit-d", "Collective trust"],
  /* GREAT GRAY TRUST COMPANY's own trusts, a STATED class only (2026-12-16) */
  ["Great Gray Trust American Funds 2045 I", "", "great-gray::trust-american-funds-2045-i", "Collective trust"],
  ["GREAT GRAY TRUST AMERICAN FUNDS 2030 I", "", "great-gray::trust-american-funds-2030-i", "Collective trust"],
  ["American Funds 2050 I", "Great Gray Trust", "great-gray::trust-american-funds-2050-i", "Collective trust"],
  ["Great Gray Trust American Funds 2060 Fund Class I", "", "great-gray::trust-american-funds-2060-i", "Collective trust"],
  ["RETPILOT AMERI FDS 2040 CL R1", "GREAT GRAY TRUST COMPANY", "great-gray::retirepilot-american-funds-2040-r1", "Collective trust"],
  ["Great Gray Trust Company-RetPilot Ameri Fds 2035 CI R1", "", "great-gray::retirepilot-american-funds-2035-r1", "Collective trust"],
  ["GREAT GRAY TRT TRP 2045 TRT R1", "", "great-gray::trp-retirement-date-2045-r1", "Collective trust"],
  ["Great Gray Trust T. Rowe Price Retirement Date 2055 Trust Fee Class R1", "", "great-gray::trp-retirement-date-2055-r1", "Collective trust"],
  ["Great Gray Trust American Funds 2045", "", null, "Collective trust"],          // no class stated
  ["Great Gray Trust American Funds 2045 II", "", null, "Collective trust"],       // not Class I
  ["Wilmington Trust American Fds 2045 CL I", "", null, "Collective trust"],       // rename not sourced
  ["American Funds 2045 I", "", null, "Collective trust"],                         // no Great Gray anywhere
  ["Great Gray Trust American Funds 2045 I", "", null, "Mutual fund"],
  ["MyGuide American Funds Target Date 2045 Fund R1", "Great Gray Trust", null, "Collective trust"],
  ["RetirePilot Moderate 2045 Fund R1", "", null, "Collective trust"],
  ["Great Gray Trust Capital Group 2045 R1", "", null, "Collective trust"],
  ["Great Gray American Funds Income 2045 Fund Class I", "", null, "Collective trust"], // the Income line, a different trust
  ["T. Rowe Price Retirement 2035 Trust A", "Great Grey Trust Company", "t-rowe-price::retirement-2035-trust-class-a", "Collective trust"], // T. Rowe's own
  ["Great Gray Trust T. Rowe Price Retirement Blend 2045 Trust R1", "", null, "Collective trust"],
  /* VANGUARD RETIREMENT SAVINGS TRUST, a STATED class only (2026-12-16) */
  ["Vanguard Retirement Savings Trust III", "", "vanguard::retirement-savings-trust-iii", "Collective trust"],
  ["VANGUARD RET SAV TR IV", "", "vanguard::retirement-savings-trust-iv", "Collective trust"],
  ["Vanguard Retirement Savings Trust Ill", "", "vanguard::retirement-savings-trust-iii", "Collective trust"],
  ["Retirement Savings Trust II (i)", "Vanguard", "vanguard::retirement-savings-trust-ii", "Collective trust"],
  ["Vanguard Retirement Savings TR VIII", "", "vanguard::retirement-savings-trust-viii", "Collective trust"],
  ["Vanguard Retirement Sav Trust C", "", "vanguard::retirement-savings-trust-c", "Collective trust"],
  ["Vanguard Retirement Savings Trust", "", null, "Collective trust"],        // no class: never the base class
  ["Vanguard Retirement Savings Trust Fund", "", null, "Collective trust"],
  ["Retirement Savings Trust III", "", null, "Collective trust"],             // no Vanguard anywhere
  ["Vanguard Retirement Savings Trust IV", "", null, "Pooled separate account"],
  ["Retirement Savings Trust V", "Vanguard", null, "Mutual fund"],
  ["Vanguard Target Retirement Savings Trust III", "", null, "Collective trust"],
  ["Vanguard Retirement Savings Trust c", "", null, "Collective trust"],
  ["VG IS EXT MKT IDX D", "Vanguard", "vanguard::institutional-extended-market-index-trust-unit-d", "Collective trust"],
  ["VANGUARD TOTAL BOND MRKT IDX C", "", "vanguard::institutional-total-bond-market-index-trust-unit-c", "Collective trust"],
  ["VANG INST 500 IDX D", "Vanguard", null, "Mutual fund"],
  ["VANG INST 500 IDX D", "Vanguard", null, ""],
  ["Vanguard 500 Index Fund Adm a", "Voya Retirement Insurance & Annuity", null, "Pooled separate account"],
  ["Vanguard Total Stock Market Index Ret Opt A", "Transamerica", null, "Pooled separate account"],
  ["Vanguard Total Bond Market Index Fund Institutional Plus Shares B", "", null, "Collective trust"],
  ["VANGUARD INSTITUTIONAL 500 INDEX TRUST a", "VANGUARD FIDUCIARY TRUST COMPANY", null, "Collective trust"],
  ["VANGUARD INST 500 IDX UNIT B", "", "vanguard::institutional-500-index-trust-unit-b"],
  ["Institutional 500 Index Trust Unit Class C", "Vanguard", "vanguard::institutional-500-index-trust-unit-c"],
  ["Vanguard Institutional 500 Index Unit D", "", "vanguard::institutional-500-index-trust-unit-d"],
  ["Vanguard Institutional TTL Stock Market Index Unit B", "", "vanguard::institutional-total-stock-market-index-trust-unit-b"],
  ["Institutional Total Stock Market Index Trust Unit C", "Vanguard", "vanguard::institutional-total-stock-market-index-trust-unit-c"],
  ["Vanguard Instl Extnd Mkt Idx Unit C", "", "vanguard::institutional-extended-market-index-trust-unit-c"],
  ["Vanguard Inst Extended M arket Index Unit D Fund", "", "vanguard::institutional-extended-market-index-trust-unit-d"],
  ["Vanguard Instl Ttl Bond Mkt Idx Unit C", "", "vanguard::institutional-total-bond-market-index-trust-unit-c"],
  ["Institutional Total International Stock Market Index Trust Unit Class C", "Vanguard", "vanguard::institutional-total-international-stock-market-index-trust-unit-c"],
  ["Vanguard Developed Markets Index Trust Fund Unit D", "", "vanguard::developed-markets-index-trust-unit-d"],
  /* ---- T. Rowe Price ---- */
  ["T. Rowe Price Retirement 2030 Trust Class A", "", "t-rowe-price::retirement-2030-trust-class-a"],
  ["Retirement 2035 Trust Class A", "T. Rowe Price", "t-rowe-price::retirement-2035-trust-class-a"],
  ["T Rowe Price Retirement Blend 2035 Trust Class A", "", "t-rowe-price::retirement-blend-2035-trust-class-a"],
  ["TRP Retirement 2040 Trust Cl F", "", "t-rowe-price::retirement-2040-trust-class-f"],
  ["T. Rowe Price Retirement Balanced Trust Class A", "", "t-rowe-price::retirement-balanced-trust-class-a"],

  /* ---- MUST NOT RESOLVE, each for its own reason ---- */
  ["T. Rowe Price Retirement 2040 Fund Class I", "", null],          // the MUTUAL FUND
  /* carried out of the live store by the guard measurement: the filer printed
   * the mutual fund's own TICKER in the name, and without the trust
   * requirement this resolves to the TRUST's key. 567 filed names / 874 rows
   * are in this shape. */
  ["TRVQX - T. Rowe Price 2070 Retirement Class I", "", null],
  ["T. Rowe Price Retirement 2040 Fund", "", null],
  ["T. Rowe Price Retirement Blend Select Trust Cl 5", "", null],    // a different trust
  ["GGT TRP RETIRE DATE 2030 TR R1", "", null],                      // a different TRUSTEE
  ["TRP RETIREMENT HYB 2025 TR-114", "", null],                      // a marker the issuer does not use
  ["T. Rowe Price Retirement Hybrid 2030 Trust Class T5", "", null], // HELD: fee equivalence not stated for Hybrid
  ["T. Rowe Price Target 2030 Trust Class A", "", null],             // the Target line, not Retirement
  /* THE INCOME-AND-GROWTH WELD, which is what is left of that refusal once the
   * product has its own sourced classes (2026-11-18). The loose growth token
   * still refuses; only ADJACENCY assigns. This name is two menu rows glued by
   * the parser, so its value belongs to one of two different products and
   * nothing says which — and the two products' fees are IDENTICAL class for
   * class, so only the return would have carried the error. */
  ["Vanguard Target Retirement Income Trust II and Growth Trust II", "", null],
  ["Target retirement income growth trust II", "", null],            // no Vanguard token anywhere
  /* A BARE TRAILING LETTER AFTER A VINTAGE IS A FOOTNOTE MARKER, NOT A CLASS,
   * and that is measured: 54 names / 71 rows / 23 plans / 128,761 readers carry
   * one, and the same menus repeat it on every vintage. The second case states
   * class PLUS and carries the marker too — the explicit class must win. */
  ["Vanguard Target Retirement 2040 a", "", null],
  ["VANGUARD TARGET RETIRE TRUST PLUS 2035 a", "VANGUARD FIDUCIARY TRUST COMPANY",
    "vanguard::target-retirement-2035-trust-plus"],
  /* AN INDEX TRUST WHOSE LINE IS NOT SOURCED, and whose line word is a bare
   * `Bond`: only the TOTAL bond trust is published, and Vanguard's
   * institutional bond CIT shelf is not one product. 3 rows / 24,127 readers /
   * $125.0M, refused by requiring the `total` token rather than by a list. */
  ["VANGUARD BOND INDEX UNIT D", "", null],
  ["Vanguard Russell 1000 Growth Index Trust Unit A", "", null],      // a line with no published fee
  ["Vanguard Institutional 500 IDX Trust FLX", "", null],             // FLX states no unit class
  ["Vanguard Institutional 500 Index Trust", "", null],               // states no class at all
  /* A DIFFERENT VANGUARD PRODUCT WELDED IN FRONT OF A REAL ONE. Vanguard
   * Retirement SAVINGS Trust is a stable-value fund; the parser glued it to a
   * target-date row and the class token `Trust III` is the savings trust's.
   * It published nothing only because Trust III vintages are dormant. */
  ["Savings Trust III Vanguard Tgt Retire 2020", "", null],
  /* pinned null so the TARGET arm could not claim it (no vintage); since
   * 2026-12-16 its own arm answers, with the class it actually states */
  ["VANGUARD RETIREMENT SAVINGS TRUST III", "", "vanguard::retirement-savings-trust-iii"],
  /* ---- T. ROWE'S INCOME SERIES IS A DIFFERENT PRODUCT FROM THE DATED ONE,
   * and the resolver published the dated one's fee and return on its rows
   * until 2026-11-17. Found by a seeded draw over the band population, then
   * CONFIRMED by reading whole menus: every affected menu carries BOTH rows,
   * as separate line items with different values —
   *
   *   Costco   TRP Ret 2020 Active Trust K        $392,108,000
   *            TRP Ret 2020 Active Trust-Income K   $9,809,000
   *   AARP     Retire 2020 Fund TR B               $45,269,058
   *            Retire 2020 Fund TR Income B           $429,476
   *
   * so they are not one product read two ways. Nothing in the sourced set is
   * a dated T. Rowe income family (only retirement-balanced), so there is no
   * figure to give these rows and the dated series' figure is another
   * product's. 7 rows / 5 menus / 289,425 readers / $14.3M were showing one.
   * The guard refuses a name stating a year AND an income/balanced word,
   * which is the refusal the Vanguard arm has carried since its weld census. */
  ["T. Rowe Price TRP Ret 2020 Active Trust-Income K", "", null],
  ["T. Rowe Price Retire 2025 Fund TR Income B", "", null],
  ["Retirement 2020 Trust Income F", "", null],
  ["TRP RET 2025 TR-INCOME F", "", null],
  ["Balanced Trust Class A T. Rowe Price Retirement 2010", "", null], // two products welded
  /* and the siblings that must SURVIVE it — the plain vintage, and Balanced,
   * whose income-ish word is its ONLY vintage and so states no second one */
  ["T. Rowe Price TRP Ret 2020 Active Trust K", "", "t-rowe-price::retirement-2020-trust-class-k"],
  ["T. Rowe Price Retirement Balanced Trust K", "", "t-rowe-price::retirement-balanced-trust-class-k"],

  /* ---- SCHWAB (2026-11-17) -------------------------------------------------
   * Schwab's own month-end workbook states a fee and a full trailing curve per
   * named unit class; `docs/sources/` carries the owner-supplied copy, and
   * `docs/sources/README.md` says why it is not fetched live. Only SIRT and
   * SMRT are resolved — ITF's one filed appearance states `CL I`, which is not
   * one of its three published class names (Retirement / Institutional /
   * Select), and mapping it would be a guess.
   *
   * The must-resolve spellings are the live ones: `Schwab Idx Ret Trust 2030 I`
   * carries 122,833 readers per vintage across twelve vintages. */
  ["Schwab Idx Ret Trust 2030 I", "", "schwab::sirt-2030-trust-class-i"],
  ["Schwab Idx Ret Trust 2065 I", "", "schwab::sirt-2065-trust-class-i"],
  ["Collective Investment Funds Schwab Idx Ret Trust 2010 I", "", "schwab::sirt-2010-trust-class-i"],
  ["Schwab Managed Retirement Trust 2040 Class IV", "", "schwab::smrt-2040-trust-class-iv"],
  /* MUST NOT — the same house's REGISTERED products, at different prices. Both
   * are in the store and both would be priced from a trust's workbook. They are
   * refused by construction: the family word (Idx / Indexed / SIRT / Managed /
   * SMRT) is absent from each, so no deny-list is doing the work. */
  ["SCHWAB TARGET 2045", "", null],
  ["SCHWAB CAPITAL TRUST TARGET 2045", "", null],
  ["SCHWAB INST LCP VAL TRUST CL I", "", null],         // a class ITF does not have
  ["Schwab Bank Savings", "Charles Schwab Trust Bank", null],        // a bank deposit
  ["Personal Choice Brokerage Account", "Charles Schwab Trust Bank", null],
  ["SCHWAB TRUST BANK", "", null],                      // the trustee, not a fund
  /* THE LIVE SPELLINGS THE SIZING REGEX MISSED, each carrying real readers:
   * `SCHWAB INDEX RET 2030 IV` (98,459 per vintage) and `Schwab Index Ret Tr Fd
   * 2045 CL IV`, plus the `Mng`/`Mngd` contraction of Managed (12,931). */
  ["SCHWAB INDEX RET 2030 IV", "", "schwab::sirt-2030-trust-class-iv", "Collective trust"],
  ["Schwab Index Ret Tr Fd 2045 CL IV", "Charles Schwab Trust Bank", "schwab::sirt-2045-trust-class-iv", "Collective trust"],
  /* ... and the SAME NAME with NO type cell resolves NOTHING: `Tr Fd` is not
   * the word "Trust", so nothing licenses the trailing class. 5,246 readers
   * sit in that shape; a named gap rather than a silent one. */
  ["Schwab Index Ret Tr Fd 2045 CL IV", "Charles Schwab Trust Bank", null],
  ["Schwab Mngd Ret Trust Income Cl IV", "", "schwab::smrt-income-trust-class-iv"],
  /* SCHWAB IN THE ISSUER CELL IS THE CUSTODIAN. This is a VANGUARD fund held at
   * Schwab Trust Bank, and neutering the line word over all 6,672 live Schwab
   * triples resolved it to `schwab::sirt-income-trust-class-i` — another
   * house's fund wearing Schwab's key. `SCHWAB_NOT_OURS` refuses it on the
   * NAME, so the protection no longer depends on the line word. */
  ["VGD TARGET RET INCOME GROWTH I", "Charles Schwab Trust Bank", null],
  ["Schwab Managed Retirement Trust 2040 Class IV", "", "schwab::smrt-2040-trust-class-iv"],
  ["Vanguard Target Retirement 2050 Trust Flex", "", null],          // real class, no published fee
  /* A NAME STATING TWO VINTAGES NAMES NEITHER — found by a seeded draw, then
   * read as a class: these are two adjacent menu rows WELDED by the parser, so
   * the row's value belongs to one of them and nothing says which. 35 rows. */
  ["Vanguard Target Retirement 2025 Income Trust II Fund", "", null],
  ["Income Trust Plus Vanguard Target Retirement 2020", "", null],
  ["Target Retirement 2035 Income Trust II", "", null],
  /* and the honest Income trust, which must survive that guard */
  ["Vanguard Target Retirement Income Trust II", "", "vanguard::target-retirement-income-trust-ii"],
  ["VANGUARD TARGET RET INC TR I", "", "vanguard::target-retirement-income-trust-i"],
  ["Vanguard Target Retirement 2050 Fund", "", null],                // states no class
  ["Vanguard Target Retirement Trust Plus", "The Vanguard Group, Inc.", null], // no vintage; `Inc.` must not supply one
  ["Vanguard Institutional TR 2060", "", null],                      // `TR 2060` is a vintage, not a class
  ["Fidelity Freedom 2030 Trust Class K", "", null],                 // a house with no adapter
];

/* A FOURTH ELEMENT CARRIES THE TYPE CELL, because it is part of what the
 * resolver reads and this loop could not express it. `SCHWAB INDEX RET 2030 IV`
 * carries no trust WORD, so the filer's own type cell is the only thing that
 * licenses reading its trailing `IV` as a unit class — exactly as for the T.
 * Rowe arm. Omitting it means "no type stated", which is itself a real case. */
for (const [n, iss, want, type] of CASES) {
  const got = vk(n, iss, type);
  if (got === want) continue;
  fail(`want ${want === null ? "no key" : want}\n        got  ${got === null ? "no key" : got}\n        for  ${JSON.stringify(n)}${iss ? ` [iss ${JSON.stringify(iss)}]` : ""}${type ? ` [type ${JSON.stringify(type)}]` : ""}`);
}
if (!bad) ok(`${CASES.length} cases: ${CASES.filter((c) => c[2]).length} must-resolve, ${CASES.filter((c) => !c[2]).length} must-not`);

/* EVERY KEY THE RESOLVER CAN PRODUCE MUST EXIST IN THE SOURCED FILE, or the
 * resolver is naming a vehicle nobody priced. This is not a style point: the
 * T. Rowe arm shipped with 185 filed names resolving to keys that did not
 * exist, every one of them a mutual fund wearing a trust's key. */
const VEH = JSON.parse(readFileSync(path.join(ROOT, "data", "fund-facts.json"), "utf8")).vehicles || {};
const missing = CASES.filter(([, , w]) => w).map(([, , w]) => w).filter((k) => !VEH[k]);
if (missing.length) fail(`${missing.length} expected key(s) are absent from data/fund-facts.json: ${missing.slice(0, 4).join(", ")}`);
else ok(`every must-resolve key exists in the sourced file (${Object.keys(VEH).length} vehicles)`);

/* SINGLE-PROTECTION MUTATIONS: each neuters ONE condition and names a case
 * that must change verdict. A mutation that changes nothing is a condition
 * that protects nothing. */
/* ONLY THE TWO GUARDS THAT ARE LOAD-BEARING ON LIVE DATA ARE MUTATED HERE,
 * and that is a measurement rather than a judgement. Each refusal in
 * `vehicleKeyFor` was neutered in turn against all 98,439 distinct (name,
 * issuer) pairs of the two houses, counting the names it and ONLY it refuses:
 *
 *   trp "must say Trust"      567 names /  874 rows   <- mutated below
 *   vanguard growth refusal    44 names /  119 rows   <- mutated below
 *   trp hybrid hold                 0 names
 *   trp select / great-gray         0 names
 *   vanguard FLX refusal            0 names
 *
 * THE THREE ZEROS ARE NOT DEAD CODE AND ARE NOT PRETENDED TO BE LOAD-BEARING.
 * Each is redundant TODAY with the class matcher, which already refuses their
 * cases for a different reason: "Class T5" and "Cl 5" are outside the a-k
 * class range, and "Trust Flex" names no class the matcher knows. Mutating
 * them would print "protects nothing", which is true and useless — *a case
 * protected by two conditions cannot fail for either, so it proves neither*.
 * They stay because the redundancy is the class matcher's and not theirs: the
 * day someone widens that range to cover T-classes, the hybrid hold becomes
 * the only thing standing between a Hybrid row and a fee whose equivalence to
 * an expense ratio nobody has read. The assertion below is the honest one —
 * the refusal holds — and the count above is re-measurable with the same
 * neutering if anyone doubts it. */
const MUTATIONS = [
  /* ANCHORED ON THE LINE AS IT NOW STANDS. This mutation was written against
   * `if (!/\btrusts?\b/i.test(n)) return null;` and that line was rewritten
   * when the filer's TYPE cell was threaded in, so the replace stopped
   * matching and the test began reporting "malformed" — a RED gate, which is a
   * gate that stopped rather than a gate that passed. The lesson is the one
   * already on the record: anchor a mutation on the line it is meant to
   * mutate, and a mutation that silently stops applying is indistinguishable
   * from a condition that protects nothing. The test's own
   * "did not change the source" branch is what caught it. */
  ["trp trust requirement", (t) => t.replace(
    '  if (!TRP_TRUST_WORD.test(n) && !VEHICLE_TYPE_IS_TRUST.test(String(type || ""))) return null;',
    "  // refusal removed"),
    "T. Rowe Price Retirement 2040 Fund Class I", null],
  /* RE-ANCHORED 2026-11-18. This mutation used to delete
   * `if (vintage === "income" && VG_TRUST_GROWTH.test(n)) return null;`, and
   * that line no longer exists — the growth branch now ASSIGNS the Income and
   * Growth family instead of refusing. Neutering the branch's condition makes
   * every Income and Growth row resolve to the plain INCOME trust's key, which
   * is a different product with the same fees and a different return, so the
   * case is "the answer must not be the Income trust's key". */
  ["vanguard growth branch", (t) => t.replace(
    '  if (vintage === "income" && VG_TRUST_GROWTH.test(n)) {',
    "  if (false) {"),
    "Vanguard Target Retirement Income and Growth Trust I",
    "vanguard::target-retirement-income-and-growth-trust-i"],
  /* AND THE ADJACENCY REQUIREMENT, which is the only thing standing between the
   * weld and a published return belonging to one of two products. Without it
   * `... Income Trust II and Growth Trust II` resolves. */
  ["vanguard income-growth adjacency", (t) => t.replace(
    "    if (!VG_TRUST_INCOME_GROWTH.test(n)) return null;", "    // refusal removed"),
    "Vanguard Target Retirement Income Trust II and Growth Trust II", null],
  ["vanguard two-vintage refusal", (t) => t.replace("  if (yr && VG_TRUST_TWO_VINTAGE.test(n)) return null;", "  // refusal removed"),
    "Vanguard Target Retirement 2025 Income Trust II Fund", null],
  /* THE WIDENED GROWTH GUARD, mutated back to the spelled-out-only pattern it
   * had before 2026-11-17. The case is the ABBREVIATION, which is the only
   * thing this widening buys: the mutation above neuters the whole refusal and
   * so cannot tell the narrow pattern from the wide one. */
  ["vanguard growth ABBREVIATION", (t) => t.replace(
    "const VG_TRUST_GROWTH = /\\bgro?w?th\\b|\\bgrow?\\b|\\bgr\\b/i;",
    "const VG_TRUST_GROWTH = /\\bgro?w?th\\b/i;"),
    "Vanguard Tgt Ret Inc Gr Tr I", "vanguard::target-retirement-income-and-growth-trust-i"],
  /* ---- THE INDEX-TRUST ARM'S OWN CONDITIONS (2026-11-18), one case each where
   * the condition named is the ONLY protection. */
  ["index arm needs a stated UNIT class", (t) => t.replace(
    "  const cls = n.match(VG_IDX_UNIT_CLASS)\n",
    '  const cls = ["", "a"] || n.match(VG_IDX_UNIT_CLASS)\n'),
    "Vanguard Institutional 500 Index Trust", null],
  /* each Great Gray refusal, alone (2026-12-16) */
  ["GG needs a stated Class I", (t) => t.replace(
    "if (!GG_CLASS_I.test(n.trim())) return null;", ""),
    "Great Gray Trust American Funds 2045", null, "", "Collective trust"],
  ["GG refuses its sibling lines", (t) => t.replace(
    "if (GG_SIBLING.test(n)) return null;", ""),
    "Great Gray American Funds Income 2045 Fund Class I", null, "", "Collective trust"],
  ["GG refuses a mutual-fund type", (t) => t.replace(
    "if (GG_TYPE_REFUSED.test(String(type || \"\"))) return null;", ""),
    "Great Gray Trust American Funds 2045 I", null, "", "Mutual fund"],
  ["GG needs the house in the hay", (t) => t.replace(
    "if (!GG_HOUSE.test(hay)) return null;", ""),
    "American Funds 2045 I", null, "", "Collective trust"],
  ["GG T. Rowe line needs Great Gray in the NAME", (t) => t.replace(
    "if (!/great\\s*gr[ae]y/i.test(n) || !GG_CLASS_R1.test(n)) return null;", "if (!GG_CLASS_R1.test(n)) return null;"),
    "T. Rowe Price Retirement 2035 Trust R1", null, "Great Grey Trust Company", "Collective trust"],
  /* each Retirement Savings Trust refusal, alone (2026-12-16) */
  ["RST refuses a separate account", (t) => t.replace(
    "const VG_RST_TYPE_REFUSED = /separate account|", "const VG_RST_TYPE_REFUSED = /^$x|"),
    "Vanguard Retirement Savings Trust IV", null, "", "Pooled separate account"],
  ["RST refuses a Target name", (t) => t.replace(
    "if (/\\btarget\\b|\\btgt\\b/i.test(n)) return null;", ""),
    "Vanguard Target Retirement Savings Trust III", null, "", "Collective trust"],
  ["RST letter class must be uppercase", (t) => t.replace(
    "if (c.length === 1 && !/^[B-F]$/.test(c)) return null;", ""),
    "Vanguard Retirement Savings Trust c", null, "", "Collective trust"],
  ["RST needs Vanguard in the house", (t) => t.replace(
    "function vanguardRstVehicleParts(n, house, type) {\n  if (!VG_TRUST_FAMILY.test(house)) return null;",
    "function vanguardRstVehicleParts(n, house, type) {"),
    "Retirement Savings Trust III", null, "", "Collective trust"],
  /* each refusal of the BARE trailing letter, alone (2026-12-16) */
  ["bare letter needs a pooled type cell", (t) => t.replace(
    "(VEHICLE_TYPE_IS_TRUST.test(t) && !VG_IDX_TAIL_TYPE_REFUSED", "(true && !VG_IDX_TAIL_TYPE_REFUSED"),
    "VANG INST 500 IDX D", null, "Vanguard", "Mutual fund"],
  ["bare letter refuses a separate account", (t) => t.replace(
    "const VG_IDX_TAIL_TYPE_REFUSED = /separate account/i;", "const VG_IDX_TAIL_TYPE_REFUSED = /^$x/;"),
    "Vanguard Inst 500 Idx Tr A", null, "", "Pooled separate account"],
  ["bare letter refuses a registered class word", (t) => t.replace(
    "const VG_IDX_TAIL_NAME_REFUSED = /", "const VG_IDX_TAIL_NAME_REFUSED = /^$x/; const VG_IDX_UNUSED = /"),
    "Vanguard Total Bond Market Index Fund Institutional Plus Shares B", null, "", "Collective trust"],
  ["bare letter must be UPPERCASE", (t) => t.replace(
    "const VG_IDX_CLASS_TAIL = /\\s([A-D])\\s*$/;", "const VG_IDX_CLASS_TAIL = /\\s([A-D])\\s*$/i;"),
    "VANGUARD INSTITUTIONAL 500 INDEX TRUST a", null, "VANGUARD FIDUCIARY TRUST COMPANY", "Collective trust"],
  /* the bond line's `total` conjunct, which is what refuses a bare Bond Index
   * — and it is the ONLY thing refusing it, since every other condition passes */
  ["index bond line needs TOTAL", (t) => t.replace(
    '["institutional-total-bond-market-index", /^(?=.*\\bbonds?\\b)(?=.*\\b(?:total|ttl|tot)\\b)/i]',
    '["institutional-total-bond-market-index", /\\bbonds?\\b/i]'),
    "VANGUARD BOND INDEX UNIT D", null],
  /* AND THE LINE ORDER, which is the whole defence against laundering one
   * index's price onto another: Total International Stock Market carries the
   * Total Stock Market line's tokens, so if the international line stops being
   * asked first this row takes the domestic trust's fee and return (YTD 8.02
   * against 9.56). */
  ["index line order: international before total-stock", (t) => t.replace(
    '  ["institutional-total-international-stock-market-index", /\\binternational\\b|\\bintl\\b|\\bint\'l\\b|\\bintrntl\\b/i],\n', ""),
    "Vanguard Institutional Total International Stock Market Index Unit D",
    "vanguard::institutional-total-international-stock-market-index-trust-unit-d"],
  /* and the other-product refusal, whose case the class matcher does NOT also
   * refuse — `Trust III` is a class the matcher knows, so without this line
   * the weld resolves to a real 2020 key. */
  ["vanguard other-product refusal", (t) => t.replace("  if (VG_TRUST_OTHER_PRODUCT.test(n)) return null;", "  // refusal removed"),
    "Savings Trust III Vanguard Tgt Retire 2020", null],
  /* T. Rowe's own two-vintage refusal, whose case the Vanguard one cannot
   * cover: they are separate lines in separate arms. */
    ["trp two-vintage refusal", (t) => t.replace(
    '  if (yr && /\\bincome\\b|\\bbalanced\\b/i.test(n)) return null;', "  // refusal removed"),
    "T. Rowe Price TRP Ret 2020 Active Trust-Income K", null],
];
/* the redundant three, asserted as REFUSALS rather than as mutations */
/* SCHWAB'S OTHER-HOUSE REFUSAL IS REDUNDANT TODAY AND SAYS SO. Its motivating
 * row is `VGD TARGET RET INCOME GROWTH I` — a VANGUARD fund held at Charles
 * Schwab Trust Bank, which reaches the Schwab arm at all because the house test
 * reads the ISSUER CELL and that cell names the CUSTODIAN. Neutering the LINE
 * WORD over all 6,672 live Schwab triples resolved it to
 * `schwab::sirt-income-trust-class-i` — another house's fund on Schwab's key.
 *
 * With both conditions present the line word already blocks it, so mutating
 * `SCHWAB_NOT_OURS` alone changes nothing and prints "protects nothing". That
 * is true, and the reason it is asserted here rather than mutated. It stays
 * because the redundancy belongs to the LINE WORD, not to it: the line word was
 * widened to accept `Mng`/`Mngd` in this same commit, and every such widening
 * is a fresh chance for another house's name to carry a token this arm reads. */
/* AND TWO MORE JOIN THEM 2026-11-18, both measured INERT on the live store
 * rather than assumed to be load-bearing:
 *
 *  - the index arm's `VG_IDX_INDEX_WORD` requirement refuses **0 of the live
 *    rows**: every Vanguard row carrying a unit class and one of the six line
 *    words also spells `Index` or `Idx`. Mutating it would print "protects
 *    nothing", which is true and useless. It stays because it is the only thing
 *    that keeps a NON-index Vanguard trust sold in unit classes from being
 *    priced off an index trust's sheet the day one is filed.
 *  - the index arm carries NO other-house refusal at all, and that is this
 *    measurement rather than an omission: of the live rows the arm can reach,
 *    **0** also name BlackRock, State Street, Northern Trust, Fidelity, T. Rowe,
 *    Schwab, PIMCO, Invesco, TIAA, JPMorgan or Dimensional, after the custodian
 *    phrase is stripped. Schwab's arm needs such a refusal because `Charles
 *    Schwab Trust Bank` is a RECORDKEEPER for every house's funds; Vanguard's
 *    issuer cells here name Vanguard entities. A guard with a measured blocking
 *    population of zero would also have cost the legitimate rows filed as
 *    `Fidelity Management Trust Company - Vanguard …`. */
for (const [label, n] of [["schwab other-house", "VGD TARGET RET INCOME GROWTH I"],
                          ["hybrid hold", "T. Rowe Price Retirement Hybrid 2030 Trust Class T5"],
                          ["select / great gray", "T. Rowe Price Retirement Blend Select Trust Cl 5"],
                          ["FLX", "Vanguard Target Retirement 2050 Trust Flex"],
                          ["index arm needs the word Index", "Vanguard Institutional 500 Unit D"],
                          ["index arm, Trust FLX", "Vanguard Extended Market Index Trust FLX"]]) {
  if (vk(n, "") !== null) fail(`${label}: ${JSON.stringify(n)} must resolve to nothing`);
}
/* THE PREMISE IS CHECKED BEFORE THE MUTATION, ADDED 2026-11-18, AND IT CAUGHT A
 * DECORATIVE CONTROL THE SAME MINUTE. The loop below only ever asserted that the
 * MUTANT stops answering `want`; it never asserted that the SHIPPED resolver
 * answers `want` in the first place. Two index-arm mutations written that
 * morning used an issuer-cell spelling, and this loop calls `vk(name, "")` with
 * no issuer — so the unmutated resolver already answered null, the mutant also
 * answered null, and the mutation "passed" while proving nothing. *A control
 * that cannot fail is decorative*, and a mutation whose case the shipped code
 * does not cover cannot fail. */
for (const [label, mutate, name, want, mIss = "", mType] of MUTATIONS) {
  const base = vk(name, mIss, mType);
  if (base !== want) {
    fail(`mutation "${label}" is VACUOUS: the shipped resolver answers ${base === null ? "no key" : base} for ${JSON.stringify(name)}, not the ${want === null ? "no key" : want} this case is written against`);
    continue;
  }
  const m = mutate(src);
  if (m === src) { fail(`mutation "${label}" did not change the source — it is malformed`); continue; }
  let mvk;
  try { mvk = load(m); } catch (e) { fail(`mutation "${label}" would not load: ${e.message}`); continue; }
  if (mvk(name, mIss, mType) === want) fail(`mutation "${label}" still answers ${want} for ${JSON.stringify(name)} — the condition protects nothing`);
}
if (!bad) ok(`${MUTATIONS.length} single-protection mutations, each with a case where it is the only protection`);

/* ---- THE FEE/RETURN BAND ------------------------------------------------
 * `vehicleFamilyKeyFor` answers a FAMILY for a row that names the trust and
 * not the unit class, and the page prints a RANGE across that family's
 * published classes. It is a published claim, so it gets the same treatment
 * as the class keys above.
 *
 * THE MUST-NOT LIST IS AGAIN THE INTERESTING HALF, and all three refusals
 * were measured over live rows rather than imagined:
 *   - the trust word belongs to the CUSTODIAN ("Vanguard Fiduciary Trust
 *     Company ... 2045 Fund"), which says nothing about the vehicle: 156 rows.
 *   - the name states a CLASS, so an exact figure outranks any range.
 *   - the name's vehicle word is "Fund", which is the registered mutual
 *     fund's own name on a row whose type cell says trust. Nothing says which
 *     cell is wrong, so neither figure may be published.
 */
{
  const famKey = load(src, "vehicleFamilyKeyFor");
  const BANDS = (() => {
    const f = path.join(ROOT, "fund-facts.js");
    if (!existsSync(f)) return null;
    const c = vm.createContext({ window: {} });
    vm.runInContext(readFileSync(f, "utf8") + ";globalThis.__b=typeof FUND_VEHICLE_BANDS===\"object\"?FUND_VEHICLE_BANDS:null;", c);
    return c.__b;
  })();
  const BAND_CASES = [
    ["T. Rowe Price Retirement 2050 Trust", "", "t-rowe-price::retirement-2050"],
    ["Vanguard Target Retirement Income Trust", "", "vanguard::target-retirement-income"],
    ["Retirement 2040 Active Trust", "T. Rowe Price Trust Company", "t-rowe-price::retirement-2040"],
    ["T Rowe Price Retirement Blend 2035 Trust", "", "t-rowe-price::retirement-blend-2035"],
    /* INCOME AND GROWTH GAINS A BAND TOO (2026-11-18), because the resolver now
     * answers a FAMILY for it where it used to refuse the product outright. The
     * band is the sanctioned answer for a row that names the trust and not the
     * unit class — six classes are sourced, so the range is over named,
     * published figures. */
    ["Vanguard Target Retirement Income and Growth Trust", "", "vanguard::target-retirement-income-and-growth"],
    ["VANGUARD TARGET RETIREMENT INCOME AND GROWTH TRUST", "", "vanguard::target-retirement-income-and-growth"],
    /* and a stated class on the SAME product still beats the range */
    ["Vanguard Target Retirement Income and Growth Trust Select", "", null],
    /* AN INDEX TRUST NEVER BANDS. `vehicleFamilyOfKey` cannot parse a
     * `-trust-unit-x` key, so no band exists for those lines, and the arm
     * deliberately returns no family rather than asking the page for a range
     * that was never built. */
    ["Vanguard Institutional 500 Index Trust", "", null],
    ["Vanguard Institutional Extended Market Index Trust", "", null],
    /* MUST NOT BAND */
    ["Vanguard Fiduciary Trust Company Vanguard Target Retirement 2045 Fund", "", null],
    ["Fidelity Management Trust Company Vanguard Target Retirement 2030 Fund", "", null],
    ["Empower Trust Company, LLC - Vanguard Target Retirement 2040", "", null],
    ["Vanguard Target Retirement 2050 Fund", "", null],
    ["Vanguard Target Retirement 2040 Trust II", "", null],   // states a class: exact wins
    ["T. Rowe Price Retirement 2040 Trust Class A", "", null],// ditto
    ["T. Rowe Price Retirement Hybrid 2030 Trust", "", null], // the held line
    ["Schwab Indexed Retirement Trust Fund 2030", "", "schwab::sirt-2030"],
    ["Collective Trust - Schwab Managed Retirement Trust 2040", "", "schwab::smrt-2040"],
    ["SCHWAB TARGET 2045", "", null],                        // the registered fund
    ["VGD TARGET RET INCOME GROWTH I", "Charles Schwab Trust Bank", null],
    ["T. Rowe Price Retire 2025 Trust Income Fund", "", null],// two vintages
    ["Fidelity Freedom 2030 Trust", "", null],                // a house with no adapter
  ];
  for (const [n, iss, want] of BAND_CASES) {
    const got = famKey(n, iss, "Collective trust");
    if (got === want) continue;
    fail(`band: want ${want === null ? "no band" : want}\n        got  ${got === null ? "no band" : got}\n        for  ${JSON.stringify(n)}${iss ? ` [iss ${JSON.stringify(iss)}]` : ""}`);
  }
  if (!bad) ok(`${BAND_CASES.length} band cases: ${BAND_CASES.filter((c) => c[2]).length} must-band, ${BAND_CASES.filter((c) => !c[2]).length} must-not`);

  /* EVERY FAMILY THE RESOLVER CAN ANSWER MUST HAVE A BAND, or the page asks
   * for a range nobody published and silently shows nothing. */
  if (BANDS) {
    const missing = BAND_CASES.filter(([, , w]) => w).map(([, , w]) => w).filter((k) => !BANDS[k]);
    if (missing.length) fail(`${missing.length} expected band(s) absent from fund-facts.js: ${missing.join(", ")}`);
    else ok(`every must-band family has a published band (${Object.keys(BANDS).length} families)`);
    /* and NO band may exist for the held Hybrid line, by any route */
    const hyb = Object.keys(BANDS).filter((k) => /hybrid/.test(k));
    if (hyb.length) fail(`${hyb.length} Hybrid band(s) published though the line is held: ${hyb.slice(0, 3).join(", ")}`);
    else ok("no Hybrid band is published, so the held line cannot be reached through a range");
  }

  /* SINGLE-PROTECTION MUTATIONS for the band's own conditions. */
  const BAND_MUTATIONS = [
    ["custodian strip", (t) => t.replace("n.replace(VEHICLE_CUSTODIAN_PHRASE, \" \")", "n"),
      "Vanguard Fiduciary Trust Company Vanguard Target Retirement 2045 Fund"],
    ["name must say trust", (t) => t.replace(
      "  if (!VEHICLE_NAME_SAYS_TRUST.test(n.replace(VEHICLE_CUSTODIAN_PHRASE, \" \"))) return null;", "  // refusal removed"),
      "Vanguard Target Retirement 2050 Fund"],
    ["a stated class beats a band", (t) => t.replace("if (!p || p.classStated || p.key) return null;", "if (!p) return null;"),
      "Vanguard Target Retirement 2040 Trust II"],
  ];
  for (const [label, mutate, name] of BAND_MUTATIONS) {
    const m = mutate(src);
    if (m === src) { fail(`band mutation "${label}" did not change the source — it is malformed`); continue; }
    let mf;
    try { mf = load(m, "vehicleFamilyKeyFor"); } catch (e) { fail(`band mutation "${label}" would not load: ${e.message}`); continue; }
    if (mf(name, "", "Collective trust") === null) fail(`band mutation "${label}" still refuses ${JSON.stringify(name)} — the condition protects nothing`);
  }
  if (!bad) ok(`${BAND_MUTATIONS.length} band mutations, each with a case where it is the only protection`);
}

/* ---- PIMCO REALPATH BLEND: A TICKER ARM WHOSE SAFETY IS A VEHICLE CLAIM ----
 * These cases live in the VEHICLE test rather than in `fund-er-test.mjs`
 * because the thing that has to hold is not "does the symbol resolve" — it is
 * *which vehicle may be priced at all*. PIMCO publishes a dated fee and return
 * for the registered RealPath Blend mutual funds and **nothing per class for
 * the collective trust** (its 1,405-URL sitemap holds 20 RealPath URLs, all 20
 * `/investments/mutual-fund/`). So the arm must answer a registered row and
 * refuse a pooled one, and the refusal is structural: `fundTickerInfo` consults
 * `FUND_TICKER` only inside `if (!pooled)`.
 *
 * THE TYPE CELL IS PART OF THE ARGUMENT, so it is passed here — a test that
 * asked the name alone could not see the only guarantee that matters. */
{
  const ti = load(src, "fundTickerInfo");
  if (typeof ti !== "function") fail("fundTickerInfo is not defined in fund-er.js");
  else {
    const tk = (n, iss, type) => { const r = ti(`${iss} ${n}`.trim(), type || ""); return r ? r.tk + (r.comparable ? "*" : "") : null; };
    const RP_CASES = [
      /* MUST resolve — a registered class, stated, on a row the filer typed as
       * a mutual fund or left untyped. Every spelling is live. */
      ["PIMCO RealPath Blend 2040 Fund Institutional Class", "", "Mutual fund", "PVPNX"],
      ["PIMCO RealPath Blend 2070 Fund Institutional Class", "", "Mutual fund", "PAJDX"],
      ["PIMCO Realpath Blend 2070 Fund InstitutionalClass", "", "Mutual fund", "PAJDX"],
      ["Pimco Realpath Blend 2060 Fd Inst", "", "Mutual fund", "PRBMX"],
      ["Pimco Realpath Blend 2035 Instl", "", "Mutual fund", "PDGZX"],
      ["RealPath Blend Inc Inst", "", "Mutual fund", "PBRNX"],
      ["RealPath Blend 2065 Inst", "", "Mutual fund", "PBLIX"],
      ["PIMCO RealPath Blend 2040 Fund Class A", "", "Mutual fund", "PVPAX"],
      ["PIMCO RealPath Blend Income Fund Class A", "", "", "PBRAX"],
      /* MUST NOT — and each for its own reason, all six measured or read.
       * The TRUST rows are the whole point: PIMCO publishes no per-class CIT
       * fee, so the registered fund's price must not stand in for it. */
      ["PIMCO REALPATH BLEND 2045 TR", "", "Collective trust", null],
      ["PIMCO RealPath Blend 2050 Collective Trust - Class MM", "", "Collective trust", null],
      ["PIMCO REALPATH BLEND 2065 CTF IGPS", "", "Collective trust", null],
      ["PIMCO Realpath Blend 2040 CT CL MM", "", "Collective trust", null],
      ["REALPATH Blend 2040", "", "Collective trust", null],
      /* AND THE 20 THAT MATTER MOST: a POOLED row that DOES state the
       * registered Institutional class. 20 names / 20 rows / 3 plans / 2,288
       * readers / $18.0M, measured over published+served rows. Every other
       * refusal in this list is satisfied by these names — they carry a house,
       * a family, a vintage and a real class — so the vehicle is the only thing
       * standing between them and a mutual fund's price. A pooled separate
       * account that invests in PVPNX is not PVPNX, and it costs more. */
      ["PIMCO RealPath Blend 2060 Inst", "", "Pooled separate account", null],
      ["PIMCO RealPath Blend 2045 Institutional", "", "Pooled separate account", null],
      ["PIMCO RealPath Blend 2035 Fund Inst. Class", "", "Collective trust", null],
      ["PIMCO RealPath Blend Income Fund Inst. Class", "", "Collective trust", null],
      /* ...and the SAME NAME typed as a registered fund resolves, which is what
       * proves the type cell is doing the work rather than the name */
      ["PIMCO RealPath Blend 2060 Inst", "", "Mutual fund", "PRBMX"],
      /* ...and the registered rows that still may not be priced */
      ["PIMCO Realpath Blend 2040", "", "Mutual fund", null],          // states no class
      ["PIMCO RealPath Blend 2035", "", "Mutual fund", null],
      ["PIMCO RealPath Blend 2025 INST", "", "Mutual fund", null],     // a vintage nobody sourced
      ["PIMCO RealPath Bld 2025 Ins Fd", "", "Mutual fund", null],
      ["PIMCO REALPATH BLD 2065 INS FD", "", "Mutual fund", null],     // `Ins` is a guess, not `Inst`
      ["PIMCO REALPATH® Blend Completion Fund", "", "Collective trust", null],  // no vintage
      ["PIMCO RealPath Blend 2040 Institutional Class A", "", "Mutual fund", null], // two classes
      ["PIMCO RealPath Blend 2040 Income Institutional", "", "Mutual fund", null],  // two vintages
      /* the look-alike that must keep its own answer: a DIFFERENT PIMCO fund
       * whose name the arm must not reach, and which resolved before today */
      ["PIMCO Income Fund Institutional Class", "", "Mutual fund", "PIMIX"],
      ["PIMCO Total Return Fund Institutional Class", "", "Mutual fund", "PTTRX"],
    ];
    for (const [n, iss, type, want] of RP_CASES) {
      const got = tk(n, iss, type);
      if (got === want) continue;
      fail(`realpath: want ${want === null ? "no ticker" : want}\n        got  ${got === null ? "no ticker" : got}\n        for  ${JSON.stringify(n)} [type ${JSON.stringify(type)}]`);
    }
    if (!bad) ok(`${RP_CASES.length} RealPath cases: ${RP_CASES.filter((c) => c[3]).length} must-resolve, ${RP_CASES.filter((c) => !c[3]).length} must-not`);

    /* EVERY TICKER THE ARM CAN PRODUCE MUST BE SOURCED, or the symbol reaches a
     * reader with no fee and no return behind it — the same assertion the
     * vehicle keys get above, for the same reason. */
    const FUNDS = JSON.parse(readFileSync(path.join(ROOT, "data", "fund-facts.json"), "utf8")).funds || {};
    const absent = RP_CASES.filter(([, , , w]) => w).map(([, , , w]) => w).filter((t) => !FUNDS[t]);
    if (absent.length) fail(`${absent.length} RealPath ticker(s) are absent from data/fund-facts.json: ${absent.join(", ")}`);
    else ok("every RealPath ticker the arm answers is sourced");

    /* SINGLE-PROTECTION MUTATIONS, derived from the refusals above. */
    const RP_MUTATIONS = [
      /* THE PLACEMENT ITSELF. Moving the rows into the pooled branch's table is
       * the one change that would publish a mutual fund's fee on a collective
       * trust, and nothing else in the file stops it. */
      ["realpath rows reach a POOLED row", (t) => t.replace(
        "  for (const [re, pair] of FUND_COMPARABLE) if (hit(re)) return { tk: pair[0], comparable: true, er: pair[1] };\n  return null;\n}",
        "  for (const [re, pair] of FUND_COMPARABLE) if (hit(re)) return { tk: pair[0], comparable: true, er: pair[1] };\n  for (const [re, t2] of rpBlendRows()) if (hit(re)) return { tk: t2, comparable: true };\n  return null;\n}"),
        "PIMCO RealPath Blend 2060 Inst", "Pooled separate account", null],
      /* the class requirement: without it a classless name takes whichever
       * class the table lists first, a factor of 2.2 on the fee */
      ["realpath needs a stated class", (t) => t.replace(
        "const rpRe = (v, cls) => new RegExp(\n  `^${RP_HOUSE}(?=.*${rpVintageToken(v)}.*(?:${cls}))`, \"i\");",
        "const rpRe = (v) => new RegExp(`^${RP_HOUSE}(?=.*${rpVintageToken(v)})`, \"i\");"),
        "PIMCO Realpath Blend 2040", "Mutual fund", null],
      /* THE CLASS MUST FOLLOW THE VINTAGE, which is what refuses the three
       * filed WELDS whose class token belongs to a different fund. Mutating the
       * ordering back to two independent lookaheads must make the weld resolve. */
      ["realpath class must follow the vintage", (t) => t.replace(
        "`^${RP_HOUSE}(?=.*${rpVintageToken(v)}.*(?:${cls}))`",
        "`^${RP_HOUSE}(?=.*${rpVintageToken(v)})(?=.*(?:${cls}))`"),
        "Opportunities Fund Institutional Shares PIMCO RealPath Blend 2040 Fund", "Mutual fund", null],
      /* the two-claims veto, whose cases nothing else refuses */
      ["realpath two-claims veto", (t) => t.replace(
        "  if (hit(RP_FAMILY_RE) && [name, ...vs].some(rpTwoClaims)) return null;", "  // veto removed"),
        "PIMCO RealPath Blend 2040 Institutional Class A", "Mutual fund", null],
    ];
    for (const [label, mutate, n, type, want] of RP_MUTATIONS) {
      const base = tk(n, "", type);
      if (base !== want) { fail(`realpath mutation "${label}" is VACUOUS: the shipped resolver answers ${base} for ${JSON.stringify(n)}`); continue; }
      const m = mutate(src);
      if (m === src) { fail(`realpath mutation "${label}" did not change the source — it is malformed`); continue; }
      let mti;
      try { mti = load(m, "fundTickerInfo"); } catch (e) { fail(`realpath mutation "${label}" would not load: ${e.message}`); continue; }
      const r = mti(n, type);
      if ((r ? r.tk : null) === want) fail(`realpath mutation "${label}" still answers ${want} for ${JSON.stringify(n)} — the condition protects nothing`);
    }
    if (!bad) ok(`${RP_MUTATIONS.length} RealPath mutations, each with a case where it is the only protection`);
  }
}

/* ---- NORTHERN TRUST'S COLLECTIVE INDEX FUNDS -----------------------------
 * The third index-CIT house measured to publish per-class fees on its own site.
 * Its arm answers BOTH a class key and a family, so it gets both treatments.
 *
 * EVERY NAME BELOW IS A LIVE SPELLING, copied from the store rather than
 * invented — which is what made the lending trap visible. The arm's first
 * version tested `\blending\b` for the lending class, and that also matches the
 * LENDING inside NON LENDING, so all 35 numeric-tier non-lending rows tripped
 * the weld refusal and were withheld. Reading the 29 distinct spellings is what
 * settled it: not one was a weld, and two of them (`Non- lending`, with a space
 * after the hyphen) survived a one-character separator. Both appear here.
 *
 * THE REFUSALS, each a measured population rather than a worry:
 *   - TIER CT / J / H / C: a class IS stated and Northern Trust publishes no
 *     sheet for it, so the row is withheld and must NOT fall back to a range
 *     over the classes it is not. 182 rows / 586,573 readers.
 *   - LENDING STATUS UNSTATED beside a numeric tier: the class is only partly
 *     determined, and lending moves the fee (sp500 tier 5 is 0.0055 lending
 *     against 0.0080 non-lending), so the honest answer is the family range.
 *   - `All Country World Investable Market` with no ex-US qualifier is a
 *     DIFFERENT index from the ACWI ex-US IMI one that has a sheet.
 *   - the vehicle witness must not be the HOUSE's own `Trust`.
 */
{
  const famKey = load(src, "vehicleFamilyKeyFor");
  const TRUST = "Collective trust";
  /* [filed name, issuer cell, type cell, expected key or null] */
  const NT_CASES = [
    /* MUST RESOLVE — a numeric tier and a lending status */
    ["Northern Trust S&P 500 Index NL Tier 4", "", TRUST, "northern-trust::sp500-trust-class-nl4"],
    ["Northern Trust Aggregate Bond Index NL Tier 4", "", TRUST, "northern-trust::agg-bond-trust-class-nl4"],
    ["Northern Trust S&P 400 Index NL Tier 4", "", TRUST, "northern-trust::sp400-trust-class-nl4"],
    ["Northern Trust Russell 2000 Index NL Tier 4", "", TRUST, "northern-trust::r2000-trust-class-nl4"],
    ["NT Collective S&P 500 Index Fund - Non Lending Tier 3", "", TRUST, "northern-trust::sp500-trust-class-nl3"],
    ["NT Aggregate Bond Index Non-Lending Fund-Tier 3", "", TRUST, "northern-trust::agg-bond-trust-class-nl3"],
    ["NT EAFE Index Fund - DC - Non-Lending Fund-Tier 3", "", TRUST, "northern-trust::eafe-trust-class-nl3"],
    ["NT S&P MidCap 400 Index DC Non-Lending Fund-Tier 3", "", TRUST, "northern-trust::sp400-trust-class-nl3"],
    /* the two `Non- lending` spellings that a one-character separator missed */
    ["Northern Trust Collective S&P 500 Index Fund - DC - Non- lending - Tier 4", "", TRUST,
      "northern-trust::sp500-trust-class-nl4"],
    ["Northern Trust Collective Extended Equity Market Index Fund - DC - Non-lending- Tier 4", "", TRUST,
      "northern-trust::ext-equity-mkt-trust-class-nl4"],
    /* the IMI line must beat the plain ACWI-ex-US line: alternation is
     * first-match, so the longer branch is asked first or every IMI row is
     * priced off the non-IMI sheet */
    ["NT Collective ACWI ExUS Investable Mkt Idx – Non Lending Tier 4", "", TRUST,
      "northern-trust::all-cntry-wrld-ex-us-imi-trust-class-nl4"],
    ["Northern Trust Collective ACWI EX-US IMI Fund DC Non-Lending Tier 3", "", TRUST,
      "northern-trust::all-cntry-wrld-ex-us-imi-trust-class-nl3"],
    ["Northern Trust Collective All Country World Ex-Us Index Fund - DC - Non-lending - Tier 4", "", TRUST,
      "northern-trust::acwi-ex-us-trust-class-nl4"],
    /* a LENDING class, the one direction with its own sheet */
    ["MFB NT COLLECTIVE S&P 500 INDEX FUND - LENDING - TIER 5", "", TRUST, "northern-trust::sp500-trust-class-l5"],
    /* the issuer cell may carry the house instead of the name */
    ["S&P 500 Index Fund - Non-Lending - Tier 4", "Northern Trust Company", TRUST,
      "northern-trust::sp500-trust-class-nl4"],

    /* MUST NOT RESOLVE A KEY */
    /* tier CT is the largest filed tier and has no sheet */
    ["NT Collective S&P 500 DC NL Tier CT", "", TRUST, null],
    ["Nt Collective Aggregate Bond Index Dc Non Lending Tier Ct", "", TRUST, null],
    ["NT COLLECTIVE S&P500 INDEX FUND-DC-NON LENDING (TIER J)", "", TRUST, null],
    ["MFB NT COLLECTIVE AGGREGATE BOND INDEX FUND - LENDING - TIER H", "", TRUST, null],
    /* a numeric tier with NO lending status: partly determined, so no key */
    ["Northern Trust S&P 500 Index Tier 3", "", TRUST, null],
    ["Northern Trust Aggregate Bond Index Tier 3", "", TRUST, null],
    /* ACWI *including* the US is a different index from the sheet's ACWI ex-US */
    ["NT COLLECTIVE ALL COUNTRY WORLD INVESTABLE MARKET INDEX FUND - DC - TIER J", "", TRUST, null],
    /* no tier at all -> the band's job, never a key */
    ["Northern Trust S&P 500 Index Fund", "", TRUST, null],
    ["MFB NT COLLECTIVE AGGREGATE BOND INDEX FUND-NON LENDING", "", TRUST, null],
    /* an index Northern Trust publishes no sheet for */
    ["NT COLLECTIVE SHORT TERM INVT FD", "", TRUST, null],
    ["MFB NT Coltv MB Sec Idx Fd", "", TRUST, null],
    /* the vehicle witness is the HOUSE's own `Trust`, and the type says fund */
    ["Northern Trust S&P 500 Index Fund NL Tier 4", "", "Mutual fund", null],
    /* another house entirely, custodied by Northern Trust — the issuer cell
     * naming the custodian must not make this a Northern Trust vehicle */
    ["The First Sentier Global Listed Infrastructure Fund", "The Northern Trust Company", TRUST, null],
    ["Vanguard Total Bond Market Index Fund", "Northern Trust Company", TRUST, null],
  ];
  for (const [n, iss, type, want] of NT_CASES) {
    const got = vk(n, iss, type);
    if (got === want) continue;
    fail(`northern trust: want ${want === null ? "no key" : want}\n        got  ${got === null ? "no key" : got}\n        for  ${JSON.stringify(n)}${iss ? ` [iss ${JSON.stringify(iss)}]` : ""} [type ${JSON.stringify(type)}]`);
  }
  if (!bad) ok(`${NT_CASES.length} Northern Trust key cases: ${NT_CASES.filter((c) => c[3]).length} must-resolve, ${NT_CASES.filter((c) => !c[3]).length} must-not`);

  /* EVERY KEY THE ARM ANSWERS MUST BE SOURCED — with one enumerated exception.
   * `NORTHERN TRUST COLLECTIVE ACWI EX-US IMI FUND - DC LENDING TIER 4` names a
   * real lending class for which the issuer links only the two non-lending
   * sheets. The arm names it truthfully, nothing is published, and the row must
   * keep its blank; the band must NOT cover it, because lending moves the fee.
   * That is asserted below rather than left as a comment. */
  const NTV = JSON.parse(readFileSync(path.join(ROOT, "data", "fund-facts.json"), "utf8")).vehicles || {};
  const ntAbsent = NT_CASES.filter(([, , , w]) => w).map(([, , , w]) => w).filter((k) => !NTV[k]);
  if (ntAbsent.length) fail(`${ntAbsent.length} Northern Trust key(s) absent from data/fund-facts.json: ${ntAbsent.join(", ")}`);
  else ok(`every Northern Trust must-resolve key is sourced (${Object.keys(NTV).filter((k) => k.startsWith("northern-trust::")).length} NT classes)`);

  const UNPRICED = "NORTHERN TRUST COLLECTIVE ACWI EX-US IMI FUND - DC LENDING TIER 4";
  const upKey = vk(UNPRICED, "", TRUST);
  if (upKey !== "northern-trust::all-cntry-wrld-ex-us-imi-trust-class-l4")
    fail(`the unpriced lending class should still be NAMED, got ${upKey === null ? "no key" : upKey}`);
  else if (NTV[upKey]) fail(`${upKey} is now sourced — update this assertion, it is written against an UNpublished class`);
  else if (famKey(UNPRICED, "", TRUST) !== null)
    fail(`a row stating the unpriced lending class is offered a band — a range over the non-lending classes would launder one class's price onto another`);
  else ok("a class the issuer does not publish is named, unpriced, and gets no band");

  /* THE BAND HALF */
  const NT_BANDS = (() => {
    const f = path.join(ROOT, "fund-facts.js");
    if (!existsSync(f)) return null;
    const c = vm.createContext({ window: {} });
    vm.runInContext(readFileSync(f, "utf8") + ";globalThis.__b=typeof FUND_VEHICLE_BANDS===\"object\"?FUND_VEHICLE_BANDS:null;", c);
    return c.__b;
  })();
  const NT_BAND_CASES = [
    /* MUST BAND — the fund is named, no tier is stated */
    ["Northern Trust S&P 500 Index Fund", "", TRUST, "northern-trust::sp500"],
    ["Northern Trust Collective S&P 500 Index Fund", "", TRUST, "northern-trust::sp500"],
    ["Northern Trust Aggregate Bond Index Fund", "", TRUST, "northern-trust::agg-bond"],
    ["MFB NT COLLECTIVE EAFE INDEX FUND-NON LENDING", "", TRUST, "northern-trust::eafe"],
    ["Northern Trust Extended Equity Market Index", "", TRUST, "northern-trust::ext-equity-mkt"],
    ["NORTHERN TRUST COLLECTIVE MSCI ACWI EX-US INDEX FUND", "", TRUST, "northern-trust::acwi-ex-us"],
    /* a numeric tier with no lending status ALSO bands: the class is only
     * partly determined, so a range over the sourced classes is the honest
     * answer and a guessed lending class is not */
    ["Northern Trust S&P 500 Index Tier 3", "", TRUST, "northern-trust::sp500"],
    ["Northern Trust Aggregate Bond Index Tier 3", "", TRUST, "northern-trust::agg-bond"],

    /* MUST NOT BAND */
    /* a fully stated class: the exact figure outranks any range */
    ["Northern Trust S&P 500 Index NL Tier 4", "", TRUST, null],
    /* a tier the issuer does not publish: the class is pinned and unpriceable,
     * and a range over the classes it is NOT is not information */
    ["NT Collective S&P 500 DC NL Tier CT", "", TRUST, null],
    ["MFB NT COLLECTIVE AGGREGATE BOND INDEX FUND - LENDING - TIER H", "", TRUST, null],
    /* the vehicle witness is the house's own `Trust` and the type says fund */
    ["Northern Trust S&P 500 Index Fund", "", "Mutual fund", null],
    /* a fund with only ONE sourced class gets no band: a "range" over one class
     * is an exact figure for a class we have not established the row is in, and
     * the generator refuses to build it */
    ["Northern Trust Collective Long-Term Government Bond Index Fund", "", TRUST, "northern-trust::lt-govt-bond"],
    /* another house's fund, custodied by Northern Trust */
    ["The First Sentier Global Listed Infrastructure Fund", "The Northern Trust Company", TRUST, null],
    /* an index with no sheet */
    ["NT COLLECTIVE SHORT TERM INVT FD", "", TRUST, null],
  ];
  for (const [n, iss, type, want] of NT_BAND_CASES) {
    const got = famKey(n, iss, type);
    if (got === want) continue;
    fail(`northern trust band: want ${want === null ? "no band" : want}\n        got  ${got === null ? "no band" : got}\n        for  ${JSON.stringify(n)} [type ${JSON.stringify(type)}]`);
  }
  if (!bad) ok(`${NT_BAND_CASES.length} Northern Trust band cases: ${NT_BAND_CASES.filter((c) => c[3]).length} must-band, ${NT_BAND_CASES.filter((c) => !c[3]).length} must-not`);

  /* A FAMILY THE ARM OFFERS MUST HAVE A PUBLISHED BAND, or the page asks for a
   * range nobody built and silently shows nothing. `lt-govt-bond` is the
   * enumerated exception and is asserted as such: one sourced class, so the
   * generator builds no band, and that row keeps its blank BY DESIGN. */
  if (NT_BANDS) {
    const want = NT_BAND_CASES.filter(([, , , w]) => w).map(([, , , w]) => w);
    const singles = ["northern-trust::lt-govt-bond", "northern-trust::sp600"];
    const absent = want.filter((k) => !NT_BANDS[k] && !singles.includes(k));
    if (absent.length) fail(`${absent.length} Northern Trust band(s) absent from fund-facts.js: ${absent.join(", ")}`);
    else ok(`every multi-class Northern Trust family has a published band (${Object.keys(NT_BANDS).filter((k) => k.startsWith("northern-trust::")).length} NT families)`);
    for (const s of singles)
      if (NT_BANDS[s]) fail(`${s} has only one sourced class but a band was published — a range over one class is not a range`);
  }

  /* SINGLE-PROTECTION MUTATIONS, derived from the refusals above and anchored on
   * the line each is meant to mutate. Every case is one where the named
   * condition is the ONLY protection — a case guarded twice proves neither. */
  const NT_MUTATIONS = [
    /* THE VEHICLE WITNESS. Without it the house's own `Trust` is the witness and
     * a Northern Trust MUTUAL fund takes a collective trust's price — the
     * laundering this project refuses. Nothing else in the file stops it: the
     * name states a fund line and the band gate already passed on "Trust". */
    ["vehicle witness is not the house name", (t) => t.replace(
      "  if (!NT_IS_TRUST_NAME.test(n) && !VEHICLE_TYPE_IS_TRUST.test(String(type || \"\"))) return null;",
      "  // witness removed"),
      "Northern Trust S&P 500 Index Fund", "Mutual fund", "band", null],
    /* NUMERIC TIERS ONLY. Flipping the CT/J/H/C refusal to a family hands those
     * rows a range over the classes they are not. */
    ["an unpublished tier must not band", (t) => t.replace(
      "  if (!num) return { family, classStated: true, key: null };",
      "  if (!num) return { family, classStated: false, key: null };"),
      "NT Collective S&P 500 DC NL Tier CT", "Collective trust", "band", null],
    /* THE LENDING LOOKBEHIND. Reverting it to a bare `\blending\b` makes every
     * non-lending name trip the weld refusal — the 35-row defect this section
     * documents. The case must stop resolving its key. */
    ["lending lookbehind", (t) => t.replace(
      "const NT_LEND = /(?<!\\bnon[\\s-]{0,4})\\blending\\b/i;",
      "const NT_LEND = /\\blending\\b/i;"),
      "NT Collective S&P 500 Index Fund - Non Lending Tier 3", "Collective trust", "key",
      "northern-trust::sp500-trust-class-nl3"],
    /* THE SEPARATOR WIDTH, which is a separate claim from the lookbehind: with
     * one optional character, `Non- lending` reads as LENDING again. */
    ["lending separator width", (t) => t.replace(
      "const NT_LEND = /(?<!\\bnon[\\s-]{0,4})\\blending\\b/i;",
      "const NT_LEND = /(?<!\\bnon[\\s-]?)\\blending\\b/i;"),
      "Northern Trust Collective S&P 500 Index Fund - DC - Non- lending - Tier 4", "Collective trust", "key",
      "northern-trust::sp500-trust-class-nl4"],
    /* THE IMI BRANCH ORDER. Asking the plain ACWI-ex-US line first prices every
     * IMI row off the non-IMI sheet — a different index, same house. */
    /* ANCHORED ON A PATTERN, NOT A LITERAL, because the literal changed under it
     * once already: the IMI entry was rewritten to accept the `Investable Mkt`
     * spelling and this mutation silently stopped matching, which the harness
     * reported as "malformed" rather than as a pass — the one failure mode a
     * literal anchor has that a pattern does not. */
    ["IMI is asked before plain ACWI ex-US",
      (t) => t.replace(/\n  \["all-cntry-wrld-ex-us-imi",[\s\S]*?\/i\],/, ""),
      "Northern Trust Collective ACWI EX-US IMI Fund DC Non-Lending Tier 3", "Collective trust", "key",
      "northern-trust::all-cntry-wrld-ex-us-imi-trust-class-nl3"],
  ];
  /* THE LOOP CARRIES BOTH POLARITIES, which the first version did not and which
   * cost two decorative passes before its own premise check caught it. A guard
   * is load-bearing in one of two directions: either the shipped resolver
   * ANSWERS and the mutant must stop (the lending and IMI cases), or the shipped
   * resolver REFUSES and the mutant must start (the vehicle-witness and
   * unpublished-tier cases). Asserting only the first makes every refusal
   * mutation pass while proving nothing, because `base === null` reads as
   * "vacuous" exactly where the refusal IS the thing being tested.
   *
   * So each case declares the shipped answer it is written against, the premise
   * check asserts the shipped code really gives it, and the mutation must CHANGE
   * it. That is one assertion covering both directions, and a `base` of null is
   * a legitimate expectation rather than a failure. */
  for (const [label, mutate, n, type, kind, base] of NT_MUTATIONS) {
    const which = kind === "key" ? vk : famKey;
    const got = which(n, "", type);
    if (got !== base) {
      fail(`northern trust mutation "${label}" is VACUOUS: the shipped resolver answers ` +
        `${got === null ? "no " + kind : got} for ${JSON.stringify(n)}, not the ` +
        `${base === null ? "no " + kind : base} this case is written against`);
      continue;
    }
    const m = mutate(src);
    if (m === src) { fail(`northern trust mutation "${label}" did not change the source — it is malformed`); continue; }
    let mv;
    try { mv = load(m, kind === "key" ? "vehicleKeyFor" : "vehicleFamilyKeyFor"); }
    catch (e) { fail(`northern trust mutation "${label}" would not load: ${e.message}`); continue; }
    if (mv(n, "", type) === base)
      fail(`northern trust mutation "${label}" leaves the answer at ` +
        `${base === null ? "no " + kind : base} for ${JSON.stringify(n)} — the condition protects nothing`);
  }
  if (!bad) ok(`${NT_MUTATIONS.length} Northern Trust mutations, each with a case where it is the only protection`);
}

console.log(bad ? `\nvehicle-key-test: ${bad} FAILURE(S)` : "\nvehicle-key-test: the resolver names the right vehicle, and refuses the look-alikes");
process.exit(bad ? 1 : 0);
