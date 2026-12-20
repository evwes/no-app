# Unresolved funds — 2026-12-20

Of **1,786,224** fund rows wampo publishes, the resolver finds a ticker for
**976,440** and nothing for **809,784**. Those group into
**413,627** distinct name families — one per (filed name, issuer cell, filed type).

| bucket | families | rows | plans reached | readers | $ held | what it means |
|---|---:|---:|---:|---:|---:|---|
| **A — needs your guidance** | **240,095** | 475,537 | **56,158** | **94,822,296** | $1,498,022,957,857 | looks like a registered fund; a ticker probably exists and we cannot find it |
| B — no ticker by nature | 165,960 | 312,323 | 44,405 | 88,765,511 | $2,552,430,728,222 | collective trust, separate account, guaranteed option. A blank is correct — **do not spend time here** |
| C — not a fund | 1,741 | 10,380 | 9,557 | 40,283,642 | $526,406,035,345 | loans, employer stock, aggregates, captions |
| D — a single security | 5,831 | 11,544 | 8,219 | 27,095,365 | $245,004,245,420 | one Treasury, agency or corporate issue in a managed sleeve. No fund ticker exists — **do not spend time here** |

Readers are plan-deduplicated inside a bucket. A plan can appear in several
buckets, so the four do not sum to the universe and are not meant to.

### If this report looks unchanged since last week

That is a real answer, not a stalled one, and these two figures are how you
tell the difference:

- **Store rebuilt:** `2026-12-20T05:30:45.941Z` — **under a day old**
  The pipeline downloads the DOL extracts and rebuilds the plan file every
  run, so a recent stamp means it ran; a stale one means it did not.
- **Universe:** **115,775** plans, unchanged since **2026-12-01**.
  EFAST2 lands as discrete refreshes rather than a continuous feed, so between
  them this count — and every fund row under it — genuinely does not move.

A fresh stamp with an unmoved count is a quiet period. A stale stamp, or a
count that moves while these buckets do not, is a defect worth reporting.
(Trail consulted: 766 merge lines.)

The fee and the page's own type column were read by rendering the top
**2,500** families through the real page code. Below that the family is
listed with its filed type and no fee verdict — small enough that it was not
worth the render, and labelled rather than guessed.

## Worst first: unidentified **and** priced

These publish an expense ratio on a holding we cannot identify. That is the
worst cell on the site — a fee presented as fact on a fund we cannot name — so
they lead the list regardless of size.

