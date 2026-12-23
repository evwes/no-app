#!/usr/bin/env node
/* wampo — DOES THE DAILY FUND-FACTS REFRESH REACH A READER?
 *
 * `fund-facts.yml` runs at 03:00 ET, sources the day's YTD figures, regenerates
 * `fund-facts.js`, re-stamps `index.html` — and commits ALL OF IT TO THE DEV
 * BRANCH (`fund-facts.yml:61` checks out `claude/wampo-401k-live-nx1t4o`).
 * Readers are served `main`. So the refresh is DURABLE and its DELIVERY IS NOT:
 * the only thing that moves a sourced figure from the dev branch to a reader is
 * a session running `scripts/mirror.sh`.
 *
 * On 2026-12-05 that gap was measured at ELEVEN DAYS. 8,652 funds' YTD returns
 * sat refreshed on the dev branch dated 2026-12-04 while every visitor was
 * served figures dated 2026-11-24. Nothing was false — `app.js` requires
 * `ytdAsOf` and prints "as of <date>" — so no accuracy gate could see it, and
 * no coverage key moved. **A stale figure wearing an honest date is invisible
 * to every check this project has.**
 *
 * WHY THIS IS A SCHEDULE AND NOT A GATE. A gate fires on a push, and the whole
 * failure is that NOTHING PUSHED. During the owner's eleven-day pause there was
 * no commit to gate; the refresh ran every morning and the lag grew every
 * morning. This record's own conclusion, earned on the ticker table three weeks
 * earlier: *the watcher a gate cannot be is a schedule.* It also must not live
 * in `fund-facts.yml`'s own fetch job, where main is behind BY CONSTRUCTION the
 * moment the fetch commits — a habitually red gate teaches its reader to
 * ignore it.
 *
 * WHAT IT MEASURES, and the headline alone is the flattering half:
 *
 *   1. LAG — newest `ytdAsOf` on the dev branch minus newest on what main
 *      serves, in days. This is the number that read 11.
 *   2. STALER ENTRIES — per TICKER, how many funds the dev branch has a NEWER
 *      `ytdAsOf` for than main's asset carries. The headline can read 0 while
 *      thousands of entries are behind: one fresh entry sets the newest date.
 *      This is the same shape as the git line-merge of 2026-12-05, which read
 *      "0 staler, 7,402 fresher" against one parent and "8,652 staler, 94 YTDs
 *      lost" against the other. *A merge of two parents must be priced against
 *      BOTH*, and so must a delivery.
 *   3. AGE — how old the figures a READER is served actually are, against
 *      today. **The lag is blind to the refresh dying**, which is the defect
 *      this arm closes and which was found within a day of shipping the other
 *      two: lag is dev-against-main, so if `fund-facts.yml` stopped running
 *      altogether both sides would age together, the lag would read 0 forever
 *      and this watcher would report "ok" indefinitely. *A check is a published
 *      claim*, and "the refresh is reaching readers" was the wrong claim to
 *      make from a differential alone. Lag names WHICH layer failed; age says
 *      whether a reader is affected at all, and it catches both layers.
 *   4. STAMP — main's `index.html` cache-buster for `fund-facts.js` against the
 *      sha256 of main's OWN `fund-facts.js`. A mismatch means main's asset was
 *      committed without a re-stamp, so a returning browser keeps the copy it
 *      already has and the figures reach nobody even though they are on main.
 *      A different failure from the lag, and cheap to ask at the same time.
 *
 * Reads only, through `git show <ref>:<path>` so it is indifferent to the
 * working tree and to whatever an agent is holding. No network.
 *
 * Usage:
 *   node scripts/fundfacts-delivery.mjs                 # origin/main vs the dev branch
 *   node scripts/fundfacts-delivery.mjs --max-lag 3     # exit 1 past N days
 *   node scripts/fundfacts-delivery.mjs --served <ref> --fresh <ref>
 *   node scripts/fundfacts-delivery.mjs --selftest      # the controls
 *
 * Exit 0 when the lag is within tolerance, 1 when it is not or a read failed.
 */
