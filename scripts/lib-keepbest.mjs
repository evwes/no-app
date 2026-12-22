/* THE KEEP-BEST RULE (2026-12-22, owner-approved): a re-parse of the SAME
 * filing that is strictly worse than the stored parse must not overwrite it.
 *
 * Why it exists. On every full re-parse since v207 the same handful of acks
 * (Belay, WD Management, St. Vincent De Paul Village, Impact Wellness, ...)
 * came back as 2-6 statement-line rows instead of their 23-35-row menus, were
 * stamped at the CURRENT `pv`, dropped off the work list, and had to be
 * repaired by hand with ONLY_ACKS_4I after every run. Four of the six were
 * plain-text parses (`ocr:0`), and the same code at the same HEAD parses them
 * to their full menus, so the cause is in what the run READ and not in the
 * parser. Whatever the cause, the store should never trade a menu for junk on
 * a filing that has not changed.
 *
 * What it must NOT do. A parser change that deliberately withdraws a fabricated
 * menu (v204's seven, v205's fair-value-note tables) has exactly the same
 * outer shape — confident before, not confident after — so "confident -> not"
 * alone would freeze every junk menu in the store forever. Three layers keep
 * the rule from doing that:
 *
 *   1. ONLY A MENU-SHAPED STORED ENTRY IS PROTECTED. Rows are judged with the
 *      parser's own fabricated-shape exports (JUNK_NAME_RE, isGenericTypeName,
 *      NOT_FUND_SHAPED, isFvNoteRow) plus an OCR-gibberish test, and the stored
 *      entry must carry >= 5 fund-shaped rows holding >= 60% of its value. The
 *      stored entries for two of the six recorded acks FAIL this — Sorinex's
 *      3 rows are its own sponsor name twice and `© General investments: a ee`,
 *      and the Hexcel master trust's 9 rows are OCR of the Schedule H face page
 *      (`etc.)` at $586.6M) — so for those two the "degraded" parse was the
 *      honest one and the rule lets it land.
 *   2. THE SAME READ MAY WITHDRAW. Every entry now carries `rd: {b, t}` — PDF
 *      bytes and non-whitespace text characters. When both sides were plain
 *      text reads of byte-identical PDFs yielding the same text size, a worse
 *      answer is the PARSER's judgment, not a re-roll, and it lands.
 *   3. AN UNPROVEN KEEP EXPIRES. A kept ack is stamped `pv: 0, e: "kept-best",
 *      kb: <n>` so the next run (scheduled ones included) retries it. Where
 *      the two reads cannot be compared (a side without `rd` — every entry
 *      written before this rule — or OCR on either side), the new parse lands
 *      after KEEP_BEST_MAX consecutive keeps, so a deliberate change that slips
 *      past (1) is delayed by at most that many runs, loudly. Where both reads
 *      are text-only and their sizes DISAGREE, that is proof the run read
 *      something else, and the keep does not expire.
 *
 * SAME FILING ONLY. The stored entry and the new one must describe the same
 * document (`fbAck` when `fb` says the schedule came from a prior year, else
 * the ack). A newer filing that parses worse than an older one
 * (the Corning case) is a different question and is not decided here.
 */
import { JUNK_NAME_RE, isGenericTypeName, NOT_FUND_SHAPED, isFvNoteRow } from "./lib-4i.mjs";

export const KEEP_BEST_MAX = 3;
export const MENU_MIN_ROWS = 5;
export const MENU_MIN_SHARE = 0.6;

/* OCR debris repeats one letter: `ccmnnenmnnnnnnnnnn`, `cccccnssennnn`. A
 * vowel-share test is NOT used, because abbreviated fund names are vowel-free
 * by construction — `AMFDS 2025 TRGTDTRTRMT R6` (Goodwill Industries Of
 * Southern Arizona) read as gibberish under one and made a 13-fund menu look
 * like 2 fund rows; the replay over v216's run caught it. */
function gibberishWord(w) {
  return /([a-z])\1{3,}/i.test(w);
}