| readers | plans | filed name | issuer cell | type shown | fee shown | $ held |
|---:|---:|---|---|---|---:|---:|
| 1,428,999 | 1 | `ANG SM VAL IDX INST` | — | Mutual fund | 0.1 | $356,712,000 |
| 1,155,142 | 405 | `American Funds EuroPacific Growth Fund` | — | Mutual fund | 0.46 | $1,755,466,960 |
| 841,827 | 378 | `CREF Money Market R2` | — | Cash / short-term | 0.2 | $741,376,610 |
| 796,415 | 49 | `Money market fund` | — | Cash / short-term | 0.2 | $48,104,290 |
| 631,277 | 235 | `EuroPacific Growth Fund` | `American Funds` | Mutual fund | 0.46 | $501,393,252 |
| 498,055 | 8 | `Vanguard Short-Term Inflation-Protected Sec. Idx Fund: Inst'l Sh` | — | Mutual fund | 0.1 | $221,395,574 |
| 483,431 | 3 | `MFO LIFEPATH INDEX RETIREMENT FUND F` | — | — | 0.1 | $2,811,835,555 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2030 FUND F` | — | — | 0.09 | $1,690,818,622 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2035 FUND F` | — | — | 0.09 | $1,453,283,807 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2045 FUND F` | — | — | 0.09 | $1,319,457,881 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2040 FUND F` | — | — | 0.09 | $1,269,727,680 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2050 FUND F` | — | — | 0.09 | $1,177,209,133 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2055 FUND F` | — | — | 0.09 | $919,505,857 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2060 FUND F` | — | — | 0.09 | $539,798,041 |
| 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2065 FUN D F` | — | — | 0.09 | $105,189,330 |
| 480,051 | 2 | `MFO EQUITY INDEX FUND F` | — | — | 0.06 | $3,819,159,498 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2050 NL ` | — | Mutual fund | 0.1 | $1,135,354,171 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2055 NL ` | — | Mutual fund | 0.1 | $978,298,825 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2045 NL ` | — | Mutual fund | 0.1 | $915,480,783 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2040 NL ` | — | Mutual fund | 0.1 | $671,692,177 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2060 NL ` | — | Mutual fund | 0.1 | $646,064,498 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX RETIREME` | — | Mutual fund | 0.1 | $585,617,581 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2035 NL ` | — | Mutual fund | 0.1 | $566,934,953 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2030 NL ` | — | Mutual fund | 0.1 | $465,588,663 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2065 NL ` | — | Mutual fund | 0.1 | $346,595,659 |
| 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2070 NL ` | — | Mutual fund | 0.1 | $53,170,818 |
| 468,817 | 1 | `MFO BLACKROCK US DEBT INDEX F` | — | — | 0.03 | $1,469,018,249 |
| 468,817 | 1 | `MFO T. ROWE PRICE CASH RESERVES TRUST-Z` | — | — | 0.2 | $13,087,234 |
| 412,863 | 65 | `DFA EMRG MKT CORE EQ` | — | Mutual fund | 0.3 | $180,415,819 |
| 385,559 | 170 | `CREF S&P 500 Index R2` | — | — | 0.03 | $997,446,902 |

## A — the worklist, by readers affected

