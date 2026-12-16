/* wampo — CLICKWRAP GATE (2026-12-16, owner directive).
 *
 * Before plan pages are viewed, the visitor must tick an affirmative box and
 * agree to the Terms of Service. What is built is what applies to a STATIC
 * site: the agreement and the Terms version are remembered in this browser
 * (localStorage), and nothing is sent anywhere — there is no server to log to.
 * Server-side audit logging (user/IP/timestamp/version) is deliberately NOT
 * here; it arrives with a backend. The Terms and Privacy pages are never gated,
 * so a visitor can read what they are agreeing to.
 *
 * TOS_VERSION must change whenever terms.html changes in substance: a returning
 * visitor who agreed to an older version is asked again.
 */
(function () {
  "use strict";
  var TOS_VERSION = "2026-12-16";
  var KEY = "wampo.tosAccepted";
  var base = (document.currentScript && document.currentScript.getAttribute("data-base")) || ".";

  function accepted() {
    try { return window.localStorage.getItem(KEY) === TOS_VERSION; } catch (e) { return !!window.__wampoTos; }
  }
  function remember() {
    try { window.localStorage.setItem(KEY, TOS_VERSION); } catch (e) { /* storage blocked: agree for this page view only */ }
    window.__wampoTos = true;
  }
  if (accepted()) return;

  var css = ".tos-gate{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;"
    + "padding:16px;background:rgba(20,20,18,.55)}"
    + ".tos-card{max-width:520px;width:100%;background:var(--bg-primary,#fff);color:var(--text-primary,#1a1a1a);"
    + "border-radius:10px;padding:22px 22px 18px;box-shadow:0 10px 40px rgba(0,0,0,.25);font-size:15px;line-height:1.55}"
    + ".tos-card h2{margin:0 0 8px;font-size:19px}"
    + ".tos-card p{margin:0 0 12px;color:var(--text-secondary,#444)}"
    + ".tos-card label{display:flex;gap:10px;align-items:flex-start;margin:6px 0 14px;cursor:pointer}"
    + ".tos-card input{margin-top:4px;flex:0 0 auto}"
    + ".tos-card button{padding:9px 16px;border-radius:6px;border:0;background:#2f3942;color:#fff;font-size:15px;cursor:pointer}"
    + ".tos-card button:disabled{opacity:.45;cursor:not-allowed}"
    + ".tos-card a{color:inherit}";

  function show() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var wrap = document.createElement("div");
    wrap.className = "tos-gate"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "tosGateTitle");
    wrap.innerHTML =
      '<div class="tos-card">'
      + '<h2 id="tosGateTitle">Before you continue</h2>'
      + '<p>wampo publishes impersonal data compiled from public regulatory filings. It does not give financial, '
      + 'investment, tax, legal or ERISA fiduciary advice, and nothing on it is a recommendation.</p>'
      + '<label><input type="checkbox" id="tosGateBox"> <span>I agree to the <a href="' + base + '/terms.html" target="_blank" rel="noopener">Terms of Service</a> '
      + 'and acknowledge that this platform provides impersonal data only and not financial or investment advice.</span></label>'
      + '<button type="button" id="tosGateGo" disabled>Continue</button>'
      + ' <a href="' + base + '/privacy.html" target="_blank" rel="noopener" style="margin-left:12px;font-size:13px">Privacy</a>'
      + '</div>';
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = "hidden";
    var box = document.getElementById("tosGateBox"), go = document.getElementById("tosGateGo");
    box.addEventListener("change", function () { go.disabled = !box.checked; });
    go.addEventListener("click", function () {
      if (!box.checked) return;
      remember();
      wrap.parentNode.removeChild(wrap);
      document.documentElement.style.overflow = "";
    });
    box.focus();
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