import { maxMonthlyAge } from "./lib-business-day.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const arg = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const SERVED = arg("--served", "origin/main");
const FRESH = arg("--fresh", "origin/claude/wampo-401k-live-nx1t4o");
const MAX_LAG = Number(arg("--max-lag", "3"));

/* THE AGE TOLERANCE IS DERIVED FROM THE SOURCE'S OWN CALENDAR, NOT CHOSEN.
 * Measured over all 13,781 dated entries on 2026-12-06: **zero funds are ever
 * dated on a Saturday or a Sunday** (Sat 0, Sun 0), because the figure is a
 * trading-day close. So on a Sunday the newest possible date is already 2 days
 * old and on a Monday morning, before that day's refresh lands, 3 — BY
 * CONSTRUCTION, and a tolerance under 3 would be red every weekend with
 * nothing wrong. *A habitually red gate teaches its reader to ignore it.*
 *
 * 3 is therefore the floor, not the tolerance. Two measured excursions sit on
 * top of it: the refresh's own schedule is late and irregular in exactly the
 * way CLAUDE.md records of this repo's crons — its last six runs fired at
 * 16:52Z, 16:41Z, 09:56Z, 05:31Z, 20:55Z and 16:47Z against a configured
 * 08:00Z, and 2026-12-01 was SKIPPED outright (a 32-hour gap) — and a holiday
 * Monday adds one more. Hence 5. `--max-age` overrides it; the weekend floor
 * is asserted in the selftest, so the justification is checked rather than
 * remembered. */
/* AND SINCE 2026-12-23 THE REFRESH IS MONTHLY (owner: "monthly returns on the
 * 5th business day, new funds daily"), so the weekend argument above no longer
 * sets the number — it described a DAILY refresh. Under a monthly one, just
 * before month M+1's refresh readers still see the figure for the end of month
 * M-1, by construction. `maxMonthlyAge` computes that worst case off the same
 * business-day calendar the schedule uses (41 days, 2026-2030), and the slack
 * is the mirror lag (MAX_LAG) plus one day of cron lateness. A missed monthly
 * refresh pushes the age past this within about a week, which is the arm's
 * job: seeing the refresh die. */
const MAX_AGE = Number(arg("--max-age", String(maxMonthlyAge(5) + MAX_LAG + 1)));
const TODAY = arg("--today", new Date().toISOString().slice(0, 10));

const show = (ref, file) =>
  execFileSync("git", ["show", `${ref}:${file}`], { cwd: ROOT, maxBuffer: 1 << 29 }).toString();

/* THE PARSE MUST THROW, NEVER READ ZERO. `fund-facts.js` is a generated
 * `const FUND_FACTS = { ... };` literal; if the generator ever changes its
 * shape, a regex that finds nothing would report "0 entries, 0 staler" — a
 * perfect delivery. *A clean zero reports on the query.* So the floor is
 * asserted here rather than left to the caller. */
const FLOOR = 5000;
function parseAsset(src, label) {
  const i = src.indexOf("const FUND_FACTS = {");
  if (i < 0) throw new Error(`${label}: no \`const FUND_FACTS = {\` in fund-facts.js — the generated shape moved and this parse would read 0`);
  const out = new Map();
  const re = /^\s*"([A-Z0-9._-]+)":\{(.*?)\},?$/gm;
  let m;
  while ((m = re.exec(src.slice(i))) !== null) {
    const d = /"ytdAsOf":"(\d{4}-\d{2}-\d{2})"/.exec(m[2]);
    out.set(m[1], d ? d[1] : null);
  }
  if (out.size < FLOOR) throw new Error(`${label}: parsed only ${out.size} fund entries from fund-facts.js, under the ${FLOOR} floor — this is a failed read, not a small file`);
  return out;
}

function parseStore(src, label) {
  const j = JSON.parse(src);
  const funds = j.funds;
  if (!funds || typeof funds !== "object") throw new Error(`${label}: data/fund-facts.json has no \`funds\` object — the schema moved`);
  const out = new Map();
  for (const [t, e] of Object.entries(funds)) out.set(t, e && e.ytdAsOf ? e.ytdAsOf : null);
  /* SEC N-PORT YTDs run through a month-end months ago BY CONSTRUCTION and
   * replace fresher figures on purpose (owner decision 2026-12-16), so a dev
   * date OLDER than main's is not "the refresh is behind" for these */
  out.sec = new Set(Object.entries(funds).filter(([, e]) => e && /sec\.gov/.test(String(e.ytdSource || ""))).map(([t]) => t));
  if (out.size < FLOOR) throw new Error(`${label}: ${out.size} fund entries in data/fund-facts.json, under the ${FLOOR} floor`);
  return out;
}

