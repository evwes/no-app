# Unresolved funds — 2026-12-06

Of **1,781,545** fund rows wampo publishes, the resolver finds a ticker for
**824,937** and nothing for **956,608**. Those group into
**451,634** distinct name families — one per (filed name, issuer cell, filed type).

| bucket | families | rows | plans reached | readers | $ held | what it means |
|---|---:|---:|---:|---:|---:|---|
| **A — needs your guidance** | **277,702** | 621,439 | **57,228** | **96,554,013** | $1,787,676,849,672 | looks like a registered fund; a ticker probably exists and we cannot find it |
| B — no ticker by nature | 166,054 | 312,505 | 44,518 | 88,821,584 | $2,547,435,147,553 | collective trust, separate account, guaranteed option. A blank is correct — **do not spend time here** |
| C — not a fund | 1,882 | 10,795 | 9,897 | 40,504,545 | $538,279,427,199 | loans, employer stock, aggregates, captions |
| D — a single security | 5,996 | 11,869 | 8,433 | 27,327,520 | $245,367,822,247 | one Treasury, agency or corporate issue in a managed sleeve. No fund ticker exists — **do not spend time here** |

Readers are plan-deduplicated inside a bucket. A plan can appear in several
buckets, so the four do not sum to the universe and are not meant to.

### If this report looks unchanged since last week

That is a real answer, not a stalled one, and these two figures are how you
tell the difference:

- **Store rebuilt:** `2026-12-06T09:01:57.786Z` — **under a day old**
  The pipeline downloads the DOL extracts and rebuilds the plan file every
  run, so a recent stamp means it ran; a stale one means it did not.
- **Universe:** **115,775** plans, unchanged since **2026-12-01**.
  EFAST2 lands as discrete refreshes rather than a continuous feed, so between
  them this count — and every fund row under it — genuinely does not move.

A fresh stamp with an unmoved count is a quiet period. A stale stamp, or a
count that moves while these buckets do not, is a defect worth reporting.
(Trail consulted: 721 merge lines.)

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
| 1,154,548 | 404 | `American Funds EuroPacific Growth Fund` | — | Mutual fund | 0.46 | $1,755,280,125 |
| 831,253 | 367 | `CREF Money Market R2` | — | Cash / short-term | 0.2 | $726,424,500 |
| 796,415 | 49 | `Money market fund` | — | Cash / short-term | 0.2 | $48,104,290 |
| 631,277 | 235 | `EuroPacific Growth Fund` | `American Funds` | Mutual fund | 0.46 | $501,393,252 |
| 627,867 | 233 | `FID EXTD MKT IDX` | — | Mutual fund | 0.1 | $1,761,826,284 |
| 498,055 | 8 | `Vanguard Short-Term Inflation-Protected Sec. Idx Fund: Inst'l Sh` | — | Mutual fund | 0.1 | $221,395,574 |
| 487,738 | 650 | `American Funds New World Fund` | — | Mutual fund | 0.57 | $404,532,501 |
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
| 468,972 | 476 | `PIMCO Income Fund` | — | Mutual fund | 0.51 | $519,539,275 |
| 468,817 | 1 | `MFO BLACKROCK US DEBT INDEX F` | — | — | 0.03 | $1,469,018,249 |

## A — the worklist, by readers affected

