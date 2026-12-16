/* wampo — the clickwrap gate, for tests that drive a real browser.
 * The Terms version is READ from gate.js rather than restated here, so a
 * version bump cannot leave every browser suite stuck behind the gate. */
import { readFileSync } from "node:fs";
const SRC = readFileSync(new URL("../gate.js", import.meta.url), "utf8");
const m = SRC.match(/var TOS_VERSION = "([^"]+)"/);
if (!m) throw new Error("lib-tos: TOS_VERSION not found in gate.js");
export const TOS_VERSION = m[1];
export const TOS_KEY = "wampo.tosAccepted";
/* Pre-accept the Terms for every page this browser page loads. */
export async function acceptTos(page) {
  await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [TOS_KEY, TOS_VERSION]);
  return page;
}