const newest = (m) => { let n = null; for (const d of m.values()) if (d && (!n || d > n)) n = d; return n; };
const dayGap = (a, b) => Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86400000);

/* The two sides answer the same question from DIFFERENT artifacts on purpose.
 * `fresh` is the STORE (data/fund-facts.json), which is what the refresh
 * writes; `served` is the ASSET (fund-facts.js), which is what a browser
 * downloads. Comparing store to store would miss a regenerate that never
 * happened, and asset to asset would miss a sourced figure the generator
 * dropped — the defect of 2026-11-17, where thousands of checked figures never
 * entered the asset at all. */
function compare(servedMap, freshMap) {
  const sNew = newest(servedMap), fNew = newest(freshMap);
  let staler = 0, lost = 0, ahead = 0, secOlder = 0;
  for (const [t, fd] of freshMap) {
    const sd = servedMap.get(t);
    if (sd === undefined) { if (fd) staler++; continue; }   // not in the asset at all
    if (fd && !sd) { staler++; lost++; continue; }
    if (fd && sd && fd > sd) staler++;
    else if (sd && fd && sd > fd) { if (freshMap.sec && freshMap.sec.has(t)) secOlder++; else ahead++; }
  }
  return { sNew, fNew, lag: sNew && fNew ? dayGap(fNew, sNew) : null, staler, lost, ahead, secOlder, served: servedMap.size, fresh: freshMap.size };
}

function stampOk(ref) {
  const page = show(ref, "index.html");
  const m = /fund-facts\.js\?v=([0-9a-f]+)"/.exec(page);
  if (!m) throw new Error(`${ref}: index.html carries no stamped fund-facts.js reference — the page's asset list moved`);
  const want = createHash("sha256").update(show(ref, "fund-facts.js")).digest("hex").slice(0, m[1].length);
  return { stamp: m[1], want, ok: m[1] === want };
}

/* ---- controls -------------------------------------------------------------
 * A zero here is the GOOD case, which is exactly when a broken comparison is
 * indistinguishable from a healthy one. So the selftest must show the
 * instrument BOTH ways: a ref against itself reads 0, and a perturbed copy
 * reads the perturbation EXACTLY. One without the other proves nothing. */
