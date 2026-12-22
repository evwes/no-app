/* wampo — WHEN A RECORDKEEPER CHANGE STATED IN THE NOTES REACHES THE PAGE
 * (v219, 2026-12-22, MasTec). Pure; imports nothing.
 *
 * `extractRkChange` (lib-4i) reads "the Plan's recordkeeper was changed from X
 * to Y". The published name comes from Schedule C by score and knows nothing
 * of time, so a late-year change publishes the OUTGOING firm. This decides
 * what the page may say, and it says it only where the filing itself licenses
 * it:
 *  - "replace": the published name IS the outgoing firm the notes name. The
 *    page shows the incoming firm and says "changed from <published>".
 *  - "confirm": the published name is already the incoming firm. The name is
 *    kept and the change is stated beside it.
 *  - otherwise null. A published name that is NEITHER firm (an advisor, an
 *    auditor) is a different defect, and a note naming two firms does not
 *    license replacing a third.
 * Refused outright: notes read from a PRIOR year's filing (`featFb`), a
 * change whose effective date is still in the future, and (for "replace") a
 * change dated before the filing's own plan year. `when` is the phrase the
 * page prints: " effective <the filing's date>" or " during <year>".
 *
 * TWO COPIES, ONE BODY. `app.js` is a classic script and cannot import this,
 * so it carries the function between RKCHANGE-SHOWN markers and
 * `scripts/rk-change-test.mjs` asserts the two bodies are byte-identical.
 * `build-seo-pages.mjs` imports this file. */
/* RKCHANGE-SHOWN BEGIN */
function rkChangeShown(provider, ff, featFb, today, planYear) {
  const c = ff && ff.rkChange;
  if (!c || !c.toName || featFb) return null;
  if (c.eff && c.eff > String(today || "").slice(0, c.eff.length)) return null;
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const p = norm(provider);
  if (!p) return null;
  const eq = (x) => { const n = norm(x); return n.length >= 3 && (n === p || (p.length >= 4 && n.includes(p))); };
  const when = !c.effText ? "" : /^\d{4}$/.test(c.effText) ? ` during ${c.effText}` : ` effective ${c.effText}`;
  const out = (mode, name, was) => ({ mode, name, was, when, quote: c.quote || "" });
  if (eq(c.toFirm) || eq(c.toName) || eq(c.to)) return out("confirm", provider, c.from);
  // a change dated BEFORE the filing's plan year cannot explain why that
  // year's Schedule C still names the outgoing firm: refuse rather than guess
  if (c.eff && planYear && +c.eff.slice(0, 4) < +planYear) return null;
  if ((c.fromFirms || []).some(eq) || eq(c.from)) return out("replace", c.toName, provider);
  return null;
}
/* RKCHANGE-SHOWN END */
export { rkChangeShown };
