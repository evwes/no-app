#!/usr/bin/env python3
"""wampo — INDEX EVERY FORM 11-K FILED SINCE 2025, WITH THE FILER'S EIN.

Sizing input for the 11-K route (owner directive 2026-12-18). A public
company whose plan offers company stock files the plan's audited statements
with the SEC as Form 11-K — the same Schedule H line 4i schedule of assets and
the same plan-description notes (match, vesting) the DOL filing carries. This
lists the filings and resolves each filer CIK to its EIN, so they can be
joined to wampo's plans by EIN. It reads nothing else and decides nothing.

Sources: EDGAR full-index form.idx per quarter, and data.sec.gov submissions
JSON per filer CIK (field `ein`). The SEC requires a contact in the
User-Agent; it is read from SEC_USER_AGENT and never written here.

Usage: SEC_USER_AGENT="name email" python3 -I scripts/sec_11k_index.py
Writes data/sec-11k-index.json.
"""
import json, os, re, sys, time, urllib.request, datetime

UA = os.environ.get("SEC_USER_AGENT", "").strip()
if not UA:
    sys.exit("SEC_USER_AGENT is not set — the SEC refuses requests without a contact")

def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))

def main():
    today = datetime.date.today()
    filings = []
    for y in range(2025, today.year + 1):
        for q in range(1, 5):
            if datetime.date(y, 3 * q - 2, 1) > today:
                break
            url = f"https://www.sec.gov/Archives/edgar/full-index/{y}/QTR{q}/form.idx"
            txt = get(url).decode("latin-1")
            n0 = len(filings)
            for line in txt.splitlines():
                if not (line.startswith("11-K ") or line.startswith("11-K/A ")):
                    continue
                m = re.match(r"^(11-K(?:/A)?)\s+(.*?)\s+(\d+)\s+(\d{4}-\d{2}-\d{2})\s+(\S+)\s*$", line)
                if m:
                    filings.append({"form": m.group(1), "name": m.group(2), "cik": int(m.group(3)),
                                    "date": m.group(4), "path": m.group(5)})
            print(f"  {y} Q{q}: {len(filings) - n0} 11-K filings", file=sys.stderr)
            time.sleep(0.2)
    if len(filings) < 500:
        sys.exit(f"only {len(filings)} 11-K filings read — a failed read, not a small year")
    ciks = {}
    for i, c in enumerate(sorted({f["cik"] for f in filings})):
        try:
            d = json.loads(get(f"https://data.sec.gov/submissions/CIK{c:010d}.json"))
            ciks[str(c)] = {"ein": d.get("ein"), "name": d.get("name"), "entityType": d.get("entityType"),
                            "sic": d.get("sic"), "tickers": d.get("tickers") or []}
        except Exception as e:
            ciks[str(c)] = {"error": str(e)[:120]}
        time.sleep(0.15)
        if i % 200 == 0:
            print(f"  submissions: {i} CIKs", file=sys.stderr)
    withEin = sum(1 for v in ciks.values() if v.get("ein"))
    print(f"sec_11k_index: {len(filings):,} filings from {len(ciks):,} filers, {withEin:,} with an EIN", file=sys.stderr)
    if withEin < len(ciks) * 0.5:
        sys.exit("fewer than half the filers resolved to an EIN — refusing to write a misleading index")
    os.makedirs("data", exist_ok=True)
    with open("data/sec-11k-index.json", "w") as f:
        json.dump({"generated": today.isoformat(), "filings": filings, "filers": ciks}, f, separators=(",", ":"))

if __name__ == "__main__":
    main()