export function fundShapedName(name) {
  const raw = String(name || "").trim();
  const s = raw.replace(/^[^A-Za-z0-9]+/, "").trim();
  if (!s) return false;
  if (JUNK_NAME_RE.test(s) || isGenericTypeName(s) || NOT_FUND_SHAPED.test(s) || isFvNoteRow(s)) return false;
  const words = s.match(/[A-Za-z]{3,}/g) || [];
  if (words.length < 2) return false;
  if (words.some(gibberishWord)) return false;
  const nonSpace = s.replace(/\s+/g, "");
  const letters = (s.match(/[A-Za-z]/g) || []).length;
  if (letters / Math.max(1, nonSpace.length) < 0.55) return false;
  return true;
}

export function menuShape(entry) {
  const funds = entry && Array.isArray(entry.funds) ? entry.funds : [];
  let value = 0, fundValue = 0, fundRows = 0;
  for (const f of funds) {
    const v = Math.abs(+f.value || 0);
    value += v;
    if (fundShapedName(f.name)) { fundRows++; fundValue += v; }
  }
  return { rows: funds.length, fundRows, share: value > 0 ? fundValue / value : 0 };
}

/* A stored entry worth protecting: confident, and a menu by its own rows. */
export function isProtectableMenu(entry) {
  if (!entry || !entry.confident) return false;
  const m = menuShape(entry);
  if (m.fundRows < MENU_MIN_ROWS || m.share < MENU_MIN_SHARE) return false;
  const r = +entry.coverageRatio || 0;
  return m.fundRows >= 7 || (r >= 0.7 && r <= 1.3);
}

/* the document a LINEUP was read from: `fbAck` names it only when `fb` says
 * the schedule came from a prior year — on a features-only rescue `fbAck`
 * names the NOTES' filing and the lineup is still this ack's. */
const docOf = (e, ack) => (e && e.fb && e.fbAck) || ack;

/* Decide whether `fresh` (this run's parse of `ack`) may replace `stored`.
 * Returns null when the fresh entry should land normally, or
 *   { keep: true,  why }   keep the stored entry, stamp the ack for retry
 *   { keep: false, why, expired: true }  would have kept, but the cap is spent
 */
export function keepBestDecision(ack, stored, storedMeta, fresh, opts = {}) {
  if (opts.disabled) return null;
  if (!stored || !isProtectableMenu(stored)) return null;
  if (docOf(stored, ack) !== docOf(fresh, ack)) return null; // a different filing: not this rule
  const sm = menuShape(stored);
  const fm = menuShape(fresh);
  const freshOk = !!(fresh && fresh.confident && Array.isArray(fresh.funds) && fresh.funds.length);
  let worse = null;
  if (!freshOk) worse = `${sm.fundRows}->${fm.fundRows} fund rows, new parse not confident${fresh && fresh.error ? ` (${fresh.error})` : fresh && fresh.dx ? ` (${fresh.dx})` : ""}`;
  /* a CONFIDENT new parse is worse only if it lost half the menu by BOTH
   * counts — raw rows and fund-shaped rows — so neither a renamed column nor a
   * withdrawal of junk rows can trip it */
  else if (fm.fundRows < 0.5 * sm.fundRows && fm.rows < 0.5 * sm.fundRows) worse = `${sm.fundRows}->${fm.fundRows} fund rows (${fm.rows} rows)`;
  if (!worse) return null;
  // the SAME READ may withdraw: identical PDF bytes, identical text size, no OCR on either side
  const a = stored.rd, b = fresh && fresh.rd;
  const comparable = !!(a && b && !stored.ocr && !(fresh && fresh.ocr));
  if (comparable && a.b === b.b && Math.abs(a.t - b.t) <= Math.max(50, 0.005 * a.t)) return null;
  const n = (storedMeta && storedMeta.kb) || 0;
  const readNote = a && b ? ` read ${a.b}B/${a.t}c -> ${b.b}B/${b.t}c` : "";
  /* A read PROVEN different (both sides text-only, sizes disagree) is kept
   * without a cap: the evidence is that this run read something else. Only an
   * UNPROVEN keep (no `rd` on one side, or OCR involved) expires. */
  if (!comparable && n >= KEEP_BEST_MAX) return { keep: false, expired: true, why: worse + readNote };
  return { keep: true, why: worse + readNote + (comparable ? " (read differs)" : ""), n: n + 1 };
}
