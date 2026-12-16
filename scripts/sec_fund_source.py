#!/usr/bin/env python3
"""wampo -- SEC-FIRST FUND FIGURES (owner directive 2026-12-16).

For every registered fund share class the SEC ticker file maps to a ticker,
collect from the SEC's own bulk data sets:

  * expense ratio  -- the prospectus fee table (Mutual Fund Prospectus
    Risk/Return Summary data sets, tags NetExpensesOverAssets /
    ExpensesOverAssets), newest filing per class, dated by the filing;
  * returns        -- Form N-PORT public data sets, MONTHLY_TOTAL_RETURN
    (three monthly total returns per report, ending on the report date),
    assembled into a monthly series and compounded into a calendar-year-to-date
    and a trailing-12-month figure THROUGH THE LAST MONTH-END THE SEC HAS
    PUBLISHED -- never extrapolated, never filled from another source;
  * a link for each figure to the EDGAR filing it came from, and the class's
    own EDGAR page for "full details".

N-CSR carries each class's ACTUAL expense ratio in iXBRL but the SEC publishes
no bulk data set for it, so it is not read here; the prospectus figure is the
SEC's standard published expense ratio.

READS ONLY THE TABLES IT NEEDS. The N-PORT quarterly zip is ~460 MB; the zip
central directory is read with HTTP range requests and only the two small
tables are inflated, so a run moves a few MB. Run it from GitHub Actions: the
SEC rate-limits shared egress IPs, and this script identifies itself with a
User-Agent naming the project, as the SEC asks.

Writes data/sec-fund-data.json. It does NOT write fund-facts.json; promoting a
figure there is a separate, gated step.
"""
import io, json, re, sys, time, zipfile, urllib.request, datetime, os

UA = {"User-Agent": os.environ.get("SEC_USER_AGENT", "wampo-research (github.com/evwes/no-app)")}
OUT = os.environ.get("SEC_FUND_OUT", "data/sec-fund-data.json")
BASE = "https://www.sec.gov"
NPORT_PAGE = BASE + "/data-research/sec-markets-data/form-n-port-data-sets"
RR_PAGE = BASE + "/data-research/sec-markets-data/mutual-fund-prospectus-riskreturn-summary-data-sets"
TICKERS = BASE + "/files/company_tickers_mf.json"


def get(url, headers=None, tries=4):
    h = dict(UA)
    h.update(headers or {})
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=120).read()
        except Exception as e:  # rate limit / transient: back off, then give up loudly
            if i == tries - 1:
                raise RuntimeError(f"GET {url} failed: {e}")
            time.sleep(2 * (i + 1))


class RangeFile(io.RawIOBase):
    """A seekable view of a remote file, fetched by HTTP Range."""

    def __init__(self, url):
        self.url, self.pos, self.reqs = url, 0, 0
        r = urllib.request.urlopen(urllib.request.Request(url, method="HEAD", headers=UA), timeout=60)
        self.size = int(r.headers["Content-Length"])

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else (self.pos + off if whence == 1 else self.size + off)
        return self.pos

    def read(self, n=-1):
        if n is None or n < 0:
            n = self.size - self.pos
        if n <= 0 or self.pos >= self.size:
            return b""
        end = min(self.size, self.pos + n) - 1
        d = get(self.url, {"Range": f"bytes={self.pos}-{end}"})
        self.reqs += 1
        self.pos += len(d)
        return d

    def readinto(self, b):
        d = self.read(len(b))
        b[: len(d)] = d
        return len(d)


def zip_tables(url, names):
    """{name: list-of-dict rows} for the named TSV members of a remote zip."""
    z = zipfile.ZipFile(io.BufferedReader(RangeFile(url), buffer_size=1 << 20))
    have = {i.filename for i in z.infolist()}
    out = {}
    for n in names:
        if n not in have:
            raise RuntimeError(f"{url}: member {n} missing (has {sorted(have)[:8]}...)")
        with z.open(n) as m:
            t = io.TextIOWrapper(m, encoding="utf-8", errors="replace")
            hdr = t.readline().rstrip("\n").split("\t")
            out[n] = [dict(zip(hdr, line.rstrip("\n").split("\t"))) for line in t]
    return out


def links(page, pat):
    html = get(page).decode("utf-8", "replace")
    return [BASE + h for h in re.findall(r'href="(/files/[^"]*' + pat + r')"', html)]


