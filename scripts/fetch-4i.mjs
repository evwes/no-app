#!/usr/bin/env node
/* wampo — fetch each plan's full Form 5500 filing PDF from EFAST2's public S3
 * bucket and parse the "Schedule H, line 4i — Schedule of Assets" attachment
 * into a structured fund lineup. Writes lineups-status.json (metadata for
 * every attempted filing) plus data/lineups/ shards and lineups-index.json.
 *
 * PDF location (discovered via the 5500 Search app config):
 *   https://efast2-filings-public.s3.amazonaws.com/prd/YYYY/MM/DD/{ACK_ID}.pdf
 * where YYYY/MM/DD is the ACK_ID's own timestamp prefix.
 *
 * Requires pdftotext (poppler-utils). Runs in GitHub Actions.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, createWriteStream, statSync, unlinkSync, renameSync, readdirSync, rmSync } from "node:fs";
import { execFileSync, execFile } from "node:child_process";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { parse4i, extractPlanFeatures, indexFlags, classifyDocument, PARSER_VERSION } from "./lib-4i.mjs";
import { keepBestDecision } from "./lib-keepbest.mjs";

/* OCR fallback: ~half the "no 4i section" filings have a SCANNED auditor
 * attachment (zero extractable text) and many others have broken font
 * encodings that extract as cipher-garbage. Rasterize just those pages and
 * OCR them, then re-run the normal parser on the combined text. Bump
 * OCR_VERSION to re-attempt every no-section filing. */
const OCR_VERSION = 8; // v8: OCR cache is keyed by the bad-page LIST, not just the version
const OCR_MAX_PAGES = 40; // full-OCR budget per filing; TARGETING picks which 40
const OCR_HEAD_PAGES = 12; // bad-list head reserve (v5, proven on JPM)
const OCR_NOTES_WINDOW = 30; // absolute-page ceiling of the auditor's notes region
const OCR_NOTES_EXTRA = 18; // extra budget granted ONLY for notes pages 13-30:
// vesting prose sits there in fully-scanned filings (v5's 12-page head lost
// 2,538 OCR-sourced vestings — v4 had covered those pages only by the
// accident of front statement-heading hits, and the gate caught the loss).
// Filings with readable early pages (JPM) add zero notes pages and keep
// v5's exact proven allocation.
const OCR_SKIP_BAD = 250; // strip-scan makes big scans affordable; only 250+ page monsters skip

/* EVERY EXTERNAL BINARY GETS A WALL-CLOCK CEILING, AND RUN #605 IS WHY.
 *
 * Shard 1 of #605 ran 3h14m while its nineteen siblings finished in 38-55
 * minutes each, blocking the merge until the run was cancelled by hand. It
 * never wrote results-1.json, which flushes every 250 filings — so it hung
 * inside its first 250, not late and not slowly. The work list is partitioned
 * `i % PARSE_SHARDS === PARSE_SHARD` over an assets-sorted list, so every
 * shard carries a near-identical composition BY CONSTRUCTION and a 3.5x
 * outlier cannot be an OCR-load difference. One filing hung one binary.
 *
 * `TIME_BUDGET_MIN` could not save it: the budget is checked BETWEEN filings,
 * and a hang inside a filing never returns to the loop to be checked. Neither
 * could the job's `timeout-minutes: 355`, which was still 160 minutes away.
 * ***A budget enforced at the top of a loop is not a bound on the body of the
 * loop.***
 *
 * Eight call sites spawned pdftotext, pdftoppm, pdfimages and tesseract and
 * not ONE passed `timeout`, so every one of them waited forever by default.
 * Each ceiling below is set generously against measured work — a shard
 * averages ~0.8s/filing and an OCR page 10-30s — because a ceiling that is
 * too TIGHT manufactures the #604 failure: `pdftotext` throwing is recorded
 * as e:"pdftotext", which DESTROYS the stored entry. The interlock against
 * that is already shipped and watching: `audit-data` raises
 * `extraction-failures` above 0.1%, a tenth of the download threshold.
 * SIGKILL rather than SIGTERM because a wedged decoder need not honour a
 * polite signal. docs/accuracy-log.md 2026-10-09. */
const BIN_TIMEOUT = {
  pdftotext: 180_000, // whole document, -layout; 200 MB maxBuffer implies big ones
  pdftoppm: 60_000, // ONE page at 100-200 dpi
  pdfimages: 30_000, // -list on one page, metadata only
  tesseract: 120_000, // ONE page, 4-12x the measured 10-30s
  tesseractOsd: 60_000, // --psm 0 orientation probe on one page
};
const KILL = "SIGKILL";

let hasOcrTools = true;
try {
  execFileSync("tesseract", ["--version"], { stdio: "ignore", timeout: 30_000, killSignal: KILL });
  execFileSync("pdftoppm", ["-v"], { stdio: "ignore", timeout: 30_000, killSignal: KILL });
}
catch { hasOcrTools = false; console.log("tesseract/pdftoppm missing — OCR fallback disabled"); }

/* Pages needing OCR: near-empty (scanned image) or mostly non-letters
 * (subset-font cipher text like "&GFG3>G@6" for "Mutual Fund"). */
function findBadPages(text) {
  const pages = text.split("\f");
  // pdftotext ends output with one \f, leaving ONE empty split artifact.
  // Popping ALL trailing empties (a while-loop here once) deleted entire
  // tail-of-file scanned attachments — the most common layout — before
  // detection ever saw them. Pop exactly one.
  if (pages.length && !pages[pages.length - 1].trim()) pages.pop();
  const bad = [];
  for (let i = 0; i < pages.length; i++) {
    const t = pages[i];
    const chars = (t.match(/\S/g) || []).length;
    const letters = (t.match(/[a-zA-Z]/g) || []).length;
    // control characters never appear in honest pdftotext output — a page
    // full of them is subset-font cipher even when its letter ratio looks
    // fine (Avista 401(k): schedule pages at 63% letters slipped past the
    // ratio test and their cipher text silently lost the whole menu)
    const ctl = (t.match(/[\x00-\x08\x0b\x0e-\x1f]/g) || []).length;
    // Cipher that maps glyphs onto LETTERS defeats every test above: Meta's
    // audit notes (pp. 200-215 of a 215-page filing, a $22.4B / 93,515-
    // participant plan) extract as ":3A 9 A4 : 7 1 ( O 9 A3 A 47 17 9" and
    // score 0.73-0.93 letters, so only 5 of 214 pages were ever flagged and
    // the notes went into the parser as garbage. What such text CANNOT fake
    // is case shape: a glyph-substituted token mixes upper and lower inside
    // the word ("cNYbR", "aUNa", "dVaU"). Real text — including the
    // abbreviation-dense security listings that a vocabulary test wrongly
    // condemns (Goldman/MetLife 4i schedules, "AFFLE (INDIA) LTD INR2") —
    // is all-lower, ALL-UPPER, or Capitalized. Measured over the 822-filing
    // corpus: cipher pages score 0.62-0.82, every readable page 0.000-0.007,
    // and the rule adds 8 OCR pages across 2 filings.
    const toks = t.match(/[A-Za-z]{3,}/g) || [];
    let odd = 0;
    for (const s of toks) if (!/^[a-z]+$/.test(s) && !/^[A-Z]+$/.test(s) && !/^[A-Z][a-z]+$/.test(s)) odd++;
    const mixedCase = toks.length >= 20 && odd / toks.length >= 0.25;
    if (chars < 50 || (chars > 200 && letters / chars < 0.5) || ctl > 15 || mixedCase) bad.push(i + 1);
  }
  return bad;
}

/* IMAGE-TABLE pages (v108): the 4i table embedded as an IMAGE under a
 * native-text TITLE. The page reads as clean text — sponsor name,
 * "Schedule of Assets (Held at End of Year)", "Schedule H, Line 4i", EIN —
 * so every unreadable-page test above passes and OCR never fires, while the
 * actual menu sits inside a JPEG on the same page. Compass Group
 * (312,914 participants) filed its entire 40-fund menu this way and the
 * parser published fair-value note aggregates at ratio 2.5 instead. The
 * signature is deliberately narrow: statutory title present, almost no
 * other text, and no money rows (a page with real rows is a real table). */
function findImageTablePages(text, pdfPath) {
  const pages = text.split("\f");
  if (pages.length && !pages[pages.length - 1].trim()) pages.pop();
  const out = [];
  for (let i = 0; i < pages.length; i++) {
    const t = pages[i];
    if (!/schedu[l1i]e\s*of\s*assets/i.test(t)) continue;
    if (!/he[l1i]d\s*at\s*end\s*of\s*year|[l1i]ine\s*4\s*\(?\s*i\s*\)?/i.test(t)) continue;
    const chars = (t.match(/\S/g) || []).length;
    if (chars < 50 || chars > 700) continue; // <50 is already a bad page; >700 holds a real table
    if ((t.match(/\d[\d,]{5,}/g) || []).length > 2) continue; // money rows -> not an image table
    // the text signature alone is 135/199 over the corpus — every TOC line
    // and bare title page matches it. What the sizing scan actually
    // discriminated on is the page CARRYING A LARGE IMAGE (the table
    // itself); pdfimages -list confirms that in milliseconds with no
    // rendering, and it measured 1/21 in the stratified gap sample.
    if (!pageHasLargeImage(pdfPath, i + 1)) continue;
    out.push(i + 1);
  }
  return out.slice(0, 6);
}

function pageHasLargeImage(pdfPath, page) {
  try {
    const out = execFileSync("pdfimages", ["-f", String(page), "-l", String(page), "-list", pdfPath],
      { encoding: "utf8", maxBuffer: 4 * 1024 * 1024, timeout: BIN_TIMEOUT.pdfimages, killSignal: KILL });
    for (const line of out.split("\n").slice(2)) {
      const c = line.trim().split(/\s+/);
      if (c.length > 5 && +c[3] >= 900 && +c[4] >= 500) return true;
    }
  } catch { /* damaged page or pdfimages absent — treat as no image */ }
  return false;
}

/* PAGE TARGETING (v3): for scans too big to OCR whole, find the schedule
 * pages first. Renders only the TOP STRIP of each page (3in at 100dpi —
 * headings live there) and OCRs the strips; a strip costs ~1-2s vs ~30s+
 * for a full page. Schedules also live at the END of filings, so the old
 * "first 40 bad pages" slice usually OCR'd financial statements and
 * missed the menu entirely; >120-page scans were skipped outright. */
