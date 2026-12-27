# Unresolved funds — 2026-12-27

Of **1,768,541** fund rows wampo publishes, the resolver finds a ticker for
**1,011,968** and nothing for **756,573**. Those group into
**392,005** distinct name families — one per (filed name, issuer cell, filed type).

| bucket | families | rows | plans reached | readers | $ held | what it means |
|---|---:|---:|---:|---:|---:|---|
| **A — needs your guidance** | **219,843** | 426,259 | **54,544** | **92,481,495** | $1,409,181,452,896 | looks like a registered fund; a ticker probably exists and we cannot find it |
| B — no ticker by nature | 164,688 | 308,506 | 43,790 | 87,614,609 | $2,496,573,811,294 | collective trust, separate account, guaranteed option. A blank is correct — **do not spend time here** |
| C — not a fund | 1,782 | 10,725 | 9,734 | 39,872,270 | $518,584,193,694 | loans, employer stock, aggregates, captions |
| D — a single security | 5,692 | 11,083 | 7,907 | 26,531,072 | $247,162,186,962 | one Treasury, agency or corporate issue in a managed sleeve. No fund ticker exists — **do not spend time here** |

Readers are plan-deduplicated inside a bucket. A plan can appear in several
buckets, so the four do not sum to the universe and are not meant to.

### If this report looks unchanged since last week

That is a real answer, not a stalled one, and these two figures are how you
tell the difference:

- **Store rebuilt:** `2026-12-27T11:49:52.744Z` — **under a day old**
  The pipeline downloads the DOL extracts and rebuilds the plan file every
  run, so a recent stamp means it ran; a stale one means it did not.
- **Universe:** **114,894** plans, unchanged since **2026-12-23**.
  EFAST2 lands as discrete refreshes rather than a continuous feed, so between
  them this count — and every fund row under it — genuinely does not move.

A fresh stamp with an unmoved count is a quiet period. A stale stamp, or a
count that moves while these buckets do not, is a defect worth reporting.
(Trail consulted: 821 merge lines.)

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
| 1,149,408 | 400 | `American Funds EuroPacific Growth Fund` | — | Mutual fund | 0.46 | $1,750,795,758 |
| 844,973 | 380 | `CREF Money Market R2` | — | Cash / short-term | 0.2 | $746,618,079 |
| 796,415 | 49 | `Money market fund` | — | Cash / short-term | 0.2 | $48,104,290 |
| 569,158 | 225 | `CREF Money Market` | — | Cash / short-term | 0.2 | $406,659,216 |
| 516,038 | 9 | `Vanguard Short-Term Inflation-Protected Sec. Idx Fund: Inst'l Sh` | — | Mutual fund | 0.1 | $234,624,285 |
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
| 464,041 | 232 | `EuroPacific Growth Fund` | `American Funds` | Mutual fund | 0.46 | $497,725,856 |
| 411,886 | 64 | `DFA EMRG MKT CORE EQ` | — | Mutual fund | 0.3 | $180,307,771 |

## A — the worklist, by readers affected