def dt(s):
    """SEC dates arrive as 31-JUL-2026 (N-PORT) or 20261125 (RR)."""
    s = (s or "").strip()
    for f in ("%d-%b-%Y", "%Y%m%d", "%Y-%m-%d"):
        try:
            return datetime.datetime.strptime(s.title() if "-" in s and f == "%d-%b-%Y" else s, f).date()
        except ValueError:
            pass
    return None


def month_end(y, m):
    nxt = datetime.date(y + (m == 12), m % 12 + 1, 1)
    return nxt - datetime.timedelta(days=1)


def acc_url(cik, adsh):
    return f"{BASE}/Archives/edgar/data/{int(cik)}/{adsh.replace('-', '')}/{adsh}-index.htm"


def class_url(class_id):
    return f"{BASE}/cgi-bin/browse-edgar?action=getcompany&CIK={class_id}&type=&dateb=&owner=include&count=40"


def main():
    t0 = time.time()
    tk = json.loads(get(TICKERS))
    f = tk["fields"]
    classes = {}
    for r in tk["data"]:
        d = dict(zip(f, r))
        if d.get("classId") and d.get("symbol"):
            classes[d["classId"]] = {"ticker": d["symbol"].upper(), "seriesId": d.get("seriesId"), "cik": d.get("cik")}
    print(f"ticker file: {len(classes):,} classes with a ticker", file=sys.stderr)

    # ---- expense ratios: prospectus risk/return data sets, newest per class ----
    rr = links(RR_PAGE, r"_rr1\.zip")
    rr = rr[:6]  # newest first on the page: ~12 months of filings (monthly + quarterly files)
    fees = {}
    for url in rr:
        t = zip_tables(url, ["sub.tsv", "num.tsv"])
        sub = {s["adsh"]: s for s in t["sub.tsv"]}
        for n in t["num.tsv"]:
            if n.get("tag") not in ("NetExpensesOverAssets", "ExpensesOverAssets", "FeeWaiverOrReimbursementOverAssets"):
                continue
            c = n.get("class")
            if not c or c not in classes:
                continue
            s = sub.get(n["adsh"], {})
            filed = dt(s.get("filed"))
            try:
                v = float(n["value"])
            except (TypeError, ValueError):
                continue
            pct = round(v * 100, 4) if v < 1 else round(v, 4)  # pure ratio -> percent
            rec = fees.setdefault(c, {})
            prev = rec.get("filed")
            if prev and filed and filed.isoformat() < prev:
                continue
            if prev and filed and filed.isoformat() > prev:
                rec.clear()
            if n["tag"] == "FeeWaiverOrReimbursementOverAssets":
                rec["filed"] = filed.isoformat() if filed else rec.get("filed")
                if abs(v) > 0:
                    rec["waiver"] = True
                continue
            key = "net" if n["tag"] == "NetExpensesOverAssets" else "gross"
            rec[key] = pct
            # THE BULK DATA SET ROUNDS TO FOUR DECIMALS OF THE RATIO (0.01 point).
            # FXAIX is filed at dcml 6 as 0.000150 and stored as 0.0001, which
            # reads 0.01% for a 0.015% fund. A value is EXACT only where the
            # filer's own precision fits in what the data set keeps.
            try:
                exact = int(n.get("dcml") or 99) <= 4
            except ValueError:
                exact = False
            rec[key + "Exact"] = exact
            rec["filed"] = filed.isoformat() if filed else None
            rec["asOf"] = (dt(s.get("effdate")) or filed).isoformat() if (s.get("effdate") or filed) else None
            rec["form"] = s.get("form")
            rec["url"] = acc_url(s.get("cik") or classes[c]["cik"], n["adsh"])
        print(f"  {url.rsplit('/', 1)[-1]}: {len(fees):,} classes with a fee so far", file=sys.stderr)

    # ---- returns: N-PORT monthly total returns, the newest four quarters ----
    npz = links(NPORT_PAGE, r"_nport\.zip")[:4]
    months = {}  # class -> {YYYY-MM: (ret, accession, filed)}
    for url in npz:
        t = zip_tables(url, ["SUBMISSION.tsv", "MONTHLY_TOTAL_RETURN.tsv"])
        sub = {s["ACCESSION_NUMBER"]: s for s in t["SUBMISSION.tsv"]}
        for r in t["MONTHLY_TOTAL_RETURN.tsv"]:
            c = r.get("CLASS_ID")
            if c not in classes:
                continue
            s = sub.get(r["ACCESSION_NUMBER"])
            rd = dt(s.get("REPORT_DATE")) if s else None
            if not rd:
                continue
            for k, back in (("MONTHLY_TOTAL_RETURN1", 2), ("MONTHLY_TOTAL_RETURN2", 1), ("MONTHLY_TOTAL_RETURN3", 0)):
                try:
                    v = float(r[k])
                except (TypeError, ValueError, KeyError):
                    continue
                y, m = rd.year, rd.month - back
                while m <= 0:
                    m += 12
                    y -= 1
                ym = f"{y:04d}-{m:02d}"
                filed = (dt(s.get("FILING_DATE")) or rd).isoformat()
                old = months.setdefault(c, {}).get(ym)
                if old is None or filed > old[2]:  # an amendment supersedes
                    months[c][ym] = (v, r["ACCESSION_NUMBER"], filed)
        print(f"  {url.rsplit('/', 1)[-1]}: {len(months):,} classes with returns so far", file=sys.stderr)

    out = {}
    for c, meta in classes.items():
        e = {"classId": c, "seriesId": meta["seriesId"], "cik": meta["cik"], "classUrl": class_url(c)}
        fe = fees.get(c)
        if fe and fe.get("net", fe.get("gross")) is not None:
            # A WAIVER TAGGED WITHOUT A NET LINE: the gross figure is not what the
            # fund charges (JIDVX read 1.42% gross against 0.73% published), and
            # subtracting the waiver here would be a derived fee. Refused.
            if "net" in fe or not fe.get("waiver"):
                use = "net" if "net" in fe else "gross"
                e["fee"] = {"net": fe[use], "gross": fe.get("gross"), "exact": bool(fe.get(use + "Exact")),
                            "asOf": fe["asOf"], "filed": fe["filed"], "form": fe["form"], "url": fe["url"]}
        ms = months.get(c)
        if ms:
            last = max(ms)
            y, m = int(last[:4]), int(last[5:])
            ytd_keys = [f"{y:04d}-{i:02d}" for i in range(1, m + 1)]
            r1_keys = []
            yy, mm = y, m
            for _ in range(12):
                r1_keys.append(f"{yy:04d}-{mm:02d}")
                mm -= 1
                if mm == 0:
                    mm, yy = 12, yy - 1
            ret = {"through": month_end(y, m).isoformat(), "url": acc_url(meta["cik"], ms[last][1]),
                   "filed": ms[last][2], "months": {k: ms[k][0] for k in sorted(ms)}}
            if all(k in ms for k in ytd_keys):  # a gap leaves the figure OUT, never estimated
                p = 1.0
                for k in ytd_keys:
                    p *= 1 + ms[k][0] / 100
                ret["ytd"] = round((p - 1) * 100, 2)
            if all(k in ms for k in r1_keys):
                p = 1.0
                for k in r1_keys:
                    p *= 1 + ms[k][0] / 100
                ret["r1y"] = round((p - 1) * 100, 2)
            e["ret"] = ret
        if "fee" in e or "ret" in e:
            out[meta["ticker"]] = e

    doc = {"generated": datetime.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
           "sources": {"prospectus": rr, "nport": npz, "tickers": TICKERS},
           "count": len(out), "tickers": dict(sorted(out.items()))}
    os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)
    with open(OUT, "w") as fh:
        json.dump(doc, fh, separators=(",", ":"))
    nf = sum(1 for v in out.values() if "fee" in v)
    nr = sum(1 for v in out.values() if "ret" in v)
    ny = sum(1 for v in out.values() if "ret" in v and "ytd" in v["ret"])
    print(f"sec_fund_source: {len(out):,} tickers -- fee {nf:,}, returns {nr:,} (YTD {ny:,}) in {time.time() - t0:.0f}s -> {OUT}", file=sys.stderr)
    if nf < 1000 or nr < 1000:  # a clean small number reports on the query, not on the SEC
        raise SystemExit(f"sec_fund_source: implausibly few figures (fee {nf}, returns {nr}) -- refusing to call this a result")


if __name__ == "__main__":
    main()