async function stripScan(pdfPath, pages, workDir) {
  mkdirSync(workDir, { recursive: true });
  for (const p of pages) {
    try {
      execFileSync("pdftoppm", ["-r", "100", "-gray", "-y", "0", "-H", "420",
        "-f", String(p), "-l", String(p), pdfPath, path.join(workDir, "s" + String(p).padStart(4, "0"))],
        { timeout: BIN_TIMEOUT.pdftoppm, killSignal: KILL });
    } catch { /* damaged page — no strip */ }
  }
  const imgs = readdirSync(workDir).filter((f) => /\.p[gpb]m$/.test(f)).sort();
  const byPage = {};
  let next = 0;
  async function worker() {
    while (next < imgs.length) {
      const mine = next++;
      const page = +imgs[mine].slice(1, 5);
      byPage[page] = await new Promise((resolve) => {
        execFile("tesseract", [path.join(workDir, imgs[mine]), "stdout", "--psm", "6"],
          { encoding: "utf8", maxBuffer: 8 * 1024 * 1024, timeout: BIN_TIMEOUT.tesseract,
            killSignal: KILL, env: { ...process.env, OMP_THREAD_LIMIT: "1" } },
          (e, out) => resolve(out || ""));
      });
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  rmSync(workDir, { recursive: true, force: true });
  return byPage;
}

// OCR-garble-tolerant 4i heading vocabulary for strip text (v4 adds the
// trustee-statement titles: "Schedule of Investments", "Statement of …")
const STRIP_HEAD = /schedu[l1i]e\s*h\b|[l1i]ine\s*4\s*\(?\s*i\s*\)?|schedu[l1i]e\s*of\s*(?:assets|invest)|statement\s*of\s*(?:net\s*)?assets|assets\s*.{0,4}he[l1i]d\s*(?:for|at)|he[l1i]d\s*at\s*end\s*of/i;

/* choose which bad pages deserve full OCR. Allocation order (v5):
 * 1. the NOTES head first — match/vesting prose lives in the first pages
 *    of the auditor's report, which the strip vocabulary never hits (v3's
 *    schedule-only targeting cost match −179 on the v55 full re-parse);
 * 2. heading hits + 2 continuations, consumed from the END of the hit
 *    list — when a giant schedule repeats its header on every page (JPM:
 *    90 of 111 bad pages hit), hits alone ate the whole budget on the
 *    document's MIDDLE, the head reserve never ran, and the tail summary
 *    that actually parses (80 funds at ratio 0.70) was never OCR'd;
 * 3. tail top-up — a heading hit on the FORM's own Schedule H page must
 *    not starve the real schedule (PSEG targeted 3 of 76 pages and
 *    recovered nothing). */
function targetPages(badPages, stripText) {
  const badSet = new Set(badPages);
  const head = badPages.slice(0, OCR_HEAD_PAGES);
  // supplemental NOTES window: bad pages at absolute positions ≤30 beyond
  // the head — the budget grows by exactly these pages, so filings whose
  // early pages are readable (JPM) keep v5's proven allocation unchanged
  const notes = badPages.filter((q) => q <= OCR_NOTES_WINDOW && !head.includes(q)).slice(0, OCR_NOTES_EXTRA);
  const chosen = new Set([...head, ...notes]);
  const budget = OCR_MAX_PAGES + notes.length;
  const hits = badPages.filter((p) => STRIP_HEAD.test(stripText[p] || ""));
  const hitExp = [];
  for (const h of hits) for (const q of [h, h + 1, h + 2]) if (badSet.has(q) && !hitExp.includes(q)) hitExp.push(q);
  for (let i = hitExp.length - 1; i >= 0 && chosen.size < budget; i--) chosen.add(hitExp[i]);
  for (let i = badPages.length - 1; i >= 0 && chosen.size < budget; i--) chosen.add(badPages[i]);
  return [...chosen].sort((a, b) => a - b).slice(0, budget);
}

/* orientation check: trustee statements file LANDSCAPE tables the PDF
 * doesn't mark as rotated — psm 6 reads them as vertical garble while
 * psm 1 (auto page segmentation with OSD) reads them cleanly. One OSD
 * probe on a middle bad page decides the whole filing. */
function detectRotation(pdfPath, probePage, workDir) {
  try {
    mkdirSync(workDir, { recursive: true });
    execFileSync("pdftoppm", ["-r", "120", "-gray", "-f", String(probePage), "-l", String(probePage), pdfPath, path.join(workDir, "osd")],
      { timeout: BIN_TIMEOUT.pdftoppm, killSignal: KILL });
    const img = readdirSync(workDir).filter((f) => /^osd.*\.p[gpb]m$/.test(f))[0];
    if (!img) return 0;
    const out = execFileSync("tesseract", [path.join(workDir, img), "stdout", "--psm", "0"],
      { encoding: "utf8", timeout: BIN_TIMEOUT.tesseractOsd, killSignal: KILL,
        env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
    const m = out.match(/Rotate:\s*(\d+)/);
    return m ? +m[1] : 0;
  } catch { return 0; }
  finally { try { rmSync(workDir, { recursive: true, force: true }); } catch { /* ignore */ } }
}

async function ocrPages(pdfPath, badPages, workDir, psm = "6") {
  const take = badPages.slice(0, OCR_MAX_PAGES + OCR_NOTES_EXTRA + 12);
  mkdirSync(workDir, { recursive: true });
  // one pdftoppm call PER PAGE: rendering merged ranges let a single
  // damaged page (broken Type 3 glyphs) kill the whole invocation and
  // silently drop every later page in the range — Cochrane lost pages
  // 29-34 (the fund schedule) exactly that way and its 21-fund menu with
  // them. Per-page, a crash costs only its own page.
  for (const p of take) {
    try {
      execFileSync("pdftoppm", ["-r", "200", "-gray", "-f", String(p), "-l", String(p), pdfPath, path.join(workDir, "pg")],
        { timeout: BIN_TIMEOUT.pdftoppm, killSignal: KILL });
    } catch { /* damaged page renders what it can */ }
  }
  const imgs = readdirSync(workDir).filter((f) => /\.p[gpb]m$/.test(f)).sort().map((f) => path.join(workDir, f));
  const results = new Array(imgs.length).fill("");
  let next = 0;
  async function worker() {
    while (next < imgs.length) {
      const mine = next++;
      results[mine] = await new Promise((resolve) => {
        // OMP_THREAD_LIMIT=1: tesseract's own multithreading burns 4x CPU for
        // HALF the speed (measured), and 4 workers x 4 OMP threads thrashed the
        // 4-core runner to ~20 min per filing. Parallelism stays process-level.
        execFile("tesseract", [imgs[mine], "stdout", "--psm", psm, "-c", "preserve_interword_spaces=1"],
          { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: BIN_TIMEOUT.tesseract,
            killSignal: KILL, env: { ...process.env, OMP_THREAD_LIMIT: "1" } },
          (e, out) => resolve(out || ""));
      });
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  rmSync(workDir, { recursive: true, force: true });
  return results.join("\f");
}

const S3 = "https://efast2-filings-public.s3.amazonaws.com/prd";
const WORK = process.env.WORK_DIR_4I || "/tmp/f5500-pdfs";
mkdirSync(WORK, { recursive: true });
// OCR text cache (Actions cache mounts it): keyed by ack + OCR_VERSION so
// PARSER_VERSION bumps stop re-rasterizing ~12k scanned filings (~4h/run)
const OCR_CACHE = process.env.OCR_CACHE_DIR || "";
if (OCR_CACHE) mkdirSync(OCR_CACHE, { recursive: true });
// prior-year fallback map from prep (fallbacks.json is artifact-only):
// primary ack -> { a: prior full-form ack, y: its plan year }
let FALLBACKS = {};
try { FALLBACKS = JSON.parse(readFileSync("fallbacks.json", "utf8")).acks || {}; }
catch { console.log("fallbacks.json absent — prior-year fallback disabled this run"); }
// how many NEW filings to fetch this run (batches accumulate across runs)
const BATCH = process.env.BATCH_4I ? +process.env.BATCH_4I : 5000;
// the >=100-participant floor already bounds the universe; parse everything
const TOP_N = process.env.TOP_4I ? +process.env.TOP_4I : 999999;
// matrix mode: this job processes work items where index % PARSE_SHARDS === PARSE_SHARD
// and writes a results-<shard>.json delta instead of rewriting the stores
const PARSE_SHARD = process.env.PARSE_SHARD != null ? +process.env.PARSE_SHARD : null;
const PARSE_SHARDS = process.env.PARSE_SHARDS ? +process.env.PARSE_SHARDS : 1;

/* Build the work list: every S&P-tagged plan + the top N universe plans by
 * assets, skipping acks already parsed into lineups.json (incremental). */
function buildWorkList() {
  const wanted = [];
  const seen = new Set();
  try {
    const all = JSON.parse(readFileSync("plans-all.json", "utf8"));
    const F = all.fields;
    const i = Object.fromEntries(F.map((f, x) => [f, x]));
    const rows = all.plans; // already sorted by assets desc
    let fullFormSeen = 0; // TOP_N must count full-form rows, not table rows —
    // the table interleaves SF filers that are excluded from parsing
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      if (i.sf != null && row[i.sf]) continue; // 5500-SF filers attach no audited fund schedule
      fullFormSeen++;
      const isTop = fullFormSeen <= TOP_N;
      const isTicker = !!row[i.ticker];
      if (!isTop && !isTicker) continue;
      const ack = row[i.ack];
      if (!ack || seen.has(ack)) continue;
      seen.add(ack);
      wanted.push({
        ack, ticker: row[i.ticker] || "",
        ein: row[i.ein], pn: row[i.pn],
        planYear: row[i.planYear],
        assetsEOY: row[i.assetsEOY] || 0,
        label: row[i.sponsorName],
        codes: i.codes != null ? row[i.codes] || "" : "",
        /* v128: the master-trust link, so the prior-year fallback can refuse
         * to publish a plan-level menu for money the newest filing says is
         * held in a trust. Absent from the object until now, so the fallback
         * had no way to know. */
        mtiaAck: i.mtiaAck != null ? row[i.mtiaAck] || "" : "",
        /* v208: THE PLAN YEAR, because without it the roth and after-tax arms
         * have no date test at all. `extractPlanFeatures` asks whether an
         * amendment granting Roth or after-tax takes effect AFTER the year
         * being reported; that question needs the year, and the feature
         * extractor had never been given it. `pye` is set only for IRREGULAR
         * years and `planYearEnd` derives the ordinary case from `pyb`.
         * A work item with neither fails OPEN — no date test, v207 behaviour. */
        pyb: i.pyb != null ? row[i.pyb] || "" : "",
        pye: i.pye != null ? row[i.pye] || "" : "",
      });
    }
  } catch (e) {
    console.error("plans-all.json missing or unreadable — run build-data.mjs first:", e.message);
    process.exit(1);
  }
  // master-trust filings: parse their 4i so member plans can show trust holdings
  try {
    const m = JSON.parse(readFileSync("mtias.json", "utf8"));
    for (const t of m.trusts) {
      if (seen.has(t.ack)) continue;
      seen.add(t.ack);
      wanted.push({ ack: t.ack, ticker: "", planYear: t.planYear, assetsEOY: t.assetsEOY || 0, label: `MTIA: ${t.name}` });
    }
  } catch { /* no trusts yet */ }
  return wanted;
}

/* State lives in two places (a single lineups.json outgrew GitHub's 100MB
 * file limit): lineups-status.json holds compact per-ack metadata for EVERY
 * attempted filing (parse version, confident, error), and the 64 shard files
 * under data/lineups/ hold the actual funds for confident lineups only. */
const SHARDS = 64;
const shardOf = (ack) => {
  let h = 0;
  for (const c of ack) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % SHARDS;
};
const shardName = (i) => `data/lineups/${String(i).padStart(2, "0")}.json`;
mkdirSync("data/lineups", { recursive: true });

const buckets = Array.from({ length: SHARDS }, () => ({}));
for (let i = 0; i < SHARDS; i++) {
  try { Object.assign(buckets[i], JSON.parse(readFileSync(shardName(i), "utf8"))); } catch { /* first run */ }
}
let status = { plans: {} };
try { status = JSON.parse(readFileSync("lineups-status.json", "utf8")); } catch { /* first run */ }

function pdfUrl(ack) {
  return `${S3}/${ack.slice(0, 4)}/${ack.slice(4, 6)}/${ack.slice(6, 8)}/${ack}.pdf`;
}

async function download(url, dest) {
  if (existsSync(dest) && statSync(dest).size > 0) return true;
  const res = await fetch(url, {
    headers: { "User-Agent": "wampo-research/1.0" },
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  /* 2026-12-22: write to a .part file and rename, and check the length the
   * server declared. A stream that dies mid-body used to leave a partial PDF
   * at `dest`, which the size>0 test above would then serve as a complete
   * download to any later read of the same ack. */
  const part = dest + ".part";
  await pipeline(res.body, createWriteStream(part));
  const want = +res.headers.get("content-length") || 0;
  const got = statSync(part).size;
  if (want && got !== want) { try { unlinkSync(part); } catch { /* ignore */ } throw new Error(`short body ${got}/${want}`); }
  renameSync(part, dest);
  return true;
}

/* ---- main ---------------------------------------------------------------- */

const summary = [];
// A job that hits the Actions timeout never uploads its artifact — hours of
// OCR work vanish (measured: 20 shards × 5.9h lost). Stop cleanly inside the
// budget instead: the partial delta uploads, ov markers persist, and the next
// run continues from the remainder.
const TIME_BUDGET_MIN = process.env.TIME_BUDGET_MIN ? +process.env.TIME_BUDGET_MIN : 0;
const runStart = Date.now();
// entries parsed before the securities detail was kept need one more pass
const needsSma = new Set();
for (const b of buckets) {
  for (const [ack, e] of Object.entries(b)) {
    if (!e.sma && e.funds && e.funds.some((f) => f.name.startsWith("Individually listed securities"))) needsSma.add(ack);
  }
}
// reparse anything from an older parser version (or never parsed at all);
// no-section filings additionally re-enter the queue when OCR_VERSION moves
/* 2026-09-19: a SCHEDULED run never re-parses the universe. Every mirror puts
 * the dev branch's code on main ahead of the store it will produce, and main's
 * hourly cron then answers the version gap with a full re-parse OF ITS OWN —
 * #384 held all twenty runner slots for 3.5 hours, and #387 starved #386's
 * merge job (twenty shards done, merge `queued` for over an hour) until it
 * was cancelled. Under SCHEDULE_INCREMENTAL (set by the workflow for
 * `schedule` events only) a version gap is not work: the cron ingests new
 * filings, retries stale errors and OCR-version moves, and leaves the pv bump
 * to the dispatch that carries the verdict. */
const INCREMENTAL = !!process.env.SCHEDULE_INCREMENTAL;
let work = buildWorkList().filter((p) => {
  const st = status.plans[p.ack];
  if (!st || needsSma.has(p.ack)) return true;
  // on a scheduled run only the CHEAP retries ride the version gap: an HTTP or
  // analysis failure is one request; `no-section` means OCR (20-45s each, ~7k
  // acks) and waits for the dispatch, exactly as it does for an OCR_VERSION move
  if ((st.pv || 1) !== PARSER_VERSION && (!INCREMENTAL || (st.e && st.e !== "no-section"))) return true;
  return st.e === "no-section" && (st.ov || 0) !== OCR_VERSION;
});
if (INCREMENTAL) console.log(`SCHEDULE_INCREMENTAL: a parser-version gap is not work on a scheduled run (store pv stays where the last dispatch left it)`);
/* MATRIX SIZING DEPENDS ON THIS NUMBER, so it has to describe what actually
 * runs OCR today. It counted `e === "no-section"` — the v12 trigger, when OCR
 * fired only for filings with no readable 4i section at all. v118 replaced that
 * with "any non-confident parse, or missing notes, or an image-table page", and
 * this line was never updated. It has been reporting ~19 while the true OCR
 * population was in the thousands.
 *
 * That is what broke run #249. Its work list was the 11,435 acks the
 * isConfident TypeError had skipped — essentially ALL of them OCR-heavy — but
 * `ocr` came back 19, so `N2` was 1 and the matrix was sized on `work/5500`
 * alone: THREE shards, ~3,800 OCR filings each, 10-30s apiece. That is
 * 10-30 hours per shard against a 320-minute budget. All three ran until they
 * died; the merge committed their partial deltas under `if: always()` and the
 * store moved 83.4% -> 85.2%. Converging, but nine runs from done.
 *
 * The honest proxy from stored status is "would this ack enter the OCR block":
 * no confident lineup, or no features (notesMissing fires OCR even on a
 * confident parse). On a healthy full re-parse that is ~11k of 68k, giving 19
 * shards instead of 13 — more parallelism on the thing that actually costs
 * wall clock, which is the scarce resource here. Actions minutes are free.
 *
 * NOTE the second-order effect, unfixed: the OCR text cache is keyed per shard
 * (`ocr-cache-shard{N}`), so changing the shard COUNT scatters cache locality —
 * a filing cached by shard 5 is looked up by shard 12 next time. `restore-keys`
 * falls back to any shard's cache, which softens it but does not solve it.
 * #249 went from 13 shards to 3 and had no warm cache at all, which is part of
 * why its OCR was so slow. A stable shard count would fix that properly. */
const ocrCandidates = work.filter((p) => {
  const st = status.plans[p.ack];
  return !st || !st.c || !st.f;
}).length;
if (PARSE_SHARD != null) work = work.filter((_, i) => i % PARSE_SHARDS === PARSE_SHARD);
/* ONLY_ACKS_4I=<ack,ack,...>: restrict the work list to named filings so a
 * change can be positive-controlled through the REAL production path (shard
 * mode, delta output) on a handful of plans instead of the universe. Testing
 * the parts is not testing the path — v118's null-deref lived in the glue
 * between parts that each passed. Never set in the workflow. */
if (process.env.ONLY_ACKS_4I) {
  const only = new Set(process.env.ONLY_ACKS_4I.split(",").map((s) => s.trim()).filter(Boolean));
  /* FORCE, not filter — and this is a correction, not a widening (2026-11-17).
   *
   * This used to narrow `work`, which has ALREADY been cut to acks whose stored
   * pv differs from PARSER_VERSION. So the flag could only ever reach a filing
   * that was going to be re-parsed anyway, and the moment a run stamps the
   * current pv on an ack the flag can never touch it again. Naming ten such acks
   * printed "restricted to 0 of 10", wrote a delta of 0 entries and EXITED 0 —
   * a clean zero reporting on the query, in the direction that looks like
   * success. That defeats the stated purpose two lines above ("positive-control
   * a change through the REAL production path on a handful of plans").
   *
   * It also leaves one real failure mode with no repair at all: a filing whose
   * DOWNLOAD fails keeps its stored entry and its stale pv, so every later run
   * retries it; a filing that is fetched and parses BADLY is stamped at the
   * current pv and is thereafter invisible to the work list. Run #861 withdrew
   * nine plans' menus that way, and `trace-filing --vs` reproduces CONFIDENT=true
   * on the same filings today — so the store held a withdrawal the parser does
   * not agree with, and nothing short of a PARSER_VERSION bump could reach it.
   *
   * Selecting from the unfiltered buildWorkList() is what makes the flag able to
   * repair that. It is opt-in, never set by the workflow, so the scheduled and
   * dispatched paths are byte-for-byte unchanged. */
  work = buildWorkList().filter((p) => only.has(p.ack));
  if (PARSE_SHARD != null) work = work.filter((_, i) => i % PARSE_SHARDS === PARSE_SHARD);
  console.log(`ONLY_ACKS_4I: work list FORCED to ${work.length} of ${only.size} named acks (stale-pv filter bypassed)`);
  /* Exit non-zero on an empty forced run. A no-op here is indistinguishable from
   * "nothing needed re-parsing", which is exactly the reading that cost an hour
   * when the flag silently matched nothing. Same rule fund-vehicles-refresh.mjs
   * already follows. */
  if (!work.length) {
    console.error("ONLY_ACKS_4I: none of the named acks is in the work universe — refusing to exit 0 on an empty forced run");
    process.exit(1);
  }
}
console.log(`work list: ${work.length} filings to (re)parse at parser v${PARSER_VERSION}` +
  (PARSE_SHARD != null ? ` (matrix shard ${PARSE_SHARD}/${PARSE_SHARDS})` : "") + `; fetching up to ${BATCH} this run`);
console.log(`ocr candidates: ${ocrCandidates}`);
let fetched = 0;
let fbRescued = 0; // filings whose newest public copy is gone, read from the prior year instead
// failure accounting, printed by every job including matrix shards
let failLogged = 0;
let fbAbsentLogged = 0;  // plans we served from a prior year for which the map now offers none
const failCounts = {};

const delta = { status: {}, entries: {} };
/* KEEP-BEST (2026-12-22) — scripts/lib-keepbest.mjs carries the rule and why.
 * A worse parse of the SAME filing than the stored one does not overwrite it:
 * the stored entry and its features stay exactly as they are (absent from
 * delta.entries = keep, at merge), and the ack is stamped pv 0 /
 * e "kept-best" / kb <count> / kbw <why> so the next run retries it. Every
 * kept ack is printed by name, here and by audit-data in the merge job.
 * KEEP_BEST_4I=0 disables it. */
const KEEP_BEST_OFF = process.env.KEEP_BEST_4I === "0";
function record(plan, entry, features) {
  if (features) entry.features = features;
  const stored = buckets[shardOf(plan.ack)][plan.ack];
  const prevMeta = status.plans[plan.ack];
  const kb = keepBestDecision(plan.ack, stored, prevMeta, entry, { disabled: KEEP_BEST_OFF });
  if (kb && kb.keep) {
    const meta = { ...(prevMeta || { ov: 0, c: 1, s: 0 }), pv: 0, e: "kept-best", kb: kb.n, kbw: kb.why };
    status.plans[plan.ack] = meta;
    delta.status[plan.ack] = meta;
    failCounts["kept-best"] = (failCounts["kept-best"] || 0) + 1;
    console.log(`KEPT-BEST ${plan.ack} ${plan.label || ""}: ${kb.why} — stored lineup kept, will retry (keep ${kb.n})`);
    summary.push(`${plan.label || plan.ack}: kept the stored lineup over a worse re-read (${kb.why})`);
    return;
  }
  if (kb && kb.expired) {
    failCounts["kept-best-expired"] = (failCounts["kept-best-expired"] || 0) + 1;
    console.log(`KEPT-BEST EXPIRED ${plan.ack} ${plan.label || ""}: ${kb.why} — kept on ${prevMeta && prevMeta.kb} consecutive runs with no proof the read differs, so the new parse now lands`);
  }
  const meta = { pv: PARSER_VERSION, ov: OCR_VERSION, c: entry.confident ? 1 : 0, s: entry.sdba ? 1 : 0, ...(entry.dx ? { dx: entry.dx } : {}), ...(entry.rw !== undefined ? { rw: entry.rw } : {}), ...(entry.rt !== undefined ? { rt: entry.rt } : {}), ...(entry.ds ? { ds: entry.ds } : {}), ...(features ? { f: 1 } : {}), ...(entry.error ? { e: entry.error } : {}), ...(entry.fb ? { fb: entry.fb } : {}), ...(entry.featFb ? { ffb: entry.featFb } : {}), ...(entry.trustPtr ? { tp: 1 } : {}) };
  status.plans[plan.ack] = meta;
  delta.status[plan.ack] = meta;
  const keep = (entry.confident && entry.funds.length) || features;
  delta.entries[plan.ack] = keep ? entry : null;
  const b = buckets[shardOf(plan.ack)];
  if (keep) b[plan.ack] = entry;
  else delete b[plan.ack];
}

/* DIAGNOSIS — record WHY a filing did not produce a publishable lineup, at the
 * moment the parser already knows, instead of rediscovering it later.
 *
 * The 1,289-plan "no cause recorded" bucket existed because this information
 * was computed on every run and thrown away. Diagnosing it meant re-downloading
 * filings the pipeline had just read, and it could only ever be SAMPLED — 40
 * of 1,289 — so every bucket estimate carried sampling error and every deep
 * dive started with a fresh download. Two fields per ack remove that entirely:
 * the whole population is bucketed by cause, exactly, for free.
 *
 *   dx  one of: nohead noregion stmt trust few band-lo band-hi narrow
 *           consolidated (the attachment covers more than this plan)
 *   rw  rows the winning region produced
 *   rt  ratio x100 (holdings sum against plan assets)
 *
 * Confident parses carry no dx — the absence IS the good case, and writing a
 * code for it would double the store for nothing.
 */
function diagnose(parsed, confident, assets) {
  if (confident) return {};
  if (!parsed.found) return { dx: parsed.why || "noregion" };
  const rows = parsed.funds.length;
  const ratio = parsed.ratio || 0;
  const out = { rw: rows, rt: Math.round(ratio * 100) };
  if (parsed.stmt) return { dx: "stmt", ...out };
  if (parsed.trustPtr) return { dx: "trust", ...out };
  if (rows < 3) return { dx: "few", ...out };
  /* A RATIO NEEDS A DENOMINATOR. Below ~$1M of year-end assets the ratio is
   * dividing by almost nothing and reports on the denominator rather than the
   * parse: Insite Digestive came out at rt=1,680,043,000 and sat in `band-hi`
   * as though the schedule had over-counted by seven orders of magnitude. It
   * had not. 28 plans / 6,884 participants are in this state.
   *
   * `rt` is dropped rather than recorded, because a stored number that cannot
   * be interpreted is worse than an absent one - every reader of the census
   * has to re-derive that it is meaningless. Rows are kept; they are real. */
  if (!(assets > 1e6)) return { dx: "tiny", rw: rows };
  if (ratio <= 0.45) return { dx: "band-lo", ...out };
  if (ratio >= 1.6) return { dx: "band-hi", ...out };
  /* 3-4 rows inside the wide band but outside the tight one: the parse is
   * plausible and simply too thin to trust, which is a different answer from
   * "the numbers are wrong" and deserves its own bucket */
  return { dx: "narrow", ...out };
}

/* lineup confidence: shared by the primary and fallback attempts */
function isConfident(parsed) {
  /* A PARSE THAT FOUND NOTHING HAS NO `funds` ARRAY. parse4i's early exits
   * return bare `{ found: false, why }` — nohead, noregion, consolidated — so
   * `parsed.funds.length` throws a TypeError on precisely the filings we most
   * need to reason about.
   *
   * This was harmless while the only caller guarded with `parsed.found`
   * first. v118 changed the OCR trigger from `!parsed.found` to
   * `!isConfident(parsed)` and made this function the FIRST thing that
   * touches a not-found parse — so from run #244 onward every filing whose
   * schedule could not be located threw out of analyzePdf, was caught by the
   * outer handler, and was filed as a download failure.
   *
   * It cost 11,366 filings a re-read on each of three runs — $548B and
   * 9,677,332 participants, JPMorgan, CVS, Cisco, Eli Lilly, Broadcom and
   * Stanford among them — and, because the prior-year rescue calls
   * analyzePdf too, it is also what killed the 31 stored lineups behind
   * Lowe's and Trane. One missing guard, three symptoms that looked like
   * three different infrastructure problems.
   *
   * Guard the shape, not the caller: every future caller is then safe too. */
  if (!parsed || !parsed.found || !Array.isArray(parsed.funds)) return false;
  const ratio = parsed.ratio || 0;
  // tiny parses get a tighter band: every junk fair-value-table parse the
  // audit caught (MP Materials, Ruhlin, Food Express — 3 rows summing both
  // comparative-year columns) landed at ratio 1.5-1.6 with exactly 3 rows,
  // while genuine 3-4 row lineups sit near 1.0
  return parsed.funds.length >= 3 && ratio > 0.45 && ratio < 1.6 &&
    (parsed.funds.length >= 5 || (ratio > 0.7 && ratio < 1.3)) &&
    !parsed.stmt && // statement-vocabulary fragments are never a real menu
    !parsed.trustPtr; // "interest in master trust" pages point AT a lineup, they aren't one
}

/* download + extract + parse (with OCR fallback) for ONE ack. Throws on
 * download failure — the caller decides whether that clobbers status
 * (primary) or is silently ignored (prior-year fallback attempt). */
async function analyzePdf(ack, plan, tag) {
  const dest = path.join(WORK, ack + ".pdf");
  await download(pdfUrl(ack), dest);
  const pdfBytes = statSync(dest).size;
  let text;
  try {
    text = execFileSync("pdftotext", ["-layout", "-q", dest, "-"], {
      encoding: "utf8", maxBuffer: 200 * 1024 * 1024,
      timeout: BIN_TIMEOUT.pdftotext, killSignal: KILL,
    });
  } catch {
    try { unlinkSync(dest); } catch { /* ignore */ }
    return { err: "pdftotext" };
  }
  // plan features (match formula, vesting, Roth, auto-enroll) live in the
  // audit notes and exist even when the 4i table can't be parsed
  /* v208: the third argument. A MASTER TRUST has no `pyb` (its work item comes
   * from mtias.json), so its date test is silent — correct, since a trust files
   * no plan-level contribution terms anyway. */
  const planYear = { pyb: plan.pyb || "", pye: plan.pye || "" };
  /* AND A PRIOR-YEAR FALLBACK IS JUDGED AGAINST THE NEWEST FILING'S YEAR, ON
   * PURPOSE. `analyzePdf` is re-entered for the fallback with the SAME `plan`
   * object, so a 2024 filing's notes are dated against the 2025 plan-year end.
   * That is the right way round for what the page SAYS: it describes the plan
   * as of its newest filing, and an amendment the 2024 notes announce as
   * effective 2025-01-01 IS in force in the year displayed. It is also the
   * conservative direction — the later boundary withdraws strictly fewer flags.
   * Stated here because the sibling decision for ASSETS went the other way and
   * is a recorded open defect (`overshoot`, judged against the wrong year's
   * assets): these two are not the same question and must not be "fixed"
   * together. */
  let features = extractPlanFeatures(text, plan.sponsorName || plan.label || "", planYear);
  let parsed = parse4i(text, plan.assetsEOY, plan.label || "", plan.codes || "");
  let usedOcr = false;

  // scanned or cipher-encoded attachments: OCR just the unreadable pages and
  // re-run the same parser on the combined text. Trigger on a MISSING 4i
  // *or* missing features — v43 made cents-formatted schedules readable,
  // parsed.found went true for filings whose audit NOTES are scanned, OCR
  // stopped running, and 902 plans silently lost their match/vesting
  // features (the OCR cache makes the retry cheap for that class).
  // v58: a PARTIAL feature set (e.g. Roth read off a readable page while
  // the plan-description note is scanned) used to suppress OCR entirely —
  // fire whenever neither a match nor a vesting group exists (~3.3k
  // stored entries qualify; only the scanned subset actually OCRs)
  const notesMissing = (f) => !f || !["match", "matchText", "vesting", "vestingText"].some((k) => k in f);
  const imgPages = hasOcrTools && !(parsed.found && isConfident(parsed)) ? findImageTablePages(text, dest) : [];
  /* v118: the trigger, not just the adoption. v117 widened which combined
   * parses may be ADOPTED, and Meta Platforms still published nothing —
   * because this outer condition never let OCR run for it at all. Its text
   * parse "found" a junk cipher row (so `!parsed.found` is false), its
   * readable pages yielded features (so `notesMissing` is false), and it has
   * no image-table pages. All three false, block skipped, $22.4B and 84,993
   * participants left blank.
   *
   * NOTE the inference that hid this: the stored status showed `ov: 8` and
   * that was read as "OCR ran". It is not — `ov` is written unconditionally
   * as the CURRENT OCR_VERSION, whether or not a page was ever rasterised.
   * The rule the project already has ("instrument before believing a cause")
   * would have caught it; reading the gate would have taken one minute.
   *
   * A NON-CONFIDENT text parse is now enough to try OCR. The expensive work
   * is still gated on `bad.length >= 3` below, and `findBadPages` is a regex
   * pass over text already in memory, so the added cost falls only on filings
   * that genuinely have unreadable pages — and the OCR text is cached, so it
   * is a one-run cost. */
  if ((!isConfident(parsed) || notesMissing(features) || imgPages.length) && hasOcrTools) {
    const bad = [...new Set([...findBadPages(text), ...imgPages])].sort((a, b) => a - b);
    // image-table pages relax the >=3 minimum: Compass has exactly two such
    // pages (duplicate copies of the audit) and zero conventionally-bad ones
    if ((bad.length >= 3 || imgPages.length) && bad.length <= OCR_SKIP_BAD) {
      try {
        // The cache must be keyed by WHICH pages were OCR'd, not just how
        // many. v7 changed detection itself (mixed-case cipher pages joined
        // the bad list), so Meta's bad set went 5 → 12 — but the older-cache
        // fallback below accepts any v5/v4/v3 file for a ≤40-page filing,
        // and served back text OCR'd from the five pages that were never
        // the notes. The fix shipped, the run re-parsed at ov 7, and the
        // plan stayed blank. Every cache file now carries its bad-page list
        // and is only reused when that list still matches.
        const badKey = bad.join(",");
        const readCache = (v) => {
          try {
            const raw = readFileSync(path.join(OCR_CACHE, `${ack}.v${v}.txt`), "utf8");
            const nl = raw.indexOf("\n");
            if (!raw.startsWith("#bad:")) return null; // pre-header cache: pages unknown, never trust it
            return raw.slice(5, nl) === badKey ? raw.slice(nl + 1) : null;
          } catch { return null; }
        };
        const cacheFile = OCR_CACHE ? path.join(OCR_CACHE, `${ack}.v${OCR_VERSION}.txt`) : null;
        let otext = OCR_CACHE ? readCache(OCR_VERSION) : null;
        // small scans produce identical text across targeting versions
        // (targeting only changes >40-page filings) — accept any older
        // cache for them so version bumps don't re-rasterize ~7k
        // already-done filings
        if (otext === null && OCR_CACHE && bad.length <= OCR_MAX_PAGES) {
          for (const v of [7, 6, 5, 4, 3]) { otext = readCache(v); if (otext !== null) break; }
        }
        if (otext === null) {
          const t0 = Date.now();
          let pages = bad;
          // one OSD probe decides the filing's orientation: trustee
          // statements file LANDSCAPE tables (PSEG) that psm 6 reads as
          // vertical garble — psm 1 auto-orients and reads them cleanly
          const rot = detectRotation(dest, bad[Math.floor(bad.length / 2)], path.join(WORK, "osd-" + ack.slice(-12)));
          const psm = rot ? "1" : "6";
          if (bad.length > OCR_MAX_PAGES) {
            if (rot) {
              // strips are sideways slices on rotated pages, so no
              // targeting — take the notes head + the tail (schedule)
              pages = [...new Set([...bad.slice(0, OCR_HEAD_PAGES), ...bad.filter((q) => q <= OCR_NOTES_WINDOW).slice(0, OCR_NOTES_EXTRA), ...bad.slice(-28)])].sort((a, b) => a - b);
              console.log(`${tag}: rotated ${rot}° — head ${OCR_HEAD_PAGES} + tail of ${bad.length} pages, psm 1`);
            } else {
              const strips = await stripScan(dest, bad, path.join(WORK, "strips-" + ack.slice(-12)));
              pages = targetPages(bad, strips);
              console.log(`${tag}: strip-scan ${bad.length} bad pages → targeting ${pages.length}`);
            }
          }
          otext = await ocrPages(dest, pages, path.join(WORK, "ocr-" + ack.slice(-12)), psm);
          console.log(`${tag}: ocr ${Math.min(pages.length, OCR_MAX_PAGES)} pages in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
          if (cacheFile && otext) { try { writeFileSync(cacheFile, `#bad:${badKey}\n${otext}`); } catch { /* best-effort */ } }
        }
        if (otext && otext.replace(/\s+/g, "").length > 500) {
          const combined = text + "\f" + otext;
          const f2 = extractPlanFeatures(combined, plan.sponsorName || plan.label || "", planYear);
          // v58: field-GROUP-wise merge — base-text groups always win (the
          // value+quote pair stays from ONE source so the audit's
          // formula-in-quote invariant holds); OCR fills whole groups the
          // base text lacks. Replacing only when base was null left partial
          // feature sets permanently missing match/vesting.
          const fm = mergeFeatures(features, f2);
          if (fm !== features) { features = fm; usedOcr = true; }
          // never replace a SUCCESSFUL text parse with the combined-text
          // parse — the OCR'd pages can add junk rows to a clean region
          // (Sierra Space class); OCR fills the lineup only when the text
          // parse found nothing
          if (!parsed.found) {
            const p2 = parse4i(combined, plan.assetsEOY, plan.label || "", plan.codes || "");
            if (p2.found) { parsed = p2; usedOcr = true; }
          } else if (!isConfident(parsed)) {
            // v108: the text parse "succeeded" on note aggregates while the
            // real menu sat in the page-104 image — a CONFIDENT combined
            // parse supersedes a non-confident text one. The Sierra Space
            // guard holds: adoption requires strictly MORE confidence, so a
            // clean parse can never be degraded and junk cannot swap for junk.
            //
            // v117: this branch was gated on imgPages, so it fired ONLY for
            // the image-table class. Every other filing whose cipher text
            // yielded a junk row or two — `parsed.found` true, so the
            // `!parsed.found` branch above is skipped — threw its OCR'd
            // schedule away. Meta Platforms is the type case: 214 pages, the
            // whole attachment in a substituted font, one cipher row parsed
            // at ratio 0.000, while the OCR text holds the real 21-fund menu
            // that sums to ratio 1.000 of a $22.4B / 84,993-participant plan.
            //
            // MENU-SHAPED IS REQUIRED, and that is not a threshold fitted
            // here. A random 30-filing draw from the 1,169 live non-confident
            // plans whose text parse found rows produced 5 confident combined
            // parses — and FOUR of them were OCR junk: the sponsor's own name
            // as an $827k holding, "@ Total non", "J Other Wiabilities eee
            // eee teee…". All four were 3-4 rows; the two genuine menus were
            // 21 and 29. So adoption reuses v112's existing menu-shape floor
            // (>=7 rows) rather than trusting confidence alone, because the
            // confidence band was never designed to tell a real 3-fund menu
            // from three pieces of OCR debris that happen to sum right.
            const p2 = parse4i(combined, plan.assetsEOY, plan.label || "", plan.codes || "");
            const menuShaped = p2.found && (imgPages.length || p2.funds.length >= 7);
            if (menuShaped && isConfident(p2)) { parsed = p2; usedOcr = true; }
          }
        }
      } catch (e) {
        summary.push(`${tag}: ocr failed ${e.message}`);
      }
    }
  }
  try { unlinkSync(dest); } catch { /* keep disk bounded */ }
  /* v113: the document's OWN shape, computed from the text we already have.
   * Costs one regex pass over text already in memory; answers "does the
   * FILING contain a schedule?" which `dx` (what the PARSER did) never can. */
  const docShape = classifyDocument(text).code;
  /* `rd` = what this run READ: PDF bytes and non-whitespace characters of the
   * base pdftotext text (OCR excluded — it re-rolls by design). The keep-best
   * rule compares it against the stored entry's to tell a different READ from
   * a different JUDGMENT. */
  const rd = { b: pdfBytes, t: text.replace(/\s+/g, "").length };
  return { parsed, features, usedOcr, docShape, rd };
}

// feature groups: a value and its quote are ONE unit — mixing a base-text
// quote with an OCR value (or vice versa) would break the audit invariant
// that every displayed formula's numbers appear in its own quote
const FEATURE_GROUPS = [
  ["match", "matchText"], ["vesting", "vestingText"], ["afterTax", "afterTaxText"],
  ["autoEnroll", "autoEnrollText"], ["autoEscalate", "autoEscalateText"],
  ["eligibility", "eligibilityText"], ["frozen", "frozenText"], ["loans", "loansText"],
  ["nec", "necText"], ["noEmployer", "noEmployerText"], ["roth", "rothText"],
  ["inPlanRoth"], ["menu"], ["safeHarbor"], ["sdbaBrand"], ["trueUp"], ["rkChange"],
];
function mergeFeatures(base, ocr) {
  if (!ocr) return base;
  if (!base) return ocr;
  const out = { ...base };
  let added = false;
  for (const g of FEATURE_GROUPS) {
    if (g.some((k) => k in base)) continue;
    for (const k of g) if (k in ocr) { out[k] = ocr[k]; added = true; }
  }
  return added ? out : base;
}

for (const plan of work) {
  if (fetched >= BATCH) break;
  if (TIME_BUDGET_MIN && (Date.now() - runStart) / 60000 > TIME_BUDGET_MIN) {
    console.log(`time budget (${TIME_BUDGET_MIN} min) reached after ${fetched} filings — stopping cleanly`);
    break;
  }
  fetched++;
  const tag = `${plan.ticker || plan.label} (${plan.ack.slice(0, 14)})`;
  const fb = FALLBACKS[plan.ack];
  let fbUsed = null, fbNoCopy = false, keptFeatures = null;
  let a;
  try {
    a = await analyzePdf(plan.ack, plan, tag);
  } catch (e) {
    // The newest filing's public copy is usually GONE, not temporarily
    // unreachable: 40 of 40 sampled download failures answered 403
    // permanently (measured 2026-08-26), i.e. filings withdrawn from the
    // bucket. Retrying them forever therefore yields nothing, and until
    // now this path skipped the prior-year fallback below entirely — so
    // 200 plans holding $39.8B, including Verizon's $31.3B management
    // plan (stuck at pv:37 for 53 parser versions), carried no lineup and
    // no match/vesting features at all. The prior-year filing is a real
    // public copy of the same plan and is the only remaining source.
    let b = null;
    if (fb) {
      try { b = await analyzePdf(fb.a, plan, `${tag} fb${fb.y}`); }
      catch (err2) {
        // the prior year may genuinely be gone too — but say so, don't guess
        if (failLogged < 60) { console.log(`${tag}: fb${fb.y} (after primary failed) THREW — ${err2 && err2.message}`); failLogged++; }
        failCounts["fb-threw-after-primary"] = (failCounts["fb-threw-after-primary"] || 0) + 1;
      }
    }
    // The rescue FILLS GAPS ONLY. A stored entry was parsed from this plan's
    // OWN newest filing back when its public copy still existed, so a
    // prior-year read must never replace it — the first cut of this rescue
    // overwrote 73 stored menus (45 of them with an older plan year) and
    // dropped Patient First's real 29-fund 2024 menu for a 2023 parse that
    // wasn't confident. The confidence diff could not see it: both parses
    // were confident, so the substitution was silent.
    // What is protected is content from the plan's OWN newest filing; content
    // the rescue itself wrote (marked fb for the schedule, featFb for the
    // notes) is the same prior-year document and may be re-read by a newer
    // parser. Without this distinction a rescued entry freezes at whatever
    // parser version first filled the gap: v91 fixed Verizon's spliced match
    // formula and never reached the plan, because v90's rescue had already
    // filled the same gap and "no gap" meant "skip".
    const prevEntry = buckets[shardOf(plan.ack)][plan.ack];
    const prevLineup = !!(prevEntry && prevEntry.confident && prevEntry.funds && prevEntry.funds.length && !prevEntry.fb);
    const prevFeatures = !!(prevEntry && prevEntry.features && !prevEntry.featFb);
    const ok = b && !b.err;
    const addsLineup = !!(ok && b.parsed.found && isConfident(b.parsed)) && !prevLineup;
    const addsFeatures = !!(ok && b.features) && !prevFeatures;
    if (!ok || (!addsLineup && !addsFeatures)) {
      /* SAY WHICH FAILURE THIS WAS (2026-09-10). Every exception out of
       * analyzePdf landed here as `e: "download"` — the HTTP failures it was
       * named for, but equally a throw from pdfimages, the parser, or any
       * other step. That label is then published: gap-census and gap-list
       * turn it into "the public copy has been withdrawn from the EFAST2
       * bucket (403)", a claim about the FILING. A random 20-ack sample of
       * the acks carrying it answered HTTP **200, twenty times out of
       * twenty** — the filings are there, and we were telling readers they
       * had been withdrawn. That is the exact failure mode this project
       * exists to avoid: a label that describes US, shipped as though it
       * described the filing.
       *
       * `download()` throws only `HTTP <status>`, so the message separates
       * the two cleanly. Genuine fetch failures keep `download` and keep the
       * withdrawn-copy wording; anything else becomes `analyze`, which no
       * user-facing string claims to understand. */
      const httpFail = /^HTTP \d+$/.test(String(e && e.message));
      const code = httpFail ? "download" : "analyze";
      summary.push(`${tag}: ${code} failed — ${e && e.message}${fb ? " (prior-year filing adds nothing)" : ""}`);
      // and PRINT the first of them: in matrix mode this job exits before the
      // summary is ever flushed (see the PARSE_SHARD block), so these messages
      // have never once appeared in a production log. 11,358 acks failed this
      // way in two consecutive runs and the reason was unknowable from outside.
      if (failLogged < 60) { console.log(`${tag}: ${code} failed — ${e && e.message}`); failLogged++; }
      failCounts[code] = (failCounts[code] || 0) + 1;
      // a failed download must never clobber a previous parse of the same
      // ack (transient S3 errors and withdrawn-from-bucket filings both
      // surface here — v37 dropped 6 good lineups this way). Keep the old
      // meta (old pv keeps the ack on future work lists for retry) and do
      // NOT touch the shard entry; only acks never parsed before get a
      // status record, with pv:0 so they too retry next run.
      const prev = status.plans[plan.ack];
      const meta = prev ? { ...prev, e: code } : { pv: 0, ov: 0, c: 0, s: 0, e: code };
      status.plans[plan.ack] = meta;
      delta.status[plan.ack] = meta;
      continue;
    }
    if (!addsLineup) {
      // features only: keep the stored schedule exactly as it is (its own
      // source line still describes the filing it was read from) and attach
      // the prior-year notes, labelled with the year they came from
      const merged = prevEntry
        ? { ...prevEntry, featFb: fb.y, fbAck: fb.a }
        : { confident: false, error: "no-section", funds: [], featFb: fb.y, fbAck: fb.a };
      delete merged.features;
      record(plan, merged, b.features);
      summary.push(`${tag}: withdrawn — kept stored schedule, added ${fb.y} notes`);
      fbRescued++;
      continue;
    }
    a = b;
    fbUsed = fb;
    fbNoCopy = true; // disclosure differs: no public copy at all, not an unreadable one
    // stored notes from the plan's own newest filing are the NEWER ones and
    // always win, even when the prior-year filing also has notes. Guarding
    // this only on "the fallback found nothing" let 26 plans have their
    // newest notes overwritten while the rescue refreshed their schedule —
    // one of them then displayed a superseded formula, its own filing having
    // said "Effective January 1, 2024 … 200% on the first 2%".
    if (prevFeatures) keptFeatures = prevEntry.features;
    fbRescued++;
  }
  if (a.err === "pdftotext") {
    /* TALLY IT. Run #604 lost 60,033 confident lineups to this branch and its
     * twenty shards each printed `failures this shard: download=5` and exited
     * 0, because this was the one error path that recorded a destroyed entry
     * and incremented no counter. A 100%-failure mode reported five problems.
     * The sibling paths (download, analyze, fb-*, feat-fb-*) are all tallied;
     * this one was added later without it — the same shape as the guards that
     * forgot `blockedButQuotable`. docs/accuracy-log.md 2026-10-09. */
    failCounts["pdftotext"] = (failCounts["pdftotext"] || 0) + 1;
    summary.push(`${tag}: pdftotext failed`);
    record(plan, { confident: false, error: "pdftotext", funds: [] });
    continue;
  }
  let { parsed, features, usedOcr, docShape } = a;
  let readRd = a.rd || null; // follows `parsed` if a prior-year schedule is adopted below
  // notes read from a prior-year filing get labelled with their year, because
  // a match formula can change between plan years. keptFeatures are the stored
  // ones from this plan's own newest filing — newer than the fallback's, so
  // they win and carry no prior-year label.
  /* featFb (the prior-year PLAN YEAR the notes came from) and featFbAck (the
   * prior-year ACK they came from) travel together and are set together.
   *
   * They did not always. Before v119 the only way to get `featFb` was the
   * catch-path rescue, which also set `fbUsed`, so the record call downstream
   * could read `fbUsed.a` for the ack. v119 added a SECOND way — the prior
   * year supplying NOTES while the lineup still comes from the newest filing —
   * and set `featFb` without `fbUsed`. Everything downstream that reached for
   * `fbUsed.a` under an `if (featFb)` guard then dereferenced null.
   *
   * That is what killed runs #249, #252 and #253: all 19 shards of #253 died
   * on `TypeError: Cannot read properties of null (reading 'a')`. It stayed
   * hidden behind the isConfident TypeError — that one threw earlier in the
   * same filings, so this line was never reached until it was fixed. Fixing
   * one latent null-deref exposed the next.
   *
   * Same lesson as v121's shape contract, now applied to a PAIR of variables:
   * if two fields must be set together, set them together at every site. */
  let featFb = fbNoCopy && features ? fbUsed.y : null;
  let featFbAck = fbNoCopy && features ? fbUsed.a : null;
  if (keptFeatures) { features = keptFeatures; featFb = null; featFbAck = null; }

  // prior-year fallback: when the newest filing yields no confident lineup
  // (schedule missing from the public copy, or unreadable even via OCR),
  // the SAME plan's next-newest full-form filing often carries a good one —
  // AVI-SPL's 2024 public copy omits the schedule its 2023 filing includes.
  // Ratio is judged against the CURRENT year's assets; the confidence band
  // absorbs a year of drift. The entry discloses the fallback year.
  /* v119: FEATURES are a second reason to look at the prior year, and until
   * now they were only ever a passenger. The trigger fired solely when the
   * newest filing yielded no confident LINEUP, so a plan whose schedule reads
   * perfectly and whose notes are simply absent never had its prior year
   * opened — and 2,193 acks (1,943 live plans, 1,876,769 participants,
   * $81.0B) are in exactly that state.
   *
   * This also corrects a conclusion in the project's own notes. The class was
   * measured in September as "NOT worth parser work: ~67% have no attachment
   * prose in the public copy". True, and about the NEWEST filing only — which
   * is a different question from whether the PRIOR year's copy has notes.
   * Where the fallback PDF has actually been read and the newest filing had
   * no features, the prior year supplied them **462 of 502 times (92%)**.
   * That population is biased (those filings failed entirely, often because
   * the newest copy is withdrawn), so 92% is an upper bound rather than a
   * forecast — the run measures the real rate. IT DID NOT, until the
   * `feat-fb-*` counters below were added (2026-09-12): `ffb` recorded every
   * SUCCESS in the store and nothing anywhere recorded an ATTEMPT, so the
   * rate this sentence promised had no denominator on any run ever made. The
   * store's success side, for the record at the time of that fix: 1,467 live
   * plans, 1,221,804 participants, $50.1B served from a prior year's notes.
   *
   * The lineup is untouched: it may still only be REPLACED under the original
   * condition. Features are only ever FILLED when absent, and `featFb` makes
   * the page disclose which plan year the notes came from. */
  let fbFailed = false;
  /* Snapshot BEFORE the loop: whether this filing's own notes yielded
   * features. Reading it afterwards would report the fallback's result, not
   * the need for one - the condition-versus-outcome error that has produced
   * three wrong numbers in this project already. */
  const featWanted = !features;
  if (featWanted) failCounts["feat-fb-needed"] = (failCounts["feat-fb-needed"] || 0) + 1;
  let featFbRead = false;
  /* A FALLBACK THAT IS NEVER ATTEMPTED LOOKS EXACTLY LIKE ONE THAT WAS NEVER
   * NEEDED, and that ambiguity cost a whole cycle. Run #254 came back healthy
   * on every check yet still lacked the same 31 prior-year lineups main
   * serves — Lowe's among them. Every field agreed and none of them said why:
   * the acks carried no `fb`, a `dx` from their own newest filing, and
   * neither `fb-threw` nor `fb-unreadable`. That combination has exactly one
   * cause — `FALLBACKS[ack]` was absent, so the block below never ran — and
   * because a skip logs nothing, it could not be told apart from a plan that
   * simply parsed fine. The `fbFailed` paths were taught to speak this
   * morning; the SKIP was still mute. It is not any more. */
  if (!fb && !(parsed.found && isConfident(parsed))) {
    /* Narrow deliberately. Thousands of plans have no prior-year filing and
     * never did — counting those says nothing. The anomaly is a plan we were
     * ALREADY serving from its prior year for which the map now offers
     * nothing: that lineup is about to disappear from the site, and it is the
     * exact shape of all 31. */
    const prevEntry = buckets[shardOf(plan.ack)][plan.ack];
    if (prevEntry && prevEntry.confident && prevEntry.fb) {
      failCounts["fb-vanished"] = (failCounts["fb-vanished"] || 0) + 1;
      if (fbAbsentLogged < 25) {
        console.log(`${tag}: was served from its ${prevEntry.fb} filing (${prevEntry.funds ? prevEntry.funds.length : 0} rows) and fallbacks.json now offers NO prior-year filing — the lineup will be dropped`);
        fbAbsentLogged++;
      }
    }
  }
  /* Try each prior filing newest-first and STOP at the first that publishes.
   * prep now offers up to three (`alt`); older prep output has none, and a
   * one-element list is the previous behaviour exactly. The loop breaks as
   * soon as a candidate is confident, so a plan that already works costs one
   * read as before and only a failing plan pays for the extra attempts. */
  const fbCandidates = fb ? [fb, ...(Array.isArray(fb.alt) ? fb.alt : [])] : [];
  /* v128: THE FALLBACK MUST NOT PUBLISH A PLAN-LEVEL MENU FOR MONEY THE NEWEST
   * FILING SAYS IS IN A MASTER TRUST.
   *
   * Measured 2026-09-16 on the v127 store: 87 plans / 2,379,942 participants
   * were served a prior-year fallback LINEUP while linked to a master trust.
   * The newest filing was REJECTED CORRECTLY every time it was traced —
   * Medtronic's 4i is one line, "Interest Held in Master Trust" (stmt); 3M's
   * is the fair-value note at 2.33x; First American's is "Master Trust – at
   * fair value" at 98% — and the fallback then went to the 2023 filing and
   * accepted whatever cleared the band there: "le 0 0 1f" (Form 5500 checkbox
   * coordinates) at 89% of Northrop Grumman's $44B, "Various (includes" at 73%
   * of Medtronic, "Collective funds" at 73% of Walgreen (254,452 people),
   * "Trust" at 50% of PepsiCo, UPMC's participating-employer roster. For 67 of
   * the 87 (1,923,080 participants) the linked TRUST has a confident lineup
   * that the plan-level junk was DISPLACING on the page; the frontend's shape
   * guard caught 43 and missed 44 (1,273,039 people: Macy's, PepsiCo, Charter,
   * American Airlines, Delta, UPMC twice, ProHealth, 3M, International Paper).
   *
   * The refusal is deliberately NARROWER than "linked to a trust". Norfolk
   * Southern's trust holds only its stock fund and its newest filing has no
   * readable schedule at all; Mars PN 001 and Xcel likewise. Their prior-year
   * menus are plausibly still the truth and nothing better exists, so they
   * stay. The lineup is refused only when (a) the linked trust ITSELF has a
   * confident lineup — the reader then sees the real menu — or (b) the newest
   * parse says the money is in a trust (`trustPtr`) or produced only
   * statement vocabulary (`stmt`), because a plan whose current schedule is
   * "interest in master trust" does not have a plan-level menu, last year or
   * this. Trust confidence is read from the status the run STARTED with; a
   * trust parsed in the same run is at most one run stale, which is fine.
   *
   * FEATURES are untouched: the prior year's notes are still read and still
   * fill absent features (v119), and the loop below keeps running for them. */
  const trustLineupC = !!(plan.mtiaAck && status.plans[plan.mtiaAck] && status.plans[plan.mtiaAck].c);
  /* (c) the same pointer by ARITHMETIC rather than vocabulary: a trust-linked
   * plan whose newest schedule is ONE line carrying >=85% of the sum. Koch's
   * own schedule reads "Trust" at 92.7% — the wrapped continuation of "Plan
   * interest in Koch Companies Defined Contribution Master / Trust", which
   * `trustPtr` recognises on Georgia-Pacific, Molex and Guardian only because
   * their copies wrapped one word later. A name test was beaten by a line
   * break; the share test is not. Blank Rome 99.8%, Hexcel 97.5% likewise. */
  const newestTop = parsed.found && Array.isArray(parsed.funds) && parsed.funds.length
    ? Math.max(...parsed.funds.map((f) => f.value || 0)) / (parsed.funds.reduce((s, f) => s + (f.value || 0), 0) || 1) : 0;
  const trustHeld = !!(plan.mtiaAck && (trustLineupC || parsed.trustPtr || parsed.stmt || newestTop >= 0.85)) || !!parsed.trustPtr;
  /* Count the refusal HERE, at the decision, not inside the loop: when the
   * newest filing already supplied features the loop below never opens the
   * prior year at all (there is nothing left to read it for), and a counter
   * placed on the fallback's parse printed NOTHING in the positive control —
   * three plans correctly refused, tally silent. `fb-skipped-trust` is every
   * trust-held plan that had a prior-year candidate and no confident newest
   * lineup, i.e. every plan the old code would have opened the prior year
   * FOR A LINEUP; `fb-skipped-trust-served` is the subset whose stored entry
   * IS a confident fallback — the reader-facing change, predicted 82 of 87
   * on the v127 store. The second is zero on every run after the first. */
  if (trustHeld && fbCandidates.length && !(parsed.found && isConfident(parsed))) {
    failCounts["fb-skipped-trust"] = (failCounts["fb-skipped-trust"] || 0) + 1;
    const prevEntry = buckets[shardOf(plan.ack)][plan.ack];
    const served = prevEntry && prevEntry.confident && prevEntry.fb;
    if (served) failCounts["fb-skipped-trust-served"] = (failCounts["fb-skipped-trust-served"] || 0) + 1;
    if (fbAbsentLogged < 40) {
      console.log(`${tag}: prior-year lineup REFUSED — ` +
        `${trustLineupC ? "linked trust has its own confident lineup" : parsed.trustPtr ? "newest schedule points at the master trust" : parsed.stmt ? "newest schedule is statement vocabulary" : `newest schedule is one line at ${(newestTop * 100).toFixed(0)}%`}` +
        (served ? `; was serving ${prevEntry.funds ? prevEntry.funds.length : 0} rows from its ${prevEntry.fb} filing` : "") +
        (features ? "" : "; prior year still read for features"));
      fbAbsentLogged++;
    }
  }
  /* v137: WHY the newest filing is being passed over, captured before the
   * fallback overwrites `parsed`. The source string used to say "has no
   * readable schedule" for every non-withdrawn primary — false for ATH
   * Holding (94,427 participants), whose 2024 schedule was READ, in full,
   * and refused because it reports `Collective investment trusts` at 92%:
   * an asset-class statement, not a menu. A disclosure that names the wrong
   * cause is a published claim like any other. */
  const fbPrimaryWhy = !parsed.found ? "none"
    : isConfident(parsed) ? "ok"
    : (parsed.stmt || parsed.trustPtr) ? "aggregate"
    : "band";
  for (const cand of fbCandidates) {
    if (fbUsed) break;
    const lineupWanted = !(parsed.found && isConfident(parsed)) && !trustHeld;
    if (!lineupWanted && features) break;
    try {
      const b = await analyzePdf(cand.a, plan, `${tag} fb${cand.y}`);
      if (b.err) { fbFailed = true; if (failLogged < 60) { console.log(`${tag}: fb${cand.y} unusable — ${b.err}`); failLogged++; } }
      else {
        if (b.parsed.found && isConfident(b.parsed) && !(parsed.found && isConfident(parsed)) && trustHeld) {
          /* refused for the lineup (counted above); read for features only */
        } else if (b.parsed.found && isConfident(b.parsed) && !(parsed.found && isConfident(parsed))) {
          parsed = b.parsed;
          usedOcr = b.usedOcr;
          readRd = b.rd || null;
          fbUsed = cand;
          fbFailed = false;   // an earlier candidate's failure is moot once one works
        } else if (!(parsed.found && isConfident(parsed)) && !trustHeld) {
          /* THE SECOND SILENT PATH. A fallback that LOADS but parses to
           * nothing publishable leaves exactly the same trace as one that was
           * never attempted: no `fb`, a `dx` from the primary, and no error
           * code anywhere. Both shapes fit all 31 of the held lineups, which
           * is why the cause could not be named from the store alone. Say
           * which one happened, with the numbers that decide it. */
          const prevEntry = buckets[shardOf(plan.ack)][plan.ack];
          if (prevEntry && prevEntry.confident && prevEntry.fb) {
            failCounts["fb-rejected"] = (failCounts["fb-rejected"] || 0) + 1;
            if (fbAbsentLogged < 25) {
              console.log(`${tag}: prior-year ${cand.y} filing ${cand.a} READ but not publishable ` +
                `(${b.parsed.funds ? b.parsed.funds.length : 0} rows, ratio ${((b.parsed.ratio || 0) * 100).toFixed(0)}%) — ` +
                `was serving ${prevEntry.funds ? prevEntry.funds.length : 0} rows from its ${prevEntry.fb} filing`);
              fbAbsentLogged++;
            }
          }
        }
        featFbRead = true;
        if (!features && b.features) { features = b.features; featFb = cand.y; featFbAck = cand.a; }
      }
    } catch (err) {
      /* THE 31. Run #244 and #246 each lost the same 31 stored lineups —
       * $18.1B, 340,447 participants, Lowe's (295,951 people) and Trane among
       * them — and every one was a plan whose menu came from the PRIOR-YEAR
       * filing via OCR. Re-run by hand under this same tree, Lowe's 2023
       * fallback OCRs in 10 seconds and parses to its real 31-fund menu at
       * ratio 0.945, confident; Trane's likewise. So nothing about the filing,
       * the OCR or the gates rejected them — the rescue did not happen, and
       * `catch {}` destroyed the only evidence of why. Twice.
       *
       * v120 added a guard that keeps the stored lineup when a fallback
       * cannot be read, which is right and stays; but it can only fire when a
       * stored entry still exists, and by then #244 had already deleted
       * these. A silent catch is how a fixable fault becomes an unfixable
       * one. */
      fbFailed = true;
      if (failLogged < 60) { console.log(`${tag}: fb${cand.y} THREW — ${err && err.message}`); failLogged++; }
      failCounts["fb-threw"] = (failCounts["fb-threw"] || 0) + 1;
    }
  }

  /* Close the feature-fallback ledger for this filing. Disjoint by
   * construction: supplied wins, then "a prior year was read and had nothing
   * either", then "none was offered". Unreadable candidates are already
   * counted as fb-threw / fb-unusable and are deliberately not double-counted
   * here, so the four buckets plus those account for every needed case. */
  if (featWanted) {
    if (featFb) failCounts["feat-fb-supplied"] = (failCounts["feat-fb-supplied"] || 0) + 1;
    else if (featFbRead) failCounts["feat-fb-silent"] = (failCounts["feat-fb-silent"] || 0) + 1;
    else if (!fbCandidates.length) failCounts["feat-fb-none"] = (failCounts["feat-fb-none"] || 0) + 1;
  }

  /* v120: a fallback that FAILS TO LOAD must not silently downgrade a plan.
   *
   * Run #244 lost 31 stored lineups worth $18.1B and 361,761 participants —
   * Lowe's ($8.6B, 318,750 participants) and Trane ($7.5B) among them — and
   * every single one had `fb` set beforehand: their lineup came from the
   * prior-year filing. Re-running Lowe's 2023 fallback by hand under the same
   * code still yields its real 31-fund menu at ratio 0.945, so neither the
   * parser nor the gates rejected it; the rescue simply did not happen that
   * run, and `catch {}` threw the reason away. 975 acks kept their `fb`, so
   * `fallbacks.json` was present — this was per-filing, not systemic, which
   * is what a transient S3 failure under v118's much heavier request load
   * looks like.
   *
   * The primary-download path has protected against exactly this since v37
   * ("a failed download must never clobber a previous parse"). The fallback
   * path never did. It does now, on the same terms: when the fallback could
   * not be READ and the stored entry is a confident lineup, keep the stored
   * entry and mark the ack stale (pv 0) so the next run retries it. A parse
   * that succeeds and is merely judged worse is untouched — withdrawal on
   * the merits stays possible, which is what lets a fabricated lineup be
   * removed. */
  if (fbFailed && !(parsed.found && isConfident(parsed))) {
    const prevEntry = buckets[shardOf(plan.ack)][plan.ack];
    if (prevEntry && prevEntry.confident && prevEntry.funds && prevEntry.funds.length) {
      const prev = status.plans[plan.ack];
      const meta = { ...(prev || { ov: 0, c: 1, s: 0 }), pv: 0, e: "fb-unreadable" };
      status.plans[plan.ack] = meta;
      delta.status[plan.ack] = meta;
      summary.push(`${tag}: prior-year filing unreadable this run — kept the stored lineup, will retry`);
      continue;
    }
  }

  if (!parsed.found) {
    summary.push(`${tag}: no 4i section found${fbUsed ? ` [prior-year ${fbUsed.y} filing]` : ""}`);
    // features rescued from a prior-year filing must say so: a match formula
    // can change between plan years, and the reader is entitled to know which
    // year's notes they are reading
    record(plan, { confident: false, error: "no-section", funds: [], ...diagnose(parsed, false, plan.assetsEOY), ...(docShape ? { ds: docShape } : {}), ...(featFb ? { featFb, ...(featFbAck ? { fbAck: featFbAck } : {}) } : {}), ...(readRd ? { rd: readRd } : {}) }, features);
    continue;
  }
  const ratio = parsed.ratio || 0;
  const confident = isConfident(parsed);
  record(plan, {
    ...diagnose(parsed, confident, plan.assetsEOY),
    /* 2026-09-19: a region WAS found here, so a document-shape code that says
     * the schedule is not in the document (`noattach`, `notable`, `omitted`,
     * `absent`) contradicts the rows this same record stores — 84 live plans
     * carried `ds:absent`/`noattach` beside `rw >= 5` (Eli Lilly rw=7, Nestle
     * rw=21), and Barton & Gray's `absent` sat beside a 17-row schedule under
     * a non-statutory caption. Those codes are recorded only on the
     * no-section path above; the readability codes still apply here. */
    ...(!confident && docShape && !/^(?:noattach|notable|omitted|absent)$/.test(docShape) ? { ds: docShape } : {}),
    ack: plan.ack,
    ticker: plan.ticker,
    planYear: fbUsed ? fbUsed.y : plan.planYear,
    sdba: parsed.sdba,
    thousands: parsed.thousands,
    confident,
    coverageRatio: +ratio.toFixed(2),
    funds: parsed.funds,
    sma: parsed.sma,
    smaKind: parsed.smaKind,
    ...(usedOcr ? { ocr: 1 } : {}),
    ...(fbUsed ? { fb: fbUsed.y } : {}),
    ...(featFb ? { featFb } : {}),
    ...(fbUsed ? { fbAck: fbUsed.a } : {}),
    ...(parsed.trustPtr ? { trustPtr: 1 } : {}),
    ...(parsed.cut ? { cut: parsed.cut } : {}),
    ...(readRd ? { rd: readRd } : {}),
    source: fbUsed
      ? `Schedule H line 4i attachment from the plan's ${fbUsed.y} filing — the newest filing's public copy ${fbNoCopy ? "has been withdrawn from the EFAST2 public bucket" : fbPrimaryWhy === "aggregate" ? "reports its investments only by asset class or as a trust interest, not as holdings" : fbPrimaryWhy === "band" ? "carries a schedule that could not be reconciled to the plan's reported assets" : "has no readable schedule"}${usedOcr ? "; digitized from scanned pages via OCR" : ""}`
      : `Schedule H line 4i attachment, plan year ${plan.planYear} filing${usedOcr ? " (digitized from scanned pages via OCR)" : ""}`,
  }, features);
  summary.push(`${tag}: ${parsed.funds.length} rows, cov ${(ratio * 100).toFixed(0)}%, sdba=${parsed.sdba}, ok=${confident}${fbUsed ? ` [prior-year ${fbUsed.y} filing]` : ""}`);
  // flush the delta every 250 filings: a crash (the Jul-24 run OOM'd every
  // shard ~3h in) then costs minutes of progress, not the whole job, and the
  // merge job can ingest partials from failed shards
  if (PARSE_SHARD != null && fetched % 250 === 0) {
    writeFileSync(`results-${PARSE_SHARD}.json`, JSON.stringify(delta));
  }
  await new Promise((r) => setTimeout(r, 150)); // be polite to the bucket
}

if (PARSE_SHARD != null) {
  // matrix job: emit only this shard's results; the merge job assembles stores
  writeFileSync(`results-${PARSE_SHARD}.json`, JSON.stringify(delta));
  console.log(`wrote results-${PARSE_SHARD}.json: ${Object.keys(delta.status).length} entries` +
    (fbRescued ? `; ${fbRescued} withdrawn filings read from the prior year instead` : ""));
  // FAILURE TOTALS BELONG IN EVERY LOG, INCLUDING THIS ONE. Production runs
  // only ever take this branch, and it used to exit before the summary below
  // was printed — so the per-filing failure reasons existed, were formatted,
  // and were then thrown away on every single production run. Two runs lost
  // 11,358 acks apiece with no line anywhere saying why.
  console.log(`failures this shard: ${Object.entries(failCounts).map(([k, v]) => `${k}=${v}`).join(" ") || "none"}`);
  process.exit(0);
}

status.generated = new Date().toISOString();
writeFileSync("lineups-status.json", JSON.stringify(status));
const index = {};
for (let i = 0; i < SHARDS; i++) {
  writeFileSync(shardName(i), JSON.stringify(buckets[i]));
  for (const [ack, e] of Object.entries(buckets[i])) index[ack] = indexFlags(e);
}
writeFileSync("lineups-index.json", JSON.stringify({ generated: new Date().toISOString(), shards: SHARDS, plans: index }));

console.log(summary.slice(0, 200).join("\n"));
const vals = Object.values(status.plans);
const ok = vals.filter((p) => p.c).length;
console.log(`\nlineups: ${vals.length} total parsed, ${ok} confident, ${fetched} fetched this run`);
