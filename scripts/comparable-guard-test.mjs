#!/usr/bin/env node
/* THE COMPARABLE GUARD (lib-comparable-guard.mjs), pinned to rows READ on
 * 2026-12-15 from the live SEC_COMPARABLES table. Each refusal has fixtures
 * where it is the ONLY protection, and a mutation per refusal must fail here
 * by name. Registry rows are read from sec-funds.json by ticker, the same way
 * the generator reads them. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lib = process.env.COMPARABLE_GUARD_LIB || "./lib-comparable-guard.mjs";
const { comparableRefusal } = await import(lib);
const REG = JSON.parse(readFileSync(`${ROOT}/sec-funds.json`, "utf8")).funds;
const by = new Map(); for (const r of REG) if (r[1] && !by.has(String(r[1]).toUpperCase())) by.set(String(r[1]).toUpperCase(), r);
const ask = (raw, iss, tk) => { const r = by.get(tk); if (!r) throw new Error(`${tk} not in the registry — a fixture that cannot be asked`); return comparableRefusal(raw, iss, r[0], r[3]); };

const REFUSE = [
  ["DFA Emerging Markets Fund", "", "TWMIX", "descriptor-series"],
  ["BlackRock Emerging Markets Fund", "", "TWMIX", "descriptor-series"],
  ["Emerging Markets Equity Fund", "GQG Partners", "GEMZX", "descriptor-series"],
  ["Fidelity Freedom 2040 Z Fund", "", "FFFFX", "class-differs"],
  ["Freedom Index 2065 Premium", "Fidelity", "FFIJX", "class-differs"],
  ["FID VALUE K ¹", "", "FDVLX", "class-differs"],
  ["AB Large Cap Growth Z Fund", "Alliance Bernstein", "APGAX", "class-differs"],
  ["Goldman Sachs Small Cap Value Insights A", "", "GTTTX", "class-differs"],
  ["Retirement 2025 Advisor Fund", "T. Rowe Price Funds", "TRRHX", "class-differs"],
  ["American Funds Growth Fund", "", "GWPAX", "af-portfolio"],
  ["American Funds Growth and Income", "", "GAIOX", "af-portfolio"],
];
const KEEP = [
  ["Washington Mutual Investors a", "American Fds", "AWSHX"],          // stated A IS Class A
  ["JPMorgan Investor Conservative Growth Fund", "JPMorgan", "OICAX"], // "Investor" is the fund's name
  ["Nationwide Investor Destinations Moderately Conservative", "", "NADCX"],
  ["Fidelity Advisor International Growth Fund", "Fidelity Investments", "FIAGX"], // a brand, not a class
  ["Fidelity Select Health Care Portfolio", "", "FHCLX"],
  ["Glenmede Small Cap Equity Fund", "", "GTSCX"],                     // descriptor series, registrant named
  ["Limited Duration Fund", "Cavanal Hill", "APSTX"],                  // ... named in the ISSUER cell
  ["AF Conservative Growth & Income", "", "INPAX"],                    // a portfolio with no same-named fund
  ["Nuveen Lifecycle 2030", "", "TCLNX"],                              // legacy registrant TIAA-CREF
  ["American Funds New Perspective", "", "ANWPX"],
  ["Vanguard Developed Markets Index Fund", "", "VDVIX"],
];
let fail = 0;
for (const [raw, iss, tk, want] of REFUSE) { const got = ask(raw, iss, tk); if (got !== want) { console.error(`FAIL refuse ${raw} -> ${tk}: got ${got} want ${want}`); fail++; } else console.log(`ok   refuse  ${want.padEnd(17)} ${raw} -> ${tk}`); }
for (const [raw, iss, tk] of KEEP) { const got = ask(raw, iss, tk); if (got) { console.error(`FAIL keep ${raw} -> ${tk}: refused as ${got}`); fail++; } else console.log(`ok   keep    ${raw} -> ${tk}`); }
if (fail) { console.error(`comparable-guard-test: ${fail} FAILURE(S)`); process.exit(1); }
console.log(`comparable-guard-test: ${REFUSE.length} refusals and ${KEEP.length} keeps all pass`);