function selftest() {
  let bad = 0;
  const say = (ok, s) => { if (!ok) bad++; console.log(`  ${ok ? "ok  " : "FAIL"}  ${s}`); };

  const asset = parseAsset(show(SERVED, "fund-facts.js"), SERVED);
  const store = parseStore(show(FRESH, "data/fund-facts.json"), FRESH);
  say(asset.size >= FLOOR, `parsed ${asset.size} entries from ${SERVED}:fund-facts.js`);
  say(store.size >= FLOOR, `parsed ${store.size} entries from ${FRESH}:data/fund-facts.json`);

  /* 1. IDENTITY — the asset against a store built from itself reads 0 staler. */
  const self = compare(asset, new Map(asset));
  say(self.staler === 0 && self.lost === 0, `identity: an artifact against itself reads 0 staler / 0 lost (got ${self.staler}/${self.lost})`);
  say(self.lag === 0, `identity: lag 0 (got ${self.lag})`);

  /* 2. PERTURBATION — roll 7 named entries' served date back a year and
   *    require EXACTLY 7 staler. A count, not a presence: *pin the expected
   *    COUNT, not merely presence.* */
  const victims = [...asset.keys()].filter((t) => asset.get(t)).slice(0, 7);
  const rolled = new Map(asset);
  for (const t of victims) rolled.set(t, "2025-01-02");
  const p = compare(rolled, new Map(asset));
  say(p.staler === victims.length, `perturbation: rolling ${victims.length} served dates back reads ${p.staler} staler (want ${victims.length})`);

  /* 3. LOSS — an entry whose served copy has NO ytd at all must count, and
   *    must count as LOST rather than merely staler. A harness that cannot
   *    express a loss has not measured one; this is the 94-funds case from the
   *    2026-12-05 line-merge. */
  const lossMap = new Map(asset);
  lossMap.set(victims[0], null);
  const l = compare(lossMap, new Map(asset));
  say(l.lost === 1 && l.staler === 1, `loss: one served entry stripped of its ytd reads lost=1 staler=1 (got ${l.lost}/${l.staler})`);

  /* 4. DIRECTION — the comparison must not be symmetric. Swapping the sides of
   *    the perturbed pair must report `ahead`, not `staler`: a watcher that
   *    counts a difference without its sign would call a mirror that is AHEAD
   *    of the refresh a delivery failure. */
  const rev = compare(new Map(asset), rolled);
  say(rev.staler === 0 && rev.ahead === victims.length, `direction: swapping the sides reads staler=0 ahead=${rev.ahead} (want 0/${victims.length})`);

  /* 5. THE FLOOR IS LOAD-BEARING — a truncated asset must THROW, because that
   *    is the failure that would otherwise read as a perfect delivery. */
  let threw = false;
  try { parseAsset("const FUND_FACTS = {\n \"AAA\":{\"ytd\":1,\"ytdAsOf\":\"2026-12-04\"},\n};", "synthetic"); }
  catch { threw = true; }
  say(threw, "floor: a 1-entry asset throws rather than reporting a clean delivery");

  let threw2 = false;
  try { parseAsset("const OTHER = {};", "synthetic"); } catch { threw2 = true; }
  say(threw2, "shape: an asset with no FUND_FACTS literal throws rather than reading 0 entries");

  /* 6. THE AGE ARM MUST SEE WHAT THE LAG ARM CANNOT. Both sides aged equally
   *    is the refresh having died: lag 0 (the comfortable reading) and a large
   *    age. If this control ever prints lag != 0 the arm is redundant with the
   *    one above and proves nothing new. */
  const aged = new Map([...asset].map(([t, d]) => [t, d ? "2026-01-05" : d]));
  const dead = compare(aged, new Map(aged));
  const deadAge = dayGap("2026-06-05", newest(aged));
  say(dead.lag === 0 && dead.staler === 0,
    `refresh-died: both sides aged together reads lag ${dead.lag} / ${dead.staler} staler — the lag arm is BLIND to this`);
  say(deadAge > MAX_AGE, `refresh-died: the AGE arm sees it at ${deadAge} days against a tolerance of ${MAX_AGE}`);

  /* 7. THE TOLERANCE'S OWN JUSTIFICATION, asserted rather than remembered.
   *    MAX_AGE rests on the measured fact that the source never dates a figure
   *    on a weekend, which makes an age of 2 on a Sunday and 3 on a Monday
   *    correct BY CONSTRUCTION. If that ever stops being true the comment
   *    above is wrong and the number should be revisited. */
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  /* SEC N-PORT figures are dated at the MONTH-END they run through (May 31
   * 2026 was a Sunday), by construction and by the owner's 2026-12-16
   * decision, and the age arm already treats them separately — so the
   * weekend claim is about the daily sources only. */
  let weekend = 0, dated = 0;
  for (const [t, d] of store) {
    if (!d || (store.sec && store.sec.has(t))) continue;
    dated++;
    const n = new Date(d + "T00:00:00Z").getUTCDay();
    if (n === 0 || n === 6) weekend++;
  }
  /* With SEC month-end figures excluded the daily-sourced remainder is ~1,400
   * (2026-12-17), so this arm's own floor is 1,000, not the asset's 5,000. */
  say(dated >= 1000, `calendar: ${dated.toLocaleString()} dated entries to judge the weekend claim on`);
  /* informational since the monthly refresh: a month-end figure may fall on a
   * weekend, and MAX_AGE no longer rests on the weekend claim */
  console.log(`  info  calendar: ${weekend} of ${dated.toLocaleString()} non-SEC figures are dated on a ${DOW[6]}/${DOW[0]}`);
  say(MAX_AGE >= maxMonthlyAge(5), `tolerance: MAX_AGE=${MAX_AGE} covers the ${maxMonthlyAge(5)}-day worst case of a 5th-business-day monthly refresh`);

  console.log(bad ? `\nselftest: ${bad} control(s) FAILED` : "\nselftest: all controls pass");
  return bad ? 1 : 0;
}

