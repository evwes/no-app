/* wampo — WHAT THE FORM SAYS ABOUT A PLAN'S CONTINUITY (2026-12-22, owner
 * directive "plan-change detection": Lifepoint, MasTec). Pure; imports only
 * lib-rkshown.mjs. Used by build-data.mjs (prep), page-filing-check.mjs (the
 * daily count) and plan-status-test.mjs (the pins).
 *
 * Three classes, each answered from a field the FORM carries, never from a
 * name match alone:
 *
 * 1. RECORDKEEPER CHANGE (`rkApplied`). v219 stores `features.rkChange` from
 *    the audited notes and `rkChangeShown` (lib-rkshown) decides what the
 *    REPORT says. This applies the SAME decision to the published field, so
 *    the boot list, the provider filter, search and the ledger agree with the
 *    report. Only mode "replace" moves the name; every refusal rkChangeShown
 *    makes (prior-year notes, a future date, a change dated before the plan
 *    year, a published name that is neither firm) is inherited by construction
 *    because this CALLS it.
 *
 * 2. SAME PLAN UNDER TWO EINs (`continuationLinks`). Form 5500 line 4: "If the
 *    plan sponsor's name and/or EIN ... changed since the last return/report
 *    ... enter the plan sponsor's name, EIN, the plan name, and the plan number
 *    as it appeared on the last return/report filed." A newer filing whose
 *    line 4b names another universe row's EIN is that row's continuation ONLY
 *    when ALL of: (a) line 4 names a DIFFERENT EIN; (b) the PN matches (line
 *    4d when stated, else the newer filing's own PN); (c) the older row's plan
 *    year begins strictly before the newer's; (d) the older row's EOY assets
 *    equal the newer's BOY assets within 1% (both > 0); (e) exactly one newer
 *    row claims the older one. Measured 2026-12-22 over 115,775 plans: 1,030
 *    line-4 pairs, 887 pass (a)-(d); a seeded draw of 20 of the 887 read 20 of
 *    20 the same plan (line 4 names the old sponsor and plan, assets equal to
 *    the dollar on 18). The 143 refused are where line 4 points at a PEO/MEP
 *    the employer LEFT (ADP TotalSource -> RJR Maintenance, Principal EASE ->
 *    OneSchool): the older row is still a live plan, and linking it would say
 *    two different plans are one.
 *
 * 3. ENDED OR TRANSFERRED (`endedStatus`). Three form fields, quoted as the
 *    form words them: Part I line B "the final return/report"; Schedule H
 *    line 5a (SF 12a) "a resolution to terminate the plan was adopted during
 *    this or any prior plan year"; Schedule H line 5b (SF Part VII) the plans
 *    to which assets and/or liabilities were transferred, "including
 *    spinoffs" — so a 5b target is NEVER called a merger by itself. The PDF
 *    TEXT is not a witness for the line-B box: pdftotext renders every
 *    checkbox as "X", so a text screen reads every filing as final. */
import { rkChangeShown } from "./lib-rkshown.mjs";

export const fmtEin = (e) => { const s = String(e || "").replace(/\D/g, "").padStart(9, "0"); return s.length === 9 ? `${s.slice(0, 2)}-${s.slice(2)}` : String(e || ""); };
export const normPn = (p) => { const s = String(p || "").trim().replace(/\D/g, ""); return s && +s ? s.padStart(3, "0") : ""; };
export const normEin = (e) => { const s = String(e || "").trim().replace(/\D/g, ""); return /^\d{9}$/.test(s) && !/^0+$/.test(s) ? s : ""; };

/* 1 ------------------------------------------------------------------ */
/* published: the Schedule C pick (brand). Returns the replacement brand, or
 * null when the published name stands. `brand` is the caller's display rule
 * (build-data's brandOf) so a replaced name is spelled like every other. */
export function rkApplied(published, features, featFb, today, planYear, brand = (s) => s) {
  const sh = rkChangeShown(published, features, featFb, today, planYear);
  if (!sh || sh.mode !== "replace" || !sh.name) return null;
  const to = brand(sh.name);
  return to && to !== published ? { rk: to, from: published } : null;
}

/* 2 ------------------------------------------------------------------ */
const pyOf = (r) => String(r.pyb || "") || (r.planYear ? `${r.planYear}-00` : "");
export function continuityOk(older, newer) {
  if (!older || !newer || older.ein === newer.ein) return false;
  const a = pyOf(older), b = pyOf(newer);
  if (!a || !b || !(a < b)) return false;
  const x = +older.assetsEOY || 0, y = +newer.assetsBOY || 0;
  return x > 0 && y > 0 && Math.abs(x - y) / Math.max(x, y) <= 0.01;
}
/* rows: [{key "EIN|PN", ein, pn, pyb, planYear, assetsBOY, assetsEOY, priorEin, priorPn}]
 * returns { succ: Map(olderKey -> newerKey), pred: Map(newerKey -> olderKey),
 *           refused: [{newer, older, why}] } */
export function continuationLinks(rows) {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const claims = new Map(); // olderKey -> [newerKey]
  const refused = [];
  for (const y of rows) {
    const le = normEin(y.priorEin);
    if (!le || le === y.ein) continue;
    const x = byKey.get(`${le}|${normPn(y.priorPn) || y.pn}`);
    if (!x) continue;
    if (!continuityOk(x, y)) { refused.push({ newer: y.key, older: x.key, why: pyOf(x) < pyOf(y) ? "assets-discontinuous" : "older-not-earlier" }); continue; }
    if (!claims.has(x.key)) claims.set(x.key, []);
    claims.get(x.key).push(y.key);
  }
  const succ = new Map(), pred = new Map();
  for (const [ok, ys] of claims) {
    if (ys.length !== 1) { for (const y of ys) refused.push({ newer: y, older: ok, why: "ambiguous" }); continue; }
    succ.set(ok, ys[0]); pred.set(ys[0], ok);
  }
  return { succ, pred, refused };
}

/* 3 ------------------------------------------------------------------ */
/* xferTo: "NAME\tEIN\tPN" joined by "\n" (the stored shape, capped at 3) */
export const packXfer = (list) => list.slice(0, 3).map((t) => [String(t.name || "").trim().replace(/[\t\n]+/g, " "), normEin(t.ein), normPn(t.pn)].join("\t")).join("\n");
export const unpackXfer = (s) => String(s || "").split("\n").filter(Boolean).map((l) => { const [name, ein, pn] = l.split("\t"); return { name, ein, pn }; });
export function endedStatus(row) {
  const final = !!+row.finalFiling, term = !!+row.termRes;
  const to = unpackXfer(row.xferTo).filter((t) => t.name || t.ein);
  if (!final && !term && !to.length) return null;
  const eoy = +row.assetsEOY || 0;
  return { final, term, to, eoy, kind: final ? (eoy > 0 ? "final-with-assets" : "final") : to.length ? "transfer" : "term-resolution" };
}
