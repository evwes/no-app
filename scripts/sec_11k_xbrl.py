#!/usr/bin/env python3
"""wampo — READ THE TAGGED SCHEDULE OF ASSETS OUT OF FORM 11-K FILINGS.

Owner directive 2026-12-18. Since FY2025, a Form 11-K's financial statements
are inline XBRL in the SEC's employee-benefit-plan taxonomy (us-gaap-ebp): the
Schedule H line 4i schedule of assets is tagged holding by holding, each one a
typed member of us-gaap:InvestmentIdentifierAxis whose text is the schedule's
own description, with its current value and shares as numbers. IBM's 11-K
carries 23,810 tagged holdings. No PDF parse and no OCR stand between the
filing and the number.

For every plan (dei:LegalEntityAxis member) in every 11-K listed in
data/sec-11k-index.json and filed on or after --since, this writes:
  planName / ein / pn   from the schedule's own header text when it states them
  netAssets, asOf       us-gaap-ebp:EmployeeBenefitPlanNetAssetAvailableForBenefit
  holdings              [{d: description, v: value, sh: shares}] at the latest
                        instant, keeping those >= KEEP_SHARE of the holdings'
                        total (or the top KEEP_TOP), plus rest {n, v}
  masterTrust           true when the plan reports an interest in a master
                        trust (those plans' 11-Ks are as opaque as their DOL
                        filings — measured 2026-08-03)

It decides nothing about any wampo plan; the join and comparison are separate.

Usage:
  SEC_USER_AGENT="name email" python3 -I scripts/sec_11k_xbrl.py [--since 2026-01-01]
  python3 -I scripts/sec_11k_xbrl.py --local <file.htm|.txt> ...   (no network; prints)
Writes data/sec-11k-schedules.json.
"""
import html, json, os, re, sys, time, urllib.request

KEEP_SHARE = 0.0005
KEEP_TOP = 400

VALUE_TAGS = [  # first present wins, per holding
    r"InvestmentExcludingPlanInterestInMasterTrustCurrentValue$",
    r"CurrentValue$",
    r"InvestmentExcludingPlanInterestInMasterTrustFairAndContractValue$",
    r"InvestmentExcludingPlanInterestInMasterTrustFairValue$",
    r"InvestmentFairValue$",
    r"FairValue$",
    r"ContractValue$",
]
SHARE_TAG = r"NumberOfShares$"
NET_ASSETS = "us-gaap-ebp:EmployeeBenefitPlanNetAssetAvailableForBenefit"

def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()