| # | readers | plans | filed name | issuer cell | filed type | fee | $ held | example plan |
|---:|---:|---:|---|---|---|---:|---:|---|
| 1 | 1,996,659 | 1 | `Risk Balanced Commodities Strategy Fund` | — | Mutual fund | — | $140,422,564 | Walmart Inc. (710415188|003) |
| 2 | 1,996,659 | 1 | `Benchmark Mortgage Trust` | — | Corporate debt | — | $2,080,796 | Walmart Inc. (710415188|003) |
| 3 | 1,996,659 | 1 | `BX Commercial Mortgage Trust` | — | Corporate debt | — | $1,175,573 | Walmart Inc. (710415188|003) |
| 4 | 1,455,594 | 872 | `Fidelity Government` | — | Mutual fund | — | $908,796,909 | Whole Foods Market, In (741989366|002) |
| 5 | 1,428,999 | 1 | `ANG SM VAL IDX INST` | — | Mutual fund | 0.1 | $356,712,000 | Amazon.Com Services, L (820544687|001) |
| 6 | 1,149,408 | 400 | `American Funds EuroPacific Growth Fund` | — | Mutual fund | 0.46 | $1,750,795,758 | Allegis Group, Inc. (521304931|002) |
| 7 | 971,482 | 14 | `VISA INC COM CL A STK` | — | — | — | $193,818,163 | The Home Depot, Inc. (953261426|001) |
| 8 | 867,090 | 23 | `GE AEROSPACE` | — | — | — | $159,138,138 | The Boeing Co. And Con (910425694|002) |
| 9 | 844,973 | 380 | `CREF Money Market R2` | — | Cash / short-term | 0.2 | $746,618,079 | Beth Israel Lahey Heal (042103881|005) |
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
| 24 | 569,158 | 225 | `CREF Money Market` | — | Cash / short-term | 0.2 | $406,659,216 | Vanderbilt University  (352528741|001) |
| 25 | 549,359 | 7 | `INSMED INC COM PAR $.01` | — | — | — | $23,177,602 | The Home Depot, Inc. (953261426|001) |
| 26 | 546,357 | 279 | `Vanguard Treasury` | — | Mutual fund | — | $1,357,292,569 | Truist Financial Corpo (560939887|003) |
| 27 | 535,225 | 231 | `CREF Core Bond R2` | — | — | — | $509,243,632 | The Cooper Health Syst (210634462|003) |
| 28 | 530,821 | 458 | `TIAA Traditional Benefit Responsive` | — | — | — | $1,882,653,531 | Wake Forest University (510190238|002) |
| 29 | 516,038 | 9 | `Vanguard Short-Term Inflation-Protected Sec. Idx Fund: Inst'l Sh` | — | Mutual fund | 0.1 | $234,624,285 | Fedex Corporation (621721435|004) |
| 30 | 511,099 | 241 | `CREF Inflation-Linked Bond R2` | — | — | — | $356,699,417 | Wake Forest University (510190238|002) |
| 31 | 501,468 | 244 | `CREF Global Equities R2` | — | — | — | $1,578,758,488 | Wake Forest University (510190238|002) |
| 32 | 489,480 | 241 | `CREF Growth R2` | — | — | — | $2,072,558,859 | Wake Forest University (510190238|002) |
| 33 | 487,322 | 4 | `BlackRock Multi-Asset Income Portfolio; Institutional Shares` | — | Mutual fund | — | $37,633,652 | Fedex Corporation (621721435|004) |
| 34 | 486,715 | 3 | `FedEx International Active Equity Fund` | — | — | — | $516,103,890 | Fedex Corporation (621721435|004) |
| 35 | 486,715 | 3 | `FedEx Diversified Bond Fund` | — | — | — | $101,729,095 | Fedex Corporation (621721435|004) |
| 36 | 483,630 | 110 | `AMERICAN EUPAC FUND` | — | Mutual fund | — | $725,790,184 | Kelly Services, Inc (381510762|004) |
| 37 | 483,431 | 3 | `MFO LIFEPATH INDEX RETIREMENT FUND F` | — | — | 0.1 | $2,811,835,555 | The Home Depot, Inc. (953261426|001) |
| 38 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2030 FUND F` | — | — | 0.09 | $1,690,818,622 | The Home Depot, Inc. (953261426|001) |
| 39 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2035 FUND F` | — | — | 0.09 | $1,453,283,807 | The Home Depot, Inc. (953261426|001) |
| 40 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2045 FUND F` | — | — | 0.09 | $1,319,457,881 | The Home Depot, Inc. (953261426|001) |
| 41 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2040 FUND F` | — | — | 0.09 | $1,269,727,680 | The Home Depot, Inc. (953261426|001) |
| 42 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2050 FUND F` | — | — | 0.09 | $1,177,209,133 | The Home Depot, Inc. (953261426|001) |
| 43 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2055 FUND F` | — | — | 0.09 | $919,505,857 | The Home Depot, Inc. (953261426|001) |
| 44 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2060 FUND F` | — | — | 0.09 | $539,798,041 | The Home Depot, Inc. (953261426|001) |
| 45 | 483,431 | 3 | `MFO BLACKROCK LIFEPATH INDEX 2065 FUN D F` | — | — | 0.09 | $105,189,330 | The Home Depot, Inc. (953261426|001) |
| 46 | 480,051 | 2 | `MFO EQUITY INDEX FUND F` | — | — | 0.06 | $3,819,159,498 | The Home Depot, Inc. (953261426|001) |
| 47 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2050 NL ` | — | Mutual fund | 0.1 | $1,135,354,171 | Target Corporation (410215170|002) |
| 48 | 473,741 | 1 | `SSGA TARGET CORPORATION COMMON STOCK FUND` | — | Company stock | — | $985,615,987 | Target Corporation (410215170|002) |
| 49 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2055 NL ` | — | Mutual fund | 0.1 | $978,298,825 | Target Corporation (410215170|002) |
| 50 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2045 NL ` | — | Mutual fund | 0.1 | $915,480,783 | Target Corporation (410215170|002) |
| 51 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2040 NL ` | — | Mutual fund | 0.1 | $671,692,177 | Target Corporation (410215170|002) |
| 52 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2060 NL ` | — | Mutual fund | 0.1 | $646,064,498 | Target Corporation (410215170|002) |
| 53 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX RETIREME` | — | Mutual fund | 0.1 | $585,617,581 | Target Corporation (410215170|002) |
| 54 | 473,741 | 1 | `BlackRock Institutional Trust Company, . EM NON LENDABLE FUND F` | — | Mutual fund | — | $569,597,713 | Target Corporation (410215170|002) |
| 55 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2035 NL ` | — | Mutual fund | 0.1 | $566,934,953 | Target Corporation (410215170|002) |
| 56 | 473,741 | 1 | `State Street Bank & Trust Company STATE STR BK + TR CO INVT FDS` | — | Mutual fund | — | $550,338,613 | Target Corporation (410215170|002) |
| 57 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2030 NL ` | — | Mutual fund | 0.1 | $465,588,663 | Target Corporation (410215170|002) |
| 58 | 473,741 | 1 | `STATE STR BK TR CO INVT` | — | Mutual fund | — | $358,173,084 | Target Corporation (410215170|002) |
| 59 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2065 NL ` | — | Mutual fund | 0.1 | $346,595,659 | Target Corporation (410215170|002) |
| 60 | 473,741 | 1 | `BlackRock Institutional Trust Company, . LIFEPATH INDEX 2070 NL ` | — | Mutual fund | 0.1 | $53,170,818 | Target Corporation (410215170|002) |
| 61 | 473,741 | 1 | `SSGA SHORT TERM INVESTMENT FUND` | `Cash & Cash Equivalents 46,384` | Cash / short-term | — | $46,384,959 | Target Corporation (410215170|002) |
| 62 | 469,474 | 2 | `MFO DODGE & COX FDS STOCK FUND X` | — | — | — | $770,316,163 | The Home Depot, Inc. (953261426|001) |
| 63 | 468,817 | 1 | `HOME DEPOT INC COM` | — | — | — | $1,483,803,933 | The Home Depot, Inc. (953261426|001) |
| 64 | 468,817 | 1 | `MFO BLACKROCK US DEBT INDEX F` | — | — | 0.03 | $1,469,018,249 | The Home Depot, Inc. (953261426|001) |
| 65 | 468,817 | 1 | `Other United States - USD &&&CHARLES SCHWAB SDA` | — | — | — | $454,815,768 | The Home Depot, Inc. (953261426|001) |
| 66 | 468,817 | 1 | `Denmark - USD #REORG/ASCENDIS PHARMA MANDATORY EXCHANGE ASCENDIS` | — | — | — | $37,060,259 | The Home Depot, Inc. (953261426|001) |
| 67 | 468,817 | 1 | `MFO T. ROWE PRICE CASH RESERVES TRUST-Z` | — | — | 0.2 | $13,087,234 | The Home Depot, Inc. (953261426|001) |
| 68 | 468,817 | 1 | `United States - USD &&&HD SUPPLY LOAN ASSET` | — | Participant loans — not a menu choice | — | $12,551,395 | The Home Depot, Inc. (953261426|001) |
| 69 | 468,817 | 1 | `MFO RESERVE INVT FDS INC T ROWE PRICE GOVT RESERVE FD` | — | — | — | $10,686,423 | The Home Depot, Inc. (953261426|001) |
| 70 | 468,817 | 1 | `PACKAGING CORP AMER COM ISIN` | — | — | — | $8,742,089 | The Home Depot, Inc. (953261426|001) |
| 71 | 468,817 | 1 | `GENEDX HOLDINGS CORP CL A NEW` | — | — | — | $5,877,411 | The Home Depot, Inc. (953261426|001) |
| 72 | 464,041 | 232 | `EuroPacific Growth Fund` | `American Funds` | Mutual fund | 0.46 | $497,725,856 | Futureplan Fiduciary S (823719843|334) |
| 73 | 453,657 | 2 | `Self-managed accounts` | — | Brokerage window | — | $822,849,933 | Board Of Trustees Of T (951732075|003) |
| 74 | 451,730 | 1 | `Government Short Term Investment Fund` | — | Cash / short-term | — | $461,857,314 | Board Of Trustees Of T (951732075|003) |
| 75 | 451,730 | 1 | `2025.04030 BOARD OF TRUSTEES OF THE` | — | — | — | $20,396,691 | Board Of Trustees Of T (951732075|003) |
| 76 | 448,060 | 418 | `TIAA Traditional Non Benefit Responsive` | — | — | — | $5,412,924,338 | Wake Forest University (510190238|002) |
| 77 | 441,894 | 13 | `PENDING SETTLEMENT FUND` | — | — | — | $718,584 | Kelly Services, Inc (381510762|004) |
| 78 | 429,814 | 422 | `Securities and investment advisory services are offered through ` | — | Mutual fund | — | $418,636 | Wellspan Health (222517863|005) |
| 79 | 427,718 | 99 | `CREF Growth` | — | Mutual fund | — | $862,547,387 | The Mount Sinai Hospit (131624096|005) |
| 80 | 423,356 | 50 | `Mid Cap Growth Fund` | — | — | — | $22,347,253 | Express Services, Inc. (840909680|003) |
| 81 | 415,437 | 179 | `CREF Responsible Balanced R2` | — | — | — | $867,673,212 | Wake Forest University (510190238|002) |
| 82 | 411,886 | 64 | `DFA EMRG MKT CORE EQ` | — | Mutual fund | 0.3 | $180,307,771 | Public Partnerships Ll (043468852|001) |
| 83 | 394,855 | 1 | `Assets Participation interest in HCA Inc. Master Retirement Trus` | — | — | — | $21,406,890,948 | Hca Inc. (752497104|004) |
| 84 | 394,855 | 1 | `Securities lending cash collateral` | — | — | — | $403,015,980 | Hca Inc. (752497104|004) |
| 85 | 389,616 | 13 | `INTERNATIONAL FLAVORS & FRAGRA` | — | — | — | $23,090,281 | Marriott International (522055918|004) |
| 86 | 387,926 | 172 | `CREF S&P 500 Index R2` | — | — | 0.03 | $1,002,367,167 | Wake Forest University (510190238|002) |
| 87 | 386,487 | 10 | `FABRINET` | — | — | — | $31,967,514 | Microsoft Corporation (911144442|001) |
| 88 | 385,918 | 83 | `CREF Global Equities` | — | Mutual fund | — | $612,668,287 | The Mount Sinai Hospit (131624096|005) |
| 89 | 383,063 | 11 | `Retirement Conservative Fund` | `BOKF, NA` | — | — | $3,279,063 | Express Services, Inc. (840909680|003) |
| 90 | 381,636 | 156 | `American Funds EuroPacific Growth` | — | Mutual fund | 0.46 | $624,563,160 | T-Mobile Usa, Inc. (911983600|001) |
| 91 | 381,443 | 10 | `Retirement 2030 Fund` | `BOKF, NA` | — | — | $26,131,746 | Express Services, Inc. (840909680|003) |
| 92 | 381,443 | 10 | `Retirement 2060 Fund` | `BOKF, NA` | — | — | $17,336,295 | Express Services, Inc. (840909680|003) |
| 93 | 381,443 | 10 | `Retirement 2020 Fund` | `BOKF, NA` | — | — | $9,969,024 | Express Services, Inc. (840909680|003) |
| 94 | 381,443 | 10 | `Retirement 2070 Fund` | `BOKF, NA` | — | — | $1,713,479 | Express Services, Inc. (840909680|003) |
| 95 | 381,138 | 9 | `Retirement 2050 Fund` | `BOKF, NA` | — | — | $34,488,085 | Express Services, Inc. (840909680|003) |
| 96 | 380,659 | 9 | `Retirement 2040 Fund` | `BOKF, NA` | — | — | $35,556,988 | Express Services, Inc. (840909680|003) |
| 97 | 379,925 | 1 | `Vanguard Emerging Markets Index Fund` | — | Mutual fund | 0.1 | $826,086,925 | Cvs Health Corporation (050494040|017) |
| 98 | 376,800 | 1 | `Large Cap Growth Fund` | `Winslow` | — | — | $231,440 | Express Services, Inc. (840909680|003) |
| 99 | 368,776 | 61 | `C&S REAL ESTATE Z` | — | Mutual fund | — | $31,528,006 | Public Partnerships Ll (043468852|001) |
| 100 | 367,512 | 79 | `CREF Inflation-Linked Bond` | — | Mutual fund | — | $127,496,296 | The Mount Sinai Hospit (131624096|005) |
| 101 | 366,968 | 47 | `CREF Core Bond` | — | Mutual fund | — | $114,780,477 | The Mount Sinai Hospit (131624096|005) |
| 102 | 365,623 | 64 | `J H ENTERPRISE N` | — | Mutual fund | — | $194,080,606 | Public Partnerships Ll (043468852|001) |
| 103 | 362,554 | 3 | `UGI CORP NEW` | — | — | — | $5,732,808 | Walgreen Co. (361924025|001) |
| 104 | 358,033 | 50 | `EXTERNAL FUND` | — | — | — | $336,879,837 | Comcast Corporation (270000798|001) |
| 105 | 356,536 | 9 | `GE HEALTHCARE TECHNOLOGIES INC WI` | — | — | — | $30,275,685 | Marriott International (522055918|004) |
| 106 | 356,458 | 422 | `Putnam Large Cap Value R6` | — | Mutual fund | — | $498,775,957 | Yale-New Haven Hospita (060646652|004) |
| 107 | 355,330 | 8 | `VANG TOT BD MK IS PL` | — | Mutual fund | 0.04 | $347,540,715 | Providence Health & Se (510216586|010) |
| 108 | 351,399 | 23 | `Washington Mutual` | `American Funds` | Mutual fund | 0.26 | $683,845,206 | Adp Totalsource Group, (592452823|001) |
| 109 | 351,373 | 109 | `OTHER ASSETS` | `SELF-DIRECT ACCT` | — | — | $2,848,105,784 | Accenture Llp (720542904|102) |
| 110 | 343,735 | 26 | `CREF Money Market R3` | — | Cash / short-term | 0.2 | $276,423,859 | Nyu Langone Hospitals (133971298|005) |
| 111 | 343,052 | 370 | `Voya Fixed Account` | — | — | — | $634,534,206 | Novant Health, Inc. (561376950|003) |
| 112 | 339,248 | 1 | `Mid Cap Fund` | `T. Rowe Price` | Mutual fund | — | $205,298,516 | Adp Totalsource Group, (592452823|001) |
| 113 | 339,248 | 1 | `Blackrock Money Market Fund` | — | Cash / short-term | 0.2 | $31,314,708 | Adp Totalsource Group, (592452823|001) |
| 114 | 335,408 | 367 | `TIAA Real Estate` | — | — | — | $664,640,239 | Wake Forest University (510190238|002) |
| 115 | 333,879 | 78 | `VICTORY S EST VAL R6` | — | Mutual fund | — | $93,419,254 | Public Partnerships Ll (043468852|001) |
| 116 | 332,955 | 131 | `Income Fund Institutional Class` | — | Mutual fund | — | $161,907,350 | Google Llc (770493581|001) |
| 117 | 332,774 | 50 | `FIDELITY FUND` | — | — | — | $551,421,102 | Comcast Corporation (270000798|001) |
| 118 | 326,660 | 8 | `THE CIGNA GROUP` | — | — | — | $96,713,695 | The Boeing Co. And Con (910425694|002) |
| 119 | 321,986 | 1 | `Galliard Intermediate Core Fund L` | `Galliard Capital Management, L` | — | 0.35 | $149,293,000 | The Tjx Companies, Inc (042207613|004) |
| 120 | 321,986 | 1 | `Galliard Short Core Fund F` | `Galliard Capital Management, L` | — | 0.35 | $93,811,000 | The Tjx Companies, Inc (042207613|004) |
| 121 | 318,592 | 154 | `CREF Total Global Stock R2` | — | — | — | $4,437,330,114 | Wake Forest University (510190238|002) |
| 122 | 318,196 | 9 | `CHARTER COMMUNICATIONS INC A` | — | — | — | $33,869,991 | Marriott International (522055918|004) |
| 123 | 316,750 | 7 | `Dodge and Cox Income Fund Class X` | — | Mutual fund | — | $97,287,159 | Starbucks Corporation (911325671|001) |
| 124 | 314,360 | 8 | `CIGNA GROUP (THE)` | — | — | — | $36,517,517 | Marriott International (522055918|004) |
| 125 | 309,715 | 246 | `TIAA Traditional Benefit Responsive 2` | — | — | — | $1,052,311,230 | Wake Forest University (510190238|002) |
| 126 | 309,417 | 278 | `TIAA Traditional Non Benefit Responsive 2` | — | — | — | $758,317,075 | Wake Forest University (510190238|002) |
| 127 | 308,854 | 609 | `Participant's Loan Account` | — | Participant loans — not a menu choice | — | $155,259,378 | Greystar Management Se (363858273|001) |
| 128 | 301,188 | 1 | `FIDELITY GOV'T PORTFOLIO INST SHARES FUND` | — | — | — | $371,501,604 | Jpmorgan Chase Bank, N (134994650|002) |
| 129 | 301,188 | 1 | `BLCKRCK DEVELOPED REAL` | — | — | — | $245,819,323 | Jpmorgan Chase Bank, N (134994650|002) |
| 130 | 301,188 | 1 | `REPURCHASE AGREEMENT` | — | — | — | $49,500,000 | Jpmorgan Chase Bank, N (134994650|002) |
| 131 | 301,188 | 1 | `PIMCO FDS PAC INVT MGMT OPEN-END FUND` | — | — | — | $19,869,443 | Jpmorgan Chase Bank, N (134994650|002) |
| 132 | 301,188 | 1 | `FLT MONTHLY _` | `VASA TRUST 2021-VASA` | — | — | $1,379,904 | Jpmorgan Chase Bank, N (134994650|002) |
| 133 | 301,188 | 1 | `SEASONED LOANS STRUCTURED TRANSACTION` | — | — | — | $699,844 | Jpmorgan Chase Bank, N (134994650|002) |
| 134 | 301,188 | 1 | `FLT MONTHLY _` | `PRPM 2024-NQM1 TRUST` | — | — | $518,576 | Jpmorgan Chase Bank, N (134994650|002) |
| 135 | 301,188 | 1 | `2019-C49 WELLS FARGO COMMERCIAL MORTGAGE TRUST = 2/15/2053 500,0` | — | — | 0.45 | $468,893 | Jpmorgan Chase Bank, N (134994650|002) |
| 136 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2018` | — | — | $312,264 | Jpmorgan Chase Bank, N (134994650|002) |
| 137 | 301,188 | 1 | `WELLS FARGO COMMERCIAL MORTGAGE TRUST ~— 3/15/2052 300,000 + 4.0` | — | — | 0.45 | $298,436 | Jpmorgan Chase Bank, N (134994650|002) |
| 138 | 301,188 | 1 | `FLT MONTHLY _` | `RALI SERIES 2005-QA13 TRUST` | — | — | $253,183 | Jpmorgan Chase Bank, N (134994650|002) |
| 139 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $219,696 | Jpmorgan Chase Bank, N (134994650|002) |
| 140 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $216,583 | Jpmorgan Chase Bank, N (134994650|002) |
| 141 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2017` | — | — | $198,042 | Jpmorgan Chase Bank, N (134994650|002) |
| 142 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $144,714 | Jpmorgan Chase Bank, N (134994650|002) |
| 143 | 301,188 | 1 | `FLT MONTHLY _` | `TOWD POINT MORTGAGE TRUST 2019` | — | — | $135,364 | Jpmorgan Chase Bank, N (134994650|002) |
| 144 | 301,188 | 1 | `EX15/DEC/2031 278,000,000 ols _` | `OVERNIGHT INDEX SWAP.` | — | — | $108,453 | Jpmorgan Chase Bank, N (134994650|002) |
| 145 | 301,188 | 1 | `FLT MONTHLY _` | — | — | — | $90,864 | Jpmorgan Chase Bank, N (134994650|002) |
| 146 | 301,188 | 1 | `FLT MONTHLY _` | `RBSGC MORTGAGE LOAN TRUST 2007` | — | — | $67,835 | Jpmorgan Chase Bank, N (134994650|002) |
| 147 | 301,188 | 1 | `EX 14/SEP/2028 255,000,000 ols _` | `OVERNIGHT INDEX SWAP` | — | — | $62,282 | Jpmorgan Chase Bank, N (134994650|002) |
| 148 | 301,188 | 1 | `EX 20/JUN/2030 2,500,000 CDX _` | `CREDIT INDEX SWAP` | — | — | $56,068 | Jpmorgan Chase Bank, N (134994650|002) |
| 149 | 301,188 | 1 | `FLT MONTHLY _` | `TRUST SERIES 2019-3 STRUCTURED` | — | — | $46,567 | Jpmorgan Chase Bank, N (134994650|002) |
| 150 | 301,188 | 1 | `EX 20/JUN/2030 1,700,000 CDX _` | `CREDIT INDEX SWAP` | — | — | $38,127 | Jpmorgan Chase Bank, N (134994650|002) |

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