if (argv.includes("--selftest")) process.exit(selftest());

/* ---- the measurement ------------------------------------------------------ */
let r, stamp;
try {
  r = compare(parseAsset(show(SERVED, "fund-facts.js"), SERVED),
              parseStore(show(FRESH, "data/fund-facts.json"), FRESH));
  stamp = stampOk(SERVED);
} catch (e) {
  console.error(`fundfacts-delivery: READ FAILED — ${e.message}`);
  console.error("  This is a failed measurement, not a healthy delivery. Exiting 1.");
  process.exit(1);
}

console.log(`  served  ${SERVED}:fund-facts.js        ${r.served.toLocaleString()} funds, newest ytdAsOf ${r.sNew}`);
console.log(`  fresh   ${FRESH}:data/fund-facts.json  ${r.fresh.toLocaleString()} funds, newest ytdAsOf ${r.fNew}`);
console.log(`  LAG     ${r.lag} day(s)   — dev branch ahead of what readers are served`);
const servedAge = r.sNew ? dayGap(TODAY, r.sNew) : null;
const freshAge = r.fNew ? dayGap(TODAY, r.fNew) : null;
console.log(`  AGE     ${servedAge} day(s) — how old the figures a READER sees are, against ${TODAY}`
  + (freshAge !== servedAge ? ` (the dev branch's own newest is ${freshAge} day(s) old)` : ""));
console.log(`  behind  ${r.staler.toLocaleString()} funds have a newer ytdAsOf on the dev branch than readers are served`
  + (r.lost ? `, of which ${r.lost.toLocaleString()} are served NO ytd at all` : ""));
if (r.secOlder) console.log(`  sec     ${r.secOlder.toLocaleString()} funds now show the SEC's N-PORT YTD, older than the figure it replaces by construction (owner decision 2026-12-16)`);
if (r.ahead) console.log(`  ahead   ${r.ahead.toLocaleString()} funds are newer on main than on the dev branch (the refresh is behind, not the mirror)`);
console.log(`  stamp   index.html asks for fund-facts.js?v=${stamp.stamp}, the served asset hashes to ${stamp.want} — ${stamp.ok ? "match" : "MISMATCH"}`);

const fail = [];
if (r.lag == null) fail.push("neither side carries a ytdAsOf — nothing was measured");
else if (r.lag > MAX_LAG) fail.push(`the mirror is ${r.lag} days behind the refresh (tolerance ${MAX_LAG})`);
/* Reported SECOND but it is the stronger claim: a lag of 0 with a large age is
 * the refresh itself having stopped, which the lag cannot see. */
if (servedAge == null) fail.push("the served asset carries no ytdAsOf at all — nothing was measured");
else if (servedAge > MAX_AGE) fail.push(
  `readers are served figures ${servedAge} days old (tolerance ${MAX_AGE})`
  + (r.lag === 0 ? " WITH A LAG OF 0, so the dev branch is no fresher — this is the REFRESH having stopped, not the mirror" : ""));
if (!stamp.ok) fail.push("main's index.html stamp does not match main's own fund-facts.js, so a returning browser keeps the cached copy");

if (!fail.length) {
  /* BOTH tolerances are named, because an "ok" quoting one of two checks is
   * the same partial claim this project keeps paying for elsewhere. */
  console.log(`\nfundfacts-delivery: ok — lag ${r.lag}d within ${MAX_LAG}, served figures ${servedAge}d old within ${MAX_AGE}, stamp matches`);
  process.exit(0);
}
console.log("\nfundfacts-delivery: DELIVERY GAP");
for (const f of fail) console.log(`  - ${f}`);
console.log("  The refresh commits to the DEV branch (fund-facts.yml:61); only `bash scripts/mirror.sh`");
console.log("  moves it to readers. Nothing here is FALSE — app.js prints each figure with its own");
console.log("  as-of date — so no accuracy gate can see this. It is a delivery failure.");
process.exit(1);