def parse(doc):
    """Return {entity: plan dict} from one inline-XBRL 11-K document."""
    ctx = {}
    for cid, body in re.findall(r'<xbrli:context id="([^"]+)">(.*?)</xbrli:context>', doc, re.S):
        ent = re.search(r'dimension="dei:LegalEntityAxis">\s*([^<\s]+)\s*<', body)
        typed = re.search(r'dimension="us-gaap:InvestmentIdentifierAxis">\s*<[^>]+>(.*?)</', body, re.S)
        inst = re.search(r"<xbrli:instant>([^<]+)</xbrli:instant>", body)
        ndims = len(re.findall(r'dimension="', body))
        ctx[cid] = {
            "ent": ent.group(1) if ent else "_",
            "id": text(typed.group(1)) if typed else None,
            "inst": inst.group(1).strip() if inst else None,
            # a holding context carries the identifier and at most the entity;
            # any other axis (fair-value level, type) is a breakdown, not a row
            "clean": ndims == (1 if typed else 0) + (1 if ent else 0),
        }
    facts = []
    for attrs, inner in re.findall(r"<ix:nonFraction([^>]*)>(.*?)</ix:nonFraction>", doc, re.S):
        a = dict(re.findall(r'([A-Za-z:]+)="([^"]*)"', attrs))
        c = ctx.get(a.get("contextRef"))
        if not c:
            continue
        raw = text(inner)
        if "fixed-zero" in a.get("format", "") or raw in ("", "-", "—", "–"):
            v = 0.0
        else:
            try:
                v = float(raw.replace(",", "").replace(" ", ""))
            except ValueError:
                continue
        v *= 10 ** int(a.get("scale", "0") or 0)
        if a.get("sign") == "-":
            v = -v
        facts.append((a.get("name", ""), c, v))
    blocks = {}
    for attrs, inner in re.findall(r"<ix:nonNumeric([^>]*)>(.*?)</ix:nonNumeric>", doc, re.S):
        a = dict(re.findall(r'([A-Za-z:]+)="([^"]*)"', attrs))
        if a.get("name", "").endswith("ScheduleOfAssetHeldForInvestmentTableTextBlock"):
            c = ctx.get(a.get("contextRef"))
            blocks.setdefault(c["ent"] if c else "_", text(inner)[:1500])

    plans = {}
    for name, c, v in facts:
        p = plans.setdefault(c["ent"], {"rows": {}, "na": {}, "mt": False})
        if "PlanInterestInMasterTrust" in name and "Excluding" not in name:
            p["mt"] = True
        if name == NET_ASSETS and c["id"] is None and c["clean"] and c["inst"]:
            p["na"][c["inst"]] = v
        if c["id"] and c["clean"] and c["inst"]:
            r = p["rows"].setdefault((c["inst"], c["id"]), {})
            for i, pat in enumerate(VALUE_TAGS):
                if re.search(pat, name) and ("Excluding" in name or "MasterTrust" not in name):
                    if i < r.get("vi", 99):
                        r["v"], r["vi"] = v, i
                    break
            if re.search(SHARE_TAG, name):
                r["sh"] = v

    whole = None
    out = {}
    for ent, p in plans.items():
        insts = sorted({k[0] for k in p["rows"]})
        if not insts and not p["na"]:
            continue
        asof = insts[-1] if insts else max(p["na"])
        rows = [{"d": d, "v": r.get("v"), "sh": r.get("sh")}
                for (i, d), r in p["rows"].items() if i == asof and r.get("v") is not None]
        rows.sort(key=lambda r: -abs(r["v"]))
        tot = sum(abs(r["v"]) for r in rows) or 1.0
        keep = [r for k, r in enumerate(rows) if k < KEEP_TOP or abs(r["v"]) >= KEEP_SHARE * tot]
        keep = [r for r in keep if abs(r["v"]) >= KEEP_SHARE * tot] or keep[:KEEP_TOP]
        rest = rows[len(keep):]
        hdr = blocks.get(ent, "")
        ein = re.search(r"(?:EIN|Employer Identification Number|Identification Number)\s*:?\s*#?\s*(\d{2}-?\d{7})", hdr, re.I)
        pn = re.search(r"(?:Plan (?:No\.?|Number)|PN)\s*:?\s*#?\s*(\d{3})\b", hdr, re.I)
        if (not ein or not pn) and len(plans) == 1:
            whole = whole or text(doc)
            m2 = re.search(r"(?:EIN|Employer Identification Number)[^0-9]{0,20}(\d{2}-?\d{7})[^.]{0,80}?(?:Plan (?:No\.?|Number)|PN)[^0-9]{0,10}(\d{3})\b", whole, re.I)
            if m2:
                ein = ein or m2
                pn = pn or re.match(r"(\d{3})", m2.group(2))
                if ein is m2:
                    ein = re.match(r"(\d{2}-?\d{7})", m2.group(1))
        nm = re.match(r"\s*([A-Z0-9][A-Za-z0-9.,&'()\-/ ]{6,120}?(?:PLAN|Plan))\b", hdr)
        out[ent] = {
            "planName": nm.group(1).strip() if nm else None,
            "ein": ein.group(1).replace("-", "") if ein else None,
            "pn": pn.group(1) if pn else None,
            "asOf": asof,
            "netAssets": p["na"].get(asof),
            "masterTrust": p["mt"],
            "nHoldings": len(rows),
            # holdings over net assets: ~1.0 is a flat schedule; well above 1
            # means subtotal rows are tagged beside their contents (IBM: 1.71)
            "sumRatio": round(sum(r["v"] for r in rows) / p["na"][asof], 4) if p["na"].get(asof) else None,
            "holdingsTotal": round(sum(r["v"] for r in rows), 2),
            "holdings": [{k: (round(x, 4) if isinstance(x, float) else x) for k, x in r.items() if x is not None} for r in keep],
            "rest": {"n": len(rest), "v": round(sum(r["v"] for r in rest), 2)},
        }
    return out

