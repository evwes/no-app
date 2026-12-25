/* wampo — US MARKET BUSINESS DAYS (owner directive 2026-12-23).
 *
 * Fund returns and fees are refreshed MONTHLY on the 5th business day of the
 * month, after the issuers have posted month-end figures; new funds are added
 * daily. This is the one place "business day" is defined, so the schedule
 * (scripts/business-day.mjs, called from fund-facts.yml) and the delivery
 * watcher's age tolerance (scripts/fundfacts-delivery.mjs) cannot disagree.
 *
 * A business day is a weekday that is not an NYSE full-day holiday: New
 * Year's Day, MLK Day, Presidents' Day, Good Friday, Memorial Day,
 * Juneteenth, Independence Day, Labor Day, Thanksgiving, Christmas — with the
 * NYSE's observance rule (Saturday -> Friday before, Sunday -> Monday after;
 * a Saturday New Year's Day is NOT observed on Dec 31). Dates are plain
 * YYYY-MM-DD strings in Eastern time; no Date arithmetic crosses a time zone.
 */

const pad = (n) => String(n).padStart(2, "0");
export const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dow = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/* the nth weekday (0=Sun) of a month; n = -1 for the last */
function nthWeekday(y, m, wd, n) {
  if (n > 0) { const first = dow(y, m, 1); return 1 + ((wd - first + 7) % 7) + (n - 1) * 7; }
  const last = daysIn(y, m); return last - ((dow(y, m, last) - wd + 7) % 7);
}
function easter(y) { // anonymous Gregorian algorithm
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
}
function observed(y, m, d, { noFridayBefore = false } = {}) {
  const w = dow(y, m, d);
  if (w === 6) {
    if (noFridayBefore) return null;
    const t = new Date(Date.UTC(y, m - 1, d - 1)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  if (w === 0) { const t = new Date(Date.UTC(y, m - 1, d + 1)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  return iso(y, m, d);
}
const HCACHE = new Map();
export function holidays(y) {
  if (HCACHE.has(y)) return HCACHE.get(y);
  const [em, ed] = easter(y);
  const gf = new Date(Date.UTC(y, em - 1, ed - 2));
  const s = new Set([
    observed(y, 1, 1, { noFridayBefore: true }),
    iso(y, 1, nthWeekday(y, 1, 1, 3)),
    iso(y, 2, nthWeekday(y, 2, 1, 3)),
    iso(gf.getUTCFullYear(), gf.getUTCMonth() + 1, gf.getUTCDate()),
    iso(y, 5, nthWeekday(y, 5, 1, -1)),
    y >= 2022 ? observed(y, 6, 19) : null,
    observed(y, 7, 4),
    iso(y, 9, nthWeekday(y, 9, 1, 1)),
    iso(y, 11, nthWeekday(y, 11, 4, 4)),
    observed(y, 12, 25),
  ].filter(Boolean));
  HCACHE.set(y, s); return s;
}
export function isBusinessDay(y, m, d) {
  const w = dow(y, m, d);
  return w !== 0 && w !== 6 && !holidays(y).has(iso(y, m, d));
}
/* the nth business day of a month, as YYYY-MM-DD */
export function nthBusinessDay(y, m, n) {
  let k = 0;
  for (let d = 1; d <= daysIn(y, m); d++) if (isBusinessDay(y, m, d) && ++k === n) return iso(y, m, d);
  throw new Error(`${y}-${pad(m)} has fewer than ${n} business days`);
}
/* today's date in America/New_York, as YYYY-MM-DD */
export function todayET(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York",
    year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
const dayNum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
/* THE LONGEST A MONTH-END FIGURE CAN BE SERVED BY CONSTRUCTION under a refresh
 * on the nth business day: just before month M+1's refresh, readers still see
 * the figure for the end of month M-1. Maximised over `years` years from
 * `fromYear`, so the delivery watcher's tolerance is derived, not chosen. */
export function maxMonthlyAge(n = 5, fromYear = 2026, years = 5) {
  let worst = 0;
  for (let y = fromYear; y < fromYear + years; y++) for (let m = 1; m <= 12; m++) {
    const nm = m === 12 ? [y + 1, 1] : [y, m + 1];
    const pm = m === 1 ? [y - 1, 12] : [y, m - 1];
    const servedFrom = iso(pm[0], pm[1], daysIn(pm[0], pm[1]));
    const nextRefresh = nthBusinessDay(nm[0], nm[1], n);
    worst = Math.max(worst, dayNum(nextRefresh) - dayNum(servedFrom));
  }
  return worst;
}

/* THE OLDEST YTD AS-OF DATE THAT IS CURRENT UNDER THE MONTHLY CADENCE, as
 * YYYY-MM-DD. Refreshed on the nth business day, readers are owed the figure
 * for the end of the PREVIOUS month from that day on, and the figure for the
 * end of the month before that until then. One business day of grace (the
 * refresh fires at 03:00 ET and the cron is late) mirrors the +1 that
 * fundfacts-delivery adds. The threshold is the LAST BUSINESS DAY of that
 * month, because an issuer may date a month-end figure by the calendar end
 * (2026-10-31, a Saturday) or by the last trading day (2026-10-30), and both
 * are the same figure. Used by fund-facts-check's "stale for display" warning,
 * which under a flat 10-day bound fired on every month-end YTD by the 11th. */
export function currentMonthEndFloor(todayIso, n = 5) {
  const y = +todayIso.slice(0, 4), m = +todayIso.slice(5, 7);
  let k = 0, switchDay = null;
  for (let d = 1; d <= daysIn(y, m); d++) if (isBusinessDay(y, m, d) && ++k === n + 1) { switchDay = iso(y, m, d); break; }
  const back = todayIso >= switchDay ? 1 : 2;
  let ty = y, tm = m - back;
  while (tm < 1) { tm += 12; ty -= 1; }
  for (let d = daysIn(ty, tm); d >= 1; d--) if (isBusinessDay(ty, tm, d)) return iso(ty, tm, d);
  throw new Error(`no business day in ${ty}-${pad(tm)}`);
}
