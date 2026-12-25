#!/usr/bin/env node
/* wampo — IS TODAY THE nth US-MARKET BUSINESS DAY OF THE MONTH?
 *
 *   node scripts/business-day.mjs --is-nth 5 [--date YYYY-MM-DD]
 *     prints the verdict; exits 0 when it is, 2 when it is not (1 = error).
 *   node scripts/business-day.mjs --selftest
 *
 * fund-facts.yml runs daily and asks this whether today is the monthly
 * return/fee refresh day (owner directive 2026-12-23: monthly on the 5th
 * business day, new funds daily). The date defaults to TODAY IN EASTERN TIME,
 * because the job fires at 03:00 ET, when the UTC date may already be the next day.
 */
import { nthBusinessDay, isBusinessDay, todayET, maxMonthlyAge, holidays, currentMonthEndFloor } from "./lib-business-day.mjs";

const argv = process.argv.slice(2);
const arg = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };

if (argv.includes("--selftest")) {
  let bad = 0;
  const eq = (got, want, what) => { const ok = got === want; if (!ok) bad++; console.log(`  ${ok ? "ok  " : "FAIL"}  ${what}: ${got}${ok ? "" : ` (want ${want})`}`); };
  // NYSE published holiday dates, read off its calendar (not derived)
  eq(holidays(2026).has("2026-04-03"), true, "Good Friday 2026 is Apr 3");
  eq(holidays(2026).has("2026-07-03"), true, "Independence Day 2026 (Sat) observed Fri Jul 3");
  eq(holidays(2027).has("2027-12-24"), true, "Christmas 2027 (Sat) observed Fri Dec 24");
  eq(holidays(2022).has("2021-12-31"), false, "a Saturday New Year's Day is not observed on Dec 31");
  eq(holidays(2027).has("2027-01-18"), true, "MLK Day 2027 is Jan 18");
  eq(holidays(2026).has("2026-09-07"), true, "Labor Day 2026 is Sep 7");
  eq(holidays(2026).has("2026-11-26"), true, "Thanksgiving 2026 is Nov 26");
  // the 5th business day, by hand
  eq(nthBusinessDay(2027, 1, 5), "2027-01-08", "Jan 2027: Jan 1 (Fri) is a holiday -> 4,5,6,7,8; 5th is Jan 8");
  eq(nthBusinessDay(2026, 9, 5), "2026-09-08", "Sep 2026: Labor Day Sep 7 -> 1,2,3,4,8");
  eq(nthBusinessDay(2026, 12, 5), "2026-12-07", "Dec 2026: 1,2,3,4,7");
  eq(isBusinessDay(2026, 12, 25), false, "Christmas 2026 is not a business day");
  // the oldest current YTD as-of date (fund-facts-check's stale floor), by hand:
  // owed month M-1 from the day AFTER the 5th business day (one day of grace)
  eq(currentMonthEndFloor("2026-12-07"), "2026-10-30", "Dec 7 2026 is the refresh day itself: October's figure is still current (Oct 30 = last business day)");
  eq(currentMonthEndFloor("2026-12-08"), "2026-11-30", "Dec 8 2026: November's figure is owed");
  eq(currentMonthEndFloor("2026-12-25"), "2026-11-30", "Dec 25 2026: November's figure is owed");
  eq(currentMonthEndFloor("2027-01-08"), "2026-11-30", "Jan 8 2027 (refresh day, Jan 1 a holiday): November still current");
  eq(currentMonthEndFloor("2027-01-11"), "2026-12-31", "Jan 11 2027: December's figure is owed, across the year");
  const worst = maxMonthlyAge(5, 2026, 5);
  eq(worst >= 37 && worst <= 45, true, `the longest a month-end figure is served under a 5th-business-day refresh is ${worst} days`);
  console.log(bad ? `business-day selftest: ${bad} FAILED` : "business-day selftest: all pass");
  process.exit(bad ? 1 : 0);
}

const n = Number(arg("--is-nth", "5"));
const date = arg("--date", todayET());
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(n >= 1 && n <= 20)) { console.error("usage: --is-nth N [--date YYYY-MM-DD]"); process.exit(1); }
const want = nthBusinessDay(+date.slice(0, 4), +date.slice(5, 7), n);
const yes = want === date;
console.log(`${date} (Eastern): business day #${n} of the month is ${want} — ${yes ? "TODAY, so this is the monthly refresh" : "not today"}`);
process.exit(yes ? 0 : 2);