UA = os.environ.get("SEC_USER_AGENT", "").strip()

def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "identity"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(3 * (i + 1))

def primary_doc(cik, acc):
    nod = acc.replace("-", "")
    idx = get(f"https://www.sec.gov/Archives/edgar/data/{cik}/{nod}/{acc}-index.htm").decode("utf-8", "replace")
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", idx, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(cells) >= 4 and re.sub(r"<[^>]+>", "", cells[3]).strip() in ("11-K", "11-K/A"):
            h = re.search(r'href="([^"]+\.htm)"', cells[2])
            if h:
                u = h.group(1)
                u = re.sub(r"^/ix\?doc=", "", u)
                return "https://www.sec.gov" + u if u.startswith("/") else u
    return None

def main():
    args = sys.argv[1:]
    if "--local" in args:
        for f in args[args.index("--local") + 1:]:
            r = parse(open(f, encoding="latin-1").read())
            for ent, p in r.items():
                print(f"{f} {ent}: {p['planName']} ein={p['ein']} pn={p['pn']} asOf={p['asOf']} "
                      f"netAssets={p['netAssets']} ratio={p['sumRatio']} holdings={p['nHoldings']} total={p['holdingsTotal']:,.0f} "
                      f"kept={len(p['holdings'])} rest={p['rest']} masterTrust={p['masterTrust']}")
                for h in p["holdings"][:6]:
                    print("     ", f"{h['v']:>16,.0f}", h.get("sh"), h["d"][:90])
        return
    if not UA:
        sys.exit("SEC_USER_AGENT is not set — the SEC refuses requests without a contact")
    since = args[args.index("--since") + 1] if "--since" in args else "2026-01-01"
    idx = json.load(open("data/sec-11k-index.json"))
    todo = [f for f in idx["filings"] if f["date"] >= since]
    out, errs = [], 0
    for k, f in enumerate(todo):
        acc = f["path"].rsplit("/", 1)[-1].replace(".txt", "")
        try:
            u = primary_doc(f["cik"], acc)
            if not u:
                errs += 1
                continue
            doc = get(u).decode("utf-8", "replace")
            res = parse(doc)
            for ent, p in res.items():
                p.update({"cik": f["cik"], "filer": f["name"], "form": f["form"], "filed": f["date"],
                          "acc": acc, "url": u, "entity": ent})
                out.append(p)
        except Exception as e:
            errs += 1
            print(f"  {acc}: {str(e)[:100]}", file=sys.stderr)
        time.sleep(0.25)
        if k % 50 == 0:
            print(f"  {k}/{len(todo)} filings, {len(out)} plans", file=sys.stderr)
    tagged = sum(1 for p in out if p["nHoldings"] or p["netAssets"])
    print(f"sec_11k_xbrl: {len(todo)} filings since {since}: {len(out)} plan entities, {tagged} with tagged figures, {errs} errors", file=sys.stderr)
    if tagged < 50:
        sys.exit("fewer than 50 plans carried tagged figures — a failed read, refusing to write")
    with open("data/sec-11k-schedules.json", "w") as fh:
        json.dump({"since": since, "plans": out}, fh, separators=(",", ":"))

if __name__ == "__main__":
    main()