| # | readers | plans | filed name | issuer cell | filed type | fee | $ held | example plan |
|---:|---:|---:|---|---|---|---:|---:|---|
| 1 | 1,996,659 | 1 | `Risk Balanced Commodities Strategy Fund` | — | Mutual fund | — | $140,422,564 | Walmart Inc. (710415188|003) |
| 2 | 1,996,659 | 1 | `Benchmark Mortgage Trust` | — | Corporate debt | — | $2,080,796 | Walmart Inc. (710415188|003) |
| 3 | 1,996,659 | 1 | `BX Commercial Mortgage Trust` | — | Corporate debt | — | $1,175,573 | Walmart Inc. (710415188|003) |
| 4 | 1,428,999 | 1 | `ANG SM VAL IDX INST` | — | Mutual fund | 0.1 | $356,712,000 | Amazon.Com Services, L (820544687|001) |
| 5 | 1,370,079 | 873 | `Fidelity Government` | — | Mutual fund | — | $911,978,580 | Whole Foods Market, In (741989366|002) |
| 6 | 1,154,548 | 404 | `American Funds EuroPacific Growth Fund` | — | Mutual fund | 0.46 | $1,755,280,125 | Allegis Group, Inc. (521304931|002) |
| 7 | 971,482 | 14 | `VISA INC COM CL A STK` | — | — | — | $193,818,163 | The Home Depot, Inc. (953261426|001) |
| 8 | 867,090 | 23 | `GE AEROSPACE` | — | — | — | $159,138,138 | The Boeing Co. And Con (910425694|002) |
| 9 | 831,253 | 367 | `CREF Money Market R2` | — | Cash / short-term | 0.2 | $726,424,500 | Beth Israel Lahey Heal (042103881|005) |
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
| 25 | 627,867 | 233 | `FID EXTD MKT IDX` | — | Mutual fund | 0.1 | $1,761,826,284 | Mayo Clinic (416011702|002) |
| 26 | 579,847 | 285 | `Vanguard Treasury` | — | Mutual fund | — | $1,418,342,024 | Truist Financial Corpo (560939887|003) |
| 27 | 549,359 | 7 | `INSMED INC COM PAR $.01` | — | — | — | $23,177,602 | The Home Depot, Inc. (953261426|001) |
| 28 | 528,120 | 456 | `TIAA Traditional Benefit Responsive` | — | — | — | $1,861,616,073 | Wake Forest University (510190238|002) |
| 29 | 521,445 | 219 | `CREF Core Bond R2` | — | — | — | $488,188,225 | The Cooper Health Syst (210634462|003) |
| 30 | 498,055 | 8 | `Vanguard Short-Term Inflation-Protected Sec. Idx Fund: Inst'l Sh` | — | Mutual fund | 0.1 | $221,395,574 | Fedex Corporation (621721435|004) |
| 31 | 496,577 | 228 | `CREF Inflation-Linked Bond R2` | — | — | — | $337,723,787 | Wake Forest University (510190238|002) |
| 32 | 488,582 | 232 | `CREF Global Equities R2` | — | — | — | $1,502,261,851 | Wake Forest University (510190238|002) |
| 33 | 487,738 | 650 | `American Funds New World Fund` | — | Mutual fund | 0.57 | $404,532,501 | Sephora Usa Inc. (943322407|001) |
| 34 | 483,630 | 110 | `AMERICAN EUPAC FUND` | — | Mutual fund | — | $725,790,184 | Kelly Services, Inc (381510762|004) |
| 35 | 483,431 | 3 | `MFO LIFEPATH INDEX RETIREMENT FUND F` | — | — | 0.1 | $2,811,835,555 | The Home Depot, Inc. (953261426|001) |
| 36 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2030 FUND F` | — | — | 0.09 | $1,690,818,622 | The Home Depot, Inc. (953261426|001) |
| 37 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2035 FUND F` | — | — | 0.09 | $1,453,283,807 | The Home Depot, Inc. (953261426|001) |
| 38 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2045 FUND F` | — | — | 0.09 | $1,319,457,881 | The Home Depot, Inc. (953261426|001) |
| 39 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2040 FUND F` | — | — | 0.09 | $1,269,727,680 | The Home Depot, Inc. (953261426|001) |
| 40 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2050 FUND F` | — | — | 0.09 | $1,177,209,133 | The Home Depot, Inc. (953261426|001) |
| 41 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2055 FUND F` | — | — | 0.09 | $919,505,857 | The Home Depot, Inc. (953261426|001) |
| 42 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2060 FUND F` | — | — | 0.09 | $539,798,041 | The Home Depot, Inc. (953261426|001) |
| 43 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2065 FUN D F` | — | — | 0.09 | $105,189,330 | The Home Depot, Inc. (953261426|001) |
| 44 | 480,051 | 2 | `MFO EQUITY INDEX FUND F` | — | — | 0.06 | $3,819,159,498 | The Home Depot, Inc. (953261426|001) |
| 45 | 475,791 | 228 | `CREF Growth R2` | — | — | — | $1,977,608,612 | Wake Forest University (510190238|002) |
| 46 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2050 NL ` | — | Mutual fund | 0.1 | $1,135,354,171 | Target Corporation (410215170|002) |
| 47 | 473,741 | 1 | `SSGA TARGET CORPORATION COMMON STOCK FUND` | — | Company stock | — | $985,615,987 | Target Corporation (410215170|002) |
| 48 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2055 NL ` | — | Mutual fund | 0.1 | $978,298,825 | Target Corporation (410215170|002) |
| 49 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2045 NL ` | — | Mutual fund | 0.1 | $915,480,783 | Target Corporation (410215170|002) |
| 50 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2040 NL ` | — | Mutual fund | 0.1 | $671,692,177 | Target Corporation (410215170|002) |
| 51 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2060 NL ` | — | Mutual fund | 0.1 | $646,064,498 | Target Corporation (410215170|002) |
| 52 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX RETIREME` | — | Mutual fund | 0.1 | $585,617,581 | Target Corporation (410215170|002) |
| 53 | 473,741 | 1 | `BlackRock Institutional Trust Company, . EM NON LENDABLE FUND F` | — | Mutual fund | — | $569,597,713 | Target Corporation (410215170|002) |
| 54 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2035 NL ` | — | Mutual fund | 0.1 | $566,934,953 | Target Corporation (410215170|002) |
| 55 | 473,741 | 1 | `State Street Bank & Trust Company STATE STR BK + TR CO INVT FDS` | — | Mutual fund | — | $550,338,613 | Target Corporation (410215170|002) |
| 56 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2030 NL ` | — | Mutual fund | 0.1 | $465,588,663 | Target Corporation (410215170|002) |
| 57 | 473,741 | 1 | `STATE STR BK TR CO INVT` | — | Mutual fund | — | $358,173,084 | Target Corporation (410215170|002) |
| 58 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2065 NL ` | — | Mutual fund | 0.1 | $346,595,659 | Target Corporation (410215170|002) |
| 59 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2070 NL ` | — | Mutual fund | 0.1 | $53,170,818 | Target Corporation (410215170|002) |
| 60 | 473,741 | 1 | `SSGA SHORT TERM INVESTMENT FUND` | `Cash & Cash Equivalents 46,384` | Cash / short-term | — | $46,384,959 | Target Corporation (410215170|002) |
| 61 | 469,474 | 2 | `MFO DODGE & COX FDS STOCK FUND X` | — | — | — | $770,316,163 | The Home Depot, Inc. (953261426|001) |
| 62 | 469,339 | 3 | `BlackRock Multi-Asset Income Portfolio; Institutional Shares` | — | Mutual fund | — | $35,923,297 | Fedex Corporation (621721435|004) |
| 63 | 468,972 | 476 | `PIMCO Income Fund` | — | Mutual fund | 0.51 | $519,539,275 | Unifi Aviation, Llc (582198841|001) |
| 64 | 468,817 | 1 | `HOME DEPOT INC COM` | — | — | — | $1,483,803,933 | The Home Depot, Inc. (953261426|001) |
| 65 | 468,817 | 1 | `MFO BLACKROCK US DEBT INDEX F` | — | — | 0.03 | $1,469,018,249 | The Home Depot, Inc. (953261426|001) |
| 66 | 468,817 | 1 | `Other United States - USD &&&CHARLES SCHWAB SDA` | — | — | — | $454,815,768 | The Home Depot, Inc. (953261426|001) |
| 67 | 468,817 | 1 | `Denmark - USD #REORG/ASCENDIS PHARMA MANDATORY EXCHANGE ASCENDIS` | — | — | — | $37,060,259 | The Home Depot, Inc. (953261426|001) |
| 68 | 468,817 | 1 | `MFO T. ROWE PRICE CASH RESERVES TRUST-Z` | — | — | 0.2 | $13,087,234 | The Home Depot, Inc. (953261426|001) |
| 69 | 468,817 | 1 | `United States - USD &&&HD SUPPLY LOAN ASSET` | — | Participant loans — not a menu choice | — | $12,551,395 | The Home Depot, Inc. (953261426|001) |
| 70 | 468,817 | 1 | `MFO RESERVE INVT FDS INC T ROWE PRICE GOVT RESERVE FD` | — | — | — | $10,686,423 | The Home Depot, Inc. (953261426|001) |
| 71 | 468,817 | 1 | `PACKAGING CORP AMER COM ISIN` | — | — | — | $8,742,089 | The Home Depot, Inc. (953261426|001) |
| 72 | 468,817 | 1 | `GENEDX HOLDINGS CORP CL A NEW` | — | — | — | $5,877,411 | The Home Depot, Inc. (953261426|001) |
| 73 | 464,473 | 430 | `Vanguard Growth Index Fund` | — | Mutual fund | 0.05 | $3,303,718,409 | Cognizant Technology S (133924155|001) |
| 74 | 457,067 | 64 | `Fidelity Investments` | — | Mutual fund | — | $680,061,520 | Commonspirit Health (470617373|002) |
| 75 | 453,657 | 2 | `Self-managed accounts` | — | Brokerage window | — | $822,849,933 | Board Of Trustees Of T (951732075|003) |
| 76 | 451,730 | 1 | `Government Short Term Investment Fund` | — | Cash / short-term | — | $461,857,314 | Board Of Trustees Of T (951732075|003) |
| 77 | 451,730 | 1 | `2025.04030 BOARD OF TRUSTEES OF THE` | — | — | — | $20,396,691 | Board Of Trustees Of T (951732075|003) |
| 78 | 448,082 | 255 | `Vanguard International Growth Fund` | — | Mutual fund | 0.26 | $744,688,535 | Ernst & Young U.S. Llp (346565596|112) |
| 79 | 445,899 | 417 | `TIAA Traditional Non Benefit Responsive` | — | — | — | $5,356,720,478 | Wake Forest University (510190238|002) |
| 80 | 441,894 | 13 | `PENDING SETTLEMENT FUND` | — | — | — | $718,584 | Kelly Services, Inc (381510762|004) |
| 81 | 428,861 | 421 | `Securities and investment advisory services are offered through ` | — | Mutual fund | — | $1,848,400 | Wellspan Health (222517863|005) |
| 82 | 423,356 | 50 | `Mid Cap Growth Fund` | — | — | — | $22,347,253 | Express Services, Inc. (840909680|003) |
| 83 | 421,696 | 96 | `CREF Growth` | — | Mutual fund | — | $820,281,498 | The Mount Sinai Hospit (131624096|005) |
| 84 | 418,788 | 221 | `Vanguard Inflation-Protected Securities Fund` | — | Mutual fund | — | $414,674,863 | Indiana University Hea (351955872|005) |
| 85 | 412,863 | 65 | `DFA EMRG MKT CORE EQ` | — | Mutual fund | 0.3 | $180,415,819 | Public Partnerships Ll (043468852|001) |
| 86 | 408,733 | 363 | `JPMorgan Large Cap Growth Fund` | — | Mutual fund | 0.44 | $1,794,311,722 | Hcl America Inc (770205035|001) |
| 87 | 406,493 | 170 | `CREF Responsible Balanced R2` | — | — | — | $837,896,894 | Wake Forest University (510190238|002) |
| 88 | 402,959 | 107 | `Victory Sycamore Established Value` | — | Mutual fund | 0.55 | $276,586,848 | Upmc (251423657|335) |
| 89 | 394,855 | 1 | `Assets Participation interest in HCA Inc. Master Retirement Trus` | — | — | — | $21,406,890,948 | Hca Inc. (752497104|004) |
| 90 | 394,855 | 1 | `Securities lending cash collateral` | — | — | — | $403,015,980 | Hca Inc. (752497104|004) |
| 91 | 391,070 | 19 | `Short-Term Bond Index Fund` | `Vanguard` | — | 0.06 | $16,447,062 | Express Services, Inc. (840909680|003) |
| 92 | 390,494 | 286 | `Vanguard Equity Income Fund` | — | Mutual fund | 0.17 | $1,328,341,353 | Rocket Limited Partner (320628590|005) |
| 93 | 389,616 | 13 | `INTERNATIONAL FLAVORS & FRAGRA` | — | — | — | $23,090,281 | Marriott International (522055918|004) |
| 94 | 386,487 | 10 | `FABRINET` | — | — | — | $31,967,514 | Microsoft Corporation (911144442|001) |
| 95 | 385,466 | 82 | `CREF Global Equities` | — | Mutual fund | — | $611,832,013 | The Mount Sinai Hospit (131624096|005) |
| 96 | 383,063 | 11 | `Retirement Conservative Fund` | `BOKF, NA` | — | — | $3,279,063 | Express Services, Inc. (840909680|003) |
| 97 | 382,874 | 159 | `American Funds EuroPacific Growth` | — | Mutual fund | 0.46 | $625,332,843 | T-Mobile Usa, Inc. (911983600|001) |
| 98 | 381,443 | 10 | `Retirement 2030 Fund` | `BOKF, NA` | — | — | $26,131,746 | Express Services, Inc. (840909680|003) |
| 99 | 381,443 | 10 | `Retirement 2060 Fund` | `BOKF, NA` | — | — | $17,336,295 | Express Services, Inc. (840909680|003) |
| 100 | 381,443 | 10 | `Retirement 2020 Fund` | `BOKF, NA` | — | — | $9,969,024 | Express Services, Inc. (840909680|003) |
| 101 | 381,443 | 10 | `Retirement 2070 Fund` | `BOKF, NA` | — | — | $1,713,479 | Express Services, Inc. (840909680|003) |
| 102 | 381,138 | 9 | `Retirement 2050 Fund` | `BOKF, NA` | — | — | $34,488,085 | Express Services, Inc. (840909680|003) |
| 103 | 380,918 | 6 | `Genesis Fund` | `Neuberger Berman` | — | — | $3,243,825 | Express Services, Inc. (840909680|003) |
| 104 | 380,801 | 22 | `New World Fund Inc` | `American Funds` | Mutual fund | 0.57 | $24,142,978 | Futureplan Fiduciary S (823719843|334) |
| 105 | 380,659 | 9 | `Retirement 2040 Fund` | `BOKF, NA` | — | — | $35,556,988 | Express Services, Inc. (840909680|003) |
| 106 | 379,925 | 1 | `Vanguard Emerging Markets Index Fund` | — | Mutual fund | 0.1 | $826,086,925 | Cvs Health Corporation (050494040|017) |
| 107 | 379,925 | 1 | `Vanguard FTSE Social Index Fund` | `Socially Responsible Fund` | Mutual fund | 0.12 | $224,853,465 | Cvs Health Corporation (050494040|017) |
| 108 | 379,925 | 1 | `Vanguard Inflation-Protected Securities Fund` | `Inflation-Protected Bond Fund` | Mutual fund | — | $120,289,057 | Cvs Health Corporation (050494040|017) |
| 109 | 378,289 | 163 | `CREF S&P 500 Index R2` | — | — | 0.03 | $964,776,972 | Wake Forest University (510190238|002) |
| 110 | 376,800 | 1 | `Large Cap Growth Fund` | `Winslow` | — | — | $231,440 | Express Services, Inc. (840909680|003) |
| 111 | 375,398 | 27 | `Capital World Bond Fund` | `American Funds` | Mutual fund | — | $5,904,737 | Futureplan Fiduciary S (823719843|334) |
| 112 | 373,834 | 81 | `NATIONAL FINANCIAL SERVICES` | — | — | — | $285,408,927 | Wellstar Health System (581649541|002) |
| 113 | 370,546 | 54 | `Balanced Index Fund` | `Vanguard` | Mutual fund | 0.1 | $555,257,313 | Adp Totalsource Group, (592452823|001) |
| 114 | 370,476 | 404 | `American Funds New Perspective Fund` | — | Mutual fund | 0.4 | $598,561,476 | Molina Healthcare, Inc (134204626|001) |
| 115 | 368,776 | 61 | `C&S REAL ESTATE Z` | — | Mutual fund | — | $31,528,006 | Public Partnerships Ll (043468852|001) |
| 116 | 367,060 | 78 | `CREF Inflation-Linked Bond` | — | Mutual fund | — | $127,448,393 | The Mount Sinai Hospit (131624096|005) |
| 117 | 366,968 | 47 | `CREF Core Bond` | — | Mutual fund | — | $114,780,477 | The Mount Sinai Hospit (131624096|005) |
| 118 | 365,623 | 64 | `J H ENTERPRISE N` | — | Mutual fund | — | $194,080,606 | Public Partnerships Ll (043468852|001) |
| 119 | 362,829 | 424 | `Putnam Large Cap Value R6` | — | Mutual fund | — | $512,537,323 | Yale-New Haven Hospita (060646652|004) |
| 120 | 362,554 | 3 | `UGI CORP NEW` | — | — | — | $5,732,808 | Walgreen Co. (361924025|001) |
| 121 | 360,648 | 377 | `Voya Fixed Account` | — | — | — | $638,999,272 | Novant Health, Inc. (561376950|003) |
| 122 | 358,495 | 382 | `American Funds 2030 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $1,062,349,388 | Barrett Business Servi (520812977|001) |
| 123 | 358,033 | 50 | `EXTERNAL FUND` | — | — | — | $336,879,837 | Comcast Corporation (270000798|001) |
| 124 | 356,536 | 9 | `GE HEALTHCARE TECHNOLOGIES INC WI` | — | — | — | $30,275,685 | Marriott International (522055918|004) |
| 125 | 355,448 | 24 | `Washington Mutual` | `American Funds` | Mutual fund | 0.26 | $684,010,203 | Adp Totalsource Group, (592452823|001) |
| 126 | 355,330 | 8 | `VANG TOT BD MK IS PL` | — | Mutual fund | 0.04 | $347,540,715 | Providence Health & Se (510216586|010) |
| 127 | 354,820 | 208 | `Dodge & Cox` | — | Mutual fund | — | $1,649,764,629 | Hyatt Corporation (941649123|005) |
| 128 | 354,027 | 379 | `American Funds 2040 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $1,212,774,287 | Barrett Business Servi (520812977|001) |
| 129 | 353,303 | 381 | `American Funds 2050 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $1,110,156,090 | Barrett Business Servi (520812977|001) |
| 130 | 351,373 | 109 | `OTHER ASSETS` | `SELF-DIRECT ACCT` | — | — | $2,848,105,784 | Accenture Llp (720542904|102) |
| 131 | 350,175 | 374 | `American Funds 2035 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $1,198,203,181 | Barrett Business Servi (520812977|001) |
| 132 | 345,921 | 369 | `American Funds 2045 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $1,097,241,145 | Barrett Business Servi (520812977|001) |
| 133 | 345,617 | 341 | `Vanguard Real Estate Index Fund` | — | Mutual fund | 0.13 | $414,339,434 | The Charles Schwab Cor (943025021|002) |
| 134 | 344,592 | 296 | `Janus Henderson Enterprise N` | — | Mutual fund | 0.7 | $382,869,965 | Centene Corporation (391864073|001) |
| 135 | 344,056 | 258 | `PGIM High Yield Fund` | — | Mutual fund | — | $77,942,383 | Principal Life Insuran (420127290|334) |
| 136 | 342,955 | 363 | `American Funds 2055 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $828,385,849 | Barrett Business Servi (520812977|001) |
| 137 | 342,425 | 51 | `FIDELITY FUND` | — | — | — | $572,196,276 | Comcast Corporation (270000798|001) |
| 138 | 341,995 | 363 | `American Funds 2060 Target Date Retirement Fund` | — | Mutual fund | 0.32 | $504,273,121 | Barrett Business Servi (520812977|001) |
| 139 | 341,493 | 369 | `Vanguard Value Index Fund` | — | Mutual fund | 0.05 | $781,661,574 | Heartland Dental, Llc (010854205|001) |
| 140 | 341,096 | 287 | `Fidelity Freedom Index 2040 Fund` | — | Mutual fund | 0.12 | $2,182,894,150 | Stanford Health Care (946174066|002) |
| 141 | 341,073 | 287 | `Fidelity Freedom Index 2045 Fund` | — | Mutual fund | 0.12 | $2,296,094,281 | Stanford Health Care (946174066|002) |
| 142 | 340,424 | 282 | `Fidelity Freedom Index 2055 Fund` | — | Mutual fund | 0.12 | $1,730,730,846 | Stanford Health Care (946174066|002) |
| 143 | 340,288 | 285 | `Fidelity Freedom Index 2035 Fund` | — | Mutual fund | 0.12 | $1,871,562,772 | Stanford Health Care (946174066|002) |
| 144 | 339,714 | 291 | `Fidelity Freedom Index 2050 Fund` | — | Mutual fund | 0.12 | $2,443,776,220 | Stanford Health Care (946174066|002) |
| 145 | 339,248 | 1 | `Mid Cap Fund` | `T. Rowe Price` | Mutual fund | — | $205,298,516 | Adp Totalsource Group, (592452823|001) |
| 146 | 339,248 | 1 | `Blackrock Money Market Fund` | — | Cash / short-term | 0.2 | $31,314,708 | Adp Totalsource Group, (592452823|001) |
| 147 | 338,403 | 281 | `Fidelity Freedom Index 2060 Fund` | — | Mutual fund | 0.12 | $953,596,499 | Stanford Health Care (946174066|002) |
| 148 | 337,999 | 284 | `Fidelity Freedom Index 2030 Fund` | — | Mutual fund | 0.12 | $1,493,466,308 | Stanford Health Care (946174066|002) |
| 149 | 335,797 | 271 | `Fidelity Freedom Index 2025 Fund` | — | Mutual fund | 0.12 | $837,402,487 | Stanford Health Care (946174066|002) |
| 150 | 335,293 | 367 | `TIAA Real Estate` | — | — | — | $665,645,576 | Wake Forest University (510190238|002) |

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