| # | readers | plans | filed name | issuer cell | filed type | fee | $ held | example plan |
|---:|---:|---:|---|---|---|---:|---:|---|
| 1 | 1,996,659 | 1 | `Risk Balanced Commodities Strategy Fund` | — | Mutual fund | — | $140,422,564 | Walmart Inc. (710415188|003) |
| 2 | 1,996,659 | 1 | `Benchmark Mortgage Trust` | — | Corporate debt | — | $2,080,796 | Walmart Inc. (710415188|003) |
| 3 | 1,996,659 | 1 | `BX Commercial Mortgage Trust` | — | Corporate debt | — | $1,175,573 | Walmart Inc. (710415188|003) |
| 4 | 1,428,999 | 1 | `ANG SM VAL IDX INST` | — | Mutual fund | 0.1 | $356,712,000 | Amazon.Com Services, L (820544687|001) |
| 5 | 1,370,079 | 873 | `Fidelity Government` | — | Mutual fund | — | $911,978,580 | Whole Foods Market, In (741989366|002) |
| 6 | 1,155,142 | 405 | `American Funds EuroPacific Growth Fund` | — | Mutual fund | 0.46 | $1,755,466,960 | Allegis Group, Inc. (521304931|002) |
| 7 | 971,482 | 14 | `VISA INC COM CL A STK` | — | — | — | $193,818,163 | The Home Depot, Inc. (953261426|001) |
| 8 | 867,090 | 23 | `GE AEROSPACE` | — | — | — | $159,138,138 | The Boeing Co. And Con (910425694|002) |
| 9 | 841,827 | 378 | `CREF Money Market R2` | — | Cash / short-term | 0.2 | $741,376,610 | Beth Israel Lahey Heal (042103881|005) |
| 10 | 796,415 | 49 | `Money market fund` | — | Cash / short-term | 0.2 | $48,104,290 | Paychex Retirement Llc (853275179|001) |
| 11 | 705,963 | 39 | `DODGE & COX INT SK X` | — | Mutual fund | — | $782,675,192 | Providence Health & Se (510216586|010) |
| 12 | 676,274 | 2 | `MFO KROGER US LARGE CAP UNIT S` | — | — | — | $3,268,753,752 | The Kroger Co. (310345740|010) |
| 13 | 676,274 | 2 | `MFO KROGER NON US EQUITY UNIT Y` | — | — | — | $1,153,067,333 | The Kroger Co. (310345740|010) |
| 14 | 676,274 | 2 | `MFO KROGER CORE PLUS UNIT AD` | — | — | — | $998,281,260 | The Kroger Co. (310345740|010) |
| 15 | 676,274 | 2 | `MFO KROGER FIXED INCOME UNIT B` | — | — | — | $941,933,976 | The Kroger Co. (310345740|010) |
| 16 | 676,274 | 2 | `MFO KROGER US LARGE CAP UNIT X` | — | — | — | $930,179,096 | The Kroger Co. (310345740|010) |
| 17 | 676,274 | 2 | `MFO KROGER INT'L DEVELOPED UNIT M` | — | — | — | $827,980,878 | The Kroger Co. (310345740|010) |
| 18 | 676,274 | 2 | `MFO KROGER EMERGING MARKETS UNIT C` | — | — | — | $585,432,109 | The Kroger Co. (310345740|010) |
| 19 | 676,274 | 2 | `MFO US SMID CAP UNIT W` | — | — | — | $497,187,591 | The Kroger Co. (310345740|010) |
| 20 | 676,274 | 2 | `MFO KROGER SMID FUND UNIT AC` | — | — | — | $326,841,974 | The Kroger Co. (310345740|010) |
| 21 | 676,274 | 2 | `MFO KROGER TIP UNIT N` | — | — | — | $271,780,749 | The Kroger Co. (310345740|010) |
| 22 | 676,274 | 2 | `MFO KROGER CORE INFRA UNTI Z` | — | — | — | $190,915,420 | The Kroger Co. (310345740|010) |
| 23 | 676,274 | 2 | `MFO KROGER HIGH YIELD UNIT I` | — | — | — | $151,109,409 | The Kroger Co. (310345740|010) |
| 24 | 631,277 | 235 | `EuroPacific Growth Fund` | `American Funds` | Mutual fund | 0.46 | $501,393,252 | Futureplan Fiduciary S (823719843|334) |
| 25 | 579,847 | 285 | `Vanguard Treasury` | — | Mutual fund | — | $1,418,342,024 | Truist Financial Corpo (560939887|003) |
| 26 | 549,359 | 7 | `INSMED INC COM PAR $.01` | — | — | — | $23,177,602 | The Home Depot, Inc. (953261426|001) |
| 27 | 532,858 | 229 | `CREF Core Bond R2` | — | — | — | $507,976,491 | The Cooper Health Syst (210634462|003) |
| 28 | 528,702 | 457 | `TIAA Traditional Benefit Responsive` | — | — | — | $1,867,825,909 | Wake Forest University (510190238|002) |
| 29 | 506,569 | 238 | `CREF Inflation-Linked Bond R2` | — | — | — | $346,615,019 | Wake Forest University (510190238|002) |
| 30 | 498,055 | 8 | `Vanguard Short-Term Inflation-Protected Sec. Idx Fund: Inst'l Sh` | — | Mutual fund | 0.1 | $221,395,574 | Fedex Corporation (621721435|004) |
| 31 | 496,938 | 241 | `CREF Global Equities R2` | — | — | — | $1,548,814,539 | Wake Forest University (510190238|002) |
| 32 | 484,950 | 238 | `CREF Growth R2` | — | — | — | $2,037,815,028 | Wake Forest University (510190238|002) |
| 33 | 483,630 | 110 | `AMERICAN EUPAC FUND` | — | Mutual fund | — | $725,790,184 | Kelly Services, Inc (381510762|004) |
| 34 | 483,431 | 3 | `MFO LIFEPATH INDEX RETIREMENT FUND F` | — | — | 0.1 | $2,811,835,555 | The Home Depot, Inc. (953261426|001) |
| 35 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2030 FUND F` | — | — | 0.09 | $1,690,818,622 | The Home Depot, Inc. (953261426|001) |
| 36 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2035 FUND F` | — | — | 0.09 | $1,453,283,807 | The Home Depot, Inc. (953261426|001) |
| 37 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2045 FUND F` | — | — | 0.09 | $1,319,457,881 | The Home Depot, Inc. (953261426|001) |
| 38 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2040 FUND F` | — | — | 0.09 | $1,269,727,680 | The Home Depot, Inc. (953261426|001) |
| 39 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2050 FUND F` | — | — | 0.09 | $1,177,209,133 | The Home Depot, Inc. (953261426|001) |
| 40 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2055 FUND F` | — | — | 0.09 | $919,505,857 | The Home Depot, Inc. (953261426|001) |
| 41 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2060 FUND F` | — | — | 0.09 | $539,798,041 | The Home Depot, Inc. (953261426|001) |
| 42 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2065 FUN D F` | — | — | 0.09 | $105,189,330 | The Home Depot, Inc. (953261426|001) |
| 43 | 480,051 | 2 | `MFO EQUITY INDEX FUND F` | — | — | 0.06 | $3,819,159,498 | The Home Depot, Inc. (953261426|001) |
| 44 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2050 NL ` | — | Mutual fund | 0.1 | $1,135,354,171 | Target Corporation (410215170|002) |
| 45 | 473,741 | 1 | `SSGA TARGET CORPORATION COMMON STOCK FUND` | — | Company stock | — | $985,615,987 | Target Corporation (410215170|002) |
| 46 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2055 NL ` | — | Mutual fund | 0.1 | $978,298,825 | Target Corporation (410215170|002) |
| 47 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2045 NL ` | — | Mutual fund | 0.1 | $915,480,783 | Target Corporation (410215170|002) |
| 48 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2040 NL ` | — | Mutual fund | 0.1 | $671,692,177 | Target Corporation (410215170|002) |
| 49 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2060 NL ` | — | Mutual fund | 0.1 | $646,064,498 | Target Corporation (410215170|002) |
| 50 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX RETIREME` | — | Mutual fund | 0.1 | $585,617,581 | Target Corporation (410215170|002) |
| 51 | 473,741 | 1 | `BlackRock Institutional Trust Company, . EM NON LENDABLE FUND F` | — | Mutual fund | — | $569,597,713 | Target Corporation (410215170|002) |
| 52 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2035 NL ` | — | Mutual fund | 0.1 | $566,934,953 | Target Corporation (410215170|002) |
| 53 | 473,741 | 1 | `State Street Bank & Trust Company STATE STR BK + TR CO INVT FDS` | — | Mutual fund | — | $550,338,613 | Target Corporation (410215170|002) |
| 54 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2030 NL ` | — | Mutual fund | 0.1 | $465,588,663 | Target Corporation (410215170|002) |
| 55 | 473,741 | 1 | `STATE STR BK TR CO INVT` | — | Mutual fund | — | $358,173,084 | Target Corporation (410215170|002) |
| 56 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2065 NL ` | — | Mutual fund | 0.1 | $346,595,659 | Target Corporation (410215170|002) |
| 57 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2070 NL ` | — | Mutual fund | 0.1 | $53,170,818 | Target Corporation (410215170|002) |
| 58 | 473,741 | 1 | `SSGA SHORT TERM INVESTMENT FUND` | `Cash & Cash Equivalents 46,384` | Cash / short-term | — | $46,384,959 | Target Corporation (410215170|002) |
| 59 | 469,474 | 2 | `MFO DODGE & COX FDS STOCK FUND X` | — | — | — | $770,316,163 | The Home Depot, Inc. (953261426|001) |
| 60 | 469,339 | 3 | `BlackRock Multi-Asset Income Portfolio; Institutional Shares` | — | Mutual fund | — | $35,923,297 | Fedex Corporation (621721435|004) |
| 61 | 468,817 | 1 | `HOME DEPOT INC COM` | — | — | — | $1,483,803,933 | The Home Depot, Inc. (953261426|001) |
| 62 | 468,817 | 1 | `MFO BLACKROCK US DEBT INDEX F` | — | — | 0.03 | $1,469,018,249 | The Home Depot, Inc. (953261426|001) |
| 63 | 468,817 | 1 | `Other United States - USD &&&CHARLES SCHWAB SDA` | — | — | — | $454,815,768 | The Home Depot, Inc. (953261426|001) |
| 64 | 468,817 | 1 | `Denmark - USD #REORG/ASCENDIS PHARMA MANDATORY EXCHANGE ASCENDIS` | — | — | — | $37,060,259 | The Home Depot, Inc. (953261426|001) |
| 65 | 468,817 | 1 | `MFO T. ROWE PRICE CASH RESERVES TRUST-Z` | — | — | 0.2 | $13,087,234 | The Home Depot, Inc. (953261426|001) |
| 66 | 468,817 | 1 | `United States - USD &&&HD SUPPLY LOAN ASSET` | — | Participant loans — not a menu choice | — | $12,551,395 | The Home Depot, Inc. (953261426|001) |
| 67 | 468,817 | 1 | `MFO RESERVE INVT FDS INC T ROWE PRICE GOVT RESERVE FD` | — | — | — | $10,686,423 | The Home Depot, Inc. (953261426|001) |
| 68 | 468,817 | 1 | `PACKAGING CORP AMER COM ISIN` | — | — | — | $8,742,089 | The Home Depot, Inc. (953261426|001) |
| 69 | 468,817 | 1 | `GENEDX HOLDINGS CORP CL A NEW` | — | — | — | $5,877,411 | The Home Depot, Inc. (953261426|001) |
| 70 | 457,067 | 64 | `Fidelity Investments` | — | Mutual fund | — | $680,061,520 | Commonspirit Health (470617373|002) |
| 71 | 453,657 | 2 | `Self-managed accounts` | — | Brokerage window | — | $822,849,933 | Board Of Trustees Of T (951732075|003) |
| 72 | 451,730 | 1 | `Government Short Term Investment Fund` | — | Cash / short-term | — | $461,857,314 | Board Of Trustees Of T (951732075|003) |
| 73 | 451,730 | 1 | `2025.04030 BOARD OF TRUSTEES OF THE` | — | — | — | $20,396,691 | Board Of Trustees Of T (951732075|003) |
| 74 | 445,899 | 417 | `TIAA Traditional Non Benefit Responsive` | — | — | — | $5,356,720,478 | Wake Forest University (510190238|002) |
| 75 | 441,894 | 13 | `PENDING SETTLEMENT FUND` | — | — | — | $718,584 | Kelly Services, Inc (381510762|004) |
| 76 | 428,861 | 421 | `Securities and investment advisory services are offered through ` | — | Mutual fund | — | $1,848,400 | Wellspan Health (222517863|005) |
| 77 | 423,356 | 50 | `Mid Cap Growth Fund` | — | — | — | $22,347,253 | Express Services, Inc. (840909680|003) |
| 78 | 421,696 | 96 | `CREF Growth` | — | Mutual fund | — | $820,281,498 | The Mount Sinai Hospit (131624096|005) |
| 79 | 413,070 | 177 | `CREF Responsible Balanced R2` | — | — | — | $862,532,213 | Wake Forest University (510190238|002) |
| 80 | 412,863 | 65 | `DFA EMRG MKT CORE EQ` | — | Mutual fund | 0.3 | $180,415,819 | Public Partnerships Ll (043468852|001) |
| 81 | 394,855 | 1 | `Assets Participation interest in HCA Inc. Master Retirement Trus` | — | — | — | $21,406,890,948 | Hca Inc. (752497104|004) |
| 82 | 394,855 | 1 | `Securities lending cash collateral` | — | — | — | $403,015,980 | Hca Inc. (752497104|004) |
| 83 | 389,616 | 13 | `INTERNATIONAL FLAVORS & FRAGRA` | — | — | — | $23,090,281 | Marriott International (522055918|004) |
| 84 | 386,487 | 10 | `FABRINET` | — | — | — | $31,967,514 | Microsoft Corporation (911144442|001) |
| 85 | 385,559 | 170 | `CREF S&P 500 Index R2` | — | — | 0.03 | $997,446,902 | Wake Forest University (510190238|002) |
| 86 | 385,466 | 82 | `CREF Global Equities` | — | Mutual fund | — | $611,832,013 | The Mount Sinai Hospit (131624096|005) |
| 87 | 383,063 | 11 | `Retirement Conservative Fund` | `BOKF, NA` | — | — | $3,279,063 | Express Services, Inc. (840909680|003) |
| 88 | 382,874 | 159 | `American Funds EuroPacific Growth` | — | Mutual fund | 0.46 | $625,332,843 | T-Mobile Usa, Inc. (911983600|001) |
| 89 | 381,443 | 10 | `Retirement 2030 Fund` | `BOKF, NA` | — | — | $26,131,746 | Express Services, Inc. (840909680|003) |
| 90 | 381,443 | 10 | `Retirement 2060 Fund` | `BOKF, NA` | — | — | $17,336,295 | Express Services, Inc. (840909680|003) |
| 91 | 381,443 | 10 | `Retirement 2020 Fund` | `BOKF, NA` | — | — | $9,969,024 | Express Services, Inc. (840909680|003) |
| 92 | 381,443 | 10 | `Retirement 2070 Fund` | `BOKF, NA` | — | — | $1,713,479 | Express Services, Inc. (840909680|003) |
| 93 | 381,138 | 9 | `Retirement 2050 Fund` | `BOKF, NA` | — | — | $34,488,085 | Express Services, Inc. (840909680|003) |
| 94 | 380,659 | 9 | `Retirement 2040 Fund` | `BOKF, NA` | — | — | $35,556,988 | Express Services, Inc. (840909680|003) |
| 95 | 379,925 | 1 | `Vanguard Emerging Markets Index Fund` | — | Mutual fund | 0.1 | $826,086,925 | Cvs Health Corporation (050494040|017) |
| 96 | 376,800 | 1 | `Large Cap Growth Fund` | `Winslow` | — | — | $231,440 | Express Services, Inc. (840909680|003) |
| 97 | 373,834 | 81 | `NATIONAL FINANCIAL SERVICES` | — | — | — | $285,408,927 | Wellstar Health System (581649541|002) |
| 98 | 368,776 | 61 | `C&S REAL ESTATE Z` | — | Mutual fund | — | $31,528,006 | Public Partnerships Ll (043468852|001) |
| 99 | 367,060 | 78 | `CREF Inflation-Linked Bond` | — | Mutual fund | — | $127,448,393 | The Mount Sinai Hospit (131624096|005) |
| 100 | 366,968 | 47 | `CREF Core Bond` | — | Mutual fund | — | $114,780,477 | The Mount Sinai Hospit (131624096|005) |
| 101 | 365,623 | 64 | `J H ENTERPRISE N` | — | Mutual fund | — | $194,080,606 | Public Partnerships Ll (043468852|001) |
| 102 | 363,323 | 427 | `Putnam Large Cap Value R6` | — | Mutual fund | — | $513,242,575 | Yale-New Haven Hospita (060646652|004) |
| 103 | 362,554 | 3 | `UGI CORP NEW` | — | — | — | $5,732,808 | Walgreen Co. (361924025|001) |
| 104 | 360,977 | 378 | `Voya Fixed Account` | — | — | — | $642,573,289 | Novant Health, Inc. (561376950|003) |
| 105 | 358,033 | 50 | `EXTERNAL FUND` | — | — | — | $336,879,837 | Comcast Corporation (270000798|001) |
| 106 | 356,536 | 9 | `GE HEALTHCARE TECHNOLOGIES INC WI` | — | — | — | $30,275,685 | Marriott International (522055918|004) |
| 107 | 355,448 | 24 | `Washington Mutual` | `American Funds` | Mutual fund | 0.26 | $684,010,203 | Adp Totalsource Group, (592452823|001) |
| 108 | 355,330 | 8 | `VANG TOT BD MK IS PL` | — | Mutual fund | 0.04 | $347,540,715 | Providence Health & Se (510216586|010) |
| 109 | 354,820 | 208 | `Dodge & Cox` | — | Mutual fund | — | $1,649,764,629 | Hyatt Corporation (941649123|005) |
| 110 | 351,373 | 109 | `OTHER ASSETS` | `SELF-DIRECT ACCT` | — | — | $2,848,105,784 | Accenture Llp (720542904|102) |
| 111 | 344,916 | 27 | `CREF Money Market R3` | — | Cash / short-term | 0.2 | $278,192,327 | Nyu Langone Hospitals (133971298|005) |
| 112 | 344,592 | 296 | `Janus Henderson Enterprise N` | — | Mutual fund | 0.7 | $382,869,965 | Centene Corporation (391864073|001) |
| 113 | 342,425 | 51 | `FIDELITY FUND` | — | — | — | $572,196,276 | Comcast Corporation (270000798|001) |
| 114 | 339,248 | 1 | `Mid Cap Fund` | `T. Rowe Price` | Mutual fund | — | $205,298,516 | Adp Totalsource Group, (592452823|001) |
| 115 | 339,248 | 1 | `Blackrock Money Market Fund` | — | Cash / short-term | 0.2 | $31,314,708 | Adp Totalsource Group, (592452823|001) |
| 116 | 335,293 | 367 | `TIAA Real Estate` | — | — | — | $665,645,576 | Wake Forest University (510190238|002) |
| 117 | 335,200 | 132 | `Income Fund Institutional Class` | — | Mutual fund | — | $162,025,753 | Google Llc (770493581|001) |
| 118 | 333,879 | 78 | `VICTORY S EST VAL R6` | — | Mutual fund | — | $93,419,254 | Public Partnerships Ll (043468852|001) |
| 119 | 326,660 | 8 | `THE CIGNA GROUP` | — | — | — | $96,713,695 | The Boeing Co. And Con (910425694|002) |
| 120 | 325,635 | 431 | `Voya Gv Mny Mkt F A (Hld Acct)` | — | Mutual fund | — | $18,990,411 | Waste Connections, Inc (680400286|001) |
| 121 | 321,986 | 1 | `Galliard Intermediate Core Fund L` | `Galliard Capital Management, L` | — | 0.35 | $149,293,000 | The Tjx Companies, Inc (042207613|004) |
| 122 | 321,986 | 1 | `Galliard Short Core Fund F` | `Galliard Capital Management, L` | — | 0.35 | $93,811,000 | The Tjx Companies, Inc (042207613|004) |
| 123 | 321,688 | 151 | `CREF Money Market` | — | Cash / short-term | 0.2 | $225,462,603 | Mclaren Health Care Co (382397643|002) |
| 124 | 321,005 | 3 | `Paychex Retirement Services` | — | — | — | $9,825,537 | Trinet Hr Iii, Inc. (481304650|334) |
| 125 | 319,556 | 624 | `Participant's Loan Account` | — | Participant loans — not a menu choice | — | $157,781,576 | Greystar Management Se (363858273|001) |
| 126 | 318,196 | 9 | `CHARTER COMMUNICATIONS INC A` | — | — | — | $33,869,991 | Marriott International (522055918|004) |
| 127 | 317,609 | 153 | `CREF Total Global Stock R2` | — | — | — | $4,427,765,261 | Wake Forest University (510190238|002) |
| 128 | 316,750 | 7 | `Dodge and Cox Income Fund Class X` | — | Mutual fund | — | $97,287,159 | Starbucks Corporation (911325671|001) |
| 129 | 314,360 | 8 | `CIGNA GROUP (THE)` | — | — | — | $36,517,517 | Marriott International (522055918|004) |
| 130 | 313,007 | 6 | `Participant-directed brokerage accounts` | `Vanguard Brokerage Option Fund` | Brokerage window | — | $306,807,012 | Kaiser Foundation Heal (941340523|025) |
| 131 | 310,091 | 247 | `TIAA Traditional Benefit Responsive 2` | — | — | — | $1,053,671,911 | Wake Forest University (510190238|002) |
| 132 | 309,250 | 278 | `TIAA Traditional Non Benefit Responsive 2` | — | — | — | $758,837,343 | Wake Forest University (510190238|002) |
| 133 | 302,272 | 10 | `VAN REAL EST IDX IS` | — | Mutual fund | 0.13 | $75,673,354 | Mayo Clinic (416011702|002) |
| 134 | 301,188 | 1 | `FIDELITY GOV'T PORTFOLIO INST SHARES FUND` | — | — | — | $371,501,604 | Jpmorgan Chase Bank, N (134994650|002) |
| 135 | 301,188 | 1 | `BLCKRCK DEVELOPED REAL` | — | — | — | $245,819,323 | Jpmorgan Chase Bank, N (134994650|002) |
| 136 | 301,188 | 1 | `REPURCHASE AGREEMENT` | — | — | — | $49,500,000 | Jpmorgan Chase Bank, N (134994650|002) |
| 137 | 301,188 | 1 | `PIMCO FDS PAC INVT MGMT OPEN-END FUND` | — | — | — | $19,869,443 | Jpmorgan Chase Bank, N (134994650|002) |
| 138 | 301,188 | 1 | `FLT MONTHLY _` | `VASA TRUST 2021-VASA` | — | — | $1,379,904 | Jpmorgan Chase Bank, N (134994650|002) |
| 139 | 301,188 | 1 | `SEASONED LOANS STRUCTURED TRANSACTION` | — | — | — | $699,844 | Jpmorgan Chase Bank, N (134994650|002) |
| 140 | 301,188 | 1 | `FLT MONTHLY _` | `PRPM 2024-NQM1 TRUST` | — | — | $518,576 | Jpmorgan Chase Bank, N (134994650|002) |
| 141 | 301,188 | 1 | `2019-C49 WELLS FARGO COMMERCIAL MORTGAGE TRUST = 2/15/2053 500,0` | — | — | 0.45 | $468,893 | Jpmorgan Chase Bank, N (134994650|002) |
| 142 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2018` | — | — | $312,264 | Jpmorgan Chase Bank, N (134994650|002) |
| 143 | 301,188 | 1 | `WELLS FARGO COMMERCIAL MORTGAGE TRUST ~— 3/15/2052 300,000 + 4.0` | — | — | 0.45 | $298,436 | Jpmorgan Chase Bank, N (134994650|002) |
| 144 | 301,188 | 1 | `FLT MONTHLY _` | `RALI SERIES 2005-QA13 TRUST` | — | — | $253,183 | Jpmorgan Chase Bank, N (134994650|002) |
| 145 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $219,696 | Jpmorgan Chase Bank, N (134994650|002) |
| 146 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $216,583 | Jpmorgan Chase Bank, N (134994650|002) |
| 147 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2017` | — | — | $198,042 | Jpmorgan Chase Bank, N (134994650|002) |
| 148 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $144,714 | Jpmorgan Chase Bank, N (134994650|002) |
| 149 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $135,364 | Jpmorgan Chase Bank, N (134994650|002) |
| 150 | 301,188 | 1 | `EX15/DEC/2031 278,000,000 ols _` | `OVERNIGHT INDEX SWAP.` | — | — | $108,453 | Jpmorgan Chase Bank, N (134994650|002) |

## What would help most

For any row above, the single most useful thing is **the ticker, or "no ticker
exists"** — a confirmed no is worth as much as a yes, because it lets the page
stop looking and say so.

Second most useful is **the full product name**, because most of these are a
filer's abbreviation of a real fund, and the full name is what lets the resolver
find it for every other plan that files the same abbreviation. One answer
usually fixes a whole family at once — the `plans` column is how many.

A fee or a return is only ever recorded with a source and an as-of date. If you
give a cost, the page needs where it came from, not just the number.

Edit `docs/unresolved-funds.csv` in place — it has `your_answer_ticker`,
`your_answer_full_name`, `no_ticker_exists` and `notes` columns — or reply with
the rows you know.
