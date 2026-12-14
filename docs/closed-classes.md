# wampo — closed classes, delivered registrations and refuted routes

**Moved out of `CLAUDE.md` on 2026-11-05, VERBATIM and in full.** That file is
re-injected at the start of every turn, and at 7,751 lines / 567 KB it cost
roughly 150,000 tokens per turn before a word of conversation was read — while
**98 `SHIPPED` markers sat inside the section called "Open"**. So the queue had
become a history of closed work that every cycle paid for and re-read.

**Nothing here is deleted and nothing is edited.** This is the project's record
of what shipped, what was pre-registered and delivered, and — most valuable —
**which routes were REFUTED and must not be rebuilt**. Read it when a class you
are about to size might already be here: `grep` it for the motivating string
before building anything, which is this project's own rule.

The live queue, the standing decisions and the method rules stay in
`CLAUDE.md`. Per-defect history is in `docs/accuracy-log.md`.

---

### Pre-registered for the next run that merges

**DELIVERED AND VERIFIED BY #680 (`success`, on main) — THE 41.02 REGISTRATION
HELD DEAD ON ITS POINT ESTIMATE: `tkExact` 40.23 -> **41.02**, with the other 34
keys unchanged.** That covers the FIDELITY CLASS CONTRACTION and the
VINTAGE-POSITION ship, which were mirrored to main before it ran. *40.96 is the
number that can no longer occur; 41.02 is the number that happened.* Read the
registration below for what is still pending.

**DELIVERED AND VERIFIED BY #681 (`success`, on `f5fdb563`, data commit
`840e6455`) — THE REGISTRATION HELD DEAD ON ITS POINT ESTIMATE: `tkExact` 41.02
-> **41.32**, and of the line's 35 keys EXACTLY ONE MOVED**, compared
programmatically against the line attributed by the COMMIT that introduced it,
with a guard asserting that commit appended exactly one line and rewrote none.
`tkComparable` 3.38, tkSampled 87,106, tkShare 25.12, confident 60,182, match
43,312, vesting 53,023, vestQuote 5,373, entries 65,495, lineups 59,833, rk
63,916, HIGH 4, WARN 556, overshoot 370, overshootTrust 12, aggRow 114, `dl` 93
and `pv` 203 all unchanged. **SO THERE IS NOTHING PRE-REGISTERED AND PENDING.**
*Two registrations in one day, both derived by RUNNING `audit-data.mjs` over the
committed store with the new asset and diffing its computed line key by key, and
both landing on the nose — 41.02 on #680 and 41.32 on #681.*

**ORIGINAL REGISTRATION, kept because it is what was predicted:**

**PRE-REGISTERED 2026-10-16 18:4xZ for the next merge after the
COMPARABLE-PRECEDENCE override — `tkExact` **41.02 -> 41.32**, band
**41.31-41.33**, and NOTHING ELSE MOVES.** It is build-side and writes no store,
but it took `sec-tickers.js` from 15,747 to **16,963 keys** (ADDED 1,216 /
REMOVED 0 / CHANGED 0 — purely additive, so no reader loses a symbol and none
gets a different one), and `tkExact` reads that table, so it is the one coverage
key the change can touch.
**MEASURED BY RUNNING THE METRIC ITSELF over #680's own store with the new
table, with its computed line diffed KEY BY KEY against the line #680 appended:
exactly ONE of the 35 keys moves.** `tkComparable` **3.38** unchanged, which is
the structural control — the generator ships assertions only and writes a key
only where the page resolved NOTHING, so no row can cross the
comparable/asserted line. `tkSampled` 87,106, `tkShare` 25.12, confident 60,182,
match 43,312, vesting 53,023, vestQuote 5,373, entries 65,495, lineups 59,833,
rk 63,916, **HIGH 4**, WARN **556**, overshoot 370, overshootTrust 12, aggRow
114, `dl` 93 and **`pv` 203** all unchanged; a `dl` rise means the EFAST2 bucket
grew. A `tkExact` outside 41.31-41.33 means the store moved under the table,
which it does hourly, rather than that an arm reached further.

**PRE-REGISTERED 2026-10-16 15:0xZ for the next merge after the FIDELITY CLASS
CONTRACTION **and** the VINTAGE-POSITION ship — `tkExact` **40.23 -> 41.02**, and
NOTHING ELSE MOVES.** The arm is build-side and writes no store, but it added
**3,339 keys** to `sec-tickers.js` between them (12,408 -> 15,747) and `tkExact`
reads that table, so this is the one coverage key either can touch.
**MEASURED BY RUNNING THE METRIC ITSELF, which is stronger than deriving it in
the metric's population:** `audit-data.mjs` was run over the committed store
with the new table and its computed line diffed key by key against the trail's
last line — **exactly ONE of the 35 keys moves.** `tkComparable` **3.38**
unchanged, which is the structural control: a key is written only where the page
resolved NOTHING, so no row can cross the comparable/asserted line.
`tkSampled` 87,106, `tkShare` 25.12, confident 60,182, match 43,312, vesting
53,023, vestQuote 5,373, entries 65,495, lineups 59,833, rk 63,916, HIGH 4, WARN
556, overshoot 370, overshootTrust 12, aggRow 114, `dl` 93 and **`pv` 203** all
unchanged; a `dl` rise means the EFAST2 bucket grew. Anything else moving is the
thing to investigate — and a `tkExact` outside 40.95-40.97 means the store moved
under the table, which it does hourly, rather than that the arm reached further.


**AND THE BLOCK BELOW IS SUPERSEDED BY THAT REGISTRATION** — its closing "SO
THERE IS NOTHING PRE-REGISTERED AND PENDING" is true only until the next ship,
and leaving it up makes this file assert both.

**DELIVERED AND VERIFIED BY #650 (`success`, 13:34-13:4xZ on `a7ec3a88`, data
commit `a3e41f11`) — THE CONTRACT-BASIS REGISTRATION HELD IN THE STRONGEST FORM
AVAILABLE: the line is BYTE-IDENTICAL to its predecessor on all 35 keys WITH
THE DATE INCLUDED**, compared programmatically against the line attributed by
the COMMIT that introduced it. **THIRD CONSECUTIVE REGISTRATION DERIVED FROM
THE IMPORT GRAPH AND THIRD TO HOLD EXACTLY** (#648, #649's quiet line, #650),
and the premise was RE-CHECKED each time rather than carried — which is the
whole discipline, since *a safety argument belongs to a mechanism and not to a
file.* **SO THERE IS NOTHING PRE-REGISTERED AND PENDING.**

**ORIGINAL REGISTRATION, kept because it is what was predicted:**

**PRE-REGISTERED 2026-10-12 13:3xZ for the next merge after the CONTRACT-BASIS
CAPTION ship, which is `4d213557` — THE COVERAGE LINE MUST BE BYTE-IDENTICAL ON
ALL 35 KEYS, date included.** `tkExact` 40.23, `tkComparable` 3.38, tkSampled
87,106, tkShare 25.12, confident 60,182, match 43,312, vesting 53,023,
vestQuote 5,373, entries 65,495, lineups 59,833, rk 63,916, HIGH 4, WARN 556,
overshoot 370, overshootTrust 12, aggRow 114, `dl` 93 and **`pv` 203** all
unchanged; a `dl` rise means the EFAST2 bucket grew.
**SETTLED BY CONSTRUCTION, by the same import-graph argument #648 delivered —
and the argument is RE-CHECKED rather than carried, because this record's own
rule is that a safety argument belongs to a mechanism and not to a file.** The
ship adds a THIRD disjunct to `isScheduleHCaption` in `lib-disclose.mjs`, whose
only two pipeline consumers each import ONE function: `audit-data.mjs:17` takes
`cleanFiledName` and `merge-4i.mjs:7` takes `hasNoFundIdentity`. Neither body
references `isScheduleHCaption`, `isContractBasisCaption`, `CT_WORD`,
`BASIS_CAPTION`, `CAPTION_WORD` or `CAPTION_SEP`, so the new arm is unreachable
from anything that writes a coverage key. `tkExact`/`tkComparable` read
`fund-er.js` (byte-unchanged) and `sec-tickers.js`, which was regenerated at
**ADDED 0 / REMOVED 0 / CHANGED 0 keys with exactly one line differing — the
stamp** — and `audit-data` never reads `app.js`, so the regenerated twin cannot
reach them either. `PARSER_VERSION` stays 203 and no store is written.

**DELIVERED AND VERIFIED BY #648 (`success`, 12:48-12:58Z on `9163bb8b`, data
commit `e2538675`) — THE CASH-CAPTION REGISTRATION HELD IN THE STRONGEST FORM
AVAILABLE: the line is BYTE-IDENTICAL to its predecessor on all 35 keys WITH
THE DATE INCLUDED**, compared programmatically against the line attributed by
the COMMIT that introduced it, with guards asserting that commit appended
exactly one line and rewrote none. **That was the first registration here
derived from the IMPORT GRAPH rather than from a measurement in the metric's
own population, and it is a stronger claim than a point estimate: it refutes
itself the moment a new import appears, where a point estimate only ever gets
closer or further.**

**AND #648's DATA COMMIT WAS DROPPED, DELIBERATELY AND LOSSLESSLY.** #649
(scheduled, main, 13:03-13:09Z) committed `26f76cd9` five minutes later, so the
refs diverged by one data commit each way — the recorded SAME-DATA-TWICE case,
and the recorded rule that *timing is not evidence in either direction* was
followed rather than quoted. The structural diff: every store **IDENTICAL once
`generated` is stripped** (mtias, plans-list, plans-index, fee-percentiles,
lineups-index), `plans-all` **112,652 rows with 0 only-on-main, 0 only-on-dev
and 0 differing rows**, `lineups-status` **69,046 acks with 0 differences**, and
the coverage trail **448 lines on BOTH with 0 unique either way — so both runs
appended the IDENTICAL line.** A rebase of the duplicate conflicted on all
eight single-line stores (the timestamps), so only the ship was replayed
(`git rebase --onto origin/main e2538675`) and the duplicate dropped. *A
textual diff could not have answered this — every store is ONE LINE — and
`mirror-gate`'s +0/-0 is lineup-keyed and blind to the other seven files.*

**PRE-REGISTERED 2026-10-12 12:5xZ for the next merge after the CASH-CAPTION
(`non` token) ship, which is `cf081af6` — THE COVERAGE LINE MUST BE
BYTE-IDENTICAL ON ALL 35 KEYS, date included.** `tkExact` 40.23, `tkComparable`
3.38, tkSampled 87,106, tkShare 25.12, confident 60,182, match 43,312, vesting
53,023, vestQuote 5,373, entries 65,495, lineups 59,833, rk 63,916, HIGH 4, WARN
556, overshoot 370, overshootTrust 12, aggRow 114, `dl` 93 and **`pv` 203** all
unchanged; a `dl` rise means the EFAST2 bucket grew.
**THIS ONE IS SETTLED BY CONSTRUCTION RATHER THAN BY MEASUREMENT, which is a
stronger claim than a point estimate and is worth the two greps it took.** The
ship added one token to `CAPTION_WORD` in `lib-disclose.mjs` — and that file has
exactly TWO pipeline consumers, each importing ONE function:
`audit-data.mjs:17` takes `cleanFiledName` and `merge-4i.mjs:7` takes
`hasNoFundIdentity`. **Neither function's body references `CAPTION_WORD`,
`CAPTION_SEP`, `SCHEDULE_H_CAPTION`, `isScheduleHCaption` or
`isWithdrawalTermsCaption`** (asserted by brace-matching both bodies out of the
source, 1,070 lines and 1 respectively), so the token is UNREACHABLE from
anything that writes a coverage key. The other two keys a non-store ship can
touch are `tkExact`/`tkComparable`, and `audit-data` RE-IMPLEMENTS the lookup
chain reading `fund-er.js` (byte-unchanged) and `sec-tickers.js` (regenerated at
ADDED 0 / REMOVED 0 / CHANGED 0, one line differing — the stamp) and **never
reads `app.js`**, so the regenerated twin cannot reach it either.
*A registration derived from the IMPORT GRAPH refutes itself the moment a new
import appears, where a point estimate only ever gets closer or further.*

**DELIVERED AND VERIFIED BY #647 (`success`, 11:28-11:37Z on `458d8f77`, data
commit `ad0932ae`) — THE WITHDRAWAL-TERMS CAPTION REGISTRATION HELD IN THE
STRONGEST FORM AVAILABLE: the line is BYTE-IDENTICAL to its predecessor on all
35 keys WITH THE DATE INCLUDED**, compared programmatically against the line
attributed by the COMMIT that introduced it, with guards asserting that commit
appended exactly one line and rewrote none. `tkExact` 40.23, `pv` 203, HIGH 4,
WARN 556, `dl` 93 and every other key unchanged — which is the whole safety
claim for a display-side caption split that writes no store. **So #647 is also
an identical-line merge**, and per this file's own rule the recorded
identical-line run count is RE-DERIVED and never incremented, so it stays at 19
until a measurement replaces it.

**DELIVERED AND VERIFIED BY #646 (`success`, 09:15-09:25Z on `93ed2e46`, data
commit `abe66dfb`) — THE REGISTRATION HELD EXACTLY ON BOTH POINT ESTIMATES:
`tkExact` **40.20 -> 40.23** and `tkComparable` **3.41 -> 3.38**, EXACTLY 2 of
the line's 35 keys moved, and THE STRUCTURAL CONTROL HELD TO THE DIGIT —
`tkExact + tkComparable` **43.61 -> 43.61**.** That sum was the registration's
strongest claim and the one worth keeping: a promotion relabels a row and
resolves no new one, so a move in the sum would have meant the arm reached a row
that previously resolved nothing. confident 60,182, match 43,312, vesting
53,023, vestQuote 5,373, entries 65,495, HIGH 4, WARN 556, overshoot 370,
overshootTrust 12, aggRow 114, tkSampled 87,106, tkShare 25.12, `dl` 93 and `pv`
203 all unchanged, compared programmatically against the line attributed by the
COMMIT that introduced it with a guard asserting that commit appended exactly
one line. **That block's closing "SO THERE IS NOTHING PRE-REGISTERED AND
PENDING" is SUPERSEDED TWICE OVER** — the withdrawal-terms caption ship was
pending when it was written and #647 has since delivered it, and the cash-caption
ship registered above is pending now. *A sentence like that is true only until
the next ship, and leaving it up makes the file assert both.*
*THIRD CONSECUTIVE REGISTRATION TO LAND DEAD ON THE POINT ESTIMATE, all three
derived in the metric's own population via the transcribed lookup chain with the
BEFORE figure reproducing the shipped one as the control. This one adds a
different kind of evidence: predicting TWO keys moving equally and oppositely is
a sharper claim than predicting one, because the sum is a conservation law the
arm cannot violate without being wrong about its own mechanism.*

**ORIGINAL REGISTRATION, kept because it is what was predicted:**

**PRE-REGISTERED 2026-10-12 09:1xZ for the next merge after the REPAIRED-ASTERISK
(Class K promotion) ship, dispatched as #646 on `93ed2e46` — `tkExact` **40.20 ->
40.23** (band **40.22-40.24**) AND `tkComparable` **3.41 -> 3.38** (band
**3.37-3.39**), AND NOTHING ELSE MOVES.** This is the first registration here
where TWO keys move, and they must move **equally and oppositely**: the ship
relabels a row from comparable to exact and resolves no new row, so
`tkExact + tkComparable` is **UNCHANGED** — measured 35,014 + 2,970 = 35,040 +
2,944 = **37,984 sampled rows both sides**. That sum is the structural control
and is stronger than either figure alone: a move in the sum means the promotion
reached a row that previously resolved nothing, which it cannot do.
**DERIVED IN THE METRIC'S OWN POPULATION**, per the recorded correction:
`audit-data.mjs:802`'s chain was transcribed and run over the identical
`ackHash(ack) % 20` sample with BOTH `fund-er.js` versions, and **the BEFORE
figures reproduce #642's shipped 40.20 / 3.41 to the digit — the control that
the transcription IS the metric.** 87,106 sampled rows, **26 of them move**
(40.1970 -> 40.2269 and 3.4096 -> 3.3798), and **any other kind of change read
0**, which is the registration's own refutation condition. A must-see pin
asserts a Class-K-stating row is IN the metric's sample and THROWS otherwise,
because the sample applies neither the serving condition nor the publish gate
and a registration measured on an empty intersection reads as a clean zero.
`tkSampled` 87,106, `tkShare` 25.12 (it asks `fundTickerInfo` one argument on
the bare name, so the promotion's two-argument arm is unreachable from it),
confident 60,182, match 43,312, vesting 53,023, vestQuote 5,373, entries 65,495,
HIGH 4, WARN 556, overshoot 370, overshootTrust 12, aggRow 114, `dl` 93 and
**`pv` 203** all unchanged — no store is written and `PARSER_VERSION` does not
move. `sec-tickers.js` was regenerated at ADDED 0 / REMOVED 0 / CHANGED 0 keys,
so the chain's last arm is byte-identical on both sides and cannot contribute.
A `dl` rise means the EFAST2 bucket grew.
*The app.js fee-provenance fix that shipped beside it reads no coverage key —
the line carries no fee figure — so it is registered as moving nothing, and the
`fee changed 0` in the ship's own differential is what that rests on.*

**DELIVERED AND VERIFIED BY #642 (`success`, 23:13-23:22Z on `08daa39a`, data
commit `3cc39bdb`, mirrored to main) — THE REGISTRATION HELD EXACTLY ON THE
POINT ESTIMATE: `tkExact` **40.19 -> 40.20**, and of the line's 35 keys EXACTLY
ONE MOVED**, compared programmatically with the line attributed by the COMMIT
that introduced it and a guard asserting that commit appended exactly one line.
`tkComparable` 3.41, `tkSampled` 87,106, `tkShare` 25.12, confident 60,182,
match 43,312, vesting 53,023, vestQuote 5,373, entries 65,495, HIGH 4, WARN 556,
overshoot 370, overshootTrust 12, aggRow 114, `dl` 93 and `pv` 203 all
unchanged. **That sentence is SUPERSEDED by the registration above** — it is
true only until the next ship, and leaving it up makes the file assert both.
*This is the SECOND CONSECUTIVE registration to land dead on the point estimate,
both derived in the metric's own population via the transcribed lookup chain
with the BEFORE figure reproducing the shipped one as the control — against the
two before the correction, which missed high by 0.017 and 0.02. A registration
of 71 added keys predicting a move of 5 sampled rows across a printed rounding
boundary (40.1913 -> 40.1971) is a fine enough prediction that landing it twice
is evidence about the METHOD and not about the ships.*

**ORIGINAL REGISTRATION, kept because it is what was predicted:**

**PRE-REGISTERED 2026-10-11 20:5xZ for the next merge after the REPAIRED-SPELLING
ATTESTATION ship — `tkExact` **40.19 -> 40.20**, band **40.19-40.21**, and
NOTHING ELSE MOVES.** The change is build-side and writes no store, but it added
**71 keys** to `sec-tickers.js` and `tkExact` reads that table, so this is the one
coverage key it can touch. **DERIVED IN THE METRIC'S OWN POPULATION**, which is
the recorded correction: `audit-data.mjs:840` samples `ackHash(ack) % 20` over
every CONFIDENT entry and applies NEITHER the serving condition NOR the publish
gate, so a registration built from a published+served row count under-predicts
it. The metric's own lookup chain was transcribed and run over the identical
sample with BOTH tables: **87,106 sampled rows, BEFORE 40.19 (35,009 rows) —
which reproduces #640's shipped figure to the digit, the control that it IS the
metric — and AFTER 40.20 (35,014 rows)**, a move of 5 sampled rows = +0.0057
points, which crosses the printed rounding boundary (40.1913 -> 40.1971). The
band is one hundredth either side only because the store moves hourly and a
sampled row either way re-rounds it; anything outside means the table moved more
than the 71-key diff measured. `tkComparable` **3.41** and `tkSampled` **87,106**
unchanged, measured with both tables (the generator ships assertions only, so a
comparable cannot be added), `tkShare` 25.12 (it asks `fundTickerInfo` one
argument on the bare name and never reads this table), confident 60,182, match
43,312, vesting 53,023, vestQuote 5,373, entries 65,495, HIGH 4, WARN 556,
overshoot 370, overshootTrust 12, aggRow 114, `dl` 93 and **pv 203** all
unchanged — no store is written and `PARSER_VERSION` does not move. A `dl` rise
means the EFAST2 bucket grew.

**DELIVERED AND VERIFIED BY #640 (`success`, 18:12-18:21Z on `4517031b`, data
commit `6e95f852`, mirrored to main) — THE REGISTRATION HELD ON THE POINT
ESTIMATE: `tkExact` **39.04 -> 40.19**, dead centre of the registered
40.17-40.21, and of the line's 35 keys EXACTLY ONE MOVED, compared
programmatically rather than by eye.** `tkComparable` 3.41, `tkSampled` 87,106,
`tkShare` 25.12, confident 60,182, match 43,312, vesting 53,023, vestQuote
5,373, entries 65,495, HIGH 4, WARN 556, overshoot 370, overshootTrust 12,
aggRow 114, `dl` 93 and `pv` 203 all unchanged. **This block used to end "SO
THERE IS NOTHING PRE-REGISTERED AND PENDING" and that is SUPERSEDED by the
20:5xZ registration at the top of this section** — a sentence like that is true
only until the next ship, and leaving it up makes the file assert both.
*This is the first registration since the metric-population correction, and it
landed on the nose where the two before it missed high by 0.017 and 0.02 — which
is the evidence that the correction was the right one: a coverage-key prediction
derived in the key's OWN population (`tkSampled`, printed on the trail) and run
through the metric's own transcribed lookup chain, with the BEFORE figure
reproducing the shipped one as the control that the transcription IS the metric.*

**ORIGINAL REGISTRATION, kept because it is what was predicted:**

**PRE-REGISTERED 2026-10-11 17:0xZ for the next merge after the CAPITAL GROUP
ABBREVIATION ship — `tkExact` **39.04 -> 40.19**, band **40.17-40.21**, and
NOTHING ELSE MOVES.** The arm is build-side and writes no store, but it added
**4,575 keys** to `sec-tickers.js` and `tkExact` reads that table, so this is
the one coverage key it can touch. **DERIVED IN THE METRIC'S OWN POPULATION,
which is the correction recorded one hour earlier**: `audit-data.mjs:840`
samples `ackHash(ack) % 20` over every CONFIDENT entry and applies NEITHER the
serving condition NOR the publish gate, so a registration built from a
published+served row count under-predicts it — the Admiral ship predicted
+0.025 and delivered +0.042. So the metric's own lookup chain was transcribed
and run over the identical sample with BOTH tables: **87,106 sampled rows,
1,000 of which move**, BEFORE **39.04** — which reproduces #638's shipped
figure, the control that it IS the metric — and AFTER **40.19**. Anything
outside 40.17-40.21 means the table moved more than the row-level diff
measured. `tkComparable` **3.41** and `tkSampled` **87,106** unchanged (the
generator ships assertions only, so a comparable cannot be added), `tkShare`
25.12, confident 60,182, match 43,312, vesting 53,023, vestQuote 5,373, entries
65,495, HIGH 4, WARN 556, overshoot 370, overshootTrust 12, aggRow 114, `dl` 93
and **pv 203** all unchanged. A `dl` rise means the EFAST2 bucket grew.


**DELIVERED BY #638 (`success`, data commit `d49b5694`) AND THE BAND WAS MISSED
ON THE HIGH SIDE BY ONE HUNDREDTH — `tkExact` **39.00 -> 39.04** against a
registered 39.02 (band 39.02-39.03), with every other key on the 35-key line
BYTE-IDENTICAL. THE ARM IS INNOCENT AND THE METHOD WAS WRONG.** Attributed in
the metric's own population: **38 sampled rows carry an added key, 1 refused by
the render-time vehicle gate, 37 newly resolve = 0.042 points**, which is the
observed move entire. Both controls hold — the key diff reproduces the ship's
own ADDED 315 / REMOVED 0 / CHANGED 0, and the transcribed sample reproduces
the trail's own `tkSampled` 87,106 — and all 37 rows were read, every one a
genuine houseless Admiral row (`Wellesley Income Fund Admiral` -> VWIAX on
$559,674,579).
***THE CAUSE IS A RECORDED RULE RUNNING THE OTHER WAY. `audit-data:840` samples
`ackHash(ack) % 20` over `e.confident` entries and applies NEITHER the serving
condition NOR the publish gate, while the registered 425 is published+served***
— so the arm lands on 38 sampled rows where the reader-facing arithmetic
predicts 21. This file records five times that *a measurement of what a page
PUBLISHES must apply every condition the page applies*; the inverse was
unwritten: ***a prediction of what a METRIC will report must apply exactly the
conditions the METRIC applies, no more.*** Derive a coverage-key registration
from the key's own population — for `tkExact` that denominator is PRINTED ON
THE TRAIL as `tkSampled`, so it never needs guessing. **SO THERE IS NOTHING
PRE-REGISTERED AND PENDING.** `docs/accuracy-log.md` 2026-10-11 (16:0xZ).

**ORIGINAL REGISTRATION, kept because it is what was predicted — and the band
is kept tight deliberately: writing "anything above 39.03 means the table moved
more than the row-level diff measured" is what forced the attribution instead
of a shrug.**

**PRE-REGISTERED 2026-10-11 14:2xZ for the next merge after the ADMIRAL ship
(`4ae5198f`, mirrored to main 14:1xZ) — `tkExact` **39.00 -> 39.02**, band
39.02-39.03, and NOTHING ELSE MOVES.** The arm is build-side and writes no
store, but it added 315 keys to `sec-tickers.js` and **`tkExact` reads that
table** (that is what the 08:1xZ metric fix wired in), so this is the one
coverage key it can touch: 425 published+served rows of 1,721,920 is 0.0247%,
which over the 87,106-row sample is ~21 rows and +0.025 points. **Anything
above 39.03 means the table moved more than the row-level diff measured.**
`tkComparable` 3.41 (the generator ships assertions only, so a comparable
cannot be added), `tkSampled` 87,106, `tkShare` 25.12, confident 60,182, match
43,312, vesting 53,023, vestQuote 5,373, entries 65,495, HIGH 4, WARN 556,
overshoot 370, aggRow 114, `dl` 93 and **pv 203** all unchanged. A `dl` rise
means the EFAST2 bucket grew.
*This registration exists because a build-side asset is not a display-side one:
the flexPATH ship could register "nothing moves" only because `noPublicPrice`
gates `er` alone, and the recorded habit of reading that claim across to the
next ship is what the v202 15x miss cost.*

**DELIVERED AND VERIFIED BY #636 (`success`, 11:10:35-11:19:56Z, `02f9c12a`,
data commit `6187f386`) — THE REGISTRATION HELD IN THE STRONGEST FORM
AVAILABLE: the line is BYTE-IDENTICAL to its predecessor on all 35 keys,
compared programmatically rather than by eye.** `tkExact` 39.00, `pv` 203, HIGH
4, WARN 556, `dl` 93 and every other key unchanged — which is the whole safety
claim for a display-side fee suppression that writes no store. **SO THERE IS
NOTHING PRE-REGISTERED AND PENDING.** This also makes #636 an identical-line
merge, so the recorded identical-line run count is now one higher than its
19 — *and per this file's own rule that figure is RE-DERIVED, never
incremented*, so it stays at 19 until a measurement replaces it.

**AND THE VERDICT NEARLY WENT WRONG ON A STALE REF, WHICH IS WORTH THE LINE:**
my first `git fetch origin claude/… origin/main` passed `origin/main` where a
BRANCH NAME belongs, so the refspec was invalid, **`origin/claude/…` was never
updated, and the key-by-key diff I ran was over two lines that were BOTH
already on main** — it compared #634's line against #635's and reported
`tkExact` 38.99 -> 39 as though that were #636's delivery. The real #636 line
did not exist locally yet. *A diff of the wrong two lines reads exactly like a
diff of the right two*, and what exposed it was the reconcile step disagreeing
with the diff: `origin/main..origin/dev` printed EMPTY for a run that had just
committed. **Attribute a trail line by the COMMIT that introduced it
(`git log -- docs/coverage-history.jsonl`), not by its position in the file** —
that one command named 3bbe4983 at 10:17 as line 436's author and settled it.

**ORIGINAL REGISTRATION, kept because it is what was predicted — the flexPATH
fee suppression must move NOTHING on the coverage line.** It is display-side (`lib-disclose.mjs`'s `isCollectiveTrustName` plus
its app.js twin), writes no store, and `noPublicPrice` gates only `er` at
`app.js:4164`, so **no coverage key reads it**: `tkExact` 39.00, `tkComparable`
3.41, `tkSampled` 87,106, `tkShare` 25.12, confident 60,182, match 43,312,
vesting 53,023, vestQuote 5,373, entries 65,495, HIGH 4, WARN 556, overshoot
370, aggRow 114, `dl` 93 and **pv 203** all unchanged. A `dl` rise means the
EFAST2 bucket grew; anything else moving is the thing to investigate.

**DELIVERED AND VERIFIED BY #635 (`success`, 10:08:59-11:0xZ, `53c31984`) — THE
MEFS REGISTRATION HELD AT THE UPPER END OF ITS BAND: `tkExact` 38.99 ->
**39.00**, which is the predicted +0.007 (120 asserted rows of 1,721,920 =
0.007%, ~6 rows of an 87,106-row sample) rounded to the printed precision.**
Every other key on the line is byte-identical: plans 112,652 / fullForm 68,538 /
entries 65,495 / confident 60,182 / rk 63,916 / match 43,312 / vesting 53,023 /
matchQuote 5,396 / matchQuoteShown 1,849 / vestQuote 5,373 / lineups 59,833 /
roth 38,369 / HIGH 4 / WARN 556 / pv 203 at 99.9% / overshoot 370 /
overshootTrust 12 / aggRow 114 / tkShare 25.12 / tkSampled 87,106 /
tkComparable 3.41 / `ex` 0 / `dl` 93. *Nothing larger than 39.00 appeared, so
the regen moved exactly what the row-level diff measured.*

**ORIGINAL REGISTRATION, kept because it is what was predicted — the MEFS
ship's effect is at or below the printed precision: `tkExact` **38.99 -> 38.99
or 39.00**.** The table gains 120 asserted rows out of 1,721,920 published rows
(0.007%), and `tkExact` is a percentage over an 87,106-row sample, so the
expected move is ~6 sampled rows, +0.007 points. **Anything larger than 39.00
means the regen moved more than the diff measured.** `tkComparable` 3.41,
`tkSampled` 87,106, `tkShare`, confident 60,182, match 43,312, vesting 53,023,
vestQuote 5,373, entries 65,495, HIGH 4, WARN 556 and **pv 203** must all be
unchanged: no store is written.

**DELIVERED AND VERIFIED BY #634 (`success`, 09:01-09:0xZ) — THE REGISTRATION
HELD EXACTLY: `tkExact` **37.88 -> 38.99**, and `tkComparable` 3.41 /
`tkSampled` 87,106 / `tkShare` 25.12 / confident 60,182 / match 43,312 /
vesting 53,023 / vestQuote 5,373 / entries 65,495 / HIGH 4 / WARN 556 / pv 203
/ dl 93 ALL UNCHANGED.** Nothing else on the line moved, which is the whole
safety claim for a reporting-only change.

**ORIGINAL REGISTRATION, kept because it is what was predicted — `tkExact` 37.88 ->
38.99.** `audit-data`'s ticker split was blind to TWO of app.js's arms: `f.ftk`
(which the page reads FIRST) and the generated `sec-tickers.js` table (which it
reads LAST, 7,350 keys / 19,413 published rows). The copy loaded `fund-er.js`
alone. Both are now added in app.js's order, the SEC arm behind the SAME vehicle
gate the page applies. **`tkComparable` 3.41, `tkSampled` 87,106 and `tkShare`
all UNCHANGED, and every other key on the line unchanged** — no store is
written and `PARSER_VERSION` stays 203. Measured: the harness reproduces the
shipped 37.88 on 87,106 rows (the control that it IS the metric), `+ftk` 37.99,
`+sec` 38.88, both 38.99; the real audit printed 38.99 / 3.41 / HIGH 4 / WARN
556. `docs/accuracy-log.md` 2026-10-11 (08:1xZ).

**v203 IS COMPLETE, VERIFIED AND MIRRORED TO MAIN (`bb4bed5a` -> `97f7ae97`, a
MATCHED code/store pair). ITS REGISTRATION HELD EXACTLY, SO THERE IS NOTHING
PRE-REGISTERED AND PENDING.** Delivered on the complete store: `vesting`
53,115 -> **53,023 (falls 92**, registered 82-94), `vestQuote` 5,281 -> **5,373
(rises 92** — the fall and the rise are the SAME number, which is the registered
"QUOTE LOST 0", and 5,373 is inside the registered 5,363-5,375), confident
60,182 / match 43,312 / entries 65,495 / warn 556 all unchanged, **pv 203 at
99.86%**, `partial-store` cleared and **HIGH back to the baseline 4**.
**IT TOOK THREE RUNS AND BOTH FAILURES WERE OURS, NOT v203's** — #604's absent
`pdftotext` (68,865 filings read as nothing at a reported 99.7% coverage) and
#605's hung shard (ten binary spawn sites with no `timeout`). #607 finished the
residue. `docs/accuracy-log.md` 2026-10-09 (06:5xZ) and (10:3xZ).
**THE MIRROR'S `--force` WAS EARNED BY MEASUREMENT, NOT ASSERTED:** main carried
TWO scheduled data commits, and before forcing over them `plans-all` was shown
IDENTICAL (112,652 rows, 0 only-on-main — the real "discards fresh filings"
hazard), `mtias`/`plans-list`/`fee-percentiles` identical, the coverage trail a
strict SUPERSET (0 main lines absent), `mirror-gate` plan-keyed at 0 plans / 0
participants, and the lineup index moving on **bit 16 alone across 122 acks with
bit 1 (has a lineup) withdrawn on ZERO**. `--force-data` was NOT used: the data
gate passed on its own, so the check that exists to stop a menu vanishing stayed
armed. *mirror-gate is lineup-keyed and does not cover the six non-lineup
stores, which is why the structural diff is a separate step.*
**CLOSED 2026-10-09 13:3xZ — 122 acks cleared bit 16 where the registration said
123, and the gap is a POPULATION MISMATCH, not a residue. My recorded guess was
WRONG.** Re-derived from the pre-v203 store at `7cde73d7`, the condition
(labelled `Immediate*` AND the stored quote accepted by
`accelerationOnlyVesting`) reproduces at **exactly 123** — the registration's
figure holds — of which **122 carried bit 16 and ONE did not**:
`20260721102318NAL0008598403001`, index value **5** (bits 1+4, lineup +
features), labelled **`"Immediate (varies by hire date per the filing)"`**. All
122 that carried the bit cleared it; **0 still set**. So 122 is complete and the
index is RIGHT to withhold the bit — a plan whose vesting varies by hire date
should not carry an "immediate vesting" badge. **The guess recorded here (one of
the 123 sitting in the 46 pv-202 acks) was refuted first by `accelLabelled`
reading 0** — no plan still carries the label anywhere — *and the real cause is
the recorded class of error one more time: the 123 is ENTRY-keyed and the 122 is
INDEX-BIT-keyed, so two counts of "the same" population answer different
questions.* `docs/accuracy-log.md` 2026-10-09 (13:3xZ).

**`PARSER_VERSION` is 203: `Employer-money vesting: Immediate` is
withheld where the sentence that would set it states only an ACCELERATION
TRIGGER — 123 plans / 59,316 ppl, which is the SAME defect v202 fixed for the
GRADED phrasing (ninth instance of *a fix for one phrasing of a class is not a
fix for the class*).** The oracle is `lib-quote`'s shipped
`accelerationOnlyVesting`, so the label gate and the display's acceleration note
are ONE predicate and cannot contradict each other.

**THE TOUCHABLE POPULATION IS BY CONSTRUCTION, NOT BY SAMPLE — and naming the
disjunct is what v202's 15x miss cost.** The arm fires inside the `IMMED`
branch, which stores that very sentence as `vestingText` and `break`s, so for
any entry labelled `Immediate` by it the STORED quote IS `cap(s)`: a verdict can
move only where `accelerationOnlyVesting` accepts the stored quote. Over all
65,495 lineup entries (trust acks and non-confident included), that is **123 /
59,316 — 0.82% of the 15,003 `Immediate*` entries — and 0 reach the label by
v96's dated-superseding route**, the one other writer of `"Immediate"`. The
whole-store ceiling and the reader-facing figure are the SAME 123, which is the
control that nothing hides in a trust.

**TWO PUBLISHED THINGS MOVE, and both are registered:**

| | ceiling |
|---|---|
| labels that stop saying `Immediate` | **exactly 123** |
| of those, label WITHDRAWN (quote retained) | **82–94**, point est. ~91 |
| of those, label REPLACED by the real schedule from the same filing | **29–41** |
| `vesting` on the coverage line | **FALLS 82–94** — the fall IS the improvement |
| `vestQuote` | **RISES by the same 82–94**, 5,281 -> 5,363–5,375 |
| `vesting-quote-test` `accel class` | 59 -> **141–153** plans, ~90,000 ppl |
| `vesting-quote-test` `accelLabelled` | 123 -> **29–41** |
| `WITHHELD` | **32**, unchanged — no quote is lost |
| QUOTE LOST | **0** |

Everything else on the coverage line must be unchanged except `pv` 202 -> 203 at
~99.9% (`dl` 48 or higher; a rise means the EFAST2 bucket grew). The fall is
inside `audit-data`'s −150 vesting tolerance, so **no `reparse-regression`
HIGH** — if one appears, the guard reached further than the replay predicted.

**NAMED SET.** Relabelled: `20260731105946NAL0021349123001` (Arcosa, 5,875, ->
**2-year cliff**, quoting a sentence that was in the filing all along),
`20251015163726NAL0005439857001` (Weather Shield, 1,261, -> 6-year schedule),
`20251023060840NAL0005718002001` (Titus-Will, 1,079),
`20260917090038NAL0005170288001` (Collins Pine, 950),
`20251014143800NAL0004251888001` (Osf International, 945). Withdrawn:
`20260803211832NAL0001051744001` (Ambrosia Qsr, 2,514),
`20251014082720NAL0001114643001` (Golf & Tennis Pro Shop, 2,197),
`20251003075018NAL0002895346001` (Quality Oil, 1,995),
`20260715104425NAL0002846225001` (Producers Dairy, 1,553),
`20250120103659NAL0001351219001` (Resurgens, 1,529).

**Measured by replaying the REAL extractor on all 123 real filings**, v202 vs
v203 in one process: the v202 replay reproduces the stored label on **111 of
123** (the control that the harness's inputs are production's inputs), and of
those 82 are withdrawn / 29 relabelled / **0 keep the label / 0 lose the
quote**. **12 plans / 2,974 ppl are PREDICTED, NOT MEASURED** — production reads
their notes through OCR and local `pdftotext` yields no label under either
version, which is the entire width of the 82–94 range. Control: 83
Immediate-labelled plans the guard must not touch (25 ranked largest + 60 drawn
uniformly, seeded, from the other 14,878) move **0 cells**.

**THE FIRST DRAFT WAS A `labelBlocked` ARM AND IT COST 107 PLANS / 53,317 PPL
THEIR BEST SENTENCE** — those guards `continue` where the `IMMED` branch stores
the quote unconditionally and `break`s, so the acceleration clause was displaced
by *"The method for crediting vesting service … is based on vesting periods of
service."* **No count showed it; reading the moved quotes did.** Sixth instance
of *blocking a wrong ANSWER must never suppress the honest EVIDENCE*, and the
first by DISPLACEMENT rather than omission. `docs/accuracy-log.md` 2026-10-09
(04:xxZ).

**AND THE NEW SPECIMEN'S FIRST RUN EXPOSED A GATE PASSING FOR THE WRONG REASON
SINCE AUGUST.** `parser-gate.mjs` picked its "other feature" key as
`k !== "match" && k !== "vesting"`, so **`quote` fell into the generic-feature
branch** — a false FAIL for the new `{vesting: null, quote: true}` pin, and a
false PASS for the v82 pin `{vesting: null, quote: null}`, where
`got === want` is `null === null` and the specimen asserted NEITHER its label nor
its quote while printing `GATE OK` for two months. Fixed with
`&& k !== "quote"`. **The tell was printed on every run — that line read
`quote=(none)` with no `vesting=` in front of it, where every other vesting
specimen prints one.** *When a fixture table dispatches on which KEYS are
present, a new key combination tests the DISPATCHER, not only the parser.*

**v201 LANDED (#577, `success`) AND ITS REGISTRATION HELD — every coverage
figure identical, `pv` the only move. Its reader-facing figure UNDER-predicted:
WITHHELD came in at 34 where 36 was registered, because production's OCR path
read candidate sentences my local `pdftotext` cache did not contain** (Pacific
Coast's new quote carries the OCR garble `Oahwhn =`, which is the evidence).
Delivered **7 plans / 49,307 ppl**, not 5 / 47,462: the named five plus Atos
Syntel (1,596, a 50%/2yr -> 100%/3yr schedule) and Pacific Coast (249, a
0/20/40/60/80/100 ladder), both read and both genuine. 7 left the withheld set
and **0 joined**. `docs/accuracy-log.md` 2026-10-04 (22:0xZ).

**ORIGINAL REGISTRATION, kept because it is what was predicted:**
`PARSER_VERSION` is **201**: the vesting quote fallback now asks the shipped
display guard, so a guard-ACCEPTED sentence may displace a guard-REJECTED stored
one. The upgrade cannot set a label and never blanks a quote, and
`audit-data`'s `vestQuote` counter counts STORED quotes without a label — the
same 41 plans before and after — so **every figure on the coverage line should be
unchanged except `pv` 200 -> 201 at ~99.9%** (`dl` 48 or higher; a rise means the
EFAST2 bucket grew).

**The delta is observable only two ways, deliberately:** run
`node scripts/vesting-quote-test.mjs` against the new store and the WITHHELD
count must read **36, not 41**; or read the five pages. Named set:
`20240929141849NAL0004592849001`, `20250109085944NAL0020210736001`,
`20251001091207NAL0012969233001`, `20251010070201NAL0007739473001`,
`20251015161406NAL0002733715002` — **5 plans / 47,462 ppl, of which Vensure
Employer Services is 42,571.** A coverage line that moves anything else is the
thing to investigate. `docs/accuracy-log.md` 2026-10-04 (21:0xZ).

**v202 LANDED (#579, `success`) AND IS MIRRORED TO MAIN** (`a99e3489` ->
`7d5a83fe`, fast-forward, matched code/store pair). **THE NAMED SET HELD
EXACTLY — WITHHELD 34 -> 32, both Polsinelli acks, 0 joined, 0 lost, 0 labels
moved anywhere in the store — AND ONE REGISTERED FIGURE WAS WRONG: `vestQuote`
5,178 -> 5,281.** Delivered **103 plans / 93,512 ppl gaining a quote** plus 11
plans / 16,539 ppl where the reader sees a different sentence, against a
registered 7 plans and "0 published quotes changed".
**THE CAUSE IS NOT v201's (a cached-extraction harness) — I REUSED v201's
SAFETY ARGUMENT ON A MECHANISM IT DOES NOT DESCRIBE.** v201's "a published
quote can never change, so the touchable population is exactly the 41" holds
because its only writer sits behind `vestingQuoteUpgrade`; **v202's arm fires
on the FIRST-WINS disjunct `!out.vestingText`**, so it is a new WRITER inserted
into a first-wins chain and the touchable population is every filing with a
spelled-out graded schedule — 69,046 acks, not 364. Direction verified both
ways (12 of 12 ranked, **14 of 14 on a uniform seeded draw**).
`docs/accuracy-log.md` 2026-10-05 (00:1xZ).

**ORIGINAL REGISTRATION, kept because it is what was predicted:**
`PARSER_VERSION` is **202**: `lib-4i:7417`, the guard that stops a GRADED
schedule being labelled "Immediate", was a bare `continue` and discarded the
SENTENCE with the label — the FIFTH instance of *blocking a wrong ANSWER must
never suppress the honest EVIDENCE* (v82, v83, v84, v86/87), where every sibling
guard in that loop sets `blockedButQuotable` for exactly this reason. Same
registration shape: **coverage line unchanged except `pv` 201 -> 202**, and
`vesting-quote-test`'s WITHHELD count must read **34, not 41**. Total delivery
**7 plans / 50,904 ppl** (v201's 5 plus Polsinelli Pc ×2 / 3,442), 0 published
quotes changed, 0 lost, 0 labels moved; corpus control 265 identical.
**#577 HAS LANDED, so v202 is dispatched.** The work list is **69,046 acks**:
the per-ack `pv` is 201 (`fetch-4i:441` writes each shard's own constant), so
the tree's 202 re-parses everything.
**AND DO NOT READ THE TRAIL'S `pv` AS THE STORE'S VERSION FOR #577 — it says
202 for data v201 produced.** The merge job resets to the latest branch tip, so
the `[skip ci]` v202 commit that landed 24 minutes before #577's merge was in
the tree it read. **`[skip ci]` is not the defect — it is what kept #577
alive** — the defect was a summary field reading a mutable tree, and
`audit-data` now writes the dominant PER-ACK pv instead.
***And my first reading of that was wrong and alarmist: I concluded the work
list was EMPTY and v202 a no-op.*** A version label on a derived summary is not
the version in the data. `docs/accuracy-log.md` 2026-10-04 (21:4xZ) and (22:0xZ).

**VERDICTS are in `docs/accuracy-log.md`, not here.** This block went stale five
times by accumulating them; the log holds 700 dated entries and every
bullet in the Open list points into it.

### Open, in rough order of people affected

**STANDING OWNER DECISION, 2026-11-05 — A FEE MAY BE WITHDRAWN WHERE IT CANNOT
BE SOURCED.** Asked directly and answered YES: where we have evidence a
published expense ratio is wrong and no replacement figure can be sourced, the
cell is **blanked**, not kept. *A blank is honest; a wrong number reads as
knowledge.* **So every fee family below is unblocked ON THAT QUESTION** — the
fabricated stable-value 0.35, the generic estimate pre-empting an issuer figure,
the American Funds R-6 inference, the one-ticker-two-fees class, the share-class
fee families — and a session no longer needs to ask before withdrawing one.
**What has NOT changed, and still gates each ship:** the differential through
BOTH copies of `renderRow` with row membership and `star` priced; a seeded
uniform draw read by hand with each row's filed TYPE printed; the serving
condition and the publish gate applied before any reader figure; and an
accuracy-log entry. ***And withdrawal is not re-pricing: a fee is SOURCED, never
derived.*** A replacement goes through `data/fund-facts.json` via the
`fund-facts` agent with a source URL and an as-of date, never from a pattern,
never from memory. Where a figure IS sourced it outranks the estimate — that
shipped 2026-11-05 and 92 funds are live.
**The direction is one-way: this licenses REMOVING a claim, never adding one.**
A ship that would newly PUBLISH a fee where the page shows none is a different
decision and is still the owner's.

**OWNER-GATED — a session must not start these unasked.** Each moves millions of
published cells:
- A filing stating a share class the registry registers under that exact name,
  where the page publishes a DIFFERENT class's symbol **and its fee**: 5,929
  rows / 4,837 plans / **11,144,696 ppl** / $44.9B. Errs in BOTH directions, so
  no blanket correction is available. Recommendation: correct the symbol on the
  exact-match population and WITHDRAW the fee rather than carry the other
  class's, with `fund-facts` filling per-class figures as they are sourced.
  **LARGEST NAMED INSTANCE, FOUND BY THE 20:07 DRAW: Insperity Holdings,
  231,912 ppl**, publishes `Dodge & Cox Stock Fund (X)` as **DODGX ASSERTED at
  0.51** on $439,033,697 (4.8% of its menu) where this file already records
  DODIX/DODGX/DODFX as **Class I**. **The control is one row away in the same
  menu:** `T. Rowe Price Mid-Cap Growth Fund (I)` publishes **RPTIX**, the I
  class exactly as filed — so the resolver honours a stated class it carries
  and falls back to a different class **silently, with no asterisk**, when it
  does not. `docs/accuracy-log.md` 2026-10-04 (20:4xZ).
  **AND ITS "ERRS IN BOTH DIRECTIONS" BLOCKER DOES NOT APPLY TO ITS LARGEST
  SUB-CLASS — SIZED 2026-10-11 11:4xZ AT 3,169 published+served rows / 1,865
  acks / 1,865 plans / 9,106,424 ppl / $50,375,541,195, EVERY ONE ASSERTED, and
  the inverse direction measured 0 of 3,169 over the whole population.** Keyed
  on the filing stating PLAIN Institutional while the page publishes a symbol
  the registry classes as a RETAIL class, with the registry supplying both
  verdicts: the published symbol's own `className`, and that the same SERIES
  registers a bare Institutional class with a different ticker. 3,036 publish a
  FEE as well. **That is the decision-relevant fact: the parent item is gated
  because a blanket correction errs both ways, and this 9.1M-reader slice of it
  is one-directional by measurement rather than by assumption** — so the
  recommendation the parent already records (correct the symbol, WITHDRAW the
  fee) has no counterexample to trade against here.
  **FOUND BY THE 11:07 DRAW, whose witness is one menu rather than one row:**
  CohnReznick Llc (5,420 ppl, ack `20251114144752NAL0001553859001`) states
  Institutional in THREE spellings — `Vanguard Small Cap Index I`,
  `… Total Intl Stock Index Instl`, `… Total Bond Market Index Inst` — and
  publishes **VSMAX / VTIAX / VBTLX**, the Admiral class, on all three
  ($84.8M, 11.4% of its menu), while two rows away `Vanguard Institutional
  Index Fund` -> VINIX and `Dodge & Cox Stock Fund - I` -> DODGX are correct.
  *The spelling is not the discriminator and neither is the house* — six
  Vanguard index series carry 2,925 of the rows (VBTLX->VBTIX 769,
  VSMAX->VSCIX 624, VIMAX->VMCIX 540, VTIAX->VTSNX 496, VEXAX->VIEIX 310,
  VTSAX->VITSX 186) and 237 more are OAKIX->OANIX, FIHLX->FIHBX,
  GVMXX->SAHXX, VVIAX->VIVIX, VIGAX->VIGIX, VTMGX->VTMNX, FMPXX->FNSXX.
  Largest: Accenture Llp 112,414 ppl at $1,175,002,940; Twdc Enterprises
  193,570 ppl; Mount Sinai on two rows; Justworks 163,323 ppl publishing a
  **0.1** generic estimate on a stated Institutional row.
  ***DO NOT CARRY MY FIRST RUN'S 3,196 rows / 9,434,798 ppl / $58,807,332,725 —
  IT IS WRONG BY 328,374 PEOPLE AND $8.4B, AND IT INVENTED A SECOND
  DIRECTION.*** Its filed-name filter refused `plus` and not `Pls`, `Select` or
  `Inst+`, so filings stating Institutional PLUS or Institutional SELECT were
  admitted with the BARE Institutional class named as their target — which is
  where Kaiser's $4.19B row and the whole `VFIAX->VFFSX` family came from — and
  its target was "the first `className` containing institutional", which is
  order-dependent on the several series registering Institutional, Plus AND
  Select. ***A screen for a stated share class must refuse every OTHER tier of
  the same class, or the rows it admits are rows whose named TARGET is
  wrong*** — and the tell was in its own print: three of its fourteen largest
  rows read `Instl Pls` or `Institutional Select Shares` in a column headed by
  a bare-Institutional target. The tightened target must be the bare class and
  must be UNIQUE, which abstains on 0 rows today and is kept as the condition
  that makes the pair column mean something.
  Predicate controls run before the walk (6 must-keep incl. the pin's three, 5
  must-refuse each naming the tier it refuses). **The fee is NOT re-priced
  anywhere here** — *a fee is SOURCED, never derived*, and `fund-facts.json`
  holds no per-class Vanguard figures. `docs/accuracy-log.md` 2026-10-11
  (11:4xZ).
- **OUR OWN STORE CONTRADICTS OUR OWN PAGE — 5,692 rows / 3,860 plans /
  8,197,880 ppl / $50.7B, and 0 of 42 rows read favour the page (22 of them
  drawn PARTICIPANT-WEIGHTED AT RANDOM).** The parser stores a share-class-
  correct symbol in `stk`/`ftk`; the display chain prefers its own resolver and
  reaches `f.stk` only as a last resort, so the page publishes a DIFFERENT class
  of the same fund. Bank of America's `WELLINGTON FUND INVESTOR SHARES`
  (**246,394 ppl**) is stored `VWELX` and published `VWENX`; Cleveland Clinic's
  `FID CONTRAFUND K6 A` ($619.0M) is stored `FLCNX` and published `FCNTX`;
  Bayada (50,157 ppl) files `PIMCO Total Return II Institutional`, stored
  `PMBIX`, published **`PTTRX`** — a different FUND, not a class.
  **THIS IS NOT THE ITEM ABOVE IT and the difference is the point:** that one is
  keyed on the REGISTRY registering the stated class and is blocked because it
  *errs in both directions*; **this one is keyed on two of our own fields
  disagreeing, needs no registry witness, and is one-directional on every row
  read.** `app.js:2035` already names both of the examples and defers the fix —
  *read the shipped COMMENT, not only the shipped guard* — so what is new is the
  number and the direction. **The blocker is the FEE: `fundER` is called on the
  NAME and never on a symbol**, so correcting the symbol alone leaves the
  expense ratio priced to the wrong class and the two cells disagreeing.
  Owner's call. `docs/accuracy-log.md` 2026-10-03 (11:3xZ).
- The fee pre-emption: a generic estimate published where the ISSUER cell
  supplies a house-specific one — 40,229 rows / 8,330 plans / **13,274,448
  ppl**. Errs both ways (issuer higher on 8,723, lower on 31,506). 7,116
  distinct (issuer, name) pairs unread.
  **RE-DERIVED BY THE 21:07 DRAW AND IT IS THE SAME CLASS — eighth queue entry
  re-measured rather than read.** Asking the resolver for the string the page
  PRINTS reads 68,762 rows (composed LOWER 34,291, HIGHER 9,090, plus 22,904
  blank -> priced and 2,477 priced -> blank the recorded screen did not count);
  the directional split matches to within a few percent. **DO NOT CARRY THAT
  SCREEN'S 108,030,524 ppl — it is wrong by ~8x**, having summed a plan's
  participants once per ROW; 93% of the weighted universe should have been
  refused on sight.
  **LARGEST NAMED INSTANCE, and a SHARPER sub-case needing no house judgment:
  Boeing (209,633 ppl)** publishes `iss "MFB NT COLLECTIVE LONG-TERM GOVT B"` ·
  `name "INDEX FUND-NON-LENDING"` at **0.1 on $159,373,222** — ONE fund name cut
  mid-word across the two columns — while rows 3, 5 and 8 of the same menu carry
  the undamaged name and publish **0.05**. `fundERRow` (`app.js:2356`) prices
  `f.name` alone and passes the issuer to `issuerPricedER` SEPARATELY, so the fee
  comes off the fragment. Composing the two cells here is not a judgment about
  house-specific pricing, it is reading the name the filing gives.
  `docs/accuracy-log.md` 2026-10-04 (21:5xZ).
- **THE CREF VARIABLE-ANNUITY-ACCOUNT CLASS — SIZED 2026-10-09 18:4xZ, NOT
  SHIPPED, AND THE QUEUE'S OWN FRAMING WAS THE FIRST THING REFUTED: 15,028
  published+served rows / 2,094 entries / 4,510,106 ppl / $81,796,462,796**, of
  which **4,672 rows / 2,010,652 ppl / $32.6B publish shown TYPE `Mutual
  fund`** and **3,559 rows / 2,008 entries / 4,187,734 ppl / $9.17B publish a
  pattern-table FEE**. A seeded uniform draw of 24 reads **24 of 24 genuine**.
  **"Names cut down to an asset-class word" IS NOT A DEFECT — the asset-class
  word IS the product's name**; a screen for exactly that shape reads 3,590 rows
  / 2,141,225 ppl and its members are `CREF Stock` (NYU at 8.3% of its menu,
  Brown at **20.1%**), `CREF Growth`, `CREF Social Choice` — the accounts' own
  names. *A name that is short is not thereby a name that was cut.*
  **THE REGISTRY IS ALREADY IN THE REPO:** `sec-funds.json` registers EIGHT
  accounts as `COLLEGE RETIREMENT EQUITIES FUND :: <X> Account`, classes R1-R4,
  with symbols (QCSTRX…QCMMFX), and **0 TIAA/Nuveen registrants have a series
  named bare `Stock` or `Growth`** — which is what convicts MGB's rows. Several
  filed names are the RETIRED ones (Stock -> Total Global Stock, Equity Index ->
  S&P 500 Index, Bond Market -> Core Bond), so this is the Oppenheimer/Spartan
  shape too: *a rename is a FACT that must be SOURCED.*
  **THE FEE IS GENERIC-PATTERN LEAKAGE AND THE CONTROL IS INTERNAL** — the same
  eight accounts in the same menus publishing NOTHING: priced are Money Market
  1,989 @ 0.2, Equity Index 1,608 @ 0.06, S&P 500 Index 353 @ 0.03, Growth 144 @
  0.1 (the three that collide with `fund-er.js:498`'s index/money-market
  patterns), while Stock 1,799 rows / **$35.5B**, Growth 2,349, Social Choice
  2,108, Core Bond 2,103, Global Equities 1,878 and Inflation-Linked Bond 1,796
  are blank. `fund-er.js:1451`'s `pooled` veto lists `tiaa traditional` and
  **does not list `cref`**. And the recorded asymmetry again: the TICKER column
  refuses these on 15,027 of 15,028 rows and the FEE column does not.
  **THE DRAW'S OWN HEADLINE FEE CANNOT BE CONVICTED:** MGB's `EQUITY INDEX` at
  0.06 / $140,358,000 is ambiguous because `TIAA-CREF FUNDS :: Nuveen Equity
  Index Fund` is a registered fund priced near 0.06 and the issuer cell says
  `TIAA-CREF Funds`. The convictable harm on that page is the TYPE on three
  rows; the fifth row, `Global Quality Equity`, **has no house token anywhere**
  and belongs to the no-fund-identity class — the first must-see fixture failing
  was that finding.
  **DO NOT CARRY the ambiguous half as shippable: 1,576 rows / 855,717 ppl**
  where the house is only `TIAA-CREF`/`TIAA` is MIXED three ways on a uniform
  draw (13 of 24 are **`TIAA Access` T3/T4 sub-accounts** — the same vehicle
  defect under a THIRD brand, SIZED AND PART-SHIPPED 2026-10-09, see the entry
  below; 4 are real TIAA-CREF registered funds).
  **THREE SCREENS OF MINE WERE REFUTED, all by reading members:** a bare `CREF`
  token alone takes **474** `CREF LIFECYCLE INDEX 2040 INST` rows (registered
  mutual funds, caught by a must-NOT-SEE decoy); a house witness read from the
  ISSUER cell takes **464** rows because *the issuer cell routinely holds the
  CUSTODIAN* (`Nuveen Equity Index R6` =TIEIX, `JP Morgan Large Cap Growth R6`)
  — **the tell was an implausible fee spread, 0.44/0.71/0.6/0.55, inside a
  supposed single-product class, and only READING all 123 ticker rows showed
  it**; and the class-word framing above. Per-condition necessity measured over
  the live pool: account-name blocks 15,366, Lifecycle refusal 157, other-house
  refusal 464 — none decorative.
  **WHY IT IS THE OWNER'S CALL, and the first reason is a PIN:**
  `lib-disclose.mjs:3995` lists `CREF Money Market Account` as a must-KEEP decoy
  whose comment says firing on it *"would withdraw a real vehicle's expense
  ratio"* — somebody already considered one route to this cell and pinned
  against it. The fee half is 4.19M readers and belongs with the stable-value
  and fee-pre-emption families (*a fee is SOURCED, never derived*; the honest
  replacement is per-class figures from `data/fund-facts.json`, which do not
  exist). The type half is the shape `lib-disclose.mjs:2950` already repaired for
  the filer's own `annuity contract` phrasing on 186 rows — **tenth instance of
  *a fix for one phrasing of a class is not a fix for the class*** — and
  withdrawing `Mutual fund` needs new display wording, so a guard and the claim
  it licenses are one change. Both are display-side; `PARSER_VERSION` stays 203.
  `docs/accuracy-log.md` 2026-10-09 (18:4xZ).
  **AND THE GENERAL FORM — ANY INSURER IN THE ISSUER CELL — WAS SIZED AND
  REFUTED 2026-10-09 20:2xZ. Do not rebuild it.** Legal-entity vocabulary only,
  type cell naming no vehicle, a fee published: 12,698 rows / 2,597 plans /
  2,843,940 ppl / $15.9B — but its top 30 is **two already-gated families** (the
  0.35 stable-value item, and the `Fidelity Freedom Index <vintage> Instl Prem`
  ladder at 0.12 under Empower), and the new residue that ASSERTS a registered
  symbol is 4,310 rows / 746 plans / 628,589 ppl. **`data/fees/NN.json`'s
  `a: {cm,fe,cr}` is a free Schedule A witness (64,472 acks, 9,910 carry one)
  and it corroborates only 51.4%** — so *the issuer cell's evidential value is
  now PRICED at approximately nothing*, the third and first-quantified instance
  of **the issuer cell routinely holds the CUSTODIAN or PLATFORM**. The seeded
  draw says why, 20 of 20: every row names a RETAIL fund with its share class
  stated (`Admiral`, `R-6`, `R3`, `Investor Shares`), and **a separate account
  has no such class** — the insurer is the platform and the symbol and fee are
  right. *A witness keyed on the PLAN cannot settle a question about a ROW*: the
  Schedule A is TRUE and attaches to the menu's stable-value row, not the one
  being judged. **Survives, unsized:** a name carrying the insurer's OWN prefix
  (`TA Vanguard LifeStrategy Mod Gr`, VSMGX at 0.1) — and the record already
  calls a wrapper lead correct as filed, so it needs the registry, not a wider
  screen. `docs/accuracy-log.md` 2026-10-09 (20:2xZ).
- **THE `TIAA Access` VARIABLE-ANNUITY SUB-ACCOUNT FAMILY — SIZED 2026-10-09
  21:4xZ at 15,005 published+served rows / 963 entries / 963 plans / 737,940
  ppl / $2,570,145,886, and the ASSERTED-TICKER HALF IS SHIPPED.** The queue
  named this unsized at "13 of a 24-row draw inside a 1,576-row residue": it is
  **10x that**, because *a class spotted inside another class's residue is sized
  by that residue's conditions, not by its own.* `entries == plans == 963`, so
  no trust resolution is in play. **SHIPPED: one token in `fund-er.js`'s
  `pooled` veto beside `tiaa traditional` — 13 rows / 11 plans / 10,967 ppl /
  $2,689,702 stop ASSERTING a registered fund's symbol** (7 rows / 4,490 ppl
  withdraw VWENX and DODFX, 6 rows / 7,358 ppl go asserted -> **TRLGX\***), with
  ticker GAINED 0 / SWAPPED 0 / **fee changed 0** / name 0 / shownType 0 and a
  341,327-row non-candidate control differing on 0. **One surface by
  construction:** `build-seo-pages.mjs` has 0 references to `fund-er`/
  `lookupTicker`/`fundTickerInfo`, so the regenerate-and-diff control is
  INAPPLICABLE rather than skipped. `PARSER_VERSION` stays 203.
  **IT HAD TO BE THE NAME AND COULD NOT BE THE TYPE CELL — our own store files
  ONE product FOUR ways, so the page's verdict was decided by WHICH PLAN FILED
  THE ROW.** `TIAA ACCESS NUV INTL EQUITY T4` (385 rows) and the seven next
  most common products each appear under all of `Pooled separate account`,
  `Separate account`, `Mutual fund` and blank; **651 of 2,399 distinct product
  names are filed as a separate account by at least one plan.** The control is
  one page from the defect: St. Paul's Schools filed a pooled separate account
  and published `TRLGX*`; Liberty Science Center filed the same product as
  `Mutual fund` and published **TRLGX asserted**. Registry witness:
  `sec-funds.json` has **589 TIAA/CREF/Nuveen rows and 0 of 29,406** series
  matching both `tiaa` and `access`. Decoys measured from the data, not
  imagined: of **8,714** distinct stored `tiaa` strings outside the family the
  token takes **0** (`TIAA Real Estate` 1,006, `TIAA Traditional` 509+474,
  `CREF Lifecycle Index` 474 registered funds) — which is why the anchor is the
  two-word phrase and not a bare brand.
  **STILL OPEN, OWNER-GATED, AND THE SHIPPED CHANGE DOES NOT TOUCH EITHER:**
  (a) **the FEE, 1,000 rows / 596 plans / 431,094 ppl / $126,559,648** — `er =
  star ? info.er : fundERRow(f)` prices the NAME on both branches, so
  Association Of Independent Maryland And Dc Schools still publishes Wellington
  Admiral's **0.17 on a row that now names no fund**, and Geisinger (27,871 ppl)
  publishes 0.03 on `TIAA Access S&P 500 Index`. Pure pattern leakage, 0.06
  ×503 / 0.1 ×343 / 0.2 ×65 / 0.03 ×31, and **53 of the 1,000 carry a filed type
  that DOES say separate account** — so the TICKER column now refuses this
  family on 14,990 of 15,005 rows and the FEE column still does not. Goes with
  the stable-value and fee-pre-emption families: *a fee is SOURCED, never
  derived*, and `data/fund-facts.json` has no TIAA Access figures.
  (b) **the false vehicle TYPE, 4,678 rows / 304 plans / 358,676 ppl /
  $734,433,119 publishing `Mutual fund`**, of which 3,452 rows / 304,719 ppl
  have our own store filing that exact product as a separate account elsewhere.
  Same gate as the CREF type half — withdrawing it needs new display wording, so
  *a guard and the claim it licenses are one change* — and the **eleventh
  instance of *a fix for one phrasing of a class is not a fix for the class***
  (`lib-disclose.mjs:2950` repaired the filer's own `annuity contract` phrasing
  on 186 rows).
  **NOT a defect: the 8,992 blank-type rows** say nothing about the vehicle,
  which is honest. **And qualification is the WRONG remedy for all of it** — a
  seeded uniform draw of 24 reads **24 of 24 genuine** with names intact, a row
  naming nothing is **0** and a row whose name we mangled is **23**, so *"the
  filing names no specific fund"* would be false for essentially every row.
  **DO NOT key this family on the T-class suffix:** T4 10,807 / T3 1,408 / T2
  344 / T1 22 and **2,424 rows carry no T-token at all** (`TIAA Access
  High-Yield`), so the suffix misses 16%. One draw row belongs to the 15:5xZ
  welded-table-row class instead (California Community Foundation's `W436# …
  $41.891700 951.5792`). `docs/accuracy-log.md` 2026-10-09 (21:4xZ).
- **REFUTED 2026-10-10 01:4xZ, DO NOT REBUILD IT — the `noPublicPrice`
  "bypass" is the comparable DESIGN and the disclosure is already shipped.**
  `app.js:4073` reads `star ? info.er : (noPublicPrice ? null : fundERRow(f))`,
  so the COMPARABLE branch takes `info.er` unconditionally and only the
  pattern-table branch is gated — a real asymmetry, sized at **45,067 rows /
  6,959 plans / 34,282,495 ppl / $1,455,409,472,270** (of 306,730
  `noPublicPrice` and 46,669 asterisked rows; **0.08 on 19,586 rows** is the
  `Vanguard Target Retirement <vintage> Trust II` family, within half a basis
  point of its real cost). Largest: Bank of America `INSTITUTIONAL 500 INDEX
  TRUST` VFIAX\* 0.04 on $12.36B / 250,040 ppl; Microsoft `Fidelity Growth
  Company Pool Class S` FDGRX\* 0.61 on $8.2B.
  ***AND IT IS NOT A DEFECT:*** `app.js:4254` already prints, on any report with
  a starred row, *"it has no ticker and no published expense ratio, because its
  fee is negotiated by the plan … the plan's trust class is normally CHEAPER
  than the retail fee shown, so read it as a ceiling, not the plan's price"* —
  which names the provenance, the direction and the epistemic status, so FDGRX's
  0.61 as a CEILING is true. **The converse of a recorded rule: *a guard and the
  claim it licenses are one change* is written about SHIPPING one; when AUDITING
  a guard that appears bypassed, read the claim the page makes on the bypassed
  branch BEFORE sizing it as a defect.* I had the mechanism, the population and
  $1.46T before reading one sentence of the template.
  **Both surfaces checked:** report `starred` is set in the row loop and read in
  the same template so the footnote cannot go missing; the crawlable pages carry
  no footnote AND **no per-fund expense ratio at all** (the only `expense ratio`
  strings in `build-seo-pages.mjs` are prose that admin fees are separate), so
  no surface publishes a comparable fee undisclosed.
  **WHAT SURVIVED WAS A TETHER, NOT A FIX — AND IT IS NOW SHIPPED (2026-10-10
  14:3xZ): `scripts/fund-note-test.mjs`, wired into `site-test`.** 45,067 rows /
  34.3M ppl rested on that one `fund-note` paragraph with nothing testing it.
  **Two things are checked, because the disclosure fails two unrelated ways:**
  each load-bearing clause is its OWN assertion (mark explained, vehicle named,
  absence stated, provenance given, shown fund called an *equivalent*,
  direction, ceiling) so a reword dropping exactly one fails by name; and the
  `starred` CHAIN — declared 3735, set 3946 inside the row callback, read 4263 —
  because ***breaking a link leaves the asterisks printing with the footnote
  gone, which is worse than either state.*** The eager-evaluation link is pinned
  too: `list.map` being eager is the only reason the template can read a flag
  the callback sets. 11 checks, 11 mutation controls, and the suite **exits 1 if
  a control PASSES**; the paragraph is EXTRACTED first, because app.js's own
  comments contain `normally CHEAPER` and a file-wide grep would pass against a
  file whose paragraph had been deleted. CI-safe by construction (reads app.js
  alone), which is the property `merge-name-test` lacks.
  **IT WENT RED ON ITS FIRST CI RUN ON THE TRAP THIS FILE RECORDS IN CAPITALS:**
  I defaulted the input to `/home/user/no-app/app.js` and #189 died `ENOENT …
  open '/home/user/no-app/app.js'`. ***Cheap only because the message named the
  PATH instead of a BINARY*** — `map-test.mjs`'s `spawn python3 ENOENT` hid ten
  red runs. Fixed via `import.meta.url`, controlled from the repo root, from `/`
  and from a different root with the runner's layout; **#190 green, all 13
  steps.** And #189 restated the other rule from the inside: step 10 of 14 red
  meant steps 11-14 **SKIPPED** — stamp check, Playwright, smoke and map test
  never ran. `docs/accuracy-log.md` 2026-10-10 (01:4xZ) and (14:3xZ).
- Stable value / guaranteed accounts publishing a fabricated ER: 4,669 rows /
  **7,389,704 ppl**, 4,571 of them at exactly 0.35.
  **AND ITS CLEANEST SUB-CASE IS SIZED AND AWAITING A DECISION — FOUND BY THE
  17:07 DRAW: ONE TARGET-DATE LADDER, ONE MENU, A FABRICATED FEE ON THE VINTAGE
  WHOSE TYPE CELL IS BLANK. 181 families / 503 rows / 174 plans / 360,090 ppl /
  $2,143,243,683.** Acosta publishes thirteen `Fidelity Freedom Index` vintages:
  eleven typed `Collective trust` carry `noPublicPrice` and correctly publish NO
  fee, while **2040 and 2055 are typed `—` and publish 0.12** with no ticker and
  no asterisk. UKG (12,969 ppl) publishes `FIAM Index Target Date 2035 Y` at
  **0.1 on $275,047,511 — 14.0% of its whole menu** beside eleven unpriced
  siblings; Tishman Speyer 7 of 12 vintages, Petvet 5 of 12.
  **THE WITNESS IS INTERNAL AND NEEDS NO REGISTRY, which is what separates it
  from the gated parent:** we need not know whether 0.12 is right, because our
  own page gives two answers about one product on one screen and the siblings
  are the control. Every member is a collective trust BY ITS OWN FILED NAME
  (`JPMCB … Pasv Blnd 2040-CF`, `State St Target Ret 2030 SL Cl IV`,
  `T Rowe Price Ret Blend Sel Tr 2050 CL 2`). Mechanism: the suppressors read
  the TYPE CELL, so a blank type defeats them — the recorded Accenture `gicRow`
  shape generalised to `noPublicPrice`.
  **DO NOT CARRY MY FIRST SCREEN'S 460 families / 463 plans / 1,451,530 ppl /
  $49.0B — wrong by 4x on people and MERGING TWO OPPOSITE CLASSES, because I
  DROPPED `star` FROM THE PRINT.** It could not see that its largest members are
  Costco's thirteen `~TRR*X` rows, which this file records as **correctly
  asterisked comparables**, nor that the bulk of the 460 is the INVERSE shape
  (10-13 vintages priced, 1-3 blank), which is a coverage gap and a false fee
  nowhere. *An asterisk is a whole category of claim* — second instance in two
  cycles of one of my instruments printing fewer fields than the page acts on.
  **NOT SHIPPED, pending the owner:** the direction is one-directional
  (withdraw a fee, never add one) and 503 cells is small, but the predicate it
  needs is the FIRST here that must consult a row's SIBLINGS rather than judge
  it alone — every shipped suppressor judges a row by itself. *A fee is SOURCED,
  never derived.* `docs/accuracy-log.md` 2026-10-09 (17:4xZ).
- American Funds rows stating NO share class keeping the R-6 fee: **10.5M ppl**.
  The TICKER column already refuses this inference and the FEE column does not;
  both cannot be right.
  **NAMED ROW BY ROW BY THE 16:07 DRAW: the target-date sub-family alone is 6,286
  published rows across 12 vintages** — `American Funds 2050 Target Date
  Retirement Fund` 603 rows / 519,136 ppl and eleven siblings, every one
  publishing **0.32** with no ticker. **DO NOT read the family's `neither ticker
  nor fee` bucket (4,859 rows / 687,910 ppl) as a gap:** its largest members are
  `Capital Group 20XX Target Date Retirement Trust TD9` COLLECTIVE TRUSTS
  (Salesforce 57,193 ppl on four rows to $1,216,366,000; Barnabas Health 35,605
  on six), which have no ticker and no public ER by nature, so a blank is the
  honest answer. `docs/accuracy-log.md` 2026-10-04 (17:2xZ).
- A WHOLE-TABLE generic test beside the one-row test. `audit-dominant-row` needs
  90% on a SINGLE row, so Morgan Stanley (81,090 ppl, ten asset-class rows, the
  largest 62.1%) and Cummins (38,567 ppl, 65.1% of menu value naming no fund)
  are invisible. Widening the vocabulary also moves `audit-generic-names`, which
  is already past 230.
  **AND THE LARGEST KNOWN INSTANCE IS BIGGER THAN EITHER, FOUND BY THE 15:07
  DRAW: Verizon Communications, 146,572 ppl, whose twelve-row category table has
  66.8% of its menu value in two UNNAMED rows** — and the guards split it, which
  is the diagnosis. `COMMON/COLLECTIVE TRUST` at 41.9% / $16,315,773,219 IS
  qualified; `CORPORATE STOCK - COMMON` at 24.9% / **$9,699,087,087**, type cell
  `—`, is NOT, because **`isGenericTypeName` is a CLOSED WHOLE-STRING vocabulary
  that reaches `CORPORATE STOCK` and `COMMON STOCK` separately and misses their
  COMPOUND.** *A fix for one phrasing of a class is not a fix for the class*,
  met on a hyphen.
  **SIZED 2026-10-04 16:0xZ, and the split by TYPE is the measurement: 780 rows
  / 783 plans / 4,950,732 ppl / $29,801,906,649** are caption-shaped with NO
  type cell to describe them (Johnson & Johnson `CORPORATE STOCKS - COMMON`
  **41.6% / $9,996,789,597 / 80,884 ppl**; Exelon 44.5%; Eaton 24.8%; PepsiCo
  11.4%; Continental Automotive `Government Bond` at **50.0%** of its whole
  menu), while **1,171 rows / 3,627,025 ppl ARE typed and must be left alone** —
  Verizon's `INTEREST-BEARING CASH` is typed `Cash / short-term`, a category
  labelled as one. **DO NOT CARRY the pre-split 1,951 rows / 7,599,688 ppl /
  $44.0B**, of which 1,171 are the guards working and whose vocabulary also
  swept in `Cash` ×466 and `Real Estate` ×229.
  **SHIPPED 2026-10-04 16:5xZ as `isScheduleHCaption`, and CORRECTED 18:3xZ:
  the reader-facing figure is 563 rows / 558 plans / 4,146,037 ppl /
  $31,831,125,339, NOT the 574 / 577 / 4,564,065 / $32,614,134,068 first
  published** — shown-TYPE only (name 0 / ticker 0 / fee 0 / asterisk 0), 22
  crawlable pages, browser-verified on both pins. Verizon now qualifies BOTH
  unnamed rows. **THE CORRECTION'S CAUSE IS THE TRUST-SERVING CONDITION, missed
  for the THIRD time:** the render diff credits every MEMBER plan of an ack, but
  both surfaces serve a trust's menu only where the plan's OWN lineup is
  unusable (`build-seo-pages.mjs:111`, `app.js:2898`), so 13 of 576 rows reach
  no reader and a served row reaches only the members it serves. **Apply the
  serving condition before publishing ANY row count read from the lineup
  store.** **DO NOT CARRY the 780 / 4,950,732 above, nor the
  767 / 4,977,804 the ship's own screen read:** both are NAME-verdict counts,
  and **200 rows / 551,342 ppl are held by the CALL-SITE ISSUER GATE, correctly**
  — `Common shares · Cardinal Health, Inc.` is employer stock the issuer cell
  names and the early return misses. Every excluded token is a measured
  single-protection case (`fund` keeps =DFREX for 581,803 readers, `index` keeps
  `US Bond Index` for 947,172, `assets` keeps `OTHER ASSETS` / $2.58B,
  `employer` keeps `Employer Common Stock`, the article `a` keeps 41 SERIES
  letters). `isGenericTypeName` was NOT widened.
  **THE ACRONYM AND ABBREVIATION FAMILIES SHIPPED 2026-10-04 18:3xZ — four
  tokens (`cct`, `corp`, `instr`, `sec`), 21 reader-facing rows / 24 plans /
  542,097 ppl / $24,025,795,169, 0 tickers and 0 fees, 11 crawlable pages.**
  Novartis's `INTEREST IN CCT` at **60.6% / $8,842,803,272**, Alcon 93.1%,
  Mondelez 91.3%, Unilever 66.8%, Henkel's `CORP. DEBT INSTR. - PREFERRED` at
  50.3%. **SUFFICIENCY IS NOT NECESSITY and a token-alone test would have
  dropped `instr`** — sufficient for 0 rows, necessary for 3, because
  `CORP. DEBT INSTR. - ALL OTHER` needs `corp` AND `instr`. Six candidates were
  REFUSED as necessary-for-0 (`govt`, `pfd`, `equiv`, `mtge`, `resid`, `coml`),
  and `cit` was excluded on instinct then measured inert too — *an exclusion
  that blocks nothing measurable is not a protection.*
  **STILL OPEN from the 300-row residue: the deliberate `general account` and
  `loan` exclusions** (`General Account` ×95 + ×43, `Loan`/`Loans` ×77, `Stock
  Account`, `Real Estate Account` ×28, `Cash in Interest-Bearing Accounts`) —
  each belongs to a class with its own machinery, and the `loan` tokens would
  DOUBLE-LABEL a row because the loan label is appended by a different arm on
  the same cell. **DO NOT CARRY the 300 rows / 1,175,906 ppl as shippable:** 23
  of it shipped and the rest is those two exclusions.
  **THE TYPED-CAPTION RESIDUE ON THE CRAWLABLE PAGES SHIPPED 2026-10-09 — 74
  rows / 54 pages / 801,791 ppl / $37,775,479,800, and the rule was NOT split:**
  `captionFiledType` is one shared predicate whose WORDING lives at the one call
  site that needs a sentence where the report has a column
  (`… — asset type as filed: Cash / short-term`). **The remedy is the filed TYPE
  and NOT the nameless label, and only the FILINGS could say so:** the class is
  two populations — a genuine category table (Verizon's trust files the Schedule
  H `1c` captions value-for-value; Hallmark's table header reads
  `ASSET CATEGORY`) and a REAL holding whose name we truncated (Altria's
  `Shares` is $1,456,691,207 of employer stock whose identity column we dropped;
  Williams College's `Real Estate` is `TIAA | Real Estate` under
  `Pooled Separate Accounts`, a real option), so *"names no specific fund"* is
  FALSE for the second. **DO NOT CARRY 1,294, nor the 88 rows / 70 pages /
  909,956 ppl this condition reads:** 18 rows / 16 pages / 108,165 ppl are
  blocked by the issuer gate and all 18 issuers were read — every one names a
  fund, an employer or an insurer, which is the owner-gated
  caption-with-an-issuer sub-family. **Targeting control: 3,158 UNCHANGED pages
  whose twelve shown rows are ALL typed** (37,896 rows that could have grown a
  parenthetical and did not), Walmart's read byte-identical. **And the PAGE
  found a second defect no screen could: `CAPTION_WORD` spelled the
  abbreviation as one token, so Verizon's `U. S. Government Securities`
  ($2,765,872,513 × 4 member plans) escaped on a SPACE** — priced as a superset
  over all 1,730,931 stored rows at **exactly ONE name moved**, nothing untyped,
  so the report's verdict could not change. *One of two spellings of a caption
  family is worse than neither.* **STILL OPEN from it:** the `103-12 investment
  entities` caption, **10 rows / 6 pages** (Verizon $164,190,569), which needs
  the vocabulary to accept a NUMERIC token — a different risk class, since
  `hasNoFundIdentity`'s `\d{1,3}` filler is what cut `500 Index Fund` off its
  ticker; and Altria's page publishing `Altria Group, Inc | $25,263,461`, which
  is the SHARE COUNT, a parser defect and unsized.
  `docs/accuracy-log.md` 2026-10-04 (16:0xZ), (16:5xZ) and 2026-10-09.
- **Crawlable pages no run can ever repair — RE-SIZED 2026-10-02 and NEARLY
  DOUBLED: 62 → 118 pages / 169,447 → 324,028 ppl**, plus **1 serving a plan no
  longer in the universe at all.** `p/` holds **5,118** committed files against
  the generator's `TOP_N = 5000`. **The growth mechanism, which the first
  measurement did not name:** `build-seo-pages` does **not sort** — it takes
  `d.plans.slice(0, TOP_N)` in `plans-all`'s own stored order, which is
  assets-sorted, so every DOL refresh reshuffles the first 5,000 and a page for
  a plan that drops out **stays committed, frozen at whatever it last said**
  (mtimes show waves: some orphans last written 2 days ago, others 8). **So any
  number written here is stale by the next refresh — re-measure, never read.**
  Still gated: raising `TOP_N` regenerates the 118 but also creates pages for
  plans ranked beyond them, and deleting them removes live URLs.

**SIZED, NOT SHIPPED 2026-10-02 17:4xZ — THE HOUSE SPELLED `and` REACHES NO
FUND: 228 rows / 200 plans / 443,410 participants / $1,742,866,275 shippable,
plus 49 rows / 41 plans / 483,820 ppl owner-gated.** Starbucks (314,112 ppl)
publishes `Dodge and Cox Income Fund Class X` at $90,558,579 with no ticker and
no fee while `Dodge & Cox Income Fund Class X` resolves to DODIX at 0.41.
**THE GENERAL FRAMING COLLAPSED ON ITS OWN OUTPUT: every one of the 96 gains is
Dodge & Cox** — 1,575 names already resolve under BOTH spellings, so the
resolver handles `and`/`&` everywhere else and this house's entry is the only
one keyed on the ampersand alone. **DO NOT CARRY 372 ROWS / 1,394,092 PPL (a
string screen, counting 35 bare-house rows that resolve either way) OR 3,293
ROWS / 5,623,825 PPL (the store's attestation of both spellings, whose top
members — `capital world growth and income fund`, `science and technology fund`
— are the FUND's own registered spelling and already work both ways).** ***A
count keyed on a character measures the character, not the defect.*** **THE FIX
MUST BE ONE-DIRECTIONAL, PRICED: a blanket bidirectional substitution costs
1,061 distinct / 7,251 rows** that resolve as filed with `&` — 26x what it wins.
The gated half states **Class X** where DODIX/DODGX/DODFX are Class I, so a gain
there is a wrong class AND a wrong fee (the 5,929-row item), and **it carries
MORE readers than the shippable half**, which a row count reverses. Named cost
checked and ZERO: `Vanguard Target Retirement Income and Growth Trust` resolves
to nothing under both spellings, so the 15:0xZ refusal of that different product
survives. Two members must be refused: `Dodge and Cox` alone (35 rows) and
`IGT Dodge and Cox A or Better Core Fund`, another manager's product.
`docs/accuracy-log.md` 2026-10-02 (17:4xZ).

**TOOLING DEFECT, FOUND BY THE DRAW AND NOT YET REPAIRED — `scratchpad/
apppath.mjs`'s `render()` APPLIES 2 OF app.js's 11 FEE SUPPRESSORS, so every
fee a draw has printed is an UPPER BOUND: 109,543 of 1,714,404 published rows
(6.4%) across 25,396 plans / $997,651,366,756 carry a fee the harness prints
and the page withholds.** `noPublicPrice` 106,443, `gicRow` 2,368,
`guaranteeOnlyFee` 591, **`bankDepositFee` 105** (exactly the 01:5xZ ship's own
population), `annuityRow` 35, `subtotalRow` 1 — and it is a FLOOR, because
`stockRow`, `namelessRow`, `contractRow` and `mistypedGuaranteeFee` need
plan-level context this pass does not supply. **IT COULD NEVER HAVE HAD THEM:**
the suppressors are defined at app.js:2909–3174 and the slice ends at
app.js:1933, so they are outside it by construction, and the harness's prologue
names TWO as missing where nine are. ***A transcription that documents its own
gap can still document the wrong gap*** — the 01:5xZ incomplete-`er` finding in
the SAME FILE after that entry was written. **IT REFUTED A CLAIM ONE PARAGRAPH
FROM PUBLICATION:** Starbucks' `Galliard Stable Return Fund Class E` at 0.35 /
$94,315,803 was written down as a fabricated fee in front of 314,112 readers and
`noPublicPrice` withholds it. What survives is Accenture's **`PIMCO STABLE VALUE
FUND` typed `Mutual fund` publishing 0.35 on $358,548,781 to 112,414 readers** —
a named live instance of the owner-gated stable-value item, escaping because
`gicRow` reads the TYPE cell.
**CLOSED 2026-10-02 — THE REPAIR HAD SHIPPED THE DAY BEFORE.** The defective
file was a stale duplicate in gitignored `scratchpad/`, imported in preference
to the tracked `scripts/apppath.mjs` under the same basename; 81 of this
session's measurement scripts used it, 32 used the tracked one. Every fee figure
from the 81 is an upper bound. See the Open list's apppath entry for the rule
that replaces this. `docs/accuracy-log.md` 2026-10-02 (19:2xZ).

**SHIPPED 2026-10-02 17:1xZ — THE TRUST'S SCHEDULE D FUND LIST, captured by
#523 in September and rendered nowhere until the owner asked twice: 61 plans /
874,136 participants / $105.6B across 29 trusts gain a named fund list, on BOTH
surfaces, 42 crawlable pages / 827,790 ppl with 252 insertions and 0
deletions.** `cct` had 0 consumers while being 231,260 of the 406,247 bytes of
`mtias.json` that every visitor already downloads — more than half that
download was an unused fund list, so the cost was paid and only the render was
missing. **THE SHARE IS THE CLAIM, not a caveat:** Schedule D reports interests
in COLLECTIVE TRUSTS and nothing else, so across the 29 trusts the list
accounts for **39.6% to 100.0%** of the trust's own assets — PSEG's is
$2,006,425,398 of $4,417,985,729, so more than half of the owner's own trust is
OUTSIDE its own list. Both surfaces print the percentage and the denominator and
say the amounts are the TRUST's, shared with every sister plan, with no per-plan
or per-participant balance public. Three conditions, each priced: a floor of 3
(Northrop's trust lists ONE fund at $11.4B — 28 plans / 235,635 ppl are left
alone), wound-down plans excluded (4 / 14,514), and it never overrides a menu
and yields to the audited-notes option list (measured at 0 of 61, so the
precedence is currently inert and recorded as such). **`trustScheduleDMenu` is
canonical in `lib-disclose`, SLICED VERBATIM into app.js, and tethered — and
its contract is DATA (`hasOwnMenu`, `zeroEOY`) because app.js carries
`plan.zeroEOY` where `build-seo-pages` reads `assetsEOY`.** My first app.js
draft called `titleCase`, which exists only in `build-seo-pages.mjs` and would
have thrown and blanked every row on every plan page; a grep caught it.
**AND THE TWIN CONTROL PASSED SILENTLY ON ITS FIRST RUN:** my pins were a
3-fund and a 1-fund case, so drifting the floor to **2** changed no verdict —
*a floor of three is only tested by a case of exactly two.* Display-side,
`PARSER_VERSION` stays 197, nothing to pre-register.
**STILL OPEN from it:** 32 plans / 251,764 ppl whose trust carries NO Schedule D
capture — whether those trusts filed none or filed one `scanSchD` cannot reach
is unmeasured and needs a prep run (the extracts come from the DOL site,
unreachable from the sandbox); and 19 of the 61 have no crawlable page, which is
the `TOP_N` orphan item. `docs/accuracy-log.md` 2026-10-02 (17:1xZ).

**QUEUED, SIZED, NOT SHIPPED:**
- **`overshoot` 366 -> 764 IS A DOL REFRESH, NOT A REGRESSION — ATTRIBUTED
  2026-11-05, AND ONE SENTENCE IN THIS FILE IS REFUTED WITH ITS DIRECTION
  REVERSED.** `PARSER_VERSION` unmoved at 204; the 2026-11-02 refresh moved
  `plans` 112,652 -> **115,641** and `fullForm` 68,538 -> **71,484**. Reproduced
  on both stores with the audit's own conditions, control being that the script
  reads **366 -> 764**, the trail's own pair: **NEW_ACK (the plan's newest filing
  changed) 513 / 789,209 ppl**, SAME 241, NEW_PLAN 10, **DENOM_MOVED 0,
  NEW_LINEUP 0**, and 125 menus left the set. So the escalation is CORRECT —
  513 plans newly publish a wrong total — while the comparator 471 now spans a
  universe change. **Do NOT raise `OVER_BASELINE` to make it green.**
  **`fb` is enriched 3.1x** (28.40% of the 764 against a **9.06%** base rate over
  61,584 confident menus — the base rate is what makes "188 of 513" mean
  anything), and within the fallbacks **15.7% have under 10 rows against 2.1%
  store-wide, while non-fb overshoots sit at 2.6%, i.e. the base rate** — so the
  tiny-menu excess belongs to the FALLBACK and not to overshoot, and a 3-row
  "menu" is the recorded category-table class accepted because a summary sums
  near plan assets.
  **AND 99.2% OF THE RISE IS READER-FACING, MEASURED 2026-11-05 02:5xZ: SERVED
  758 menus / 957,189 ppl against DEMOTED 6 / 135,868.** `app.js:3428` demotes a
  plan's own lineup of **<=8 rows with one row >=60% of the value** in favour of
  the master trust — the parser's own trust-pointer shape — and **the guard is
  nearly inert here because only 15 of the 764 have a LINKED TRUST at all**, so
  749 have nowhere to fall back to. Inside the 6 it reaches, 83.3% carry `fb` and
  83.3% are under 10 rows against 28.0% / 5.7% in the served 758, so the shape
  test is a precise instrument with almost no population: ***a guard can be both
  correct and nearly useless, and the limit is the ALTERNATIVE it needs rather
  than the condition it tests.*** Charter is SERVED at 8 rows — exactly the row
  cap — because it has no trust.
  ***AND `lib-ledger`'s `servedLineup` DOES NOT APPLY THAT TEST*** (it asks only
  `confident(idx, plan.ack)`), so every instrument built on it inherits the
  blindness — a THIRD surface in the recorded "the two surfaces disagree about
  when a trust menu is served". **My own Comcast alarm (121,034 ppl, a 4-row
  `At fair value` menu where the pre-refresh store served a 43-fund trust) was
  REFUTED by that guard, whose own comment NAMES COMCAST as one of the ten it
  was measured on** — *read the shipped guard, and its COMMENT, before pricing a
  cost it may already stop.* Comcast is in the `genericName` count and reaches no
  reader on the report, so that figure wants the same qualification.
  ***`lineups-status`'s note that a fallback's "ratio is judged against
  current-year assets" reads as the hazard and the measurement says the
  OPPOSITE:*** assets **GREW on 158 of 214**, judging against BOY brings only
  **22%** into band against a **3%** non-fb control, and the ratio is **WORSE
  against BOY on the same 158** (Charter 1.44x -> 1.67x, Marmon 1.41x -> 1.78x).
  *The current-year denominator FLATTERS these menus — the overshoot UNDERSTATES
  the fallback parses.* **REFUTED and not queued:** an abbreviated fair-value
  vocabulary (`At fair value`, `at NAV`) is **2 of 395** and would newly flag
  **339 menus / 1,858,864 ppl** including real pooled products; and **379 of the
  395** single-row-explained overshoots have a largest row that NAMES A REAL
  FUND, so this is not a phantom-caption class. **Owner-gated remedy:** judge a
  fallback against the FALLBACK YEAR's assets and refuse confidence when it
  overshoots its own year — `fetch-4i`, so a bump and a full re-parse.
  `docs/accuracy-log.md` 2026-11-05 (02:3xZ).
- **THE REGENERATED `sec-tickers.js` CARRIES NO KEY FOR THE FIDELITY INVESTOR
  CLASS, AND WHY IS UNDIAGNOSED (2026-11-05).** 9 rows of one share class,
  publishing nothing today. Five candidate blockers were each REFUTED by
  measurement: the old pinned spelling (`...Indx 2055 Inv`) is in **0 of
  1,783,536** published rows (store drift, so the spelling repair was right);
  the surviving spelling (`...Index 2055 Inv`) sits on CONFIDENT acks, so the
  publish gate is not it; `afAbbrevAsk` answers FDEWX for both spellings and
  both spelled-out forms, so the ARM is not it; `resolve` answers FDEWX
  asserted (`why: "superset+class"`), so the base matcher is not it; and the
  generator's own note records attestation refusing **0 rows / 0 keys of 13,183
  gains** for this family. Each further hypothesis costs a 30-minute
  regeneration, which is why this is recorded rather than chased.
  **The PROPERTY is tethered, one layer down and on better evidence:**
  `af-abbrev-test.mjs` asserts `FID FDM IDX 2050 INV -> FIPFX` against its
  FROZEN registry, in a series whose four classes are exactly the four
  `sec-tickers-test`'s pins hold apart — so the table pin was REMOVED rather
  than repaired with a convenient `INSTL` spelling, which would have left the
  conflation check asserting four symbols differ with the hedged class gone.
  ***And that conflation check had silently become a THREE-WAY check***:
  `new Set(got.filter(Boolean))` dropped a null from both sides, so it reported
  "the four class contractions resolve to DIFFERENT symbols" while printing one.
  *A conflation guard that tolerates an absent answer is weakest exactly when a
  class stops resolving.* Fixed; every pin must now answer, asserted separately
  from the distinctness. `docs/accuracy-log.md` 2026-11-05 (02:0xZ).
- **FOUND BY THE 12:07 DRAW AND SIZED — TWO SHAPES ON ONE 192,505-PARTICIPANT
  PAGE, BOTH READ OFF THE COMMITTED CRAWLABLE PAGE SO NEITHER NEEDS A HARNESS.**
  At&T Inc. (ratio 0.989, $42.7B) publishes
  `Teaf50020002 · Bgi Equity Index Fund F` at $8,803,529,822 and
  `Teaf10100002 · 00206r102 At&T Inc` at **$3,859,276,939** — **eleven of the
  twelve rows the page shows lead with AT&T's own internal fund code**, which
  sits in the ISSUER cell that both surfaces print as `issuer · name`, and one
  of them carries a CUSIP in front of the company's own name, title-cased by
  the page into lower case.
  **(A) THE ISSUER CELL AS AN OPAQUE CODE — 166 rows / 16 acks / 24 plans /
  597,335 ppl / $46,376,749,332**, 139 distinct strings (`ALCF19407002` ×9,
  `RN2F19407002` ×8, `BOEF13110002`, `AEG766000`). ***The screen is CONTAMINATED
  and the figure is an UPPER BOUND***: it admits `RET2030 I` and five sibling
  vintages, which are a target-date CLASS designation rather than an identifier,
  because my "no three-letter word" test cannot tell `RET2030` from
  `TEAF50020002` — *a count keyed on a character shape measures the character
  shape.* Adjacent to the shipped `isNonIssuerCell` class and a DIFFERENT
  mechanism: that one refuses a dangling preposition, this is an opaque
  identifier.
  **(B) A LEADING CUSIP ON THE NAME — 264 rows / 14 acks / 23 plans / 515,346
  ppl / $48,030,909,906**, 259 distinct names, 23 publishing a ticker and 42 a
  fee. Largest `06739T663 Equity Index Fund F` **$6,233,138,627**, then AT&T's
  own stock, `999E98387 BGI MSCI ACWI EX-US INDEX SUPERFUND F` $2,433,092,758,
  the `EEG0nnnnn DELTA AIR LINES LIFEPATH <vintage> UNITIZED A` ladder and
  `31565A620 FIAM GROUP TR FOR EMPLOYEES COMMINGLED POOL CL F` ×8.
  ***THE STRIP IS MEASURED AT ZERO YIELD BEFORE ANY ARM IS WRITTEN:*** seven of
  the largest rows rendered as filed and with the 9-character run removed,
  varying only that, come back **IDENTICAL on ticker, fee, shown type and every
  flag**. So it is a LEGIBILITY class and not an identification one — the
  resolvers reach nothing either way, `Equity Index Fund F` being a collective
  trust with no ticker to find. Worth doing for half a million readers, worth
  nothing in the priced columns, and a name change still carries the recorded
  `ID_ONLY` row-membership risk, so it needs a full differential.
  **AND THE EMPLOYER-STOCK BLANK IS DIAGNOSED AS OF 2026-10-16 03:3xZ — THREE
  GATES IN SERIES, AND THIS ENTRY'S OWN "NOT CAUSED BY EITHER OF THEM" WAS HALF
  WRONG: THE CUSIP IS LOAD-BEARING ON THE SECOND GATE.** Rendered through the
  tracked `apppath` harness on the row and plan record carried OUT OF THE STORE,
  with a positive control: the type cell forced to `Company stock` makes
  `stockRow` FIRE, and `tk` appears only when the CUSIP is ALSO removed —
  `employerStockSymbolOk("00206R102 AT&T INC")` is **false** and
  `…("AT&T INC")` **true**, because `espRestIsCaption` accepts a pure digit run
  (`/^\d+$/`) and `00206r102` carries an `R`, so the 9-character identifier is
  filler to no arm. ***A probe that varies one field and reads the same answer
  every time is measuring a population an EARLIER gate already emptied*** — the
  recorded probe left the type cell alone, so it filed a true observation under
  a false conclusion.
  **GATE 1 IS THE PARSER'S SECTION CLASSIFIER AND THE FILING NAMES IT.** The
  attachment heads the row **`EMPLOYER RELATED - SECURITIES`**;
  `lib-4i.mjs:3433` sets `rowType = classify(curSection)`, and
  `TYPE_PATTERNS`'s `/common stock|company stock|employer securit/i` requires
  ADJACENCY — `classify("EMPLOYER SECURITIES")` = `"Company stock"`,
  `classify("EMPLOYER RELATED - SECURITIES")` = `""`. *Tenth instance of a fix
  for one phrasing of a class not being a fix for the class, on an INTERVENING
  WORD*, where the arm two lines above already handles that for named trusts.
  **Proven by six headings, not one example: running the shipped `classify` on
  this filing's six headings predicts the stored type on 11 of 12 rows**, so the
  classifier read these headings and the blank is OURS.
  **AND THE ACK ATTRIBUTION ABOVE IS WRONG: `servedLineup` returns the TRUST
  ack `20251008165336NAL0014306450001`, served to pn=009 ALONE** (1 plan,
  192,505 ppl, one ticker — so the plan-dependence hazard is absent here), and
  **the control is one plan away: At&T pn=004 (27,558 ppl) publishes `AT&T INC`
  typed `Company stock` with `tk T`, correctly.**
  **GATE 2 HAS NO INDEPENDENT POPULATION:** over all published+served rows on
  ticker-bearing plans, `stockRow` TRUE with no symbol is **51 rows / 43 plans /
  1,143,127 ppl** (the deliberate withdrawals) and a CUSIP strip clears **0** —
  so the identifier-token relaxation must ship WITH the parser arm, never
  before it.
  **CLASS SIZED AND READ: 30 published+served rows / 28 plans / 1,549,230 ppl /
  $37,734,930,804 gross ($25,651,550,050 over 26 distinct holdings), EVERY ONE
  BLANK-TYPED, 12 at >=10% of their own menu, 0 publishing a fee** — Caterpillar
  $5.50B ×3 plans, AT&T, AbbVie $2.19B, Home Depot $1.48B to 468,817 readers,
  Textron, Coca-Cola, Citigroup, Cummins, Phillips 66, 3M, PepsiCo (161,067),
  Aptiv at **38.8% of its menu**. 38 members read at >=$50M, **8 refuted** — a
  fund house sponsoring its own plan (BlackRock, Franklin) and a sponsor whose
  LEGAL name carries a generic word (Mastercard **International**). Below $50M
  unsized.
  ***AND "EMPLOYER STOCK" IS REFUTED FOR AT LEAST 2 OF THE 30 BY READING THEIR
  FILINGS, WHICH MAKES THE TYPE REMEDY HARMFUL THERE:*** `CATERPILLAR INC COM`
  sits in an **alphabetical list of hundreds of ordinary equities** between
  Castle Biosciences and Cathay General under `Corporate Stock - Common` (missed
  on word ORDER), and Home Depot's between Hexcel and Howmet — so labelling that
  heading would publish the sponsor's symbol on CAVA Group, which is the
  recorded Bank of America defect exactly.
  **THE STRUCTURALLY RIGHT REMEDY IS A NEW SOURCE AND IT IS IN THE FILINGS: the
  CUSIP is printed beside every one of these rows** (`00206R102`,
  `CUSIP: 149123101`, `CUSIP: 437076102`). A CUSIP -> ticker table names them all
  and dissolves the "is it the employer's" judgment, where every name-based route
  needs a securities-listing vocabulary (`com`, `stck`, `paysop`, `usd5`, `wi`)
  of the shape this record has measured harmful. **NOTHING SHIPPED, and
  deliberately: both routes are NEW COVERAGE rather than a repair** — a blank
  becomes a published symbol — and `app.js:4267`'s own comment is the reason to
  refuse unasked (*`stockRow` PUBLISHES the plan sponsor's own symbol … a blank
  is honest; a symbol reads as knowledge*). `PARSER_VERSION` stays 203.
  `docs/accuracy-log.md` 2026-10-12 (13:4xZ) and 2026-10-16 (03:3xZ).
- **FOUND BY WORKING THAT ITEM AND IT IS A WRONG ANSWER, WHICH OUTRANKS IT —
  COMCAST PUBLISHES ITS OWN SWITCHBOARD AS A $2,152,861,700 HOLDING TO 124,285
  READERS, 9.4% OF ITS MENU.** `COMCAST CORPORATION` at `$2,152,861,700` is
  **(215) 286-1700**, read off the Form 5500 cover page where line 2a is the
  sponsor's name and **line 2c the telephone** — confirmed from the filing, the
  two on adjacent lines. The served entry (`20251007174512NAL0008660608003`,
  trust, 43 funds) is otherwise a genuine Vanguard-vintage menu and carries a
  second artifact at row 42 (`Plans Participating In Master Trust: 12458 28024`,
  $28,050); **the REAL stock is row 12, `CORPORATE STOCKS COMMON` at
  $413,748,360, blank-typed and unqualified.**
  ***NOTHING CATCHES IT BECAUSE OF THE DENOMINATOR:*** the stored
  `coverageRatio` is **1.12** against the TRUST's assets, under
  `lineup-overshoot`'s 1.15, while against the served plan's own Schedule H it
  is **1.168** and falls to **1.059** with the phantom withdrawn.
  ***AND THE PHONE-SHAPE SCREEN IS REFUTED BY ITS OWN OUTPUT — DO NOT REBUILD
  IT.*** 221 published+served rows carry an exact NANP-shaped 10-digit value
  (a large dollar figure IS one); adding "the name is the sponsor's / plan's /
  trust's own" reads 7 rows / 619,993 ppl and **6 of 7 are REAL** — Exxon Mobil
  $7,367,951,000, Chevron $4,739,578,000, Eli Lilly, Lowe's $3,095,315,796
  (289,398 ppl), Performance Contracting (72.4%), Oracle. *A count keyed on a
  character shape measures the character shape.* **The discriminator that works
  is the RATIO DIRECTION** (Comcast 1.168 -> 1.059 toward 1.0; Exxon 0.995 ->
  0.709, Lowe's 0.988 -> 0.650 away), and Comcast is also the only one of the
  seven whose type cell is blank. **ONE ROW, so named and not shipped as a
  class:** it is the recorded Home Depot form-artifact family, it is
  PARSER-side, and a siblings-consulting guard for one row is not worth the
  composition risk. Owner's call with that family.
  `docs/accuracy-log.md` 2026-10-16 (03:3xZ).
- **AND A ONE-PLAN RESIDUE FROM THE SAME DRAW: `CERT. OF DEP.` typed `—` is not
  labelled**, because `cert` and `dep` are abbreviations `CAPTION_WORD` does not
  carry — the `corp`/`instr` shape again, at $30,043 on one plan. Named, not
  sized, and below the threshold where a vocabulary addition pays for the
  composition risk it now also carries with `non`.
- **SHIPPED 2026-10-12 08:5xZ — A CORRECT IDENTIFICATION STOPS BEING PUBLISHED
  AS AN APPROXIMATION: 579 published+served rows / 157 acks / 157 plans /
  890,938 ppl / $2,858,848,864 drop an unearned asterisk, with `star` the ONLY
  cell that moves** — ticker 0, FEE 0, name 0, shownType 0, row membership
  identical (30,164 both sides), 21,424 sampled non-candidates differing on 0,
  measured as a DIFFERENTIAL through BOTH copies of `renderRow` over all
  1,721,920 rows with one renderer per `(app.js, fund-er.js)` pair. Seeded
  uniform draw **26 of 26** with each filed TYPE printed, and the WHOLE
  population passes both tests: **579 of 579** state `Class K` and resolve a
  symbol the registry registers as Class K (types `Mutual fund` 475 / blank
  104, no pooled vehicle). `PARSER_VERSION` stays 203; `sec-tickers.js`
  regenerated because the fingerprinted slice moved — **ADDED 0 / REMOVED 0 /
  CHANGED 0 keys**, one line differing (the stamp). Tethered in
  `scripts/fund-er-test.mjs`, already in `site-test`: 10 must-promote
  spellings, 10 must-stay-comparable, a REGISTRY ATTESTATION of all 13 Class K
  symbols against `sec-funds.json` plus its converse, and 3 single-protection
  mutations that fail if a condition stops protecting anything.
  ***DO NOT CARRY THE SIZING'S 469 rows / 122 plans / 869,224 ppl — AND ITS
  "one column" WAS NOT A PROPERTY OF THE FILE EDITED BUT A MEASUREMENT THAT
  FAILED ON ITS FIRST RUN.*** Two of my own claims were refuted:
  **(a)** the candidate screen asked `fundTickerInfo(name, type)` where
  `lookupTicker` asks `fundTickerInfo(iss + name, type)` FIRST, so the
  HOUSELESS spellings (`Target Retirement 2045 Fund Class K`) looked
  unreachable and **110 rows were missed** — the recorded *with the ARGUMENT
  the page passes* rule, met on the composition rather than the arity, and
  missed in the direction that makes a change look safer than it is;
  **(b)** the first differential moved **29 FEE cells, every one `0.02 ->
  0.03` on SSSYX**, whose Class K really does cost about 0.02 — so the fix was
  about to make 16,826 readers' fee cells WORSE while making their ticker cells
  right. ***THE CAUSE IS ONE FLAG DECIDING TWO QUESTIONS:*** `app.js:4301`'s
  `star ? info.er : fundERRow(f)` made `star` answer both *"is this an
  approximation"* and *"where does the fee come from"*. Fixed by preferring the
  resolver's own figure when it has one, **with the starred branch left
  byte-identical** — my first draft merged the branches and would have gained a
  pattern fee on each of the 194 `stk`-sourced comparables. Blast radius is by
  construction: `info.er` is set only by the comparable table and every other
  `comparable:false` path returns a bare `{tk, comparable}`, so
  `!star && info.er != null` can arise ONLY from this arm.
  **ORIGINAL SIZING, kept because it is what was predicted:** the one-column
  core is 469 published+served rows / 122 acks / 122 plans / 869,224 ppl /
  $2,707,517,686, and it moves NO FEE CELL.
  The page publishes an asterisked COMPARABLE — its label for *"a comparable
  registered fund, not the one held"* — on a symbol the registry registers as
  EXACTLY the share class the filing states. **Paychex Retirement Llc (661,036
  ppl, found by the 06:07 draw)** publishes `~SSDEX` on
  `State Street Target Retirement 2045 Fund Class K` at $170,115,724 / 9.8%,
  and SSDEX **IS** `Class K` of that series; nine rows of that menu, $1.17B.
  ***THIS RUNS OPPOSITE TO EVERY OTHER SHARE-CLASS ITEM HERE*** — all of those
  are a WRONG class published as FACT; this is the RIGHT class published as a
  HEDGE, and *an asterisk is a whole category of claim.*
  **THE CONTROL IS INSIDE THE SAME MENU AND THE DISCRIMINATOR IS OUR OWN
  TABLE:** eleven rows state `Class K` on a filer-typed `Mutual Fund` (read out
  of the filing, `http=200`, which also confirms every value to the dollar);
  **two publish their Class K symbol as FACT** (`… Aggregate Bond Index Fund
  Class K` -> SSFEX 0.04, `… Global All Cap Equity ex-U.S. … Class K` ->
  SSGLX 0.05) and **nine are asterisked.** Mechanism, read not guessed:
  `fund-er.js:1313-1316` is
  `[/(state street|ssga).*target retirement 2045/i, ["SSDEX", 0.09, true]]` —
  the third element is the `comparable` flag, hardcoded **true**, so Class A,
  Class I and Class K all get the Class K symbol as a hedge. The asterisk is
  CORRECT on the first two and unearned on the third; the asserting rows have
  no such arm and fall through to `sec-tickers.js`, which ships assertions
  only.
  ***AND THE SEC TABLE CAN NEVER FIX IT, BY ITS OWN SAFETY PROPERTY.***
  `gen-sec-tickers.mjs`'s header states the gate: *"THE GATE IS 'THE PAGE HAS
  NOTHING' … a key is emitted only where the page resolves NOTHING, so the
  table can never contradict an answer the page already publishes."* fund-er
  answers first, so no key is written — confirmed, 12,408 keys and none for
  this name. **A generator additive by construction is structurally unable to
  correct an answer the page already publishes, however weak.** Safety and
  blindness are the same property, and this is the first time its COST is
  named on this record.
  **SPLIT BY FEE DIRECTION, which is the decision:** FEE UNCHANGED 472 rows /
  886,867 ppl (the core), fee `null -> value` **194 rows / 73 plans / 45,781
  ppl** (ADDS a pattern-table claim — owner-gated with the fee-pre-emption
  family, *a fee is SOURCED, never derived*), WITHDRAWS **0**, CHANGES **0**.
  So no published fee moves anywhere in the class and 95% of the people are in
  a one-column change.
  **ALL 57 DISTINCT NAMES OF THE CORE WERE READ AND ONE IS A FALSE POSITIVE —
  THE SECOND-LARGEST ROW IN IT BY DOLLARS.**
  `State Street S&P 500 Index Non-Lending Series Fund Class K`, 3 rows / 17,643
  ppl / **$264,712,802** (Nutrien Us Llc **11.94% of its whole menu**), is a
  **COLLECTIVE INVESTMENT TRUST** and asserting SSSYX on it is the recorded
  pooled-vehicle harm exactly. ***The mechanism is new: the `Class K` the
  filing states is the TRUST'S OWN UNIT CLASS, not a registered share class***
  — a trust names its unit classes the way a fund names share classes, so *a
  stated class word is not evidence of a REGISTERED share class until the
  VEHICLE is settled.* Every instrument read clean: `pooledVehicleRow` has no
  token to catch, the type cell is BLANK so the type half cannot fire (the
  `gicRow` shape again), the registry really does register SSSYX as Class K and
  the filing really does say Class K. A `non-lending` / `series fund` /
  `ser <letter>` refusal is State Street's own CIT naming and costs **0** rows
  of the fee-ADDS half. Needing care rather than conviction, 3 rows / $10.8M:
  `State Street Target Retirement Income Fund Class K` -> SSFOX, whose registry
  series is the non-dated `State Street Target Retirement Fund`.
  **WHY IT IS SHIPPABLE DESPITE PROMOTION BEING THE UNSAFE DIRECTION:**
  `lookupTicker` itself says *"REFUSING A REPAIR IS THE SAFE DIRECTION"* and
  this record measured a promotion putting 275 rows / 151,874 ppl into an
  assertion in the WRONG class. The witness is what differs — the registry must
  register that exact symbol as exactly the class the filing states, the Admiral
  ship's own test — and **app.js already records one such promotion as
  correct**, naming `SSSYX … CLASS K` and concluding *"the SEC registers SSSYX
  as Class K of that fund, one of six classes, and the filing states Class K."*
  The shipped code has reached this judgment on one row of this very family;
  469 more have the same claim and have not been given it.
  **Remedy is local and in the file's own idiom:** twelve Class-K-stating
  siblings ahead of the existing State Street arms with the flag false, plus the
  CIT-name refusal, a seeded uniform draw printing each row's TYPE, and the
  whole-store differential through both copies of `renderRow`. One surface by
  construction (`build-seo-pages` has no ticker resolver); `PARSER_VERSION`
  stays 203; `fund-er.js` is stamped, so `index.html` must be restamped.
  ***DO NOT CARRY MY FIRST SCREEN'S 3,969 rows / 1,020 plans / 4,548,795 ppl /
  $83,293,609,004 — refuted three ways by its own output.*** (a) For several
  registrants `sec-funds.json`'s class field holds the **SERIES name**
  (`"T. Rowe Price Retirement 2045 Fund"` ×169, `"Fidelity Contrafund"` ×378),
  so "does the filed name state this class?" reduced to "does it contain the
  fund's own name?" — ~2,400 rows, and *a count keyed on a FIELD measures the
  field*; (b) **3,002 of 3,969 rows are POOLED VEHICLES** where the asterisk is
  exactly right (`Collective trust` 1,850, `Pooled separate account` 1,086,
  Microsoft's 183,509-participant row being `Fidelity Contrafund Pool Class S`)
  — my screen PRINTED the type cell without APPLYING it, the third instance on
  that cell; (c) its alarming fee moves (`0.39 -> 0.45`, `0.39 -> null`) were
  all pooled rows and vanish on the narrowed class.
  **AND A SYNTHETIC ROW UNDER-STATES THE SEC ARM:** probing the two asserting
  controls through a hand-built row returns NO ticker where the real rows assert
  SSFEX/SSGLX, because `sec-tickers.js` is keyed on `(issuer, nameRaw)` and only
  a row carried out of the store holds the key. Adequate for `fund-er.js`
  (asked a string), silently blind to the generated table.
  `docs/accuracy-log.md` 2026-10-12 (07:3xZ).
- **SHIPPED 2026-10-12 00:5xZ — A LEADING PUNCTUATION RUN THE DISPLAY CLEANER
  DID NOT REACH: 586 published+served rows / 206 acks / 209 plans / 602,588 ppl
  (plan-deduplicated) / $2,781,032,071**, TICKER gained **1** (`: MidCap Index`
  -> FSMDX) / lost 0 / swapped 0, asterisk 0, FEE 0/0/0, `shownType` 0, **row
  membership 0/0**, a 20,251-row non-candidate control differing on 0, and 8
  crawlable pages all read. `PARSER_VERSION` stays 203; tethered by
  `scripts/lead-punct-test.mjs` in `site-test` (step AND `paths`).
  ***DO NOT CARRY THE SIZING'S 805 rows / 6,032,073 ppl:*** that figure summed a
  plan's participants once per ROW (the recorded 8x error — Tenet alone
  contributed 20 x 146,003), and the `*`/`+`/`(*)` refusals and the
  identifier-only abstention below take the row count down as well.
  **THE CONDITION THAT MATTERS WAS EARNED BY A LIVE HARM THE PRICED COLUMNS
  COULD NOT SEE: the first version DELETED 20 rows / $62,612,555 from Tenet
  Healthcare's 146,003-participant menu**, because `; CUSIP: BJQ0C55` strips to
  `CUSIP: BJQ0C55` and `app.js:2930` DROPS any row matching `ID_ONLY`. Ticker,
  fee, asterisk and type all read 0 on those rows. And the comfortable reading
  — that the `;` was merely defeating a shipped drop, the recorded
  `isNamelessFundRow` promotion — **is refuted by the menu**: ten of its rows
  are REAL collective trusts with a CUSIP appended and kept today
  (`MFB Coltv Daily 1-5 Yr Cr Bd ; 2.385%; CUSIP: 786993972`, $34,591,222), so
  the 20 are that shape with the NAME COLUMN LOST. *A row that names nothing
  and a row whose name we CUT IN HALF are two classes.*
  **AND ONLY THE PAGE CAUGHT THE FOURTH CONDITION:** with every cell reading
  clean, regenerating the crawlable pages showed Comcast's
  `($ In Thousands) Interest In The Comcast Corporation Employee`
  (**$392,317,000**) had become `In Thousands) Interest In …` — `(` is followed
  by `$`, so the whitespace condition never saw it and the run ate both. The
  `(` refusal took the changed pages from 9 to 8.
  **`(?=\s)` IS LOAD-BEARING AND ITS COST IS NAMED:** its first pinned case was
  protected TWICE (the `(` refusal covers the parenthetical), so the mutation
  passed and the suite exited 1; measured through the real cleaner it is the
  only protection for **320 distinct names / 328 rows**, best member
  `£ID S00 INDEX` -> `ID S00 INDEX` ($10,040,427) where **`£` is a garbled `F`**
  and the filing says FID 500 INDEX. It also refuses genuine glued debris —
  `|Fidelity Growth Company Fund`, `_T. Rowe Price Retirement 2025` — which is
  residue, not a defect.
  **Named residue:** the 166 rows whose remainder names no fund either (fourteen
  one plan's unit PRICE, `, $21.03/unit` on $8,188,833) are untouched; the 22
  `*`, 73 `+` and 38 `(*)` rows keep their markers.
  **AND THE RESIDUE'S OWN PRESCRIPTION — "want QUALIFYING" — IS REFUTED, SIZED
  2026-10-12 01:4xZ: "names no specific fund" WOULD BE FALSE, because the fund
  is in the ISSUER cell.** Both surfaces print `issuer · name`, so T/J
  Inspection publishes `American Funds Trgt Date Ret 2050 R6 · @
  $265.815586/unit` and Harmon City `Fidelity Advisor Contrafund · ,
  $21.03/unit` — the reader IS told the fund, and **16 of these rows resolve a
  correct TICKER off that cell** (FSKAX, DODIX, FXNAX, FSSNX, FSPSX). Nor is a
  strip worth it: `$265.815586/unit` is no better a name than
  `@ $265.815586/unit`. The honest change is to WITHDRAW the price from the name
  column so the cell reads the issuer alone, which is a display question about
  what the page prints for an empty name, over **11 plans / 27,860 ppl**.
  **WHOLE CLASS: 180 published+served rows / 11 acks / 11 plans / 27,860 ppl /
  $72,915,858**, of which the page already qualifies 20 and 160 publish as a
  holding (16 ticker, 2 fee, 2 asterisked); filed types blank 111, `Pooled
  separate account` 30, `Mutual fund` 16. Largest: Calvert Masonry's `at $25.82
  per Share` at **87.88% of its whole menu** / $10,085,008, typed `Company
  stock`. **One named instance of a gated class inside it:** T/J Inspection's
  `@ $376.462539/unit` · iss `Vanguard 500 Index Adm`, typed **`Pooled separate
  account`**, resolves **VFIAX at 0.04** — the 06:5xZ `pooledVehicleRow` class
  reached through the ISSUER cell rather than the name, unsized by that route.
  `docs/accuracy-log.md` 2026-10-12 (00:5xZ) and (01:4xZ).
- **REFUTED 2026-10-12 01:4xZ, DO NOT BUILD IT — THE 00:5xZ ARM RUNS TOO EARLY
  IN ITS OWN CHAIN, THAT IS REAL AT 58 ROWS, AND A FIXED-POINT LOOP IS NET
  HARMFUL BY READERS.** Several LATER arms of `cleanFiledName` strip a leading
  TYPE CAPTION and expose debris the arm has already walked past
  (`Mutual Fund, , $21.03/unit` -> `, $21.03/unit`) — the
  `lib-disclose.mjs:690` ordering shape again, and ***one of two spellings is
  worse than neither met INSIDE the arm written to close its previous
  instance.*** Over every published+served row: **1,261 rows / 435 plans /
  1,123,895 ppl / $12.6B still lead with punctuation, of which only 58 / 12
  plans / 18,666 ppl are ORDER** (a second pass of the shipped cleaner changes
  them) and **1,203 are the arm's own deliberate refusals** — asserted without
  reading a row by the leading-token histogram, `(` 597 / `$` 248 / `+` 82 /
  `*` 56, which is exactly the four conditions that ship earned. *A residue
  dominated by the tokens a change refuses is the change working.*
  **ALL 58 READ AND THE ARITHMETIC INVERTS BETWEEN ROWS AND READERS: GAIN 9
  rows (8 genuine) / 3,243 ppl · NEITHER 47 / 5,442 · HARM 2 rows / 2 plans /
  10,236 ppl.** On rows a loop reads 9-against-2 and looks obvious; on readers
  it is 2,988 against 10,236. The two harms are the welded-table-row class —
  `$ 256,144 $ - BOARD OF TRUSTEES OF SMART LOCAL UNION N` (4,078 ppl) and the
  Plumbers Local 130 twin (6,158) — where **the `$` is what marks the string as
  a dollar figure**, exactly as the `(?=\s)` entry one hour earlier records; the
  condition protects these when the `$` is glued to its digits and cannot when
  the filer typed a space. Six clean names are the whole prize (Canton's
  `Voya`, Robotic And Ai's `Fidelity International Index`, New Chapter's `MFS
  Massachusetts Investors Fund`, Standley's `INT'L EQUITY INDEX`, Bankers
  Healthcare ×2). ***And a count keyed on a vocabulary measures the vocabulary,
  met on my own three-letter test:*** the classifier put `@ $29.6068 fad` ->
  `$29.6068 fad` in GAIN because `fad` is three letters, and it is OCR damage
  for `bid` — one row of nine, visible only by reading all nine.
  `docs/accuracy-log.md` 2026-10-12 (01:4xZ).
- **ORIGINAL SIZING, kept because it is what was predicted:**
  **SIZED 2026-10-11 23:3xZ — A LEADING PUNCTUATION RUN THAT THE
  DISPLAY CLEANER DOES NOT REACH: 805 published+served rows / 244 acks /
  6,032,073 ppl / $3,545,265,528, of which 639 are strippable and 166 want
  QUALIFYING instead.** `® Fidelity Low-Priced Stock` ($28,983,476 / 14,426
  ppl, where the ® has been separated from `Fidelity®` and moved to the front),
  `= T. Rowe Price Instl Large Cap Growth` ($25,582,065 / 22,720 ppl), `_ T.
  Rowe Price Retirement 2030` ($19,201,521). A token made only of punctuation
  names no fund BY CONSTRUCTION, so this needs **no attestation witness at
  all** — unlike every other name class on this list.
  ***DO NOT CARRY A STORED-NAME COUNT: `cleanFiledName` ALREADY REMOVES 2,113
  OF THEM AND THEY REACH NO READER*** — 72% of the stored class — because it
  strips a leading em-dash and hyphen today. It does NOT strip `,` (178), `.`
  (168), `+` (73), `|` (56), `@` (54), `(*)` (38), `_` (34), `;`, `*`, `#`,
  `«`, `|_|`, `:`, `©` — 53 distinct tokens. And **`—_ T. Rowe Price Retirement
  2030` cleans to `_ T. Rowe Price Retirement 2030`**, removing one debris
  character and leaving the next: *one of two spellings is worse than neither*,
  met INSIDE a shipped arm.
  **PRICED, AND IT IS LEGIBILITY: ticker gained 1 / LOST 0, fee 0/0/0** through
  both copies of `renderRow` from HEAD's own app.js (the working tree was held
  by another agent), the one gain `: MidCap Index` -> FSMDX ($297,722 / 1,772
  ppl). *The nameRaw discipline is the whole correctness of that figure* — see
  the method rule below; varying `nameRaw` reported 3 losses that cannot happen.
  **NAMED RESIDUE, a different class: the 166 whose remainder names no fund
  either.** Fourteen are ONE plan (6,501 ppl) publishing a unit PRICE as a
  holding — `, $21.03/unit` on **$8,188,833**, `, $161.27/unit` — and one is
  `Ź ANTONINI FREIGHT EXPRESS, INC. 401(K) & PROFIT SHARING PLAN`, the plan's
  OWN NAME as a holding (the Home Depot form-artifact shape). *A row that names
  nothing and a row whose name we mangled are two classes.*
  Not shipped this cycle because the twin lives in app.js and another agent
  held it; the arm is a character-class widening of an existing strip plus its
  `gen-generic-twin` slice, and `index.html` must be restamped.
  `docs/accuracy-log.md` 2026-10-11 (23:3xZ).
- **REFUTED 2026-10-11 23:3xZ, DO NOT REBUILD IT — THE LADDER WITNESS: a
  majority of same-menu siblings cannot settle a name's orientation, because
  the majority ordered form CAN BE THE DAMAGED SPELLING.** Found from Charles
  River Laboratories (13,269 ppl), where `wrapRepair` abstains on `Trust TD2
  Capital Group 2030 Target Date Retirement Trust TD2` ($78,123,399, 6.4% of
  its menu) beside eleven undamaged siblings. **The abstention is the shipped
  arm being RIGHT**: replayed with the arm's own fixture as a positive control
  (28 attestations), the candidate `Capital Group 2030 Target Date Retirement
  Trust TD2` is attested **ZERO** times as any plan's whole filed name and its
  undamaged in-menu sibling **once** — a thinly-held collective-trust share
  class can never satisfy a verbatim-attestation floor of 3. *So the floor's
  recorded price of "61 rows, mostly a different family" is a property of the
  store it was measured on.*
  The replacement — strip a leading run where the vintage-normalised remainder
  is the ordered form of >=3 OTHER rows in the same menu — reaches the row with
  7 siblings and sizes at 2,061 rows / 716 acks / 4,466,807 ppl / $11.9B, **and
  its own member list kills it**: `Fidelity Freedom 2040 Fund` is CORRECT and
  fires because seven house-less siblings outvote it, so the strip would delete
  the house from the one row that has it. The class also holds all three
  recorded orientations — a share-class lead already publishing VFFVX (where
  stripping destroys the only evidence of the right class) and a true ROTATION
  publishing RFHTX (where neither strip is a name). ***A floor of three lets
  damaged rows license the damage*** holds for a MAJORITY witness too, and
  worse. It is NOT the witness closed on 2026-10-03 — that one read a bare
  sibling a column shift guarantees — which is why it was worth testing.
  `docs/accuracy-log.md` 2026-10-11 (23:3xZ).
- **THE BARE-BRAND FEE PATTERN ON A PUBLIC COMPANY'S OWN STOCK — SIZED
  2026-10-11 23:5xZ AT 38 published+served rows / 37 acks / 373,602 ppl /
  $55,149,189, AND THE QUEUED ARM IS REFUTED. NOTHING SHIPPED.** `Eagle
  Materials, Inc., 33,120 shares` still publishes **0.75 on $8,172,691 to
  140,681 readers** from `fund-er.js:484`'s `[/eagle|carillon/i, 0.75]`; the
  common-stock half is 24 rows / 235,754 ppl / $32,109,903 (also `American
  Eagle Outfitters, Inc.` and five spellings of `Wells Fargo & Co New`), and the
  rest is the bank's own DEBT, its CDs, two commercial-mortgage rows, bank
  deposits and **two rows of GOLD BULLION** (`1 oz U.S. Gold Eagles`, $458,000)
  that the bare token `eagle` prices.
  **THE PRESCRIBED SWEEP WAS DONE AND IT IS THE RIGHT INSTRUMENT: `FUND_ER` has
  159 entries, 65 carry a FIXED-PHRASE branch, and exactly ELEVEN are bare
  brand** — `geode`, `american funds`, `victory sycamore`, `janus henderson`,
  `dfa |dimensional`, `galliard|putnam stable|invesco stable`, `neuberger
  berman`, `wells fargo|allspring`, `eagle|carillon`, `oakmark`, `loomis
  sayles` — **pricing 199,019 of all 1,721,920 published+served rows**,
  attributed by SENTINEL (each entry's ER replaced with a unique number in a
  copy of the file, so the loop and the variant expansion are production's own;
  control `non-sentinel price moved 0`).
  ***THE PRODUCT-TOKEN REQUIREMENT FAILS IN BOTH DIRECTIONS, measured through
  BOTH copies of `renderRow` over all 1,721,920 rows (13,776 candidates by a
  superset-by-construction narrowing, 20,342 non-candidates sampled, 0
  differing): FEE LOST 166 rows, of which 38 are the defect, 90 are a BARE
  HOUSE name (its own recorded class) and 27 ARE REAL FUNDS LOSING A PLAUSIBLE
  HOUSE FEE*** — `Carillon Clarivest I` ($8,802,647), `Allspring Gov Sec I` ×4,
  `Allspring Spcl MidCpVal CIT MD`, `WELLS FARGO ADVANTAGE SPEC MD`, `Eagle MLP
  Strategy I`, `1ST EAGLE RSNG DIV A` and more. 38 genuine against 27 wrong is
  not a trade worth making.
  **AND IT ADDS 50 FEE CLAIMS, which the item was registered as not doing.**
  `issuerPricedER` (`app.js:2135`) applies `if (er === priceOf(iss)) return
  null` — *the issuer must not supply the answer by itself* — so while the bare
  brand prices, `iss "Allspring"` answers alone and the composed fee is
  suppressed; narrow the entry and the guard stands down, publishing 0.45 on
  `iss "Allspring" · name "Diversified Capital Builder"` and 49 more. ***A
  NARROWING IN A LOOKUP TABLE IS NOT A NARROWING AT THE CALL SITE THAT COMPOSES
  IT***, and only the differential's `fee gained` column could show it.
  **THE FILER'S OWN TYPE CELL IS REFUTED AS THE REPLACEMENT WITNESS, with its
  own numbers: 813 priced rows / 1,454,616 ppl / $5,605,055,636 carry a type
  naming a non-fund and it witnesses nothing** — `Government securities` 578
  rows is real government-bond FUNDS (`American Funds U.S. Government
  Securities Fund R6`), `Corporate debt` 137 rows is real corporate-bond funds,
  and `Company stock` **98 rows / 466,449 ppl / $4,783,571,417 is dominated by
  Vanguard Target Retirement funds**, mis-filed outright. The type cell names
  the ASSET CLASS, not the vehicle, and here it is also simply wrong.
  **TWO CORRECTIONS TO THE 21:5xZ SIZING:** `Eagle Financial Services, Inc.` is
  **NOT** a third company priced as a Carillon fund — in the store it is the
  ISSUER CELL of 160+ genuine `Carillon Eagle` rows (Carillon's own legal
  entity), and the one row where it is the NAME is the bare-HOUSE class; and the
  Wells Fargo family is larger than the recorded 14 rows / ~59,000 ppl.
  **DO NOT REBUILD A VOCABULARY FOR THIS.** `Eagle Materials` and `Allspring
  Precious Metals` differ only in that `Materials` is a sector word and
  `Precious Metals` a fund strategy, so ***the complement of a vocabulary
  measures the complement of that vocabulary***; and a corporate-legal-form
  conjunct re-opens the `Inc`←`Income` trap INSIDE the arm (`Allspring Ultra ST
  Inc A`), needing a comma-position rule on top — three vocabularies for 38
  rows. **WHAT WOULD SETTLE IT IS A REGISTRY WITNESS AND IT IS AN ASSET, NOT AN
  ARM:** `sec-funds.json` registers `Allspring Precious Metals Fund` and
  registers nothing for `Eagle Materials, Inc.`, but the browser must never
  download the 29,406-row index, so it needs a generated build-time table in
  `sec-tickers.js`'s shape carrying a per-`(issuer, nameRaw)` "the registry
  attests a fund" bit, consulted by all eleven bare-brand entries. A new asset
  every visitor downloads: **owner's call, sized here and not built.**
  `docs/accuracy-log.md` 2026-10-11 (21:5xZ) and (23:5xZ).
- **REFUTED 2026-10-11 21:4xZ, DO NOT REBUILD IT — a LEADING HOUSE with a
  second house's fund underneath it, where the prefix turns out to be INERT.**
  The O'Connell Companies (334 ppl) prefixes all 26 rows with `T. Rowe Price
  Investment Services ` and the page answers five foreign-house rows five ways
  (`… Fidelity Total Market Index Fund` -> FSKAX 0.015 and `… Fidelity US Bond
  Index Fund` -> FXNAX 0.025, against `… Blackrock Total Return Fund` 0.4,
  `… Victory Sycamore R6 Fund` 0.55 and `… Fidelity Global Ex US Fund` blank,
  all three with no symbol). **The strip is refuted first** — the prefix is the
  HOUSE for twenty rows, welded `… Retirement 2030 Fund` publishing TRRCX at
  0.55 where the bare remainder publishes nothing — **and the replacement
  prescription (a SECOND resolver attempt on the remainder) GAINS 0 OF 5**: with
  a positive control, every one of the five resolves IDENTICALLY with and
  without the prefix. So the inconsistency is **plain coverage**, not a weld,
  and there is nothing here to repair with a name change.
  ***AND THE PIN IS WHAT STOPPED IT:*** the whole-store sizing pinned the
  Victory row as a must-see BY ACK and **threw rather than printing a
  population** — without it a number would have been published for a mechanism
  that moves nothing. **Also withdrawn: `sec-tickers.js`'s pin
  `(CL)Victory Sycamore Established Val R6` -> VEVRX does NOT prove the weld
  blocks a symbol** — that is Sycamore **Established Value** and the filed row
  is Sycamore **R6 / Small Company**, a different fund of the same family.
  ***An inconsistency inside ONE menu is strong evidence that something is wrong
  and no evidence at all about WHAT*** — vary the suspected cause and re-render
  (six calls) before attributing it. Fourth instance of *a motivating case
  outside its own repair*, and the first where the repair moves zero rows.
  Named residue, neither a weld: that menu's bare `T. Rowe Price Investment
  Services` row (the bare-HOUSE class) and its `iss "T. Rowe Price Investment
  Services :"` / `name "Clearbridge SC Growth Fund"` row (the `houseCore` class,
  colon still attached). `docs/accuracy-log.md` 2026-10-11 (21:4xZ).
- **SHIPPED 2026-10-11 17:0xZ — THE HOUSE CONTRACTED AND THE PRODUCT WITH IT:
  18,802 published+served rows / 4,575 keys / 7,702 acks / 7,715 plans /
  6,300,982 ppl / $25,793,171,689 gain an ASSERTED symbol**, ticker lost 0 /
  swapped 0 / asterisked 0, fee gained/lost/changed 0/0/0, name 0, shownType 0,
  row membership 0, and a non-candidate control of **1,702,234 rows differing on
  0** — measured through BOTH copies of `renderRow` over all 1,721,920 rows.
  Table **7,762 -> 12,337 keys, ADDED 4,575 / REMOVED 0 / CHANGED 0**, all 4,575
  attributable to this arm (4,318 via the raw name, 257 via the cleaned one), so
  **0 drift**. `PARSER_VERSION` stays 203; one surface by construction
  (`build-seo-pages` has 0 ticker-resolver references). Cost, because every
  visitor downloads it: `sec-tickers.js` 68,102 -> **102,074 bytes gzipped**.
  ***DO NOT CARRY THE SIZING'S 7,747 rows / 1,763,677 ppl — THE DELIVERY IS
  2.4x ON ROWS AND 3.6x ON PEOPLE, because that screen was keyed on the
  contracted HOUSE and the biggest sub-family's blocker is the PRODUCT.*** One
  probe settled it: `AMERICAN FUNDS 2055 TARG DATERET R6`, house spelled in
  FULL, resolves to **nothing**, while `American Funds 2055 Target Date
  Retirement R6` resolves RFKTX. *A screen keyed on one of two damaged tokens
  measures one of two damaged tokens.*
  **ONE RELATION AND NO VOCABULARY, which is the whole design:** each FILED
  token consumes one or more CONSECUTIVE series words, its letters a subsequence
  of their concatenation AND including the FIRST LETTER of each. Nothing knows
  that `TARG` means `Target`; the registry says which series exists, and the
  same relation does the house, so `AMERFUNDS`, `AMERFDS`, `Amer Fds`, `AF` and
  `AMF` all qualify unlisted. The family is REGISTRY-DERIVED — a registrant
  registering `Class R-2E`/`R-5E`/`529-A` — **39 registrants / 66 series, every
  one a Capital Group trust by reading, 0 foreign houses**, and `assertAfFamily`
  throws if that changes. The class comes out of the registry's own `className`,
  so R-4 and R-6 stay distinct, and a row stating NO class is REFUSED (without
  that, 4,813 further rows would assert a Class A symbol).
  **THE MyCompass DECOY IS REFUSED BY STRUCTURE, not a blocklist:** the house run
  must be LEADING, so `MyCompass Amer Fds 20XX Fd R` (~390 rows, which this file
  records as a WRAPPER lead CORRECT AS FILED, 0 of 608) reaches neither the gain
  set nor the pooled refusal. `pooledRow` is asked PER ROW and refuses 1,282 rows
  / 599 keys / 432,087 ppl. Seeded uniform draw of 26 with each TYPE printed:
  **26 of 26 correct, 0 asterisked**; across all 18,802 the type cells are
  `Mutual fund` 15,285 / blank 3,387 / `Cash / short-term` 127 /
  `Government securities` 3, and the last two were read separately (money-market
  and government funds typed by ASSET CLASS, which is not a vehicle).
  **IT IS THE ONE ARM EXEMPT FROM `registrantAttested`, and that is a judgment
  with evidence.** That guard asks whether the registrant's distinctive
  vocabulary appears in the FILED spelling, and this arm's whole subject is a
  filed spelling that abbreviates it — so it refutes the premise instead of
  testing it: it refuses **1,557 of the 18,802 rows / 456 keys**, and asking it
  of the house-repaired spelling rescues only 597. The MEFS lesson in its
  general form — **and the 2026-10-11 20:5xZ attestation ship did NOT disturb
  this exemption, deliberately: that change widened the guard's INPUT to a
  destination-blind typo repair, where this arm's repair SUPPLIES the house from
  the registry and so is the circular case. The exemption stands for the
  stronger reason this entry already gives, and asking the guard of the
  house-repaired spelling remains the refuted route (597 of 1,557).** What
  replaces it is stricter and computed against the repaired
  reading, with three whole-population measurements: 22 adversarial probes all
  abstaining (including `American Funds MFS Value R6`, whose series DOES
  register a Class R6), `namesManager` naming **16** managers across all gained
  rows and **every one Capital Group's own series vocabulary**, and all **56**
  leading house runs in the store enumerated and READ with **0 decoys**.
  ***THREE DEFECTS IN MY OWN ARM, each a recorded rule:*** `houseRun` leaked the
  SKIP set so `American` alone passed as the house (`American Century Growth R6`
  accepted — *nothing executes a comment*, and the comment asserted the
  opposite); a four-letter floor I shipped on reasoning cost **684 genuine rows**
  and protected nothing, a floor of 2-vs-1 moving **0** (unreachable by
  construction), its one target refused by the series match anyway — ***the rows
  a predicate matches are not the rows a change fixes***; and my noise list held
  `fd`/`fds` and not `fnd`, costing **276 rows** — *a count keyed on a
  vocabulary measures the vocabulary*, met INSIDE an arm written to avoid one.
  **AND THE DIFFERENTIAL'S NARROWING WAS NOT A SUPERSET, which only its own
  control revealed:** `/amer|capital/i` put **1,839 genuine gains in the CONTROL
  bucket** (`AMF 2025 TD RET INC R6` contains neither string) and printed
  CONTROL FAILED; re-keyed on membership in the ADDED-KEY SET — a superset by
  construction, given REMOVED 0 / CHANGED 0 — the control reads 0 and the gain is
  18,802, not the 16,963 the contaminated run reported.
  Tethered by `scripts/af-abbrev-test.mjs` in `site-test`: 9 must-fire, 15
  must-not-fire, 6 single-protection mutations and 4 invariants, exiting 1 **if a
  mutation passes**, CI-safe by carrying its own FROZEN registry so an SEC
  refresh cannot redden it.
  **STILL OPEN, named residue and none of it a gap in this arm:** the **FEE**,
  where **10,996 of the 18,802 gained rows publish a pattern-table estimate**
  beside their new symbol (`fundERRow` prices the NAME) — the owner-gated fee
  family, *a fee is SOURCED, never derived*; **1,374 rows / 785 acks / 630,017
  ppl carry the house ONLY in the ISSUER cell** and would answer if it were
  prepended (the recorded `houseCore` class, name-anchored on the measured rule
  that *the issuer cell routinely holds the CUSTODIAN*); **4,813 rows state no
  class** (the comparable half); **1,202 rows** name only `American` or only
  `Capital` (the `NO_SKIP` cost); **239 rows / 147,725 ppl** state a bare `A`,
  deliberately abstained because `a` is both the article and a retail class; 8
  rows weld four series words, 8 have a product run under four letters, 5 are
  genuinely ambiguous; and **the 2025/2020 vintages abstain unless the filing
  says `Income`**, the registry carrying them only as
  `… Target Date Retirement **Income** Fund` — which is why the motivating menu
  delivers **7 of its 8** rows and is correct, since *a rename is a FACT that
  must be SOURCED*. `docs/accuracy-log.md` 2026-10-11 (17:0xZ).
- **SHIPPED 2026-10-11 10:5xZ — A COLLECTIVE-TRUST PLATFORM'S FABRICATED FEE,
  WHEREVER THE FILER LEFT THE TYPE CELL BLANK: 315 published+served rows / 70
  acks / 70 plans / 64,085 ppl / $523,244,544 stop publishing an expense ratio**
  — fee gained 0 / changed 0, ticker lost/gained/swapped 0/0/0, asterisk 0, name
  0, shownType 0, row membership 0, and 17,696 sampled non-candidates differing
  on 0, measured through BOTH copies of `renderRow` over all 1,721,920 rows.
  flexPATH Strategies runs a CIT target-date platform; `noPublicPrice` reads the
  TYPE cell and `fund-er.js`'s generic target-date pattern published **0.1** on
  164 BLANK-typed and 151 `Mutual fund`-typed rows (plus 11 at the stable-value
  0.35 and 4 at 0.06). One disjunct, `CIT_PLATFORM_NAME`, in
  `isCollectiveTrustName`; `PARSER_VERSION` stays 203 and `sec-tickers.js` is
  byte-unchanged (verified — `noPublicPrice` gates only `er` at `app.js:4164`
  and changes no name a resolver is asked). ONE SURFACE BY CONSTRUCTION:
  `build-seo-pages` has 0 references to `fundER`/`lookupTicker`/
  `fundTickerInfo`/`noPublicPrice` and publishes no per-fund fee, so the page
  diff is INAPPLICABLE rather than skipped.
  **THE WITNESS IS INTERNAL AND NEEDS NO REGISTRY: 92 of the 315 sit in a menu
  that ALSO carries a flexPATH sibling the same filer typed `Collective trust`
  and the type gate therefore left blank** — 36 menus / 31,829 ppl where one
  screen answered one question two ways. Liquidity Services 15.74% of its whole
  menu, Red Ventures **27.35% / $73,801,533**, Flory Industries 40.10%, widest
  single withdrawal **82.96%**, 68 rows at >=10% of their own menu.
  **THE BRAND LICENSES IT BY READING, NOT BY SHAPE: all 3,070 DISTINCT stored
  spellings were enumerated and read with 0 DECOYS** (the `AMF` precedent, not
  the `tiaa` one), **0 of 29,406 `sec-funds.json` rows spell the brand**, and a
  seeded uniform draw of 26 withdrawn rows read **26 of 26 genuine** with each
  row's filed TYPE printed.
  ***A FLAG THAT FLIPS IS NOT A CELL THAT CHANGES — DO NOT CARRY 372:***
  `noPublicPrice` moves on 372 rows and **57 publish no fee either way**, an
  earlier arm in the same `er` chain having withheld it already.
  ***AND THE DIFFERENTIAL'S SUPERSET ASSERTION REFUTED MY OWN FIRST PATTERN
  BEFORE A COUNT PRINTED:*** a leading `\b` misses
  `… Ins Co _FLEXPATH MODERATE 2045 RET ACCT` because **`_` is a word
  character**, so the anchor is a `(?<![a-z])` lookbehind — the only reason for
  that 1 row, where the optional separator is the only reason for 61
  (`FLEX PATH IDX AGG 2035 R1`). A bare `flex` is both a measured harm (3
  registered/CIT names wrongly flagged; `\bflex\b` is load-bearing for 84,877
  rows in `fund-er.js`) **and ineffective — it misses the motivating row**,
  there being no boundary inside `flexPATH`.
  **STILL OPEN, named residue and NOT a gap in this arm: 626 rows / 112 acks /
  115,671 ppl carry the brand ONLY in the ISSUER cell and 34 publish a fee.**
  The arm is name-anchored because that cell holds the PLATFORM, not the
  product: Velux America files `Great Gray T. Rowe Price Rtmt Date 2025` under a
  flexPATH issuer and publishes **TRRHX at 0.53**, a different manager's trust
  and a pre-existing member of the owner-gated priced-trust family. Also still
  the owner's: the FEE is never re-priced anywhere here — *a fee is SOURCED,
  never derived*, and `data/fund-facts.json` holds no flexPATH figure.
  `docs/accuracy-log.md` 2026-10-11 (10:5xZ).
- **SHIPPED 2026-10-11 09:5xZ — `MEFS` IS `MFS` WITH AN INSERTED E: 54 published
  rows / 50 acks / 34,059 ppl / $63,973,731 gain a symbol**, ticker lost 0 /
  swapped 0, **comparables shipped 0**, fee 0, name 0, shownType 0, 16,446
  sampled non-candidates differing on 0; seeded uniform draw **24 of 24
  correct**, **0 gains typed a pooled vehicle** (the generator refuses this
  class's 92 pooled rows per row). One `deTypo` pass in `secAsk`, composed with
  the issuer-core arm; `PARSER_VERSION` stays 203; one surface by construction.
  **The correction is REGISTRY-ATTESTED: 0 of 29,406 registry rows spell MEFS
  and 695 spell MFS**, four of our own cells carry both spellings at once, and
  all 303 distinct stored spellings were read with 0 decoys.
  **THE SAME REGEN ABSORBED 66 FURTHER GAIN ROWS / 9,224 ppl / $71,696,270 OF
  PURE TABLE DRIFT, which is the price of the staleness gate this file already
  names as missing:** `sec-tickers.js` was last generated before the day's five
  name and resolver ships, so keys its own cleaner can now reach had never been
  written. ***A table with no staleness gate does not merely risk being wrong;
  it silently withholds the gains of every ship that moved a name.***
  **(THAT GATE IS SHIPPED AS OF 19:5xZ — `scripts/sec-tickers-stamp-test.mjs` in
  `site-test`, keyed on a fingerprint of our code and not on the asset's bytes.
  See the Open-list entry; this drift class is what sized it.)**
  Attribution by token needed no second regen. **Four keys dropped and ALL FOUR
  are discharged** — three are now answered by the page's own chain, and the
  fourth's row is gone from the store (0 of 1,721,920 rows carry that
  `nameRaw`): *a removed key is a loss only if a reader stands behind it.*
  **THAT RESIDUE IS CLOSED AS OF 2026-10-11 20:5xZ — `registrantAttested` IS NOW
  ASKED OF THE REPAIRED SPELLING TOO, AND THE 71 REFUSED KEYS ALL SHIP: 98
  published+served rows / 71 keys / 89 acks / 89 plans / 62,819 ppl /
  $114,559,915 gain an ASSERTED symbol**, ticker lost 0 / swapped 0 / asterisked
  **0**, fee gained/lost/changed 0/0/0, name 0, shownType 0, row membership 0,
  and a 17,218-row non-candidate discharge differing on 0. Table **12,337 ->
  12,408 keys, ADDED 71 / REMOVED 0 / CHANGED 0, and all 71 attributed to this
  arm with ZERO drift.** The whole non-Admiral refusal bucket is now **2 keys**,
  both `HOIBX` cross-house magnets, which is the guard working.
  **THE ENTRY'S OWN ROW AND PARTICIPANT FIGURES ARE SUPERSEDED (106 rows / 96
  acks / 65,542 ppl): the KEY count 71 reproduces exactly and the store has taken
  six data commits since.** The recorded participant sum was the generator's own
  DOUBLE-COUNTED one; 62,819 is plan-deduplicated.
  ***THE JUDGMENT THIS ENTRY DEFERRED IS SETTLED, AND THE TEST IS NOT "DID THE
  FILING CONTAIN THE WORD" BUT DOES THE REPAIR DEPEND ON THE DESTINATION.***
  `deTypo` is a pure function of the filed string, fixed before any resolution
  and blind to which symbol it reaches, so it cannot be attesting our own guess;
  `admAsk` PREFIXES a house drawn from the answer's own registrant and is
  circular. Measured per arm over the whole store, and the other two candidate
  spellings are disposed of by measurement rather than by argument: `aposExpand`
  is **MEASURED INERT** (1,592 touchable cells, 232 resolving asserted, verdict
  moves on **0**), and `houseCore` is a REDUCTION whose token set is a SUBSET of
  what the guard already reads — asserted over all 15,686 distinct issuer cells
  at 0 — so it is STRICTLY WEAKER and could never admit anything.
  **Still open: the 28 rows / 24,399 ppl whose typo is in the ISSUER cell only**,
  whose names are bare products — the `houseCore` class with a typo on top; the
  repair shipped here reads the issuer cell, so part of that class may already be
  covered and the figure needs re-deriving rather than carrying.
  `docs/accuracy-log.md` 2026-10-11 (09:5xZ) and (20:5xZ).
- **SHIPPED 2026-10-11 13:0xZ — AN ADMIRAL SHARE CLASS WITH NO HOUSE: 425
  published+served rows / 315 keys / 159 acks / 159 plans / 950,842 ppl /
  $4,094,444,301 gain an ASSERTED symbol**, ticker lost/swapped/asterisked
  0/0/0, fee 0/0/0, name 0, shownType 0, row membership 0, and ~17,747 sampled
  non-candidates differing on 0 — measured through BOTH copies of `renderRow`
  with one renderer per table against an UNCHANGED app.js. Table 7,447 ->
  **7,762 keys, ADDED 315 / REMOVED 0 / CHANGED 0**, and 315 is `admKeys` to the
  digit, so the whole table change is this arm and there is **no drift in it**.
  Google Llc (160,603 ppl) gains **VWIAX on $559,674,579**; seeded uniform draw
  **26 of 26 correct, 0 typed a pooled vehicle**. One arm appended LAST in
  `secAsk` (additive by construction); `PARSER_VERSION` stays 203; one surface by
  construction.
  ***DO NOT CARRY THE SIZING'S 5,222 rows / 2,790,684 ppl AS THE DELIVERY — the
  clean half is 12x smaller on rows.*** And **CLAUDE.md's own recorded table size
  of 7,350 keys was STALE; the committed baseline was 7,447.**
  **THE WITNESS IS REGISTRY-DERIVED: 107 registered Admiral classes across 28
  registrants -> exactly ONE house, `vanguard`** (the generator THROWS if that
  stops being one), plus the resolved ticker's own `className` must state
  Admiral.
  ***AND `registrantAttested` IS DEFEATED IN BOTH DIRECTIONS, which is the new
  half.*** The 10:1xZ probe predicted the refusal of the plain index funds and it
  held — the arm reaches 13 of Boston Scientific's 14 rows and the guard allows
  **TWO**, store-wide **204 rows / 144 keys refused** against 425 gained — but
  the SAME mechanism **ALLOWS a row naming another house outright**, because a
  registrant's distinctive vocabulary is mostly its PRODUCTS (`500`, `explorer`,
  `windsor`) which the filing repeats. Unguarded it would publish a Vanguard
  symbol on **16 keys**, all read (`MassMutual Core Bond Adm` -> VCOBX,
  `JPMorgan Mid Cap Index Adm Fund` -> VIMAX, `Fidelity Growth Index Admiral` ->
  VIGAX, …). ***So that guard is not a house test: on a houseless class it is
  exactly backwards*** — it refuses the correct rows whose product words are
  generic and admits the wrong rows whose product words are specific. The
  name-side refusal is structural, not `namesManager` (whose magnet entries
  `emerging`/`intermediate`/`primecap`/`mutual fund` flag CORRECT rows): a
  manager phrase the DESTINATION'S OWN SERIES NAME also carries says nothing
  about a foreign house. A foreign house in the ISSUER is deliberately NOT
  refused — all 8 read, every one a platform — on the measured rule that *the
  issuer cell routinely holds the CUSTODIAN*.
  **AND IT CONFIRMS THE 06:5xZ SHIP LIVE ON 8 ROWS: 433 candidate rows carry a
  new key and 425 gain a ticker**; all 8 of the residue were named and every one
  is the render-time vehicle gate working — Sutton Ford's five rows typed
  `Collective trust` ($3.83M of Vanguard Admiral funds held through a trust),
  Wec's two typed `Separate account`. Without `pooledVehicleRow` asked per row
  they would publish a mutual fund's symbol on a pooled vehicle.
  **STILL OPEN:** the **204 refused rows / 144 keys** need a different WITNESS
  and not a different stage — attesting against the house-prefixed spelling is
  **CIRCULAR**, since we supplied the word. **THAT CLAIM WAS TESTED 2026-10-11
  20:5xZ, HELD, AND IS NOW A TETHERED INVARIANT.** The attestation guard's input
  was widened that cycle — but only to a repair that is a pure function of the
  filed string, and this one is not: it prefixes a house drawn from the
  registry-derived Admiral family, i.e. from the ANSWER. `sec-attest-test.mjs`
  pins `Growth Index Adm` and `Total Stock Market Index Adm` as must-REFUSE on
  the shipped inputs AND demonstrates the circularity by doing it — prefixing
  `Vanguard` flips the verdict to attested, which is why the invariant is an
  assertion rather than a sentence. So these 204 stay refused by design and a
  future relaxation of that guard reddens CI by name.
  Also open: **383 cells / ~528 rows whose
  BASE answer is a COMPARABLE** which the additive position never reaches (the
  matcher found the fund without our house and only the CLASS is in doubt — its
  own measured ship). The **FEE** does not move, so Boston Scientific still
  publishes 0.1 on `Growth Index Adm`: owner's call with the fee families.
  `docs/accuracy-log.md` 2026-10-11 (13:0xZ).
- **ORIGINAL SIZING, kept because it is what was predicted — SIZED 2026-10-11
  07:0xZ: AN ADMIRAL SHARE CLASS WITH NO HOUSE:
  5,222 rows / 2,153 acks / 2,790,684 ppl / $8,706,430,036 gross, of which
  2,350 publish a FEE today — AND 1,811 ARE POOLED VEHICLES MY INSTRUMENT COULD
  NOT SEE.** Boston Scientific (34,105 ppl) files **fourteen** `<product> Adm`
  rows with an EMPTY issuer cell, typed `Mutual fund`, publishing a fee and no
  ticker (`Growth Index Adm` at **0.1** where VIGAX costs ~0.05); `Adm` is
  Vanguard's own Admiral class, so **the filing states the CLASS and omits the
  HOUSE**, the inverse of every abbreviation class here.
  **THE WITNESS IS VALIDATED AND THE PRESCRIBED ONE WAS REFUTED BY ITS OWN
  PROBE:** "prefix every registry manager phrase, require a unique answer" fails
  because `CLASS_MARK` excuses `Admiral` for ANY house (`500 Index Admiral`
  answers VFIAX *and* FXAIX). Adding one condition — **the resolved ticker's own
  REGISTERED `className` must state Admiral** — restores uniqueness on all six
  probes and ABSTAINS on the `MM S&P 500 Index Adm` decoy, so ***the `Adm` token
  licenses a CLASS, not a HOUSE*** and the registry supplies the house.
  Candidates 24,525 rows / 7,600 names, 1,363 resolving uniquely, 72
  destinations; largest `PRIMECAP Fund Admiral Shares` -> VPMAX
  ($1,099,556,440 / 5 rows), `Vanguard Equity-Inc Adm Fund` -> VEIRX on 166.
  ***NOTHING SHIPPED BECAUSE THE TYPE-CELL SPLIT IS 1,811 ROWS*** —
  `Pooled separate account` 1,631 / `Collective trust` 118 / `Separate account`
  62 — whose largest is the textbook harm, **`Vanguard Windsor II Fund – Admiral
  Shares` typed `Collective trust` -> VWNAX on $450,834,815**; a further 46 are
  typed `Stable value / GIC` or `Cash / short-term` and trip `renderRow`'s own
  gates, so they are gains NO READER COULD SEE. **My instrument PRINTED the type
  cell — the only reason this is visible — and did not APPLY it:** *a
  measurement that prints a condition it does not apply is a measurement of a
  different population*, the asterisk and row-limit rule met on the vehicle.
  **AND THE REMEDY INVERTS THE SAME DAY'S OTHER LESSON:** the 06:5xZ ship
  concludes the vehicle question cannot be asked where the KEY is written — but
  `gen-sec-tickers.mjs` applies `pooledRow` **per row**, so adding this spelling
  to `secAsk`'s candidate list refuses all 1,811 **by construction**. *Where a
  rule already runs per row that is the cheap stage; it is only a KEY that
  cannot carry it.* Next step is the clean half re-measured through the real
  generator (pooled refused, `registrantAttested` applied, `renderRow`'s gates
  applied) plus a seeded uniform draw printing each row's TYPE.
  **AND THE 09:5xZ MEFS SHIP PREDICTS THAT MOST OF THE CLEAN HALF WILL BE
  REFUSED, WHICH MAKES THE CHEAP FIRST STEP AN ATTESTATION PROBE RATHER THAN A
  25-MINUTE REGEN.** `registrantAttested` requires one of the registrant's
  DISTINCTIVE words to appear in the filed name or the issuer cell, and it
  refused 71 of 73 MEFS keys for precisely the reason that the house token was
  the only distinctive evidence. **This class is HOUSELESS BY DEFINITION** —
  `Growth Index Adm` with an EMPTY issuer cell is the motivating row — so for
  every destination whose registrant says nothing distinctive beyond `vanguard`
  the gain cannot land, and the survivors would be the rows whose product words
  (`PRIMECAP`, `Windsor`) are themselves distinctive.
  **PROBED 2026-10-11 10:1xZ AND THE PREDICTION HOLDS IN SHAPE, HALF THE CLASS:
  5 of 10 houseless Admiral destinations are REFUSED and 5 ALLOWED, and the
  discriminator is not the product at all — it is whether the REGISTRANT'S
  LEGAL NAME contributes a non-descriptive word the filing happens to repeat.**
  `VANGUARD CHESTER FUNDS :: Vanguard PRIMECAP Fund` offers `chester` and
  `primecap`, the filing says PRIMECAP, ALLOW (likewise `windsor`, `500`,
  `extended`); `VANGUARD INDEX FUNDS :: Vanguard Growth Index Fund` offers only
  `vanguard`, REFUSE — and so are `Total Stock Market Index Adm`,
  `Total Bond Market Index Adm`, `Equity-Inc Adm Fund` (its trust is `FENWAY`)
  and `Total Intl Stock Index Adm` (its trust is `STAR`). ***So the refused half
  is the plain index funds, which are the biggest and commonest rows in the
  class, and whether a row lands turns on an accident of which Vanguard trust
  happens to hold its series.*** The probe transcribed `registrantAttested`
  from the generator using only `match-sec-tickers` exports and **reproduced all
  14 of the generator's own control verdicts first** — without that the copy
  would not be the predicate and the probe would be void. Ten minutes against a
  25-minute regen, and it re-sizes the item before a line of the arm is written.
  `docs/accuracy-log.md` 2026-10-11 (10:1xZ).
  ***DO NOT CARRY MY EARLIER SCREEN'S 3,227 rows / 730,481 ppl / $2.51B — IT IS
  CONTAMINATED:*** its largest members carry the house CONTRACTED and my `HOUSE`
  vocabulary listed `vanguard` and not `vangrd`/`vgd`/the typos `Vanard`,
  `VANDGUARD`. *A count keyed on a vocabulary measures the vocabulary.*
  `docs/accuracy-log.md` 2026-10-11 (04:5xZ) and (07:0xZ).
- **FOUND BY THE 03:08 DRAW AND SIZED — A LADDER'S RENAMED VINTAGE: 1,076
  published rows / 1,075 acks / 1,962,602 ppl / $662,789,643 publish NO ticker,
  and 1,034 publish a FEE anyway.** Alimed publishes thirteen `Fidelity Freedom
  Index <vintage> - Institutional Premium` rows; **twelve resolve and the
  `Income` one does not.** ***The control is the rest of the ladder and the
  whole-store split makes it a population:*** the dated vintages resolve on
  383-1,274 rows each (~42%), `RETIREMENT` on 69 of 222 (31%), and **`INCOME`
  on 1 of 1,077 — 0.09%**, 213 distinct spellings.
  **THE CAUSE NEEDS NO EXTERNAL SOURCE TO DIAGNOSE:** `sec-funds.json` registers
  **exactly 14** Freedom Index series and **NONE is `Income`** — the fourteenth
  is `Fidelity Freedom Index **RETIREMENT** Fund` with the identical four-class
  structure (FIKFX / **FFGZX** / FAPIX / FATQX). So the filing names the product
  under its FORMER name, the Oppenheimer/Spartan shape.
  **BUT IT COULD NOT BE SOURCED FROM THIS SANDBOX, WHICH IS WHY NOTHING
  SHIPPED.** A search returns an SEC 497 supplement and an eMoney fund sheet
  both stating the rename effective **2025-09-09**, and `WebFetch` reaches
  neither: a direct probe of `sec.gov` returns **`CONNECT tunnel failed,
  response 403`**, i.e. `http=000 bytes=0`. *A zero-byte fetch reports on the
  query — printing `%{http_code}` and `%{size_download}` is what separates "the
  page says nothing" from "no server was reached".* The in-repo evidence is
  strong but circumstantial, so the next step is **`data/fund-facts.json` via
  the `fund-facts` agent**, not a `fund-er.js` rename written from a summary.
  *A rename is a FACT that must be SOURCED, never inferred.*
  **AND THE FEE IS A SECOND CLAIM THE SAME SEARCH PUTS IN DOUBT:** we publish
  **0.12** on 1,034 of these rows where FFGZX's real cost is reported as
  **0.08** — unverified for the same reason, spanning several classes, so it
  belongs with the owner-gated fee families. Walgreen Co. (**277,328 ppl**) is
  correctly blank, its row typed `Collective trust` with `noPublicPrice`.
  `docs/accuracy-log.md` 2026-10-11 (03:4xZ).
- **THE PARTICIPANT-LOAN NOTE'S OWN SENTENCE PUBLISHED AS A FUND NAME — SIZED
  2026-10-11 15:3xZ AT 245 published+served rows / 222 acks / 330,915 ppl /
  $295,311,069 unqualified (the guards already qualify 425 of the 670 the shape
  reaches, and `isSentenceRow` reaches 0 of them), 1 publishing a ticker and 10
  a fee. NOT SHIPPED, AND THE OBVIOUS REMEDY IS REFUTED BY A PIN ALREADY IN THE
  FILE.** Adt Llc (26,304 ppl) publishes `with loan maturity dates that range
  from 2025 through 2050` at $35,860,898; Estee Lauder (18,363) `outstanding
  loans which have maturity dates through 2045` at $26,080,724; The Kinetic
  Group (5,391) at $13,916,506.
  **ALL 231 DISTINCT NAMES WERE READ AND IT IS THREE POPULATIONS, TWO OF WHICH
  MUST BE SPARED:** a loan sentence naming nothing (49 ending mid-clause — the
  convictable half); **a REAL vehicle with its rate appended** (`Key Guaranteed
  Portfolio Fund, 1.41% interest rate`, `Voya Fixed Account rate at 2%`,
  `Morley Stable Value VI Fund` — nine publishing the owner-gated fabricated
  **0.35**, so the remedy is a STRIP and a qualification would be FALSE); and
  **a REAL corporate BOND with its coupon** (`REGIONS FINANCIAL CORP Coupon of
  5.502 - Maturity date` and nine more, **ALL TEN IN ONE PLAN AT 56,540
  READERS** — Booz Allen's itemized fixed-income sleeve, correctly named by
  issuer with only the maturity VALUE cut).
  ***THE `isSentenceRow` WIDENING IS REFUTED, PRICED OVER ALL 1,721,920 ROWS:
  67 rows / 137,102 ppl, and the `is` VERB reaches 67 where `from|to` alone
  reaches 10.*** `IS` is **Institutional Shares**: it would publish *"names no
  specific fund"* over `WASATCH SM CAP GR IS A` (The Cleveland Clinic
  Foundation, **86,817 ppl / $41,270,369**), ~30 real brokerage EQUITIES whose
  tail is the custodian's own `NFS LLC IS A MARKET` disclosure, and a row
  correctly publishing **VTWNX**. **`lib-disclose:2549` already pins
  `BLACKROCK SP 500 IDX (IS)` must-NOT-fire with the comment "`IS` is
  Institutional Shares; the FUNCTION WORD is the only protection"** — the
  shipped predicate excludes `is` deliberately, and the motivating string's own
  verb is `is`, so the motivating case is unreachable without the harmful half.
  ***So the recorded habit of grepping the pins for a prescription's motivating
  STRING is not enough: grep them for the CONDITION the change touches, which
  for a predicate means reading its must-NOT-fire list before proposing any
  widening.***
  **AND THE TRAILING-FUNCTION-WORD SCREEN THAT FOUND IT IS DEAD — REFUTED THREE
  TIMES BY ITS OWN OUTPUT, EACH TIME ON AN ABBREVIATION.** It read 33,927 rows
  / 17,151,139 ppl of which **32,164 (94.8%) were the trailing `a` arm**
  (`SSgA … Series Fund - Class A`, 6,765 publishing a ticker — a SHARE CLASS,
  and this file already records that trap verbatim); with `a` excluded, `in`
  576 rows is **INSTITUTIONAL** (`FIDELITY FREEDOM INDEX 2060 IN`) and `as` 538
  rows is **ASSET** (`Vngrd 500 Index Fd As` ×56) with **355 of its 538
  publishing a ticker**. ***A trailing-token vocabulary over this corpus
  measures ABBREVIATIONS, not grammar*** — `A` share class, `IN`
  Institutional, `AS` Asset, `IS` Institutional Shares, `IP` Institutional
  Plus — and **the `as` arm's 355 tickers were invisible in a count and
  unmissable in a member list.** `docs/accuracy-log.md` 2026-10-11 (15:3xZ).
- **A BROKERAGE WINDOW'S PERMITTED-HOLDINGS ENUMERATION PUBLISHED AS A FUND —
  SIZED 2026-10-11 18:2xZ AT 21 candidates / 21 acks / 44,638 ppl /
  $239,970,341, of which ~15 ARE GENUINE AND ~6 ARE FALSE POSITIVES OF MY OWN
  CATEGORY VOCABULARY. 0 of the 21 are reached by any shipped predicate and 0
  publish a ticker**, so the resolvers already refuse these names and only the
  NAME and the shown TYPE are wrong; the FEE is right on 20 of 21
  (`bankDepositFee` holds), so this must not be written as a fee change.
  Sabre Glbl (4,338 ppl) publishes `Fidelity Investments deposit, common and
  preferred stocks, options, rights and warrants, c` — **truncated mid-word, at
  12.18% of a $1,067,239,688 menu / $130,029,210, typed `Mutual fund`**; Ora
  Orthopedics `Common Stocks, Mutual Funds, Money Market, ETFs` at **25.89% of
  its whole menu**; Willdan 11.72%, Rambus 9.13%.
  **THE INTERNAL EVIDENCE IS THAT THE TYPE CELLS DISAGREE WITH EACH OTHER
  ACROSS ONE SHAPE — `Mutual fund` 11 / `Cash / short-term` 3 / `Collective
  trust` 2 / `Company stock` 2 / blank 2 / `Exchange-traded fund` 1**, with
  `Certificates of Deposit, Government Bonds, Stock Options, Common Stocks`
  typed **ETF** and `Cash, Exhange-traded Funds, Common Stock and Options` (the
  filer's own typo) typed **Company stock**. *Six verdicts for one shape is a
  type cell carrying no information*, which RULES OUT the cheap type-reading
  fix — the opposite of the recorded classes where a BLANK type defeats a
  suppressor.
  ***READING ALL 21 REFUTED A QUARTER OF THE SCREEN, AND THE MECHANISM IS THE
  DAY'S FOURTH INSTANCE OF A COUNT KEYED ON A VOCABULARY MEASURING THE
  VOCABULARY*** (after the trailing `a`, `IN` and `AS`): `Nuveen Real Estate
  Securities Retirement **Option**` is a REAL fund that matched because the
  derivative and the product suffix are the same token; `Interest-bearing cash -
  **Preferred** Money Market Account` is a money-market TIER, not preferred
  stock; `Money Market Deposit Accounts Matrix Retirement Cash Account` is a
  real cash product whose own name holds three of my categories; and two
  `PRINCIPAL REAL ESTATE SECURITIES … Mutual Funds 1` rows are a real fund with
  debris welded on, which wants a NAME REPAIR and belongs to a different class.
  ***A category noun inside a registered product's own name is not a
  category*** — so position matters and not just presence.
  **THE NARROWER WITNESS IS THE ONE TO BUILD FIRST, and two members supply it
  by naming themselves:** Globus Medical (3,311 ppl) files `… Participant-
  Directed Brokerage Account` inside the string, and Fortune Brands (10,172
  ppl) welds an enumeration onto a real fund (`CERT. OF DEP., GOVERNMENT BOND,
  RIGHTS/WARRANTS TRP STABLE VALUE P`). The honest label already exists —
  `Brokerage window` with `brokRow`, which the same draw printed correctly on
  another plan. At ~15 rows the arm must be very well targeted to be worth it.
  `docs/accuracy-log.md` 2026-10-11 (18:2xZ).
- **SHIPPED 2026-10-12 09:4xZ — A STABLE-VALUE CONTRACT'S WITHDRAWAL-TERMS
  ACCOUNTING SPLIT STOPS BEING PUBLISHED AS AN INVESTMENT OPTION: 171
  published+served rows / 168 acks / 168 plans / 480,837 ppl / $1,550,287,842,
  `shownType` THE ONLY CELL THAT MOVES** — name 0, ticker 0, fee 0, asterisk 0,
  row membership identical at 6,695 both sides, a 21,441-row non-candidate
  discharge differing on 0, measured as a DIFFERENTIAL through BOTH copies of
  `renderRow` over all 1,721,920 rows. 27 rows are at >=10% of their own menu
  and **0 publish a ticker or a fee, so the harm was the CLAIM alone**.
  Northeastern University (14,949 ppl) stops publishing `Non Benefit-Responsive
  Investment Contracts` at **11.70% / $355,740,693**; Universal Health Services
  80,921 ppl, Cisco 72,556, Hackensack Meridian 49,029, Saint Louis University
  8.47%, TTM 12.05%. `PARSER_VERSION` stays 203; canonical in `lib-disclose`,
  SLICED by `gen-generic-twin`, imported by `build-seo-pages`.
  ***THE OBVIOUS CHANGE WAS BUILT, MEASURED, AND REFUSED BY READING ITS OWN
  OUTPUT.*** Adding `fully|benefit|responsive|contract|contracts` to
  `isScheduleHCaption`'s `CAPTION_WORD` survives every count — **all five
  tokens NECESSARY by leave-one-out** (297 / 345 / 339 / 320 / 30 rows), four
  sufficient-alone for 0 (the recorded `instr` signature), newly reaching **416
  rows / 844,976 ppl / $3,249,607,047** — and reading all 99 newly reached names
  found a row it must not touch: **`Security Benefit`, 4 rows / $6,876,337, is
  an insurance HOUSE**, reached because `security` is ALREADY in that vocabulary
  as a Schedule H caption word. ***A TOKEN ADDED TO A CLOSED WHOLE-STRING
  VOCABULARY MULTIPLIES WITH EVERY TOKEN ALREADY IN IT***, and this file already
  pins `Fidelity Government` as a must-KEEP where the house token is the only
  protection. So the arm is a DEDICATED DISJUNCT that cannot compose with
  `CAPTION_WORD` at all, with **`respons` REQUIRED** — the one condition that
  refuses the house, and that also refuses `Fully Benefit` (2 rows /
  $78,428,598), a name cut off mid-phrase, correctly: *a truncated name wants
  reconstruction, not suppression.*
  **THE MOTIVATING ROW IS OUTSIDE ITS OWN REPAIR AND THE DRAW RECORD PREDICTED
  IT.** Yale files `Benefit Responsive` · iss `TIAA Traditional Annuity
  Contract` at 17.6% AND `Non-Benefit Responsive` · iss empty at 9.4%; the
  09:1xZ draw entry recorded them as **two classes, not one**, and the call
  site's own issuer gate enforces exactly that with no new code — of 386
  caption-only rows store-wide, **186 carry an issuer that names something and
  are correctly untouched.** *A queue entry that splits a class before any
  predicate is written is what makes the shipped gate do the work.*
  **TWO SURFACES, TWO CLAIMS, ONE SHARED PREDICATE, inherited rather than
  written:** `isNamelessFundRow` requires a BLANK type cell, so the report's 171
  rows gain *"Filing names no specific fund"* and a TYPED caption is untouched
  there (its filed type is already in a column — hence **0 false vehicle types
  withdrawn**), while on the crawlable pages the same predicate reaches
  `captionFiledType`, whose wording is a SENTENCE: **20 pages, 19 rows gaining
  the label and 1 gaining `— asset type as filed: Collective trust`** (AT&T's
  $14,749,000 row), **0 rows LOSING a label** and no page carrying any other
  difference. The typed half is **29 rows / 29 plans / 50,787 ppl /
  $93,676,026** store-wide.
  ***AND THE PAGE FIGURE NEEDED A SET DIFFERENCE, NOT A GREP:*** my first check
  grepped the `+` side of the unified diff and reported the label appearing on
  **seven unrelated caption families**, because **the whole fund table is ONE
  line and the `+` side carries every label that was already there.** Re-measured
  per page as a set difference: 19 gained, 0 lost, every one a benefit-responsive
  caption — and the same comparison surfaced the typed row, which no label count
  could see. *The artifact ran in the direction of over-claiming.*
  **DO NOT CARRY the sizing's 386 rows / 691,533 ppl**: 186 are held by the
  issuer gate and the rest lack `respons`. Tethered three ways — `lib-disclose`'s
  own import-time THROWS (9 must-see real filed strings, 8 must-KEEP each a
  measured single-protection case, including **`TIAA Traditional Benefit
  Responsive`, 655 rows / $3,192,612,506**, a REAL holding whose name states the
  product with the split as a qualifier); `gen-generic-twin`'s caption probe 16
  -> 21 names **plus its own inert check**, because the existing inert pair is
  satisfied entirely by `CAPTION_WORD` and would stay green if the disjunct were
  lost from the slice (*a probe on one arm of a disjunction is silent on the
  other*); and `smoke-test`'s `__wampoCaption` cross-check, which is what catches
  a hand-edited twin since the generator rewrites `app.js` before probing.
  **STILL OPEN, named residue:** the 186 issuer-carrying rows want the TYPE,
  not a nameless label.
  **THE CONTRACT HALF OF THAT RESIDUE IS CLOSED — SHIPPED 2026-10-12 13:0xZ as
  `isContractBasisCaption`, a THIRD dedicated disjunct: 15 published+served
  rows / 15 acks / 15 plans / 155,492 ppl / $35,565,497**, with `shownType` the
  ONLY cell that moves (name / ticker / asterisk / fee 0, row membership
  identical at 4,324 both sides, a 21,470-row non-candidate discharge differing
  on 0, the narrowing discharged over all 412,783 distinct stored names at 0
  failures), **0 crawlable pages**, 6 rows at >=10% of their own menu (Keltec
  **30.60%**, Achieva 26.88%), largest by readers **Tenet Healthcare, 149,730
  ppl** on a bare `contracts`. `PARSER_VERSION` stays 203.
  ***DO NOT CARRY THIS ENTRY'S OWN `At contract value` 24 rows / $167,946,996 —
  IT REACHES NO READER, AND THE SIZING WAS 2.6x THE DELIVERY.*** Four names are
  ALREADY qualified on origin/main and they are the four LARGEST by dollars:
  `At contract value` (24 rows / $167,946,996), `Contract Value` (2 /
  **$486,386,519**, typed), `At Contract Value`, `Contract Value)`. ***The arm
  that beats this one is `isGenericTypeName`, which lives in `lib-4i.mjs` — the
  PARSER's closed vocabulary — and is reached through the call site's COMPOSED
  `isGenericName` callback.*** I grepped lib-disclose's own display predicates,
  got `false` from every one, and concluded the rows were unqualified; the
  winning arm was never in the file I was reading. **So the motivating string
  of this very entry, and the single largest row in the class, move nothing.**
  **THE BROAD WIDENING WAS BUILT FIRST AND ITS OWN MEMBER LIST KILLED IT**:
  `contract|contracts` in `CAPTION_WORD` newly reaches 45 rows / 15 names, and
  reading all 15 found TWO that are names WE CUT, both among the three largest
  by dollars and 48% of the class's money — `Company Investment - contract
  value` (King Ranch, $8,137,434 at 10.22%, the SECOND HALF of `New York Life
  Insurance Company Investment - contract value`, proved by the ADJACENT row at
  the IDENTICAL value, menu ratio **1.08**, the double-render signature) and
  `Contract — shares` (Brown University, **$47,346,040**, where row 0 is `TIAA
  Traditional — shares` and row 12 `Fixed income — shares`, so `— shares` is a
  COLUMN artifact). `company` and `shares` have been in that vocabulary for
  weeks: **the composition hazard for the THIRD time, and the first to produce
  a name we CUT rather than a firm's name.**
  **SEVEN TOKENS SHIP AND SIX WERE REFUSED AS NECESSARY-FOR-0** (`total`,
  `net`, `the`, `of`, `a`, `s` — every one a token `WD_WORD` carries, which is
  why the vocabulary is written out rather than shared), and **the `respons`
  analogue would have been DEAD CODE**: the subject requirement refuses 0 names
  and is unreachable BY CONSTRUCTION, every other `CT_WORD` token being in
  `CAPTION_WORD` too, so a string lacking `contract` is already reached. It is
  ASSERTED in both directions instead. *And the mutual-redundancy trap fired on
  the way: against my FIRST token set that requirement looked load-bearing at
  **$400,743,085** (`Net investments`), and dropping `net`/`total` as inert
  removed the string from reach — two conditions blocking the same population
  must be priced against each other's FINAL state.*
  **STILL OPEN FROM IT, ~$4.4B and a DIFFERENT question — a real product class
  states itself and is not merely a basis:** +`guaranteed` 9 names / 67 rows /
  **$1,241,700,778**, +`annuity` 12 / 77 / **$2,127,789,272**, +`insurance` 8 /
  19 / $631,495,921, +`traditional` 6 / 19 / $114,990,811 (consistent with
  `WD_WORD`'s own `traditional` refusal, which protects TIAA Traditional),
  +`trust` 2 / 4 / $279,856,537, +`general` 2 / 4, +`stable` 3 / 3, +`fund`
  1 / 1 — each measured, each currently refused.
  **THE CASH HALF OF THAT RESIDUE IS CLOSED — SHIPPED 2026-10-12 11:4xZ, ONE
  TOKEN: 22 published+served rows / 22 acks / 22 plans / 15,855 ppl /
  $2,050,182 gain the nameless label and 3 crawlable pages each gain one
  `— asset type as filed: Cash / short-term`**, with `shownType` the ONLY cell
  that moves (name / ticker / fee / asterisk 0, row membership identical at
  4,098 both sides, a 21,473-row non-candidate discharge differing on 0, the
  narrowing discharged over all 412,783 distinct stored names at 0 failures).
  `Cash, non-interest bearing` is Schedule H line 1a's OWN caption and `non`
  was the single token `CAPTION_WORD` lacked. `PARSER_VERSION` stays 203.
  ***THE RULE THIS SHIP'S PREDECESSOR EARNED WAS APPLIED RATHER THAN QUOTED.***
  That entry says a token added to a closed whole-string vocabulary multiplies
  with every token already in it — and its prescription has an ESCAPE CLAUSE,
  *read every newly reached name*, which is the half that licenses a widening
  rather than forbidding one. All **49** newly reached distinct names were
  enumerated and READ: **15 blank-typed, every one a spelling of the one
  caption** (`Cash (non-interest bearing)`, `CASH, non- interest bearing`,
  `Cash – Non Interest Bearing`), and **34 typed, of which 33 are
  `Cash / short-term`** (`Non-interest bearing cash` ×145) and ONE is
  `PREFERRED STOCK, NON` typed `Collective trust`, a caption cut mid-phrase
  that gains only the type SENTENCE and correctly not the nameless label.
  **0 DECOYS**, and structurally so: `non` matches as a WHOLE TOKEN, so
  `Nontraditional` and `Nuveen` are single tokens this vocabulary does not
  carry, and a real fund that negates something is held by the tokens it
  deliberately omits (`equity`, `index`, `fund`, `lending`). Those pins are
  **labelled nearest-reachable shapes, not measured single-protection cases**,
  because the store holds no real fund this token reaches and a fixture must
  not claim to be one. ***DO NOT CARRY the predicate-level 25 rows / 17,212
  ppl*** — 3 rows carry an ISSUER and are held by the call-site gate, the same
  discrepancy as this entry's own 386 -> 171. **Named cost, real and invisible
  today: every token added to this vocabulary in future now composes with
  `non` as well.**
  `docs/accuracy-log.md` 2026-10-12 (09:4xZ) and (11:4xZ).
- **FOUND BY THE 02:08 DRAW, UNSIZED — A PLAN'S POSTAL ADDRESS AND AN EXPENSE
  LINE PUBLISHED AS HOLDINGS, ON ONE 239,138-PARTICIPANT PAGE.** Publix Super
  Markets (15 funds, ratio 0.974) publishes **`PUBLIX SUPER MARKETS, INC. 3300
  PUBLIX CORPORATE PARKWAY LAKELAND, FLORIDA`** at $33,811 and **`Fees paid by
  participants`** at $2,283,079, both with a BLANK type cell, no ticker and no
  fee. The address is a Form 5500 HEADER FIELD published as an investment option
  — the Home Depot form-artifact shape, except that this entry IS confident and
  IS served. The expense line belongs to the subtotal / not-a-holding family and
  **no shipped predicate reaches either**: they name no fund yet are not type
  captions (so `isGenericTypeName` is blind) and carry real words (so
  `hasNoFundIdentity` is too). The honest label already exists; the witness does
  not.
  ***THE DRAW'S OWN `--rows` LIMIT HID ALL THREE FINDINGS*** — every one sits
  below row 9, so the menu had to be re-read in full. *The row limit is one of
  the conditions a measurement must apply*, met this time on my own instrument.
  **SHIPPED 2026-10-12 03:4xZ AS `isForfeitureAccountRow` — 58 published+served
  rows / 58 acks / 58 plans / 411,316 ppl / $983,342,432, `shownType` the ONLY
  cell that moves** (name / ticker / fee / asterisk / menu share all 0, a
  20,369-row non-candidate discharge differing on 0, measured as a DIFFERENTIAL
  through BOTH copies of `renderRow` against origin/main's own app.js file),
  **of which 28 had a FALSE VEHICLE TYPE withdrawn** — `Mutual fund` 13,
  `Cash / short-term` 9, `Collective trust` 4, `Stable value / GIC` 1,
  `Separate account` 1. Row membership cannot move BY CONSTRUCTION: no name
  changes and `app.js:2930`'s `ID_ONLY` drop reads the cleaned name.
  ***AND ITS DOLLAR FIGURE IS CORRECTED — THE CLASS IS ≈$21,553,000, NOT
  $983,342,432, BECAUSE THE ROW I CALLED 96% OF ITS MONEY WAS FABRICATED BY OUR
  OWN PARSE (2026-10-12 05:3xZ).*** Hartford's filing reads
  `Master Expense Account / *HARTFORD MASTER EXPENSE FUND ** $ 4` in a schedule
  marked `($ In Thousands)`, so the real value is **$4,000**; the $961,793,000 we
  publish is the NEXT summary line's total (`Mutual Funds` 961,793). The LABEL
  stands and the rule still fires; the row, plan and participant counts are
  unaffected. ***A measurement can be right about the PAGE and wrong about the
  FILING*** — every priced column here was measured correctly through both
  renderers, and the error was quoting the largest number in a correct
  measurement as a fact about the plan. See the mis-pairing entry below.
  `PARSER_VERSION` stays 203; canonical in `lib-disclose`, SLICED by
  `gen-generic-twin`, imported by `build-seo-pages`; tethered by
  `scripts/forfeit-acct-test.mjs` in `site-test` (step AND `paths`, with the
  generator, because the twin is GENERATED).
  ***DO NOT CARRY THE SIZING'S 125-OF-132 / ~497,000 ppl AS THE DELIVERY***,
  which is the figure below: the shipped witness is the closed-world RESIDUE,
  not the fee, and it refuses ~18 further rows (`asset` 7, `cash` 9, `annuity`
  2) that the fee witness would have admitted.
  **THE WITNESS CHANGED STAGE BETWEEN THE SIZING AND THE SHIP, AND THAT IS THE
  FINDING: the fee is the right discriminator and the WRONG INPUT, because
  `build-seo-pages` has 0 references to `fundER`/`lookupTicker` and publishes no
  per-fund fee** — so a fee-keyed gate labels a row on the report and not on the
  crawlable page, and ***a rule that labels a row on one surface and not the
  other is worse than either answer.*** The shipped test asks only the NAME
  (`isLoanAccountRow` ARM B's design) and is therefore symmetric. **THE TWO
  WITNESSES THEN AGREE ON THE FIRING SIDE, which is the control that the
  substitution is sound: of the 58 rows it fires on, ZERO publish a fee and ZERO
  a ticker, while 15 of the 111 it refuses publish a fee and one publishes
  VMFXX.**
  **THE WORD LIST IS MEASURED: leave-one-out over all 1,721,920 rows DELETED 49
  OF 83 candidates as necessary-for-0 and the firing set is IDENTICAL with the
  34 survivors**, each with a single-protection case pinned by name (`account`
  40, `forfeiture` 25, `forfeitures` 16, `expense` 12, `budget` 8, `holding` 6,
  then a tail at 1-3 including `master` — the $961,793,000 row). **What the list
  OMITS is more load-bearing than what it contains:** `fund`, `trust`, `money`,
  `market`, `stable`, `guaranteed`, `interest`, `government`, `index`, `asset`,
  `cash` and `mutual` are absent on purpose and that absence is the only thing
  refusing a real vehicle's forfeiture sub-balance.
  ***FIVE OF MY OWN MUTATIONS REPORTED PASS, AND THE SUITE EXITS 1 ON A PASS SO
  IT SAID SO.*** Three were MALFORMED because `budget`, `plan`, `paid`,
  `participants`, `account`, `expense`, `fee`, `and`, `audit` and `accounting`
  each appear in a TRIGGER pattern as well as in the word list and
  `String.replace` takes the FIRST occurrence — so the mutation mangled the
  trigger and the row stayed refused for a reason unrelated to the condition
  under test. ***ANCHOR A MUTATION ON THE LINE IT IS MEANT TO MUTATE.*** The
  other two aimed at rows PROTECTED TWICE, and fixing that produced the
  measurement worth keeping: **over all 99 live refusals only 15 absent words
  flip even one, and NOT ONE flips a refusal that publishes a fee or a ticker**
  — the real vehicles are each held by SEVERAL absent words, so a guessed
  `fund`/`guaranteed`/`net` mutation tests nothing. The same measurement handed
  back a strictly better trigger victim than the one I chose: `Fidelity 500
  Index Fund` keeps a residue and was never at risk, where **`General Account`
  is entirely bookkeeping words, so the TRIGGER is the only thing between this
  rule and a real holding** — two live plans publish one at row 0 of their menu
  ($63,984,082 and $31,791,981), and it is pinned must-KEEP.
  **ONE CRAWLABLE PAGE CHANGED AND THAT IS A POSITION, NOT AN ABSENT
  POPULATION: of the 58 labelled plan-rows, 1 is on a page inside the
  generator's `slice(0, 12)` cut, 7 sit on a page BELOW row 12, and 55 have no
  page at all.** Publix's own motivating row is at **row 13**, one position past
  the cut, so the label reaches it on the report and not on the page; Takeda's
  is at 22, BAE's at 36. *The row limit is one of the conditions a measurement
  must apply*, deciding the page figure for the second cycle running.
  **AND THE PAGE NAMED A RESIDUE NO SCREEN COULD — directly ABOVE the repaired
  row on Hartford's own page sits `Clearing Account 92`, published at
  $4,383,081,000**, the largest row on that page, a bare plan account carrying
  NO expense or forfeiture word so the trigger correctly cannot reach it; with
  `Clearing Account` (BAE, $5,961,890) and four `Holding Account` rows it looked
  like a sibling class needing its own trigger, and widening to a bare `account`
  is exactly what the `General Account` pin refuses. ***My own residue probe
  then conflated the two***, sweeping `General Account` ×2 into a bucket named
  for bare plan accounts — *a count keyed on a vocabulary measures the
  vocabulary*, met inside the instrument written to name the residue of a rule
  built to avoid one.
  **SIZED AND REFUTED AS A LABELLING CLASS 2026-10-12 05:3xZ — IT IS 85% A REAL
  INSURER VEHICLE AND ITS ONE BIG ROW IS A PARSER DEFECT.** The bare
  bookkeeping-account screen reads 270 rows / 270 plans / 250,260 ppl /
  $4,854,269,061 and is dominated by `General Account` ×165 + `GENERAL ACCOUNT`
  ×52 + five more spellings — **52 typed `Stable value / GIC` BY THE FILER**,
  issuer cells naming `MN Life Insurance Co.`, `Empower Annuity Insurance Co`,
  `Transamerica Stable Value Option`, and one reading `General Account -
  944754-01`, **a group annuity CONTRACT NUMBER**. Of the 22 distinct names
  `clearing` carries **99.998% of the candidate dollars in 2 rows**, `trust` 1,
  `reserve` 1 at $4,106, `sweep` 1 at **$70**. Two more are rescued by the
  ISSUER cell both surfaces print (`Unallocated account` · iss `Fixed Income
  Guaranteed Option`; `Participant accounts` · iss `Self-Direct PCRA Option`, a
  Schwab brokerage window whose honest label is the shipped `Brokerage window`).
  ***So the class is ~30 rows by count and one row by dollars, and that row is
  not a labelling question at all*** — see the mis-pairing item below.
  `docs/accuracy-log.md` 2026-10-12 (05:3xZ).
  **Named residue:** the `Clearing`/`Holding` family above; `asset` 7 / `cash`
  9 / `annuity` 2, each refused on purpose and now with an exact count rather
  than the sizing's "≈10"; `VALIC Forfeiture Account`, a recordkeeper BRAND
  keeping its residue exactly as recorded for `VALIC Loan Collateral Fund`; and
  the 17 PROSE rows, which are the `isSentenceRow` family's.
  `docs/accuracy-log.md` 2026-10-12 (03:4xZ).

  **ORIGINAL SIZING, kept because it is what was predicted — SIZED 2026-10-12
  02:4xZ AT 125 OF 132 ROWS / ~131 plans / ~497,000 ppl /
  ~$999,736,087, AND THE DISCRIMINATOR IS THE PUBLISHED FEE RATHER THAN ANY
  VOCABULARY.** Split over every published+served row through the
  real renderers: **BARE ACCOUNT (shippable) 132 rows / 131 plans / 497,196 ppl
  / $999,736,087**, NAMES A FUND (must be spared) 17 / 138,351 ppl, PROSE 17 /
  52,593, WELDED VALUE 3. Largest by far: **Hartford Fire Insurance (31,128 ppl)
  publishes `Master Expense Account 4` at 13.04% of its menu / $961,793,000** —
  one row carrying 96% of the class's money — then Takeda's `Nonvested forfeited
  accounts` ($10,101,427 / 37,289 ppl) and BAE Systems' `12(b)(1) Fee Account`
  (58,807 ppl). Publix's own row is ack `20251003152925NAL0001566353001`,
  pn=004, **225,961 ppl** (not the 239,138 above — re-derive).
  ***TWO SCREENS TEN TIMES LARGER WERE REFUTED FIRST AND BOTH ARE SHARE
  CLASSES: an expense-noun screen reads 2,761 rows / 3,666,044 ppl, of which
  `Fee Class R1` ×105, `Mid Cap Growth Fund Fee Class R1` ×84 and `PIMCO Total
  Return Fund Administrative Class` are REAL HOLDINGS*** — `Fee Class R1` is a
  collective trust's own share-class naming (Great Gray, Putnam, Wilmington,
  Morley) and `Administrative Class`/`Shares` is PIMCO's, MassMutual's,
  Dreyfus's and Vanguard's registered class. **So `fee` and `administrative` are
  SHARE-CLASS WORDS here** — the recorded abbreviation trap (`A`, `IN`, `AS`,
  `IS`, `IP`) on two more tokens, and *the first time the colliding token is a
  whole English WORD rather than an abbreviation.* Refusing a `class`
  designation still reads 505, because the family also spells itself `Fee R1`,
  `FEE I1`, `Fee S`, `FEE L`, `Fee CL245`, `Fee Fund` and the filers' typos
  **`Fee Clase R1`** and **`Fee Clas R1`**.
  ***AND A HOUSE VOCABULARY CANNOT SPLIT OFF THE MUST-SPARE HALF — IT LEAKED 7
  ROWS, EVERY ONE NAMING A REAL VEHICLE*** (`US Government Money Market Fund -
  Forfeitures` iss `MassMutual`, `Guaranteed Long-Term Account -
  forfeitures/asset holding` iss `Empower` at 0.35 / $208,150, `Stable Value
  Class I1 - Forfeitures`, `Corebridge Financial Government Money Market
  Forfeiture Fund`): **four carry the house ONLY in the ISSUER cell and TWO have
  no house anywhere.** What works needs no vocabulary at all — **the published
  FEE is itself the witness, because `fundER` is a NAME table, so a priced row
  names a vehicle BY CONSTRUCTION**; a ticker is the same witness one step
  stronger. Hence 125 of 132, with the ppl and $ to be RE-DERIVED under that
  refusal rather than subtracted. `not a menu choice` (the shipped
  `isLoanAccountRow` label) is the honest claim and *"names no specific fund"*
  would be FALSE — a forfeiture account is a real unallocated plan asset.
  **AND MY PROSE TEST MATCHED A CORPORATE SUFFIX:** `[a-z]\.\s+[A-Z]` matches
  **`Inc. Fed`**, so `Nationwide Financial Services, Inc. Fed Hrms Gov Oblgtns
  Prmr (Forfeiture Acct)` — a real vehicle — landed in PROSE instead of
  must-spare. **Residue is two existing classes, not gaps here:** the 17 PROSE
  rows are the shipped `isSentenceRow` family under a new vocabulary (`Fees paid
  directly to Fidelity to provide investment advisory services totaling`,
  $1,653,612), and the 3 welded-value rows (`Forfeitures 118,632`) the recorded
  table class. `docs/accuracy-log.md` 2026-10-12 (02:4xZ).
- **SHIPPED 2026-10-11 03:3xZ — A HYPHENATED SHARE CLASS STOPS BLOCKING THE
  SYMBOL: 636 published rows / 628 acks / 636 plans / 1,878,821 ppl /
  $3,664,621,842 gain a ticker**, with ticker lost 0 / swapped 0 / **ASTERISKED
  0**, fee 0, name 0, shownType 0, and 19,026 sampled non-candidates differing
  on 0. Prohealth Physicians' `AMERICAN FUNDS EUROPACIFIC GROWTH FUND CLASS
  R-6` at **$689,915,011 / 92,924 ppl**; Publix 225,961; R. R. Donnelley at
  9.13% of its menu. One `for` loop in `fundTickerInfo`'s own variant list;
  `PARSER_VERSION` stays 203.
  ***THE QUEUE ENTRY BLAMED THE PARENTHESES AND ONE PROBE REFUTED IT.***
  Varying ONE thing at a time: `(Class R6)` -> **RERGX**, and `(Class R-6)` /
  `Class R-6` / `R-6` / `(R-6)` -> nothing, while the in-menu Baird control
  resolves BAGIX under EVERY variant because its class word is SPELLED OUT. The
  blocker is the **HYPHEN** — `fund-er.js:956` requires a literal `r6` — so *a
  fix for one phrasing of a class is not a fix for the class*, met on a hyphen
  after a decimal point, a position, a column, a share class and a form.
  **NOT A REGISTRY GAP AND UNREACHABLE FROM THE SEC MATCHER:** `norm` already
  collapses the hyphen, so `resolveHolding` sees the IDENTICAL token string for
  both spellings and answers null for both, the registry holding the symbol
  under the fund's legal name `EUPAC FUND :: EUPAC Fund`.
  **THE COLLAPSE APPLIES TO EVERY SEED, NOT TO `name`, AND THAT IS 138 ROWS /
  224,314 READERS** — written against `name` alone it does not COMPOSE with the
  `EUPAC` push one line above (that one yields `... EuroPacific Growth Class
  R-6`, this one `... EUPAC Class R6`), so `American Funds EUPAC Class R-6`
  needs both and neither supplies them. ***Found by reading the INERT
  candidates, not by any count: when two normalisations each produce a seed the
  other's transform was needed for, neither reaches the names that need both.***
  **LICENSED BY THE FILING over the WHOLE population:** all 636 STATE `R-6`, 0
  name a pooled vehicle, both destinations are registered as that class (RERGX
  `Class R-6` 615, RWMGX `R-6` 21), and **all 106 distinct filed spellings were
  read with 0 false positives** — one filer writes `... Class R-6 (RERGX)`.
  **AND MY DECOY PIN FAILED AGAINST THE SHIPPED CODE, which is the reusable
  half:** `GraniteShares ... No K-1 ETF` (where `K-1` is the TAX FORM) publishes
  **COMB** through `sec-tickers.js` and NOTHING through fund-er's own table, so
  a decoy measured through `renderRow` was decorative in a harness that asks
  `fundTickerInfo`. ***There are two resolvers, and a fixture is only as good as
  the one its own harness asks.*** Replaced with three the table does answer
  (`Fidelity Total bond K-6 Fund` -> FTBFX).
  **ITS "TRADEMARK GLYPH" RESIDUE NOTE WAS WRONG AND IS WITHDRAWN:** it read
  off renderer A of my own differential — the PRISTINE file — so it described
  the world before this very ship. Probed against the shipped tree, every
  spelling resolves and the glyph is irrelevant. *A queue entry records what was
  true when it was written*, and this one was written from the baseline column
  of its own measurement. The `K-6`/`R-6` rows resolving an INVESTOR class
  (FTBFX, FBGRX) remain pre-existing members of the owner-gated
  wrong-share-class family. `docs/accuracy-log.md` 2026-10-11 (03:3xZ).
- **SHIPPED 2026-10-11 06:5xZ — A POOLED VEHICLE PUBLISHED AS THE REGISTERED
  FUND, BECAUSE THE SEC TABLE'S KEY CANNOT CARRY THE VEHICLE: 1,748 rows / 307
  keys / 839 acks / 839 plans / 1,017,749 ppl / $16,456,667,177 stop ASSERTING a
  symbol**, with ticker gained 0 / swapped 0, asterisk 0, **fee 0**, name 0,
  shownType 0, row membership 0, and 18,623 sampled non-candidates differing on
  0. One surface by construction (`build-seo-pages` has 0 ticker-resolver refs);
  `PARSER_VERSION` stays 203 and **`sec-tickers.js` is unchanged**, the
  generator building with `secTickers: false` so the gate is unreachable there.
  **`gen-sec-tickers.mjs` applies the pooled rule PER ROW and refuses 51,491 —
  and writes a table keyed on `(issuer, nameRaw)`, while `pooledRow` reads a
  THIRD INPUT THE KEY DOES NOT CARRY: the filed TYPE cell.** So app.js's own
  comment ("the generator withholds rows whose type cell says collective trust,
  separate account …") is TRUE of the rows it refused and FALSE of the table.
  One plan files `VALIC Government Securities Fund` typed `Government
  securities` — a security CATEGORY, not a vehicle — writing the key, and eight
  plans filing those same two cells typed `Pooled separate account` publish
  **VCGSX** as fact. The symbol is the right registrant and series, so it is
  *right for the FUND and wrong for the VEHICLE*. Largest: Navy Federal Credit
  Union's `Fidelity Freedom Blend 2050` typed `Collective trust` publishing
  **FHAPX on $417,764,837 / 10.58%** of its menu, 168 symbols in all, by type
  `Pooled separate account` 1,191 / `Collective trust` 536 / `Separate account`
  21.
  ***THE STAGE IS THE FINDING AND IT WAS SETTLED BY MEASUREMENT: the
  generator-side fix is 14x HARMFUL.*** `pooledKeys` is already computed there
  beside two integrity refusals, so deleting the contested keys is one line in
  the file's own idiom — and it withdraws the symbol from **24,094 rows / 12,654
  plans / 13,925,559 ppl** whose own type cell is honest, 17,643 typed `Mutual
  fund`. ***A verdict that reads an input outside the key cannot be expressed by
  deleting the key; it must be asked where that input is in hand.*** So
  `pooledVehicleRow` is HOISTED out of `fundTickerInfo` (byte-identical
  expression, and the 2-space indent is load-bearing — the generator's slice
  regex refuses to run if it moves) and asked at render time, per row.
  **FOUND BY THE 05:08 DRAW, AND THE MOTIVATING ROW IS OUTSIDE ITS OWN CLASS
  BECAUSE IT IS THE WRITER:** Cook Childrens' 21 VALIC rows typed `Separate
  account` correctly publish nothing and row 41 does not, so my ack-keyed
  must-see pin read **0**. *When a defect is a leak between two rows, a pin on
  one row is half a pin* — PIN A (the writer's key is in the table) and PIN B
  (pooled rows reading that key) both fire.
  **TWO HARNESS DEFECTS, both recorded rules met again.** The differential read
  a PERFECT ZERO because I passed `{ app: … }` where `buildRenderer` takes
  **`appjs`**, so both renderers read the working tree; *a before that is
  silently the after reads as a clean no-difference*, and **my control compared
  the two FILES, which cannot see which file the renderer loaded** — it now asks
  the RENDERERS, including that the working tree still answers a `Mutual fund`
  row, without which the suite would pass against a DELETED arm. And the first
  sizing read 1,750 because `apppath`'s `hooks` is `window`, not the regexes, so
  my fallbacks silently set `ID_ONLY` to `/^$/`: *a harness that skips the drop
  counts rows no reader sees.* Both regexes are now sliced from each app.js copy
  with the generator's own assertions.
  **TETHERED: 11 new assertions in `scripts/sec-tickers-test.mjs`** (in
  `site-test`) — withheld on four pooled type cells, still answered on `Mutual
  fund` AND on a BLANK cell, `pooledVehicleRow` reached BY NAME with a DENY
  stand-down, the generator's slice still matching, and the `f.nameRaw` call
  asserted DECORATIVE over the committed table (0 of 7,350 keys pooled by name).
  ***It is kept and labelled rather than deleted because its unreachability is a
  property of ANOTHER file***, unlike the two conditions this record deleted.
  The hoist's behaviour-preservation is measured, not asserted: identical over
  all 497,511 distinct (name, type) pairs, 50,204 non-null, 0 differing.
  **STILL OWNER-GATED:** the FEE does not move — `fundERRow` prices the NAME —
  so a withdrawn row may still publish a pattern-table estimate, which goes with
  the recorded fee families. `docs/accuracy-log.md` 2026-10-11 (06:5xZ).
- **SHIPPED 2026-10-11 04:3xZ — `AMF`, A RECORDKEEPER'S ABBREVIATION OF AMERICAN
  FUNDS: 325 published rows / 325 acks / 325 plans / 156,373 ppl / $191,329,641
  gain RGAGX**, ticker lost 0 / swapped 0 / **ASTERISKED 0**, fee 0, name 0,
  shownType 0, 19,117 sampled non-candidates differing on 0. `AMF GROWTH FUND OF
  AMERICA R6` (256 rows) published no ticker AND no fee while stating its class.
  One line in `fundTickerInfo`'s own variant list; `PARSER_VERSION` stays 203.
  ***A BARE HOUSE TOKEN SHIPS ONLY BECAUSE THE DECOYS WERE READ FIRST:*** all
  **254** distinct stored names beginning with an `AMF` token are American Funds
  / Capital Group products — **0 decoys** — against the `tiaa` precedent where a
  bare brand took 474 registered funds. **My first classifier called 138 of them
  decoys and was wrong about every one**, having keyed on a hand-written product
  vocabulary: *a count keyed on a vocabulary measures the vocabulary*, second
  instance in a week on my own classifier.
  ***ORDER IS LOAD-BEARING AND MY OWN FIXTURE CAUGHT IT:*** I measured the push
  BEFORE the hyphen collapse and shipped it AFTER, and that loop iterates
  `vs.slice()` — a SNAPSHOT — so a later seed never gets its hyphen collapsed
  and `AMF … Class R-6` resolved to nothing. The composition pin failed by name,
  one commit after the hyphen arm was rewritten for the same reason in the
  OPPOSITE direction. **Two normalisations in one list compose only in the
  direction the later one reads, and the shipped ORDER must be the order that
  was measured** — without the pin the ship delivers 324 of 325 and reads as
  holding. Both anchors pinned and both can fail (`^` keeps `Vanguard AMF …`
  out, `\b` keeps `AMFIELD …` out).
  **STILL OPEN and mostly NOT shippable: 2,126 rows / 1,587,433 ppl across 324
  spellings of Growth Fund of America publish no ticker**, and the four largest
  (`American Funds Growth Fund of America` 349 rows / 232,665 ppl / $1.5B at a
  0.3 fee, `Growth Fund of America` 257, `The Growth Fund of America` 294,
  `American Funds The Growth Fund of America` 157) **state NO SHARE CLASS**, so
  the matcher answers `AGTHX*` — the owner-gated COMPARABLE half, now with a
  figure. Only the Growth Fund of America family gains out of the 254 `AMF`
  spellings; the rest (`INFL LINKED BOND`, `TD RET INC`, `AMCAP`, `INVEST CO OF
  AMERICA`) are the recorded CONTRACTION class and need the registry, not a
  wider screen. `docs/accuracy-log.md` 2026-10-11 (04:3xZ).
- **THE DOUBLE RENDER WITH NEITHER COPY QUALIFIED — SIZED 2026-10-11 02:4xZ AT
  5,754 pairs / 2,278 acks / 3,694,834 ppl / $19,181,051,166 duplicated, AND THE
  SHIPPABLE CORE IS A TRIPLE CONJUNCTION OF 572 pairs / 365 acks / 396,467 ppl /
  $1,270,614,032.** Supersedes the 01:5xZ "unsized" entry.
  ***MY FIRST SCREEN ASKED WHETHER THE PAGE ALREADY AGREED WITH ME.*** Keyed on
  one copy being QUALIFIED it read a tidy **67 pairs / 130,288 ppl** and the
  must-see pin (BY ACK) printed **0** — Wawa's `Bond Fund Investments` is not
  qualified, and *that is the defect*. ***A SCREEN KEYED ON THE PAGE'S OWN
  VERDICT CANNOT SEE A DEFECT THAT CONSISTS OF THAT VERDICT BEING WRONG.***
  Re-keyed structurally (two rows of one entry at an IDENTICAL non-zero value
  under DIFFERENT names) the class is **85x** larger, and **5,671 pairs /
  3,578,724 ppl have NEITHER side qualified**.
  **THE HARM IS THE MENU TOTAL, A FIGURE THE PAGE ALREADY PRINTS:** 3,314 pairs
  sit in menus overshooting the plan's own Schedule H assets, `lineup-overshoot`
  fires only above 1.15, so **961 are visible and ~2,350 publish an inflated
  total no check sees** (Wawa reads 1.009).
  **THE BLANKET FORM IS REFUTED BY READING IT AND THE FALSE POSITIVES ARE
  ARITHMETIC:** Oracle files DODFX and PIRMX **both at $423,736,000**, Pfizer
  two real funds at $279,792,000 — those filings report in THOUSANDS. **But that
  discriminator is nearly inert: only 57 pairs / $2,050,798,000 are round
  thousands**, so *a discriminator can be right about the members it was built
  from and explain almost none of the population.*
  **WHAT CONVICTS A DUPLICATE IS INTERNAL AND NEEDS NO REGISTRY — the plan's OWN
  Schedule H total.** Dropping one copy must move the ratio TOWARD 1.0 AND land
  in 0.97-1.005: **572 pairs, 567 of them invisible to audit.**
  ***THE BAND TEST ALONE IS CONTAMINATED — DO NOT CARRY 2,404 pairs / 1,481,177
  ppl***: it admits a menu already inside the band that the drop moves AWAY from
  1.0. *A band test is not a direction test.*
  **ALL 16 LARGEST READ, every one two spellings of ONE holding:** John Hancock
  Life (10,457 ppl) `John Hancock Fixed Income Fund` / **`Fixed Income`**,
  $366,198,795 each, **1.145 -> 1.000 exactly**; Baptist Health South Florida
  (33,902) 1.090 -> 0.993 **with the second copy publishing the owner-gated
  fabricated 0.35**; Patterson (8,144) `… common stock` / **`Employer stock`**
  1.201 -> 0.991; GlaxoSmithKline (21,762) the same name twice with
  `Common collective` welded on; IUOE Local 399 publishing
  **`Party-in-Interest`** — the marker — as a holding; and **two FILER TYPOS**
  (`Personal Choice Ret**ment** Account`, `M**E**FS Mid-Cap Growth`).
  **TWO ALREADY-RECORDED CLASSES SUPPLY THE BIGGEST PAIRS:** Capital One
  (68,906 ppl) publishes `$4,377,590,614.97 857444590 Series Fund` at
  **$4,377,618,687 / 23.30%** beside `State Street S&P 500 Index Fund` (SSSYX
  0.02) — a DOLLAR FIGURE plus a CUSIP as the name, the 15:5xZ welded-table-row
  class, and the amount *inside* the name is not the row's value; and Lockheed
  Martin (180,780) / Huntington Ingalls (65,582) give six pairs whose duplicate
  side is an opaque CUSTODIAN CODE (`BLACKROCK MSCI ACWI EX US` / `ACI0099W6`,
  $2,916,664,605) — the `code` bucket of the one-token class, **now with the
  identical value as proof the code row IS the named row.**
  **NOT SHIPPED, blocker unchanged from the parent:** removing a row lowers its
  region's score (v194) and typing it leaves the dollars double-counted. What is
  new is the size, the refutation, and a registry-free witness; the orientation
  question is the recorded unsolved one, though on every member read the
  survivor is the FULLER spelling. `docs/accuracy-log.md` 2026-10-11 (02:4xZ).
- **FOUND BY THE 01:08 DRAW — A DOUBLE RENDER AT AN IDENTICAL VALUE WHERE ONE
  SIDE NAMES NO FUND, OUTSIDE THE SHIPPED SCREEN BY CONSTRUCTION. UNSIZED.**
  Wawa, Inc. (**25,954 ppl**) publishes `Vanguard · Total Bond Index
  Institutional Class` at **$57,092,913** and, two rows later, `Bond Fund
  Investments` at **$57,092,913** — identical to the dollar, 5.0% of the menu
  each. The recorded double-render item is keyed on BOTH rows resolving to the
  same TICKER; here **neither resolves**, because one row is the fund and the
  other is a CAPTION, so no ticker-keyed screen can see it.
  ***THE TELL IS A FIGURE THE PAGE ALREADY PRINTS: Wawa's menu sums to 1.009 of
  its own Schedule H assets***, and dropping the duplicate puts it at ~0.959 —
  the duplicate inflates a published number. A widening of the recorded class,
  needing a witness that does not require either side to resolve.
  `docs/accuracy-log.md` 2026-10-11 (01:5xZ).
- **AND THE SAME DRAW NAMED ONE SYMBOL WITH TWO FEES FIVE TIMES APART, BOTH
  MEMBERS ON OUR OWN PAGES.** Wawa publishes `Vanguard · Institutional Index`
  -> **VINIX at 0.1** on $85,155,974 (7.5% of its menu); Korn Ferry publishes
  `Vanguard Instl Idx Instl Fund` -> **VINIX at 0.02**. The registry says
  `Vanguard Institutional Index Fund` / VINIX / `Institutional Shares`, whose
  real cost is near 0.035 — so 0.02 is close and **0.1 is a category estimate
  three times the fund's cost**. Second named plan-to-plan pair for the
  one-ticker-two-fees class after Ross Stores / Ramaco (`FXAIX`). The symbol is
  honest on both pages; the FEE disagrees. OWNER-GATED with the fee families.
- **AND A SHARE CLASS THE FILING STATES AND THE REGISTRY REGISTERS, WITH THE
  OTHER ONE PUBLISHED.** Korn Ferry files `Dodge & Cox Stock **X** Fund` and the
  page publishes **DODGX at 0.51**. Read out of `sec-funds.json`: `DODGE & COX
  FUNDS :: Dodge & Cox Stock Fund` registers **DODGX Class I** and **DOXGX
  Class X**, and the same pair exists for International (DODFX / **DOXFX**) and
  Global (DODWX / **DOXWX**). An unusually clean instance of the owner-gated
  wrong-share-class item: the class is in the filed name, registered, and the
  fee is wrong in the same direction as the symbol.
  **THE FAMILY IS NOW COMPLETE AT FOUR — the 03:08 draw of 2026-10-12 adds
  INCOME.** Billerud Americas (1,319 ppl) files `Dodge & Cox Income X` and
  publishes **DODIX at 0.41** on $16,688,974 (4.6% of its menu), where
  `sec-funds.json` registers `DODIX Class I` and **`DOXIX Class X`** for the one
  series. Stock, International, Global and Income all carry the same defect,
  each found on a different plan's page — *a repeated spelling is a population
  where a unique one is an anecdote*, so this is ONE defect on four sibling
  products rather than four coincidences. `docs/accuracy-log.md` 2026-10-12
  (03:5xZ).
- **AND THE CONTRACTION CLASS IS CONFIRMED BY A SECOND FILER USING THE IDENTICAL
  STRING — which is what makes it sizable.** Korn Ferry publishes `Vanguard Ext
  Mk Index Inst Fd` with no ticker and 0.1, *character for character the string
  this record names for Peet's Coffee & Tea* (06:1xZ). The registry has it:
  `Vanguard Extended Market Index Fund` Institutional = **VIEIX** (~0.05), so
  0.1 is double. ***A repeated spelling is a population where a unique one is an
  anecdote.*** The blocker stands — a guessed contraction vocabulary is the shape
  measured harmful twice (`inv.` -> `Investment`, 9 false positives of 21 rows),
  so the witness must be the registry.
- **SHIPPED 2026-10-11 01:4xZ as `nounRepair` IN `merge-4i.mjs` — A LEADING UNIT
  NOUN IN FRONT OF THE FUND NAME: 274 rows / 67 acks / 78,586 ppl /
  $2,483,915,336**, published TICKER gained **11** / lost 0 / swapped 0, FEE
  gained/lost/changed **0**, asterisk 0, `shownType` **19**, row membership 0;
  `lineups-status`/`lineups-index`/`plans-index` byte-IDENTICAL with index bits
  differing on 0, `confident` 60,182 unchanged, CONFIDENCE DIFF +0/−0, HIGH back
  at the baseline **4**, WARN 556; 7 crawlable pages all read.
  `PARSER_VERSION` stays 203 — a merge-side repair like its six siblings.
  **THE QUEUE SIZED THIS AT "~42 rows" AND IT IS 475 / 163 acks / 565,946 ppl /
  $4,006,142,284 — ELEVEN TIMES.** It was named as residue by the 00:1xZ
  leading-COUNT ship and sized from the rows that ship's own output exposed.
  ***A class named as residue is sized by the rows that revealed it, which is a
  sample of one arm's output and not a measurement.***
  ***THE NAIVE STRIP GAINS NOTHING AND THE QUEUE'S OWN NAMED HAZARD IS THE
  CLASS'S LARGEST MEMBER BY DOLLARS.*** Over all 475 through both copies of
  `renderRow`: TICKER gained **0**, FEE gained **0** — the resolvers already
  tolerate a leading noun. Unguarded, `Shares of Registered Investment Company`
  ($553,288,718, 17.43% of Estee Lauder's menu) becomes `of Registered
  Investment Company`, `Shares of` (91.61% of Central City Concern's) becomes
  **`of`** and `shs. l` becomes **`l`**.
  **THE WITNESS IS `wrapRepair`'s AND IT NAMED THE STAGE — MEASURED, with
  display a strict SUPERSET:** display fires on 279 rows, merge on 274, **0
  merge-only and 0 disagreements**, so the stage costs 5 rows and no verdict.
  Fifth instance of *a prescription wrong about WHERE rather than WHAT*, and the
  first where the right stage was the LESS complete one.
  **THE FLOOR CATCHES A HAZARD NO PATTERN CAN:** bare `sh` is the only reason
  for 134 rows AND abbreviates **SHORT** — `SH Term Corp Bond IDX ADM` would
  publish `Term Corp Bond IDX ADM`, one of **159** rows the floor refuses
  (`in trust`, `collective fund`, `an investment Company si`). The `of` must be
  CONSUMED not tolerated (81 rows; refusing an `of`-remainder loses `Shares of
  Dodge and Cox Stock Fund`). And `Shares Allocated` -> `Allocated` is attested
  **5 times** and is no fund — *a floor of three lets five damaged rows license
  the damage* — refused by a two-token floor whose named cost is one row.
  **TWO CONDITIONS I WROTE WERE DELETED AS DEAD CODE:** a `/&` second noun is
  the only reason for **0** rows at this stage, and a three-letter test is
  UNREACHABLE beside the two-token floor (***priced by dropping BOTH, the only
  honest way***). Third and fourth instances of *a condition unreachable by
  construction is worse than an inert one.* Both claims are asserted over the
  store in the test instead.
  **STORED `stk` GAINS 40 WHERE PUBLISHED TICKER GAINS 11** — the repair makes
  the SEC matcher reachable; all 40 read WITH THEIR TYPE CELL, every one typed
  `Mutual fund` or blank, and the assertion is licensed by an ISSUER cell that
  states the share class (`Fidelity 500 Index Fund` -> FXAIX). All 19 `shownType`
  moves are a filed VEHICLE type replaced by *"names no specific fund"* on rows
  with no ticker and no fee. All 99 distinct destinations read; 0 are one token
  and 0 open on a function word.
  **THE PAGE NAMED THE RESIDUE: within one menu some rows strip and some do
  not.** Wesbanco keeps seven `Shares T. Rowe Price Target Retirement 20XX I
  Class` rows and `Shares Ishares S&P 500 Stock Fund Class K` because those
  remainders are not attested; Telapex strips nine of eleven. *That is the
  honest cost of the witness* — every row individually correct, no claim
  differing — against an alternative that publishes `of`.
  **`audit-generic-names` 252 -> 257, REGISTERED HERE:** `audit-data` reads the
  STORED name, and a bare caption is what that counter measures. It is a
  STANDING HIGH already past 230, so no status changes.
  Measured by a DIFFERENTIAL RUN (two merges, one committed baseline, only the
  call site varying), whose 274 is also the DISJOINTNESS control.
  `scripts/noun-repair-test.mjs` is CI-safe by construction (sliced arm + FROZEN
  map), 7 must-fire / 10 must-not-fire / 2 mutations breaking by name / 3
  invariants including idempotence; in `site-test`.
  **STILL OPEN:** the 5 display-only rows where a type caption stands in front
  of the noun at merge stage (`MUTUAL FUNDS, AT FAIR VALUE SHARES/UNITS AB Large
  Cap Growth Fund Class A`, $37,147,585) — a different family; and the 201 the
  witness refuses (`Shares of <caption>`, `Share Balance`, the ESOP rows,
  `Unit investment trusts`). `docs/accuracy-log.md` 2026-10-11 (01:4xZ).
- **THE ONE-TOKEN SPLIT, WORKED 2026-10-11 00:4xZ — RE-DERIVED AT 5,216 rows /
  2,964 acks / 7,261,682 ppl / $38,715,423,099 unqualified (681 of 5,897 are
  already qualified), AND BOTH OF MY DISCRIMINATORS ARE NOW REFUTED.** The
  figure corroborates the recorded 5,259 / ~6,983,334 by a different screen.
  Largest unqualified row unchanged and genuinely nameless: Food Lion's
  `OTHER-STRATEGY` at **64.75% / $4,476,240,694 / 239,586 ppl**.
  ***A LEAD-TOKEN ATTESTATION WITNESS CANNOT SEE A DESPACED NAME.*** Asking
  whether any other plan files a LONGER name beginning with the token splits
  3,036 rows / 4,255,918 ppl (`Cash`, `Fidelity`, `CREF`, `Macquarie`,
  `iShares`, `VALIC`) from 1,944 / 2,438,147 / $26.8B — **and the second
  bucket's own members are REAL funds whose spaces we lost**
  (`Dodge&CoxInternationalStockX`, `FIDADFR2035`, `PIONEERBONDFUND-R`,
  `PIMCOCOMDYREALRTNSTRATINST`), which have no lead token to attest and so land
  in "names nothing" BY CONSTRUCTION. Same shape as the 19:4xZ bucketing being
  keyed on CASE: *two consecutive discriminators on one class, each measuring
  itself rather than the defect.*
  **AND THE SHIPPED SEGMENTER'S ONE-TOKEN GATE IS EARNING ITS KEEP — MEASURED,
  NOT ASSUMED. DO NOT LIFT IT.** `despaceKerned`'s greedy `KERN_WORDS`
  segmenter is excluded from the one-token case by `toks.length < 3`, which
  reads like a pure gap given the loop's own strong protections. Over all 6,056
  one-token stored names on published acks it would re-space **35 distinct
  names / 49 rows**, and all 35 were read: **the motivating row
  `Dodge&CoxInternationalStockX` does NOT segment** (the `&` strands), **one
  candidate is a HARM — `MIDX` -> `MID X`, inventing a name from a code** (the
  single letters `a`..`z` in `KERN_WORDS` become reachable once the multi-token
  signature need not be present), and the rest is `RETIRE2055` -> `RETIRE 2055`
  ×12 vintages plus `Smallcap`, `500Index`, `JHancock` and one real gain.
  49 rows against an invented name is not a trade worth making. ***A guard
  whose entry condition looks like an oversight can be the only thing between a
  self-protecting loop and a fabricated name*** — and measuring the YIELD
  before touching a file is why no twin, stamp or page work was owed.
  **WHAT THE REAL SPLIT NEEDS:** a witness that can see a DESPACED name, which
  means a vocabulary wider than `KERN_WORDS`'s 230 words (it cannot spell
  Pioneer, Dodge & Cox or PIMCO products) or the SEC registry — i.e. the
  `fund-facts` shape. The bare-house half stays the recorded PARSER-side item.
  `docs/accuracy-log.md` 2026-10-11 (00:4xZ).
- **FOUND BY THE 00:08 DRAW — THE TIGHTEST WITNESS YET FOR THE OWNER-GATED
  WRONG-SHARE-CLASS ITEM: ONE SHARE CLASS, FOUR SPELLINGS, THREE VERDICTS ON ONE
  SCREEN.** Gundersen Lutheran Administrative Services (**12,092 ppl**, 63
  funds, ratio 0.988) publishes, with every symbol read out of
  `sec-funds.json`:
  `Vanguard Institutional Index Instl Pl` -> **VINIX asserted at 0.02 on
  $492,903,694 / 17.4% of its menu**, where `Instl Pl` is Institutional **Plus**
  = **VIIIX** (WRONG CLASS); `Vanguard Extended Market Index Fund Instl Plus
  1860` -> **VEMPX**, which IS Institutional Plus (correct);
  `Vanguard Interm-Term Bond Idx InstlPls` -> **no ticker** and a 0.06 fee,
  where Institutional Plus is **VBIUX** and registered (gap).
  ***THE CONTROL IS THE ROW BELOW, not a sibling plan:*** spelled out, the class
  resolves correctly; truncated, the Institutional class is published as fact;
  welded, nothing. One menu, one product family, and the only thing that varies
  is how many characters the filer typed — so the 14:3xZ framing (*stating a
  class makes the matcher answer worse than stating none*) is narrower than the
  truth: **the verdict is decided by the SPELLING.** Still OWNER-GATED.
  **THE FEE HALF IS ON THE SAME MENU'S LARGEST ROW:**
  `Vanguard Russell 1000 Gr-Ins` publishes **VRGWX with NO fee** on
  $519,250,935 / **18.3%** — the recorded symbol-without-a-fee asymmetry at half
  a billion dollars on one row, because `fundER` is a NAME table and `Gr-Ins` is
  not a spelling it carries.
  **NAMED, UNSIZED, new small shape:** `… Instl Plus **1860**` carries a
  trailing four-digit FUND CODE welded onto the name — harmless on that row
  (VEMPX resolves) but it is a digit run that is neither a vintage nor a count,
  which is exactly the distinction the leading-count arm's safety rests on.
  `docs/accuracy-log.md` 2026-10-11 (00:3xZ).
- **SHIPPED 2026-10-11 00:1xZ — A FRACTIONAL LEADING UNIT COUNT: 999 published
  rows / 92 plans / 74,127 ppl / $3,118,130,006**, TICKER gained **16** / lost 0
  / swapped 0, FEE 0/0/0, `shownType` 6 (every one a TRUE qualification gained),
  row membership 0 newly dropped / 0 newly kept, 0 names emptied, 11,178 sampled
  non-candidates differing on 0, **4 crawlable pages all read**. Vistra
  Operations stops publishing `1,475,016.774 Class E shares` at **17.52% of its
  menu / $406,765,376**; Acco Engineered Systems `2,051,558.359 Fidelity
  Balanced Fund` at 23.58%. Canonical in `cleanFiledName` with the
  hand-maintained app.js twin and 10 import-time controls; `PARSER_VERSION`
  stays 203.
  **THE ARM WAS ONE CHARACTER CLASS SHORT:** `(?:\d{1,3}(?:,\d{3})+|\d{5,})\s+`
  matched `1,341` of `1,341.08 Common/Collective Trust` and then needed `\s+`
  where `.08 ` stood. ***A collective trust's units are held to two or more
  decimals, so the fractional form is the NORMAL one for exactly the vehicle
  whose rows carry a bare type caption*** — *a fix for one phrasing of a class
  is not a fix for the class*, met on a **DECIMAL POINT** after a position, a
  column, a share class and a form. All 16 ticker gains are a real fund the
  count was hiding (`118,732.04 Fidelity Freedom 2035 K6` -> FWTKX); seeded
  uniform draw 24 of 24 correct.
  ***AND THE FIRST INSTRUMENT COULD NOT SEE THE CHANGE — the recorded trap on
  the cell it is recorded about.*** Handing each `renderRow` copy the row from
  the shard read `name` moved on **0** and the pin **unreached**, because *the
  page cleans UPSTREAM of that slice*: `cleanCostMarkers` sets `f.name =
  cleanFiledName(f.nameRaw)` first, so the harness's `name` is the one it was
  HANDED. The rebuilt harness cleans per copy first and now **exits 1 if the two
  cleaners agree**, so a candidate that failed to load cannot read as a clean
  no-difference.
  **AND THE SMOKE TEST CAUGHT A PIN ASSERTING A DIMENSION IT NEVER MEANT TO.**
  `9,186.596 shares Vanguard Windsor || Fund` is pinned for the DOUBLED BAR (the
  numeral II, which once cost a wrong fund name), and its `want` carried the
  count only because the fractional form was unreachable. Settled by probing
  **origin/main's own cleaner**: the integer sibling `9,186 shares …` ALREADY
  cleans to `shares Vanguard Windsor || Fund` there, so the remainder shape is
  shipped behaviour and the bar survives in both. `want` updated and the integer
  sibling PINNED beside it. ***A pin is newer evidence than my reasoning, and
  reading WHY it exists is what separates updating it from overriding it.***
  **NAMED RESIDUE:** the leading unit NOUN (`sh Stock Fund`, `mutual shares`,
  ~42 rows) is a NEW arm with its own population — the hazard is `<count> Shares
  of registered investment companies` publishing a holding named after a
  preposition — and is not taken here. `docs/accuracy-log.md` 2026-10-11
  (00:1xZ).
- **FOUND BY THE 23:08 DRAW, UNSIZED — AN ASSERTED SYMBOL OF THE WRONG SHARE
  CLASS WHERE THE FILING STATES THE CLASS AND THE REGISTRY REGISTERS IT.** The
  Guardian Life Insurance Company Of America (**11,543 ppl** across 3 member
  plans) publishes `VANG SM CAP IDX INST` at **$53,756,155 / 2.6% of its menu**
  as **VSMAX, UNASTERISKED**. Read out of `sec-funds.json` and not recalled:
  `VANGUARD INDEX FUNDS :: Vanguard Small-Cap Index Fund` registers NAESX
  Investor, **VSMAX Admiral**, **VSCIX Institutional**, VB ETF and VSCPX
  Institutional Plus — so the filed `INST` is Institutional, the answer is
  **VSCIX**, and VSMAX is the dearer ADMIRAL class published as fact. Route:
  `expandFundVariants`' `INST -> Institutional` plus a bare Vanguard small-cap
  arm that asserts a class the name does not state, which `fund-er.js:785`
  records correcting for the Institutional PLUS spelling and NOT this one —
  ***a fix for one phrasing of a class is not a fix for the class***, on a
  share class for the fourth time.
  **THE CONVERSE IS ONE ROW AWAY IN THE SAME MENU:** `VANG MD CP IDX IS PL`
  publishes **$68,124,970 / 3.3% with NO ticker and a 0.1 fee** where the
  registry registers `Vanguard Mid-Cap Index Fund` Institutional Plus =
  **VMCPX** (~0.03) — the recorded 14:3xZ *stating a registered share class
  makes the matcher answer worse than stating none*, now with both halves in one
  filing. **Split the measurement on `star` before anything ships:** the
  asserted half is one-directional, the comparable half is the owner's.
  `docs/accuracy-log.md` 2026-10-10 (23:3xZ).
  ***AND THE ABBREVIATION IS REFUTED AS THE CAUSE — the 03:08 draw of
  2026-10-12 found BOTH halves in ONE menu with the house and product spelled
  out in FULL.*** Billerud Americas (1,319 ppl, ratio 1.001) files
  `Vanguard Small Cap Index Inst` and publishes **VSMAX asserted at 0.05** on
  $24,313,309 (6.7%) where `Inst` is Institutional = **VSCIX** and VSMAX is
  ADMIRAL; two rows above, `Vanguard Intermediate Term Bond Index Inst`
  publishes **NO ticker** and a 0.06 fee on $27,229,954 (7.5%) where **VBIMX**
  is registered as exactly Institutional Shares. Same house, same class word,
  same spelling, same menu — one row gets a different class as FACT and the
  other gets nothing — with the control one row further up
  (`Vanguard Growth Index Adm` -> VIGAX, correct, Admiral being the class the
  resolver carries). **So what the resolver cannot read is the CLASS WORD
  `Inst`, not the contraction around it**, and this entry's framing from the
  contracted `VANG SM CAP IDX INST` was narrower than the defect.
  `docs/accuracy-log.md` 2026-10-12 (03:5xZ).
- **FOUND BY THE 23:08 DRAW, UNSIZED — A UNIT COUNT WELDED IN FRONT OF A TYPE
  CAPTION, WITH THE REAL FUND IN THE ISSUER CELL.** St Moritz Security Services
  (2,781 ppl) publishes `1,341.08 Common/Collective Trust` at 2.3% and
  `45,931.70 Common/Collective Trust` at 1.6% — the published name is a NUMBER
  plus a generic caption and nothing else. **The count is demonstrably the UNIT
  count:** `45,931.70` against a value of **$45,932**, a $1-NAV stable asset, so
  the figure is units and not a second holding. The issuer cell holds the fund
  (`State Street S&P 500 Index Fund`, `Invesco Stable Asset`) and the resolver
  reaches `~SSSYX` through it, so the row is not unidentified — it is unreadable.
  **`lib-disclose:1380`'s count arm cannot reach it by POSITION: that arm takes a
  TRAILING count before `shares`/`units` and this is a LEADING count before a
  caption**, the 00:3xZ ship's shape at the other end of the string. ***A fix for
  one POSITION of a class is not a fix for the class.*** Honest remedy is the
  strip PLUS `isGenericTypeName` on what remains, since the residue is a bare
  caption and the issuer already names the fund. `docs/accuracy-log.md`
  2026-10-10 (23:3xZ).
- **AND THE SAME DRAW NAMED THE LARGEST SINGLE-ROW INSTANCE YET OF THE
  OWNER-GATED FABRICATED STABLE-VALUE FEE:** Guardian's `STABLE VALUE` row, type
  cell `—`, publishes **0.35 on $200,097,498 / 9.7% of its menu** to 11,543
  readers. The control is in the other drawn menu: Carnival's `Putnam Stable
  Value Fund` is typed `Collective trust`, carries `noPublicPrice` and correctly
  publishes NOTHING — so a BLANK type cell defeats the suppressor again, the
  `gicRow` shape for the fifth time.
  **SUPERSEDED AS THE LARGEST SINGLE ROW BY THE 15:08 DRAW — Caesars
  Entertainment, 45,125 ppl, publishes `Guaranteed Long-Term` at 0.35 on
  $277,699,196, 14.7% of its menu**, type cell `—`, issuer `Empower Annuity
  Insurance Company`. **The control is the other 24 rows of the SAME menu**:
  every one is typed `Collective trust` or `Pooled separate account`, carries
  `noPublicPrice` and correctly publishes no fee, and `SS S&P500 Index`
  resolves `~SSSYX` asterisked — so this is one screen where 24 rows get the
  vehicle right and the largest row does not, and the only thing that varies
  is that its type cell is blank. The `gicRow` shape for the SIXTH time, now at
  $277.7M.
- **SHIPPED 2026-10-10 23:1xZ — `EUPAC`, THE HOUSE'S OWN ABBREVIATION OF ITS OWN
  FUND: 737 published rows / 733 acks / 942,088 ppl / $1,685,895,634 gain
  **RERGX**, and NOT ONE FEE CELL MOVES** — asterisked 0, ticker lost/swapped
  0/0, name 0, shownType 0, control 9,203 non-`EUPAC` rows differing on 0, pin
  fires. Insperity Holdings (**229,666 ppl**) stops publishing `American Funds
  EUPAC Fund (R6)` at **$201,678,847 / 2.19% of its menu** with no symbol;
  Brown & Brown $63.6M, Timken $50.5M. One surface by construction
  (`build-seo-pages` has 0 ticker-resolver refs); `PARSER_VERSION` stays 203;
  `fund-er.js` restamped.
  ***THE SHIPPED SHAPE IS NEITHER OF THE TWO REMEDIES THE HELD ENTRY RECORDED,
  AND THE REASON IS THE STAGE.*** Held because the candidate sat in
  `expandFundVariants`, which `fundER` calls too, so it moved 806 FEE cells
  beside 681 symbols and one of the 58 fee GAINS was typed `Separate account`.
  The recorded remedies were *price the fee half with the `pooled` predicate* —
  but `fundER(name)` takes **no `type` parameter at all**, so it cannot see a
  vehicle and giving it one is the owner-gated fee-pre-emption family — or
  *withhold only the 58*, which the shared list cannot express because the
  expansion happens before either table is consulted. **The third shape is to
  move the expansion DOWN A LEVEL**, into `fundTickerInfo`'s own `vs`: it feeds
  only `hit`, `pooled` tests the RAW name, and `fundER` never sees the string.
  ***When a normalisation feeds two tables and only one should move, the fix is
  not a guard on the second table — it is to normalise at the CONSUMER rather
  than at the source.***
  **THE ASSERTION IS LICENSED BY THE FILING AND NOT BY THIS TABLE: 0 of 737
  gaining rows fail to state `R6`** (whole population, not a sample), and 0 are
  typed a non-registered vehicle (549 `Mutual fund`, 188 blank). Seeded uniform
  draw 24 of 24 correct.
  **THE REPLACEMENT WRITES `EuroPacific Growth` WHERE THE HELD CANDIDATE WROTE
  `EuroPacific`, WHICH IS 94 FURTHER ROWS — a DIFFERENT population, so all 94
  were read**: the house word truncated to `American Eupac R6` (Moore & Van
  Allen $23,305,854 / 5.27%), `Am Funds EUPAC R6 Fund`, the filer's typo
  `American Finds EUPAC R6`, the recorded `SS`/`GM` prefixes, and two welded
  rows whose tail is a type caption plus a CUSTODIAN. *A count that rises when
  a replacement string lengthens is measuring a new population, not more of the
  old one.*
  **STILL OPEN, NARROWER THAN IT WAS:** 405 of the 737 still publish the
  house-wide **0.4** where RERGX costs ~0.46 and 332 publish nothing — the
  pattern table being imprecise rather than wrong about a vehicle, so it goes
  with the owner-gated fee families (*a fee is SOURCED, never derived*;
  `fund-facts.json` holds no RERGX figure). Rusken Packaging's separate-account
  row, which held the whole item, is now **untouched in both columns**, which is
  the honest state. `docs/accuracy-log.md` 2026-10-10 (22:0xZ) and (23:1xZ).
- **SHIPPED 2026-10-10 20:3xZ — THE ATTACHMENT'S OWN DATE HEADER STOPS BEING
  PUBLISHED AS A HOLDING: 62 rows / 62 plans / 47,749 ppl / $19,205,495, and
  `shownType` is the ONLY cell that moves** (ticker 0 / fee 0 / name 0 / pct 0 /
  value 0), of which **3 rows had a FALSE VEHICLE TYPE withdrawn** (`Mutual
  fund` ×2, `Pooled separate account` ×1). G4s Secure Solutions (Guam)
  publishes `December` at **27.90% of its whole menu**, Tnn Guam 18.86%, United
  Cerebral Palsy of Southern Arizona 14.43%. `isDateHeaderRow` canonical in
  `lib-disclose.mjs`, SLICED into app.js by `gen-generic-twin.mjs`, imported by
  `build-seo-pages`; `PARSER_VERSION` stays 203.
  **WHAT MAKES IT UNARGUABLE IS THE VALUE, NOT THE NAME:** all 63 stored
  bare-`December` rows carry **$312,024 ± 1 — the same figure in 63 unrelated
  filings** — and the amount TRACKS THE FILING YEAR (2023 -> $312,023, 2024 ->
  $312,024 ×48, 2025 -> $312,025 ×8), so the cell is `December 31, 2024` with the
  day welded to the year as a comma-grouped amount.
  **THE PREDICATE TAKES NO EXTERNAL INPUT, which is the whole safety:** it does
  not look the plan year up — the VALUE must itself spell a date (some day 1-31
  concatenated with a four-digit year equalling the amount exactly) AND the
  cleaned name must be a bare month. **BOTH conditions are load-bearing by
  leave-one-out over the whole store:** the value shape alone reaches real
  holdings (`Vanguard Target Retirement 2065` at $252,179 = 25/2179, `Schwab
  Target 2055 Fund` at $72,095), and the month name alone over-reaches by 2 rows
  whose value is not a date, both REFUSED since their cause is unread.
  **FULL MONTH NAMES ONLY** — the live population is December ×63 / August ×2 /
  September ×1 and no abbreviation, so `Dec` would be an unmeasured widening.
  ***AND THE 0 CHANGED CRAWLABLE PAGES IS A POSITION, NOT A DEAD CALL SITE —
  the reusable half.*** A full regeneration moved no file, and the comfortable
  reading ("none of them has a page") is FALSE: **3 of the 62 plans ARE in the
  top-5,000 set** (Illinois Independent Colleges, TMC Healthcare, Connecticut
  Association of Independent Schools) and **`build-seo-pages.mjs:118` prints
  `entry.funds.slice(0, 12)`** while their date rows sit at index **39, 23 and
  34**. The wiring is proved live by SLICING the generator's own label line out
  of the source and evaluating it on three real members (all fire) plus a real
  holding (does not). ***A measurement of what a page publishes must apply every
  condition the page applies — and the ROW LIMIT is one of them***, a new member
  of the rule already met on the serving condition and the publish gate.
  **Named residue:** the VALUE stays printed and counting toward the menu total,
  as `subtotal (not a holding)` rows do; withdrawing it moves every percentage
  on the page and is a second change. `docs/accuracy-log.md` 2026-10-10 (20:3xZ).
- **THE ONE-TOKEN PUBLISHED NAME — SIZED 2026-10-10 19:4xZ AT 5,259 rows / 2,947
  plans / ~6,983,334 ppl / $37,241,376,590 (unqualified, not loan or employer
  stock), of which only 20 publish a ticker and 104 a fee — AND IT IS NOT ONE
  CLASS.** A registered fund's name carries a house and a product, so one token
  names no fund by construction. Found from Cigna (88,684 ppl) publishing a bare
  **`PRIAC`** — the INSURER — on **$1,709,292,000 / 12.24%** of its menu with
  `namelessRow` false, while two other rows of the same menu put that token in
  an ENTITY position (`… Account PRIAC`). Largest single row: Food Lion's
  `OTHER-STRATEGY` at **64.75% / $4,476,240,694 / 239,586 ppl**; Lockheed Martin
  (180,780 ppl) publishes **seven** opaque custodian codes over $6.2B.
  ***MY OWN BUCKETING WAS REFUTED BY ITS OWN DRAW — A BUCKET KEYED ON CASE
  MEASURES THE CASE:*** the welded test was `/^[A-Z][A-Z]{13,}$/`, so
  `JPMorganSmartRetirementIncomeA` — a real fund whose spaces we lost — landed
  in the bare-house bucket, and a seeded uniform draw of eight per bucket is the
  only thing that showed it. So a blanket label is refused: *a row that names
  nothing and a row whose name we MANGLED are two classes.* Split: `word`
  (bare house) 2,795 / 4,299,472 ppl · `code` (custodian identifier) 1,242 /
  779,277 · `acronym` 786 / 2,239,353 · `caption` 335 / 557,544 · `month` 63 /
  47,916 (the shippable item above) · `welded` 38 / 350,689 **and that last
  figure UNDERCOUNTS for the case reason.** The `word` bucket is the recorded
  bare-HOUSE class; the remainder needs the mangled-name population separated
  from the names-nothing population first. `docs/accuracy-log.md` 2026-10-10
  (19:4xZ).
- **SHIPPED 2026-10-05 01:3xZ — A PUBLISHED QUOTE THAT OPENS ON THE
  ATTACHMENT'S PAGE NUMBER AND RUNNING HEADER: 1,890 quotes / 1,887 acks /
  6,096,337 ppl, 188 crawlable pages, 0 quotes GREW and 0 stopped being
  publishable.** Measured through the shipped `quoteTrim` against
  **origin/main's own copy** of `lib-quote.mjs`, not a retyped baseline.
  Walmart's whole vesting answer stops being `6 Table of Contents Vesting …`;
  Starbucks now reads *"Vesting All participant and Company matching
  contributions are immediately 100% vested."*
  **THE SIZING'S 1,615 / 5,118,843 IS SUPERSEDED — do not carry it**; the
  shipped arm set reaches more, and its "marker only" bucket was contaminated
  anyway.
  **THE BACK-OFF IS THE REUSABLE PART:** the loop keeps the LAST state that
  passes the gate, because judging only the final state lets a fired arm
  REFUSE THE WHOLE TRIM — measured, **every single arm had a population that
  trimmed only when that arm was switched off**. It recovered 56 quotes and can
  only ever return a prefix the gate already accepts.
  **THREE FALSE POSITIVES, ALL FOUND BY READING THE REMOVED PREFIXES and none
  visible in a count** (one not visible in a 16-row uniform sample either):
  Honeywell 63,466 ppl welds the marker MID-sentence where `Participating
  Units` is the sentence's own subject (so a header run containing a bare
  integer is reaching past a header that does not start the quote); 28,272 ppl
  file *"In years in which the safe harbor provisions of Section 401(k) …"*,
  which has no finite verb and no page marker in its run (so **a running
  header is a PROPER NAME** — every word capitalised or a connector); and two
  filings publish a SPACED `401 (k)` where cutting the integer leaves
  `(k) Vesting …`. Each is a guard with its own single-protection fixture.
  **NAMED RESIDUE:** a header whose plan-type token is absent or truncated
  keeps its name (Western, Yale-New Haven lose only the page number), and an
  orphaned union LOCAL number (`117 Affiliated with the International
  Brotherhood of Teamsters`, 160 ppl) is indistinguishable from a page number
  by shape. `docs/accuracy-log.md` 2026-10-05 (01:3xZ).
- **ORIGINAL SIZING, kept for the contamination it recorded — 1,615 quotes /
  5,118,843 ppl, SIZED 2026-10-05 00:3xZ.** Walmart
  (**1,996,659 ppl**) publishes, as its whole vesting answer, `6 Table of
  Contents Vesting Participants are immediately vested in all elective…`;
  Starbucks (314,112) opens `9 Starbucks Corporation 401(k) Plan and Trust
  NOTES TO THE FINANCIAL STATEMENTS … NOTE 1 -`; Kroger 262,794; Nordstrom
  109,402; Mount Sinai 75,936; Brinker 56,522; Leidos 54,080.
  **It is a gap in a SHIPPED guard, asserted by a control:** the figures are
  what `quoteTrim` LEAVES, and four fixture openers are required to survive it
  so a later arm cannot make this sizing quietly read zero. Measured through
  both guards over all 96,956 PUBLISHED quotes, **own-ack reach only** (a
  trust's features are never published to member plans —
  `build-seo-pages:111`, `app.js:2801` — and re-keying returned the IDENTICAL
  figure, which is the control that the class holds no trust acks). **Stripping
  the furniture flips a guard verdict on 0 of 1,615**, so a repair cannot
  change which plans publish.
  **THE BOUNDARY IS THE WHOLE PROBLEM AND IT IS WHY THIS DID NOT SHIP.** Split:
  marker + document phrase 80 / 2,330,548 · "marker only" **425 / 1,086,426
  (CONTAMINATED — DO NOT CARRY IT AS THE CLEAN NARROW HALF)** · marker +
  sponsor/plan header 503 / 1,032,004 · heading only, no page number 459 /
  521,756 · marker + SHOUTED run 148 / 148,109. That bucket's own examples
  refute its name: NYU (12,699) is a running header with no `401(k)` token,
  Bar Examiners was missed on a capital `403(B)`, `7 MAGO` is a sponsor
  abbreviation, and **Motiva's leading `0` is a TABLE VALUE, not a page
  number**. So a page-marker-only arm would leave `Table of Contents Vesting…`
  in front of 2 million readers and call it done. Everything points at a
  rule-start vocabulary (`Vesting`, `Participants`, `The Company`, `Employer`,
  `Contributions`, `Discretionary`, `Generally`) but "strip up to the first
  rule-start" is the greedy shape that published `Vanguard Windsor Fund` for
  Windsor **II**. Needs single-protection cases drawn FROM the population, a
  whole-store diff of both guards, the twin via `scripts/slice-vq.mjs --check`,
  and the crawlable pages regenerated and READ. Two fixtures already pinned:
  Motiva must be left alone, and the four openers must still survive
  `quoteTrim`. `docs/accuracy-log.md` 2026-10-05 (00:3xZ).
- **SHIPPED 2026-10-09 03:2xZ — THE ACCELERATED-VESTING EXCEPTION CLASS: 59
  plans / 51,205 ppl on the report, 5 crawlable pages / 23,656 ppl, display-only
  (`PARSER_VERSION` stays 202).** `accelerationOnlyVesting` in `lib-quote.mjs`,
  sliced into app.js, imported by `build-seo-pages`. **IT IS NOT A GUARD AND
  MUST NEVER BECOME ONE** — nothing is withheld; a sentence beside the quote
  says *"The sentence above states when vesting is **accelerated** — the events
  that make a participant fully vested regardless of service. It does not say
  how employer money vests for a participant who leaves before then."*
  **THIS ENTRY'S OWN PRESCRIBED WORDING WAS FALSE FOR THE MINORITY** and was not
  shipped: *"the notes state only when vesting ACCELERATES"* is a claim about the
  ATTACHMENT, and Aaron Thomas (2,285 ppl) files a real ladder the extractor did
  not select, so the shipped claim is about the **QUOTE** instead — verifiable
  from the published sentence alone. **DO NOT CARRY 69 / 53,298**: v202 repaired
  this entry's three motivating plans (Jefferson City, Koroseal, Center Id now
  publish real ladders and are pinned must-NOT-fire).
  **FOUR FALSE POSITIVES WERE FOUND ONLY BY READING ALL 60 MEMBERS** — Onestream
  publishes its whole ladder INSIDE the quote with no percent signs on its steps;
  Gilster-Mary Lee states a complete six-year rule through the typo `six (6)
  yeas`; Akins Ford and Bridgestone state vesting as the PRECONDITION of a
  withdrawal rule; Lehigh Heavy Forge states universal vesting with the trigger
  inside an `including` appositive. **AND LEAVE-ONE-OUT DELETED SIX CONDITIONS I
  WROTE**, each necessary-for-0; every survivor has a single-protection case
  pinned by ack. **A CONJUNCTION AND A DISJUNCTION ARE NOT TESTED BY THE SAME
  MUTATION**: neutering a REQUIRED condition to never-match empties the class, so
  the first pass called every `AV_TRIGGER` arm inert — measured by what each arm
  alone ADMITS, two are the sole admitter of a plan.
  **FOUND BY THE MUST-NOT-FIRE CONTROL AND BIGGER THAN THE ITEM — NAMED, NOT
  FIXED: 123 plans / 59,316 ppl publish `Employer-money vesting: Immediate` over
  an acceleration clause** (Arcosa 5,875: *"100% vested … upon their attainment
  of age 65"*, labelled Immediate; Weather Shield 1,261). Our own store
  contradicts our own label — the `lib-4i:7417` shape v202 fixed for GRADED
  schedules. **A wrong answer outranking a missing one, and it is a PARSER change
  needing a bump and a full re-parse: owner's call.** It is also why the shipped
  sentence is gated on `!ff.vesting`. `docs/accuracy-log.md` 2026-10-09 (03:2xZ).
- **ORIGINAL SIZING, kept because it is what was predicted — SIZED 2026-10-05
  02:3xZ at 69 plans / 53,298 ppl, AND READING SIX FILINGS REFUTED THE REMEDY
  THIS ENTRY PRESCRIBED FOR THE BULK OF IT.** Narrowed 115 / 80,858 -> 73 / 59,132 ->
  **69 / 53,298**, each step from READING members. 126 more quotes are
  exception-only but carry a vesting LABEL, so the schedule reaches the reader
  and they are correctly not the class.
  **THE REMEDY SPLITS, and only the filings could say so** — the six largest
  were downloaded and read with the blank Form 5500 pages excluded:
  **Smith And Nephew (8,883 ppl), Woodgrain (5,558), Hankey (4,292) and
  U.S. Fire (3,511) have NO LADDER ANYWHERE in the attachment** (for Smith And
  Nephew, filtering the form's own 6g(2) question leaves "vesting" appearing
  nowhere but a Schedule C code list), Ram Partners (2,405) states only an
  amendment *mentioning* a schedule, and **only Aaron Thomas (2,239) files a
  real table** (`six-year vesting schedule as follows: Years of service /
  Vesting % — 2→20, 3→40, 4→60, 5→80, 6→100`).
  ***So "a display-side demotion or a ranking" is right for about one member in
  six and HARMFUL for the rest:*** a demotion can only promote a sentence that
  exists, and on the 5 of 6 with nothing better it would withdraw the only
  vesting fact filed and publish *"not stated in the audited notes"* about a
  filing that DID state something. **A guard that withdraws a true answer
  because it is incomplete makes the page less honest, not more.**
  **TWO DIFFERENT CHANGES, neither shipped:** the majority needs a DISPLAY
  LABEL saying the notes state only when vesting ACCELERATES — a new sentence,
  so *a guard and the claim it licenses are one change*, and it must not be
  written as a withholding; the minority needs PARSER selection, and the table
  shape is nameable — **`Years of service | Vesting %` as a column table with a
  blank line between header and rows**, which is the same construction that
  leaked into my own sizing screen, so the parser's vesting-table arm and the
  screen missed the same thing.
  **SIX LEAKS IN THE SCREEN, each now a single-protection fixture and each
  found by reading:** a DISCLAIMED service phrase (`regardless of eligible
  years of service` — caught by the must-see fixture before the first count
  printed); a TABULAR ladder with bare numbers and no `%` (Church & Dwight
  `3 years 25 … 5 years or more 100`); HOURS (`501 hours of service`); a
  service UNIT that is not a year (`three full vesting CREDITS`);
  ***A FILER'S TYPO*** (Gilster-Mary Lee's `after six (6) **yeas** of vesting
  services`, a complete six-year rule whose truncated print read as a year);
  and a FORFEITURE note, which belongs to the 09:0xZ class. **Plan termination
  is deliberately NOT a trigger** — for a plan that HAS terminated, full
  vesting is a complete answer; the conditional *"would become"* form is
  residue whose discriminator is grammatical MOOD, left unbuilt.
  `docs/accuracy-log.md` 2026-10-05 (02:3xZ).
- **ORIGINAL ENTRY, kept because it is what was predicted — THE OLD FIRST-WINS
  ORDER PREFERS AN ACCELERATED-VESTING EXCEPTION OVER THE SCHEDULE, found by
  v202's verdict 2026-10-05.** All 7 of
  v202's unambiguous quote improvements have one shape: the page was publishing
  *"100% vested upon attaining age 65, qualifying for early retirement, or upon
  total disability or death"* (Jefferson City Medical Group), *"However, a
  participant will be deemed fully vested … upon death, disability, or
  attainment of the normal retirement age"* (Koroseal), *"vest upon death,
  attainment of normal retirement age (65), or total and permanent disability"*
  (Center Id) — every one TRUE and every one answering a different question.
  An accelerated-vesting clause is near-universal boilerplate and says nothing
  about when a participant owns employer money; a QNEC vesting immediately is
  required by law. v202 fixed only the plans where a graded sentence happened
  to sit further down the same chain. **The class to size is plans publishing
  an exception clause where NO ladder is reachable** — `vestingQuoteOk` accepts
  these (they state a vesting rule), so the instrument is a new display-side
  demotion or a ranking, not that guard. Related: 4 of v202's 11 changes are
  TRADES, not gains, where the filing states two schedules for two money types
  and the page has one slot (Unilever 11,516 ppl: match immediate vs a 3-year
  NEC requirement) — the recorded "tiered, where the render has room for one
  pair" item in another guise.
  `docs/accuracy-log.md` 2026-10-05 (00:1xZ).
- **SHIPPED 2026-10-04 14:4xZ — HOW MUCH OF THIS PLAN IS EVEN IN THE TRUST:
  21 plans / 1,038,102 ppl, 10 of them under 50%, 20 crawlable pages.** Kroger
  (**411,922 ppl**) now reads that the whole trust holds $10.1B against the
  $11.8B its plan reports on Schedule H, so at most **85%** of the plan is
  invested through it; PepsiCo 161,067 at 87%; Macy's 155,776 at 86%; **Idex
  Corporation's trust holds $3,929,147 against a $962,220,199 plan — under 1%**.
  **DO NOT CARRY THIS ENTRY'S OWN FIRST FIGURE — 57 trusts / 98 plans /
  2,062,910 ppl / $306,439,109,070 — NOR ITS THREE HEADLINE CASES.** It screened
  on "the plan's `mtiaAck` has a confident published entry" and never applied
  the condition both surfaces apply FIRST: the plan's OWN lineup must be
  unusable before a trust menu is served (`build-seo-pages.mjs:111`,
  `app.js:2898`). **IBM, FedEx and GE all have `own usable=true`, so none of
  them is ever served a trust menu** — IBM's page shows IBM's own lineup, not
  its $14.6M trust's three rows. Re-derived: 672 plans whose trust has a usable
  menu, **178 where the plan's own menu WINS**, 494 actually served, 21 below
  the 90% cut. ***A measurement of what a page PUBLISHES must apply every
  condition the page applies, in order.***
  **THE MECHANISM FROM THAT ENTRY STANDS and is why the class was worth
  finding:** the parser judges a trust's menu against the TRUST, so these
  entries carry a `coverageRatio` near 1.0 and no check can see the plan-level
  gap. Grand Trunk / Canadian National (8,142 ppl, 16.7%) is the case the draw
  surfaced.
  **WHY NOTHING CATCHES IT, and this is the reusable part:** the parser judges a
  TRUST's menu against the **TRUST's** assets, so every one of these entries
  carries a `coverageRatio` near 1.0 — FedEx **1.00**, IBM **1.07**, GE
  **1.18** — which is *correct for what it measures*. `audit-data` raises
  `lineup-overshoot` when a menu EXCEEDS plan assets and **there is no
  symmetric undershoot check**, so a menu covering 1.4% of a plan passes every
  gate with a coverage metric that reads perfect. ***A ratio is only as
  meaningful as its denominator, and the denominator here answers a different
  question than the reader's.***
  **AND THE GUARD THAT SUPPRESSED A MEANINGLESS RATIO LEFT THE MEANINGFUL ONE
  UNWRITTEN.** `coverageBand` opens `if (fromTrust) return null;` and its
  comment is right about why — the trust's MENU against one plan's assets is a
  meaningless pair. `trustShareBound` compares the other pair: the trust's OWN
  Schedule H total against this plan's own, two whole-entity filed figures,
  which licenses an UPPER BOUND because a shared trust can hold at most all of
  it. The two are **mutually exclusive by construction**, asserted over eight
  pairs with a control showing all four would trip `coverageBand` were
  `fromTrust` false. **THE PAGE CONTROL IS THE HALF THAT MATTERS: 305 pages
  serve a trust lineup, 20 gain the sentence, 285 are left alone because the
  trust IS essentially the whole plan, and 0 carry it without a trust lineup** —
  a cut that fired on all 305 would be noise and "20 pages changed" would not
  show it. Named cost of the 90% cut: Avery Dennison at 89.7% gains a marginal
  note. **STILL OPEN: the two surfaces disagree about WHEN a trust menu is
  served** — app.js's `ownUsable` also demotes a trust-POINTER menu, which the
  seo rule does not, so their served populations differ and only the page diff
  is authoritative for the static surface.
  `docs/accuracy-log.md` 2026-10-04 (14:4xZ).
- **CLOSED 2026-10-04 01:5xZ — THE CVS TWO-FUND CLASS IS TWO NAMED INSTANCES AND
  NO NUMBER, after THREE screens each refuted themselves on their own output.**
  CVS Health (**385,927 ppl**) publishes `Vanguard International Growth Fund
  Admiral International Equity Index Fund` at **$2,842,314,805, 13.3% of its
  menu**, =VWILX asserted and a 0.26 fee; Bright Wood Corporation (1,254 ppl)
  publishes `GROWTH IS JPMORGAN MID CAP GROWTH R6 PIMCO RAE US SMALL INSTL` at
  $154,057. The fix remains a WITHHOLDING, not a repair.
  **DO NOT RETRY ANY OF THE THREE.** (1) An interior designation + a fund-shaped
  tail: 4,683 rows / 10,095,461 ppl, nine largest all `BlackRock Institutional
  Trust Company …` where `Institutional` is corporate style. (2) Add the
  corporate-style refusal AND require the head to resolve — the queue's own
  prescription, both conditions built and working: **359 rows / 683,810 ppl, one
  genuine member in its 20 largest.** The rest are my designation regex splitting
  a MULTI-WORD class (`PIMCO Total Return Institutional | Class Fund`) and a type
  caption in the tail (`… Admiral Shares | Interest-bearing cash account`) — and
  the first is harmful in the OTHER direction, since On Semiconductor's head
  resolves VINIX where the whole row resolves **VIIIX**, so the published row is
  the more precise answer. (3) Require the tail to appear verbatim as another
  plan's WHOLE filed name: 84 rows / 483,848 ppl, two genuine in 24, because
  `Interest-bearing cash account` ×7, `- Asset allocation fund` ×46,
  `- Foreign Large Blend` ×11 and `Money Market Fund` ×308 **are** other plans'
  whole filed names while being captions and a Morningstar category.
  **THE CLOSURE IS WHAT THE STRONGEST EVIDENCE SAYS:** a resolver-attested
  version — split at every word boundary, both sides resolving, different
  tickers — reads 73 rows / 18,329 ppl and **does not contain CVS**, whose tail
  resolves to nothing. *A class whose best witness cannot see its motivating row
  is closed, not paused.* `docs/accuracy-log.md` 2026-10-04 (01:5xZ).
- **SHIPPED 2026-10-04 01:5xZ, FOUND BY THAT CLOSURE — A PUBLISHED NAME THAT
  CONTAINS ITSELF TWICE: 224 rows / 129 plans / 232,595 ppl / $5,036,058,631,
  name-only (ticker 0 / asterisk 0 / fee 0 / row membership 0), 6 crawlable
  pages and 14 duplicate copies removed.** Automatic Data Processing (46,258
  ppl) stops publishing `Northern Trust S&P 500 Index Fund NORTHERN TRUST S&P
  500 INDEX FUND` on $1,512,757,156, 21.3% of its menu, plus six more rows on
  the same page; International Multifoods' $935,152,130 row; SAP's
  $215,176,354.
  **NOT MERELY LEGIBILITY, which is why it is a repair:** the resolvers read the
  NAME, so which half they reach decides the published share class. Redlands
  Christian's `… Retirement 2030 Fund … Retirement 2030 Fund-I Class` publishes
  **TRFHX** out of the second copy while Giorgio Armani's identically-shaped
  2045 row publishes **~TRRKX**, a *comparable of the investor class*, out of
  the first.
  **WHICH COPY SURVIVES IS DECIDED BY EVIDENCE:** a boundary falling INSIDE a
  token means the second copy carries more characters and is the specific
  spelling (`Fund-I Class`); a clean boundary with exactly one ALL-CAPS copy
  keeps the mixed-case one (ADP's second column is upper-cased boilerplate);
  otherwise the second copy plus its trail, where a share class sits.
  **ALL THREE CONDITIONS ARE LOAD-BEARING, measured by neutering each one in
  full over all 1,730,415 rows** — forward-prefix **419 rows / 831,106 ppl**
  (Motiva's `BR LifePath Index 2050 W BR Life Path Index 2055 W` is two
  VINTAGES; Baystate 17,769 ppl), three-word floor 20 / 17,907, ten-character
  floor 13 / 32,628. **The last two are conservatism whose COST is named, not
  protections** — most of those 33 rows would improve if collapsed, so lowering
  either floor is a measurement and not a free widening. **And the matrix caught
  my own label:** `Class A Class A Shares` tests the CHARACTER floor, not the
  word floor (`classa` is six), so it was protected twice and proved neither;
  the word-floor-only case is `Alerus Mmkt Alerus Mmkt` at exactly ten.
  **THE ONE MOVED CELL IS A PROMOTION:** SRG LLC's `Guaranteed Investment
  Contract Guaranteed Investment Contract` gains "Filing names no specific fund"
  — *the doubled string had been DEFEATING `isNamelessFundRow`*, so a generic
  non-name looked specific. **RESIDUE, named:** an INTERLEAVED duplication keeps
  its trailing repeat (Lubrizol's `… All Cap Equity Equity`), below the
  three-word floor; the fixed-point loop is already in place for when that floor
  moves. `docs/accuracy-log.md` 2026-10-04 (01:5xZ).
- **SHIPPED 2026-10-04 00:3xZ — A UNIT COUNT PUBLISHED INSIDE A FUND NAME: 310
  rows / 28 plans / 491,936 ppl / $11,661,189,381, NAME-ONLY (ticker gained 0 /
  lost 0 / swapped 0 / star 0; fee gained 0 / lost 0 / swapped 0; type 0), 5
  crawlable pages.** JPMorgan Chase's own plan (300,272 ppl) stops publishing
  `… SEPARATE ACCT 2,271,585,254 UNITS` at 6.0% of its menu; Ford Motor
  (140,681) on thirteen rows.
  **THE FIX WAS ONE LINE BECAUSE THE ARM ALREADY EXISTED** — `lib-disclose:1380`
  had stripped a trailing count before `shares` for weeks and took no `units`,
  the same shape as the bank-deposit gate being one WORDING short.
  **THE DIGIT FLOOR IS THE WHOLE SAFETY AND IT IS MEASURED:** the shipped line
  accepts a bare `\d{4,}`, which at the TAIL is the VINTAGE exposure the
  leading-count arm already records. Before `shares` that exposure is live on
  **0** rows (so the shipped line is clean and untouched); before `units` on
  **NINE**, all of them HD Supply's `Mfo Depot Lifepath 2030 Unit` ladder,
  $376,844,450, which a wide form would publish as `Mfo Depot Lifepath` seven
  times. So the unit arm is a SEPARATE line requiring comma-grouping or seven
  digits, and its named cost is 2 rows / 345 ppl of genuine bare counts left in
  place. **DO NOT CARRY the queue's own 432 rows / 539,222 ppl** — that screen
  counted `shares` too and read the STORED name.
  **STILL OPEN and already honest:** AT&T (27,558 ppl) publishes rows whose name
  is NOTHING BUT a count — `5,405,466 UNITS` at 30.7% of its menu,
  $670,371,000 — and `hasNoFundIdentity` already qualifies them, so there is
  nothing to strip. `docs/accuracy-log.md` 2026-10-04 (00:3xZ).
- **FOUND BY THE 19:4xZ DRAW, SIZED NOT SHIPPED — AN UNCORROBORATED PARTICIPANT
  COUNT, AND IT IS THE WEIGHT ON EVERY FIGURE IN THIS FILE: 49 plans claiming
  3,469,170 participants, 2.99% of the weighted universe**, 3.27% of it in the
  ten largest rows, 40 of 49 SHORT FORM. **Avalon Capital Management** publishes
  **1,955,672** participants (second-largest in the universe, above Amazon)
  against $6,087,098 — $3.11 each — and its `assetsBOY` is **$1,955,672**, the
  same number and the ONLY plan of 112,652 whose count equals a dollar figure on
  its own row, with `partBalances` 3. Dingo Doggies Campus claims **327,660**
  with **2** balances and $14,694.
  **DO NOT CARRY 504 plans / 5,191,508** — the first screen gated on EOY assets,
  which are **$0 for a WIND-DOWN by definition**, so it swept in real terminated
  plans with correct counts (Kroger pn=004: 262,794 ppl, BOY **$2,299,591,000**;
  also Kaiser pn=037, VMware, Neiman Marcus, Johnson Controls, Lahey Clinic).
  The witness must be **BOY** assets, and those three are pinned must-NOT-see.
  **The 48 beyond Avalon are probably NOT a parse defect:** they are staffing
  and PEO firms where `activeParticipants` ≈ the claim, so the figure is
  plausibly the ELIGIBLE population AS FILED — unusable as a reader-facing
  "participants" number and harmful as a weight, but not wrong in form.
  **RE-MEASURED 2026-10-04 10:2xZ AND THE CLASS IS SMALLER AND SPLIT: 28 plans /
  3,413,761 ppl / 2.94% of weight** at BOY < $10/head, both must-see pins caught
  (Avalon, Dingo Doggies) and **none of the four pinned must-NOT-sees** (Kroger
  pn=004, Kaiser pn=037, VMware, Neiman Marcus). **DO NOT CARRY 49 plans /
  3,469,170.** Avalon's uniqueness is now checked against the whole universe
  rather than asserted: **exactly 1 of 112,652** has its claim equal a dollar
  figure on its own row. **AND THE PEO HYPOTHESIS IS TESTED AND MOSTLY HOLDS:**
  `activeParticipants` is at least half the claim on **20 of 28**, so those are
  an eligible population consistent with another filed field; only ~8 have
  nothing supporting them, and they carry 89% of the weight.
  **THE PAGE ALREADY DISCLOSES MORE THAN THIS ENTRY ASSUMED** — read in a real
  browser, Avalon's report prints *"Participants 1,955,672 / 3 active · at plan
  year end"*, so the claim is labelled and the active count sits beside it.
  **WHAT REMAINS IS A JUDGMENT ABOUT `derive()`'s DISTRUST DIRECTION, not a
  disclosure:** `derive()` (app.js:252) distrusts `partBalances` and NEVER the
  participant count — its own comment's examples run the other way — so when
  both are filer-entered and absurd it resolves in favour of the LARGER one, and
  Avalon's average balance is $6,087,098 / 1,955,672. Whether an average should
  be computed from a claim no other field supports is the open question.
  **AND WORKING THIS ITEM HANDED BACK A LARGER ONE THAT IS NOW SHIPPED** — see
  the `money()` K-floor entry: only 42 of the 1,810 "$0K" average-balance cells
  were this class at all. `docs/accuracy-log.md` 2026-10-03 (19:5xZ) and
  2026-10-04 (10:4xZ).
- **SHIPPED 2026-10-03 16:2xZ (`23b4fa32`) — `quoteTrim`: table debris stops
  leading a published quote, 64 quotes / 64 plans / 129,653 ppl**, 5 crawlable
  pages. The queue's own figure was 65 / 130,078; the 65th is already suppressed
  by `matchQuoteOk` and reaches no reader. Measured over all 105,220 published
  quotes, trimming changes NEITHER guard's verdict, so it cannot change which
  plans publish a quote. **DO NOT CARRY 157 quotes / 428,797 ppl** — that bucket
  is quotes opening on a BULLET, the audited notes' own list formatting.
  Canonical in `lib-quote.mjs` beside the two guards, twin sliced into app.js,
  16 `trimCases`, `__wampoQuoteTrim` cross-checked by smoke-test.
  **Two control lessons:** a `-6-` page-number arm was DROPPED for changing 0 of
  105,220 quotes (*an arm real in principle and inert on the data is untested
  machinery* — its negative control could only print "breaks NOTHING"), and
  Yusen's `,000` is protected TWICE so its fixture could not fail — each
  protection now has its own real single-protection case (comma 10 quotes /
  4,551 ppl, sentence gate 8 / 8,856). `docs/accuracy-log.md` 2026-10-03 (16:2xZ).
- **SHIPPED 2026-10-03 21:5xZ — A TRUSTEE'S CORPORATE NAME WELDED ONTO A FUND
  NAME: 2,795 rows / 430 plans / 1,406,886 ppl / $15,998,074,728, name-only
  with 359 TICKERS GAINED and 0 lost, 0 swapped, 0 crossing the
  comparable/asserted line; 18 crawlable pages.** Target Corporation (495,482
  ppl) stops publishing `State Street Bank & Trust Company SSGA S+P 500 INDEX
  SER A …` at 21.1% of its menu; Cornell's $545,751,747 row stops leading with
  `GUARANTEED INVESTMENT CONTRACTS WITH INSURANCE COMPANIES`.
  **THE 19:3xZ REVERT'S BLOCKER IS SOLVED BY THE FEE'S OWN WITNESS, not by a new
  source.** `fundER` is a NAME-pattern table, so the house token inside the
  trustee's name is part of what priced the row — and every one of that arm's 23
  lost fees left a remainder with NO HOUSE IN IT (D.R. Horton's `JP Morgan
  Investment Management Large Cap Growth` → `Large Cap Growth`, which prices to
  nothing). So the gate is **the remainder must keep its house**, and fee LOST
  fell 23 → **2 rows / 290 ppl**, both of which are improvements (a 0.1 priced
  off `Index Admiral`, a fragment of a different fund; and a row that GAINS EFA
  as it drops a 0.06 priced off `Transamerica Financial Life Insurance
  Company`). All 20 fee SWAPS move onto the correctly-named fund. It is **NOT**
  "the two houses must differ" — that refuses JetBlue's $649,443,748 row, whose
  remainder keeps Vanguard.
  **STILL OPEN from it, COVERAGE and not a false claim:** the gate refuses every
  row whose remainder leads with no house `LEADING_HOUSE` knows, so `Fidelity
  Management Trust Company Fimm Treasury Only Portfolio Cl I` and BlackRock's
  `Institutional Trust Company, . Lifepath Index …` rows keep their prefixes.
  Growing `LEADING_HOUSE` is additive by construction and each addition must
  re-run the whole-store diff. **What must never be relaxed is the remainder
  condition** — it is the only thing between this arm and the 23 fees that
  reverted its predecessor.
  **AND THE `fiduciary` CASE IS THE ONE TO REMEMBER: every gate passed and only
  the PAGE caught it.** 16 pins, five guards each with a measured blocking
  population, 0 tickers lost, the app.js twin agreeing on all 1,730,676 rows and
  smoke-test green — and one row published `Vanguard Fiduciary` on $70,452,841,
  because that row is ITSELF a welded name and the arm removed its trailing
  entity while leaving the leading fragment of one. Confirmed fixed BY ABSENCE:
  19 changed pages became 18.
  **THE GUARD SET WAS CHOSEN BY MEASUREMENT: four conditions were REMOVED
  because neutering them one at a time over the whole store showed they blocked
  ZERO rows `beyondHouse` did not already block.** *A condition that can never
  be the only protection proves nothing* — the fixture-protected-twice trap, met
  at store scale. Live populations: beyondHouse 4,401 rows, tail-house-boundary
  71, firm-length-bound 18, firm-generic vocabulary 7, `isGenericTypeName` 0
  (kept and labelled; it is the display's own composition at the two call sites).
  `docs/accuracy-log.md` 2026-10-03 (18:1xZ), (19:3xZ) and (21:5xZ).
- **THE MID-NAME-HOUSE CLASS — TEST RUN 2026-10-03 20:4xZ, AND IT KILLED ITS OWN
  REPAIR IN BOTH DIRECTIONS. The queued test was the WRONG DIRECTION and one of
  the "correct" shapes it rested on is REFUTED.** Reading Gate Gourmet's menus
  whole (the queue entry had been written from three strings) the lead fragment
  is the CONTINUATION of another fund, so the sibling carries that fund's HEAD
  and the reconstruction is `sibling + " " + lead` — and in a shifted menu EVERY
  row is damaged, so the sibling's usable part is its own tail-from-its-house.
  All nine Gate Gourmet rows then reconstruct, each attested by our own store:
  `Vanguard Intermediate Term`+`Bond Index Instl` 257 copies,
  `Vanguard High-Yield Corporate`+`Adm` 169, `Fidelity 500 Index
  Institutional`+`Premier` 54, `State Street Institutional US`+`Government Money
  Market` 7. **TWO witnesses exist, both store-internal:** R rotates the house to
  the front and asks whether that string exists verbatim under another ack; W
  reconstructs from a sibling. Split of the bare condition (26,553 rows / 6,022
  plans / 16,032,030 ppl / $153.6B): **W 4,056 rows / 994 plans / 2,263,399 ppl**
  (2,525 publishing a fee, 1,385 asserting a ticker), both 63, **R 243 / 131 /
  508,322**, none 22,191 / 14,146,689. W reads **23 of 23 genuine** on a uniform
  draw.
  **COSTCO IS NOT CORRECT-AS-FILED — the 18:3xZ claim is refuted by an EXACT
  witness.** Four rows / **279,798 ppl** publish a token order our own store
  contradicts (pn=005 files the same fund with the house in front).
  **DO NOT SHIP EITHER STRIP. Priced on every published cell of all 4,119 W rows
  through the tracked harness: lead-strip loses 73 FEES / 125,307 ppl / $1.18B
  and 37 TICKERS / 79,562 ppl, swaps 13 fees, against 65 ticker and 63 fee
  gains — net harmful**, and the 19:3xZ tail-strip lost 23 fees / swapped 42.
  **THE CONDITION HOLDS THREE ORIENTATIONS AND NEITHER WITNESS DISTINGUISHES
  THEM:** (1) lead is debris, tail is the fund (Gate Gourmet); (2) **lead is the
  fund, tail is a TRUSTEE** — Bread Financial, 9,012 ppl, nine rows shaped
  `Target Retirement 2035 Trust I Vanguard Fiduciary Trust Company`, where
  stripping the lead throws away nine correct tickers and fees, and Booz Allen
  loses SSSYX for 56,540 readers; (3) lead is this fund's OWN class before the
  house — Matheny's `Advantage T. Rowe Price Retirement 2045`, where the strip
  swaps a correct 0.49 for a mutual fund's 0.6.
  **NEXT STEP IS THE ORIENTATION TEST, NOT A WIDER SCREEN:** build both
  candidates (`house + tail`, `house + lead`) and let the shipped resolver say
  which is the fund — and it must ABSTAIN where both resolve, which they do
  (`Vanguard High-Yield Corporate` and `Vanguard Government Money Market` both
  answer).
  **AND A SECOND ABSTENTION IS NECESSARY, FOUND 2026-10-09 BY THE 02:07 DRAW —
  THE ORACLE AS PRESCRIBED ABOVE LAUNDERS A SHARE-CLASS ERROR AS A COVERAGE
  GAIN.** Testing a trailing-fragment strip through this very oracle, one of its
  324 "gains" is `T. Rowe Price Mid-Cap Growth Fund Advisor` (Karl Storz
  Endoscopy-America, 2,826 ppl, $11,759,138) gaining **RPMGX** — and `Advisor`
  is not debris, it is T. Rowe Price's **Advisor SHARE CLASS**, whose symbol is
  **PAMCX** (Nasdaq; the fund's own 497K). RPMGX is the investor class, a
  CHEAPER fund than the one held. The resolver answered because the whole string
  and the head belong to the same registrant and differ only in CLASS. ***A
  resolver gain is evidence the string reaches a fund, not evidence it reaches
  THIS fund.*** So the test must also abstain where the stripped token is a
  share-class designation — otherwise this is the owner-gated 5,929-row
  wrong-class defect arriving by a new route, wearing a coverage number.
  `CLASS_HINTS` in `scripts/match-sec-tickers.mjs` is the ready-made vocabulary.
  `docs/accuracy-log.md` 2026-10-09 (02:3xZ).
  **AND THE TRUNCATED-TRAILING-ENTITY SHAPE IS CLOSED — do not rebuild it.** A
  tail cut off MID-WORD looked like the clean sub-case of the reverted
  tail-strip, since no correct filed name ends in a fragment of a house's name,
  so the orientation is not in doubt. Built as "the last token is a proper
  prefix of an entity word, ≥4 chars, and not that word", with five pinned
  controls that ALL PASSED, it reads **27,417 rows / 11,725 plans / 32,457,811
  ppl / $410,855,252,582** and `ticker LOST` 29. Its own member list kills it:
  `Retirement Hybrid 2025 Trust`, `Empower Stable Value Trust`,
  `VANGUARD TOTAL BD MKT IDX INST`, `Baird Core Plus Bond Inst`.
  ***A FRAGMENT OF A LONGER WORD IS NOT THEREBY A FRAGMENT*** — `Trust`,
  `Inst`, `Advisor`, `Service` and `Retirement` are each a COMPLETE and correct
  terminal token in a fund name AND a proper prefix of an entity word
  (`trustee`, `institutional`, `advisors`, `services`, `retirement`). The
  motivating row is real (Pvh Corp's `DFA U.S. Targeted Value Portfolio
  Dimensional Fund Advis`, publishing a 0.3 fee off the welded string and no
  ticker) and needs a test that the fragment is not a word in its own right,
  which is a dictionary or registry witness and not a prefix test.
  **THE SAME-MENU WITNESS WAS SIZED 2026-10-03 23:3xZ AND IS CLOSED — UNSOUND IN
  BOTH DIRECTIONS.** The 20:5xZ draw proposed it (Helen of Troy publishes
  `FID FDM IDX 2035 IPR` bare beside the prefixed 2045) and the queue said to
  size it first. Sized: **LEAD-STRAY 1,409 rows / 304 plans / 808,079 ppl**
  reads 15 of 18 on a uniform draw; **TAIL-STRAY 2,107 rows / 231 plans /
  489,097 ppl reads 0 of 18, every failure INVERTED** — it would keep
  `Registered Investment Company`, Voya, John Hancock, Reliance Trust Company
  and drop the fund. **The reason is structural: in that population the stray
  text is an IDENTITY or CAPTION COLUMN, constant down the menu, so "a sibling
  carries the lead" is GUARANTEED exactly where the lead is stray.** The
  repetition is evidence OF strayness and the witness read it as evidence
  against. (A prefix test instead of near-equality read 7,315 — artifact, the
  same mechanism as the `Nationwide Life Insurance Company` + `Nationwide` false
  positive.) And LEAD-STRAY's top rows are worse than its draw because **the
  bare sibling may itself be damaged**: Booz Allen's is a bare-HOUSE junk row
  and Genuine Parts' is the truncated other half of the very shift being
  oriented. ***A witness drawn from the same menu as the damaged row is not
  independent of the damage*** — in a shifted menu the tail appears bare
  elsewhere BECAUSE the shift left it bare, which is the whole reason the
  no-outside-information shortcut cannot work.
  **THE SUB-FAMILY IT SURFACED LOOKED CLEANEST OF ALL AND IS ALSO CLOSED:** a
  bare two-letter lead with a bare in-menu sibling, 1,128 rows / 157 plans /
  163,199 ppl / $1,170,327,750, ticker lost 0 / swapped 0 / star 0. Two queries
  killed it. (1) The witness GUARANTEES a duplicate, and **1,122 of the 1,128
  pairs carry DIFFERENT VALUES** — two distinct holdings, so the prefix carries
  information (Brewer-Garrett files `SS Vanguard Mid Cap Index Adm` $1,230,766
  beside `Vanguard Mid Cap Index Adm` $527,878). (2) The leads are not one
  class: `GM` 886 and `SS` 212 are 97%, but the tail `US`/`TA`/`AF`/`JH`/`AB`
  are HOUSE ABBREVIATIONS where the PREFIXED row is correct and the bare sibling
  is the damaged one (`AF Capital Income Builder`, `JH Fundamental Large Cap
  Core`, `US Aggregate Bond Index K`). **So the orientation test still needs
  evidence from OUTSIDE the damaged region** — the shipped resolver on both
  candidates, abstaining when both answer, as this entry already said. Guards already earned, each a negative control over every copy of its
  name: a WRAPPER lead is correct as filed (`Nationwide Loomis…` 0/21, `Voya
  T. Rowe…` 0/18, `LVIP…` 0/51 and 0/53, `MyCompass American Funds…` 0/608 — and
  MyCompass was **18 of R's 30-row uniform draw**, so there the ROTATION is the
  damaged spelling and R's top-N listing would have shipped the bulk backwards);
  and a lead that ABBREVIATES a house is not a fragment (Mayo's `VANG WELLINGTON
  ADM`, 112,693 ppl, =VWENX and 0.17 both correct, 0/24).
  `docs/accuracy-log.md` 2026-10-03 (20:4xZ).
- **AND THE DRAW'S MOTIVATING ROW COULD NOT BE CONVICTED — recorded so nobody
  re-derives the three refuted screens.** PPC Retirement Plan publishes
  `JP Morgan US Value R6 Fund` with **VGINX** ASSERTED, out of the stored `stk`
  (both resolvers return null for that name, and VGINX is in neither `fund-er.js`
  nor `data.js`) — the INVERSE of the owner-gated store-vs-page item: the page is
  faithful and the question is about the store. **Do not retry:** (1)
  `TICKER_NAME` is the **EMPLOYER STOCK** map, not a fund registry; (2) a
  house-majority witness keyed on the ISSUER cell reads **246 rows / 139,854
  ppl** of false positives because ***the issuer cell routinely holds the
  CUSTODIAN*** (`Fidelity Emerging Markets Index Fund` / `iss: Vanguard
  Fiduciary Trust Co` → FPADX, symbol RIGHT); (3) "one symbol, many funds" reads
  **1,463 symbols / 469,549 rows / $1.25T** of pure SPELLING VARIANCE — `VTHRX`
  has 222 distinct names and all are Vanguard Target Retirement 2030. VGINX's own
  41 names are all one fund, so the store is internally consistent and a majority
  witness cannot see a consistent error (*a ceiling that reads repetition as
  evidence of correctness is fed by repeated damage*). **What remains is bounded,
  not concluded: one stored symbol stands on 466 rows / 576,600 participants of a
  single named fund and is UNVERIFIED.** Settling it needs a registry witness —
  `data/fund-facts.json` and the `fund-facts` agent — because *a ticker is a FACT
  that must be SOURCED, never inferred.* `docs/accuracy-log.md` 2026-10-03 (16:4xZ).
- **SHIPPED 2026-10-03 12:4xZ (#566) — THE WELDED SHARE COUNT: 18 stored names
  repaired, of which 9 rows / 8 plans / 3,869 ppl / $7,252,820 are
  READER-FACING** and 9 were already clean on the page. **The queue's own figure
  was 29 rows / 170,735 ppl and its motivating case was described BACKWARDS** —
  L Brands' ticker does not change on the strip and the row is already qualified
  "names no specific fund", so the repair as queued would have made three rows
  worse on $86.8M. The guard that stops that is `isGenericTypeName(head) ||
  hasNoFundIdentity(head)`, the display's own composition. `docs/accuracy-log.md`
  2026-10-03 (12:4xZ) and (13:2xZ).
- **OWNER-GATED, FOUND BY THE 12:08 DRAW — ONE FUND, SIX SHARE CLASSES, ONE
  FEE: 336 published+served rows / 338 plans / 575,826 ppl / $1,629,147,725,
  of which 314 publish a fee and EVERY ONE publishes `er 0.04`**, the ADMIRAL
  number, while the filings state six different classes of the one Vanguard
  Total Stock Market fund — `IP`/`Inst Plus` is **VSMPX at ~0.02**,
  `IS`/`Institutional` is **VITSX at ~0.03**, `ETF` is **VTI at ~0.03**, only
  `Admiral` is VTSAX at ~0.04, and the bare rows state no class at all.
  **LARGEST NAMED INSTANCE: Lockheed Martin, 180,780 ppl**, publishes
  `VANGUARD TOTAL STOCK MARKET ETF` at 0.04 on $39,167,756; HNI Corporation's
  `… IP` is **$160,693,465 / 10.28% of its menu** priced at roughly double its
  real cost; Glenmede 25.68% of its whole menu, Bryn Mawr 29.67%, Eight Eleven
  27.35%, Boston University ×2 (38,740 ppl between them).
  **THE ENTRY POINT WAS A MISSING TICKER AND THE CAUSE IS A DROPPED SERIES
  WORD.** Datadog files six `Vanguard <X> Admiral Fund` rows; five resolve and
  `Vanguard Total Stock Market Admiral Fund` publishes 0.04 with NO symbol,
  because `sec-funds.json` registers VTSAX under `Vanguard Total Stock Market
  **Index** Fund` and the filer omitted `Index`, so the matcher's superset arm
  fails on a missing SERIES token where `Vanguard 500 Index Admiral Fund` keeps
  it and resolves `superset+class`. **AND THE RECORDED ASYMMETRY IS INVERTED:
  the FEE table reaches this name and the TICKER table refuses it** — 0.04 is
  VTSAX's genuine Admiral ER, so our two tables disagree about whether we know
  the fund and the one that "knows" it is the one that must never infer.
  **The fee half is the share-class fee family** — *a fee is SOURCED, never
  derived*, `fund-facts.json` holds no VSMPX/VITSX/VTI figures, so the honest
  move is to WITHDRAW rather than re-price. **The ticker half is
  one-directional and the classes are STATED** (the ASSERTED bucket), but its
  only remedy is re-inserting a structural word the filer dropped, which is
  exactly the loosening of "superset" that stops the matcher crossing funds —
  this record already measured a guessed contraction vocabulary at **9 false
  positives of 21 rows**. `docs/accuracy-log.md` 2026-10-10 (12:3xZ).
- **REFUTED IN BOTH HALVES 2026-10-10 15:2xZ — DO NOT SHIP IT, AND THE THREE
  CLAIMS BELOW ARE ALL WRONG** (*"one-directional"*, *"the ASSERTED bucket"*,
  *"the safe stage is `secAsk`"*). **The gate is `CLASS_MARK`, a REGEX at
  `match-sec-tickers.mjs:1127` (`if (!CLASS_MARK.test(w)) return null;`), NOT
  `CLASS_WORDS`** — patching the set I guessed left the rows still null, and
  token-ablation named the real one (`+"Admiral"` resolves VTMGX, a bare
  `+"Plus"` or `+"ETF"` returns null). So `secAsk` cannot reach it either: the
  candidate SPELLING is already the registered one, and the refusal lives in the
  matcher that `merge-4i` SHARES to write `ftk`.
  **THE `institutional plus` HINT ARM HARMS A CONTROL, and the harm and the
  benefit are ONE mechanism:** it fixes `… Institutional Shares` (`VDVIX*` ->
  **VTMNX** asserted, the right class) and simultaneously moves **`Vanguard
  Institutional Index Fund` from an honest `VINIX*` to `VINIX` ASSERTED**,
  because that series' own NAME carries `Institutional` and the arm cannot tell
  a class STATED from a word inside the series name — silently choosing between
  VINIX and VIIIX, which is the owner-gated wrong-class defect by a new route.
  **`CLASS_MARK` ALONE SPLITS IT:** `Institutional Plus Shares` reaches only a
  COMPARABLE **of the wrong (Investor) class**, the gated half; `ETF Shares`
  ASSERTS (VNQ, VTI).
  ***AND READING THE MEMBERS KILLED THE ETF HALF — IT LICENSES A WRONG FUND.***
  Sized 826 published+served rows / 546 plans / 773,787 ppl / $377,951,662 with
  the must-see pin passing and every control clean, and its LARGEST member is a
  defect: **`Vanguard Mid-Cap Growth ETF` -> `VMGRX` asserted on 277 rows.** The
  registry has two series in two registrants — `VANGUARD INDEX FUNDS ::
  Vanguard Mid-Cap Growth **Index** Fund` = **VOT** (ETF Shares, correct on the
  11 rows that spell `Index`) and `VANGUARD WHITEHALL FUNDS :: Vanguard Mid-Cap
  Growth Fund` = **VMGRX**, an ACTIVE fund. ***The filer omits `Index`, and
  excusing `etf` as a class marker deletes the one token that says ETF rather
  than active fund*** — `etf` names a different VEHICLE, not a share class like
  `Admiral`. Sharpest form yet of *a resolver gain is evidence the string
  reaches a fund, not evidence it reaches THIS fund*, compounding the 12:3xZ
  dropped-`Index` mechanism into a cross-registrant match.
  **WHAT SURVIVES, narrower and needing no vocabulary:** the `Institutional
  Shares` -> VTMNX gain is real and blocked only by the bare-series ambiguity,
  so the instrument is a test of whether the class word is ALREADY PART OF THE
  SERIES NAME — which the index can answer, since it holds that name. A wider
  hint table is the wrong shape. Unbuilt. `docs/accuracy-log.md` 2026-10-10
  (15:2xZ).
- **ORIGINAL ENTRY, kept because it is what was predicted — FOUND BY THE 14:08
  DRAW, SIZED NOT SHIPPED — STATING A REGISTERED SHARE
  CLASS MAKES THE MATCHER ANSWER WORSE THAN STATING NONE. Upper bound 128
  published+served rows / 80 plans / 1,462,765 ppl / $5,988,260,564 publishing
  no symbol, 107 of them publishing a pattern-table FEE.** Xcel Energy (14,084
  ppl) publishes `Vanguard Developed Market Index Institutional Plus` at
  **$212,086,744 / 6.5% of its menu** with no ticker and 0.05, while
  `Vanguard Mid-Cap Index Fund Institutional Plus Shares` two rows above
  resolves **VMCPX**. The registry HAS it: `VANGUARD TAX-MANAGED FUNDS ::
  Vanguard Developed Markets Index Fund`, class **Institutional Plus Shares =
  VDIPX**.
  **THREE BEHAVIOURS, isolated by varying ONLY the class phrase on one
  registered series** — bare `VDVIX*`; `Admiral Shares` -> **VTMGX asserted**;
  `Investor Shares` -> **VDVIX asserted**; `Institutional Shares` -> `VDVIX*`,
  the INVESTOR class's comparable where **VTMNX** is exactly registered;
  `Institutional Plus Shares` -> **null**; `ETF Shares` -> **null**. ***So the
  thing that should sharpen a comparable into an assertion gets null instead, or
  a different class's comparable.*** Confirmed on a second series (Mid-Cap: bare
  `VIMSX*`, Admiral VIMAX, Institutional Plus **null**), so it is not one fund.
  Same shape as the shipped 06:1xZ apostrophe fix — an unexplained leftover
  (`plus` / `etf`) makes `resolveHolding` decline the whole row.
  **THE BOUND IS LABELLED, not a measurement:** it cannot say the class phrase
  is the only blocker per row, since `fund-er.js` may be silent for its own
  reasons. Must-see pin caught; cheap exact pre-filter, a superset because the
  cleaner only removes. Members are real funds stating a registered class
  (`… Developed Markets Index Fund Institutional Plus Shares` ×10,
  `… Emerging Markets Stock Index Fund Institutional Plus` ×10,
  `… Real Estate Index Fund ETF Shares` ×4); one is
  `922908371 VANGUARD EXT MKT INDX-INST+`, whose `INST+` the 07:3xZ entry
  already records as **correct as filed**.
  **THE STAGE IS THE POINT:** the refusal lives in `match-sec-tickers.mjs`,
  which `merge-4i` SHARES to write `ftk` — consulted FIRST by `lookupTicker` —
  so a change there can take a symbol away as readily as add one. The safe stage
  is `gen-sec-tickers.mjs`'s `secAsk` candidate list, additive by construction,
  where the apostrophe fix went. Before any ship, a seeded draw must print each
  row's TYPE beside its answer: *a symbol can be right for the fund and wrong
  for the vehicle and no count can see it.*
  **TWO MORE NAMED INSTANCES from the same draw.** Kaleida Health (11,638 ppl)
  publishes `Vanguard Index Institutional Fund` at $97,656,747 / 13.6% of its
  menu with no symbol and 0.1 — **the SEC matcher resolves it `VINIX*` and the
  page does not**, the shipped arm carrying assertions only, so it is the
  owner-gated comparable half. And its `American EuroPacific Growth Fund R6`
  publishes **RERGX with no fee**, a THIRD spelling of the recorded Pvh/Mediacom
  pair. `docs/accuracy-log.md` 2026-10-10 (14:3xZ).
- **AND THE SAME DRAW NAMED A TRUNCATED ISSUER CELL houseCore CANNOT REACH:
  Orlando Health, 55,514 ppl**, publishes `500 Index Fund` · iss
  **`Management Trust Company`** at **0.03 on $230,782,728, 12.3% of its
  menu**, no ticker, and `U.S. Bond Index Fund` under the same cell at 0.06.
  The cell is `Fidelity Management Trust Company` with the **HOUSE WORD
  TRUNCATED AWAY**, so the 10:4xZ reduction has no manager token left to
  reduce — a different mechanism from the custodian-words class it fixed. The
  control is row 7 of the same menu, `Vanguard Windsor II Fund - Admiral Fund`
  under `Fiduciary Trust Company`, resolving VWNAX because the NAME carries the
  house.
  **SIZED AND REFUTED 2026-10-10 18:3xZ — CLOSED, DO NOT REBUILD IT. The queue's
  own prescription ("the store attests the full spelling elsewhere, which is the
  witness a repair needs") is UNSOUND, and it cannot reach its own motivating
  row.** Over all **13,203** distinct issuer cells on published+served rows:
  12,209 are a proper suffix of no longer attested cell, **541 of exactly one**,
  **453 of several** — and `Management Trust Company` is a suffix of **14**, so
  the uniqueness condition correctly refuses Orlando Health itself.
  **And the 541 "unambiguous" cells are dominated by a HARM.** The repair moves
  an answer on 51 rows / 47 plans / 32,426 ppl / $115,600,347, of which
  **nothing -> comparable 12 rows / 11,967 ppl, nothing -> asserted 4 / 818, and
  COMPARABLE -> ASSERTED 35 rows / 17,718 ppl** — **all 35 from two welded cells
  carrying a SHARE CLASS**, `"Class R6 Nomura"` (33) and `"Company Fund R6
  Victory Capital Management Inc."` (2). Prepending those to a clean `Nomura`
  cell manufactures a class the filing never stated: `DEVLX*` -> **DVZRX**,
  `DCCAX*` -> **DCZRX**, `WMGAX*` -> **IGRFX** — the owner-gated
  wrong-share-class defect by a new route, the same shape that killed the 15:2xZ
  ETF half six hours earlier.
  ***THE REUSABLE RULE: AN ATTESTED LONGER STRING IS NOT THEREBY A FULLER
  NAME.*** The witness assumes the issuer column holds firm names at varying
  completeness; it is contaminated by WELDS, and the pin's own candidate list
  proves it with no query — `"Cash 1  Fidelity Management Trust Company"`,
  `"M utual Funds Fidelity Management Trust Company"`, `"Managed income
  portfolio Fidelity Management Trust Company"`, `"Assets certified by Fidelity
  Management Trust Company"`. ***A column whose damage mode is WELDING cannot
  witness its own completions.*** **The surviving 16 honest rows / ~12,800 ppl
  are not worth an arm** (refusing a prefix carrying a `CLASS_MARK` or a
  type-caption word would isolate them — `Prudential Financial` -> `PGIM
  (Prudential Financial)`, `MetWest Funds` -> `TCW Metwest Funds`,
  `TimesSquare` -> `AMG TimesSquare` — but the motivating row stays refused).
  **Needs a witness from OUTSIDE the issuer column**: a registry of firm names,
  i.e. the `fund-facts` shape, because a trustee's name is a FACT that must be
  SOURCED. `docs/accuracy-log.md` 2026-10-10 (18:3xZ).
- **ONE TICKER, TWO FEES — 231 of 1,280 published tickers / 354,753 rows /
  $1.91T**, over all 599,250 rows publishing both a symbol and a fee. The ticker
  comes from a resolver and the fee from a NAME-pattern table, so one fund
  priced under a fuller name gets its own fee and under a bare name a category
  estimate: `FXAIX` 0.015 as `Fidelity 500 Index Fund` vs **0.03** as `500 Index
  Fund`; `FSMDX` 0.025 vs **0.1**; `VBTLX` 0.04 vs **0.1**; `VFIAX` spans 0.02
  to 0.4 (**×20**). **AND A LIVE INSTANCE WITH BOTH POPULATIONS COUNTED, from
  the 16:07 draw: `AMERICAN FUNDS 2055 TARGET R6` (285 rows / 311,651 ppl)
  publishes 0.4 and `American Funds 2055 Target Date Fund R6` (223 rows /
  130,527 ppl) publishes 0.32 — the SAME resolved symbol RFKTX**, the cost
  decided by how much of the name the filer typed. **Adjacent to the gated fee
  pre-emption item but a sharper claim: the page publishes two costs for one
  fund it has already named by symbol.** Direction: where a row resolves to a ticker, the fee belongs to THAT
  fund. **GATED** — hundreds of thousands of fee cells, and a fee is SOURCED,
  never derived.
  **AND THE `FXAIX` EXAMPLE ABOVE IS NO LONGER HYPOTHETICAL — the 09:07 draw of
  2026-10-10 named the pair plan to plan.** Ross Stores (**66,413 ppl**, ratio
  0.985) publishes `Fidelity 500 Index Fund` -> **FXAIX at 0.015**; Ramaco
  Resources (1,197 ppl, ratio **1.000**) publishes `500 Index`
  [iss `Fidelity Investments`] -> **FXAIX at 0.03**. Ramaco's `Mid Cap Index` ->
  **FSMDX at 0.1** is the second confirmation. Both pages are honest about the
  SYMBOL; it is the FEE that disagrees. `docs/accuracy-log.md` 2026-10-10
  (10:2xZ).
- **THE 09:07 DRAW'S EM-DASH ENTRY IS REFUTED BY ITS OWN SIZING, AND WHAT IT
  SURFACED INSTEAD IS SHIPPED — see the cross-reference entry below.** Screened
  on the dash the class is **3,406 rows / 840 plans / 2,905,549 ppl** and is
  dominated by `<FUND> — <SHARE CLASS>`, **correct as filed**: 1,506 rows publish
  a TICKER, including `Vanguard Institutional Index Fund — Plus Shares` -> VINIX
  0.02 and `JPMorgan Large Cap Growth Fund — Class R6` -> JLGMX 0.44. ***A count
  keyed on a character measures the character*** — met on a punctuation mark this
  time. **The two narrowed sub-buckets are NOT shipped and each SPLITS:** a TYPE
  CAPTION left of the dash is 57 rows / 19 plans / 122,284 ppl / $476,272,437 (47
  publishing neither ticker nor fee) and needs THREE remedies, because `Common
  stock — The Branch Group, Inc.` at 75% is EMPLOYER STOCK, `Mutual Funds—TIAA-CREF`
  at 56% names no fund at all, and `Collective trust fund—Putnam Large Cap Growth
  Class R` strips to a real fund; an ENTITY left of the dash reads 229 rows and is
  **CONTAMINATED**, because an insurer/trustee vocabulary matches `company` and
  `management` INSIDE funds' own names (`Fidelity Growth Company Fund – Class K`
  -> FDGRX, correct) — *a count keyed on a vocabulary measures the vocabulary.*
  `docs/accuracy-log.md` 2026-10-10 (11:5xZ).
- **SHIPPED 2026-10-10 11:5xZ — A CROSS-REFERENCE TO ANOTHER PAGE OF THE FILING,
  PUBLISHED INSIDE THE FUND NAME: 24 rows / 5 plans / 203,158 ppl /
  $40,384,714,416 — the largest display defect by DOLLARS on this record.**
  IBM publishes `Expanded Choice - Select Funds (refer to Exhibit A -
  investments)` at **15.5% of its menu / $9,855,559,291** and `Total Stock
  Market Index (refer to Exhibit P - investments)` at 15.4%; Farmers Group
  publishes three `(See Detail)` rows. 32 candidates, 24 names changed,
  **ticker / fee / asterisk / shown type all 0**, 0 cleaned to empty, 3 crawlable
  pages all read; `PARSER_VERSION` stays 203. Canonical in `cleanFiledName`
  (`lib-disclose.mjs`) with the HAND-MAINTAINED app.js twin updated beside it.
  **A STRIP AND NOT A QUALIFICATION:** the parenthetical points at an exhibit the
  reader of this page cannot see, so it is FURNITURE — the family `quoteTrim`
  already strips from a quote — and the name around it is real. *A row that names
  nothing and a row carrying furniture beside its name are two classes.*
  **ANCHORED ON THE REFERRING VERB, never a bare parenthetical** (this record
  discarded a 2,720-row class for keying on "a closing paren with two words
  after it"), with five must-NOT-strip pins.
  **THE PRICED ROW IS CHECKED, NOT ASSUMED:** Farmers' `Farmers Active Stable
  Value Fund (See Detail)` publishes **0.35 on $238,423,816**, a named live
  instance of the owner-gated fabricated stable-value fee, and the fee does not
  move — withdrawing it is the OWNER's call.
  **MY FIRST BASELINE WAS WRONG AND ITS FIGURE WAS RIGHT BY LUCK** — compared
  against the RAW name, which credits every other arm's work to this one, *the
  differential-run lesson skipped the same day it was recorded.* Rebuilt by
  writing the shipped module into `scripts/` with ONE line neutered; figures came
  back identical, so the claim is now earned. Re-measured again after #627 and
  **identical a third time.**
  **PAGE CONTROLS, both directions:** `Metwest Total Return Bond Fund (Class B)`
  sits two rows below a change and is untouched; across all pages **4,949 still
  carry an ordinary parenthetical** and **0 fund names keep a referring one**.
  The 3 pages that still match the pattern are **published QUOTES** (Regeneron's
  `(refer to Note 4)`, a vesting quote, a match formula's `(see Note 9)`) and are
  **correctly untouched: a quote is VERBATIM filing text where a name is a label
  we compose**, so stripping a mid-sentence pointer from a quote would change
  what the filing said. **RESIDUE DIAGNOSED 2026-10-10 12:2xZ — the cause is
  `cleanFiledName`'s last line and the remedy the shape suggests is REFUTED.**
  For all 8 the pointer IS the whole name (± a contract number), so the strip
  empties it and `return /[A-Za-z]{3}/.test(s) ? s : String(name).trim();`
  hands the raw string back — correct behaviour. No shipped predicate reaches
  them (`hasNoFundIdentity`, `isGenericTypeName`, `isLabelOnlyName`,
  `isNamelessFundRow` all false; the page qualifies **0 of 8** against a live
  positive control), so qualifying them is a WIDENING against
  `merge-4i.mjs:1394`. **THEN THE FILING KILLED QUALIFICATION FOR THE LARGEST
  ROW:** IBM's `(refer to Exhibit M - investments)`, **$500,583,748 / 149,818
  ppl**, is one of 19 exhibit pointers of which **18 carry a real fund name**,
  and the filing reads `High Yield and Emerging Markets Bond (refer to Exhibit
  M - investments)` — a description cell WRAPPED across two lines of which we
  kept only the second, so *"names no specific fund" is FALSE and the cut is
  OURS*. **The mechanism is nameable and its control is one row above it:**
  Exhibit I has the identical two-line shape and merges because its
  continuation (`investments)`) is INCOMPLETE, where M's is a SELF-CONTAINED
  parenthetical — ***a wrapped description whose continuation parses as
  complete is taken alone and the real name is lost.*** PARSER change, bump and
  re-parse: owner's call. The other 7 split two ways by the same sibling
  witness: Ewing's five `5PN-050NN (See Attached Statement)` rows (**38.4% of
  its menu**, 1,733 ppl, `iss Merrill Lynch`, 38 named siblings) name a
  CONTRACT by number; Tencent and Vaisala's bare `(See attachment)` sit among
  fully-named Fidelity menus.
  **SIZED AND THE SHAPE IS NOT THE CLASS — 41 published+served rows / 29 plans
  / 356,802 ppl / $1,727,812,828** whose published name is one balanced
  parenthetical and nothing else (must-see: IBM is in it), **2 publishing a
  ticker and 10 a fee**, of which ~22 must be SPARED: **Sentry Insurance's 15
  rows / 7,958 ppl where the parenthetical IS the fund name** and the resolvers
  are right (`(T. Rowe Price Equity Income Fund)` -> **PRFDX at 0.68**,
  `(Vanguard Institutional Index Fund)` at 0.02); names we lost (IBM, and
  **HCSC's `(EAIC)` at $733,228,663 / 19.10% / 40,491 ppl**, the class's
  largest by dollars and unclassifiable without its filing); and real things in
  parentheses (`(EQIX)` is Equinix's TICKER, `(Personal Choice Retirement -
  PCRA)` a real Schwab window, `(formerly, Delaware Small Cap Value Fund)` a
  fund by its former name, `(Loans)` ×2 the loan machinery).
  **QUEUED NOT SHIPPED — the only honestly qualifiable subset is table debris**
  (`(balance forward from previous page)` at **49.12%** of Cades Schutte's
  menu, `(at contract value)` 30.60%, `(FOR THE YEAR ENDED)` 16.46%,
  `(continued)` 13.22%, `(HELD AT YEAR END)` ×2, `(RESERVED)`, `(uncertified)`
  ×2, `(In $ thousands)`, `(corrected in 2024)`, `(average return of 5.50%)`,
  `(cash surrender value)`, `(Non-FBRIC)`) and it is a VOCABULARY arm whose own
  member list holds all three of a row naming nothing, a row whose name we cut
  and a row naming a real fund — ***one label cannot serve those three***, and
  the two largest members by dollars must both be spared. Needs the
  `isLabelOnlyName` precedent (a fourth display-only predicate) or a priced
  `hasNoFundIdentity` widening. ***A shape that produces a clean, striking
  count can still be three classes wearing one costume, and only the member
  list says which.*** `docs/accuracy-log.md` 2026-10-10 (11:5xZ) and (12:2xZ).
- **ORIGINAL ENTRY, kept because it is what was predicted — FOUND BY THE 09:07
  DRAW, UNSIZED — A WELD ON AN EM-DASH.** Ross Stores
  publishes three rows shaped `<CAPTION-OR-ENTITY>—<fund>`: `STABLE RETURN
  FUND—Galliard Stable Return Fund X` (8.4% of its menu / $97,481,952),
  `Putnam Investment Mgmt Co.—Putnam Sm Cap` ($30,790,959, fund half TRUNCATED
  to `Sm Cap`), and `POOLED SEPARATE ACCOUNT—Capital Group EUPAC E Separate A…`
  ($28,951,190, where the leading run is **the TYPE CELL's own label**). All
  three publish no ticker and no fee. The shipped trustee-weld arm is anchored
  on `LEADING_HOUSE` patterns at a SPACE boundary, so a caption on the left of
  an EM-DASH is a different shape — the welded-type-caption and welded-trustee
  families met on a punctuation mark, which is *a fix for one phrasing of a
  class is not a fix for the class* again. **Legibility only on the same page,
  and the resolvers are working underneath it:** eight rows read `Vanguard
  Group-Vgd Trgt Rtmt <vintage> Trust II Fd` — house welded with a HYPHEN, product
  contracted — and every one still resolves its correct asterisked comparable at
  0.08 with `noPublicPrice` set. `docs/accuracy-log.md` 2026-10-10 (10:2xZ).
- **SHIPPED 2026-10-11 19:5xZ — `sec-tickers.js` NOW HAS A STALENESS GATE, AND IT
  IS A FINGERPRINT OF OUR CODE RATHER THAN THE `--check` THAT COULD NEVER HAVE
  BEEN ONE.** `scripts/sec-tickers-stamp-test.mjs` runs in `site-test` in **0.3
  s** and fails BY NAME when the stamp the asset carries
  (`const SEC_TICKERS_CODE = "sha256:…"`, written by the generator from
  `scripts/lib-sec-fingerprint.mjs`) does not match the committed code. **The
  ship moves ZERO keys, measured as a DIFFERENTIAL rather than asserted:** two
  regenerations from one store varying only the generator read **ADDED 0 /
  REMOVED 0 / CHANGED 0**, the only textual change in the asset being the stamp,
  and the PRE-EDIT generator reproduced the committed table **byte-for-byte** —
  which is also the control that the generator is deterministic. So no published
  cell moves and **no coverage-line key can move**; `tkExact` reads this table
  and its key map is byte-identical. `PARSER_VERSION` stays 203.
  **WHY `--check` WAS DISQUALIFIED BY CONSTRUCTION, not by cost:** it compared
  asset BYTES, and the header interpolates `sec-funds.json`'s ROW COUNT plus
  **six figures derived from the lineup store**, so a one-row SEC refresh or one
  more filing flipped it to STALE with no defect present. ***A check that
  conflates three independent inputs cannot say which one moved.*** It is
  rewritten into the REPORT this item wanted — ADDED / REMOVED / CHANGED keys
  with ADDED priced in rows / acks / ppl / $ and a seeded draw — failing only on
  a moved key map or a moved stamp, with header drift reported and explicitly
  not a failure. Controlled against a perturbed asset: **ADDED 1 -> 2 rows / 2
  acks / 485 ppl / $534,737, CHANGED 1 named old -> new, exit 1.** Still wired
  into no workflow: a regen is **20 minutes** (1,204 s and 1,175 s measured, not
  the ~25 this entry used to say).
  **THE SURFACE IS apppath's OWN SLICE, NOT app.js.** The prologue is 2,909 of
  app.js's 5,348 lines, so hashing the file would redden on a template or a
  formatter edit, and hand-listing the resolver's line ranges would be an EIGHTH
  transcription of a shipped expression. `composeSource` was split out of
  `buildRenderer` for this and is behaviour-preserving over **60,000 real rows /
  26,056 reaching the chain / 0 cells differing**, with a positive control.
  Measured noise over the 70 commits 2026-10-10 11:15 -> 2026-10-11 19:18: the
  fingerprint **holds on 57** (every data and docs commit), moves on exactly the
  **12** name/resolver ships, of which 8 would have gone red. **A GATE, NOT A
  CLOCK, and that is the decision:** the 66 drift rows were attributable to OUR
  CODE, so the trigger is the change that makes the regen necessary, and that
  regen absorbs registry and store drift for free. No periodic job was built,
  deliberately.
  **THE STEP RUNS LAST IN `site-test` ON PURPOSE** — its remedy is a 20-minute
  regen and its subject is a DATA asset, not a broken page, so placing it first
  would leave the smoke and map tests unrun behind a stale table, which is this
  file's own *a red gate early in a job is not one failure, it is a job that
  stopped*.
  **TWO FINDINGS: `lib-disclose.mjs` CANNOT STALE THE TABLE — this file's
  five-file list is REFUTED.** Neither the generator nor `apppath` imports it;
  the generator reads **app.js's own GENERATED TWIN** of those suppressors,
  which is inside the slice, so a `cleanFiledName` change stales the table
  exactly when the slice moves. Hashing it would redden on its arms that gate
  `er` alone. The absence is a labelled invariant with its reason.
  **AND THE SAME SHAPE WAS LIVE A SECOND TIME:** `scripts/lib-af-abbrev.mjs`
  and `scripts/af-abbrev-test.mjs` were ABSENT from `site-test`'s own `paths`
  filter, so the Capital Group arm had a step in that job and **its source could
  not start the job** — a change to it ran no test of its own unless an
  unrelated path moved in the same push. Both are in the filter now, with
  `lib-ledger.mjs`, `lib-schema.mjs` and the two new files. ***A gate the file
  it guards cannot trigger is indistinguishable from no gate, and the `paths`
  list is a second place that can make one.***
  **NAMED RESIDUE:** store and registry drift is invisible to this gate by
  construction — one day of `data/lineups` movement introduced **160 new
  distinct (issuer, nameRaw) spellings** (and retired 243) against a table
  resolving 12,337 of 553,274 (2.23%), so **~3-4 keys a day** sit unwritten
  until the next regen; 11 of the last 8 days' 62 data commits touched
  `data/lineups`, so it is bursty rather than steady. `--check` is the report
  for it and wants a caller. And **a moved fingerprint does not prove a key
  would move** — 2 of the 8 historical reds would clear with a 0/0/0 regen,
  which is the price of being exact about code rather than guessing about keys.
  `docs/accuracy-log.md` 2026-10-11 (19:5xZ).
- Double render: one holding published TWICE at an identical value under two
  spellings where BOTH rows resolve to the same ticker — 1,217 groups / 2,434
  rows / 515 entries / $943,251,783. 85 `lineup-overshoot` menus carry one and
  43 drop below the 1.15 threshold when it is removed (one goes 1.477 → 1.000).
  Blocker: removing a row LOWERS its region's score, and v194 found that a
  junk-removal version can LOSE a region contest it previously won; typing the
  row instead leaves the dollars double-counted, which is the whole defect.
- Retired brands, both coverage not false claims: **Oppenheimer** 1,845 rows /
  2,157,642 ppl (1,844 publish no ticker; dropping the brand token resolves only
  5 of 349 names, so the cause is UPSTREAM of the brand) and **Spartan**
  (Fidelity's pre-2016 index brand) 835 rows / 2,541,569 ppl, one ticker and 365
  fees. A rename is a FACT that must be SOURCED, never inferred.
- **SHIPPED 2026-10-02 18:2xZ — the bank-deposit fee gate was one WORDING
  short: 90 rows / 90 plans / 81,444 ppl / $179,762,762 stop publishing a
  fabricated expense ratio** (75 at 0.2, 10 at 0.26, 4 at 0.35, 1 at 0.45),
  the queue's own 61 / 50,024 / $123,676,563 reproduced to the dollar and
  included. The rule takes the filing's NOUN (`\bdep(?:os|so)its?\b`, which
  subsumes both arms it replaced), `savings account`, `bank savings` /
  `money market savings` adjacent, and `money market account` **AND** a bank
  word as the only conjunction — and it reads the string the page PRINTS
  (`issuer · name`), because 36 of the 61 carried the program in the ISSUER
  cell. **Refused by whole-store measurement:** `sweep` and `fdic` reach 0 fee
  rows each; bare `money market account` reaches 189 fee rows / 486,616 ppl of
  REAL vehicles (41 are `CREF Money Market Account`, 197,268 readers). FEE
  ONLY, measured: 0 fees gained/changed, 0 tickers, 0 asterisks, 0 types, 0
  names, **0 crawlable pages**. **The flag moves on 714 rows and the FEE on
  90** — the other 624 were already suppressed. **RESIDUE, a different class:
  112 rows / 135,146 ppl** where a bank word sits beside a bare `money market`
  (`TD BANK INSTITUTIONAL MONEY MARKET`) — unsplittable by name, since the
  same shape holds `Schwab Government Money Fund` and `American Funds U.S.
  Government Money Market Fund`. Needs a registry witness, not a wider
  vocabulary. Still the reason this is not a `bank` rule: 1,585 rows carry
  `bank` inside a TRUSTEE's name. `docs/accuracy-log.md` 2026-10-02 (18:2xZ).
- **FOUND BY THE 09:1xZ DRAW — A COMPARABLE OF THE WRONG ASSET CLASS, and the
  resolver proves it knows better. UNSIZED, honestly so.** Intel (80,916 ppl)
  publishes `BlackRock 2500 Index Fund F` at $940,955,432 with a comparable of
  **WFSPX**, an S&P 500 fund, where a "2500 Index" fund is a completion /
  extended-market fund. `BlackRock Russell 2500 Index Fund` — the SAME product
  with the word `Russell` present — resolves to **SMMD** at `er` 0.15, the right
  asset class. So the 2500 arm is keyed on `Russell` and a filed name omitting
  it falls through to a generic equity-index comparable. **It is a labelled
  approximation (`star`/asterisk), not a false identification**, which is the
  smaller harm — but a comparable is still a published number and this one is
  the wrong asset class. Size the arm before touching it: the general shape is
  *a filed index name whose index is identifiable but whose matcher arm needs a
  token the filer omitted*, and the measurement must separate ASSERTED from
  comparable (`r.star`) or it counts the design as the defect.
- The bare HOUSE name as a holding: 5,752 rows / 4,585 plans / 8,370,934 ppl.
  93 rows at ≥30% of a menu. PARSER-side: replacing the identity column's own
  text is a claim, not a repair.
  **LARGEST INSTANCE BY READERS, NAMED BY THE 2026-10-12 01:08 DRAW: Walmart
  Inc., 1,996,659 ppl**, publishes `Fiera Asset Management USA` — the FIRM and
  no product — at **$1,773,620,398 / 3.2% of its menu**, with an EMPTY issuer
  cell, typed `Collective trust`, `noPublicPrice` holding so no ticker and no
  fee. **The menu is otherwise healthy and that is what makes the row
  convictable**: ratio 0.952, and its 41 sibling rows name a product every time
  (`Russell 1000 Index Non-Lendable Fund` at 28.1% / $15.8B, `GQG Partners
  International Equity CIT`, `Altrinsic International Equity Collective`), with
  the firm correctly in the ISSUER cell on 20 of them (`BlackRock Institutional
  Trust Comp…`, `Reliance Trust Company`, `Great Gray Trust Company`). *So the
  parse can read this filing's two columns and on this row it kept the wrong
  one* — which is a stronger claim than the class's own framing, and still
  PARSER-side. Also in that menu and correct: `Managed account holdings (492
  positions)` and `Walmart Inc. Equity Securities` -> WMT via `stockRow`.
- **A SUMMARY TABLE'S SMALL VALUE WELDED INTO ITS OWN NAME, THE ROW THEN TAKING
  THE *NEXT* SECTION'S TOTAL — PARSER-SIDE, DIAGNOSED 2026-10-12 05:3xZ FROM THE
  FILING, UNSIZED ACROSS THE STORE, OWNER'S CALL.** Hartford Fire Insurance
  (31,128 ppl, ack `20251013155458NAL0000790179001`, ratio **1.03**) publishes
  `Clearing Account 92` at **$4,383,081,000 / 59.42%** and `Master Expense
  Account 4` at **$961,793,000 / 13.04%**. The filing's `($ In Thousands)`
  category summary reads `Clearing Account 92` / `Collective Investment Trusts
  4,383,081` / … / `Master Expense Account 4` / `Mutual Funds 961,793`, and the
  detail pages name the real holdings (`STATE STREET BANK AND TRUST ** $ 92`,
  `*HARTFORD MASTER EXPENSE FUND ** $ 4`). ***Where a summary row's value is
  small enough to sit inline with its name, the parser consumes it as a name
  token and pairs the name with the FOLLOWING row's value*** — so **$5,344,874,000,
  74.5% of that page's own $7.17B, is on the wrong names and the two LARGEST
  real sections (`Collective Investment Trusts`, `Mutual Funds`) are absent from
  the published menu entirely.**
  ***NOTHING CAN CATCH IT TODAY BECAUSE A MIS-PAIRING CONSERVES THE SUM:*** every
  dollar is present, the ratio reads 1.03, `lineup-overshoot` cannot fire and no
  coverage key can move — the recorded *a ratio is only as meaningful as its
  denominator*, with the ratio coming out PERFECT rather than meaningless. The
  defect is also **selected for by SMALLNESS and publishes the LARGEST figures on
  the page**, which is why it reads as plausible. **The cheap witness is ABSENCE:
  a summary's named section missing from the parsed menu while its arithmetic
  still closes** — nothing looks for that.
  **Needs a `PARSER_VERSION` bump and a full re-parse, and must be SIZED by SHAPE
  first** (an inline value in a two-column summary), because the recorded
  summary-candidate scoring bonus steers the parser TOWARD exactly this
  construction. `docs/accuracy-log.md` 2026-10-12 (05:3xZ).
- A CATEGORY TABLE published as a fund menu (Bayer $4.87B in one row, Paramount
  59.5% of its plan across two). **ATTEMPTED AND REVERTED 2026-10-01** — the
  rule is v74's own split and the gate it needs does not exist. Three pieces,
  not one version: a firm-vs-product discriminator (neither `isHouseName` nor
  `identityIsProductName` answers it), a double-render-safe split, and a name
  swap whose effect on REGION SELECTION must be measured first.
- **THE RECORDKEEPER IS WRONG, NOT BLANK — SPLIT 2026-10-02, and the splitting
  is the whole value of the measurement.** 58,194 full-form plans carry an
  item-2 row the filing itself codes **15 or 64 (Recordkeeping)**, and the
  published name agrees on 56,004. **Do not carry 2,322 / 2,734,971 or
  2,190 / 2,070,795 forward** — both are loose screens, the first containing my
  own tokenizer's false positives at the top of its own frequency table
  (`Slavic401k` ~> `SLAVIC INTEGRATED ADMINISTRATION` carrying Justworks
  163,323, `NWPS` ~> `NORTHWEST PLAN SERVICES` carrying Exelon 26,632 — the
  SAME FIRM both times). Graded by the filing's own code on the row **we**
  publish, which is the strongest evidence available and is already in our data:

  | | plans | ppl | |
  |---|---|---|---|
  | **auditor or legal** | **39** | **49,793** | unarguable: an accountant is never a recordkeeper. AstraZeneca 27,192 is 55% of it |
  | another profession coded | 1,805 | 1,789,790 | investment management 641, custodial 463, consulting 392, investment advisory 158 |
  | no code filed on it | 344 | 207,726 | the filer left item 2's code cell empty |
  | published from no item-2 row | 57 | 81,615 | another source entirely |

  **AND MY OWN ACRONYM AND FAMILY BUCKETS ARE NAMED RATHER THAN COUNTED IN:**
  127 plans / 133,116 ppl are my acronym test failing (it takes one letter per
  word, and `NWPS` takes two from `NorthWest`), 11 / 127,572 are the same
  corporate family under another brand (`Strategic Advisors` IS Fidelity's
  advisory arm — a disclosure defect, not a different firm), and **974 plans /
  663,426 ppl are a brokerage PLATFORM published where the filing codes its
  TPA**, which is a judgment about bundled service rather than an error and must
  not be counted with one. **THREE OF THE 39 LOOK LIKE THE FILER MIS-CODED
  RATHER THAN US** (`Schwab`, `Ascensus` and `Milliman` carrying code 10), so
  the code is the FILER's claim and not ours — the unarguable core is ~36.
  **THE FIX NEEDS NO NEW SOURCE:** prefer a row coded 15 or 64, then the line-1b
  platform or the Schedule A carrier, then top-fee, and NEVER publish a provider
  coded 10 or 29. Pipeline change, needs a prep run, and it moves up to ~2,200
  published provider names, so it is the owner's call.
  **A blank is honest; a name reads as knowledge.**
- **SHIPPED 2026-10-02 21:2xZ (#553) — THE FIFTH VARIANT WORKS, AND THE GUARD IS
  WHY: 31 plans / 411,449 ppl, 0 blanked, PSEG among them.** A row the filer
  coded **64** whose name carries a recordkeeper brand takes the published name
  **only where the incumbent has no claim** (no brand, no "recordkeep", not
  coded 15 or 64). **Without that guard it moves 1,534 plans / 2,052,319 ppl and
  does TIAA → Fidelity at Cornell, Brown, Northwestern and Dana-Farber** — *a
  brand witness stops the CONSULTANT, not the coin toss.* Every one of the 31
  replaces an auditor, consultant, advisor, asset manager or broker
  (`STRATEGIC ADVISORS` ×11 is Fidelity's advisory arm where its recordkeeping
  arm belongs). **`RK_BRANDS` alone reaches 0 of 31 — the rule is general in FORM
  with one live house**, the Fidelity abbreviation. `RK_ALIASES` is kept OUT of
  `RK_BRANDS` because that list confers the 2e15 platform tier that outranks a
  coded-15 row (the VALIC hazard), and also fixes a display inconsistency on
  **121 plans / 2,020,774 ppl** showing `Fid Inv Inst Ops Co` where the same firm
  reads "Fidelity" elsewhere. `docs/accuracy-log.md` 2026-10-02 (21:2xZ).
- **THE FOUR EARLIER VARIANTS REMAIN REFUTED — do not retry any of them.**
  (1) **Reading it out of the NOTES**: 30 filings drawn RANDOMLY from the
  5,722-plan suspect pool — 29 mention "recordkeep", **2 state it unambiguously
  (6.7%), and BOTH already agree with what we publish**, so the correction yield
  is **0 of 30** against a full re-parse. One of the two would have CORRUPTED
  **Target (495,482 ppl)**: the backward capture crossed a SENTENCE BOUNDARY and
  read `"State Street Bank and Trust Company. Alight"` where the answer is
  `Alight Solutions, LLC`, which we already publish. ***A regex that captures
  backwards must be bounded by the sentence, not by the character class.***
  (2) **Counting code 64 as recordkeeping**: **2,395 plans / 2,410,330 ppl**
  change and the changes are WRONG — Notre Dame `FID INV INST OPS CO` →
  **`AON INVESTMENTS`** (a consultant), Cornell/Brown/Northwestern/Dana-Farber
  all `TIAA` → `Fidelity` (a coin toss in a 403(b) using both). **Code 64 sits
  on consultants billing pass-through recordkeeping fees.**
  (3) **Vetoing a row coded 10/29**: 336 plans / 586,780 ppl, **199 going BLANK
  — and all 199 read, they are overwhelmingly `VALIC RETIREMENT SERVICES`**, a
  real 403(b) recordkeeper filers routinely code 10 (Thomas Jefferson 29,087,
  Lehigh Valley 27,887, Moses Cone 15,799 …). It would delete the CORRECT name
  for ~200,000 participants. VALIC is a FOURTH filer mis-coding beside the
  recorded Schwab/Ascensus/Milliman, and much the largest.
  (4) **Veto but never blank**: the removal is sound and the promotion is not —
  `SMITH & HOWARD PC → CAPTRUST`, `KCOE ISOM → MORGAN STANLEY`,
  `CARON BLETZER → NYLINK INSURANCE AGENCY`. *Swapping a known-wrong name for an
  unverified one is not an improvement.*
  **THE STRUCTURAL REASON, derivable from the shipped expression in one line and
  worth more than the four measurements:** `score = plat*2e15 + isRk*1e15 +
  comp` and `comp` maxes near 1e8, **so a row coded 15 ALREADY outranks an
  uncoded auditor** — the auditor can only win where NO row is coded 15, so a
  veto can only ever promote another UNCODED row and can never find a credible
  replacement. ***Read the shipped scoring before designing a change to it.***
  **WHAT WOULD ACTUALLY SETTLE IT, and it is cheap:** the evidence is **Schedule
  C ITEM 1** (who the filer named as the eligible-indirect-comp discloser).
  `build-data` reads it; the fee shards store **only item 2**, so no store-side
  measurement can see it and the DOL extracts are unreachable from the sandbox.
  **One prep-run change — store the item-1 name beside the item-2 rows — makes
  the whole class measurable.** No parser bump, no re-parse.
  **THE BLOCKER IS GONE — #550 SHIPPED `i1` (42,385 acks, 1,134 with no item-2
  row) AND #551 ADDS THE TRUSTS.** `build-data` stores the Schedule C Part I
  line 1(b) discloser names on the fee shard as `i1`, and the shard assembly now
  iterates master trusts too (`mt: 1`) because MTIA acks had **0 of 508**
  entries while `scanSchC` already scanned every one. Both publish nothing: the
  selection at `build-data.mjs:1144` is untouched and no renderer reads either
  field.
  **AND ALL FOUR REFUTATIONS ABOVE WERE SCOPED TOO NARROWLY — corrected
  19:4xZ, each still standing on its own evidence.** They replayed **plan-ack
  item-2 rows**, so they were blind to the **138 plans / 2,648,558 ppl** whose
  published name comes from the MASTER TRUST's Schedule C via the `p.mtiaAck`
  arm — **including PSEG, the motivating case.** *A measurement that cannot see
  its own motivating example has not been scoped.* Sixth instance on this record
  of a plan-keyed count being blind to a trust. Read largest-first that fallback
  is mostly RIGHT (Target→Alight, HCA→Conduent, Boeing→Fidelity,
  Lockheed→T. Rowe Price), so the class is not wrong names but **unexaminable
  evidence**, with PSEG a case where it looks wrong.
  **PRE-REGISTERED for #550:** the new `Ingest gate` step passes (schc-item1
  10/10, schd-name 10/10); PSEG's acks `…674275001` (shard 25) and
  `…060242001` (shard 57) gain an entry carrying `i1`; and **the published
  recordkeeper moves on 0 plans**, which is the safety claim — if `rk` coverage
  moves at all, the selection was not as independent as the test asserts.
  No `PARSER_VERSION` bump, so confident/HIGH/warn and the rest of the coverage
  line must be unchanged.
  **AND `schd-name-test.mjs` HAD NEVER RUN IN CI** — written during the Schedule
  D work and wired into no workflow, so an ingest regression could only have
  been found by reading the data afterwards. Both ingest tests now run in prep
  before the download, on crafted fixtures with no network.
  **SAFE AND SEPARABLE, AND ITS "CHANGES 0" IS UNVERIFIED:** adding VALIC to
  `RK_BRANDS` would protect ~200,000 participants from any future veto — but a
  platform brand scores **2e15**, ABOVE the 1e15 a coded-15 row gets, so it
  could OUTRANK a correctly-coded recordkeeper on a plan that has both. Measure
  before shipping it; the claim that it changes nothing was read off the 199
  blanks alone. **PSEG is the motivating case and is unarguable**: its filing says
  *"Fidelity Investments is the recordkeeper"*, it files NO item-2 rows (a
  1,274-plan bucket), and we publish `Invesco Advisors, Inc` — a string that
  appears NOWHERE in the filing, whose only Invesco mentions are holdings
  footnotes naming the manager of one investment.
  `docs/accuracy-log.md` 2026-10-02 (19:3xZ).
- Recordkeeper BLANK where Schedule A names a carrier — `build-data` resolves
  `INS_CARRIER_NAME` and never reads it, and drops a Schedule A with 0
  commissions and 0 fees before it could be used. **UNSIZED and honestly so:**
  the EFAST2 extracts come from the DOL site, unreachable from this sandbox, so
  it is one line in the next prep run. Also: the page says *"No recordkeeping
  provider identified in this filing's Schedule C"* for plans that attached no
  Schedule C at all.
- **`fb-vanished` — WORKED 2026-10-04 15:3xZ. The diagnosis was right, the
  prescription was IMPOSSIBLE, and the real gap was elsewhere and is now
  shipped.** Replayed across the 2026-09-30 refresh: of the **22 plans that
  actually stopped being served, 22 had their ack change and 0 did not**, so the
  check is blind to ALL of the class rather than part of it. **But re-keying it
  to EIN|PN cannot be done in `fetch-4i`:** a stored lineup entry carries no
  plan key and the superseded ack is already gone from the current `plans-all`,
  so the join exists only where TWO stores are in hand — which is
  `mirror-gate`, where the plan-keyed check ALREADY lives and already catches
  all 22 (7,830 ack losses → 7,585 superseded / 171 wind-down / 82 short-form /
  1 gone / 22 real, 16,996 ppl, reproduced to the digit). What `fb-vanished`
  leaves is a DIAGNOSTIC gap — which plans, not why. **SEVENTH queue entry
  already covered by a different instrument**, and the first whose own
  prescription was impossible rather than redundant.
  **DO NOT CARRY 104 plans / 30,897 ppl** — it matches nothing in the replay,
  and the companion "171 / 149,049 wind-downs" has the right COUNT with a
  participant total the replay does not produce.
  **SHIPPED from it: `MIRROR_GATE_BRANCH_REF` + `scripts/mirror-gate-test.mjs`.**
  This file has been claiming `MIRROR_GATE_MAIN_REF` "replays any pair on
  demand" and it did not — the main side came from `git show`, the BRANCH side
  from `readFileSync`, so it replayed any main ref against the LOCAL TREE. That
  mattered because **the plan-keyed path does nothing on a quiet pair** (+0/-0
  and four zeroes every cycle) and *a check that prints 0 on a quiet store has
  not been tested*; its 356x narrowing had only ever been exercised by a live
  refresh. Now both sides take a ref, **replay exits 2 and never 0** so
  `mirror.sh` can never read one as a pass, and the test asserts all seven
  figures plus a QUIET-pair control that must read 0 — without which the suite
  would pass against a gate whose plan-keyed code had been deleted. Normal-mode
  output is **byte-identical to origin/main's copy**, diffed not eyeballed.
  **Not in CI on purpose:** only `fund-facts.yml` sets `fetch-depth: 0`, so the
  other workflows clone shallow, could not reach `7f553567`, and the test would
  SKIP (exit 99) every run — a red gate is worse than no gate. Runs on demand;
  a commit changing the classification cites it.
  `docs/accuracy-log.md` 2026-10-04 (15:3xZ).
- **SHIPPED 2026-10-03 06:3xZ — A PUBLISHED NAME WITH NO FUND IN IT: 486 rows /
  325 plans / 1,131,917 ppl / $5,934,254,604 now qualified** "the filing names
  no specific fund". Behavioral Connections `Portfolio` at 96.0% of its menu,
  Hui Manufacturing `Fund` at 80.8%, Avi Systems `shares` at 69.4% of a $304M
  menu, Eldercare of Minnesota `E.I.N. 20-` at 87.6%.
  **THE DIAGNOSIS IS THE REUSABLE PART:** `isGenericTypeName` is a CLOSED
  vocabulary of Schedule H TYPE LABELS, so it reaches `Collective investment
  trusts` and is blind to a FRAGMENT — and widening it is refused by its own
  comment because the parser's region selection and `audit-dominant-row` read
  it (widening once made 3M's note confident and moved Lam Research by $453M).
  `hasNoFundIdentity` is therefore DISPLAY-ONLY, composed into the injected
  name test at the two render call sites. **DO NOT CARRY 929 rows / 2,340,373
  ppl** — that screen imposed neither of the shipped call site's gates: 343 rows
  / 820,836 ppl carry an ISSUER and are deliberately untouched, 103 / 565,787
  were already qualified. 24 crawlable pages changed. `docs/accuracy-log.md`
  2026-10-03 (06:3xZ).
- **STILL OPEN from it, and owner-gated by overlap:** the Schedule H CAPTION
  sub-family — **Cisco Systems `Collective Trusts(1) at NAV` at 77.9% of its
  menu, $25,144,872,000, 70,957 ppl**, the largest instance of the
  category-table class. It carries an issuer or is otherwise outside the 486, so
  the shipped guard does not reach it, and the category-table item above is the
  owner's call.
- **SHIPPED 2026-10-03 14:3xZ — ONE OF TWO FOOTNOTE MARKERS READS AS A SHARE
  CLASS: 2 rows / 62,366 ppl / $496,636,334.** Procter & Gamble (42,915 ppl,
  $364,753,511, 6.7% of its menu) files `… Russell 2000 Index SMA(2)(4)` and
  published `… SMA(2)`; Santander (19,451 ppl, 10.3%) files `… Common Class
  Q(2)(3)` and published `… Class Q(2)`, which is indistinguishable from a
  designation. The trailing-marker arm is now GREEDY in `lib-disclose` and its
  app.js twin. 2 crawlable pages changed; ticker/fee/asterisk/type/flags
  unchanged on both rows. *One of two markers is worse than none or both.*
- **AND THE NON-IDEMPOTENCE ITEM IS NOW SPLIT FOUR WAYS — re-measured at 156
  rows / 40 plans / 102,608 ppl, and its single queued line asked for two arms
  to be made greedy where one is worth 61% of the people and the other is worth
  one plan.** What remains, none of it shipped:
  **(a) ending in the type label `Registered Investment Company` — THE REFUSAL
  NOW HAS A PRICE, AND MY MOTIVATING HYPOTHESIS FOR LIFTING IT IS REFUTED
  (2026-10-04 12:2xZ).** Re-measured, the whole non-idempotent population is
  **138 rows**, not the 156 recorded here; priced through the page's own
  renderer, a second pass **gains 0 tickers and 0 fees**, loses **1** fee
  (`Admiral(TM) Shares Account Nationwide Trust Company, FSB Vanguard Target
  Reti` → the truncated `Vanguard Target Reti`, 3,969 ppl), and leaves 137 rows
  / 30,946 ppl / $597,413,555 of NAME-ONLY change. **I reached this class from
  the other direction** — Colsa files `… Registered Investment Company – Mutual
  Fund`, two STACKED type labels, and single-pass `TYPE_SUFFIX` removes only the
  outer one, so `Columbia Seligman Tech&Info Inst Registered Investment Company`
  survives — and assumed the residual label was costing the row its ticker.
  **It is not: that row resolves to nothing under BOTH spellings.** So the loop
  buys legibility alone and costs one fee, and the recorded refusal stands on
  measured grounds rather than on the `Equity Income Separate Account` worry;
  **(b) 58 rows / 18,750 ppl where a second pass is NOT a suffix strip** —
  **ITS DOMINANT ARM SHIPPED 2026-10-03 15:3xZ and the "different reason for
  each" framing was WRONG.** Reading all 58 found ONE mechanism behind the bulk
  of them, an ORDERING defect: the trailing-bar arm at `lib-disclose.mjs:690` is
  anchored at end-of-string and runs 436 lines before `TYPE_SUFFIX`, so a bar
  with the TYPE column's own label behind it is never reached. Asking the
  PUBLISHED question instead of the idempotence one sized it at **122 rows / 72
  plans / 44,651 ppl / $155,471,281, name-only — 0 tickers, 0 fees, 0 types, 0
  flags, 0 rows crossing the `ID_ONLY` drop**, 1 crawlable page.
  **CORRECTED 16:0xZ, AFTER THE FIRST VERSION SHIPPED A WRONG FUND:** the arm
  first accepted `\|+`, and a DOUBLED bar is the Roman numeral **II**, not a
  column rule — Lacroix's `… Vanguard Windsor || Fund` published `Vanguard
  Windsor Fund` (VWNDX) where the filing says Windsor **II** (VWNFX), *a
  different fund*. Our own store witnesses the discriminator: `… Co. | Vanguard
  Windsor II` has ONE bar as the real rule and spells the numeral. 4 doubled-bar
  rows are now left exactly as filed, still showing a bar — *a visible artifact
  warns the reader; a wrong fund name reads as knowledge.*
  **Do NOT retry the discriminator I proposed first**: requiring the word
  `Class` before the bar would have withdrawn **1,444 correct** bare-`I` classes
  (`THE VANGUARD TARGET RETIRE 2045 TRUST I` is a genuine CIT series name).
  STILL OPEN from (b): the head-duplication rows (`Master Trust Master Trust
  Balances…`, `b b b *`, `SSS SSS SSS SS`), which a second pass does NOT fix —
  one more repetition leaves junk, so the frame is full de-duplication, not
  idempotence — and `MUTUAL FUND - FIXED INCOME` → `FIXED INCOME`, where the
  second pass is **WORSE** and the loop must never run;
  **(c) 17 rows / 2,870 ppl** of `; N shares`, ALL IN ONE PLAN;
  **(d) ~19 rows** of stray glyphs `+`, `©`, `‘`, `®` and OCR debris
  (`NIA`, `te`, `iad`).
  **DO NOT CARRY the queue's old better/erosion split** — it summed per ROW
  against a per-PLAN total. **And prefer the PUBLISHED question to the
  idempotence one:** "does the name a reader sees still end in a marker" has a
  flat answer (3 rows store-wide, one already qualified by `hasNoFundIdentity`)
  where idempotence is a proxy that mixes four causes.
  `docs/accuracy-log.md` 2026-10-03 (14:3xZ).
- **THE TRUNCATED-NAME CLASS — REWRITTEN 05:2xZ, AND MY 04:3xZ MECHANISM WAS
  WRONG.** That entry read "190 rows / 115 plans / 323,680 ppl /
  $4,981,039,061 … a `Common / Collective` column heading bleeding into the
  description column", **asserted from two examples.** Fingerprinting the
  ENDINGS of all 1,526 raw-name rows that end on a joiner refutes it: the
  `Common /` shape is **10 rows**, and the dominant endings are a trailing dash
  on an otherwise COMPLETE name (143 + 116 + …) and a **contract-number
  prefix** — Travelers' `…Prudential Insurance Company of America, GA-` and
  `…Voya Retirement Insurance and Annuity Company, MCA-`, where `GA-`/`MCA-`
  are group-annuity prefixes whose number is simply absent (86 rows).
  ***A MECHANISM INFERRED FROM TWO CASES IS A GUESS WITH A CITATION.*** Note
  also that the 190 was measured on CLEANED names and the fingerprint on RAW
  ones — **not the same set**, which is a second reason the mechanism could not
  be read off that count. The 10 `Common /` rows are real (Spire, Envista,
  Michelin ×2, Toledo Clinic, KTGY, ePromos, ESG Architecture) and small.
  `*` and `+` are party-in-interest markers and must NOT count as joiners —
  including them counted Darden's complete `Principal Fixed Income Guaranteed
  Option*+`.
- **SHIPPED 2026-10-04 12:3xZ — A SENTENCE IS NOT A NAME: 7 reader-facing rows
  / 157,807 ppl / $9,489,072,912, one fabricated fee withdrawn, 3 crawlable
  pages.** American Airlines (132,820 ppl) stops publishing `Separately managed
  account which includes: Corporate Common Stocks, Registered Investment` —
  **$9,448,603,045, 38.2% of its whole $24.76B menu** — as a named holding
  typed `Collective trust`; Indeed, Inc. (10,050 ppl) stops publishing
  `consisting of Cash, Money Market and` typed `Mutual fund` **and priced at a
  fabricated 0.2%**; Lerner Corporation stops publishing the attachment's own
  FOOTER at 2.1% of its menu.
  **THIS ENTRY USED TO SAY "2 rows / 288,416 ppl, and the honest size is two",
  with an explicit refusal to build a predicate. The refusal was right about its
  own evidence and wrong about the class.** The screen that sized it keyed on a
  VOCABULARY (`\bis\b`) and matched **`IS`, Institutional Shares**, reading
  3,328 rows whose largest members are correct abbreviated names (Cigna's
  `BLACKROCK SP 500 IDX (IS)`, $3.4B / 91,385 readers; Mayo's $1.6B). With 3,328
  false positives in front of it only two real members could be dug out by hand.
  **DO NOT CARRY 3,328 rows / 6,382,769 ppl.**
  **THE INSTRUMENT IS GRAMMATICAL RATHER THAN LEXICAL, and that is the part to
  reuse:** a FINITE VERB followed by a FUNCTION WORD is a *predicate*, which is
  what makes a string a sentence ABOUT a holding rather than a name FOR one. A
  share class is never followed by `included`/`of`/`a`/`the`, so the
  abbreviation cannot match — all three of those rows are pinned as must-KEEP
  cases where the following function word is the ONLY protection. 53 of
  1,724,192 published rows match and **all 53 were read**; there is no
  false-positive population to trade against, which is why this ships where the
  vocabulary version could not.
  **THE STORED FLAG MOVES ON 53 ROWS AND THE READER SEES 7 — DO NOT CARRY 53
  rows / 484,457 ppl as a reader-facing figure (wrong by 3.1x).** `namelessRow`
  flips on all 53, but **46 already publish `Participant loans — not a menu
  choice`** from an arm AHEAD of the nameless label in the same type chain, so
  Kaiser's two rows (288,416 ppl between them) see no change at all.
  **The claim is deliberately the WEAKER one:** ~40 of the 53 are loan-repayment
  NOTES, often checkbox answers (`Repayments are Included Yes`, `repayments are
  included : X`, Desotec's `Repyaments are Included: o $17,160`), and whether the
  dollars beside them ARE the loans is not stated — so "names no specific fund"
  is published rather than "Participant loans". `docs/accuracy-log.md`
  2026-10-04 (12:3xZ).
- **DISCARDED, and recorded so it is not re-derived: the "welded name" count of
  2,720 rows / 5,565,186 ppl / $45.2B.** The predicate was "a closing paren with
  two words after it", which is the shape of every ordinary parenthetical —
  Walmart's `The Collective LSV International (ACWI EX US) Value Eq` and
  `PIMCO International Bond Fund (U.S. Dollar-Hedged) Ins` are CORRECT. The real
  welded case exists (Spire's `BlackRock Money Market Fund W units) JP Morgan
  Large Cap Growt`, $57,706,256, 9.0% of its menu) and is UNSIZED, because no
  predicate yet separates it from a parenthetical. ***A count keyed on a
  character measures the character.***
- **THE MATCH-FORMULA RESIDUE AFTER v198/v199, census taken through
  `matchQuoteOk` and not through the store.** 1,853 plans / 3,288,250 ppl show a
  magnitude claim with no Formula line (the other 4,208 / 9,323,999 have their
  quote SUPPRESSED and the page says "no formula stated in the audited notes" —
  not a defect). After v198's 97, the OURS buckets are: a rate and a base cap
  and no arm fires **882 / 1,134,437**; the rate in words **322 / 285,430** (now
  v199's `mfEqualToWords`); tiered, where the render has room for one pair and
  the filing states two **93 / 109,214**; a dollar ratio no arm reads **38 /
  136,337**. Correct to withhold: a cap or range on the RATE 90 / 210,709, a
  rate that VARIES by service or age 72 / 545,262, a base cap with NO rate 253 /
  335,964. **Re-measure, never read**: the first three passes of this census
  were wrong in my own favour twice.
- **THE DROPPED ARM, with its failure modes named so nobody retries it blind:**
  an arm for the rate sitting BEFORE the word "match" with words between
  ("receive 100% company matching contributions of up to 4%", American Airlines,
  **114,149 ppl**) agreed with the shipped oracle only **93.1%**, and its
  failures were grabbing a neighbouring NONELECTIVE rate (Wellesley College,
  Cass Information Systems) or a SECOND tier (Eight Eleven Group). The gain is
  large and real; the error rate is not acceptable for a number that size. Needs
  an NEC-adjacency test and a lead-tier anchor before it can ship.
- **THE DOLLAR-RATIO TIER MISREAD — Jones Lang LaSalle, 47,898 ppl**, publishes
  `3% of the first 5% of pay` where the filing says `$1.00 per dollar on the
  first 3% deferred and $0.50 per dollar on deferrals in excess of 3% up to 5%`.
  The answer is 100% of the first 3%. v199's gate **cannot** reach it (the only
  percentages are 3 and 5, and 5 is the cap) and `scripts/match-formula-test.mjs`
  asserts that limit so widening the gate trips the test. The rate lives in the
  dollar ratios; UNSIZED as a class.
- **CLOSED — THIS WAS v200's OWN QUESTION AND #571 ANSWERED IT.** The entry
  asked whether `rate == cap` is a real design or a second misread shape, and
  said it was one measurement rather than a quiet widening. v200 took the
  measurement (75 published `N% of the first N%` plans: **13 hold a better
  candidate for the rate in their own sentence, 62 do not**), moved the gate to
  `rate <= cap`, and `lib-4i.mjs:6068` now reads exactly that. **SIXTH queue
  entry found already closed by re-reading it rather than working it** — the
  habit that catches these is reading the SHIPPED SURFACE (`grep` the gate) before
  starting, not reading the entry.
- **SHIPPED 2026-10-03 09:0xZ — THE VESTING QUOTE STATES A DIFFERENT PLAN RULE:
  41 entries / 41 plans / 226,729 ppl withheld, all of which published the quote
  as their WHOLE answer (0 carry a vesting label).** Charter Communications
  (120,688 ppl) a LOAN LIMIT, Vensure (42,571) raw Form 5500 table text whose
  only vest-word sits inside **VESTED METALS INTERNATIONAL LLC**, Brown
  University (12,356) a plan amendment, **PSEG ×2 (12,781) the
  withdrawal-suspension rule that motivated it.** `vestingQuoteOk` is canonical
  in `lib-quote.mjs` beside `matchQuoteOk`; 11 crawlable pages changed.
  **THIS ENTRY'S OWN SUGGESTED MEASUREMENT WAS THE FIRST THING REFUTED** — it
  asked for "how many selected sentences carry NO vesting arithmetic", which
  reads **2,433 entries / 3.9M ppl**, almost all honest rules stated without
  numbers ("fully vested at all times"). Four more screens fell after it, none
  twice for the same reason, and the two rules that survive them are in the
  method list below. `docs/accuracy-log.md` 2026-10-03 (09:0xZ).
- **STILL OPEN and NOW SIZED BY READING ALL 41 FILINGS (2026-10-04 20:1xZ) — a
  PARSER item, ready to write: 24 of the 41 plans / 172,406 of the 226,729 ppl
  (76.0% of the class's readers) have a PUBLISHABLE rule the extractor failed to
  select.** 41 filings downloaded, 41 readable, 0 failures. Split, and the three
  buckets reconcile to 41 / 226,729 exactly: a LADDER or CLIFF available **14
  plans / 144,152 ppl**; unqualified IMMEDIATE vesting available **10 / 28,254**;
  accepted but says nothing useful **11 / 50,128** (forfeiture accounting, a
  truncated "vesting sc…"); no candidate at all **6 / 4,195**, where
  withholding is complete. Charter Communications (**120,688 ppl**) files a
  textbook 3-year cliff table and publishes nothing; Brown files a full
  20/50/75/100 ladder; PSEG ×2 file *"All Participants are 100% vested in the
  Plan from the first date of hire."*
  **THE SELECTION RULES ARE READ OFF THE EVIDENCE, and a naive "first sentence
  the guard accepts" would be WRONG ON THE TWO LARGEST PLANS:** ranked by
  acceptance alone, Charter's best candidate is *"immediately vested in their
  voluntary contributions"* and Brown's is *"vested in the portion attributable
  to their employee contributions"* — **employee money is vested by law**, so
  that would publish a true, useless sentence as the plan's answer for 133,044
  readers. So: (1) prefer a ladder/cliff over a bare "immediately vested";
  (2) demote EMPLOYEE/voluntary/elective/Roth/after-tax scope — the
  employer-scope rule the existing arms carry, applied to the RANKING;
  (3) demote another named rule even where the guard accepts it (a loan clause
  trailing a ladder; UCB's `21-24 3.5% / 25-34 4.0%` is a contribution-by-AGE
  table, not vesting); (4) leave the 13 reading "not stated".
  `vestingQuoteOk` is the ready-made oracle for what must NOT be picked.
  Needs a `PARSER_VERSION` bump and a re-parse. `docs/accuracy-log.md`
  2026-10-04 (20:1xZ).
  **PART OF IT SHIPPED 2026-10-04 21:0xZ AS v201, AND THE REST OF THIS ENTRY'S
  PRESCRIPTION IS AIMED AT THE WRONG STAGE.** What shipped is the smallest
  possible version — all four quote fallbacks were `if (!out.vestingText)`,
  FIRST-WINS, and now a guard-ACCEPTED candidate may displace a guard-REJECTED
  stored one, with the shipped display guard as the oracle. Delivered **5 plans /
  47,462 ppl** (Vensure 42,571, the case the 09:0xZ entry named), replayed
  through the real extractor over the whole 41 with **0 published quotes changed
  and 0 lost**, and a 323-filing control at 265 identical.
  **DO NOT CARRY THE 24 PLANS / 172,406 PPL ABOVE: it over-states production by
  3.6x.** That sizing split the WHOLE filing text on sentence boundaries where
  the extractor builds `vestSentences` from one regex over whitespace-collapsed
  text, filtered by `BOILER` and a long exclusion chain.
  ***AND THE FOUR RANKING RULES CANNOT DELIVER THE REST, because the candidates
  never reach the point where a ranking would apply.*** Measured by slicing the
  extractor's own candidate construction out of `lib-4i.mjs` and running it:
  of the 30 plans that do not move, **0 lack an acceptable candidate and 30 have
  one dropped before any fallback** — so Charter's cliff table and Brown's
  ladder are lost to a `continue` INSIDE the loop, not to a bad tie-break. The
  naive rule this entry warned would be "wrong on the two largest plans" is in
  fact SILENT on them, for the same reason it is limited. The four rules stay
  recorded because they are the right ranking ONCE the candidates arrive.
  **CLOSED 2026-10-04 21:4xZ — "which `continue`" IS ANSWERED, and the answer is
  that the bulk of the residue is the parser being RIGHT.** Attributed per
  candidate over all 142 guard-accepted candidates in the 30 filings, every
  condition sliced from the source: **the scope gate
  `if (!strictGate && !employerMoney && !universal) continue;` (`lib-4i:7333`)
  drops 127 of 142 and is the ONLY condition firing on 78.** It is ranking rule
  (2) of this very entry — demote employee-money scope — already enforced
  earlier and harder, so **relaxing it is exactly what would publish Charter's
  "immediately vested in their voluntary contributions" and Brown's "vested in
  the portion attributable to their employee contributions" to 133,044 readers.**
  The 9 unexplained candidates are FORFEITURE ACCOUNTING, dropped by the
  `!/forfeit/` condition on the fallback sites, correctly.
  **DO NOT MIX 142 WITH 197:** the authoritative count builds candidates through
  the real construction (`BOILER` + the exclusion chain); a bare-regex screen
  reads 197. `docs/accuracy-log.md` 2026-10-04 (21:0xZ) and (21:4xZ).
- **SHIPPED 2026-10-04 21:2xZ — THE FORM'S OWN PRINTED QUESTION WAS PUBLISHABLE
  AND ONLY AN UNRELATED `continue` KEPT IT OFF THE PAGE. One arm, price ZERO:**
  `vestingQuoteOk` now vetoes Form 5500 line 6g(2) before (b) is consulted.
  Measured over the extractor's own candidate sets, **364 filings / 2,361
  accepted candidates / the sentence is accepted in ALL 364**; of 58,257
  PUBLISHED quotes it withholds **0**, the withheld count stays 41, and
  regenerating all 5,000 crawlable pages changes **0 files**. **Two of three
  arms were REFUSED by leave-one-out** — the digit-box filler is alone on 304
  and necessary for 0, `deferred vested` fires on 0.
  **AND THE TWIN SLICER IS NOW TRACKED AS `scripts/slice-vq.mjs`**, replacing in
  place with a `--check` wired into `site-test`; the old one lived in gitignored
  `scratchpad/` and could only INSERT, so the only way to change the twin was to
  hand-edit app.js. **Promoting it caught a near-miss: the slice reaches
  `quoteTrim`, a by-name export rewrite left `export function quoteTrim` inside
  app.js's IIFE, `node --check` PASSED (it parses as a module) and every browser
  would have loaded NO app.js at all.** *A named rewrite is a rewrite for the
  exports you remembered.* **STILL OPEN:** `audit-data`'s form-question check
  reads `matchText` only, so the MATCH side is guarded in a different place by a
  different mechanism — making it symmetric is a small separate change.
  `docs/accuracy-log.md` 2026-10-04 (21:2xZ).
- **ORIGINAL ENTRY, kept for the measurement that found it — THE FORM'S OWN
  PRINTED QUESTION IS PUBLISHABLE AND ONLY LUCK KEEPS IT OFF THE PAGE.** For all
  30 residue plans the LEADING guard-accepted candidate in the extractor's own
  set is Form 5500 line 6g(2), *"Number of participants who terminated
  employment during the plan year with accrued benefits that were less than 100%
  vested"* — identical on every filing and therefore saying nothing about any
  plan. **`vestingQuoteOk` ACCEPTS it** (the `100% vested` arm of `VQ_VESTS`),
  **`BOILER` does not block it**, and **`audit-data`'s form-question check reads
  `matchText` ONLY**, so nothing anywhere tests a VESTING quote for form text.
  Nothing publishes it today; that is an incidental `continue`, not a design, and
  it is the same `continue` the item above must narrow — **so the veto must ship
  BEFORE that narrowing, or the narrowing publishes the blank form on 30 pages.**
  **DO NOT SIZE IT FROM THE STORED QUOTES:** a first screen read **0 among
  published AND 0 among withheld — a both-sided zero across the whole
  population, which reports on the QUERY**, because the form text that actually
  reaches the store is a different shape (Vensure's `23 3607881 2a Name of
  Participating 2b EIN`). Write the veto from the CANDIDATE SETS.
  `docs/accuracy-log.md` 2026-10-04 (21:0xZ).
  **AND THE "OCR-DAMAGED LOAN VERB" WORRY FROM THAT READING IS REFUTED — do not
  retry it.** PSEG's filing OCRs `borrow` as `bo1Tow`, which looked like it would
  defeat the guard's `may borrow` arm. Measured over all 58,257 accepted quotes:
  3 entries / 907 ppl, **none of them the defect** — the pattern matched the
  CLEAN word too, all three are a loan clause trailing a real ladder, and two
  already publish a correct vesting label. PSEG's sentence is withheld today and
  was never published.
- **CLOSED 2026-10-04 09:2xZ — the wind-down trigger must NOT widen to a
  collapse, and the prescription would have published a false number.** The
  shipped sentence asserts *"Schedule H reports **$0 in year-end assets**"*, a
  FIGURE, so widening the trigger without rewriting the sentence is a false
  claim on every newly-reached plan — *a guard and the claim it licenses are one
  change, not two.* Measured: the collapse class (`eoy > 0`, `boy >= $1M`,
  `eoy/boy < 0.01`) is 304 plans / 102,103 ppl, of which **44 / 6,381 ppl publish
  a menu — and 42 of the 44 have a menu within 0.5x-2x of their own tiny EOY**,
  so the published rows are TRUE statements about a residual (Gerald Champion
  collapsed $57,293,963 -> $259,943 and its three rows sum to exactly $259,943;
  Venable LLP $164,142,404 -> $703,671, four rows summing exactly that).
  Suppressing them would trade 42 accurate answers for a wrong one. **And the
  missing-context half is already shipped:** `flowsTable` (`app.js:3386`) prints
  "Prior Year Assets" unconditionally for every filed plan. Residue: the 2
  inconsistent plans (Mobex Global, 452 ppl, EOY $12,252 vs a 17-row menu
  summing $1,723). `docs/accuracy-log.md` 2026-10-04 (09:2xZ).
- Ticker/fee asymmetry, both large and mostly coverage: **91,423 rows publish a
  symbol with no fee**; 314,299 publish a fee with no symbol (**not** a defect
  class — its commonest members are full house-and-product names whose pattern
  fee is right and whose ticker is missing).
  **AND "mostly coverage" IS NOT ALL OF IT — the 02:07 draw of 2026-10-09 named
  NAME DAMAGE as a cause, with its own control one plan away.** Pvh Corp files
  `America EuroPacific Growth R6` (the `n Funds` lost) and publishes **RERGX
  with NO fee**; Mediacom files `American Funds EuroPacific Growth R6 Fund` and
  publishes **RERGX and 0.46**. Same fund, same resolved symbol, one priced and
  one blank — because `fundER` is a NAME-pattern table and the ticker resolver
  tolerates the damage the fee table does not. So part of the 91,423 is not a
  missing fee at all but a broken name that one resolver survives; UNSIZED, and
  sizing it means asking both resolvers for every row whose name differs from
  another plan's spelling of the same resolved symbol.
  **AND THE CONVERSE HALF HAS A NAMED LIVE INSTANCE FROM THE 06:07 DRAW — A
  HOUSE CONTRACTION, NOT AN APOSTROPHE: Peet's Coffee & Tea (4,982 ppl)
  publishes `Vanguard Ext Mk Index Inst Fd` · iss `Vanguard Group` · typed
  `Mutual fund` at $7,242,209, 5.6% of its menu, with NO ticker and a fee of
  0.1** where Vanguard Extended Market Index Institutional (VIEIX) really costs
  about 0.05. The blocker is the filer's CONTRACTIONS — `Ext Mk` for Extended
  Market, `Inst` for Institutional — so it is the 06:1xZ apostrophe class under
  a different mechanism, and the apostrophe repair cannot reach it.
  ***The control is in the same menu and it is what makes the gap OURS:*** seven
  sibling rows filed `Vanguard Tgt Rmt <year> Inv Fund` resolve VFORX / VTHRX /
  VFIFX / VTIVX / VTTHX / VTWNX / VTTVX **asserted at 0.08**, correctly, because
  the registry registers exactly one class (`Investor Shares`) for those series.
  So the resolver reads this issuer and these contractions on one row and not the
  next. **UNSIZED on purpose:** a contraction vocabulary is the shape this record
  has twice measured as harmful when guessed (`inv.` -> `Investment` gave 9 false
  positives of 21 rows, because `2040 INV` is an INVESTOR share class), so it
  needs the registry as the witness and not a wider screen.
  **ALSO IN THAT MENU, honest coverage and a RENAME:** `NYLI Winslow Lg Cap Gr I`
  · iss `MainStay Funds` publishes no ticker and no fee — NYLI is New York Life
  Investments, which MainStay was renamed to, so it is the Oppenheimer/Spartan
  retired-brand shape where *a rename is a FACT that must be SOURCED.*
  **And the draw's second plan is the machinery WORKING, which is the half worth
  recording too:** Insight Global (37,561 ppl) publishes eight `FID FRDM INX
  <vintage> T` collective trusts with no ticker and NO fee (`noPublicPrice`
  holding), and `FID 500 INDEX` -> FXAIX at 0.015 — a house abbreviation the
  resolver does reach. `docs/accuracy-log.md` 2026-10-10 (06:1xZ).
- The `iShares` abbreviated-name family: 11,334 of 13,927 published rows / 7.24M
  ppl publish no ticker while 7,947 publish a fee. Usable as a defect measure
  because the brand names REGISTERED ETFs, so a blank is a matcher gap and never
  a vehicle fact.
  **AND THE "EAFE IS GENUINELY ABSENT FROM THE REGISTRY" CLAIM THIS ENTRY USED
  TO CARRY IS REFUTED (2026-10-09).** `sec-funds.json` holds **10 EAFE entries**,
  the first being **EFA — `iSHARES TRUST :: iShares MSCI EAFE ETF`**. So the
  blank is a matcher gap there too, exactly as the rest of the bullet says; the
  one sub-item it exempted was not an exception at all. If that sentence meant
  `fund-er.js`'s own table rather than the SEC file it was true of the wrong
  noun, and either way the symbol is in this repo today. *A claim that was true
  once may be false now* — `sec-funds.json` was rebuilt 2026-09-28, and the
  converse of the re-probe rule applies to our own recorded facts.
- **THE TICKERS ARE ALREADY IN THE REPO AND THE PAGE DOES NOT READ THEM —
  MEASURED 2026-10-09, and this is the largest wiring gap on the record.**
  `sec-funds.json` carries **29,406 SEC series/class rows, 12,328 distinct
  series, 29,168 distinct tickers**, from the SEC's own Investment Company
  Series and Class file, **with share classes** (`VWELX` Investor beside
  `VWENX` Admiral — the exact distinction the owner-gated store-vs-page item
  turns on). Coverage of the families an owner would reach for: **iShares 464 /
  Fidelity 1,749 / Vanguard 422 / JPMorgan 775**, every one of them tickered.
  **`scripts/match-sec-tickers.mjs` ALREADY RESOLVES 571,286 of 1,320,514
  fund-like rows — 43.3% (348,744 exact + 222,542 correctly asterisked as
  ambiguous share classes)** — and its accuracy rules are already the right
  ones: exact-normalized or filed-tokens ⊇ series-tokens WITH the manager token,
  and an unstated share class gets the comparable asterisk rather than a
  silently chosen class.
  **"NEVER ACROSS MANAGERS" IS WHAT THIS LINE USED TO SAY AND IT IS TRUE ONLY
  OF THE EXACT ARM — CORRECTED 2026-10-09 BY READING THE TABLE THE SHIP
  GENERATED.** `(Vanguard Asset Allocation Fund)` resolves to **VCAAX**,
  asserted, and the SEC registers VCAAX as `VALIC Co I :: Asset Allocation
  Fund`. The SUPERSET arm matched because VALIC's series name is the wholly
  generic `Asset Allocation Fund`, whose tokens the filed name contains, and the
  leftover `vanguard` was then excused by that arm's own rule that *"a house name
  the filing states and the registrant's legal name omits"* is a legitimate
  leftover — right for `American Funds Growth Fund of America`, whose registrant
  genuinely omits the house, and it **never asks whether the registrant is THAT
  house.** So the matcher can cross managers exactly where the registered series
  name carries no house of its own, and the file's own comment records the same
  registrant family doing it before (`Short-Term Bond Fund` → HOSBX published as
  fact on 171 rows). The bigger live instance is Homestead Funds' bare
  `Intermediate Bond Fund` taking **Vanguard's and JPMorgan's** bond funds and
  every Voya / Mutual of America / Transamerica separate account of that name.
  **It is PRE-EXISTING and is refused at the new call site rather than patched in
  the matcher**, because `merge-4i` shares `resolve` and a change there moves the
  stored `ftk`/`stk` and needs its own measurement. `gen-sec-tickers.mjs`'s
  `registrantAttested` is the guard: the registrant's own distinctive vocabulary
  must say something the filing or its issuer cell also says.
  **"NOTHING A READER SEES CONSUMES ANY OF IT" IS WHAT THIS ENTRY USED TO SAY
  AND IT IS FALSE — CORRECTED 2026-10-09 06:5xZ.** `sec-funds.json` appears in
  `app.js` and `fund-er.js` only inside comments, which is true and is not the
  same claim: **`merge-4i.mjs` already writes `ftk` — a matcher-resolved ticker,
  on 2,823 rows — into the lineup store, and `lookupTicker` reads `f.ftk`
  FIRST**, ahead of every pattern-table arm. So a reader is already seeing SEC
  symbols today, and the wiring question is not "connect an unused source" but
  "widen a channel that exists". *Before adding a SOURCE, ask what the pipeline
  already reads and throws away* still applies — the download, the parse and the
  matcher are all already paid for — but the honest version is narrower.
  ***AND THE ERROR INVERTED THE SAFETY ARGUMENT, which is why it mattered more
  than the sentence.*** A merge-time write **overwrites** whatever
  `lookupTicker` would otherwise have resolved, so widening `ftk` can take a
  symbol AWAY as readily as add one; a RENDER-TIME fallback consulted after
  every existing arm cannot, by construction. The two have the same gain and
  completely different loss profiles, and I had argued for the merge-time shape
  on the strength of a claim that there was no channel to disturb.
  **It also subsumes two open queue items by construction:** the matcher reads
  `Dodge and Cox Stock` → DODGX, which is the `and`-spelling item (228 rows),
  and it pins share classes, which is the store-vs-page item's blocker.
  **SIZED 2026-10-09 01:3xZ, AND THE 43.3% WAS NOT THE GAIN — THE GAIN IS
  14.1%, AND 93% OF IT IS ASTERISKS.** Over all **1,721,920 published+served
  rows** (549,416 distinct issuer|name pairs), asking the SHIPPED
  `lookupTicker` and `resolveHolding` side by side:

  | | rows | |
  |---|---|---|
  | resolves today (UPPER bound) | 701,841 | |
  | none today, SEC **EXACT** | **17,732** | would ASSERT a symbol |
  | none today, SEC **AMBIGUOUS** | **224,201** | would publish a COMPARABLE (*) |
  | none today, SEC silent | 778,146 | still a gap |

  **So 241,933 rows / 14.1% of published rows would gain a symbol, and only
  17,732 of them an ASSERTED one** — the other 92.7% are asterisked
  approximations, because filers usually do not state the share class. *The
  43.3% I published one turn earlier is the MATCHER's own coverage of fund-like
  rows, most of which the page already resolves; quoting it as the gain
  over-stated this item by ~3x.* Family gains: Fidelity 1,637 exact / 47,955
  ambiguous, Vanguard 3,020 / 21,146, JPMorgan 798 / 10,702, iShares 1,078 / 47.
  **PARTICIPANTS COMPUTED 2026-10-09 01:1xZ, and the people figures are what
  make the comparable half the owner's call rather than mine.** Over the 60,327
  plans / **100,151,069** participants with a published+served menu — a plan
  counted ONCE per bucket, never once per row:

  | at least one row on this plan's page would | plans | ppl |
  |---|---|---|
  | gain an **ASSERTED** symbol (B) | 7,857 | ~~9,189,637~~ **see below** |
  | gain a **COMPARABLE** (C) | 39,178 | **59,327,082** |
  | remain unresolved (D) | 59,726 | 99,915,818 |
  | **gain anything** (B or C) | 41,562 | **61,821,621** |

  **DO NOT CARRY 7,857 plans / 9,189,637 ppl FOR THE ASSERTED HALF — I published
  it four times and it is wrong by 43%. Re-measured through the tracked
  `apppath` harness with the serving condition and the publish gate applied:
  20,332 rows / 5,296 plans / 6,436,341 ppl.** The screen above asked
  `lookupTicker` and `resolveHolding` of every stored row; the page serves a
  trust's menu only where the plan's own lineup is unusable, and a row behind a
  suppressor is never priced or symbolised at all. ***A measurement of what a
  page PUBLISHES must apply every condition the page applies, in order*** —
  recorded in this file four times before this instance, and the figure it cost
  was the headline of the only half of this item I had called shippable.

  ***THE BUCKETS OVERLAP AND MUST NEVER BE SUMMED*** — a plan appears in every
  bucket its menu carries a row of, which is why D is 99.8% of participants:
  **after the wiring, nearly every page still has a row neither resolver
  reaches.** That is the honest ceiling and it belongs beside any gain claim.
  **The comparable half would put a new asterisk on a page read by 59.3M
  people**, which is the scale that makes it a decision and not a cleanup.
  **A ship of the ASSERTED half alone touches 5,296 plans / 6,436,341 ppl** (the
  corrected figure above), of which **2,384 plans / 2,494,539 ppl carry no
  comparable row at all** — that sub-figure is from the uncorrected screen and
  is an upper bound until re-derived — and are the cleanly separable population.
  **THE CRAWLABLE PAGES PUBLISH NO TICKER COLUMN AT ALL** (verified: no
  `lookupTicker`, no `fundTickerInfo`, no `.stk` in `build-seo-pages.mjs`), so
  this is a ONE-SURFACE change and the usual "regenerate the pages and diff"
  control is inapplicable rather than skipped.
  **NAMED LIVE INSTANCE, FOUND BY THE 01:08 DRAW — UnitedHealth Group, 262,812
  ppl, a healthy 95-fund menu at ratio 0.992**, publishes no ticker on
  `AMERICAN NEW PERSPECTIVE CLASS F1`, `AMERICAN THE NEW ECONOMY FUND CL F2`,
  `NEUBERGER LARGE CAP VALUE INST` and `TCW METWEST HIGH YLDBOND CL M` while
  the row beside them, `TCW METWEST TOTAL RETURN BOND CLASS I`, resolves
  **MWTIX at 0.45**. ***The filing STATES the share class on every one of
  them*** (`CLASS F1`, `CL F2`, `INST`, `CLASS I`), so these are the ASSERTED
  bucket and not the asterisk bucket — the blank is a house-ABBREVIATION gap
  (`AMERICAN` for American Funds, `TCW METWEST` for Metropolitan West), which is
  what `fund-er.js`'s pattern table cannot carry and the SEC matcher's
  manager-token rule can. Two of the four also carry WELDED names
  (`NEW ECONOMYCLASS`, `HIGH YLDBOND`), so part of this population needs the
  name repaired before any resolver can reach it.
  **THE GAIN IS A LOWER BOUND BY CONSTRUCTION:** `lookupTicker` is asked without
  renderRow's later gates (the `tab === "menu"` gate, `stockRow`, the
  suppressors), so "resolves today" is an upper bound. Fixtures confirm the
  instrument in both directions: `Dodge and Cox Stock` reads page `null` / sec
  `DODGX*`, and `Costco Wholesale Corporation` reads null on BOTH — employer
  stock is no registered series, which is why the synthetic-plan shortcut cannot
  inflate the gain.
  **WHAT THE SIZING MAKES DEBATABLE RATHER THAN OBVIOUS:** publishing 224,201
  new asterisked comparables is a large increase in hedged content for a modest
  increase in identification, and a comparable is still a published claim. The
  asserted 17,732 are the clean half. **Owner's call on the comparable half.**
  **THE ASSERTED HALF SHIPPED 2026-10-09 — 4,346 published rows / 1,938 plans /
  2,316,219 participants gain a symbol, SWAPS 0, LOSSES 0, COMPARABLES SHIPPED
  0, and 0 crawlable pages moved.** `lookupTicker`'s last arm reads
  `sec-tickers.js`, 2,590 keys / 170 KB raw / **29 KB gzipped**, generated by
  `scripts/gen-sec-tickers.mjs` and tethered by `scripts/sec-tickers-test.mjs`.
  The page cannot ask the matcher — the predicate needs the 29,406-row index and
  the browser must never download it — so the question is asked once at build
  time over PUBLISHED AND SERVED rows and only the answers ship. Render-time and
  deliberately NOT through `merge-4i`: `ftk` is consulted FIRST in that function,
  so the same data through the same matcher has the opposite loss profile.
  **DO NOT CARRY 17,732 rows / 7,857 plans / 9,189,637 ppl** (that screen omitted
  the serving condition and the publish gate) **NOR 20,181 rows / 5,204 plans /
  6,310,636 ppl**, which is this ship's own intermediate figure before the
  vehicle refusal below — **wrong by 2.7x on participants, and wrong in the
  direction of a false claim.**
  ***THE REFUSAL IS FOUR FIFTHS OF THE ITEM AND IT CAME FROM A SEEDED DRAW, NOT
  A COUNT: A POOLED VEHICLE IS NOT THE REGISTERED FUND.*** `fund-er.js:1451`
  already carries the rule and its comment already names the failure — an
  insurance separate account filed as `VALIC Vanguard Windsor II Fund` resolving
  to VWNAX asserted is *"the claim that the plan holds the Vanguard fund itself.
  It does not; it holds a separate account that invests in it, at the separate
  account's higher cost."* `match-sec-tickers` has the same rule on the NAME and
  **cannot see the TYPE cell at all**, because `resolveHolding` is never given
  one. So the generator asks fund-er's own predicate, sliced with all three
  arms, and **withholds 51,491 rows / 7,789 plans / 19,661,199 participants**
  typed collective trust, separate account, managed account or master trust.
  Asterisking them instead would be the gated half arriving by a side door.
  **Only a draw that printed each row's TYPE beside its answer could find it —
  the symbol is right for the FUND and wrong for the VEHICLE, so every count,
  every fixture and the whole-store swap/loss diff read clean.**
  **AND 10,718 FURTHER ROWS ARE A GAIN NO READER COULD EVER SEE**, excluded for a
  different reason: `renderRow` gates `lookupTicker` itself on `!gicRow &&
  !subtotalRow && !loanRow && !annuityRow && !contractRow`, and overrides `tk`
  outright for a loan or employer-stock row. `Vanguard ® Target Retirement
  Income Fund- Investor Shares` typed `Stable value / GIC` trips `gicRow`, so
  its VTINX could never reach the page. *A count of what the predicate answers
  is not a count of what the page prints.*
  **THE FEE CANNOT MOVE WITH IT, read off the shipped expression rather than
  argued:** `er` takes `star ? info.er : fundERRow(f)`, the arm always returns
  `comparable: false`, so `star` stays false and the fee stays name-keyed.
  **68 gain rows were read across three SEEDED UNIFORM draws (24 + 20 + 24) and
  all 68 are correct** — and both defects above were found in those draws.
  Largest reader-facing gain: **UnitedHealth Group, 262,812 ppl**, whose
  `BERKSHIRE FOCUS FUND 0.40% USADDRESS 475 MILAN DR …` cleans to `BERKSHIRE
  FOCUS FUND` and now publishes **BFOCX** on $84,649,102.
  **THE COMPARABLE HALF IS STILL THE OWNER'S CALL and is now smaller than
  recorded: 188,846 rows / 35,353 plans / 49,065,090 ppl**, not 224,201 /
  59.7M — the pooled rows are classified as a vehicle refusal before the
  asserted/comparable split is reached. `docs/accuracy-log.md` 2026-10-09.
- **SHIPPED 2026-10-09 23:3xZ — A VANGUARD COLLECTIVE TRUST PUBLISHING THE
  RETAIL FUND'S TICKER AS FACT: 18 rows / 2 acks / 6 plans / 146,331 ppl /
  $11,497,614,236 stop ASSERTING**, one disjunct in `fund-er.js`'s `pooled`
  veto, `star` ON 18 with ticker withdrawn/gained/swapped 0, **fee changed 0**,
  name 0, shownType 0; one surface by construction (`build-seo-pages` has 0
  references to `fund-er`/`lookupTicker`/`fundTickerInfo`), `PARSER_VERSION`
  stays 203. **DO NOT CARRY the sizing screen's 7 plans / 146,668 ppl** — it
  omitted the SERVING CONDITION; 6 / 146,331 is authoritative.
  **LEAVE-ONE-OUT WAS BLIND TO HALF THE NECESSITY AND I WROTE THE WRONG COST
  INTO THE SHIPPED COMMENT BEFORE MEASURING THE OUTPUT.** `\bflex\b` is
  load-bearing for **84,877 rows** (without it the arm pools every Vanguard
  target-date MUTUAL fund); the `vanguard` and `target ret` conditions each read
  **necessary for 0** because they are **MUTUALLY REDUNDANT**, so applying the
  recorded "a condition blocking 0 rows is not a protection" rule mechanically
  would have deleted a real guard — ***a conjunction's conditions cannot be
  priced one at a time when two of them block the same population.*** And
  dropping both costs **6 published rows, not the 479 routing rows**: the pooled
  branch **never consults `FUND_TICKER`** (`fund-er.js:1541` is inside
  `!pooled`), so `Fidelity Flex Government Money Market Fund` — a REGISTERED
  fund — **loses its correct unasterisked SPAXX** on 6 rows / 1,843 ppl.
  ***A guard whose job is to withhold a false assertion can cost a true one.***
  **The six decoys I first reached for all resolve to NOTHING today**, so
  pinning them would have been decorative; the two shipped single-protection
  pins each fail by name against their own mutation, and the SPAXX pin is the
  ONLY failure under drop-both. **And `fund-er-test.mjs` does NOT read
  `FUNDER_PATH`** (it takes `--src`/`--file`), so my first baseline run reported
  0 failures while reading the working tree twice — *a before that is silently
  the after reads as a clean no-difference.* **STILL OWNER-GATED: the FEE** —
  `er = star ? info.er : fundERRow(f)` prices the NAME either way, so the
  Investor Shares 0.08 is still published on a row that now names no fund.
  **ORIGINAL SIZING, kept because it is what was predicted:** all 18 publishing
  a fee and all 18 with a BLANK type cell. General Dynamics files nine `VANGUARD TARGET RET <vintage>
  FLEX` rows publishing VTHRX / VTTHX / VTTVX / VFORX / VTIVX / VFIFX / VFFVX /
  VTTSX / VLXVX at **er 0.08, ASSERTED**, the 2030 row alone $1,067,037,798
  (4.6% of a $22.99B menu); the 18 is nine vintages × two acks whose menus are
  identical and both served.
  **THE WITNESS IS THIS REPO'S OWN REGISTRY, asserted before the count and set
  to THROW if it stops holding:** `sec-funds.json` registers VTHRX as
  `VANGUARD CHESTER FUNDS :: Vanguard Target Retirement 2030 Fund`, class
  **Investor Shares**, and **`FLEX` appears 145 times with NOT ONE a Vanguard
  target-date series** (all Janus Henderson Short Duration Flexible Bond and
  kin). *Vanguard Target Retirement Trust Flex* is a COLLECTIVE TRUST the SEC
  registers no series for, so it has no ticker and no public ER.
  ***THE CONTROL IS INTERNAL — our own page already gets this product right on
  other plans, and only the TYPE CELL varies.*** Of 537 published `FLEX` rows,
  `Vanguard Target Retirement 2050 Trust Flex` typed **`Collective trust`**
  publishes **`VFIFX*`**, an asterisked comparable ($1,014,132,228), and eight
  siblings likewise; `VFTC Target Retirement <vintage> Trust Flex` ×8 publish
  **no symbol and no fee**, the most honest of the three. So one product gets
  three treatments and a blank type defeats every type-reading guard — the
  `gicRow` shape for the FOURTH time (Accenture stable value, the 17:4xZ
  Fidelity Freedom ladder, the CREF accounts, this). **Remedy is
  one-directional and needs no registry we lack:** give the row the asterisk its
  typed sibling already gets, assert -> comparable, never the reverse; the `FLEX`
  token is NAME-anchored so it does not touch the issuer cell, which was
  measured worthless two hours earlier. The FEE half (0.08 is the Investor
  Shares fee published as a trust's) goes with the owner-gated families — *a fee
  is SOURCED, never derived.* `docs/accuracy-log.md` 2026-10-09 (21:2xZ) and
  (23:3xZ).
- **The one-class residue: 511 shipped `stk` rows / 339 names / 395,265 ppl
  state a class the series does not register, dominated by `Vanguard Target Ret
  <year> Inst` — AND "a pre-existing property of `resolve`'s one-class arm" IS
  THE WRONG DIAGNOSIS, corrected 2026-10-09 22:2xZ.** Measured against
  `sec-funds.json`: **all TWELVE** Vanguard Target Retirement series carry
  **exactly one class, `Investor Shares`** (VTINX..VSVNX), **0** series match
  `vanguard`+`institutional`+`target`, and VIRSX is absent. **Control: the file
  is NOT generally one-class** — of 220 Vanguard series, 123 carry more than
  one, and Wellington (VWELX/VWENX), Windsor, Windsor II and FTSE Social
  (Institutional VFTNX + Admiral VFTAX) all carry multiple. So the resolver does
  the only thing it can and the gap is in the SOURCE, which has a different fix.
  **TWO CAUSES, UNDISTINGUISHABLE IN-SANDBOX, AND THE REMEDY DIFFERS:** (a) the
  file is thin for this family -> these are a named live instance of the
  owner-gated wrong-share-class item, fix = correct the symbol and withdraw the
  fee; or (b) the Institutional funds are no longer registered -> the file is
  right, the filed name names a gone product, and it is the Oppenheimer/Spartan
  RETIRED-BRAND shape where *a rename is a FACT that must be SOURCED*. The one
  in-repo witness is the silent file, and silence fits both — so it is a
  `data/fund-facts.json` question, not a wider screen. **Named instance:
  Nationwide Children's Hospital, 22,556 ppl**, publishes eight `VANGUARD
  INSTITUTIONAL TARGET RETIREMENT <vintage>` rows ASSERTED at 0.08, VFORX alone
  on $89,014,475 (10.7% of its menu). *And the 0-match query agreed with my
  hypothesis and still did not mean what it looked like — only the multi-class
  control turned it into the right claim.* `docs/accuracy-log.md` 2026-10-09
  (22:2xZ).
- **SHIPPED 2026-10-10 04:0xZ AS `wrapRepair` IN `merge-4i.mjs` — THE
  SELF-WRAPPING DUPLICATION: 93 stored rows / 78 acks / 79 plans / 131,723 ppl,
  of which 62 rows / 53 plans / 84,286 ppl / $1,205,433,011 are READER-FACING.**
  Ticker gained/lost/swapped **0/0/0**, fee **2 gained** / 0 lost / 0 changed,
  asterisk 0, shown type 0, row membership 0; 2 crawlable pages, both read;
  20,096-row control differing on 0. Illinois Tool Works' **$1,060,028,326** row
  (24.8% of its menu) stops publishing `LENDING (TIER J) NT COLLECTIVE S&P500
  INDEX FUND-DC-NON LENDING (TIER J)`; six `American Funds <vintage> Target Date
  Fund R6` rows drop a trailing `American Funds` by STRIP-TAIL, where stripping
  the lead would have removed the HOUSE; and **`Admiral Shares Vanguard Windsor
  II Admiral Shares` -> `Vanguard Windsor II Admiral Shares` KEEPS ITS
  NUMERAL**, the hazard that cost a wrong fund name once. `PARSER_VERSION` stays
  203 — a merge-side repair like its five siblings, so no re-parse and no bump.
  **DO NOT CARRY 93 AS A READER FIGURE: `cleanFiledName` HAD ALREADY UNDONE 31
  OF THEM** — it carries its own leading-class-designation strip, so `Class R-6
  EuroPacific Growth Fund Class R-6` already displayed correctly. Sixth instance
  of *a STORED field is not a PUBLISHED one*, and the first where what had
  already fixed it was a display CLEANER rather than a competing arm.
  **BOTH FEE GAINS ARE A NAMED INSTANCE OF A QUEUED CLASS:** Dental
  Intelligence's `International Growth Fund Admiral Shares` gains 0.26 **while
  its ticker VWILX does not move** — the symbol resolved through the damaged name
  and the fee did not, which is the register's own *the ticker resolver tolerates
  damage the fee table does not* asymmetry, repaired as a side effect.
  **MY FIRST BEFORE/AFTER MEASURED THE HARNESS — a standalone merge is NOT its
  own baseline.** Snapshot + one merge run reported **2,645 changed names and
  18,907 changed NON-NAME fields** for an arm that touches 93 rows and only
  names: the committed store carries 65,479 acks and a standalone merge derives
  **65,495**, so the run is not a no-op against a CI-written tree. ***The fix is
  a DIFFERENTIAL RUN and it is exact rather than careful:*** merge twice from one
  committed baseline, once with the call site neutered to `null`, so whatever
  standalone does differently cancels. It then read 93 / 0 / 0 / 0 with
  1,730,838 rows byte-identical — **and supplied the DISJOINTNESS control for
  free.** *A before/after is only as honest as the claim that nothing else moved;
  earn it by varying ONE thing between two runs, not by trusting a snapshot.*
  **AND THE PAGE FOUND WHAT NO COUNT COULD:** directly below ITW's repaired row
  sits `Lending (Tier J) Mfb Nt Collective Msci Acwi Ex-Us Index Fund - Dc - Non`
  at **$458,253,330**, carrying the IDENTICAL stray prefix and correctly NOT
  repaired — its tail is `- Dc - Non`, so there is no duplication to witness.
  That is the shifted-menu class the mid-name-house entry still owes an
  orientation test, and the two shapes sit one row apart on one page. Named
  residue, not a gap in this arm.
  **THREE OF THE QUEUE ENTRY'S OWN PRESCRIPTIONS DID NOT SURVIVE THE ATTEMPT.**
  (1) **THE STAGE.** It read *"canonical in `lib-disclose` with a SLICED app.js
  twin"* and that is IMPOSSIBLE: the validated witness is an attestation map
  over all 65,495 lineup entries and **the browser holds ONE plan's shard**, so
  it belongs where the other five name repairs live, reading the `whole` map
  already built there. ***Fourth instance of a queued prescription being wrong
  about WHERE rather than about WHAT*** — and the tell needed no run, since *the
  witness names the data it needs and the data says which stage can ask.*
  (2) **THE POPULATION.** The pilot detected on `H.clean(name)`; the merge sees
  `f.name` raw, keys by `nk` (punctuation KEPT) over CONFIDENT entries only.
  Three differences at once, so **do not carry 70 rows / 85,237 ppl** — the
  class is 455 rows and the gate acts on 93 / 131,723, a third more people.
  *A population measured through one normalisation is not the population a
  repair runs under.* Both must-see pins survived the change of normalisation.
  (3) **THE RATIO REFUSES ZERO ROWS HERE and the floor is the whole
  protection.** Priced both ways: floor alone 93, ratio alone 154, both 93,
  detector alone 154 — so the floor blocks 61 and the ratio cannot bite, every
  admitted row having the opposite side attested 0 or 1. Kept and **labelled
  decorative**, as the class-rotation arm labels its punctuation condition,
  because the pilot found the shape it exists for and a lower floor re-opens it.
  **What the floor refuses is a DIFFERENT family, named not swept in:** `Money
  market fund - Fidelity Government Money Market Fund` ×14 is a welded TYPE
  CAPTION whose lead strip leaves a dangling separator and whose remainder is
  attested once; it wants its own arm.
  **AND A CONDITION I WROTE WAS UNREACHABLE BY CONSTRUCTION — the loop bound
  `k <= floor((n-3)/2)` ALREADY forces `n - 2k >= 3`**, so the "substantial text
  between" test could never fire. `wrap-repair-test` could not build a case
  where it was the only protection, *not because the probe was poor but because
  production cannot reach one* — the `ExxonMobil` trap in its purest form.
  ***A condition unreachable by construction is worse than an inert one: it
  reads as a guard and is dead code.*** Deleted; the invariant is ASSERTED over
  name lengths 5..60 instead. The first three probes failed too, every one
  protected twice **by the loop bound rather than by the condition it pinned** —
  *build a single-protection case against the loop's reachable range, not
  against the condition's text.*
  **`scripts/wrap-repair-test.mjs` IS CI-SAFE WHERE `merge-name-test` CANNOT
  BE:** it SLICES the arm out of the source and supplies **its own FROZEN
  attestation map**, so DOL drift cannot flip it — that file reads every pin off
  live attestations and has changed status three times on drift alone, and a
  gate that reddens on a refresh with nothing wrong is the habitually-red gate
  that hid ten `site-test` failures. 5 must-fire, 5 must-not-fire (the vintage
  pair `… 2050 Trust II … 2055 Trust II` among them, which
  `collapseSelfRepeat`'s forward-prefix rule exists to spare), 3
  single-protection mutations, the invariant.
  **Measured through the REAL merge: `self-wrapping-duplication repair: 93 rows
  across 78 plans`, the same 93 predicted — which is also the DISJOINTNESS
  control**, since the count would not agree if any arm above it in the chain
  claimed a row. `confident` 60,182 unchanged, CONFIDENCE DIFF +0/−0, degraded
  swaps 0. **ALL 93 READ and 0 are rotations**, structurally rather than
  statistically: the surviving side is attested as a whole filed name ≥3 times,
  so it IS a name by construction — which is exactly what the order-blind
  resolver could not establish. `docs/accuracy-log.md` 2026-10-10 (03:4xZ).
- **ORIGINAL SIZING, kept because it is what was predicted — A WRAPPING
  DUPLICATION (`X … X`): 276 rows / 263 plans / 486,519 ppl / $2,604,062,045**,
  of which
  **66 publish a TICKER, 65 a FEE and 6 are asterisked**. A published name whose
  leading k-token run equals its own TRAILING k-token run with substantial text
  between. **`collapseSelfRepeat` cannot reach it BY CONSTRUCTION, not by its
  floors** — that arm needs the repeat to run FORWARD from the remainder's start
  (`X X rest`), which is what keeps two vintages of one series intact, so for
  `Trust TD2 Capital Group …` it asks whether the remainder starts with
  `trusttd2` and it starts with `capitalgroup`. Lowering the 3-word/10-char
  floors would still not reach it.
  **THE DETECTOR IS SOUND AND THE REPAIR IS REFUSED, by reading every member.**
  Both copies sit inside ONE name, so the evidence is not drawn from a sibling
  the same column shift could have produced — the property the shipped arm's own
  comment names as what makes duplication sound. ***That establishes the
  DETECTOR and says nothing about the REPAIR.*** `X mid X` holds THREE
  orientations: lead stray (ITW $1,060,028,326 / 24.8% / **NOSIX\***, Charles
  River, Cook Group, Union Savings strip correctly); **TAIL stray** (Gnc
  Holdings $26,738,712 / SSSYX\*, where stripping the lead removes the HOUSE);
  and a **ROTATION** whose head appears at both ends, where NEITHER strip is a
  name (Consolidated Edison $486,479,115 — the fund is `Vanguard Institutional
  Total International Stock Market`). **Fourth instance of *a witness that a row
  is damaged is not a witness to which side the damage is on*, and the first
  where the witness is INTERNAL** — adjacency is what pinned the orientation for
  `collapseSelfRepeat`, and *being inside one name removes the contamination
  problem, not the orientation problem.*
  **THE PRESCRIBED ORIENTATION TEST IS REFUTED FOR THIS CLASS BY CONSTRUCTION,
  AND THE ORDER-SENSITIVE REPLACEMENT IS VALIDATED — PILOTED 2026-10-10 02:4xZ
  ON THIS 276-ROW CLASS DELIBERATELY, BECAUSE EVERY MEMBER HAD BEEN READ** and
  the oracle's answers could be scored against known ground truth rather than
  against their own plausibility. The register prescribes *build both
  candidates, let the shipped resolver say which is the fund, abstain where both
  answer*. Built exactly that, asking BOTH shipped resolvers: **0 wrong but 5
  ABSTENTIONS of 6 pinned cases, and of the 12 rows it acts on 5 are WRONG and
  ALL 5 ARE ROTATIONS** (Matheny -> `Shares Vanguard Small Cap Index Admiral`;
  Cava -> `Class K Fidelity U.S. Bond Index Fund`, both resolving cleanly and
  neither a name). ***A TOKEN-SET MATCHER IS ORDER-BLIND, AND `X mid X` STRIPS
  TO `mid X` OR `X mid` — THE SAME MULTISET MINUS ONE COPY OF `X`*** — so the
  resolver answers identically on both sides (ITW `NOSIX*` twice, Gnc `SSSYX*`
  twice) or on neither, and the abstentions are not caution but the only output
  the design can produce. The orientation question is about ORDER and the oracle
  discards order. Third and sharpest face of the recorded rule: the file already
  says *a resolver gain is evidence the string reaches a fund, not evidence it
  reaches THIS fund*, and this adds ***a resolver answer is not evidence the
  string is a NAME at all.*** It may still work for the mid-name-house PARENT,
  where `house + tail` and `house + lead` are genuinely different token sets.
  **WHAT WORKS IS VERBATIM ATTESTATION AS ANOTHER ACK'S WHOLE FILED NAME** — no
  plan files the rotated spelling as its whole name, so it sees exactly what the
  resolver cannot. It exposed the floor hazard in textbook form: **Cava won on
  ONE attestation, which is another damaged copy** (*a floor of ONE lets a
  single damaged row license the same damage elsewhere*), and **Arden abstained
  because TWO damaged copies attested its rotation**. At **floor 3 / ratio 10:
  70 rows / 61 plans / 85,237 ppl** (48 lead, 22 tail), abstains on 206 of 276,
  **0 rotations in the acted set, and all four hard pinned cases abstain**
  (Charles River, Union Savings, Gnc, ConEd). Sensitivity: floor 5 gives 67 /
  51,185, ratio infinity gives 68 / 84,509 — not balanced on either constant.
  **ALL 70 READ**, which the 7-of-12 shows is necessary: ITW's $1,060,028,326
  row becomes `NT COLLECTIVE S&P500 INDEX FUND-DC-NON LENDING (TIER J)`, eight
  `American Funds <vintage> Target Date Fund R6` rows drop a trailing
  `American Funds`, and **`Admiral Shares Vanguard Windsor II Admiral Shares` ->
  `Vanguard Windsor II Admiral Shares` KEEPS ITS NUMERAL**, the recorded hazard
  that cost a wrong fund name once and the first fixture the repair must pin.
  **RESIDUE CLOSED 2026-10-10 07:3xZ — IT REACHES NO READER, AND A TRIM WOULD
  SWAP THREE TICKERS TO A WRONG SHARE CLASS ON $608,742,234.** Of 3,946
  published+served rows whose STORED name ends on a separator, **`H.clean`
  already removes it on 3,605** — so the wrapping arm's residue is cosmetic in
  the store and invisible on the page. The 390 that still dangle for a reader
  are a DIFFERENT class, and ***the `+` family (89 rows / 32 plans / 269,872
  ppl) is CORRECT AS FILED: `INST+` is `Institutional Plus`, a SHARE CLASS.***
  Priced through the page's own resolver a trim gains 0 and loses 0 tickers and
  **SWAPS 3** — Howmet `VANGUARD INST INDEX-INST+` **VIIIX -> VINIX**
  ($249,406,048), Occidental `VANGUARD MID CAP INDEX-INST+` **VMCPX -> VIMAX**
  ($233,557,619), Alcoa VIIIX -> VINIX ($125,778,567) — every one onto a
  cheaper, different class. **This file had already warned that `*` and `+` are
  PARTY-IN-INTEREST markers and must not count as joiners, and I wrote `+` into
  the character class anyway:** *a recorded trap in a vocabulary is not
  protection against writing that vocabulary again* — price every candidate
  character through the resolver before reading the count. **And trimming the
  other 301 moves ticker and fee on 0, which argues AGAINST it:** a trailing
  dash is this record's dominant ending for the TRUNCATED-name class, so the
  separator is the only visible sign the name was cut — *a visible artifact
  warns the reader; a wrong fund name reads as knowledge.* **NEW named class
  from it, unsized: the `&` family, 79 rows / 76 plans / 208,860 ppl of real
  truncations** (Paramount Global's `Evergreen &` on **$679,811,000**, Entergy's
  `Fixed Income: Trusts &` on $330,746,216), where the recorded position is
  RECONSTRUCTION and never suppression. `PARSER_VERSION` stays 203.
  `docs/accuracy-log.md` 2026-10-10 (07:3xZ).
  `docs/accuracy-log.md` 2026-10-10 (02:4xZ).
  **AND THE CLASS I FIRST BUILT DOES NOT EXIST — my own draw's print made it.**
  `draw-published` printed `JSON.stringify(x).slice(0, n)`, cutting INSIDE the
  quotes and dropping the CLOSING QUOTE, so a complete name read as one the
  parser had cut mid-word. I sized and fixtured "rotated and truncated", **both
  fixtures PASSED** (hand-supplied siblings from the same misread string), and
  the whole-store scan read **0** — the recorded *a broken arm and an inert arm
  read the same zero*. **SHIPPED: `cut()` appends an explicit `…+N`.** *Pin a
  positive fixture from the DATA before believing any zero*, and note the rule
  was met in my own INSTRUMENT's output column, which is the harder place to see
  it. `docs/accuracy-log.md` 2026-10-10 (00:3xZ).
- **SHIPPED 2026-10-10 06:1xZ — AN APOSTROPHE-ELIDED SHARE CLASS LEFT A STRAY
  LETTER AND THE MATCHER REFUSED THE WHOLE ROW: 318 rows / 292 plans /
  ~897,000 ppl gain an ASSERTED symbol.** `norm("Inst'l Shares")` is
  **`"institutional l shares"`** — the expansion is already in the matcher's
  normaliser and leaves a ONE-LETTER token, an unexplained leftover, so
  `resolveHolding` declines. Same series: class spelled out -> VINIX,
  filed as `Inst'l` -> **nothing**. Never a registry gap — `sec-funds.json`
  registers VINIX as exactly the `Institutional Shares` class the filing states.
  One candidate-list append in `gen-sec-tickers.mjs`'s `secAsk`, **ADDITIVE BY
  CONSTRUCTION** (the repaired spelling is consulted only where every existing
  spelling came back empty), and **NOT in `norm`** because `merge-4i` shares it
  to write `ftk`, which `lookupTicker` consults FIRST — *the same data through
  the same matcher has opposite loss profiles at the two stages.* Four
  spellings, each its own rule: `Inst'l` is institutional, `Int'l` is
  INTERNATIONAL. Measured through the real generator: ASSERTED 4,664 rows /
  2,230 plans / 3,213,379 ppl (from 4,346 / 1,938 / 2,316,219), **SWAPS 0,
  LOSSES 0**, table diffed key by key **ADDED 176 / REMOVED 0 / CHANGED 0** with
  **0 added keys lacking an apostrophe form**. 26 keys drawn uniformly and read,
  **26 of 26 correct**; the control that the class token is READ is one house's
  own pair, `Empower US Gov't Securities Fund Inst` -> MXDQX beside `… Inv` ->
  MXGMX. One surface by construction (`build-seo-pages` has 0 ticker-resolver
  refs); fee cannot move (`star` stays false). `PARSER_VERSION` stays 203.
  **THREE CLAIMS IN THE ENTRY BELOW ARE WRONG and each is a recorded rule.**
  (1) *"the apostrophe hypothesis is REFUTED"* is true of `lookupTicker` and
  **FALSE of the SEC matcher** — ***there are two resolvers, and a hypothesis
  refuted through one is untested through the other.*** (2) *"the control proves
  `lookupTicker` reads this issuer"* conflated the chains: the sibling resolves
  through `fund-er.js`, the matcher refuses it too, and **`resolveHolding` uses
  the issuer only when it IS the bare house** (`Vanguard` answers, `Vanguard
  Fiduciary Trust` does not) — the custodian words are a SECOND defect, unsized.
  (3) **the series can NEVER assert** — `Institutional` sits inside the SERIES
  name so the class token is ambiguous and the answer is always a comparable, and
  the generator ships assertions only, so **H&P's own motivating row still
  publishes no ticker**: *a motivating case can be outside its own repair.*
  **AND MY PROBE'S GUESSED ROW SHAPE NEARLY PUBLISHED "THE REGISTRY IS
  SILENT":** `sec-funds.json` rows are `[registrant :: series, ticker, "class",
  className]`, so reading `r[2]` as the series compares against the literal
  `"class"` and returns **0 for every query**. ***A guessed SHAPE fails as a
  clean zero where a guessed field NAME throws*** — the `loadStatus()` lesson
  again, and `sec-funds.json` has no `lib-schema` loader.
  **AND `stamp-assets.mjs` COVERS `sec-tickers.js` ALL ALONG** — it names four
  files in its COMMENT and derives its real list from `index.html`, so a grep for
  the filename finds nothing and the implementation is general. *Read the shipped
  guard's SURFACE, not its description*, including when the description is an
  older comment. **The custodian blocker is now SHIPPED — see the entry below.**
  **Still open:** 194 rows / 488,810 ppl this repair newly makes the matcher
  answer as a COMPARABLE, which belongs with the owner-gated comparable half.
  `docs/accuracy-log.md` 2026-10-10 (06:1xZ).
- **SHIPPED 2026-10-10 16:4xZ — A BARE REGISTERED NAME NOW MEANS THE BARE
  CLASS: 8,308 published rows / 5,432,225 ppl gain an ASSERTED symbol**
  (11,105 -> **19,413** rows, 5,599,670 -> **11,031,895** ppl, 3,499 ->
  **7,414** plans), table 5,749 -> **7,350** keys, **ADDED 1,601 / REMOVED 0 /
  CHANGED 0, SWAPS 0, LOSSES 0**; `PARSER_VERSION` stays 203, one surface
  (`build-seo-pages` has 0 ticker-resolver refs), fee cannot move (`star` stays
  false). Cost: the table every visitor downloads goes 53,173 -> **64,520 bytes
  gzipped**. 24 keys drawn uniformly and read, **24 of 24 correct**.
  Oracle Corporation (101,985 ppl) filed `Fidelity Worldwide Fund` and the page
  published NOTHING on $410,529,000, because `resolveHolding` answers **FWAFX**
  — the `Fidelity ADVISOR Worldwide Fund: Class A`, a different product line
  sold with a load — as a COMPARABLE, which this table never ships. Same for
  Magellan (FMAGX published as FMAEX\*), `Fidelity Low-Priced Stock Fund`
  (FLPSX as FLPCX\*), `T. Rowe Price Large-Cap Value`.
  **THE PRINCIPLE WAS ALREADY SHIPPED ONE LEVEL UP:** `match-sec-tickers.mjs:1286`
  narrows a one-word class statement to the class stating only that word,
  commented *"a more specific class is a different class, and it is not what a
  bare mention selects."* The same sentence with "one" replaced by "no" is this
  arm. The condition is structural — `why === "exact+ambiguous"` means the filed
  token set EQUALS the series', so **the filed name equals that class's
  registered name token for token.**
  **THE LOAD-BEARING CONTROL IS INTERNAL AND IT HOLDS:** the hazard is a 401(k)
  holding `Class K` and filing the plain name, and filers state it constantly —
  `FID MID CAP STOCK K6` (28 rows / 239,368 ppl), `FID EQUITY INCOME K` ,
  `T. Rowe Price Large-Cap Value Fund I Class`, `… Fund Class K6`, `Class Z` —
  every one carrying an extra token and so outside the arm BY CONSTRUCTION. **A
  bare spelling is a statement about the class by omission.**
  **THREE CONDITIONS, EACH WITH A MEASURED BLOCKING POPULATION (42 / 13 / 52
  keys) AND A SINGLE-PROTECTION PIN DRAWN FROM THE DATA.** An assertion of mine
  had to FIRE before I believed the second: my sizing compared `className` to
  the series name with `norm` and read **0** series carrying more than one
  un-designated class, where the arm keys on `tokens` and **42 do** — *a
  population measured through one normalisation is not the population a repair
  runs under*, the `wrapRepair` lesson eleven hours later.
  ***AND READING THOSE 42 REFUTED A CONCLUSION I HAD ALREADY WRITTEN INTO THE
  SHIPPED COMMENT.*** From 127 rows read I recorded that a `Fund`/`Portfolio`
  difference is only the filer's wording (`State Street Aggregate Bond Index
  Fund` -> SSAFX `… Portfolio`; `Fidelity Real Estate Investment Fund` ->
  FRESX). For **T. Rowe Price it is a different registered product**:
  `… Equity Income Fund` is **PRFDX** and `… Equity Income Portfolio` is
  **QAAHCX**, a variable-annuity portfolio, and the same pair exists for
  Mid-Cap Growth (RPMGX/QAMWEX), Blue Chip (TRBCX/QAAAJX), Equity Index 500
  (PREIX/QAAGTX), International Stock (PRITX/QAAGYX), All-Cap Opportunities
  (PRWAX/QAOSWX). ***A screen that finds its own conclusion in every member it
  reads has not been shown the members that would refute it*** — all 127 were
  houses where the two words coincide.
  ***THE THIRD CONDITION WAS FOUND BY THE SEEDED DRAW AND BY NOTHING ELSE.***
  The first regen shipped 19,564 rows with ADDED/REMOVED/CHANGED at 1,653/0/0
  and every fixture green, and one of its 24 drawn keys was a defect:
  `iss "GQG Partners" · name "Emerging Markets Equity"` -> **TEMUX**, registrant
  **MORGAN STANLEY PATHWAY FUNDS**. `idx.bySeries` keys on the series TOKEN KEY,
  so `emerging markets equity` holds FIVE classes across THREE registrants; the
  resolver answers GuideStone's **GEMZX\*** and exactly one class is
  un-designated, so conditions (1) and (2) PASSED and the promotion crossed
  registrants on a row naming a third manager. **My comment on condition (1)
  overclaimed:** the tie test catches the cross-registrant collapse only where
  SEVERAL are un-designated and therefore tie (`Stock Index Fund` = VSTIX +
  HSTIX + NOSIX); where ONE registrant of several has it, there is no tie and
  the test is silent. ***A condition that catches one instance of a hazard is
  not a condition against the hazard.*** Fixed by requiring the promoted class
  to share the REGISTRANT of the resolver's own answer, read off `idx.byTicker`.
  **23 of 24 were correct, so no count and no diff could have shown it.**
  **AND MY SIZING UNDER-PREDICTED BY 22% ON ROWS:** it asked `resolveHolding`
  only the RAW and CLEANED spellings where `secAsk` asks four (raw, cleaned,
  apostrophe-expanded, issuer-core-reduced) — *a harness that asks a subset of
  the spellings production asks measures the subset.* Its FIRST figure was also
  wrong by 2.9x on dollars (9,368 rows / $39.9B) because its ten largest members
  were typed `Collective trust`, which `pooledRow` refuses: *a symbol can be
  right for the fund and wrong for the vehicle*, visible only because the type
  cell was printed.
  **TETHERED IN CI AND DELIBERATELY NOT IN THE GENERATOR:** the generator's five
  import-time control blocks read the LIVE `sec-funds.json`, so a registry
  refresh can make them stale — the `merge-name-test` shape. `sec-tickers-test`
  instead asserts the COMMITTED table (`Fidelity Worldwide Fund` -> **FWWFX**,
  `comparable === false`), so a later regen that stops producing it reddens CI.
  `docs/accuracy-log.md` 2026-10-10 (16:4xZ).
- **SHIPPED 2026-10-10 10:4xZ — THE ISSUER CELL'S CUSTODIAN WORDS BLOCKED THE
  HOUSE IT CARRIES: 6,441 published rows / 1,674 plans / 2,386,291 ppl gain an
  ASSERTED symbol** (4,664 -> 11,105 rows, 3,213,379 -> 5,599,670 ppl), table
  2,766 -> 5,749 keys, **ADDED 2,983 / REMOVED 0 / CHANGED 0, SWAPS 0, LOSSES
  0**; one surface by construction, fee cannot move (`star` stays false),
  `PARSER_VERSION` stays 203. Cost: the table every visitor downloads goes
  31,621 -> **53,173 bytes gzipped**.
  **TWO MECHANISMS:** `resolveFaithful` prepends the issuer IN FULL, so a
  custodian's own word `Trust` makes `resolve`'s `pooled` test read the row as a
  COLLECTIVE TRUST (`Vanguard Fiduciary Trust` -> nothing, bare `Vanguard` ->
  VINIX); and `Group`/`Company`/`Fiduciary` are left as unexplained leftovers.
  The reduction is REGISTRY-ATTESTED (longest leading 1-3 token manager phrase,
  longest first) and not a vocabulary.
  **THE PINNED HAZARD FIRED AND ONLY READING FOUND IT: unguarded, the arm
  asserted a registered fund on 30 keys whose issuer cell is `VALIC variable
  annuity accounts`** (`Core Bond Fund` -> VCBDX). ***The accidental protection
  it removed was the very leftover-token behaviour it exists to remove.*** Swaps
  0, losses 0, every fixture green and a seeded uniform draw 16 of 16 correct —
  it took a draw aimed at the sub-population BY NAME (75 keys whose issuer
  carries insurance vocabulary, all read). *A uniform draw over 3,018 keys will
  not reliably surface 30 of them.*
  **TWO REFUSALS, BOTH STRUCTURAL:** the cell names SEVERAL FIRMS
  (slash-separated) — **67 cells / 404 store rows where it is the only
  protection**, members `Principal/BlackRock`, `Capital Group/American Funds`,
  `BlackRock iShares/PGIM`, named cost 176 `FRANKLIN/TEMPLETON` rows; and the
  **STORE ITSELF** attests the house as selling through a wrapper (3 houses from
  1,506 declaring cells: `lincoln`, `college`, `valic`), which needs no brand
  list and survives renames. The generator THROWS if the pre-pass ever flags one
  of the ten houses the gain rests on, and the control was run both ways.
  **A THIRD REFUSAL WAS DELETED AS DEAD CODE, PROVED NOT SAMPLED:** a
  vehicle-declaration guard is UNREACHABLE because the pre-pass is
  SELF-PROTECTING — a declaring cell puts its own leading house into the set.
  `houseCore` is a pure function of one string, so over all **15,685 distinct
  issuer cells it fires on 136 and changes the answer on 0.** Second instance in
  two days of *a condition unreachable by construction is worse than an inert
  one*, after `wrapRepair`.
  ***AND MY FAILING PIN WAS TESTING AN INCONSISTENT WORLD:*** `Prudential
  Separate Account` failed its must-refuse pin only because the harness
  hardcoded the platform set while production DERIVES it from that very cell.
  **When a guard reads a set production derives from its own input, a fixture
  must derive it the same way or it tests a state that cannot exist.**
  **CORRECTS TWO OF MY OWN CLAIMS:** 04:4xZ's *"the control proves
  `lookupTicker` reads this issuer"* and *"the discriminator is the HOUSE's
  POSITION"* are both about the WRONG RESOLVER — the SEC matcher returns nothing
  for the defect row AND both sibling controls, which resolve through
  `fund-er.js`. And H&P's motivating row now resolves **VINIX\*, a COMPARABLE**,
  so it is outside its own repair — second consecutive ship of which that is
  true. Peet's row correctly does NOT move (its blocker is the CONTRACTION).
  **BONUS the queue did not predict:** ~20 gains are the `NYLI` family
  (MLRSX/MHYSX/VREQX), closing the 06:1xZ retired-brand item — `sec-funds.json`
  IS the source a rename needs. **The 40 surviving insurance-issuer gains were
  all read** and every one states a SHARE CLASS, which the record's own rule
  settles: a separate account has none.
  **TETHERED: `scripts/house-core-test.mjs`** in `site-test`, slicing the arm and
  supplying a FROZEN platform set so drift cannot redden it. 7 must-reduce, 8
  must-not-reduce, 2 single-protection mutations drawn FROM the store (never
  `VALIC/SunAmerica`, protected twice), plus the unreachability invariant.
  `docs/accuracy-log.md` 2026-10-10 (10:4xZ).
- **FOUND BY THE 04:07 DRAW, SIZED NOT SHIPPED — THE HOUSE IS ONLY IN THE
  ISSUER CELL: no ticker and a generic fee, with the CONTROL IN THE SAME MENU.**
  Helmerich & Payne (8,479 ppl) publishes `Institutional Index Fund Inst'l
  Shares` · iss `Vanguard Fiduciary Trust` · typed `Mutual fund` at
  **$118,760,710, 13.0% of its menu**, with NO ticker and **0.1** where VINIX
  really costs ~0.035. ***The control is two rows away under the IDENTICAL
  issuer:*** `Total International Stock Index Fund` publishes **VTIAX at 0.09**
  and `Total Bond Market Index Fund` **VBTLX at 0.05** — so `lookupTicker`
  demonstrably reads this issuer and the blank is OURS. Two shapes fail in that
  one menu: a clean issuer with the house absent from the name, and an issuer
  cell reading **`Company Admiral Shares Vanguard Fiduciary Trust`**, a
  column-shift WELD carrying a share-class designation that `weldRepair(f.iss,
  ISS_EV)` cannot reach (it repairs a lost SPACE, not a rotation).
  **MY HYPOTHESIS WAS THE APOSTROPHE AND IT IS REFUTED:** over all 1,876
  published+served rows carrying one (`inst'l` 929, `int'l` 739, `gov't` 198,
  `nat'l` 28), **647 ALREADY publish a ticker, 1,229 resolve nothing either way,
  and expanding it gains EXACTLY 0** — the resolvers handle it already, and the
  647 are why the zero is honest rather than a query artifact.
  **AND MY MUST-SEE PIN MATCHED THE WRONG ROW, printing `must-see ok` while the
  screen was unscoped:** keyed on the NAME, which many plans file, it caught
  **Bway Corporation's** copy — which publishes **VINIX at 0.02** and is the
  external control, the OPPOSITE of the defect. ***A pin keyed on a shared
  STRING does not identify a ROW: key it by ack.*** It also handed over the
  cause for free — Bway's name carries `Vanguard` and resolves, H&P's does not
  with the same share-class spelling, so the discriminator is the HOUSE's
  POSITION and not the abbreviation. **Split three ways:** the missing ticker is
  one-directional coverage with an internal witness (shippable); the FEE is the
  owner-gated family, where 0.1 must be WITHDRAWN rather than corrected because
  `fund-facts.json` has no VINIX figure; the welded issuer needs a rotation arm
  the record refused once for that column, since the only repair there was a
  strip and a strip truncates the firm. `docs/accuracy-log.md` 2026-10-10
  (04:4xZ).
- Unverified costs of the 15:0xZ Vanguard change, recorded as inferences: 386
  rows / 30,686 ppl newly ASSERT where the issuer names an insurance platform
  (against 1,575 rows that already assert that way — pre-existing, cause located
  in `fundTickerInfo`'s `wrapped` test reading the NAME while `lookupTicker` asks
  the bare name), and 140 rows / $987,688,869 reading `Vanguard Target Return
  <vintage>` as a garble of Target Retirement.
- **SHIPPED 2026-10-09 16:0xZ as `isLoanAccountRow` — 371 rows / 339 served
  menus / 2,400,533 ppl / $538,248,498 stop being published as a menu choice, 3
  crawlable pages / 266,168 ppl.** `shownType` is the ONLY cell that moves:
  verified independently before push against 014e5892's own app.js through both
  copies of `renderRow`, narrowed to the 2,306 rows where the predicate fires
  (a superset by construction) with a 4,305-row control over untouched rows —
  **372 moved, all on `shownType`, name 0 / tk 0 / er 0 / star 0, TICKER
  withdrawn 0, FEE withdrawn 0, control differs on 0.** That check was not
  optional: `loanAcctRow` feeds `loanRow`, which GATES `lookupTicker` and
  overrides `tk` outright. **95 rows had a FALSE VEHICLE TYPE withdrawn**
  (`Mutual fund` 29, `Pooled separate account` 28, `Stable value / GIC` 25).
  **THE LABEL IS THE FILING'S OWN WORDS, and only the filings could say so:**
  four were read, and Packaging Corp's, Kohl's and KPH Healthcare's all nest
  these rows under the attachment's own section heading **`Participant Loans`**
  — our parse keeps the Northern Trust export's COUNTRY CAPTION and drops the
  section heading, the one cell that said what the row is. Kroger files it at
  par = cost = current value, which is a loan receivable. *"Names no specific
  fund" would have been FALSE* — these filings name exactly what the row is.
  **DO NOT CARRY the entry below's framing:** screening the country caption
  ALONE reads **115 rows / 2,424,992 ppl / $14.5B** whose largest members are
  REAL funds the caption merely prefixes (HCA's `… MFB NT COLLECTIVE AGGREGATE
  BOND INDEX FUND - LENDING`, $3.05B at 0.05; Honeywell's publishing **SMMD**).
  *The caption is evidence about the DOCUMENT, not the holding, so it can
  trigger an arm and can never be one.* Four conditions were deleted for
  blocking 0 rows, and a first-draft SPONSOR-NAME strip was refused for making
  the verdict depend on WHICH PLAN IS VIEWING. **Named residue, conservative:** a
  recordkeeper brand in front of the same line keeps it (`VALIC Loan Collateral
  Fund` ×11, `TIAA Plan Loan Default Fund` ×10) — needs a brand witness.
  `docs/accuracy-log.md` 2026-10-09 (16:0xZ).
- **FOUND BY THE 15:07 DRAW, SIZED NOT SHIPPED — A TABLE ROW PUBLISHED AS A FUND
  NAME: 163 rows / 73 entries / 75 plans / 115,586 ppl / $408,613,563, of which
  only 6 are already qualified and 43 publish a TICKER and 60 a FEE off the
  debris** (38 at ≥5% of their own menu). The witness is structural: a published
  name carrying TWO OR MORE comma-grouped numbers is a current-year and a
  prior-year COLUMN, and no registered fund is named by two large comma-grouped
  figures. Largest row `40,714 — 40,714 40,714 — VANGUARD FIDUCIARY EXT MKT` at
  **$167,418,000**; Republic National (15,199 ppl) publishes `$ 1,990,313 3211
  p200 $ 28,445,571 3221 p227 …` at **18.8% of its menu / $36,321,498**.
  **NOT SHIPPED BECAUSE THE CLASS SPLITS AND 117 OF THE 163 HAVE NO DIAGNOSED
  CAUSE YET** — my family classifier assigned only 46, and it failed because it
  keyed on the ISSUER CELL being populated where the big rows carry the fund name
  INSIDE the damaged string (*a classifier keyed on a field measures the field*).
  That is also why 37 of those 117 resolve a CORRECT ticker: `Fund Investment
  Company Fidelity 500 Index Fund 236,722.144 shares of Registered 36,475,39`
  publishes **FXAIX at 0.015** — symbol right, name unreadable, legibility and
  not a false claim — while Republic National's row is pure debris. A blanket
  qualification would suppress both, and *a row that names nothing and a row
  whose name we mangled are two classes.* Next step is READING the 117, not
  widening a shape test. The dominant family is a parser defect (column welding /
  region selection) needing a bump: owner's call.
  **DO NOT CARRY the exact-equality witness as the size — it is a SUBSET of 2
  rows / 1 plan and is blind to one of the three rows of its own motivating
  menu**, and before an own-value refusal it was dominated by $1-NAV MONEY
  MARKET rows whose share count equals their value as ARITHMETIC (L Brands'
  `85,408,028 - shares` publishes VMFXX correctly).
  **THE 117 WERE READ 16:3xZ AND THE CLASS CORRECTS TO 162 ROWS, not 163:** a
  comma-separated YEAR LIST is a false positive of the witness (`Fidelity
  Freedom, 2020,2025,2030,…` matches on `020,2025`), 1 row / 127 ppl. Ten shapes,
  and the remedy SPLITS THREE WAYS — the `VANG TARGET RET`/`FID CONTRAFUND` and
  `Blue & Co 401(k) Plan <TICKER> <name> <value>` families publish CORRECT
  tickers and fees and need their NAME repaired; the FAIR-VALUE HIERARCHY and
  note-table families name no fund and need qualifying (**2 are already
  qualified**, so the shipped guard reaches part of it); and one row needs a
  WITHHOLDING. *A row that names nothing, a row whose name we mangled, and a row
  that names the WRONG fund are three classes.*
  **A SECOND SCREEN OF MINE WAS REFUTED 9 OF 9 — do not rebuild it:** "an
  ASSERTED symbol whose house word appears nowhere in the name or issuer" returns
  9 rows and all 9 are correct, because `VANG` and `FID` are the filer's house
  ABBREVIATIONS. It also cannot see its own motivating case.
  **THIRD NAMED INSTANCE OF THE CLOSED CVS TWO-FUND CLASS, found there:**
  `Franklin Dynatech Fund s 2,916,933 $ 2,787,09s Vanguard Federal` publishes
  **VMFXX at 0.11 on $1,887,836, 10.5% of its menu** — two funds welded through
  OCR garble, the resolver taking the TRAILING one, so a Franklin growth fund is
  published as a Vanguard money-market fund. `docs/accuracy-log.md`
  2026-10-09 (15:5xZ) and (16:3xZ).
- **ORIGINAL SIZING, kept for the two sub-populations it correctly refuses —
  THE KROGER LOAN ASSET, MEASURED 2026-10-02.** Published
  rows whose cleaned name carries loan vocabulary and which NO shipped loan
  predicate reaches (all are anchored on the name BEGINNING with the loan
  words, the anchor that keeps `Bank Loan Fund` safe): **722 rows / 625 plans /
  4,537,997 ppl / $1,651,174,135.** It is NOT one class. 5 rows resolve a REAL
  fund (`Invesco Senior Loan ETF`) and 160 rows / 746,258 ppl are real
  SECURITIES wearing the word (ten `FEDERAL HOME LOAN BANK OF …` agency bonds
  at 45,161 ppl, `LOANS SECURED BY MTGES-RESID.`) — both must be left alone.
  **The narrow, clean subset is the custodian's country roll-up caption: 11
  rows / 18 plans / 1,506,159 ppl / $500,411,091** — `Other United States - USD
  &&&KROGER LOAN ASSET` ($142,816,695, 2.2% of its menu; Kroger's own plan is
  262,794 of the trust's 674,716), plus Marriott ($125,071,506), HD Supply,
  Coca-Cola, WK Kellogg, McDonald's, Schlumberger, PaineWebber, UBS PR, Sunchem
  and `KOHL'S LOAN ACCOUNT` (the one with no `&&&`). A second family is the
  plan-loan accounting line: **359 rows / 329 plans / 1,219,186 ppl**
  (`Plan Loan Default Fund` ×194, `Loan Collateral Fund` ×76, `Loan Escrow
  Fund` ×16). All publish no ticker and no fee, so the harm is the CLAIM alone.
  `docs/accuracy-log.md` 2026-10-02 (18:2xZ).
- **`scripts/merge-name-test.mjs` EXITS 0 — RE-MEASURED 2026-10-09 14:3xZ, AND
  THIS ENTRY HAS NOW GONE STALE THREE TIMES IN BOTH DIRECTIONS** (0 → 1 → 0),
  which is itself the point: *a queue entry records what was true when it was
  written.* The file now handles the hazard honestly rather than failing — it
  sets `process.exitCode = 1` for ANY control that goes decorative.
  **THE LAST EXEMPTION IS GONE AS OF 2026-10-09 14:4xZ, AND THE PRESCRIBED
  FROZEN FIXTURE COULD NEVER HAVE BUILT IT.** The both-halves PRE-FILTER was
  labelled decorative rather than claimed; `merge-4i`'s own comment says it is
  subsumed **by construction** (both disjuncts force `w >= 3` whenever
  `joined >= 1`, which holds for any string drawn from the column the maps are
  built from), so a fixture where dropping it changes an answer would pin
  behaviour production cannot reach — the `ExxonMobil` trap in reverse, and the
  **third** queued prescription wrong about WHETHER rather than about the
  symptom. What shipped is an assertion of the unreachability over all **15,544
  distinct RAW issuer values** (raw, not the lowercased keys, which answer 0 by
  construction): **the pre-filter changes the answer on 0**, and the check
  prints the strings and exits 1 if that ever stops being true.
  **Its own positive control FAILED FIRST and was right to:** `ExxonMobil` is
  out-of-population but its halves are attested **5 and 5**, so the pre-filter
  is not what refuses it — ***a probe chosen because it is out-of-population is
  not thereby a probe the condition under test refuses.*** The probe is now
  CONSTRUCTED from the store each run (weld a real spaced issuer at a seam with
  a half attested <3; 1,398 candidates exist) because a hardcoded one would rot
  on the next DOL refresh and go quietly inert.
  **0 decorative controls, exits 0, 33 seconds — and STILL OUT OF CI on
  purpose:** every pin's verdict is read off live store attestations and this
  test's status has flipped three times on drift alone, so CI-safety means
  freezing the evidence the pins read, which is named and not done. A gate that
  reddens on a refresh with nothing wrong is the habitually-red gate that hid
  ten `site-test` failures. `docs/accuracy-log.md` 2026-10-09 (14:4xZ).
  **THE ORIGINAL DIAGNOSIS, which is what made it worth recording (2026-10-02
  20:0xZ):** The failure is the **ISSUER arm's
  `iss-noshipped` control reading 0 of 32** where the record says 1, and the
  file correctly calls its own control decorative.
  **The arithmetic:** the control's case was `AllianceBernstien → Alliance
  Bernstien`, and the issuer column today holds **`AllianceBernstien` 0,
  `Alliance Bernstien` 7**. #547's issuer repair shipped, ran, and removed the
  damaged spelling — and the control's evidence maps are built FROM the store.
  With `joined` at 0, disjunct (2)'s `w > joined * 3` became `7 > 0` = TRUE, so
  the case flipped from "repaired by (1) only" to "repaired by both" and the
  control for (1) can no longer fail. ***A repair arm that runs on every merge
  destroys the evidence its own negative control depends on*** — every arm in
  that file will go this way once it has done its work. Fix: a FROZEN fixture
  instead of the live store. **It runs in no workflow, and must stay out of CI
  until green — a red gate is worse than no gate.** *A queue entry records what
  was true when it was written, and a corrected entry can go stale too.*
- `scripts/map-test.mjs` fails IN THIS SANDBOX at HEAD with
  `ERR_CERT_AUTHORITY_INVALID` on a page resource — identical with a diff
  stashed and applied, so it is an outbound-TLS property of the sandbox and not
  a repo defect. CI is where it settles.
- **SHIPPED 2026-10-04 04:4xZ — THE ISSUER GATE NOW TESTS ITS OWN PREMISE: 20
  rows / 18 plans / 245,810 ppl / $51,048,548,123**, name 0 / ticker 0 / fee 0,
  2 crawlable pages, site-test #162 green, live on main (`bf3d2132`).
  **3M publishes `Common/collective trusts` · issuer `Investments measured at
  NAV` · type `Collective trust` at 74.7% of its menu, $18,418,583,395, to
  40,574 ppl** — the same empty answer in three columns. GM 66.4% / $15.8B
  (65,343 ppl) and 63.6% / $6.2B; Union Pacific 60.9% / $8.1B; Baker Hughes
  15.5% / $1.86B; Goodyear and Cooper Tire on seven rows at 52.1-90.4%.
  **THE GATE'S REASONING WAS RIGHT AND ITS TEST WAS INCOMPLETE:** the page
  prints `issuer · name`, so a row with an issuer "reads as a named holding" —
  but it asked whether an issuer is PRESENT, never whether the issuer NAMES A
  FUND.
  ***READING THE DATA SHRANK MY OWN PLANNED INSTRUMENT TO ONE TOKEN.*** The
  queue asked for "the shipped predicates PLUS the Schedule H caption
  vocabulary", i.e. something wider. Of the 781 rows behind the gate, **19 have
  a generic issuer (the NAV-caption family) and carry $51.0B of the $81.4B**,
  while **762 are the gate WORKING** — the issuer holds `Vanguard Mid Cap Index
  Admiral`, `Longview Core Bond Fund`, `UBC Russell 3000 Index Trust`, `PACIFIC
  LIFE`, `Voya Institutional Trust Company`. A wider net would have qualified
  all 762. *The queue asked for a wider instrument and the data asked for a
  narrower one.* Only `isGenericTypeName` fires; `hasNoFundIdentity(iss)`
  reaches 0, kept because the call site already builds the composition.
  **THE NARROWING WAS A SUPERSET BY CONSTRUCTION:** old `!iss`, new `!iss ||
  isGenericName(iss)`, so a verdict can move only where `isGenericName(iss)` is
  true — 195 candidates, 20 move, discharged on 1,730,475 excluded rows at
  1-in-400 with **0 differing**. The first attempt rendered every
  issuer-carrying row under both copies and did not finish: *not
  patience-limited but unnecessary.*
  **STILL OPEN, and the 03:3xZ measurement stands for it:** of the 961 rows
  called generic by our own parser yet presented as a fund, these 20 are fixed;
  **762 are correct**; 181 employer-stock and 2 subtotal rows are correct; and
  **REMEDY (a) SHIPPED 2026-10-04 06:0xZ as `isLabelOnlyName` — 147 rows / 126
  plans / 1,232,895 stored → 1,082,596 reader-facing ppl / $52,004,779,703,
  name 0 / ticker 0 / fee 0 / row membership 0, 13 crawlable pages / 387,628
  ppl.** Providence Health stops publishing `Registered investment company
  funds` at 48.0% of a menu ($12,474,349,571); Trinet HR III/IV `Registed
  Investment Co.` to 280,299 readers; 3M a bare `companies` on 25 rows
  ($14,372,175,818); Nacco and Hyster-Yale `Trust Company` at 42.5% / 29.8%.
  **DO NOT CARRY the queue's own 88 rows / 707,208 ppl** — that was a
  `/regist/` screen, and *a count keyed on a vocabulary measures the
  vocabulary*. **NOR the general form's 611 rows / 1,991,593 ppl**, which merges
  five remedies; requiring EVERY word to be a label blocks 57 rows / 174,038 ppl
  of welded vintages, real designations, OCR debris and trailing joiners, all 43
  blocked names read. **A THIRD display-only predicate on purpose:
  `merge-4i.mjs:1394` guards its share repair with `isGenericTypeName(head) ||
  hasNoFundIdentity(head)`, so widening either would silently refuse more NAME
  REPAIRS.** It is **INJECTED INTO `isNamelessFundRow`**, never a parallel
  disjunct, because seven of the rows it reaches are EMPLOYER STOCK — Altria's
  bare `Shares` carries ticker MO on $1,456,691,207 — and only that function's
  early returns spare them; *where a predicate is composed decides what protects
  it*, and the flat screen counted six of the seven.
  **THE PAGE CAUGHT A HALF-SHIPPED ARM:** the first page-reference spelling took
  singular `(page 166)` only, so the regenerated page qualified National Rural
  Electric's $225,158,578 row and left `Common Collective Trusts (Pages
  165-166)` — **$9,284,475,171, 48.6% of its menu, the LARGEST row on the same
  page** — unqualified two rows above it. The wide spelling adds exactly that
  one row and leaves three sibling captions out (`Stocks`/`Securities` by the
  label condition; a POSITION count is not a pointer). *One of two spellings of
  a caption family is worse than neither.*
  **REMEDY (b) IS CLOSED 2026-10-04 08:1xZ — THE STRIP IS ~10x HARMFUL AND
  CANNOT SEE ITS OWN MOTIVATING ROW. Do not retry it.** Of 31,041 rows / 14,752
  plans / 29,191,199 ppl surviving both witnesses: **ticker LOST 6,809 rows /
  6,563,659 ppl and fee LOST 7,073 / 5,946,601**, against ticker gained 686 and
  fee gained 567. **DO NOT CARRY the queue's own 235 rows / 390,978 ppl.**
  Read largest-first the survivors are real funds cut through the middle, because
  **`T.`, `Retirement` and `500` are all "complete labels" to
  `hasNoFundIdentity`** (its filler list holds single letters, `retirement` and
  `\d{1,3}`): `T. Rowe Price Small Cap Value Fund I` splits at `T.` for Paychex
  (661,036 ppl) and **Costco (279,798 ppl) on thirteen correctly-asterisked
  `~TRR*X` rows**; Express Services (400,441 ppl) loses ticker AND fee on five
  target-date rows (`Retirement 2030 Fund` TRRCX 0.55 → nothing); `500 Index
  Fund` keeps FXAIX but its fee goes **0.03 → 0.1**, manufacturing the
  one-ticker-two-fees defect. Two controls fired in opposite directions: **CHS,
  the motivating row, is BLOCKED** (`PRIN SHORT-TERM INCOME` resolves to nothing
  and is no other plan's whole name) while **`The Investment Company of America`
  SHIPS as `America`** (attested 5× by junk rows).
  **THE CHS ROWS REMAIN A REAL DEFECT WITH NO INSTRUMENT** — 7 rows / 90,476 ppl
  needing a REGISTRY witness (`fund-facts`), not a wider screen.
  **(c) RE-MEASURED 2026-10-04 12:2xZ, AND THE RECORDED FIGURE IS SUPERSEDED:
  572 escaping rows / 199 plans / 518,131 ppl, not 297 / 96 / 252,235.** Of the
  1,228 published rows whose SHOWN name carries a `regist` string, 656 publish a
  ticker or a fee or are already qualified. The 572 that escape are attributed,
  no unknown left to rest: **405 rows / 164 plans / 304,355 ppl** START with the
  label (that is remedy **(b)**, CLOSED as ~10x harmful — CHS's ten rows at
  90,476 ppl are its bulk); **163 rows / 37 plans / 155,819 ppl** carry a
  trailing label run the shipped vocabulary cannot reach, of which the real
  members are Touro's `… companies 693` (a trailing NUMBER defeats the
  end-anchor) and True Mfg's parenthesised `(Registered Investment Company)`;
  2 rows are Pfizer's `New York registry shares`, a REAL instrument and a false
  positive of the screen's own vocabulary; 2 are employer stock, correct.
  **MY FIRST RE-MEASUREMENT WAS WRONG AND SAID 630** — it screened the STORED
  name and classified the string `renderRow` was handed, but **the page cleans
  UPSTREAM of the slice** (`cleanCostMarkers`, app.js:2555) and shipped
  `TYPE_SUFFIX` already strips a complete `Registered investment companies`
  suffix. *Asking the shipped cleaner directly is what exposed it.* And the
  bucket's single largest member turned out to belong to no suffix class at all
  — it is American Airlines' $9.4B sentence row, now shipped.
  `docs/accuracy-log.md` 2026-10-04 (12:3xZ).
  `docs/accuracy-log.md` 2026-10-04 (08:1xZ).
  **AND NAMED RESIDUE from (a) — CLOSED 2026-10-04 23:2xZ, AND THE PRESCRIPTION
  WAS WRONG.** The entry read "`Investment in`/`Investments in` (New York Life,
  14 rows / ~71,000 ppl) are truncation fragments blocked by the every-word
  condition — adding `in` is a measurement, not a free widening." The
  measurement was taken and came back clean (**superset by construction, 3,528
  published rows containing `in` as a token; verdict moves on 8 rows / 3,901 ppl
  / $76,566,403**, all three names read: `Investments in` ×5 Beauchamp
  Distributing, `Investment in` ×2 Elo, `Shares in` ×1 Fiber Instrument Sales)
  — **and shipping it threw `lib-disclose`'s own import-time control, because
  `Investment in` is a must-KEEP PIN.** The pin wins: these are TRUNCATED names,
  and the recorded position for that bucket is **reconstruction, not
  suppression**, because qualifying the row publishes *"the filing names no
  specific fund"* about a filing that DID name one. ***A row that names nothing
  and a row whose name we cut in half are two classes, and one label cannot
  serve both.*** Reverted, nothing pushed. **DO NOT CARRY 14 rows / ~71,000 ppl
  (New York Life)** — no New York Life row is in the moved set.
  **THE RULE THIS EARNS: before acting on a queued prescription, GREP THE
  FIXTURES FOR THE MOTIVATING STRING.** A pin is newer evidence than the entry
  in one specific way — somebody already considered this exact string and
  decided against it, with a reason attached. One grep would have saved the
  whole ship. `docs/accuracy-log.md` 2026-10-04 (23:2xZ).
  **THE ISSUER-CELL QUESTION IS ANSWERED 2026-10-04 13:4xZ, AND THE ANSWER IS
  NO: 396 candidate rows / 36 plans / 47,885 ppl, verdict moves on 0.** Measured
  as a superset by construction (widening the gate's issuer disjunct can only
  qualify MORE rows), and it moves nothing because **wherever the issuer is
  empty of meaning the NAME is a real fund**, so the name test correctly
  refuses. The gate stays on the narrower `isGenericName` by measurement rather
  than deferral.
  **BUT READING THE ROWS THAT "NO" LEFT BEHIND FOUND A REAL DEFECT, NOW SHIPPED
  — a DANGLING PREPOSITION published as a fund's ISSUER: 448 rows / 42 plans /
  167,416 ppl / $1,154,493,048**, 4 crawlable pages. Both surfaces compose
  `issuer · name`, so Ashland published `Shares of · VANG WINDSOR II ADM` on
  **$98,806,045, 6.6% of its menu**, while that row's own VWNAX and 0.3 fee were
  correct; **283 of the 448 publish a ticker and 333 a fee**, which is the proof
  only the attribution was noise, and **0 were already qualified**.
  `isNonIssuerCell` is case-insensitive and ANCHORED AT BOTH ENDS — seven
  furniture strings of the store's 15,683 — and ticker/fee cannot move BY
  CONSTRUCTION because `lookupTicker` reads `f.iss` at its own call site 1,500
  lines earlier.
  **DO NOT CARRY MY FIRST SCREEN'S 1,199 ROWS:** it used `/i` on the
  trailing-joiner test, so a trailing capital `A` read as the article and it
  swept in `Leidos Stable Value, A` ($650,763,893), `SSGA S+P 500 INDEX SER A`
  (=SSSYX, $606,941,903), `Corebridge Separate Account A` and `Wilmington
  Trust, N.A` — the trap `DANGLING_TAIL` documents forty lines above where I
  was working. **STILL OPEN, and it must NOT be suppressed: the TRUNCATED
  bucket, 388 rows / 103,689 ppl** (`Voya Retirement Insurance and`, `Capital
  Bank and`, `The Vanguard Group of` on =VIIIX / $232,941,827) — a real entity
  cut off mid-name, where suppression would LOSE an identifiable insurer and the
  remedy would have to be reconstruction. `docs/accuracy-log.md` 2026-10-04
  (13:4xZ).
  **AND TWO ORACLES OF MINE WERE REFUTED THERE — do not rebuild either.** (1) A
  generate-and-test repair oracle is **intractable** (~670,000 candidates per
  30-char name × 241,113 names ≈ 1.6e11 predicate calls); the right instrument
  is edit distance against the vocabulary's own PHRASES, unreachable while
  `isGenericTypeName` is a compiled regex. (2) Expanding `inv.` → `Investment`
  gave **9 false positives of 21 rows** — `2040 INV` is a target-date fund's
  INVESTOR share class. **And the predicate is NOT exact-phrase:** `Registeed
  Investment Company` is ACCEPTED (a stemmed `regist` arm), `Registered
  Investment Co.` REJECTED — so the old queue entry's row tripped the
  ABBREVIATION, not the spelling it was filed under. ***Read the shipped
  guard's SURFACE, not its description — including your own.***
  `docs/accuracy-log.md` 2026-10-04 (03:3xZ), (04:4xZ) and (06:0xZ).
- **CLOSED 2026-10-02 — it was promoted on 2026-10-01 and this entry was written
  about the superseded copy.** `scripts/apppath.mjs` IS the instrument: tracked,
  slicing the whole per-row block, and it hands out the individual resolvers via
  `buildRenderer().fns`. **A measurement script imports THAT path.** Anything
  named `apppath` under `scratchpad/` is a session artifact — the directory is
  gitignored and has been wiped twice — and a figure measured through one is
  worth nothing until re-measured through the tracked harness.
- The data files the site fetches (`plans-list.json`, `plans-index.json`,
  `mtias.json`, and the on-demand shards) are **deliberately unstamped** by
  `scripts/stamp-assets.mjs`. Stamping them needs app.js to pass the stamp
  through to its own fetches.



---

## APPENDIX — the method rules in full, as they stood before the 2026-11-05 condensation

The live `CLAUDE.md` carries every one of these rules in condensed form (425
lines against 1,122). **This is the uncut text**, kept because each rule's own
case is the evidence for it, and a rule read without its case tends to be
applied mechanically — which this record has itself recorded as a failure mode
twice. Read a rule here when you are about to act on it and the condensed line
leaves the mechanism unclear.

### Method rules, each earned and each already paid for once

These outlived the versions that produced them. The accuracy log has the case.

- **THE `sec-tickers.js` REGENERATION IS A WORKFLOW DISPATCH, NOT A FOREGROUND
  THIRTY MINUTES (2026-10-16).** `.github/workflows/sec-tickers.yml`, dispatch
  only: it regenerates, DIFFS THE KEY MAP (printing every REMOVED and CHANGED
  key in full), re-derives the stamp, runs `sec-tickers-stamp-test` and
  `sec-tickers-test`, and commits only if anything moved, rebasing rather than
  forcing. **Dispatch it the moment `sec-tickers-stamp-test` goes red and carry
  on with the cycle** — that gate is the trigger, which is why the workflow has
  no push trigger of its own (one would fire on every frontend commit and race
  the session's pushes). The regeneration is **30 minutes of CPU, not 20**, and
  this container grants a background process CPU only while a turn is active, so
  running it in-session cost 15+ polling turns of the one resource this file
  names as genuinely scarce. Runners are free here and measured so.
  `docs/accuracy-log.md` 2026-10-16 (16:1xZ).
- **A CAPTION THAT LOOKS LIKE FURNITURE CAN BE THE PAGE'S ONLY WITNESS FOR A
  CLAIM IT MAKES ABOUT THE ROW (2026-10-16).** A benefit-responsive caption
  welded in front of a stable-value product's own name was sized at 951,311
  readers and prescribed as a STRIP. The composition with the shipped caption
  predicates came back clean, and the differential through both copies of
  `renderRow` refuted it on two columns the sizing never asked about: **55 rows
  newly published the owner-gated fabricated 0.35 on $199,219,334**, because
  `fund-er.js` is a NAME table and the caption was what kept its stable-value
  pattern off the row; and **25 rows went from a true `Investment contract` to a
  false `Mutual fund`**, because that caption is the only evidence the page has
  for the vehicle and without it the row falls back to the filer's wrong type
  cell. Ticker 0, asterisk 0, row membership 0 — *so a strip can be net harmful
  while moving none of the three cells this record already says to check.*
  **Price every name strip through the TYPE and FEE columns**, and note the
  inverse of the recorded `gicRow` family: there a blank type cell DEFEATS a
  suppressor, here the name is what SAVES it. `docs/accuracy-log.md` 2026-10-16
  (19:3xZ).
- **A JOB LOG IS READABLE — THROUGH THE GITHUB MCP SERVER, NOT THROUGH `gh`
  (2026-10-16).** `gh api repos/…/actions/jobs/<id>/logs` refuses the blob
  redirect GitHub serves logs from, and that was written down here as a property
  of the container; it is a property of ONE client.
  `mcp__github__get_job_logs` with `return_content: true` (and `tail_lines`)
  returns the text, which is the only way to read a workflow's own printed
  evidence — the `sec-tickers.yml` key diff above being the case that matters.
  *When one client cannot fetch something, ask whether another client in the
  same session can before recording the environment as unable.* Large logs
  exceed the tool's output limit and are saved to a file; grep that file rather
  than re-fetching.
- **RE-DERIVE THE CACHE-BUSTER *AFTER* THE `sec-tickers.js` REGEN, NEVER BEFORE
  IT (2026-10-12).** `sec-tickers.js` is a STAMPED asset and the regen rewrites
  its `SEC_TICKERS_CODE` line, so a stamp taken before the regen is stale **by
  construction** — `site-test #217` went red on step 16 for exactly that, with
  the stamp reading `107e46d2` where the regenerated asset hashes to
  `51936438`. ***And the cost is not one failed check: steps 17-20 SKIPPED***,
  so the Playwright install, the smoke test, the map test and
  `sec-tickers-stamp-test` itself never ran — this file's own *a red gate early
  in a job is not one failure, it is a job that stopped* met on the very gate
  that enforces stamping. The order for a ship that moves the fingerprinted
  slice is therefore: edit, regenerate the twin, **regen the table, THEN
  `node scripts/stamp-assets.mjs`**, and re-run the smoke test afterwards
  because it loads the asset the regen rewrote. `--check` is the one-second
  confirmation and it belongs immediately before the commit, not before the
  regen.
- **A COMPOSED GATE'S ARMS ARE NOT ALL IN THE FILE YOU ARE EDITING — AND ONE OF
  THEM IS THE PARSER'S (2026-10-12).** Sizing a new disjunct of
  `isScheduleHCaption` at 39 reader-facing rows, I asked every display
  predicate in `lib-disclose.mjs` whether it already reached the class, got
  `false` from all of them, and was wrong by **2.6x**: `isNamelessFundRow` ends
  `return !!isGenericName(name)`, that callback is composed at the two render
  call sites, and one of its arms is `isGenericTypeName` **imported from
  `lib-4i.mjs`** — which already qualified the four largest names in the class,
  including the motivating string (24 rows / $167,946,996) and a $486,386,519
  row. ***A grep of one file's predicates is not a question about the
  composition***, and the arm that wins may live in a file this record forbids
  widening. The instrument that gets it right is the one already prescribed —
  render the row through both copies of `renderRow` — so reach for the
  differential BEFORE the predicate screen, not after it.
- **AND ASK WHETHER YOUR ARM IS THE *REASON*, NOT WHETHER IT FIRES
  (2026-10-12).** A predicate can be true for strings an earlier arm already
  reaches — for the contract arm that is a deliberate subset property — so a
  screen keyed on "does my arm answer true" collected `Investments in`, `VALUE`
  and `Investment in`, none of which contains the word the arm is about. Key it
  on `mine(nm) && !everythingBefore(nm)`. *The same error as the headline one
  above, in my own instrument, one hour later.*
- **A FIXTURE LOOP BELONGS BELOW THE FUNCTION IT TESTS WHEN THAT FUNCTION IS
  SLICED INTO app.js (2026-10-12).** `gen-generic-twin` slices from
  `const CAPTION_WORD` to the end of `isScheduleHCaption`, so an import-time
  assertion written ABOVE that function is SHIPPED TO THE BROWSER — where a
  throw does not report a stale vocabulary, it stops app.js loading and the
  whole page goes. Every other fixture loop in that file is below its subject
  for this reason; mine was caught by noticing the slice boundary, not by a
  test.
- **AND THE ESCAPE CLAUSE IN A REFUSAL RULE IS PART OF THE RULE (2026-10-12,
  two hours after the rule below).** That rule's headline is *prefer a dedicated
  disjunct*; its condition is *read every newly reached name*. Applied
  mechanically, the headline would have refused a one-token close of a named
  residue — Schedule H line 1a's own `Cash, non-interest bearing`, where `non`
  was the single missing token. Applied properly, the condition cost ONE
  measurement, enumerated all 49 newly reached names, read them, found **0
  decoys**, and licensed the widening. ***The difference between the token that
  must be refused and the token that may ship is not the size of the change —
  `benefit` composed with a long-present `security` into a firm's name and
  `non` composes into nothing — and only the member list can tell them
  apart.*** So a rule written as a refusal is a rule about EVIDENCE: quote the
  headline to justify refusing and you have skipped the test the rule exists to
  demand.
- **A TOKEN ADDED TO A CLOSED WHOLE-STRING VOCABULARY MULTIPLIES WITH EVERY
  TOKEN ALREADY IN IT (2026-10-12).** Five candidate tokens for
  `isScheduleHCaption`'s `CAPTION_WORD` all measured NECESSARY by leave-one-out
  and the widening newly reached 416 rows / 844,976 ppl — and one of them
  composed with a token already there (`security`) into **`Security Benefit`,
  an insurance HOUSE**. No per-token measurement can see that, because the harm
  is a COMPOSITION; only the member list can. **Prefer a dedicated disjunct
  whose blast radius is the phrase**, and when a widening really is the right
  shape, read every newly reached name. The sibling already on this record is
  `Fidelity Government` as a must-KEEP where the house token is the only
  protection: that is the same collision one token away.
- **A LINE-ORIENTED DIFF CANNOT COUNT ROWS IN A ONE-LINE TABLE (2026-10-12).**
  A crawlable page's whole fund table is a single line, so grepping the `+`
  side of a unified diff for a label counts every label that was ALREADY there
  — it reported a 20-page change as having touched seven unrelated caption
  families. Use a per-file **SET DIFFERENCE** of the rendered rows, which also
  catches the differences a label grep is blind to (it is what surfaced the one
  `captionFiledType` row). Note the direction: the artifact OVER-claims, which
  is the half that does not announce itself.
- **AND A PROCESS-NAME WAIT PREDICATE MUST EXCLUDE THE WAITER (2026-10-12).**
  `until ! pgrep -f "br.mjs"` matches the loop's OWN shell, whose command line
  contains that string, so it can never terminate — and the walk it was waiting
  on looked alive long after it had been killed. Worth a line because this
  container gives a background process CPU only while a turn is active, so a
  wait loop is the normal way to run a long measurement and a self-matching one
  silently burns the cycle.
  **AND THE SECOND HALF, MET THE SAME DAY: THE BRACKET TRICK FIXES THE LOOP AND
  NOT THE DIAGNOSTIC.** `pgrep -f "[g]en-sec-tickers"` correctly skips the
  waiter, but it still matches the Bash tool's own WRAPPER SHELL, whose command
  line carries the whole invocation — so `ps -o time= -p $(pgrep … | head -1)`
  read the wrapper and printed **0 seconds of CPU on a 15-minute-old job**,
  which reads exactly like a stalled process. The real child had 15:46 of CPU
  on 15:53 elapsed and was perfectly healthy. ***A liveness predicate and a
  PROGRESS predicate are different questions: `pgrep` is adequate for the
  first, and the second needs the actual child's PID*** (`ps -eo
  pid,ppid,time,comm | awk '$NF=="node"'`), after which `kill -0 <pid>` is both
  exact and immune to every command-line coincidence.

- **A FLAG THAT ENCODES TWO CLAIMS CANNOT BE CORRECTED FOR ONE OF THEM
  (2026-10-12).** `app.js:4301` read `star ? info.er : fundERRow(f)`, so `star`
  answered both *"is this row an approximation"* and *"where does its fee come
  from"*. Promoting 579 correct identifications out of their asterisk therefore
  switched 29 of them off the fund's own figure and onto a category estimate —
  every one `0.02 -> 0.03` on SSSYX, whose Class K really does cost about 0.02,
  so a ticker fix was silently a FEE DEGRADATION for 16,826 readers. **When a
  change flips such a flag, enumerate every cell that reads it before measuring
  anything.** And when splitting one, ***APPEND the new clause rather than
  substituting***: my first draft merged the two branches and would have gained
  a pattern-table fee on each of the 194 `stk`-sourced comparables, because *a
  simplification that merges two branches inherits the union of their
  populations.*
- **AND THE ISSUER IS PART OF THE ARGUMENT (2026-10-12).** `lookupTicker` asks
  `fundTickerInfo(iss + name, type)` BEFORE the bare name, so a candidate
  screen that asks only the bare name under-counts — here by **110 of 579
  rows**, because the HOUSELESS spellings (`Target Retirement 2045 Fund Class
  K`) return null alone and resolve once the issuer is prepended. This record
  already names the ARITY of this very function; this adds the COMPOSITION.
  Note the direction: the omission made the change look SAFER and smaller than
  it was, which is the half that does not announce itself.
- **A ONE-COLUMN CLAIM IS A MEASUREMENT, NOT A PROPERTY OF THE FILE EDITED
  (2026-10-12).** I argued a change was one-column because a `fund-er.js` arm
  could not reach the rows whose fee would move. The differential disagreed on
  its first run; the claim only became true after an `app.js` change that had
  to be made for it. *Reasoning about which file a change lives in does not
  bound which cells it moves.*
- **A GENERATOR GATED ON "THE PAGE HAS NOTHING" CANNOT CORRECT THE PAGE
  (2026-10-12).** `gen-sec-tickers.mjs`'s own header states it: *"a key is
  emitted only where the page resolves NOTHING, so the table can never
  contradict an answer the page already publishes."* That is its whole safety
  claim — and it means the class where the page already answers WEAKLY or
  WRONGLY is outside the table's reach **by design**: 469 rows publish an
  asterisked comparable on a symbol the registry registers as exactly the
  stated class, and `sec-tickers.js` has 12,408 keys and none for them.
  ***Safety and blindness are the same property.*** This record cites "additive
  by construction" as a safety argument in several ships; before reaching for a
  build-time table to repair a published answer, read its emission gate — if it
  is additive, the fix has to be at the arm that answers FIRST.
- **A STATED CLASS WORD IS NOT EVIDENCE OF A REGISTERED SHARE CLASS UNTIL THE
  VEHICLE IS SETTLED (2026-10-12).** `State Street S&P 500 Index Non-Lending
  Series Fund **Class K**` is a COLLECTIVE TRUST, and a trust names its UNIT
  classes exactly the way a fund names share classes — so the filing says
  Class K, the registry registers that symbol as Class K, and the two Class Ks
  are different things. 3 rows / $264,712,802, Nutrien at 11.94% of its menu.
  Every instrument read clean: `pooledVehicleRow` had no token to catch, the
  TYPE cell was BLANK so the type half could not fire either (the `gicRow`
  shape again), and only reading all 57 distinct names of the class found it.
  A share-class promotion therefore needs the vehicle established from
  something other than the class word, and `non-lending` / `series fund` /
  `ser <letter>` is State Street's own CIT naming.
- **A REGISTRY COLUMN IS NOT UNIFORM — ASSERT WHAT IS IN IT, NOT WHAT IT IS
  CALLED (2026-10-12).** `sec-funds.json`'s fourth field holds genuine class
  designations (`Class K`, `Admiral Shares`, `R6`) **and, for several
  registrants, the whole SERIES name** (`"T. Rowe Price Retirement 2045 Fund"`
  ×169, `"Fidelity Contrafund"` ×378). A predicate reading it as a class turned
  into "does the filed name contain the fund's own name", which is trivially
  true, and inflated a class by ~2,400 rows. *A count keyed on a FIELD measures
  the field.* The cheap tell is to print the field's own histogram, where
  `"Fidelity Contrafund"` as a class name announces itself in one line.
- **A SYNTHETIC ROW UNDER-STATES ANY ARM KEYED ON THE ROW'S OWN FIELDS
  (2026-10-12).** `sec-tickers.js` is keyed on `(issuer, nameRaw)`, so a
  hand-built row returns NO ticker where the real row asserts one — two
  controls read `-` in a probe and `SSFEX`/`SSGLX` in the draw. A synthetic
  probe is adequate for `fund-er.js`, whose table is asked a STRING, and
  silently blind to the generated table. Carry the row out of the store, and
  when a probe and a draw disagree, the draw is the measurement.
- **SLICE A SHIPPED PREDICATE WHOLE WHEN IT CLOSES OVER ITS FILE'S CONSTANTS
  (2026-10-12).** Brace-matching `pooledVehicleRow` out of `fund-er.js` throws
  `TRUST_CLASS is not defined`; evaluating the WHOLE file and lifting the
  function out of that scope is the only way it keeps the constants it was
  measured with. **The five controls that caught the broken slice ran BEFORE
  the walk, which is the only reason it cost one minute rather than
  twenty-five** — put a predicate's own controls above the loop that uses it,
  always. (Adding it to `apppath`'s exposed `fns` would be tidier and is
  refused: that wrapper is inside the source `lib-sec-fingerprint` hashes, so
  it would redden `sec-tickers-stamp-test` and cost a 20-minute regen for a
  measurement convenience.)
- **AND PRINT EVERY FIELD OF THE ARGUMENT THE RESOLVER READS — the INPUT half,
  and the more expensive direction (2026-10-04).** The 02:0xZ draw read
  Amedisys's `Income Fund` → **=DODIX** as a bare product name resolved to one
  house's fund on no evidence, and a 45,976-row / 40.4M-ppl class was sized
  around that reading. **The filing names the house in the ISSUER column**
  (`Income Fund` / `Dodge & Cox`, `Target Retirement 2035 Fund` / `Vanguard`,
  `S&P 500 Index` / `State Street` → correctly asterisked `~SSSYX`), and
  `lookupTicker` prepends the issuer before asking the resolver — so every
  assertion was supported and my draw script simply did not print that column.
  *An omitted ANSWER field makes a hedged page look confident; an omitted INPUT
  field makes a correct page look wrong.* The screen refuted itself in one line
  because its **positive fixture ran first** — "THE SCREEN DOES NOT SEE ITS
  MOTIVATING ROW" printed above the 45,976, so an implausibly LARGE number was
  refused before it was read. **And `LEADING_HOUSE` is 35 anchored LEAD patterns
  built for the trustee arm's remainder gate:** asked "does this name identify
  its house" it calls 209,225 of 405,738 distinct strings house-free, its top
  members being house ABBREVIATIONS (`VANG EXPLORER ADM`, `AF EUROPAC GROWTH
  R6`) and EMPLOYER STOCK (`Costco Wholesale Corporation` =COST, $18.3B).
  `docs/accuracy-log.md` 2026-10-04 (02:0xZ).
- **VERIFY A HEADLINE DOLLAR FIGURE AGAINST THE FILING, NOT ONLY AGAINST THE
  PAGE — A MEASUREMENT CAN BE RIGHT ABOUT THE PAGE AND WRONG ABOUT THE FILING
  (2026-10-12).** The forfeiture ship's headline was *"$961,793,000, one row
  carrying 96% of the class's money"*, measured correctly through both copies of
  `renderRow` with every priced column clean — and the figure is **our own
  parser's**, the filing reading `$ 4` in a schedule marked `($ In Thousands)`.
  The class's honest dollar size is ≈$21.5M. *The page is the artifact* is about
  whether a change REACHES readers and says nothing about whether the number the
  page shows is TRUE; for a headline figure that is a separate question with a
  separate source. **Before publishing the largest member of any class, read its
  filing** — one `curl` and one `grep` settled this one, and the same discipline
  the operating protocol already demands for diagnosing a CAUSE applies to a
  figure.
- **AND A CHECK BUILT ON A SUM CANNOT SEE A MIS-PAIRING (2026-10-12).** The same
  page attributes $5.34B to the wrong names and its `coverageRatio` reads
  **1.03**, because every dollar is still present and only the pairing moved. So
  `lineup-overshoot`, the coverage line and `audit-dominant-row` are blind BY
  CONSTRUCTION. **The witness is ABSENCE rather than arithmetic** — a summary's
  own named section missing from the parsed menu while its total still closes —
  and nothing currently looks for it.
- **PRICE ROW MEMBERSHIP ON EVERY NAME CHANGE — THE PRICED COLUMNS CANNOT SEE
  A ROW THE PAGE DROPS (2026-10-12).** `cleanFiledName` runs UPSTREAM of
  `app.js:2930`, which drops any row whose cleaned name matches `ID_ONLY`, so a
  strip can make a row VANISH — and the first version of the leading-debris arm
  deleted **20 rows / $62,612,555 from a 146,003-participant menu** with
  ticker, fee, asterisk and shown type all reading 0. The recorded warning (*a
  name change can change ROW MEMBERSHIP*) had never been met as a live harm.
  **Two further halves of it:** when a strip makes a shipped DROP reachable,
  the precedent on this record is a PROMOTION, so "the guard was being defeated
  and now works" is the expected reading — and the discriminator is the SIBLING
  ROWS rather than the predicate, because ten rows of that menu carry the same
  CUSIP suffix on an intact name and prove the twenty are our damage; and ***a
  letter is not punctuation*** — `[^\sA-Za-z0-9]` is the natural way to write
  "debris" and silently includes every accented letter and non-Latin script,
  reaching exactly one row here, so no count would have flagged it.
- **AND HOLD FIXED EVERY INPUT THE CHANGE DOES NOT MOVE (2026-10-11).** A
  `cleanFiledName` change moves `f.name` and never `f.nameRaw` — and
  `sec-tickers.js` is keyed on `(issuer, nameRaw)`. A harness that varied BOTH
  reported **3 ticker LOSSES** (MFFPX on $4,748,222, RFNGX, RWIGX) for a
  display-side strip; every one was the SEC table missing a key written against
  the DAMAGED spelling, a question production never asks. Holding `nameRaw`
  fixed: **lost 0.** The sibling of *measure through the function the page calls
  WITH THE ARGUMENT THE PAGE PASSES* — here the function and all but one
  argument were right, and the one that was wrong invented a loss that cannot
  happen. **Name the fields the change writes, and pass every other field
  identically on both sides.** Note also which direction the error ran: it made
  a safe change look harmful, so the cost of this one would have been a refused
  ship rather than a published defect — *a harness defect can over-state harm as
  readily as hide it, and only the second kind announces itself.*
- **AND A MUST-SEE PIN CONVERTS A GUESSED SHAPE FROM A FINDING INTO A REFUSAL
  (2026-10-11).** `servedLineup(plan, idx)` takes a PLAN OBJECT and returns
  `{ack, from}`; called as `servedLineup(d, r)` it returns a truthy object, so a
  Map keyed by it missed on every lookup, every entry was skipped, and the
  candidate count was **0**. ***A guessed SHAPE fails as a clean zero where a
  guessed field NAME throws*** — `lib-schema`'s Proxy cannot help a caller who
  never reaches `.plans`. The pin is what printed `the measurement is void`
  instead of a tidy number. **And set the pin's EXPECTED COUNT, not merely its
  presence:** pinning Charles River at 2 rows where the witness delivers 1
  surfaced that the `Income` vintage has only one sibling and is correctly
  refused — a presence-only pin would have passed and hidden the asymmetry.
  **AND KEY IT BY THE *SERVED* ACK, WHICH IS NOT THE ACK IN THE RECORD
  (2026-10-12).** A pin carried verbatim out of a draw entry printed `PIN ack
  served: false` — the recorded ack was not the one serving that plan's menu —
  so a 2,761-row screen could not see its own motivating row. **A pin must THROW
  on a miss rather than print a note**, which is the difference between a
  finding and a refusal; and the served ack is one `servedLineup` call away.
- **A WORD CAN BE A SHARE CLASS, NOT JUST AN ABBREVIATION (2026-10-12).** The
  recorded trap is about two-letter abbreviations colliding with share classes
  (`A`, `IN`, `AS`, `IS`, `IP`). **`fee` and `administrative` are ordinary
  English words that are ALSO registered class names here** — `Fee Class R1` is
  a collective trust's own class (Great Gray, Putnam, Wilmington, Morley) and
  `Administrative Class`/`Shares` is PIMCO's, MassMutual's, Dreyfus's and
  Vanguard's — so an expense-noun screen read **2,761 rows / 3.67M ppl** for a
  class of about 125. So the collision is not a property of abbreviation:
  **before screening on any noun, ask whether a house names a share class with
  it**, and the cheap test is to print the top distinct names BY ROW COUNT,
  where `Fee Class R1` ×105 announces itself in one line. *A count keyed on a
  vocabulary measures the vocabulary*, now met on whole words.
- **BUT THE WITNESS MUST BE ASKABLE ON EVERY SURFACE THAT PUBLISHES THE CLAIM,
  AND THE WEAKEST SURFACE DECIDES WHICH COLUMN THE EVIDENCE MAY LIVE IN
  (2026-10-12, the rule below corrected one cycle after it was written).** The
  published FEE was the right discriminator for the forfeiture class and the
  WRONG INPUT: `build-seo-pages` has 0 references to `fundER`/`lookupTicker` and
  publishes no per-fund fee, so a fee-keyed gate labels a row on the report and
  not on the crawlable page. ***A rule that labels a row on one surface and not
  the other is worse than either answer***, so the shipped test asks only the
  NAME — a closed-world RESIDUE, which is not the vocabulary the rule below
  refuses but its inverse: strip the bookkeeping words and require NOTHING to
  remain, so what the list OMITS does the refusing and no fund is enumerated.
  **The two witnesses then AGREED on the firing side (0 of 58 priced, against 15
  of 111 refusals priced), which is what made the substitution safe rather than
  merely convenient.** Before building a gate on a resolved cell, ask whether
  the other surface computes that cell at all.
- **AND PREFER A WITNESS THE PAGE ALREADY COMPUTES OVER ANY VOCABULARY YOU
  WOULD WRITE (2026-10-12).** Splitting "a bare forfeiture account" from "the
  FUND the forfeitures are held in" with a house vocabulary leaked 7 rows,
  every one naming a real vehicle — **four carried the house only in the ISSUER
  cell and two had no house anywhere**, so no name-side list can do it. The
  published **FEE** settles it with no list at all: `fundER` is a NAME-pattern
  table, so a row it priced names a vehicle BY CONSTRUCTION, and a ticker is
  the same witness one step stronger. *When a class must be split, look first
  for a shipped resolver whose verdict already encodes the distinction.*
- **DERIVE A MUTATION SET FROM THE REFUSALS, NOT FROM IMAGINATION — AND ANCHOR
  EACH MUTATION ON THE LINE IT IS MEANT TO MUTATE (2026-10-12).** A suite that
  exits 1 when a mutation PASSES reported five passes on its first run, and the
  cause was two different errors. Three mutations were MALFORMED: the token they
  edited appears in a TRIGGER pattern as well as in the word list, and
  `String.replace` with a string takes the FIRST occurrence, so the mutation
  mangled the trigger and the row stayed refused for a reason unrelated to the
  condition under test — which reads exactly like "that condition is not
  load-bearing". The other two aimed at rows **protected twice**, and measuring
  properly is what fixed them: over all 99 live refusals only **15** absent
  words flip even one, and **none flips a refusal that publishes a fee or a
  ticker**, because a real vehicle is held by SEVERAL absent words at once. So
  every mutation invented before measuring was aimed at a row that was never at
  risk. ***And the measurement supplies better victims than imagination does:***
  it replaced an index fund (refused by the residue test anyway) with a real
  insurer's `General Account`, which is entirely bookkeeping words and so is the
  one case where the trigger is the ONLY protection against relabelling a
  holding.
- **AND A CHARACTER CLASS WRITTEN FOR A CONCEPT PICKS UP EVERYTHING THAT SHARES
  ITS SHAPE (2026-10-12, twice in three hours).** `[^\sA-Za-z0-9]` for "debris"
  silently includes every accented letter and non-Latin script; `[a-z]\.\s+[A-Z]`
  for "an interior sentence boundary" matches **`Inc. Fed`**, so a real vehicle
  landed in a prose bucket. Both reached one row here, so **no count would have
  flagged either** — say what you mean (`\p{P}\p{S}`; a finite verb) rather than
  what you do not.
- **AND PRINT EVERY FIELD OF ITS ANSWER THAT THE PAGE ACTS ON (2026-10-03).**
  Calling the right function is not enough. `renderRow` returns `star`
  (= `info.comparable`) beside `tk`, and app.js prints an asterisk and a
  footnote on a comparable — *the row is labelled an approximation, not an
  identification.* A draw script that printed `tk` and dropped `star` was one
  paragraph from publishing "Intel's `BlackRock 2500 Index Fund F` publishes a
  wrong symbol on $940,955,432 to 80,916 readers", which the page does not
  claim. **An asterisk is a whole category of claim.** The tracked harness was
  sound; the reading went wrong one layer above it, so *a sound instrument read
  through a lossy print is a lossy measurement.*
- **Measure through the function the page calls, WITH THE ARGUMENT THE PAGE
  PASSES.** Met at least six times: a fee asked of the raw name where the page
  prices the cleaned one; `fundTickerInfo` called with one argument where the
  page passes the whole row; `lookupTicker` reimplemented and stopped one stage
  short of `f.stk`, reading 0 of 147,835 rows. **There are TWO ticker resolvers
  and TWO display paths** (the report `app.js`, and the crawlable pages via
  `build-seo-pages.mjs`) — a claim about readers must name which.
  **THE TWO SPECIFIC VALUES, both met on 2026-10-03 in one measurement.**
  `renderRow`'s `tab` must be **`"menu"`**: `app.js:3166` gates the WHOLE
  ticker/fee resolver on `tab === "menu"`, and `filedLineupTable` computes
  `tab = hasSma ? (state.lineupTab[plan.id] || "menu") : "menu"`, so that is the
  only value a first render ever sees. Passing `"all"` made every row read
  `tk —`/`er —` and returned a tidy `126 identical / 0 / 0`; a POSITIVE CONTROL
  caught it (`Vanguard 500 Index Fund Admiral Shares` also read `—`) and the
  count never would have. And **`renderRow` does NOT clean — the page cleans
  UPSTREAM of the slice.** `cleanCostMarkers` (`app.js:2084`) sets
  `f.name = cleanFiledName(f.nameRaw)` over the whole entry and then **drops any
  row whose cleaned name matches `ID_ONLY`** (`app.js:518`), so a name change can
  change ROW MEMBERSHIP. The harness's field is called `nameClean` and holds
  **the name it was GIVEN**. ***Measuring through the function the page calls is
  not enough when the page calls something else FIRST*** — ask what the caller
  did to the argument before it passed it.
- **THE DRAW ITSELF WAS DRAWING FROM UNPUBLISHED MENUS — 9.1% OF ITS WEIGHT
  (2026-10-04, found by the draw drawing one).** The hourly draw read every
  stored entry in `data/lineups/*.json`, but the site renders a lineup only
  when the entry is CONFIDENT, so **1,265 entries / 10,317,233 participants**
  were drawable and published to nobody. It drew The Home Depot's own ack
  (468,817 ppl), whose four-row $3,544,514 "menu" is three Form 5500 FORM
  ARTIFACTS — the plan administrator's name at 92%, `g(1) complete this item)`,
  a participant-count caption — beside **$15,698,707,253** of plan assets. That
  entry is `confident: false` and reaches no reader: the page serves the MASTER
  TRUST's 33-fund **$14.02B** menu. The three largest unpublished-but-drawable
  entries are all the same documented shape, a non-confident plan ack beside a
  confident trust: Target 495,482, Home Depot 468,817, Kroger 411,922.
  **AND IT HAD A SECOND DEFECT, FOUND ON ITS SECOND USE: the overshoot ratio
  divided a TRUST's menu by ONE member plan.** It reported Meijer at **ratio
  3.345** ($2,207,941,026 against $660,140,564), which reads as a textbook
  `lineup-overshoot`; summed over both member plans the denominator is
  $2,283,572,835 and **the ratio is 0.967**. ***The most repeated error on this
  record — a count keyed on PLANS is blind to a TRUST, now NINE times —
  reappeared inside the fix for a different defect in the same file, one hour
  after that rule was written into the file's own header.*** The member list was
  already built and already used for the participant count; only the denominator
  read `lead.assets`. Fixed, with the lead plan's figure printed beside the sum
  and a single-plan entry reading identically (controlled: Premier Healthcare
  0.993 under both).
  **FIXED BY PROMOTING THE INSTRUMENT: `scripts/draw-published.mjs` is now
  TRACKED**, gates on `lineups-index`'s bit 1, asserts that gate in BOTH
  directions against Home Depot's two acks, and takes `--seed` so a draw can be
  re-read instead of re-rolled (a drawn plan was lost this cycle to exactly
  that).
  **AND `--seed` WAS BEING READ AS THE DRAW SIZE — fixed 2026-10-04 19:1xZ after
  it cost ~25 minutes across three cycles.** `N` was "the first all-digit argv
  entry", so `--seed 19082026` set **N = 19,082,026**: the draw walked all
  60,163 pool entries and rendered every menu, which from outside is
  indistinguishable from a hang. The seeded draw that looked like it worked had
  printed **pick 1 of nineteen million**, so its finding stands and everything
  after it was lost. Flag values are now excluded BY NAME (`--seed`, `--rows`)
  rather than by shape, and N outside 1-50 THROWS. ***A hang whose cause is in
  the ARGUMENTS looks exactly like a hang whose cause is in the algorithm*** —
  CPU starvation and the picker's retry branch were both diagnosed first and
  both wrong. **Still open, named not fixed:** that retry branch (`if
  (used.has(i)) continue;`) re-draws without removing the used weight, so it has
  no progress guarantee — irrelevant at N<=50 against 60,163 entries, and a
  hazard for anyone raising N. `docs/accuracy-log.md` 2026-10-04 (19:1xZ). `--all` lifts the gate for auditing it and prints a banner. The
  precedent is explicit: `scratchpad/apppath.mjs` shadowed the tracked harness
  and 81 measurement scripts imported the wrong one. ***A STORED field is not a
  PUBLISHED one — including in the thing doing the measuring.***
  **And `entry.confident` agrees with the index bit on all 60,163, which is the
  control that both reads are right** — the first read of that file used
  `idx[ack]` where the map lives under `.plans`, returning undefined for all
  61,428 acks including confident ones. *A clean zero across a whole population
  reports on the query*, and `lineups-index.json` has no `lib-schema` loader,
  which is exactly why a guessed field name was possible.
  `docs/accuracy-log.md` 2026-10-04 (08:3xZ).
- **ASK WHETHER THE HARNESS CAN OBSERVE THE CHANGE AT ALL, BEFORE RUNNING IT
  (2026-10-04).** I launched a two-copy, 1.7M-row `apppath` diff for a change
  the harness **cannot see by construction**: its slice ends at
  `const shownName = …` and the edit was in the row's TEMPLATE LITERAL, where
  the `issuer · name` span is composed, after that boundary. So every cell
  `renderRow` returns was guaranteed identical and the run was pure cost.
  *`renderRow` is the instrument for the cells it RETURNS — name, tk, er, star,
  shownType, flags — and for nothing the template does with them.* For a
  template-level change the evidence is the one-line source diff plus the PAGE.
  Sibling of *narrow a measurement by a property of the change*: there the
  narrowing made a diff affordable, here the right narrowing was to zero.
- **MEASURE A GUARD'S BLOCKING POPULATION OVER THE LIVE DATA, NOT OVER THE
  EXAMPLES THAT COME TO MIND (2026-10-04).** *A hand-built control table tests
  the cases its author already imagined* is already recorded; this is the
  operational form. My per-condition control for a new predicate's START anchor
  listed six strings I expected it to protect and reported **0 of 6**, failing
  the test as decorative — and it was right to fail and wrong about why: none of
  those six could match the arm anyway, because the END structure already
  excluded them. Measured over all **15,683** distinct issuer strings, the anchor
  blocks exactly **three**, each naming a real trustee. **A control that fails
  for the wrong reason still earns its keep, because it sends you to measure** —
  and the fix is to build every single-protection case FROM the population,
  which is also what the trustee ship did when it deleted four conditions that
  blocked zero rows.
- **A FLAG THAT FLIPS IS NOT A CELL THAT CHANGES — ASK WHAT THE RENDER CHAIN
  ALREADY PRINTS (2026-10-04).** A qualification arm moved `namelessRow` on 53
  rows and the shown type on **7**, because an arm AHEAD of it in the same chain
  already printed a better label for 46 of them (`Participant loans — not a
  menu choice`), including the two rows carrying 288,416 of the class's
  participants. Sharper than *a STORED field is not a PUBLISHED one*, which is
  about the store: here the field was computed by the display itself, in the
  same function, and was still not what the reader saw. **Before sizing a
  display change, render the cell — not the predicate** — and read the chain
  ABOVE your arm, because whatever already wins there is a population your
  change cannot claim. The headline figure would otherwise have been wrong by
  3.1x on my own ship, one hour after the same lesson in its store-side form.
- **A FORMATTER'S FLOOR IS A PUBLISHED CLAIM — "$0" IS NOT A MEASUREMENT
  (2026-10-04, SHIPPED).** `money()`'s last branch was
  `Math.round(a * 1000) + "K"` with the argument in MILLIONS, so **every amount
  under $500 printed "$0K"**: 16,497 published HOLDING rows across 8,103 plans /
  **8,069,421 participants** (FedEx's $34 money-market row, Fisher Sand &
  Gravel's three $2 rows, Tokai Carbon's $1), 1,810 average-balance cells, and
  185 plan-asset cells. A compact K/M/B/T scale is a deliberate design; its
  FLOOR rendering a nonzero amount as zero is not. Below the floor it now prints
  the dollars, the boundary ($500 -> "$1K") is pinned, and the crawlable pages
  were never affected because `usd()` already printed exact dollars — verified
  by regenerating all 5,000 pages for **0 changed files**.
  **FOUND BY WORKING A DIFFERENT QUEUE ITEM, through five measurements of which
  two refuted me:** the uncorroborated-participant-count class re-sized smaller
  (28 plans, PEO hypothesis tested), `derive()`'s distrust rule turned out to
  point at `partBalances` rather than the count, my prediction that the page
  published "$3.11" was **refuted by the boot file** (`ab: 0` -> `null` -> the
  honest "—", replaced by the bad cell only when the detail shard lands), and
  then only **42 of 1,810** "$0K" cells belonged to the class at all — Caring
  Professionals files 4,806 participants and 4,806 balances that AGREE, holding
  $1,475,927, so its average really is **$307**. ***A queue item worked honestly
  can hand back a different and larger defect than the one it names.***
  `docs/accuracy-log.md` 2026-10-04 (10:4xZ).
- **A PREDICATE WRITTEN TO JUDGE A WHOLE STRING IS NOT A PREDICATE ABOUT ITS
  PREFIXES** (2026-10-04, and it closed a 29M-participant class). Remedy (b)'s
  split asked `isGenericTypeName`/`isLabelOnlyName`/`hasNoFundIdentity` "is this
  FRAGMENT a type label?" where all three answer "does this PUBLISHED NAME
  identify a fund?". `hasNoFundIdentity("T.")` is correct for the question it
  was built for — a row named `T.` names no fund — and absurd as "the prefix
  `T.` is a label", so the split cut `T. Rowe Price …` for 941,000 readers and
  `Retirement 2030 Fund` off its own ticker. Sharper than *read the shipped
  guard's SURFACE* and than *a predicate right for one class is not right for
  its neighbour*: the guard was neither misread nor moved to a neighbouring
  class, it was handed a different SHAPE OF INPUT than its whole fixture set
  covers. **Before reusing a shipped predicate on a substring, look at what its
  own fixtures are.**
- **A PYTHON NON-RAW STRING TURNS EVERY `\b` INTO A BACKSPACE, AND THE REGEX
  THEN MATCHES NOTHING (2026-10-04 20:1xZ).** Patching a measurement script
  through a `python3 - <<'PYEOF'` heredoc with an ordinary triple-quoted string
  wrote `\x08Form 5500\x08` to disk: four of seven exclusion arms could never
  match, and nothing errored. ***Both fixtures I wrote for it PASSED***, because
  the case they pinned was caught by the one arm with no `\b` in it — *a case
  protected twice proves neither*, met on my own control. Use a RAW string
  (`r"""…"""`) or the Write tool, and give every arm a case where it is the
  ONLY protection: doing that here immediately deleted an eighth arm that could
  not reach its own case. Sibling of the `` $` `` rule below — there the
  substitution rewrote a perfect string, here the LITERAL was mangled before it
  was ever written.
- **AND THE FORM'S OWN PRINTED QUESTIONS ARE IN THE FILING TEXT (2026-10-04).**
  A composite EFAST2 PDF carries the blank Form 5500 pages ahead of the audited
  attachment, and line **6g(2)** reads *"Number of participants who terminated
  employment … less than 100% vested"* — a vest word and a percentage. A search
  for "does this filing state a vesting rule" found one in **41 of 41** filings,
  the same string every time. *A clean 100% reports on the query.* Production
  reads those pages too, which is why the shipped quote guards already reject the
  raw-table shape; any text-level measurement over a filing must exclude the
  form before counting.
- **`String.replace` WITH A STRING REPLACEMENT REWRITES YOUR TEXT, AND `` $` ``
  IS THE ONE THAT BITES** (2026-10-04). A slicer injecting a code block whose
  comment contained ``anchored `^...$`,`` had the backtick-after-`$` read as the
  "text before the match" pattern: it prepended half of app.js and ATE the
  block's opening, producing a syntax error **1,600 lines from the edit** and
  naming nothing like the cause. Pass a replacer FUNCTION, which disables `$&`,
  `` $` ``, `$'` and `$n` alike. Sibling of the assembled-regex rule — there the
  string was wrong, here the string was perfect and the SUBSTITUTION rewrote it.
- **DO NOT RE-DERIVE A VERDICT YOU HAVE ALREADY MEASURED PROPERLY** (2026-10-04).
  Asked which crawlable pages a shipped qualification would move, I hand-rolled
  the nameless verdict instead of calling `isNamelessFundRow`, skipped its early
  returns, and got an answer naming **the exact rows the composition exists to
  spare**. Asked through the two real renderers it answered 31 pages where `git`
  reports **13** — and that is wrong for a structural reason: **the crawlable
  pages are a SEPARATE DISPLAY PATH with their own nameless computation**, so
  predicting page changes from app.js's renderer is a different instrument, not
  a cheaper one. The only honest page figure comes from regenerating and
  diffing the files.
- **AND A QUANTIFIER THAT IS MERELY WRONG HAS NO CHECK AT ALL** (2026-10-04).
  `SEP + "?"`, meant as "an optional separator run", turns the character class's
  own `+` into a **LAZY `+?`** and so REQUIRES a separator at both ends — the
  predicate then missed its own motivating row. It cost one run because **the
  positive fixtures execute before the count**, the same mechanism that refused
  an implausible 45,976-row screen two cycles earlier. *Put the must-SEE fixture
  ahead of the measurement, always: it turns a wrong answer into a refusal.*
- **A REGEX ASSEMBLED FROM STRING FRAGMENTS HAS NO SYNTAX CHECK UNTIL IT RUNS**
  (2026-10-03). `node --check` passed on both copies of a `new RegExp(...)` built
  from nine concatenated strings whose group 2 closed one `)` early; the first
  line of the diff harness threw `Unmatched ')'`. Sibling of *`node --check` is
  the syntax check; importing a script executes it* — there the file ran when it
  should not have, here the file was syntactically perfect and the STRING inside
  it was not. Exercise an assembled pattern on a pin before believing it loads.
- **NARROW A MEASUREMENT BY A PROPERTY OF THE CHANGE, AND DISCHARGE THE
  NARROWING** (2026-10-03). A 1.7M-row two-renderer diff never finished, because
  this container gives a background process CPU only while a turn is active — 25
  minutes of wall clock bought 8 minutes of CPU. The fix is not patience: the
  arm's regex REQUIRES `\|+`, so a bar-free name cannot match, which cut the diff
  to 2,896 rows. **A narrowing is a claim and must be tested, not asserted** —
  60,000 sampled bar-free names were required to clean identically under both
  renderers, with the script exiting 1 if any differed.
  **AND SHARPER, 19:3xZ: SAMPLING CANNOT ESTABLISH A SUPERSET.** A narrowing that
  approximated a designator vocabulary and omitted `L.L.C.` had its 60,000-name
  discharge **FAIL on one run and PASS on the next** — the reservoir is random,
  so the sample told the truth once and lied once. ***A narrowing must superset
  what the change can touch BY CONSTRUCTION***; the discharge test can only fail
  to refute one, never prove it. Widening to tokens that superset every branch
  took the candidate set from 6,896 to 30,143 rows and made the discharge mean
  something.
- **Before adding a SOURCE, ask what the pipeline already reads and throws
  away.** Three instances in one day: `cct` was 231,260 of the 406,247 bytes
  every visitor already downloads, with no consumer; `i1` was read by
  `build-data` and all but one name discarded; the master trusts' Schedule C was
  scanned for every one of 508 acks and then dropped by a loop over `universe`.
  The download, the parse and the memory were already paid for in all three.
- **A PROJECTION MEASURED WITH A MORE GENEROUS INSTRUMENT THAN PRODUCTION
  OVER-STATES WHAT PRODUCTION CAN REACH (2026-10-04, by 3.6x).** The vesting
  class was projected at 24 plans / 172,406 ppl by splitting the WHOLE filing
  text on sentence boundaries; the extractor builds its candidate set from one
  regex over whitespace-collapsed text, filtered by a boilerplate test and a
  long exclusion chain, and delivered **5 plans / 47,462 ppl**. This is the
  MIRROR IMAGE of v198's under-prediction and has the same root cause — the
  harness asked a different question — so the rule is two-sided: *before
  believing a projection, ask whether its candidate set is the one production
  builds.* The cure is the same in both directions: replay the REAL function
  over real inputs.
- **SLICE A SHIPPED CONSTRUCTION, NEVER REPRODUCE IT FROM MEMORY (2026-10-04).**
  A residue attribution that rebuilt the extractor's candidate loop by hand ran
  the regex over RAW text where production runs it over whitespace-collapsed
  text, and applied neither `BOILER` nor the exclusion chain — so its "visited"
  set was not the extractor's and it reported the Form 5500 line 6g(2) question
  as a visited candidate on 25 of 30 filings. ***A harness that reproduces a
  shipped construction from memory measures the memory.*** Slicing the block out
  of the source and evaluating it was both cheaper and correct, and it gave the
  OPPOSITE attribution. Sibling of *measure through the function the page calls*,
  for code that is not a function.
- **AND A QUEUED PRESCRIPTION NAMES A STAGE AS WELL AS A FIX — CHECK THE STAGE
  (2026-10-04).** The vesting entry prescribed four RANKING rules and warned a
  naive tie-break would be wrong on its two largest plans. Attribution showed
  the candidates are dropped BEFORE any tie-break on 30 of 30 plans, so the
  ranking could not have delivered them and the naive rule is silent rather than
  wrong. *A prescription written from the symptom can be right about the remedy
  and wrong about where it belongs* — second instance after `fb-vanished`, whose
  prescription was not merely misplaced but impossible.
- **A GUARD THAT BLOCKS A WRONG ANSWER MUST NOT DISCARD THE EVIDENCE — FIFTH
  INSTANCE (2026-10-04).** `lib-4i:7417` stops a spelled-out GRADED schedule
  being labelled "Immediate" and did it with a bare `continue`, so the sentence
  went with the label. Its sibling guards in the same loop all set
  `blockedButQuotable = true`, and this one was added later without it. The file
  already records the same miss at v82, v83, v84 and v86/87 — *so when adding a
  guard to a loop that has a quote fallback, ask what the SIBLING guards do with
  the quote, not only what the new guard does with the label.*
- **ASK WHETHER THE HARNESS'S INPUTS ARE PRODUCTION'S INPUTS — THE THIRD FACE OF
  ONE RULE (2026-10-04).** v201 was registered at 5 plans from a replay over 41
  filings read from a LOCAL `pdftotext` cache, and production delivered **7**,
  because the OCR fallback reads pages text extraction cannot — and the proof is
  in the gained text (`Oahwhn =`, OCR garble). With v198's under-prediction (a
  harness over a field the change rewrites) and the 20:1xZ over-prediction (a
  more generous candidate set than production builds), that is the same rule
  three times in two directions: *a replay is only as honest as its inputs, and
  cached extraction is not the production read.*
- **A VERSION LABEL ON A DERIVED SUMMARY IS NOT THE VERSION IN THE DATA
  (2026-10-04).** The accuracy trail's `pv` read 202 for a store v201 produced,
  because the merge job resets to the branch tip and reads `PARSER_VERSION` from
  the TREE — and a `[skip ci]` bump mid-run is in that tree. I then drew a
  conclusion about the STORE from that SUMMARY: that the work list was empty and
  the next dispatch a no-op. Both wrong — `fetch-4i:441` writes each shard's own
  constant into every ack's `meta`, so the store was honest at 201 and the work
  list was 69,046. **Read the per-ack field, never the run summary, for what
  produced the data** — and when a summary and a store disagree, the store is
  the artifact.
- **AND `lib-schema` VALIDATES FIELDS, NOT THE SHAPE OF ITS OWN RETURN
  (2026-10-04).** `loadStatus()` returns `{plans, generated, at}`; a script did
  `Object.values(st)` and reported **3 status entries, 100% at pv 0**, with a
  confident wrong verdict attached. The throw-on-unknown-field Proxy protects a
  caller who reaches `.plans` and cannot protect one who never does. *A loader
  built against guessed field NAMES does not catch a guessed SHAPE* — and what
  caught it was the pair "3" and "100%" being implausible on sight.
- **A QUEUED PRESCRIPTION IS NOT AUTHORITY WHEN THE SHIPPED CODE PINS THE
  OPPOSITE — GREP THE FIXTURES FOR THE MOTIVATING STRING (2026-10-04).** The
  queue said adding `in` to the label vocabulary was "a measurement, not a free
  widening"; the measurement was clean and the ship threw, because
  `Investment in` is a must-KEEP pin whose comment names the class and the
  reason. ***A pin is newer evidence than the entry that contradicts it*** —
  somebody already considered that exact string and decided against it. And the
  substance generalises past this one arm: *a row that names nothing and a row
  whose name we CUT IN HALF are two classes, and "the filing names no specific
  fund" is a false claim about the second.* Before acting on a queued
  prescription, grep the fixture set for its motivating string — one grep.
- **AND READ A FUNCTION'S SIGNATURE FROM THE SOURCE BEFORE MEASURING THROUGH IT
  (2026-10-04).** I called `isNamelessFundRow(name, type, iss)` where the real
  shape is `isNamelessFundRow(f, cleanedName, isGenericName)` — the ROW OBJECT,
  the cleaned name, and the composed predicate as a **CALLBACK**. It surfaced
  only because the third argument was not callable; three plausible strings in
  the wrong order would have returned a number instead. The call site also
  applies an ISSUER gate that is half the published verdict, and
  `isGenericTypeName` is imported from **lib-4i**, not lib-disclose — it is the
  PARSER's closed vocabulary, which is why the display predicates sit beside it.
- **A SAFETY ARGUMENT BELONGS TO A MECHANISM, NOT TO A FILE (2026-10-05).**
  v201's registration argued that a published quote could never change, *so the
  touchable population is exactly the 41 withheld plans* — sound, because its
  only new writer sat behind `vestingQuoteUpgrade`. I carried that argument
  verbatim into v202's registration: same function, same two-line diff shape,
  same template. **v202's arm fires on the OTHER disjunct, the first-wins
  `!out.vestingText`**, so it is a plain WRITER inserted into a first-wins
  chain, the touchable population is every filing with a graded schedule
  (69,046 acks, not 364), and the store moved 103 plans where the registration
  said 2. Nothing was harmed — 14 of 14 uniformly drawn gains are genuine — but
  the prediction was wrong by 15x. *Before reusing a registration's safety
  argument, name the disjunct the new code fires on.*
- **AND ADDING A WRITER TO A FIRST-WINS CHAIN RE-ORDERS IT (2026-10-05).** The
  consequence is not only "more plans get an answer": on 11 plans the new arm
  writes earlier than whatever used to win, so the reader sees a DIFFERENT
  sentence. 7 of those are improvements and **4 are trades** between two true
  schedules. So a new writer in such a chain needs the changed-quote population
  read, not just the gained one — a diff that counts only "was empty, now set"
  is blind to the re-ordering it causes.
- **IN A LOOP OF ARMS, NECESSITY IS A QUESTION ABOUT THE OUTPUT STRING, NOT
  ABOUT WHETHER THE FUNCTION FIRED (2026-10-05).** My leave-one-out for a new
  quote-trimming loop counted WHETHER each quote trims and reported the
  `toc` arm *"necessary for 0"* — while the Walmart fixture needs it. Without
  `toc`, the page-number arm still fires, the remainder still passes the gate,
  so the quote still "trims", to `Table of Contents Vesting …` with the debris
  intact. Re-keyed to the output text, that arm is 2 quotes and **2,009,873
  readers**. **And "alone" is not an inertness test for such a loop either:**
  two arms read 0 alone because they can only fire AFTER another arm has
  removed the page marker, and both are load-bearing. The recorded rule that
  *an arm inert on the data is untested machinery* stands; the TEST for it has
  to be leave-one-out on the output.
- **AND A SHORT ALTERNATION BRANCH COSTS A REPAIR THE WAY A GREEDY QUANTIFIER
  LICENSES A WRONG ONE (2026-10-05).** Regex alternation is FIRST-match, not
  longest-match, so a plan-name suffix written `plan|…|plan and trust` matched
  Starbucks' `" Plan"` and stranded `"and Trust"`, which then failed the
  capital-letter output gate and cost the **entire** trim — from outside, the
  arm simply looked not to apply, and the whole nine-word cascade was
  invisible. Write such a suffix as a WORD RUN, and when an arm mysteriously
  does not fire on an obvious case, suspect the alternation order before the
  guards.
- **A PRESCRIBED REMEDY NEEDS THE EVIDENCE THAT A BETTER ANSWER EXISTS, AND
  ONLY THE SOURCE CAN SUPPLY IT (2026-10-05).** A queue entry prescribed "a
  display-side demotion or a ranking" for 69 plans publishing an
  accelerated-vesting exception as their whole vesting answer. Reading the six
  largest FILINGS showed **5 of 6 state no schedule anywhere**, so a demotion
  would withdraw the only vesting fact filed and publish *"not stated in the
  audited notes"* about a filing that did state something. ***A guard that
  withdraws a true answer because it is incomplete makes the page less honest,
  not more*** — and no store-side screen could have told me, because the
  question is about text the extractor never stored. Third instance of a
  prescription being wrong about WHERE or WHETHER rather than about the
  symptom (`fb-vanished` impossible, the vesting ranking aimed at the wrong
  stage, this one harmful for the bulk).
- **AND A TRUNCATED PRINT CAN TURN A COMPLETE ANSWER INTO A DEFECT (2026-10-05).**
  A 128-character window showed `… after six (6) yea` and read as a year, so a
  plan stating a complete six-year rule counted as a member of a class defined
  by the ABSENCE of one. The full text says `after six (6) **yeas** of vesting
  services` — a filer's typo my `years?` test could not match. Two lessons at
  once: *print the full text of any member whose truncation hints at the
  condition you are screening for*, and **a service test keyed on a correctly
  spelled unit is defeated by the filings' own typos**, which is a general
  hazard for every word-anchored screen over this corpus.
- **A count of a condition is not a measure of a defect**, and the siblings:
  *a count keyed on a VOCABULARY measures the vocabulary*; *a count keyed on
  PLANS is blind to every master-trust row* (resolve a trust row through its
  MEMBER plans — met seven times); *a STORED field is not a PUBLISHED one*
  (cost one class size a factor of 3.9); and ***a FRAGMENT OF A LONGER WORD IS
  NOT THEREBY A FRAGMENT*** — a prefix test over an entity vocabulary read
  **27,417 rows / 32,457,811 ppl** for a class of about one, because `Trust`,
  `Inst`, `Advisor`, `Service` and `Retirement` are each a complete terminal
  token in a fund name and a proper prefix of an entity word. **Its five pinned
  controls ALL PASSED and only the MEMBER LIST showed it** — fixtures prove an
  arm reaches its case; only reading the members proves the class is the class.
- **A WITNESS THAT A ROW IS DAMAGED IS NOT A WITNESS TO WHICH SIDE THE DAMAGE IS
  ON** (2026-10-03, met twice in one cycle on two INDEPENDENT witnesses, and it
  retroactively explains a revert from the cycle before). A rotation witness
  proves two orderings of the same tokens coexist in the store and says nothing
  about which is right — its uniform draw was 18 of 30 rows where the FILED
  order was correct and the rotation was the damage. A reconstruction witness
  proves a sibling's text plus this row's lead is a real name and still cannot
  say whether the LEAD or the TAIL is the stray text. So a repair needs a THIRD
  ingredient the detector does not supply — an orientation test, per row, that
  ABSTAINS when both sides answer. Priced: stripping the lead costs 73 fees and
  37 tickers; stripping the tail cost 23 fees and swapped 42. **Two arms,
  opposite directions, both net harmful, because each was right for one
  orientation of a population holding three.** Before building a repair on a
  detector, ask what the detector is silent about.
- **A WITNESS DRAWN FROM THE SAME DAMAGED REGION IS NOT INDEPENDENT OF THE
  DAMAGE** (2026-10-03). An in-menu sibling was proposed as a cheap orientation
  witness precisely because it needed nothing from outside the menu — and that
  is why it failed: in a shifted menu the tail appears bare elsewhere BECAUSE
  the shift left it bare, and where the stray text is an identity COLUMN it
  repeats on every row, so the witness fires hardest exactly where it is most
  wrong (0 of 18 correct, all inverted). ***And a witness that requires a
  sibling to EQUAL part of the damaged row cannot distinguish "the prefix is
  stray" from "these are two different holdings" — the VALUE column settles it
  in one query***: 1,122 of 1,128 such pairs carried different values and were
  two real holdings. Run that query first on any name-strip whose evidence is an
  in-menu sibling.
- **PICK A NEGATIVE CONTROL THAT IS INDEPENDENTLY KNOWN CORRECT, NEVER ONE THE
  TEST ALREADY SPARES** (2026-10-03) — the latter is circular. And a control
  must hold on EVERY copy of its name, not the first copy found: one convicted
  copy in nineteen is the false positive the control exists to catch, and three
  live ones were found that way. My first control here was itself REFUTED by the
  test it was guarding, because I chose it from a family this file calls
  correct-as-filed and that member of the family was not.
- **PIN THE MOTIVATING CASE AS A FIXTURE BEFORE MEASURING THE CLASS** (2026-10-03,
  after the same case escaped twice in one investigation). "A measurement that
  cannot see its own motivating example has not been scoped" says what went
  wrong; this says how to catch it. On the vesting-quote class PSEG escaped the
  vocabulary screen AND then escaped the shipped conjunction's first store-wide
  count (39 entries, PSEG absent, because every withdrawal arm was written from
  the sample as `may withdraw` where PSEG files `withdraws`). **A pinned fixture
  failing is what found it — not re-reading the count**, and a count that omits
  the case looks exactly like a count that includes it.
- **WHEN A CLASS IS A SEMANTIC JUDGMENT, DO NOT SCREEN FOR THE ABSENCE OF THE
  GOOD CASE; REQUIRE THE PRESENCE OF THE BAD ONE.** Five screens for "this
  sentence is not about vesting" were each refuted by reading their own members
  (3.9M ppl → 2 → 181 → 100 → 80), because every syntactic proxy for an absence
  leaks. What shipped is a CONJUNCTION: the sentence states a different NAMED
  rule, each arm anchored on that rule's own vocabulary, AND no rule of the
  wanted kind anywhere in it under a deliberately generous test. Same shape as
  v199's gate. And the grammatical half generalises: **an ADJECTIVAL mention
  ("vested Employer Matching Contributions") is a noun phrase some other rule
  acts on, never a rule itself** — a rule needs a copula, a verb form, an
  explicit percentage, or a ladder.
- **A fix for one phrasing of a class is not a fix for the class** — and the
  class also has a POSITION, a COLUMN, a SHARE CLASS and a FORM. Recorded nine
  times, twice inside the same function.
- **A control that cannot fail is decorative.** Write a negative control PER
  CONDITION, in full rather than by surgery on the shipped source, and assert it
  fails BY NAME on exactly its own cases. Check that new pins REACH the new arm:
  an arm can be inert while every existing case still passes.
  **TWO CONVERSES, both earned 2026-10-03 on `quoteTrim`.** (i) **Check that
  each ARM reaches the DATA**, not only that each pin reaches an arm: a `-6-`
  page-number stripper passed every fixture and changed **0 of 105,220 published
  quotes**, so it was dropped — *an arm real in principle and inert on the data
  is untested machinery*, and the tell is a negative control that can only ever
  print "breaks NOTHING". (ii) **A case protected by TWO conditions cannot fail
  for either**, so it proves neither: Yusen's `,000 (indexed)` is covered both by
  a comma's absence from the vocabulary and by the output gate. Give every
  condition a case where it is the ONLY protection, and find that case by
  measuring each condition's population separately.
  **AND THE TRAP IN (i), MET ONE CYCLE LATER: A BROKEN ARM AND AN INERT ARM READ
  THE SAME ZERO.** An entity-TAIL arm reported 0 rows while four of its members
  sat in the data and two were quoted in my own previous entry; it fires on none
  of its five known members because a `[^,]` class forbids the comma in
  `Advisors, LLC`. Dropping the `-6-` arm for a zero was right; accepting this
  zero would have been wrong, and **a count cannot tell the two apart**.
  ***PIN A POSITIVE FIXTURE THE ARM MUST FIRE ON, from the data, before
  believing any zero it reports*** — then an empty result is a FAILING TEST
  rather than a finding. Same instinct as *a narrowing is a claim and must be
  tested*, applied to an arm instead of a filter.
- **A clean zero, a round number or an implausibly large one reports on the
  QUERY.** So does a both-sided zero across a whole population.
- **RANK to pick what to READ; draw RANDOMLY to estimate a RATE.** Top-N samples
  over-predicted two fix yields by 25x and 12x, and one ranked sample of two
  shards mis-estimated a run by ninety minutes.
- **PRE-REGISTER a run's figures before dispatch**, as a ceiling plus a NAMED
  SET where a prior-year fallback could rescue a loss (`fallbacks.json` is
  artifact-only, so no whole-store scan can predict it). **When two
  reporting-only changes queue behind one run, register their SUM.** A
  whole-store total is the arm's own delta PLUS whatever the incremental delta
  brings — register the per-arm print and DERIVE the rest; a row delta is
  additive, a PLAN count SATURATES.
- **A PRE-REGISTRATION MEASURED OVER A STORED DERIVED FIELD UNDER-PREDICTS
  WHENEVER THE CHANGE ALTERS WHAT THAT FIELD HOLDS** (v198, 2026-10-03: 345
  plans delivered against 122 registered as a *ceiling*). `matchText` is an
  OUTPUT of the extractor being changed — it stores the sentence that was
  selected, and selection follows wherever the chain matched — so a harness over
  it asks *"does the new arm fire on the sentence the OLD chain chose?"* where
  production asks *"does it fire anywhere in the filing?"* The sibling error in
  the same harness: it counted only rows where the field was EMPTY, so it was
  blind to 117 plans whose value was REPLACED rather than added. Ask which of
  the fields a harness reads are inputs and which the change rewrites.
- **A before/after harness that cannot express a LOSS has not measured one**,
  and a harness is only as honest as its "before" — pin every input it reads
  that an agent may hold, and test the pin by pointing it at a path that does
  not exist and requiring a THROW. *Comparing two candidate inputs is not a test
  that the consumer read either of them.*
- **An error code is a published claim. So is a check.** One code carried two
  meanings and told readers a filing had been withdrawn when the failure was
  ours; a check re-implemented a lookup and published 65% false findings into a
  watched metric, which teaches the operator to skip the line.
- **"MAIN IS AHEAD" IS A QUESTION ABOUT THE DATA, NOT ABOUT THE TIMING —
  CORRECTED 2026-10-10 BY A PAIR THAT REFUTED MY PREDICTION.** The entry below
  splits the hazard into CONCURRENT (the same data twice) and SUCCESSIVE (main
  may hold fresh filings), and **#618 (00:10-00:23, dev) against #619
  (00:57-01:08, main) is unambiguously successive — 34 minutes after #618
  FINISHED — and still the same data twice.** I said main might hold filings dev
  lacked before measuring; the structural diff answered 0 on every key
  (`plans-all` 112,652 rows 0/0, `lineups-status` 69,046 acks 0/0/0 with
  byte-identical pv maps, four stores identical once `generated` is stripped,
  the trail **422 lines both sides with 0 unique either way** — so both runs
  appended the SAME LINE — and `store-diff` 0 added / 0 removed / 0 gained /
  0 lost). ***The discriminator is whether the DOL EXTRACTS MOVED, not whether
  the runs overlapped***, and on a quiet hour two runs an hour apart re-derive
  each other byte for byte. **Timing is not evidence in either direction: run
  the structural diff, always** — the trail's unique-line count is the
  ten-second version. *A rule that names a CAUSE where the real variable is a
  STATE mispredicts exactly when the cause is absent and the state still holds.*
  Converged the recorded way (`git reset --hard origin/main` + force-with-lease
  on the DEV branch, lease pinned), lossless because the duplicate was PROVED,
  and it spends no force-push on main. `docs/accuracy-log.md` 2026-10-10 (01:1xZ).
- **"MAIN IS AHEAD" HAS TWO CASES AND ONLY ONE IS A REBASE (2026-10-09).** The
  recorded hazard — rebase main's data commit in or the mirror discards fresh
  filings — is written for a SUCCESSIVE run. When the dev run and the scheduled
  run are **CONCURRENT** (same `pv`, same extracts, minutes apart) both commit
  and the refs diverge by one data commit each, and the stores are the SAME DATA
  TWICE: measured on #601/#602, `lineups-status` 69,046 acks with 0/0/0
  only-main / only-branch / different, `plans-all` 112,652 rows 0/0/0, the other
  six identical once `generated` is stripped, and the coverage trail not in the
  differing set at all (410 lines, same last line, both sides). ***So the entire
  divergence was a timestamp*** — and then BOTH a rebase and `--force` on the git
  check are wrong: the right move is to ADOPT one side and converge (`git reset
  --hard origin/main` + force-with-lease on the DEV branch), which is lossless
  because the duplicate was proved to be one and spends no force-push on main.
  **A textual diff cannot tell these apart (every store is one line) and
  `mirror-gate`'s +0/-0 is lineup-keyed, so it does not cover the six non-lineup
  files.** Diff the stores STRUCTURALLY — one script, and it is what distinguishes
  the two cases. `docs/accuracy-log.md` 2026-10-09 (03:0xZ).
- **AND A GUARD THAT DOES NOT FIRE IS A PREMISE TO CHECK, NOT A FAILURE TO
  REPORT (2026-10-09).** A mirror landed while a run was `in_progress` on main and
  `mirror.sh` did not refuse, which read as the post-#556 guard failing. Its
  actual condition is *changes data-producing code* AND a run in flight: diffed
  across exactly the six path-filter files between what that run checked out and
  what the mirror put on main, the answer was **empty**, so the stand-down was
  correct by construction. *Read the guard's condition, not the rule's summary of
  it* — and the check is a diff, not a reading of the comment.
- **ATTRIBUTE A MOVED COVERAGE FIGURE BY THE PRODUCING RUN'S `head_sha`
  (2026-10-09).** `tkExact` moved 37.76 -> 37.77 in the same hour as a display
  ship, and the ship was the obvious suspect and innocent: the run's `head_sha`
  was the commit BEFORE it, and `tkExact` is computed through app.js's own lookup
  (`audit-data:774`), not through the matcher that had also changed. Two cheap
  questions — which commit produced the store, and which function computes the
  metric — before suspecting the hour's own change.
- **While an agent holds the working tree, read through `git show <ref>:` and
  never the path.** A `grep` of the tree is a measurement and rots the same way
  a harness does. And **after a fetch, read `origin/<branch>`, not the local
  ref** — the thing a verdict is about may already be on the remote.
- **Size the class before reading the filing**, and put an EXACT pre-filter
  INSIDE the condition list, between a cheap condition and an expensive one —
  not only at the first condition. A fast exact measurement must not be chained
  to a slow one.
- **A re-size is a NEW MEASUREMENT, not a delta against a remembered one**, and
  a queued class records what was true when it was written. FIVE queue entries
  have now been found already closed by re-reading them rather than by working
  them — the fifth asked for an instrument that had shipped the day before, and
  working it would have added a FOURTH slice of one shipped expression.
  **So before building an instrument, ask whether the project already has one,
  and grep the TRACKED tree** rather than the directory the last script lived
  in. A duplicate under the same basename in a gitignored directory outranks the
  canonical file in every import that names it relatively.
- **Read the shipped guard before pricing a cost it may already stop**, and ask
  it the question it answers. *A guard's live population is not always the
  population it was written for.*
- **A guard that withdraws an assertion can also PROMOTE one**, and a guard that
  withdraws a region can hand the plan to a prior-year fallback that is better
  than what it replaced. So read GAINS as carefully as losses: a gain is a claim
  about a filing. One run's gains were 80% menus that are not menus.
- **A legibility fix must be priced against the guards that READ names**, not
  only against readers — making three caption rows legible handed five whole
  menus to an entry-level junk demotion.
- **A DIFF CANNOT TELL A WANTED CHANGE FROM AN UNWANTED ONE — ONLY READING THE
  OUTPUT CAN** (2026-10-03, after shipping a wrong fund name past every gate).
  8 pins passed in both copies, four negative controls were each load-bearing,
  the whole-store diff read 0 tickers / 0 fees / 0 types / 0 flags, and site-test
  was green — and the arm was publishing `Vanguard Windsor Fund` where the filing
  said Windsor **II**, because the row changed in exactly the way the arm
  intended. It surfaced only on regenerating the crawlable pages and reading the
  one page that moved. **And the specific move is reusable: the row that did NOT
  change is evidence about the rows that did.** `Vanguard Windsor || Fund Inv`
  sat two rows above the change, untouched, and asking *why that one was spared*
  exposed the ones that were not. *A greedy quantifier is how a repair licenses a
  wrong claim* — prefer the narrowest run length the mechanism allows, and look
  for a witness to the distinction inside the store before inferring one.
- **A floor of ONE lets a single damaged row license the same damage elsewhere**,
  and a CEILING that reads repetition as evidence of correctness is fed by
  repeated damage. Prefer a RATIO between two whole names, plus an independent
  witness from outside this store.
- **A predicate that is right for one class is not thereby right for its
  neighbour**, and a hand-built control table tests the cases its author already
  imagined. The whole-store diff is not a formality after the controls pass.
- **`node --check` CANNOT SEE A MODULE/SCRIPT MISMATCH, AND app.js IS A CLASSIC
  SCRIPT (2026-10-04).** A slicer that rewrote `export function X` BY NAME left a
  second `export` in app.js's IIFE, because the slice carried two exported
  functions and only one was named. `node --check` **passed** — it parses the
  file as a module — while every browser rejects an `export` in a classic
  `<script>` as a SyntaxError and loads **no app.js at all**, so the whole site
  goes, not one feature. Strip EVERY export and assert none survives: *a named
  rewrite is a rewrite for the exports you remembered.* The only local gate that
  catches this is `smoke-test`, which boots the page. Sibling of *`node --check`
  is the syntax check; importing a script executes it* — there the file ran when
  it should not have, here it was syntactically perfect under the wrong module
  goal.
- **A SLICER THAT CAN ONLY INSERT FORCES THE HAND-EDIT IT EXISTS TO PREVENT
  (2026-10-04).** `scratchpad/slice-vq.mjs` threw if app.js already carried the
  twin, so it could create the block once and never update it — and the only
  remaining way to change the twin was to hand-edit app.js, which is exactly
  what four lost browser twins came from. A twin generator must REPLACE in
  place, be TRACKED (a gitignored directory has been wiped twice), and carry a
  `--check` mode so CI fails on drift rather than a reader finding it.
- **A generator that edits a block in place deletes anything a later hand-edit
  puts inside its boundaries.** Four browser twins were lost to three
  regenerations; a predicate app.js twins is SLICED VERBATIM on the day it ships
  and never typed into app.js.
  **AND IT HAD BECOME SYSTEMATIC RATHER THAN INCIDENTAL, FOUND 2026-10-04 BY
  ACCIDENT.** FOUR MORE twins were sitting inside those boundaries unsliced —
  `hasNoFundIdentity`, `isLabelOnlyName`, `isSentenceRow`, `isNonIssuerCell` —
  so any run of `gen-generic-twin` deleted all four **plus BOTH compositions**,
  replacing the composed `isGenericName` with the bare `isGenericTypeName`: 263
  deletions, 7 insertions, un-publishing ~1,088 rows / 2.5M participants of
  suppression. All five are now sliced and both compositions emitted, proved
  behaviour-preserving by the render diff returning the identical 574 rows.
  ***The uncomfortable part is how it surfaced — a new arm referencing an
  undefined symbol. Nothing tested that the generated block was still
  generated.*** **And no per-predicate tether could have: each checks its OWN
  function, and the change that mattered most was to the EXPRESSION they are
  composed into.** `smoke-test` now cross-checks the COMPOSED gate with a case
  only `hasNoFundIdentity` can answer. *A tether per predicate is not a tether
  on the expression the page evaluates* — so after touching anything inside a
  generated block, RUN the generator and diff, and ask what tests the
  composition rather than its parts.
- **The page is the artifact.** A store-side proxy for what changed is not the
  page; regenerate and diff the files.
  **AND IT IS THE ONLY HONEST CHECK ON A STORE-SIDE COUNT (2026-10-04 18:3xZ).**
  A published figure of 574 rows / 4,564,065 ppl was wrong because the render
  diff credits every MEMBER plan of an ack while both surfaces serve a TRUST's
  menu only where the plan's own lineup is unusable — the THIRD miss of that
  condition and the second in three cycles, one cycle after writing *"a
  measurement of what a page PUBLISHES must apply every condition the page
  applies, in order."* ***Re-reading the rule did not catch it; a `grep` of the
  regenerated pages did*** — PepsiCo was in the count, PepsiCo has a page, and
  the string was on no page at all. So: **after any store-side count of
  published rows, pick one plan from it that has a crawlable page and grep for
  the string.** A hit confirms the count's premise; a miss means a condition is
  missing.
- **SUFFICIENCY IS NOT NECESSITY — A TOKEN-ALONE TEST DETECTS AN INERT ARM, A
  LEAVE-ONE-OUT DECIDES WHETHER ONE SHIPS (2026-10-04).** Measuring ten
  candidate vocabulary tokens one at a time reported `instr` reaching **0 rows**
  — the exact signature this record calls untested machinery — and it was
  necessary for 3, because the filed string needs `corp` AND `instr` together.
  Run both tests: alone (is it inert?) and leave-one-out (is it load-bearing?).
  Six tokens failed both and were refused.
- **DIAGNOSE a refusal before reporting it** — call the most harmless tool on the
  same server. And **a blocked tool is not a blocked goal**: enumerate the other
  mechanisms that reach the same outcome.
- **A diagnosis that cannot be reproduced is not a diagnosis.** What worked on
  the hardest bug on this record was not a better theory but making the program
  SAY what happened.
- **A SYMBOL CAN BE RIGHT FOR THE FUND AND WRONG FOR THE VEHICLE, AND NO COUNT
  CAN SEE THE DIFFERENCE (2026-10-09).** A resolver gain was measured at 20,181
  rows with swaps 0, losses 0, every fixture green and a whole-store diff clean
  — and 51,491 of those rows were typed `Pooled separate account` or
  `Collective trust`, where the plan holds a wrapper that invests in the fund,
  at the wrapper's higher cost. `fund-er.js` had carried the rule for weeks and
  the matcher could not apply it, because `resolveHolding` is never handed the
  TYPE cell. **What found it was a SEEDED UNIFORM DRAW that printed each row's
  own type beside the answer** — the same instrument-completeness rule as *print
  every field of the ANSWER the page acts on*, met on the vehicle instead of the
  asterisk. So: when a change asserts an identification, ask what the filing
  says the HOLDING IS, not only what it is called.
- **AND ASK WHETHER THE PAGE EVER CALLS THE FUNCTION ON THAT ROW AT ALL
  (2026-10-09).** 10,718 rows of the same gain were phantom: `renderRow` gates
  `lookupTicker` on `!gicRow && !subtotalRow && !loanRow && !annuityRow &&
  !contractRow` and then overrides `tk` outright for a loan or employer-stock
  row, so a key written for them can never be read. Sharper than *a FLAG THAT
  FLIPS IS NOT A CELL THAT CHANGES*: there an arm's verdict was displaced by an
  earlier one in the same chain, here the function the measurement calls is one
  the page DOES NOT CALL on that row. Measuring through the right function with
  the right argument is still not enough if the caller skips it — read the
  CONDITION on the call, not only the call.
- **AN INSTRUMENT THAT CANNOT OBSERVE THE CLASS OF CHANGE UNDER TEST REPORTS A
  CLEAN NO-DIFFERENCE (2026-10-09).** `trace-filing --vs` printed rows, ratio and
  confidence and **no features**, so comparing v202 against v203 — a
  feature-only version — produced two identical blocks that read as "nothing
  changed". The same harness had also been **unrunnable** since v201 (it copied
  `lib-4i.mjs` alone to a temp dir, and v201 added `import … from
  "./lib-quote.mjs"`), and its temp dir broke lib-4i's `../sec-funds.json` read
  behind an `existsSync`, so the baseline would have run with no SEC table while
  the working tree ran with one — **silently**. Fixed: the whole module graph is
  walked transitively from the SAME ref and a missing file **throws**, because
  resolving it against the working tree would mix two versions into one
  "baseline"; the layout keeps the data files reachable, holding the corpus
  constant and varying only the code; and features print with quotes in full.
  Controlled both ways on real filings — Arcosa moves `Immediate` → `2-year
  cliff` exactly as v203 is registered to, and a manufactured ref whose lib-4i
  imports a missing module throws rather than reporting a baseline it could not
  produce. *A no-difference is a finding only once the instrument has been shown
  able to see the difference* — the same shape as *a check that prints 0 on a
  quiet store has not been tested*, applied to a comparison instead of a count.
- **A BUDGET ENFORCED AT THE TOP OF A LOOP IS NOT A BOUND ON THE BODY OF THE
  LOOP (2026-10-09, run #605).** One shard ran **3h14m** against nineteen
  siblings at 38–55 minutes, blocking the merge until it was cancelled by hand.
  `TIME_BUDGET_MIN=320` is checked BETWEEN filings and a hang inside a filing
  never returns to the loop to be checked; `timeout-minutes: 355` was 160
  minutes away. The cause: **ten `execFileSync`/`execFile` sites spawn
  `pdftotext`, `pdftoppm`, `pdfimages` and `tesseract` and not one passed
  `timeout`**, so each waited forever by default. Fixed with per-binary ceilings
  and `SIGKILL`, controlled both ways (a wedged sleep dies at 1507ms; a real
  filing extracts 361,202 chars in 1076ms against a 180s ceiling — 167×
  headroom, so the ceiling cannot refuse honest work). **The ceilings are
  generous on purpose: too TIGHT reproduces #604 exactly, because `pdftotext`
  throwing is stored as `e:"pdftotext"` and DESTROYS the entry — so the guard
  pointed at this fix is #604's own `extraction-failures` HIGH.** *When a fix's
  failure mode is the previous defect, aim the previous defect's instrument at
  it.*
  **AND THE DIAGNOSIS CAME FROM TWO STRUCTURAL FACTS, NOT A LOG:** no
  `results-N.json` was written and that flushes every 250 filings, so the hang
  was inside the first 250; and the work list is partitioned
  `i % PARSE_SHARDS === PARSE_SHARD` over an assets-sorted list, so **every
  shard's composition is near-identical by construction** and a 3.5× outlier
  cannot be a load difference.
  **PLUS: A CANCELLED STEP REACHES NO BRANCH GATED ON EXIT STATUS.** The shard's
  40-line tail printed only `if [ "$ec" -ne 0 ]`, so the one failure mode where
  the log is the sole evidence produced none — #604's defect one run later. Use a
  `trap`, so the tail lands on success, failure, timeout and cancellation alike.
  `docs/accuracy-log.md` 2026-10-09 (10:3xZ).
- **AND THE NEXT LAYER OUT: A PROGRAM THAT SAYS WHAT HAPPENED AND NOTHING THAT
  ADDS IT UP (2026-10-09, run #604).** `>/dev/null 2>&1 || true` on the parse
  job's `apt-get install` — with no `apt-get update` — let an ATOMIC two-package
  install fail entirely while prep's one-package install succeeded, so
  `pdftotext` was absent on all twenty shards, **68,865 filings were downloaded
  and read as nothing, and the run reported 99.7% coverage.** Only the merge
  job's publish gate caught it, 4h20m in, and v203 was suspected for an hour
  first. Three independent paths each enumerated the failure shapes their author
  had in mind: *the install discarded both streams and its exit code*;
  **`fetch-4i`'s `pdftotext` branch was the only error path that destroyed an
  entry and incremented no counter**, so the per-shard tally said `download=5`
  while 3,448 filings were wiped; and `audit-data`'s completeness line knew two
  `e` codes where the store carried three. ***A SUPPRESSED COMMAND IS AN
  UNINSTRUMENTED COMMAND***, and `|| true` on an install buys nothing a version
  probe does not buy better. **When adding an error branch to a loop that reports
  a tally, ask what the SIBLING branches do with the tally** — the same shape as
  asking what the sibling guards do with the quote. And **an enumeration of
  failure shapes goes stale exactly like a vocabulary**: derive it from the `e`
  codes present in the store, not from memory. Fixed with `apt-get update`, an
  un-redirected install, a version probe of every binary the job calls, the
  missing counter, and an `extraction-failures` HIGH at **0.1%** — a tenth of the
  download threshold, because a 403 PRESERVES the stored entry and an extraction
  failure DESTROYS it. Both controls run (quiet store 0, #604's shape FIRES).
  `docs/accuracy-log.md` 2026-10-09 (06:5xZ).



---

## APPENDIX — the three operating sections in full, as they stood before the 2026-11-05 condensation

The live `CLAUDE.md` carries each of these condensed. The `Store` block is kept
here for a different reason than the other two: **its figures were already stale
when it was cut** (112,652 plans against a store of 115,641), so it is a record
of the failure mode, not a reference.

### ## Operating protocol (hard-learned)  (252 lines)

## Operating protocol (hard-learned)

- **EVERY FULL FORM GETS LISTED AND DESCRIBED, AND EVERY UNKNOWN GETS A
  DIAGNOSED CAUSE (owner directive, 2026-09-02).** The work does not stop at
  "no schedule found". That label describes US, not the filing, and shipping it
  as though it described the filing is how State Farm sat for weeks marked as a
  gap while its 55-fund Vanguard menu sat on page 3 under a textbook heading.
  So: an item is not allowed to rest as unknown. Open the filing, find out why,
  and record the cause — parser defect, absent from the public copy, scanned,
  master-trust-held, or genuinely not filed. `scripts/size-class.mjs` buckets a
  whole set by cause in one pass and is the cheap way to do this at scale;
  `scripts/gap-verify.mjs` distinguishes "we cannot read it" from "it is not
  there". A cause that is merely plausible is not a cause — **instrument before
  believing one.** The v100 defect was first diagnosed by reading the text and
  the reading was wrong; printing the parser's actual loop state gave a
  different and correct answer in one run.
- **ACCURACY IS THE FIRST PRINCIPLE (owner directive, 2026-07-25).** Every
  accuracy defect gets a permanent entry in `docs/accuracy-log.md`: what was
  wrong → the change → the prevention. Never delete entries. Every parser
  cycle must include hands-on filing review — sample the worst
  coverage/correctness class, compare extraction to the filing text, feed
  fixes back as patterns + regression specimens + log entries. This loop
  never stops.

- **Always-on accuracy machinery (2026-08-09, owner directive: constant
  checking/updating/improving)**: (1) every merge run appends a line to
  `docs/coverage-history.jsonl` (universe, confident lineups, match/vesting/
  rk coverage, fee-codes %, HIGH/WARN counts, and as of 2026-10-03 **`pv`, the
  PARSER_VERSION that wrote the line**) — trends are diffable, dips are
  regressions. **BUT `tkExact`/`tkComparable` are a RE-IMPLEMENTATION of
  `lookupTicker`, not a call to it, so they go blind whenever an arm is added
  to the page and not to `audit-data` — which happened twice, costing 1.11
  points: `f.ftk` (read FIRST on the page) and the whole `sec-tickers.js`
  table (read LAST, 19,413 published rows), both fixed 2026-10-11 08:1xZ.
  *Nothing executes a comment asserting equivalence*, and that comment had
  claimed the call for weeks — check the arm list against app.js's whenever
  either moves. **`pv` was added because a question about our own cadence was
  unanswerable from 374 lines of our own record:** measured over all 373
  consecutive pairs, 51.2% are identical and 48.8% move a number, longest
  identical streak **34** — so three identical runs is evidence of nothing — but
  the line did not say whether a PARSER run had occurred, so that 48.8% mixes
  two populations and says nothing about INCREMENTAL runs specifically. *A
  measurement that answers a different question than the one asked is not a
  partial answer, it is a different fact.* `docs/accuracy-log.md` 2026-10-03
  (08:2xZ); (2) the merge job maintains an auto-managed GitHub issue
  "Data audit: HIGH findings (auto)" from audit-high.txt — updated every
  run, self-closing when clear; (3) a daily 13:00 UTC scheduled session
  ("wampo daily accuracy cycle" Routine) reviews runs, checks the trail,
  does one hands-on filing review from the worst class, ships clear-cut
  fixes, and mirrors main. Known-baseline HIGHs: 4 contrib-limit outliers.
- **GAP IN THE MACHINERY, MEASURED 2026-09-10 — the triage sees LOSSES, not
  SWAPS, and a swap can halve a plan's coverage silently.** #254 moved 157
  plans off a prior-year lineup onto their own newest filing. Every count-based
  check calls that an upgrade and none of them looks at what the new parse is
  worth: `confident` stays 1, the total does not move, so the loss triage never
  sees it. Measured across all 157: **94 held or grew their row count**, 10
  dropped below 60% of it — and those 10 are FINE, because their ratio moved
  TOWARD 1.0 (Extron 55 rows @ 0.81 → 7 @ 0.97, Northeast Georgia 19 @ 1.19 →
  7 @ 1.00), which is the signature of the prior year having carried extra
  rows rather than of lost detail. **The real warning sign is the ratio moving
  AWAY from 1.0, and exactly 2 did**: Prevost Car 15 rows @ 0.90 → 15 @ **0.46**
  (`20251010094229NAL0017569266001`) and Pediatrics West 33 @ 0.95 → 37 @
  **0.51** (`20251008185545NAL0003501731001`). Nothing is fabricated — the rows
  are real — but each now publishes a menu accounting for about half the plan's
  money, and both clear `isConfident` only because the floor is 0.45.
  Small (1,005 participants between them). **SHIPPED 2026-09-11**: merge-4i
  emits `swaps-degraded.txt` beside `losses-triage.txt` and audit-data raises
  them as **WARN** — 2 of 157 is too small a population to be allowed to drown
  the four baseline HIGHs. Verified with a positive control end-to-end through
  the real merge, both directions: a crafted delta swapped two plans off their
  prior-year lineups at once, one landing at 0.46 (flagged) and one landing at
  1.00 with rows cut 15→5 (NOT flagged — the Extron shape). **A check that
  prints 0 on a quiet store has not been tested.**
- **Every re-parse must be a provably better version (owner directive
  2026-08-12)**: (4) merge auto-triages confidence LOSSES — any lost
  lineup whose old parse was real-menu-shaped (n≥7, or n≥5 at ratio
  0.7–1.3) becomes a `reparse-loss` HIGH (losses-triage.txt → audit);
  junk-cleanup losses pass silently, broken real menus cannot; (5) audit
  prints a REPARSE VERDICT comparing confident/match/vesting/lineups to
  the previous run's coverage line and flags `reparse-regression` HIGH
  beyond tolerance (confident −200, match/vesting −150) — a regression
  must be justified with sampled losses or rolled back BEFORE mirroring
  main. Mirroring after diff review is what kept the v49 over-cut
  (−1,590) off the live site.
- **Verify starts, not just finishes**: after ANY push meant to trigger a
  run, confirm within a minute that the run actually exists (list runs via
  API/MCP). A dropped webhook once went unnoticed for two days because
  monitoring only watched for the data commit. Never tell the owner
  "lands tonight" until the run is observed in_progress.
  **THE PUSH TRIGGER IS INTERMITTENT — WHICH IS WORSE THAN BROKEN
  (2026-09-09, corrected the same hour it was first written).** Three kick
  pushes in a row (v116 19:12Z, v117 20:42Z, one earlier) matched the path
  filter and the branch, carried no `[skip ci]`, and produced **no run at
  all**; `workflow_dispatch` with `ref` = the dev branch started #238 and #239
  within seconds each time. That looked like a dead trigger, and it was written
  up as one. **Forty minutes later a merge-4i commit pushed WITHOUT `[skip ci]`
  fired instantly** — run #240 — while #239 was 30 minutes into the v117 parse,
  and concurrency cancelled it. **CORRECTED 2026-09-09 22:10Z: #239 did NOT
  survive.** #240 was cancelled thirteen seconds after it appeared and the run
  list still showed #239 `in_progress`, which was read as a rescue — but the
  cancellation of #239 had already been issued, its merge job ran under
  `if: always()`, and the branch took a PARTIAL v117 store (44,466 acks at
  pv=116 beside 24,237 at pv=117). A run's status in the listing lags its
  cancellation; only `conclusion` settles it, and the honest test of
  completeness is the pv distribution, not a status field read seconds after
  the event.
  So both halves of the rule stand and neither may be relaxed:
  **(1)** `[skip ci]` on EVERY `scripts/**` commit made while a run is in
  flight — a trigger that fires only sometimes still fires; **(2)** after a
  kick push, dispatch rather than waiting, because it also sometimes does not.
  The run listing immediately after any push is the only evidence that counts,
  in both directions.
  **AND (3), MEASURED 2026-10-02 AT THE COST OF AN HOUR — "IMMEDIATELY" IS TOO
  EARLY, AND A RACING DISPATCH DESTROYS THE RUN IT WAS MEANT TO REPLACE.**
  I pushed the recordkeeper fix, read the listing seconds later, saw no run,
  applied rule (2) and dispatched. **The push trigger then fired at +90
  seconds**: #553 (push) and #554 (dispatch) appeared on the same SHA eight
  seconds apart, concurrency cancelled #553, and cancelling the duplicate #554
  left **nothing running at all** — both ended `cancelled` and the fix did not
  run. *Cancelling the duplicate does not revive the original.*
  **So: after a push, wait at least two minutes and re-read the listing before
  dispatching. If a `push` run has appeared, do NOT dispatch** — a
  `workflow_dispatch` on the same SHA is not a safety net, it is a second run
  that concurrency resolves by killing the first. Dispatch only when the listing
  still shows nothing after that wait. Nothing was lost here (both cancels
  landed in prep, before any merge, and no partial store was committed) but the
  next one may not be so cheap.
- **AND VERIFY THE CONCLUSION, NOT JUST THAT A RUN EXISTS (2026-09-11).** The
  rule above covers a run that never started. Its mirror image cost three days:
  **site-test was RED for ten consecutive runs, #47 to #56, from 2026-09-08**,
  and several commits in that window say "smoke and map tests green" in their
  own messages. Those were true LOCALLY. Nobody opened the CI conclusion. A red
  guard is worse than no guard, because its name sits in the workflow implying
  coverage that has not existed — and once it is habitually red, a REAL failure
  is invisible among the noise. **After any push that triggers site-test or
  build-data, read `conclusion` on the resulting run before believing the
  change is verified.**
  The cause was two of my own defects in `map-test.mjs` (`e142b123`), and one
  of them is a trap worth naming: `cwd: "/home/user/no-app"` — a hardcoded
  SANDBOX path — makes Node report **`spawn python3 ENOENT`**, which is
  indistinguishable from python3 being absent from the runner and sent the
  first reading of the failure at the runner image. The disproof was in the
  same log: `smoke-test.mjs` spawns the same binary in the same job and
  succeeds; it simply omits `cwd`. **Never hardcode the sandbox path in
  anything CI runs** — and when a spawn reports ENOENT, suspect the cwd before
  the binary. Fixed, and #57/#58 are the first green site-test since
  2026-09-08.
- **Read the data stores through `scripts/lib-schema.mjs`** — `loadPlans()`,
  `loadStatus()`, `loadTrusts()`. A guessed field name throws and names the
  real fields instead of returning `undefined`. Three wrong published numbers
  in one session came from `plan.provider` (it is `recordkeeper`; population
  inflated 611→15,024), `trust.confident` (mtias trusts carry only ack/name/
  planYear/assetsEOY — confidence is in lineups-status; **$826.5B** misfiled),
  and a plan's `assetsEOY` passed to a harness parsing the TRUST. Self-test:
  `node scripts/lib-schema.mjs --selftest`. **Corollary rule:** a number that
  comes out suspiciously round, uniform, or exactly zero is reporting on the
  query, not the data — check the query before publishing it.
- **AND ITS "MATCHED PAIR" NOTE CANNOT SEE MERGE-SIDE CODE — CORRECTED
  2026-10-10.** The note compares `PARSER_VERSION` to the store's dominant `pv`,
  but `merge-4i.mjs` carries six NAME-REPAIR arms that rewrite the store at
  MERGE time and move no version, so for a change to that file the equality
  holds **by construction** and the claim is unearned rather than checked.
  Measured: main took the self-wrapping-duplication code beside a store whose
  shard 10 still carried `LENDING (TIER J) NT COLLECTIVE S&P500 …`, under a
  message saying the data was not stale. Benign there (one improvement behind,
  not wrong) and NOT in general — a merge-side arm that WITHDRAWS a false claim
  would mirror with the claim still live. Fixed by SEPARATING the two classes
  rather than widening the test, because the block's own comment records that
  warning on every data-code mirror was wrong on the normal path and *a check
  wrong on the normal path is worse than no check*. ***A guard's claim must be
  keyed on a witness that can see the class of change it is describing.*** And
  the find came from a wrong prediction: I expected a REFUSAL (the in-flight
  guard is scoped to a run on **main**, and that run was on dev, so it was right
  to pass) — *a guard that answers differently than expected is a reason to read
  what it SAID, not only whether it fired.* `docs/accuracy-log.md` 2026-10-10
  (04:2xZ).
- **Mirror ONLY with `bash scripts/mirror.sh`.** It refuses when main carries a
  commit the branch lacks (the daily schedule commits data straight to main)
  and when local disagrees with origin, and prints what a force push would
  destroy. Both refusals have negative-control tests.
  **THE DATA GATE IS PLAN-KEYED AS OF 2026-09-30 AND THE ACK-KEYED VERSION WAS
  HARMFUL, NOT MERELY NOISY.** On a DOL refresh it reported **7,830 lost
  lineups** where **22** plans actually stopped being served — 7,585 were the
  same plan under a newer ack, 171 wind-downs ($0 year-end, correctly no menu),
  82 moved to the SHORT FORM (no attachment BY LAW). Presenting 7,830 unreadable
  rows pushes the operator onto `--force-data`, **which then rubber-stamps the
  22 real losses inside it** — *a gate that can only be satisfied by overriding
  it is not protecting anything.* Both stores ship their own `plans-all`, so the
  ack → EIN|PN join needs nothing new stored; `merge-4i` cannot ask this because
  it purges superseded acks (`merge-4i:88`) and then cannot name the plan.
  **An ack owned by no plan is resolved through its MEMBER PLANS** — without
  that the gate reads 18 and silently drops Levi Strauss (8,288) and Motrex
  (2,939), which are served by their TRUST and never by their own ack, the fifth
  instance of a count keyed on plans being blind to a trust.
  **`MIRROR_GATE_MAIN_REF` + `MIRROR_GATE_BRANCH_REF` replay a pair on demand**
  (both sides needed overriding; until 2026-10-04 only the main side did, so
  "replays any pair" was false — see `scripts/mirror-gate-test.mjs`, and note a
  replay exits **2**, never 0). The hand-rolled
  `git push --force-with-lease=main …` is retired: running the check by eye
  failed on 2026-09-02 — the check printed the offending commit and an
  unconditional "(nothing above…)" echo overrode the reading of it.
- **Size the class before reading the filing.** The measurement script is
  usually ten lines and either justifies the deep dive or cancels it. The
  US Foods heading defect, sized first, recovered **0** of its 30 target
  filings; the Medtronic column investigation was sized only after it had
  consumed most of a session.
- **RANK to pick what to read; draw RANDOMLY to predict what a fix wins**
  (2026-09-09, after the same error twice). v101 was projected at 65% and
  delivered 2.5%; v112 was projected at ~125 plans from a 2-of-8 hit rate
  and delivered 10. Both projections came from samples taken off the TOP of
  a size-ranked list. Large plans are systematically different — they file
  long attachments where both a fair-value note and a real menu exist, while
  the bucket's bulk is small plans with nothing to recover. A top-N sample is
  the right way to choose which filings to OPEN and the wrong way to estimate
  a bucket-wide yield. Both times the RE-SIZE caught it, which is why the
  re-size is not optional.
- **Write scripts to a FILE, never inline in `node -e` or a heredoc.**
  Backticks and parens trigger shell command substitution — this mangled two
  commit messages and broke a report script mid-run, all after the rule was
  already written down.
- **Full process review with evidence: `docs/process-review.md` (2026-09-02).**
- Runner OOM (Jul 24): parse jobs need NODE_OPTIONS=--max-old-space-size,
  results flush every 250 filings, artifacts upload if: always() — crashed
  shards hand progress to the merge; retries converge.
- Repo must stay PUBLIC — private-repo Actions quota dies in one re-parse
  (~45 runner-hours). Changing visibility unpublishes GitHub Pages
  (re-enable in Settings → Pages, serve main).
- **Curated overlay never beats filed data** (flipped 2026-07-24):
  provider/match/vesting/tax flags prefer extraction; curated only fills
  gaps. data.js predates the pipeline and goes stale.
- **Smoke test** (site-test.yml → scripts/smoke-test.mjs) runs on every
  frontend push: boots the site, opens full-form/master-trust/short-form
  specimens picked from live data, fails on undefined/NaN leaks or missing
  explanation rows. Run locally before pushing frontend changes.
- **A frontend change must re-derive the cache-buster: `node
  scripts/stamp-assets.mjs`, then commit `index.html`.** The stamps are sha256
  content hashes of `app.js`, `styles.css`, `data.js` and `fund-er.js`, so
  changing one of those without restamping leaves `index.html` pointing at the
  old URL and **a returning browser keeps the cached copy — the change ships and
  no reader sees it**, which is what the owner reported on 2026-10-02 as
  "nothing is updated in wampo" after four stamps went up to seventeen days
  stale. `site-test` enforces it with `--check`, and **that step runs BEFORE the
  Playwright install, so a stale stamp means the smoke test did not run at all**:
  *a red gate early in a job is not one failure, it is a job that stopped, and
  every later step is unverified rather than passing.* It caught the very next
  frontend commit after it shipped (`83a76dba`, whose message said "smoke-test
  green" — true locally).
- **Correctness check** in audit-data.mjs: every displayed formula's numbers
  must appear in its own quote (Jul-24 baseline: 252/43,488 = 0.58%
  mismatches, mostly quotes truncated before the formula — fixed by
  windowing sentence() around the match; expect near-zero after v18).


---

### ## GitHub efficiency  (179 lines)

## GitHub efficiency — what is actually scarce (MEASURED 2026-09-01)

**Do not optimise for GitHub Actions minutes. They are free and unlimited here,
and that is verified, not assumed.** Run #186 — the full universe re-parse, 15
jobs, 13 parse shards, 5h11m wall and roughly 55 runner-hours — reports
`billable.UBUNTU.total_ms = 0`. The repo is `"private": false`,
`"visibility": "public"`, and GitHub bills nothing for standard hosted runners
on public repositories. Check it yourself before believing otherwise:
`actions_get` with `method: "get_workflow_run_usage"` on any run id.

**This means the repo staying PUBLIC is the entire basis of the free tier.**
Making it private would put ~55 runner-hours per re-parse against a 2,000
minute/month allowance — one re-parse would exhaust roughly 27 months of quota.
That is why "keep the repo public" is an invariant and not a preference. Note
that changing visibility also unpublishes GitHub Pages.

**What IS scarce, in order:**

1. **Wall-clock time before a deadline.** A full re-parse costs 4.5 hours of
   calendar time whether or not it costs money. Cancelling one by pushing to
   `scripts/**` mid-run destroys those hours — that is the expensive mistake,
   not the minutes.
2. **Assistant session usage.** The genuine monthly limit that has actually
   been hit is the assistant's, not GitHub's. Long polling loops, re-reading
   large tool outputs, and re-deriving facts already written down burn it for
   nothing — but **verify a state file before trusting it**, because
   `docs/cadence-state.json` sat for two weeks saying
   `partialDataWarning: "ACTIVE ... DO NOT MIRROR"` about a run cancelled in
   August while the branch held a complete store. A stale state file does not
   merely go unread; it blocks correct action.
3. **Concurrency**, not consumption: 20 concurrent jobs on the free tier. The
   matrix uses 13 shards plus prep and merge, so there is headroom but not
   unlimited headroom for widening the matrix.
4. **GitHub API rate limit** (5,000 authenticated requests/hour) — reached only
   by polling in a tight loop, which is never necessary here.

**The rules that follow, all of which save the scarce things:**

- **Never push to `scripts/build-data.mjs`, `fetch-4i.mjs`, `lib-4i.mjs`,
  `merge-4i.mjs`, `scripts/.kick` or the workflow file while a run is in
  flight.** Concurrency cancels it and 4.5 hours evaporate.
- **Cancelling a run does NOT stop it committing.** MEASURED 2026-09-09: run
  #235 was cancelled deliberately (v115 superseded it) and its **merge job ran
  anyway** — `if: always()` is what lets crashed shards hand their progress to
  the merge — committing a PARTIAL re-parse to the branch at 17:03Z: 6,500 acks
  at pv=114 beside 62,205 at pv=113. Harmless here (every coverage metric came
  out byte-identical, and the superseding run re-parses everything because the
  work list is "pv ≠ current"), but it means the branch can carry mixed-version
  data at any moment after a cancel. **Check the pv distribution before
  mirroring, always** — one dominant pv plus the ~190-row old-version tail is
  the completeness test, and a second large pv cohort means partial.
  **AUTOMATED 2026-09-10 — stop doing this by eye.** `audit-data.mjs` now
  raises `partial-store` when the dominant pv covers <97% of acks. The eye is
  what missed it on #239 AND on #244, so the rule stays but the enforcement
  is no longer human.
- **A run can FINISH and still not have READ the universe, and that is a
  separate failure from a partial store (2026-09-10).** Run #244's thirteen
  shards all completed normally in ~84 minutes against a 320-minute budget —
  and **11,495 of its downloads failed, 16.72%**, against 63 (0.09%) in the
  run an hour earlier. Failed downloads correctly keep the stored entry and an
  old pv (the v37 protection), so nothing is lost; but nothing is refreshed
  either, and **the coverage line rose while a sixth of the universe went
  unread and every check passed.** `audit-data.mjs` now raises
  `download-failures` above 1%.
  **CAUSE SETTLED 2026-09-10, and it is NOT a download failure.** #246 produced
  exactly 11,495 failures and exactly 4,029 stale-confident acks — identical to
  #244 to the digit, **100.00% the same ack set**. Deterministic, so neither
  "v118's load" nor "an S3 incident" survives. The filings are fine: a random
  20-ack probe answered **HTTP 200 twenty times of twenty**, the production
  `download()` succeeded on 8 of them, and every `analyzePdf` step ran clean on
  6 samples. The failures sit 5-13% through the first 90% of the assets-sorted
  work list and **95-100% across the last decile**, which is 93-100% $0
  year-end assets.
  **MECHANISM FOUND 2026-09-10 and FIXED — one missing guard.** `parse4i`'s
  early exits return a bare `{found:false, why}` with **no `funds` array**;
  `isConfident` opens with `parsed.funds.length`. Harmless while callers
  checked `parsed.found` first — but **v118 changed the OCR trigger from
  `!parsed.found` to `!isConfident(parsed)`**, so every filing whose schedule
  could not be located threw a TypeError out of `analyzePdf`, was caught by the
  outer handler and filed as a download failure. Same bug killed the 31 stored
  lineups: the prior-year rescue calls `analyzePdf` too. Fix guards the SHAPE
  (`!parsed.found || !Array.isArray(parsed.funds)`), so future callers are safe.
  Verified: the 8 failing specimens re-run clean and FIVE publish — JPMorgan 80
  rows, CVS 80, Stanford 65, Broadcom 33, Anthem 6.
  Four hypotheses (time budget, disk, S3/load, missing shard) were each refuted
  by evidence before this; none was ever a code theory. **What worked was not a
  better theory but making the program SAY what happened** — the answer came in
  the first eight lines of the next run, naming the function and the line.
  And the cheap reproduction only existed because the store was fresh: with 57k
  acks at the current pv, the work list IS the failing set, so
  `PARSE_SHARD=0 PARSE_SHARDS=1 BATCH_4I=8 node scripts/fetch-4i.mjs` runs the
  real production path over exactly the broken population and writes only a
  delta. **Testing the parts is not testing the path** — `parse4i`,
  `extractPlanFeatures` and `classifyDocument` each succeed on these filings;
  the defect was in the glue.
  **The shipped defect this exposed:** `gap-census`/`gap-list` rendered
  `e:"download"` to readers as *"the public copy has been withdrawn from the
  EFAST2 bucket (403)"* — false for 20 of 20 probed. One code carried two
  meanings. HTTP failures keep `download`; anything else is now `analyze` and
  says the gap is ours. **An error code is a published claim.**
  **RE-PROBED WHOLE-POPULATION 2026-09-12 and this time the claim HOLDS.** The
  residue is **68 acks**, and `gap-census` still renders their `e=download` to
  readers as "withdrawn from the EFAST2 bucket (403)". All 68 were HEAD-probed
  — the entire population, not a sample — and **68 of 68 answered 403.**
  **RE-PROBED AGAIN 2026-09-15 at 78 acks: 78 of 78 answered 403.** v124's run
  reported `dl` 68 -> 78 and the next incremental run reported 78 again — the
  #244/#246 test, where an identical count across runs kills "transient S3" and
  points at code. It did not this time: the bucket genuinely grew by ten
  withdrawn filings, and `e=download` still means exactly what it publishes.
  Store-wide error codes at that point: `no-section` 7,128, `download` 78, and
  **zero `analyze`** — the v118 null-deref class is fully gone.
  The habit is the point: predict the discriminating test, run it, and let it
  exonerate the code as readily as convict it. The
  split did its job: what survives under `download` really is gone. These 68
  are also the whole of the `pvTopShare` tail and the whole work list of an
  incremental run (#271 processed exactly them and nothing else), which is why
  a quiet hour costs 68 doomed downloads and no more. Re-probe rather than
  inherit the label: a claim that was false once is not thereby false forever,
  and it is 68 requests to find out.
  **Why it was unknowable:** the outer `catch` labelled every exception
  `download`, the message went only to `summary`, and in `PARSE_SHARD` mode —
  the only mode production runs — the job `process.exit(0)`s *before* the
  summary prints. Reasons were computed and discarded on every run ever made.
  Both fallback catches were silent too, and one of those cost the 31 lineups.
  All four now log, with a per-shard failure tally.
  Note also how the diagnosis went: "hit the time budget" and "disk exhaustion
  from OCR" were both confidently wrong before those two. **A diagnosis that
  cannot be reproduced is not a diagnosis** — "do the same acks fail twice?"
  took one script and ended a story that had survived two runs and two
  documents.
- **`[skip ci]` on every parser commit made outside the 1–7 AM window**, so
  work batches into one nightly re-parse instead of firing several.
- **BUT THE HAZARD IS CANCELLATION, AND CANCELLATION IS BOTH REF-SCOPED AND
  PATH-SCOPED (2026-10-03).** `[skip ci]` is written here as "every `scripts/**`
  commit while a run is in flight", which is broader than its own mechanism in
  two independent ways, and the rule as written would stall the cycle for hours
  at a time: **(a)** concurrency is `group: build-data-${{ github.ref }}`, so a
  dev-branch push **cannot** cancel a run on `main` — and the main cron fires
  roughly every 3.6 hours, so a literal reading holds dev work most of the day;
  **(b)** the push trigger's path filter is **six files**
  (`build-data.mjs`, `fetch-4i.mjs`, `lib-4i.mjs`, `merge-4i.mjs`,
  `scripts/.kick`, `build-data.yml`) — `audit-data.mjs`, `merge-4i`'s tests,
  `lib-disclose.mjs` and every other script create no build-data run at all.
  Measured: `audit-data.mjs` was pushed to the dev branch while **#564 was
  mid-run on main**, no run was created, and #564 ran on. So hold `[skip ci]`
  for a commit touching one of those six files while a run is in flight **on
  the same ref**, and do not hold anything else.
  **WHAT DOES NOT RELAX: a run in flight on main is still a reason not to
  MIRROR.** #556 committed stale-code data eight minutes after a mirror
  (`mirror.sh` now refuses on exactly that). **Pushing to dev is safe during a
  main run; mirroring is not.** *A rule stated more broadly than its mechanism
  costs real hours, and the cost is invisible because nothing fails.*
  **AND THE SECOND HALF OF THIS LINE WAS STALE — CORRECTED 2026-10-09 BY
  OBSERVING #610.** It read "a scheduled run ALWAYS leaves main a data commit
  the branch lacks, which `mirror-gate` refuses until the branch adopts it",
  and the workflow has shipped the opposite since 2026-09-06: the merge job's
  last step (`build-data.yml:305`, `if: always() && github.ref_name == 'main'`)
  does `git merge-base --is-ancestor origin/$BR HEAD` and, when the dev branch
  is a strict ancestor, **fast-forwards the dev branch itself** — its own
  comment says two sessionless days in 2026-09-05/06 are why. Observed: #610
  committed `d0a5df78` to main and BOTH refs came back pointing at it, so the
  adoption chore did not exist and the only local action was `git merge
  --ff-only`. **The hazard survives only on REAL divergence**, where the step
  prints "dev branch has diverged from main — leaving it for a session to
  reconcile" and hands it to `mirror.sh`. *A procedure note can be made false
  by a shipped automation, and nothing fails to tell you* — the tell is the
  cycle finding nothing to adopt where the rule predicts something.
- **One re-parse in flight at a time**, and every scheduled cycle
  de-duplicates by checking for an in-flight run before dispatching.
- **Only a `PARSER_VERSION`/`OCR_VERSION` bump justifies a full re-parse.**
  Without a bump the work list is just the stale acks: run #187 took 7 minutes
  and 23 seconds of parsing. Do not bump a version to "refresh" data.
- **Do not poll a running job.** Dispatch, verify it started, and let a later
  hourly cycle pick up the verdict.
- The largest real inefficiency is measured and queued, not hypothetical:
  **3,700 filings (5.4% of the universe) are downloaded, rasterised and OCR'd
  on every full re-parse and produce nothing readable at all.** That is the
  thing to fix if a re-parse needs to be cheaper — not the runner count.


---

### ### Store, re-derived from the newest coverage line  (114 lines)

### Store, re-derived from the newest coverage line 2026-10-04

Universe **112,652 plans** — 68,538 full-form and **44,114 short-form**
(derived: `plans` − `fullForm`, both from the trail; the coverage line's
`entries` is LINEUP entries and is not the parse-status count, which this line
used to conflate) — 401(k)-type 2J + ERISA 403(b) 2L/2M, ≥100 participants at either end of the
plan year. A DOL refresh on 2026-09-30 moved it from 111,782; do not carry an
older figure forward.

**AND READ EVERY PARTICIPANT-WEIGHTED FIGURE IN THIS FILE WITH A ~3% CAVEAT.**
The participant-weighted universe is **116,001,210**, and **28 plans claiming
3,413,761 of them (2.94%) have a count no other field supports** at
beginning-of-year assets under $10 a head. Avalon Capital Management claims
**1,955,672** (second-largest in the universe, above Amazon) and is the only
plan of 112,652 whose claim equals a dollar figure on its own row. `activeParticipants`
corroborates 20 of the 28; the ~8 that nothing supports carry 89% of the weight.
**DO NOT CARRY 49 plans / 3,469,170, nor the first screen's 504 / 5,191,508** —
that one gated on END-of-year assets, which are $0 for a wind-down by
definition, so it swept in Kroger pn=004 (262,794 real ppl), Kaiser pn=037,
VMware and Neiman Marcus. The witness must be **BOY** assets.
`docs/accuracy-log.md` 2026-10-03 (19:5xZ) and 2026-10-04 (10:4xZ).

`confident` **60,182** · lineups 59,833 · entries 65,495 ·
match **43,312** · vesting **53,023** · roth 38,369 · **HIGH 4** ·
warn **556** · overshoot 370 · overshootTrust 12 ·
aggRow 114 · dl **93** · pvTopShare **99.9** (pv **203**) ·
tkExact **40.20** · tkComparable **3.41** · vestQuote **5,373**.
(vesting/vestQuote/dl/pv re-derived from the #607 line 2026-10-09 13:0xZ, the
first COMPLETE v203 store; `dl` 93 was HEAD-probed at 92/92 -> 403 minutes
earlier, so the code is honest and the bucket is growing.)
(`tkExact` **40.20** is re-derived from #642's line 2026-10-11 23:2xZ — the
REPAIRED-SPELLING ATTESTATION ship's 71 keys, landing dead on its registered
point estimate with exactly one of the line's 35 keys moving; the 40.19 below is
#640's and is the figure it replaces. The reading of the day's climb stands as
written.)
(`tkExact` **40.19** was re-derived from #640's line 2026-10-11 18:2xZ — the
CAPITAL GROUP ABBREVIATION ship's 4,575 keys, landing dead centre of its
registered 40.17-40.21 with exactly one of the line's 35 keys moving. It is the
LARGEST single-ship move this key has ever taken (+1.15), and it is real
coverage: 18,802 published+served rows gained an asserted symbol. **That is NOT
true of the 39.04 it replaces nor of the climb before it** — 37.88 was the data,
**38.99** is the corrected metric that stopped being blind to `f.ftk` and the
whole SEC table, 39.00 is MEFS, 39.04 is Admiral. *So read the day's 37.77 ->
40.19 as two different things added together: about a point of the counter
learning to count, and about 1.2 points of funds that really did gain a symbol.*
`dl` 93 was HEAD-probed at 92/92 -> 403, so the code is honest and the bucket
grows; vesting/vestQuote come from the first COMPLETE v203 store. Re-derive
before quoting.)

**`vestQuote` IS NOW 5,373 AND THE +92 IS v203's DELIVERY** — it counts STORED
quotes carrying no vesting label, so withdrawing a false `Immediate` label moves
a plan INTO this counter while its quote stays put, which is why the fall in
`vesting` and the rise here are the same number. **The 5,281 this line used to
quote was v202's delivery** (103 plans gaining a quote where nothing had been
stored — the one figure v202's registration denied) and is now history, not the
live figure. Read it with WITHHELD **32** (`node
scripts/vesting-quote-test.mjs`), down from 41 before v201; v203 was registered
to leave WITHHELD unchanged.

**`match` 43,312 IS LOWER THAN v199's 43,441 ON PURPOSE** — v199 and v200
withhold a misread formula rather than publishing it, so the fall IS the
improvement. Read it with `matchQuote` 5,396 and `matchQuoteShown`
1,849, both of which ROSE: a withheld plan reverts to quoting its
filing, it does not go blank. `features.matchMisread` holds every withdrawn
string, so the class stays measurable without re-deriving it.

**THE HIGH BASELINE IS 4 = 3 `contrib` outliers + `fabricated-name`.**
`audit-generic-names` sits above its 230 escalation threshold, so that HIGH is
STANDING rather than absent. **CI can report MORE than the local audit** — the
extra entries are self-clearing `reparse-loss` findings raised from
`losses-triage.txt`, a run ARTIFACT that exists only in CI. *A metric that
differs between CI and local is a question about the inputs, not the store.*

**THE IDENTICAL-LINE RUN, RE-DERIVED 2026-10-16 01:3xZ AND NEVER INCREMENTED:
25 on all keys, 25 on shared keys, DATE EXCLUDED**, over 470 trail lines
(longest in the trail 35 / 38; pairs identical 57.8% / 58.6%; date-INCLUDED the
trailing run is 7 and the longest 14 / 15). The recorded figure was 19 on
2026-10-10, so this is a re-derivation and not a bump. The recorded
figure was **3** on 2026-10-04, so this is a re-derivation and not a bump —
*a count carried forward by increment is not a measurement.* Nineteen
consecutive merges with a byte-identical line is the EXPECTED state, not a
stall: every ship since v203 landed is display- or build-side with
`PARSER_VERSION` at 203. Compare under BOTH key sets, because the `pv` field
added at #565 breaks a naive all-keys comparison across its own introduction —
**asserted, not assumed: the pair at line 375 reads `ALL false / SHARED true`.**
**AND THE IRREPRODUCIBLE "longest streak 34 / 51.2% identical" IS NOW
DIAGNOSED — THE MISSING DIMENSION IS THE DATE FIELD, which neither the claim
nor its own correction named.** `d` is on every line and the trail spans **56
distinct dates**, so including it forces a difference at every midnight for
free; it moves the longest streak by **2.5x**. All four combinations, 2026-10-10:
ALL/date-excluded 19 · 35 · 55.8%; SHARED/excluded 19 · 38 · 56.7%;
**ALL/date-INCLUDED 10 · 14 · 48.8%**; SHARED/included 10 · 15 · 49.8%.
The correction's recorded 13 / 14 is bracketed by the date-INCLUDED 14 / 15, so
it was a date-inclusive measurement throughout. ***And the original pair splits
into two different measurements with one half LABEL-SWAPPED:*** date-included
ALL-keys is **48.8% identical / 51.2% moved** — the recorded "51.2% identical /
48.8% move" the wrong way round — while the recorded streak **34** matches the
date-EXCLUDED 35. No single definition can yield both halves because they never
came from one, which is exactly why four definitions were tried and *"nothing
lands on 51.2% / 34"*.
***So: a key set is NOT fully named by "all" or "shared" — say whether a
TIMESTAMP field is in it.*** And **a composite statistic whose halves come from
different definitions is irreproducible under every single definition, which
reads as an arithmetic error and is really a provenance error**; find each half
separately rather than hunting one definition that yields both.
`docs/accuracy-log.md` 2026-10-10 (19:1xZ).

**COMPLETENESS TEST:** one dominant pv covering ≥97% of acks plus a small
old-version tail. A second large pv cohort means a PARTIAL store (`audit-data`
raises `partial-store` under 97%); `dl` above 1% raises `download-failures`.
The `dl` population has been HEAD-probed whole four times (68/68, 78/78, 23/23,
20/20 → 403), so `e=download` is an honest published claim and a rise means the
EFAST2 bucket grew, not that our code broke.

---

## 2026-11-17 — SHIPPED: the Vanguard family word read abbreviated, misspelled and absent

`vehicleKeyFor`'s Vanguard arm demanded `target` spelled in full and directly
before the retirement word, so three filed shapes resolved nothing while the
issuer's own per-class figure sat in the store: the abbreviation (`Vanguard Tgt
Retire 2055 Tr I`), the OCR typo (`Tat`, `Targel`, `Tar`, `Targ`) and the
omission (`VANGUARD RET INCOME TRUST II`, `Retirement 2040 Trust II` with
Vanguard in the ISSUER cell). **509 rows / 91 menus / 722,574 readers / $15.42B
gained an exact SOURCED fee and return**, 0 rows lost a cell, 0 keys changed.

All 121 newly reached spellings were READ before shipping — the licence for
widening a closed vocabulary — and reading them caught a wrong number: five rows
are Target Retirement Income AND GROWTH, whose guard `\bgro?w?th\b` requires the
letters `th`, so `Gr` and `Grow` walked past it onto the plain Income trust's
figures. A second refusal covers `Savings Trust III Vanguard Tgt Retire 2020`,
Vanguard Retirement SAVINGS Trust welded in front of a target row.

## 2026-11-17 — SHIPPED: a fee and return BAND where the filing names the trust and not the class

**3,503 rows / 344 menus / 3,630,306 readers / $164.5B** showed a blank fee and
return on `T. Rowe Price Retirement 2050 Trust`-shaped names: vehicle settled,
class not. The cell prints a range (`0.0375–0.075%`, `+3.40–3.44%`) whose
tooltip names the classes it quotes. 0 replaced a shown figure; 7 withdrew one
(see the accuracy log). 41 families in `FUND_VEHICLE_BANDS`.

`vehicleKeyFor` was asserted **byte-identical to HEAD on all 1,781,478 rows**
across the refactor that gave the family relation one definition — the generator
CALLS `vehicleFamilyOfKey` rather than reimplementing the key surgery.

### REFUTED / CLOSED by this work, do not rebuild

- **The recordkeeper-hosted CIT sheet route is CLOSED BY THE SITES.** The owner
  approved it and three hosts were added to the allowlist; `my.voya.com` returns
  403 with a real body after the tunnel succeeds, the other two never complete
  CONNECT, and ssga.com publishes no CIT document. *An approved question is not
  an unblocked one.* SSGA and BlackRock per-class fees have no reachable source.
- **A band keyed on the TYPE CELL alone is refused**, pending the owner: 20,718
  rows / 9.08M readers name the vehicle `Fund` or name none, and `…2050 Fund` is
  VFIFX's exact registered name on a row typed collective trust.
- **A band built from `raw.vehicles` rather than the published set is wrong**:
  Vanguard's dormant Trust III fee (0.4000 as of 2014-03-31) lands at the top of
  the range, reading 0.0375–0.4% instead of 0.0375–0.075%.
- **`VEHICLE_NAME_SAYS_TRUST` applied to the raw name is refuted** — 156 rows get
  their trust word from the CUSTODIAN (`Empower Trust Company, LLC`), and almost
  every one names its vehicle as a Fund.

---

## 2026-11-17 — SHIPPED: Schwab's collective trusts, from the owner's copy of Schwab's own workbook

The owner supplied `CTF_Monthly_Performance_10312026_FINAL.xlsx`; it is committed
at `docs/sources/schwab-ctf-monthly-performance-2026-10-31.xlsx` and cited by its
raw URL, because `fund-facts-check.mjs` requires an `https://` source and
`www.schwabassetmanagement.com` answers **403 with a real body** to this client.
The precedent is `docs/form5500-instructions-2025.txt`.

The `fund-facts` agent wrote **111 unit-class entries** (SMRT 78, SIRT 26, ITF 7),
all `erBasis: class-published` with a `shareClass`, every figure dated
2026-10-31, checker 0 failures. 107 carry a fee and a YTD; 100 carry trailing
returns and 76 the full 1/3/5/10-year curve.

**CORRECTED 2026-11-17, SAME DAY: these are NOT "the first sourced trailing
returns in the schema", which is what this entry said when it was written.**
That claim was taken from CLAUDE.md's "0 funds carry one yet" — written
2026-11-13 and stale by the time I quoted it. Measured out of git: 308 entries
already carried a trailing return at 2026-11-15 15:33, 144 of them a full
curve; the Fidelity screener commit took it to 9,216 on 2026-11-16 18:40 and
the ETF commit to 13,610. Schwab's 100 are a small late addition, and they are
the first for a TRUST unit class rather than the first at all. *A contradicted
number in the record is asserted again every time it is read* — and this one
was asserted by me, hours after reading the rule.

**DELIVERED**, enumerated per triple against all 1,781,478 rows: **794 triples
newly resolve an exact class key, 4,387,845 reader-slots, every key priced**;
349 newly resolve a family band, 760,386 slots; **0 lost**. 27 Schwab band
families came free from the key convention. Mirrored `9d0fe4d6 → c4f8f857`,
Pages run 1288 success.

### REFUTED / CLOSED by this work, do not rebuild

- **The Great Gray IDENTITY route is REFUTED.** The uploaded flexPATH supplement
  names ~188 Great Gray funds and several are names any house uses. Measured
  against the filings' own issuer cells over the 2,180 matching rows / 5,968,383
  slots: **`Prudential Trust Company` 2,065,213**, no issuer cell 1,907,870,
  `American Century` 354,333, and only **318,942 carrying a Great Gray issuer
  cell** — which already say Great Gray, so the PDF adds nothing to them.
  `JP Morgan`, `Fidelity`, `Causeway` and `Nomura` each own instances of
  `Emerging Markets Fund`. The 2.6M-reader `Core Plus Bond Fund` is largely
  **Prudential's**. Co-occurrence cannot rescue it: 4,138,472 of the slots sit
  in menus holding exactly ONE supplement name, 4,111,870 of them generic.
  *A count keyed on a vocabulary measures the vocabulary.*
- **`VANGUARD TARGET 2055` is NOT a resolver fix.** It was written up as ~22M
  slots needing only a family-gate widening. It carries **no vehicle word**, so
  the band refuses it whatever the gate says — tested by asking the shipped
  resolver about `Vanguard Target Retirement 2055`, which passes the gate and
  still gets no band. Those slots are inside the OWNER-GATED vehicle question.
- **ITF is not resolved** and that is a measurement: its five funds appear in the
  store once, as `SCHWAB INST LCP VAL TRUST CL I` (83,961 readers), and `CL I`
  is not one of its published class names (Retirement / Institutional / Select).
- **Two Schwab abbreviation gaps are NAMED AND LEFT**, each needing its own
  enumeration: `Tr Fd` is not the word Trust (`Indexed Ret Tr Fd 2035 I` with no
  type cell, 5,246 readers), and `...Trust Fund2045 CL IV` welds the vintage so
  `\b(20..)\b` cannot see it (1,158 readers).
- **`schwabassetmanagement.com` is allowlisted and still unusable** — 403 with a
  real body, the site refusing after the proxy allowed it. Do not re-probe it
  expecting a live fetch.

## 2026-11-21 — REFUTED: a sibling-consensus date gate on the fund-facts YTD

**The motivating observation was real and my first framing of it was wrong.**
Today's daily refresh moved 7,387 YTD figures with their dates together and
**two entries changed VALUE while keeping the same as-of date** — IWN 13.1% ->
10.84% and CGGG -11.57% -> -16.89%, both dated 2026-11-20. A YTD as of a fixed
date cannot be two numbers, so one copy is wrong. Six prior daily refreshes
produced **0** such pairs against 7,889-8,240 healthy moves each, so the
same-date value change IS a one-off. (The 43-entry burst of 2026-11-16 is the
manual Fidelity batch, a different mechanism.)

**I then wrote that yesterday's pair was the defect and today's refresh had
corrected it. That claim was not measured and is false as stated.** Walking all
37 committed assets: **IWN has been dated one day AHEAD of the sibling median on
every asset since 2026-11-04, and CGGG since 2026-11-16.** Today is the first
day they are NOT ahead — because the median caught up to 2026-11-20 while they
stayed there. So the date offset is a STANDING property of those two entries,
not yesterday's anomaly, and the two screens answer different questions: *a
same-date value change* and *an ahead-of-median date* are not the same class.

**THE GATE IS REFUTED BY ITS OWN FIRING RATE.** The proposed refusal — withhold
a YTD whose as-of is later than the file's own median, which needs no market
calendar and found the pair — **would have withheld a figure on 24 of 37
committed assets**, including the 91-entry Fidelity batch (FXAIX, FSSNX, …
@11-13 against a median of 11-12) and the Vanguard batch (VFIAX, VIMAX, …
@11-11 against 11-03). Those were genuinely FRESHER, not wrong. Shipping it
would withdraw true answers from two thirds of versions to catch one pair:
*a guard that withdraws a TRUE answer because it is INCOMPLETE makes the page
less honest, not more.* Do not rebuild it keyed on sibling dates.

**What the existing guard cannot see, stated precisely so a later route starts
from it.** `gen-fund-facts-asset.mjs:205`/`:254` refuse a YTD unless
`f.ytdAsOf <= today`, measured against the RUN's own clock — so on a 03:00 ET
run on 2026-11-20 the date 2026-11-20 is not future and passes. The hazard is
"dated ahead of the last SETTLED close", which needs a market calendar this repo
does not have. *A cheap proxy for a calendar was the whole appeal of the median,
and the median is what the rate refutes.*

**STILL OPEN, and it is a SOURCING question, not a gate one:** which of IWN's
two figures for 2026-11-20 is right, and the same for CGGG. Only the issuer page
settles it, so it belongs to the `fund-facts` agent, the sole writer of
`data/fund-facts.json`. Reader impact is UNSIZED — 16 filed names across the two
entries, which is rows, not readers, and the renderRow differential was not run.

## Settled registrations v208 – v213, moved from CLAUDE.md on 2026-11-24

**Verbatim and in full.** Twelve `DELIVERED` blocks had stacked in CLAUDE.md's
"Pre-registered for the next run that merges" section, six of them for versions
three or more ships old, and `grep -c SHIPPED CLAUDE.md` read **11** — the tell
that file names for itself. 418 lines, about 7,000 tokens on every
turn, to re-read settlements nothing diffs against any more.

v214 stayed behind, because it is the BEFORE side of v215's registration and the
baseline the next settlement diffs against. **Two live threads were LIFTED out of
this region rather than moved with it** — Corning's fallback pre-emption and the
degraded-ack cause — because *a live queued item filed under a heading called
"closed" is lost*, which is the opposite of the fault this move is fixing.

**v213 DELIVERED by run #897 (04:01Z–05:18Z on `724b941`, all 22 jobs SUCCESS,
`pv` 213 at 99.7% — NOT partial, so no completion run) and MIRRORED as
`b393496` — LIVE.** Every gate reported its genuine form with **no override of
any kind**: `mirror-gate: ok` (0 plans / 0 participants stop being served),
**`sitetest-gate: ok — site-test run #393 on this exact commit concluded
success`**, and `deploy-check: DEPLOYED — pages run 1329 on b3934960 concluded
success in 1.9 min`. The log-only commit at the head would have created no
site-test run (that filter deliberately omits `docs/accuracy-log.md`), so the run
was DISPATCHED on the ref rather than reaching for `--force`, which would have
disabled the very gate being satisfied. `mirror.sh` also confirmed main holds a
MATCHED pair — `PARSER_VERSION` 213 against a dominant store `pv` 213 — so no run
on main is needed. Settled against the registration:

| key | registered | DELIVERED |
|---|---|---|
| `matchQuote` (trail) | 5,645 (+689) | **5,757 (+801)** — 112 plans beyond |
| `matchQuoteShown` | 2,724 (+689) | **2,837 (+802)** |
| `match` withheld (ledger) | 13,425,274 (+1,139,384) | **13,625,520 (+1,339,630)** |
| `match` absent (**gap**) | 18,717,622 (−1,139,384) | **18,523,061 (−1,333,945)** |
| `match` published | UNCHANGED | **78,304,870 (−5,685)** — moved |
| `match_shown` | 70.90% FLAT | **70.89%** |
| ONE SCALAR | 79.95% FLAT | **79.95% — EXACT** |
| ledger `addressable` | 82,277,861 | **82,087,713** |
| `aftertax` | UNCHANGED | **4,203 — byte-identical** |
| `match` / `matchAny` / `vesting` / `roth` (trail) | UNCHANGED | **−6 / −6 / −7 / −2** |

***THE BAND WAS BLOWN BY 11x ON ITS OWN STATED MECHANISM, AND THE CAUSE IS
EXACT.*** The arm moved **1,333,945** readers absent -> withheld against a
registered 1,139,384 and a band top of ~1,157,000. The decomposition closes to
the reader: withheld rose 1,339,630 = 1,333,945 (absent -> withheld, the ARM)
+ 5,685 (published -> withheld, the RE-ROLL taking match LABELS off ~6 plans).
The 194,561-reader excess is **the UNJUDGED remainder firing**: 187 plans /
297,659 readers had no cached text, and 112 of those plans (59.9%) and ~65% of
their readers fired, at 1,737 readers per plan against the judged population's
1,653 — within 5%, so they are the same kind of plan, not a few giants.
**The band's top end was built by applying the JUDGED fire rate to the unjudged
set (~+17,000), when the right ceiling was the unjudged set's WHOLE size**
(1,139,384 + 297,659 = 1,437,043, which delivery sits inside). *A band's top end
is the whole unjudged population whenever the unjudged set is systematically
different from the judged one* — and here it was: uncached correlates with "not
in the census corpus", not with "unreachable". The tight top end was justified
in writing as "all 403/withdrawn, which production cannot download either", and
**that premise is refuted in this same wake by the Corning probe below.**

**Jitter arrived as registered in shape** — `confident` −7, `lineups` −6,
`entries` −1, `dl` +9, with `overshoot` (683) and `vestQuote` (6,230) FLAT, and
`high` 6 -> 13 (the 6 standing plus 7 CI-only `reparse-loss` findings, which the
next scheduled run clears). "Nothing else moves" failed small for the fourth
consecutive run on a write set provably limited to `out.matchText`.

**AND THE DEGRADED-ACK SET GREW FOR THE FIRST TIME — IT IS NOT A FIXED SIX.**
Run #897's `READ BEFORE MIRRORING` list named **7** acks: the recorded six plus
**Corning Incorporated**. All seven are `ocr: 0`; five carry `ds: "readfail"` and
two were REMOVED outright. *Nine consecutive re-parses have been described as
hitting "the six named acks"; the set is not closed.*
***BUT THE READER COST DID NOT GROW, AND MY FIRST SCREEN SAID IT TRIPLED.***
Measured under the SERVING condition: **7 plans / 6,280 readers lost service**,
against the recorded 6,145 — universe drift, not escalation — and **Corning lost
NOTHING**, because `servedLineup` falls back to the LINKED TRUST and its master
trust's menu is confident, so its `lineup` cell still reads *published — "the
plan's own menu is unusable; its master trust's menu is served"*. My screen
counted owner-plus-member plans and never asked the second question, reporting
16,330 readers lost and a 2.7x escalation. *A measurement of what a page
PUBLISHES must apply every condition the page applies, in order* — the rule was
quoted in that screen's own header comment and then not applied.
**`mirror-gate` GOT THIS RIGHT WHERE THE HAND SCREEN DID NOT**, printing `-1 by
ACK` and `0 plan(s) / 0 participants actually stop being served`. This record
already retired the hand-rolled force-push because reading the git check by eye
failed once; the LOSS check now has the same history, and the gate is the
instrument.
Six were repaired by `ONLY_ACKS_4I` to their exact prior counts (3, 23, 35, 9,
25, 30, every one `ok=true`), `confident` 62,210 -> 62,216, **`pv` held at 213
on all six** and **0 collateral acks moved**.

**CORNING DID NOT REPAIR, AND IT IS A DIFFERENT DEFECT — queued, with the fix
named.** It re-parses deterministically to 5 rows at 0% coverage (`dx: "stmt"`),
because its stored entry was **prior-year FALLBACK-served** (`fb: 2024`,
`fbAck` 20250711111703…) and `fallbacks.json` is a prep-stage artifact, exactly
as this record warns. But the interesting half is WHY the run lost it: **the
newest filing's public copy was withdrawn when the fallback was chosen and is
BACK in the bucket now** — probed this wake at `http=200 bytes=1175500`, with
the 2024 copy also live at `bytes=2623375`. Its own 4i is a trustee-statement
that parses to 5 junk rows, and the fallback is tried only when the newest
filing has **no readable schedule**, so ***a WORSE readable parse of a newer
filing pre-empts a BETTER parse of an older one.*** A re-dispatch would
reproduce the loss rather than fix it; the remedy is to prefer a prior-year
CONFIDENT parse over a newest-filing NON-confident one, which lives in
`fetch-4i` and so needs a `PARSER_VERSION` bump. **THE LARGER CLASS THIS SUGGESTED IS
CLOSED BY MEASUREMENT — do not reopen it without a new one.** All 1,974 fallback
lineups are PUBLISHED and carry one of eight provenance sentences; only **225 /
286,665 readers** make the refutable WITHDRAWAL claim (the other 1,749 claim
unreadability or a failed reconciliation, which a successful download does not
refute). All **225 probed: 0 reachable, 225 still 403** — so the claim is TRUE
everywhere it is published, with both controls holding (Corning's live copy 200 /
1,175,500 bytes, a bogus ack 403 / 263 bytes). *A withdrawal label is not durable
in principle and is durable in fact at 1 observed reversal in 226* — which also
re-prices Corning's remedy at **ZERO published readers**, not 16,330: its plan
keeps a published menu throughout, so this is a STORE-QUALITY question (the
plan's own 17-row menu replaced by its trust's) and not a reader-facing loss.
Worth one caveat and no more: a trust's menu can cover a small fraction of a
member plan, so the answer may be less representative without being absent. The
general size cannot be measured in-session because `fallbacks.json` is a
prep-stage artifact.

**`merge-4i`'s stale-delta guard is STILL unexercised:** the repair's local merge
ran with no `results-*.json` present (checked before running, after the
2026-11-23 near-miss), so the guard printed nothing. That is the correct
behaviour and not a test of it.

**v212 DELIVERED, SETTLED over two runs, and MIRRORED as `fb1cd6e` — LIVE.**
`mirror-gate` **0 plans / 0 participants losing service** (confident +1 / −0 by
ack), **`sitetest-gate` a GENUINE pass on run #385** (the `ok` line printed with
the run number — `--force` was given for the git-ahead refusal only, and it
downgrades a REFUSAL, so a green verdict still prints), `deploy-check` pages run
1327 success in 1.4 min. Main's two cron commits were cleared on MEASUREMENT, not
timing: 0 plan keys either way and **0 plans whose ACK differs** in either
direction, so not one newer filing — *and a plan-KEY comparison cannot answer
that, because a DOL refresh replaces a plan's ack without adding a key.*
**`merge-4i.mjs`'s stale-delta guard is live in code but UNEXERCISED IN CI**:
`mirror.sh` rightly notes merge-side code moves no version, so the next merge is
its first real run. `pvTopShare` 99.7%, `high` back to the standing 6. #892 concluded **failure** and left the store PARTIAL at 89.74%:
`parse (19)` was KILLED at 82 minutes (every other shard finished in 32–49) with
its step still `in_progress` and `upload-artifact` **`pending`**, so that shard's
delta was never uploaded — **the `if: always()` artifact upload this file credits
with handing a crashed shard's progress to the merge DID NOT RUN**, because the
step never got a turn, which is a different failure from the step failing. #894's
completion run read the 7,388 remaining acks and cleared the gate.

| key | registered | SETTLED (99.7%) |
|---|---|---|
| `vesting` (trail) | 55,980 UNCHANGED | **55,996 (+16)** |
| `vestQuote` | 6,095 (+609), band to 6,104 | **6,230 (+744)** — past the band |
| `vesting_gap` | 10,481,113 (−1,667,448), band to −1,689,796 | **10,230,167 (−1,918,394)** |
| `vesting_withheld` | 12,400,753 | **12,547,960 (+1,814,655)** |
| `vesting_shown` | 79.28% UNCHANGED | **79.4%** — MOVED |
| ONE SCALAR | 79.94% UNCHANGED | **79.95%** |
| ledger `addressable` | 83,667,881 | **83,417,245** |

**THE OVER-DELIVERY IS NOT v212's, AND THE ARITHMETIC PROVES IT EXACTLY.** The
gap fell 1,918,394; `withheld` rose **1,814,655** and `published` rose
**103,739**, and those two sum to 1,918,394 to the reader. v212's write set is
`out.vestingText`, which can only move absent -> withheld — so the `published`
rise is **v211's whole-account LABEL arm landing LATE**, on the 1,792 acks that
sat at `pv` 210 and had therefore never been read at v211 at all. The trail
agrees: `vesting` +16 plans, registered UNCHANGED, on a change that cannot label.

***SO A REGISTRATION SETTLED ON A 97% STORE IS SETTLED FOR 97% OF THE UNIVERSE,
AND THE REMAINING 3% ARRIVES ATTRIBUTED TO THE NEXT VERSION.*** v211 was declared
settled at `pvTopShare` 97.2 with 1,792 acks still at pv 210; its arm reached them
only when v212's completion run did, and the delta then reads as v212's. This is
the sibling of *a key that cannot see an intervening change cannot warn*: here the
RUN cannot see which version's arm it is delivering. The honest form is to name
the unread tail as part of the settlement, not to call 97% finished — and
`vesting_shown` and the ONE SCALAR moving at all, both registered UNCHANGED, is
the visible signature of exactly that.

**AND THE WRITE-SET GREP IS NOT SUFFICIENT FOR A FIELD WITH POST-PASSES.** The
ship's comment argued "writes `out.vestingText` and nothing else, so no plan can
change a LABEL". Premise true, inference invalid: v88's graded-horizon post-pass
READS `vestingText` and writes `out.vesting`. ***A write-set argument is sound
only for a field nothing downstream reads; otherwise the write set must be closed
under what READS it*** — and `git diff | grep -o 'out\.[A-Za-z]*'`, the first
check reached for here, cannot see it. The conclusion holds on two checked parts
(`vestingQuoteUpgrade` begins `!out.vesting`; all nine `"Graded schedule"` sites
set `vestingText` in the same statement), and the comment now states those.

**THE ONE SCALAR STILL CANNOT SEE THE SHIP ITSELF, AND THE LEDGER IS THE QUEUE.**
v212's own move is absent -> withheld, and `shown`'s denominator is their sum, so
it is flat by construction while 1.81M readers go from a blank cell to the
filing's own words; only `addressable` moves. *A ledger keyed on LABEL coverage
is blind to QUOTE coverage, so a scalar-driven queue will never select this work.*

**v211 DELIVERED, SETTLED over two runs, and MIRRORED as `944b38e` — LIVE.**
`mirror-gate` 0 plans losing service, **`sitetest-gate` a GENUINE pass on run
#379** (the `ok` line printed on the exact head, not an override — the commit
carried `CLAUDE.md` on purpose so the push would create a run that gate can
find), `deploy-check` pages run 1323 success in 1.5 min. #889 left the store
PARTIAL (`pvTopShare` 94.7) and #890's completion run took it to 97.2, which
CLEARED the gate: `partial-store` left the HIGH list.
#889's 20 parse shards all concluded SUCCESS and stopped inside a 32-48 minute
band: a per-shard TIME BUDGET, not a failure, leaving **3,578 acks never read**
(3,167 with no error code, `dl` FLAT at 214, 3,239 still confident on their
pv-210 entries so nothing was lost). *This file's own "a run can FINISH and
still not have READ the universe", seen for the first time from the budget side
rather than the download side.* **AND ONE COMPLETION RUN IS NOT ENOUGH:** #890
ran two hours, read ~1,785 of the 3,578, and **1,793 acks (2.49%) are STILL at
pv 210**. 97% is reachable in two passes; 100% is not obviously reachable at
all, so *the gate's threshold is the achievable target and not a rounding of
"finished"*.

| key | registered | #889 (94.7%) | SETTLED #890 (97.2%) |
|---|---|---|---|
| `vesting` (trail, PLAN count) | 55,905 (+541) | 55,963 | **55,979 (+615)** — 74 plans beyond |
| `vestQuote` | 5,502 (−24) | 5,486 | **5,486 (−40)** |
| `vesting_shown` | 79.29% | 79.25% | **79.3%** |
| `vesting_gap` | 12,132,987 (−1,902,317) | 12,182,541 | **12,148,561 (−1,886,743)** — 15,574 SHORT |
| `vesting_withheld` | 10,742,196 (−8,560) | 10,733,305 | **10,733,305 (−17,451)** |
| ONE SCALAR | 79.94% | 79.93% | **79.94%** — EXACT |

**THE FINDING SURVIVED THE COMPLETION RUN, WHICH IS WHAT MAKES IT REAL: A
REGISTRATION CAN OVER-DELIVER IN PLANS AND UNDER-DELIVER IN READERS AT ONCE.**
On the partial store I flagged the 49,554-reader shortfall as possibly an
artifact of the 94.7% read. It is not: at 97.2% the PLAN count has over-delivered
FURTHER (+74 against +541 registered) while the reader gap is **still 15,574
short of its point**. Both keys were registered off the same instrument over the
same population, so neither is an instrument error — the extra plans are simply
SMALLER than the registered population's average. ***Register both and read them
separately; "over-delivered" is not a property of a run, it is a property of a
KEY.*** Four prior runs had made over-delivery look like a property of runs
because their two keys happened to agree.

**AND THE TRAIL REPORTED `confident +1` ON A RUN THAT LOST 5 — a new instance of
*a key that cannot see an intervening change cannot warn*.** #889's line read
`confident` 62,210; my in-session repair took the store to 62,216 and committed
data **with no trail line** (a local merge appends none); #890 then degraded 5
and appended 62,211. So the audit's reparse verdict diffed its own output
against a line **two commits stale** and printed a GAIN where the run's real
effect was −5. *A repair that moves the store without moving the trail
mis-attributes the next run's delta* — and the only honest reading is the
store, not the trail.

**Jitter arrived as registered** — `confident` −6, `lineups` −5, with `entries`,
`dl` and `overshoot` all FLAT — and "nothing else moves" failed small in v210's
NEW shape for the second run running: `match` −1, `matchAny` −1 and `roth` −1 on
a write set provably limited to `out.vesting` + `out.vestingText`.
**The named acks degraded on BOTH runs — the SIXTH and SEVENTH consecutive
re-parses.** #889 took all six (repaired, 62,210 -> 62,216); #890 took **five of
the six** (WD Management survived) and **two of those five were REMOVED
OUTRIGHT rather than downgraded** — Sorinex and the Hexcel MTIA had no entry at
all, a third variant beside "fewer rows" and `ds: "readfail"`. Repaired again:
all six back to 30/35/23/25/3/9, every one `ok=true`, `confident` 62,216,
**0 collateral acks touched** (against 14 rows last time, because no
`sec-tickers.js` regen intervened).

**THE ARM OWNS ITS POPULATION RATHER THAN BORROWING IT, and that was checked two
ways because the ship's own comment got the mechanism wrong.** Under the sliced
pre-v211 gate all eight pinned fixtures read `passes=false` with `employerMoney`,
`universal` and `strictGate` all 0 (control: the new arm inert on pass 0), and
in the committed store all eight plans publish **nothing at all, not even a
quote**. The comment claimed *"all five fail `IMMED`"*; four of the eight
actually MATCH `IMMED` and are dropped at the gate before it is tested, so the
real ground is the stronger one. `docs/accuracy-log.md` 2026-11-23 (03:5xZ).

**v209 DELIVERED by run #884, and the BAND held where the POINT did not — the
third registration in a row whose point estimate was a floor.**

| key | registered | delivered |
|---|---|---|
| `vesting` (trail, PLAN count) | 55,346 (+258) | **55,366 (+278)** — 20 plans beyond |
| `vesting_shown` | 77.55% | **77.56%** |
| `vesting_gap` | 14,043,903 (−540,317) | **14,034,505 (−549,715)** — inside the registered band |
| `vesting_withheld` | 10,749,991 (−612) | **10,750,756 (+153)** — moved the OTHER WAY |
| ONE SCALAR | 79.15% | **79.15%** — exact |
| `match`, `matchQuote`, `matchAny`, `roth`, `aftertax` | UNCHANGED | **all five byte-identical** |

**THE BAND IS WHAT EARNED ITS KEEP.** The registration carried +540,929 as a
FLOOR with a band to ~600,000, because the instrument could judge only 56,056
filings; delivery landed at **+549,715**, inside the band and past the point.
*A registration is only as exact as the population its instrument could judge*
— stated as a band for the first time on v209, and the first time the band was
the correct shape rather than the humble one.

**ONE KEY MOVED THE WRONG WAY AND IS NOT EXPLAINED BY THE WRITE SET.**
`vesting_withheld` was registered to FALL by 612 (3 plans moving withheld ->
published) and ROSE by 153. The write set is `out.vesting` + `out.vestingText`,
so a withheld rise is the re-roll's doing, not the arm's — `lineup_withheld`
rose 5,994 on the same line and the six degraded acks are its visible half.
Recorded rather than rounded off: a key registered in one direction that moves
in the other is a finding even when its magnitude is small.

**THE JITTER REGISTERED SEPARATELY ARRIVED AS PREDICTED:** `confident` −6,
`lineups` −5, `entries` −2, `vestQuote` −3, with `dl` and `overshoot` FLAT and
`high` 6 -> 12 (CI's `reparse-loss` findings, which the next scheduled run
clears). **And the six named acks degraded for the FOURTH consecutive
re-parse** — the identical set and the identical 6,145 readers as v207, v208 and
#875, five of the six again landing on `ds: "readfail"`, zero gained.
`mirror-gate` refuses on exactly them, which is still the only watcher that
sees it. The repair is deliberately DEFERRED to after v210's merge: a full
re-parse undoes it, so repairing before a dispatch is paying twice.

**v210 DELIVERED by run #886 (17:34Z–18:29Z, on `325afdc8`) and MIRRORED as
`3e6026a2`** — `mirror-gate` 0 plans losing service, `sitetest-gate` a GENUINE
pass on run #373 (the `ok` line printed, not an override), `deploy-check` pages
run 1320 success. v209, v210 and the six-ack repair are all live. **It
over-delivered — the FOURTH registration running whose point was a floor.**

| key | registered | delivered |
|---|---|---|
| `match` (trail, PLAN count) | 46,213 (+943) | **46,619 (+1,349)** |
| `matchAny` | 49,778 (+1,305) | **50,315 (+1,842)** |
| `matchQuote` | 5,277 (−488) | **4,957 (−808)** |
| `matchQuoteShown` | 2,109 (−133) | **2,035 (−207)** |
| `match_shown` | 70.50% | **70.90%** |
| `match_gap` | −871,315 | **−1,007,457** |
| `match_withheld` | −1,255,157 | **−1,556,583** |
| ONE SCALAR | 79.52% | **79.60%** |

**READERS MOVED TO AN ANSWER: 2,564,040** (gap −1,007,457 plus withheld
−1,556,583), against a point estimate of 2,126,472 and a registered band of
**+2.13M to ~+2.6M** — near the band's top edge, past the point. Four runs in a
row now: *the point is what the instrument could judge and the band is what the
run does.* The band has been the right shape every time it was stated.

**AND "NOTHING ELSE MOVES" FAILED AGAIN, SMALLLY AND IN A NEW SHAPE.** `vesting`
55,366 -> **55,363** (−3) and `roth` 43,595 -> **43,593** (−2) were registered
UNCHANGED, and the write set is provably `out.match` + `out.matchText`, so five
plans' non-match flags moved on a change that cannot write them. What is NEW is
the rest: `confident`, `lineups`, `entries`, `dl` and `overshoot` were all
**FLAT**, where every prior re-parse jittered them. So this re-roll reached the
FEATURE extraction and not the menu — the same text path the 2026-11-21 finding
named, seen from the other side. *Register the change's keys, then say
separately what a full re-parse jitters; and when the jitter changes shape,
that is evidence about the cause, not noise to absorb.*

**THE SIX ACKS DEGRADED FOR THE FIFTH CONSECUTIVE RE-PARSE and `confident` could
not say so.** The trail read 62,210 BEFORE and AFTER, because v209's run had
already taken those six off and v210's took them off a baseline that already
lacked them — *a key that cannot move cannot warn*, and only `mirror-gate`'s
plan-keyed refusal named them. Repaired in `fc24b29f`: all six back to `c=1` at
`pv` 210, merge `+6 / -0`, `confident` 62,216. That commit also had to READ 31
rows in 25 OTHER acks that the local merge moved, because `sec-tickers.js` was
regenerated at 19:57Z AFTER #886's merge and the name repairs decline any row
the table is keyed on — all 31 read, all 31 correct, 0 row-count moves.

The match is
DISCRETIONARY in three spellings the shipped `disc` trigger's six do not read
(`discMatchWidened`, `lib-4i.mjs`). Derived from a committed-base-vs-working-tree
differential against `006ef459` over all 56,056 cached filings, narrowed by the
arm itself (superset by construction) and DISCHARGED over 6,000 excluded filings
at 0 differences; `parser-gate` green at **104** specimens; `parse-replay --vs
006ef459` over all 1,305 affected acks — **0 menus lost, 6 must-keep pins held,
its own confidence control 1,289/1,289**.

| key | registered |
|---|---|
| `match` (trail, PLAN count) | 45,270 -> **46,213** (+943) |
| `matchAny` | 48,473 -> **49,778** (+1,305; the split is `match` +943 and `matchInZeroEmp` +362, because the trail gates `match` on reported employer money and the ledger does not) |
| `matchQuote` | 5,765 -> **5,277** (−488) and `matchQuoteShown` 2,242 -> **2,109** (−133) — those plans now publish a LABEL, so this fall is the gain |
| `match_shown` | 68.58% -> **70.50%** |
| `match_gap` (absent) | 20,864,008 -> **19,992,693** (−871,315) |
| `match_withheld` | 13,842,783 -> **12,587,626** (−1,255,157 moving withheld -> published, i.e. a quote-only cell becoming an answer) |
| ONE SCALAR | 79.15% -> **79.52%** |
| `vesting`, `roth`, `aftertax`, `contributions`, `custodian`, `lineup` | **UNCHANGED** — the write set is `out.match` + `out.matchText`, asserted at **0 non-match field moves** over the whole 12,964-plan narrowed population and 0 differences over the 6,000-filing discharge |

**RE-SEATED ON THE POST-#884 STORE, AND THE RE-SEATING IS ITSELF A CHECK.** The
differential was measured against a store at `pv` 208; run #884 landed `pv` 209
on this branch mid-pass. Re-derived against the new store, **every `match` key
is byte-identical** — `match` 45,270, `matchQuote` 5,765, `matchQuoteShown`
2,242, `matchAny` 48,473, published 75,746,660 / withheld 13,842,783 / absent
20,864,008 — because v209's write set is `out.vesting` + `out.vestingText`, which
is what its own registration claimed. Only the ONE SCALAR baseline moved
(79.06% -> 79.15%), so that row carries the new one. *A delta measured on one
store and a baseline read from another is the diff-of-the-wrong-two-lines
defect; re-deriving both from the same store is the cheap way out.*

**EXACT over the 56,056 filings the instrument could judge (82.1% of full-form
readers) and a FLOOR over the run.** The UNJUDGED remainder is **15,428 plans /
19,732,984 readers with no cached filing text**, and the band's upper end is
loose in a way worth stating: the cache was built from the GAP-census
populations, so an unjudged plan is predominantly one that already carries a
parsed answer and that this arm cannot reach. Judged move rate 2.33% of plans
would put the band at **+2.13M to ~+2.6M readers published**; the absent /
withheld split of any remainder is not estimated.

**AND NO PUBLISHED QUOTE CHANGES, which is structural rather than sampled.** The
label is written AFTER the two quote fallback loops and replaces their sentence
only where `matchQuoteOk` REFUSES it. 90 stored quotes still change and **0 of
them were published before** — verified through the guard both renderers call.

**SEPARATELY, and not claimed:** a `PARSER_VERSION` bump re-parses the universe,
so `confident` / `lineups` / `entries` / `dl` / `overshoot` jitter by whatever
the re-roll moves, and the six named acks (7 plans / 6,145 readers) have
degraded on every re-parse since v207.

**AND ONE PRE-EXISTING RED GATE, NOT MINE — AND THE DIAGNOSIS RECORDED HERE WAS
WRONG FOR THE CURRENT FAILURE, measured 2026-11-24.** This entry said
`scripts/effective-date-test.mjs` fails on its fixture list (*"member
national-electrical / ultra-clean / american-eagle / mavis-tire is not in the
published-yes population"*) and that the fix is that list. It is not: the test
pins `BASE_REF = "3c0a6d2d"` (`effective-date-test.mjs:76`, a v207-era SHA) and
that is **not a valid object in this clone at all**, so the run dies in
`lib-refmod`'s `fetchAt` — *"the baseline's module graph cannot be assembled"* —
**before asserting anything**. The fixture failure is upstream of nothing; it no
longer happens. CI invokes the test `--quick`, whose own closing line reads
*"the corpus equivalence and the mutations were SKIPPED and prove nothing"*, so
`site-test` is green and has been while **the half of that test which does the
judging has been dead since its baseline SHA was orphaned**. The repair is a live
pin (or a ref the test resolves itself), and it is the fourth instance of *a
guard that does not fire is a PREMISE to check, not a failure to report* —
***but the new half is sharper: a red whose cause is already recorded is a red
nobody re-reads***, which is exactly how a dead gate stays dead for weeks while
every cycle names it and passes on.

**v208 was dispatched as run #881 and DELIVERED**; that registration is settled
below and must not be re-dispatched. `docs/accuracy-log.md` 2026-11-22.

**v208 DELIVERED — registered against delivered, and one key over-delivered.**

| key | registered | delivered |
|---|---|---|
| `aftertax` | 4,203 | **4,203** — exact |
| `roth` | 43,668 (−883) | **43,595 (−956)** — 73 FURTHER withdrawals |
| `contributions_shown` | 66.13% | **66.05%** |
| ONE SCALAR | 79.07% | **79.06%** |

**THE OVER-DELIVERY IS THE ONE THING TO CARRY FORWARD.** The registration was
derived as "exact over the gate's JUDGED population", and the gate's own output
said **5,793 plans / 7,180,042 readers UNTESTED** (no cached filing text), so
the figure was exact over a subset and silently a FLOOR over the run. 73 plans
is 8% beyond it. *A registration is only as exact as the population its
instrument could judge, and the honest form names the untested remainder as a
band rather than carrying the judged number as the whole.*

**THE JITTER REGISTERED SEPARATELY AND ARRIVED AS PREDICTED:** `confident −6`,
`lineups −5`, `vesting −1`, `entries −2`, with `dl` and `overshoot` FLAT. The
six degraded acks were **the identical set and reader count as v207's**, so that
is no longer a jitter prediction but a standing defect — repaired in `8a31a74f`,
cause still open, see the accuracy log for 2026-11-22 (09:xxZ).

## Moved from CLAUDE.md 2026-12-14 ("Paid for and not yet rendered", all shipped/refuted/closed)


- **THE DEAD GATE'S CAUSE IS NOW MEASURED, AND IT IS NEITHER OF THE TWO CAUSES
  THIS FILE HAS RECORDED (2026-11-24).** `scripts/effective-date-test.mjs`'s
  judging half has been dead for days. The first recorded cause was its fixture
  list — refuted, it no longer happens. The second, written this morning, was
  that `BASE_REF = "3c0a6d2d"` is *"not a valid object in this clone"*, which is
  true and implies the wrong thing: it reads as a SHA orphaned by a rebase, and
  the real cause is that **every session gets a SHALLOW clone.** `.git/shallow`
  grafts history at `cee7951` with 105 commits, and ***`cee7951` IS the commit
  that added `lib-effective-date.mjs`*** — so **no pre-v208 tree exists in a
  fresh clone at all**, and the window slides forward daily. A pin does not get
  orphaned here; it ages out. Two things follow that a rebase theory does not:
  the pin is an **ABBREVIATION**, so `git fetch origin 3c0a6d2d` answers
  *"couldn't find remote ref"* — a wanted object needs a full 40-char sha, so
  deepening alone would not recover it; and `--deepen` is **not cheap enough to
  try blind**, because `data/` is ~300 MB with a commit every few hours against
  this session's fixed disk allowance.
  **SHIPPED: the failure now NAMES ITSELF** rather than dying inside
  `lib-refmod`'s `fetchAt` — *a red whose cause is already recorded is a red
  nobody re-reads*, and here the recorded cause was WRONG, so every cycle that
  named it passed on. CI's `--quick` path is untouched and still says in its own
  closing line that it proves nothing. **The pin deliberately STAYS**: `HEAD~N`
  would satisfy the version-difference assertion and carry the v208 arm on BOTH
  sides, so the equivalence pass would report 0 differences and read as *"the
  arm does nothing"* — *a broken arm and an inert arm read the same zero*. The
  control demonstrates it: `--vs HEAD~1` gets past the new resolver (so it is
  not always-fail) and the test's OWN assertion catches the fake baseline at
  `215 vs 215`. **SHIPPED 2026-12-05 — the durable fix is a MUTATION, not a ref, and the
  judging half is ALIVE for the first time since it died.** `lib-4i` reaches the
  arm through exactly ONE import of exactly TWO refusal predicates, so rewriting
  that line inside a materialised HEAD tree gives the arm-absent parser with
  every other line pinned at HEAD — no git history consulted, so it cannot age
  out of a shallow clone again. Fully green: **1,510 filings, `afterTax` 0
  differ, `roth` 0 unexplained, 8 catch-up quotes moved, and 8 of 8 mutations
  each break a named member.** ***It is SHARPER in one direction and WEAKER in
  another and both are written into the file:*** the ref baseline sat EIGHT
  versions behind HEAD so an unexplained difference could have come from any of
  them, while this isolates the arm — but it can no longer see a v209..v215
  change that moved these same fields, so the claim narrows from "v208 matches
  v207 everywhere" to "this arm is the only thing changing these fields, and
  only where it should". `--vs <full-40-char-sha>` is KEPT for the broader
  comparison, and the `PARSER_VERSION` assertion now runs only under it, because
  under the mutation baseline both sides are one commit and it would compare 215
  against 215. The inert-mutation trap has three controls that can each fail:
  the anchor must appear exactly once, the base must equal HEAD, and the cached
  catch-up members must be PUBLISHED by the baseline and WITHDRAWN by the
  shipped arm (3/3). **CI still runs `--quick` only** — the judging half needs
  the filing corpus, which CI has no copy of.
  ***AND REVIVING IT IMMEDIATELY EXPOSED TWO DEFECTS SECTION 6 HAD BEEN
  MASKING, which is this file's own "a red gate early in a job is not one
  failure, it is a job that stopped" met inside its own suite.*** Section 7
  crashed on `shipped[id].quote.slice` for an uncached member (`flagOf` returns
  `{miss:true}` with no `quote`), certain to fire because 4 of 11 pinned members
  were uncached here; and its verdict would then have read *"expected to break
  aijj and broke nothing — the control is decorative"*, blaming the predicate
  for a missing download. An uncached named member is now counted UNJUDGED,
  named, and SUBTRACTED from the closing line so the pass cannot claim more
  than it judged — it does not FAIL, because the corpus is a per-container
  cache and *a habitually red gate teaches its reader to ignore it*. The four
  filings were then fetched (`ensure(acks, {download:true})`, 4 of 4, no
  failures), which is what took the mutations from 4 UNJUDGED to 8 of 8.
  ***AND THE HONEST PART: this entry had to be WRITTEN AFRESH because the note
  carrying the old diagnosis was swept into `docs/closed-classes.md` by the
  2026-11-24 registration trim, an hour before I went to work it.*** Two live
  threads were lifted out of that region on purpose and this was a THIRD that
  was missed — found by going to do the work, not by any check in the move. *A
  verbatim move is safe for the record and not for the QUEUE: the only reliable
  check is to grep the moved region for live markers and read each hit, which
  was done and still missed this one because the note says "red gate" and not
  "queued".*
- **SHIPPED 2026-11-24 and MIRRORED as `15a1ac5` — LIVE: both standing
  `ticker-conflict` findings, and only ONE of them was ours.** Owner asked
  directly. **IBEW Local 4** (759 readers) published **PTTRX**, PIMCO Total
  Return's INSTITUTIONAL class, on a row reading `PIMCO Total Return A (PTTAX)
  236,653 il` — the 4i VALUE cell had glued onto the name, and
  `resolveTrailingFiledTicker` is `$`-anchored, so the symbol the filing PRINTS
  was invisible and the pattern table answered. Fixed MERGE-SIDE (`ftk` is
  written by `merge-4i`), so **no `PARSER_VERSION` bump and no re-parse**: the
  resolver retries once with a value-shaped tail stripped and asks the SHIPPED
  body, leaving the corroboration literally unchanged. A wider regex was
  rejected on measurement — dropping the `$` takes the FIRST of two
  parentheticals in a welded row, which `audit-data`'s suppression B records.
  Measured over all 1,789,712 rows: **14 gain an `ftk`, 0 change**; through
  `lookupTicker`, **1 CORRECTION and 12 rows that published nothing gain a
  symbol**, all 14 read against the registry's series name with the
  2045/2050/2055/2060 vintages as the transposition check.
  ***AND THE SECOND FINDING IS THE FILER'S ERROR, NOT OURS — do not "fix" it by
  adopting the filed symbol.*** St. Jude (11,230 readers, $41.9M) files
  `Vanguard Total Bond Market Index Fund Institutional (VBITX)`, and VBITX is
  registered — SOURCED — to the **SHORT-TERM** Bond fund, so the filer
  transposed VBTIX and the audit's own prescription would have published the
  wrong FUND. The pipeline already knew: the two-funds test refused it, which is
  why the row has no `ftk`. Stripping the parenthetical changes nothing either —
  `lookupTicker` answers VBTLX with or without it — so the real defect is
  `fund-er.js` reading a stated-**Institutional** name as **Admiral**, a member
  of owner decision #3's pending ship (3,169 rows / 9.1M readers). Its exact
  shape is **1 row in the whole store**. `audit-data`'s finding now NAMES WHICH
  SIDE IS WRONG, because *a finding whose remedy is harmful is the same failure
  wearing a true sentence.* Gated by `sec-tickers-test` section 4 assertions;
  the regen moved **0 of 23,954 keys** and `sec-key-loss` THREW rather than
  report that zero. `docs/accuracy-log.md` 2026-11-24 (18:xxZ).
- **SHIPPED 2026-11-24, DISPLAY-ONLY — §411(d)(3) boilerplate published as a
  plan's vesting schedule.** 15 plans / 9,186 readers read, as the whole answer
  to "how does employer money vest", a sentence saying only what happens **if
  the plan terminates** — universally true, so it says nothing about that plan,
  and with no label above it the quote IS the answer. `terminationOnlyVesting`
  in `lib-quote.mjs` qualifies it on BOTH surfaces. **A `terminat` arm in
  `AV_TRIGGER` is the obvious route and is WRONG: that constant is exported and
  `lib-4i` imports it for v211's scope gate**, so it would move parser LABELS —
  a bump and a 1.5h re-parse for a display defect. The new predicate's
  consumers are the two renderers, `slice-vq` and the gate, so **0 labels move
  and no re-parse is owed**; `parser-gate` green at 104 confirms it. Gated by
  `vesting-quote-test.mjs` section 4c (15 fixtures, a ceiling AND a floor, the
  accel/termination precedence both ways, the composed gate asserted in BOTH
  renderers, a mutation per condition load-bearing by name). Verified on the
  ARTIFACT: regenerating 5,000 crawlable pages changed **exactly one file**.
  **MIRRORED as `332d447` — LIVE**, every gate genuine and nothing overridden:
  `mirror-gate: ok` (0 plans / 0 participants stop being served), **`sitetest-gate:
  ok — site-test run #397 on this exact commit concluded success`**, `deploy-check:
  DEPLOYED — pages run 1331 in 2.5 min`, pushed as a FAST-FORWARD.
  **AND THE FINGERPRINT REDDENING WAS CONFIRMED A FALSE POSITIVE BY THE REGEN
  ITSELF.** `sec-tickers-stamp-test` went red on `apppath-slice` because the vq
  twin sits inside app.js's fingerprinted prologue (12->3293); regen #34 then
  moved **0 keys — 23,954 before, 23,954 after, 0 removed / 0 added / 0
  changed-value** — so the only real change was the code-hash stamp catching up,
  and `sec-key-loss.mjs` THREW rather than print a zero it could not distinguish
  from a broken comparison. *The conservative fingerprint cannot tell a display
  predicate added to that region from a resolver change that would move thousands
  of keys, so any display-only change touching the prologue pays a ~20-minute
  regen to move nothing.* The regen also DISPATCHED site-test on its own head,
  which is the recorded "the regen leaves the tip unverified" closure working —
  that hand step is retired. `docs/accuracy-log.md` 2026-11-24 (12:xxZ).
- **SHIPPED as v207, 2026-11-21 — "✓ Available" published on filings that say
  "not permitted".** 76 plans / 175,656 published readers; the store held the
  refutation ONE KEY AWAY (`afterTax: true` beside `afterTaxText: "After-tax
  contributions are not permitted by the Plan."`), so the screen is store-side
  and exact: `scripts/tax-flag-contradiction.mjs`, targets enumerated in
  `data/fixtures/{aftertax,roth}-negation-targets.json`. **Eleven refusals, all
  eighty-one candidates READ** — the first screen's largest member was a false
  positive at 64,943 readers (*"does not accept a ROLLOVER of after-tax"*), and
  *co-occurrence of a tax word and a negation is not governance*. Two refusals
  point the other way (a loan FROM after-tax money presupposes it), one is
  directional (a clause that affirms then carves out is ambiguous, and
  *ambiguity must not withdraw*). Also `Roth` inside `Non-Roth` is not Roth —
  BMO, 29,119 readers, UNSUPPORTED rather than contradicted. Gated by
  `scripts/tax-flag-gate.mjs`, whose `--selftest` proves the pin three ways and
  then shows an over-wide mutant losing 370 of 1,027 flags / 9,235,260 readers.
  Pre-registered `aftertax` 4,349 -> 4,306 (-43), `roth` 44,624 -> 44,551 (-73),
  nothing else moving, scalar DOWN. **The gate REFUSED the ship once**, naming 41
  withdrawals to read; five were wrong and all five sat on SUPERSEDED or UNSERVED
  entries, so no enumeration of what readers see could have found them — *a
  predicate is judged over the whole population it runs on.* The sharpest of the
  four refusals it earned: *"Except for Roth contributions, the Plan does not
  allow for after-tax contributions"* must withdraw after-tax and KEEP Roth, so
  one sentence is right for one arm and wrong for the other.
  **DELIVERED AND MIRRORED:** run #875 landed the registration EXACTLY
  (`aftertax` 4,349 -> 4,306, `roth` 44,624 -> 44,551, `pv` 207, scalar
  79.29 -> 79.25, `contributions_shown` 67.14 -> 66.96); mirrored `13a445fb` as
  a fast-forward, pages run 1309 success. **The run ALSO degraded six unrelated
  acks** (7 plans / 6,145 readers), repaired in `1fd0e2c1` — see the re-roll
  entry in the gotchas, whose OCR framing that finding refutes.
  `docs/accuracy-log.md` 2026-11-21.
- **SHIPPED as v208 and DELIVERED by run #881, 2026-11-22 — the
  future-effective amendment AND the catch-up mandate, which are ONE repair: a
  first-match arm with no date test.** 865 plans / **1,004,136 readers** lose a
  "✓ Available" they should never have had. The roth arm became a skipping
  candidate loop, the after-tax arms (already loops) gained the question, and
  `scripts/lib-effective-date.mjs` holds the predicates the sizer's `--selftest`
  gates. Delivered figures are in the block above; evidence, the four
  reading-found refusals and the measured `requir\w+` REFUSAL are in
  `docs/accuracy-log.md` 2026-11-22. The sizing below is kept because it is the record of what was
  measured BEFORE the repair, and one of its numbers is now known to have been
  optimistic — the 554-plan `latent` recovery is really **299 quote moves**,
  since the refusal applies to EVERY candidate and a latent second cause is
  usually the same provision repeated. *A `latent` verdict never meant the yes
  was correct, which that entry said in words and not in its number.*
- **REFUTED 2026-11-22, AND RECORDED SO IT IS NOT "FIXED" LATER: the v206 arm's
  `ROLL_IN` / `NOT_IN` / Roth-IRA vetoes must NOT be ported to the primary roth
  arm.** 4,895 plans / **7,696,157 readers** publish a roth quote that trips one
  of them, which reads like a fourth instance of *a guard in one arm is not a
  guard on the class* — and the top fifteen were READ and refute it: Starbucks
  (314,112) *"credited with their contributions (pre-tax, Roth, and/or
  rollover)"*, Ulta (79,798), Abbott, LabCorp, Cox, Novant all STATE Roth
  contributions and merely name a rollover beside them. The vetoes belong to the
  v206 arm's weaker standard, which infers from mere ADJACENCY; the primary arm
  already requires a contribution word near "roth". *A guard right for one arm
  is not right for its neighbour.* Residue worth a number: 321 plans / 829,642
  readers whose quote carries NO money-going-IN word at all (Delta, State Farm,
  GM — withdrawal and vesting sentences that PRESUPPOSE Roth), which is a
  quote-QUALITY question and not a flag defect.
- **A FUTURE-EFFECTIVE AMENDMENT READ AS A CURRENT FEATURE — SIZED 2026-11-20 at
  ~780-1,260 plans / ~1.5-1.6M readers, NINE TIMES the negation class. REPAIRED
  AS v208 (see directly above); this entry is now the PRE-repair measurement.**
  After-tax is
  exact over all 4,349: **114 plans / 213,306 readers** where a subsequent-events
  or plan-amendment section is the SOLE cause and its effective date falls after
  the plan-year end; roth is sampled at 668-1,147 plans / ~1.36M.
  **RE-DERIVED 2026-11-21 OVER THE POST-v207 STORE (4,306 after-tax yeses /
  19.50M readers) AND THE AFTER-TAX FIGURE REPRODUCES EXACTLY: 114 / 213,306**,
  as the measured 0 overlap with the negation class predicted. 78 of the 114 are
  dated from the quote's OWN sentence and 36 from a NEIGHBOUR in the section;
  39 plans / 81,018 readers are in-year and must NOT be withdrawn.
  **AND 114 IS A FLOOR, NOT A CEILING.** The `CAUSAL + only the evaluation date`
  bucket (9 plans / 10,402 readers, held OUT of the headline) contains **three
  real defects the date extractor cannot see**: Simpson Manufacturing (3,516),
  Ultra Clean (2,666) and Arcturus (226) each file *"On January 1, 2026, the
  Company amended the Plan to allow after-tax…"* — the amendment date carried by
  **"On ⟨date⟩, the Plan was amended"** rather than "effective ⟨date⟩", so `eff`
  parses empty and the bucket's own name is wrong for them. *A fix for one
  phrasing of a class is not a fix for the class*, met again, and here it costs
  the SIZING rather than the repair.
  **A WARNING ABOUT READING THIS SIZER'S OUTPUT, paid for the same night:** I
  read nine members, found six that must not be withdrawn, and reported the
  headline as a contaminated upper bound. All nine were from the QUARANTINE
  buckets the script already excludes — evaluation-date-only and in-year — so
  the contamination claim was about the bins, not the count. ***Check which
  bucket a member came from before pricing it against the headline.***
  `scripts/subsequent-events-size.mjs` separates cause from coincidence by
  blanking the section length-preservingly and re-asking, so CAUSAL and LATENT
  are distinguished rather than assumed. **Two things the fix must not do, both
  measured:** it must be DATE-driven, not section-driven — a blanket
  "ignore subsequent-events" veto destroys **39 plans / 81,018 readers** whose
  amendment was effective INSIDE the reported year; and it must not withdraw the
  LATENT population (~90 plans / 634K readers) whose yes stands on other
  evidence. **Headings are enumerated over 1,137 filings, not guessed**, and the
  trap is that Schedule R's printed `Part III   Amendments` appears in ALL 1,137,
  so keying on `amend` sections the blank form; likewise the evaluation date
  every such note carries is always after year end, so "a future date in the
  section" fires almost everywhere — a clean, meaningless rate.
  **AND ONE CLAIM HERE WAS REFUTED BY MEASUREMENT 2026-11-21:** this entry said
  Cortech's roth flag is doubly caused, so a negation veto alone would leave the
  headline case wrong. Its stored `rothText` IS the denial sentence, so v207's
  veto fixes it. The double causation is real as an isolated experiment and
  irrelevant to the shipped parser, because the arm that won kept the denial and
  the subsequent-events sentence never became the quote. *An experiment on a
  fragment is not an experiment on the path.* Overlap with the negation class is
  2 roth plans / 20,993 readers and 0 after-tax.

- **SHIPPED 2026-11-17 — the TRAILING return curve (1Y / 3Y / 5Y / 10Y) now
  renders**, 490,980 rows / 742M reader-slots gaining a cell, 0 lost, 0 moved,
  mirrored in `4ee89a12`. *This entry read "the RENDER does not exist" for a
  day after it existed* — the third time a sentence in this block outlived its
  truth, so derive the counts with `node -e` over `data/fund-facts.json` and the
  render's state from `app.js`, never from here.
  **THE DEFECT IT FOUND IS THE ONE WORTH KEEPING**: `gen-fund-facts-asset.mjs`
  copied `er` and `ytd` into the asset and DROPPED the curve, so thousands of
  sourced, dated, checker-validated figures never reached the file every visitor
  downloads. That is one layer EARLIER than the YTD defect of 2026-11-06 (which
  was `app.js` ignoring `sf.ytd`) and invisible to the same inspection. ***A
  stored field is not a published one, and neither is a CHECKED one.***
  The basis is the claim and is stated four times (header title, per-figure
  tooltip, note under the table, and a visible sub-line) because ten years at
  10%/yr is +159% cumulative against +10.00% annualised — a "10Y" column read as
  cumulative is wrong by 2.6x. `scripts/trailing-render-test.mjs` gates it; four
  mutations fail by name. **NOT on the crawlable `p/` pages** — their table is
  Fund | Value with no resolver, so this is interactive-surface-only; porting it
  is 3,637 of 5,000 pages / 36.0M readers and an OWNER decision.
  The lesson that still stands: *the largest plans hold collective trusts, so
  the lever is more sourced TICKERS, not more sourced returns* — Walmart fills
  1 of 42 rows at 0.0% of value.
- **CLOSED, BY MEASURING IT: the Schedule A CARRIER is worth 194,379 readers,
  not 9.45M.** This entry read "9.45M readers / 44,149 plans have no custodian
  answer where this names one" and ranked second among the paid-for items.
  Measured 2026-11-06 over all three dataset years against the committed store:
  **647 plans / 194,379 participants**, 49x smaller and below the reader floor,
  because **30,238 of the 30,885 carrier-naming plans already publish a
  recordkeeper**. The 9.45M was plans with no custodian answer *at all*, never
  intersected with "Schedule A names one". The correction route is small too:
  25 plans / 18,180 readers publish an ACCOUNTANT as recordkeeper (11 with an
  identifiable carrier), and the 1,046 consultant/advisor plans are **not
  established as wrong** — a TPA can be the recordkeeper while an insurer is
  the annuity carrier, so the two fields differing witnesses nothing. *Do not
  reopen this without a new measurement.* `docs/accuracy-log.md` 2026-11-06.


