# R6: Time, life and the leftovers, rebuilt (dating, fossils, palynology, professor, core, feedback)

**Date:** 24–25 Nov 2026
**Scope:** I worked in `C:\Users\Sephirot\DrNorrieWork\site\`, one commit per tool. Nothing was deployed. No shared file was edited.
**Binding documents:** `DrNorrieWork\INSTRUMENT_STANDARD.md` and the audit `research\06-time-life-home.md`.

| Tool | Commit | check.js | Inline scripts (`node --check`) |
|---|---|---|---|
| dating | 15b13cd | 45 of 45 pass | 3 OK |
| fossils | 5122fdd | 29 of 29 pass | 3 OK |
| palynology | 7b1a637 | 57 of 57 pass | 5 OK |
| professor | d3b2961 | 44 of 44 pass | 3 OK |
| core | d6c5edd | 17 of 17 pass | 2 OK |
| feedback | 9bb6807 | 27 of 27 pass | 2 OK |

To repeat the checks, run `node site/<tool>/check.js`. Each one exits 0 when every check passes.

**Visual check.** Each page was viewed in headless Chrome inside a 375 px frame, served by a local `python -m http.server`. The server was stopped afterwards and the test pages were deleted. No page scrolls sideways at 375 px.

**New shared module, owned by Dating: `site/dating/time.js` (`window.NTIME`).** Fossils, Palynology and Professor use it, so their ages and places always agree. It provides:
- the ICS chart v2026/06 offline. Rows come from Macrostrat's ICS-synced intervals (they match v2024/12), with the three v2026/06 changes from the ICS change log applied and the Hadean added;
- name, span and format helpers for ages;
- position, rounded to 0.01° before it goes to any outside service;
- a localStorage cache with a size cap (about 0.9 MB);
- the Macrostrat unit under the user, with a 3–5 km ring when the point is on water;
- a time strip drawn as SVG.

**APIs tested live for CORS on 24 Nov 2026**

| Service | Works from the browser? |
|---|---|
| Macrostrat | Yes (`*`) |
| PBDB, including the PhyloPic thumbnails it serves | Yes (`*`) |
| xDD | Yes (`*`) |
| OpenAlex | Yes (`*`) |
| Neotoma | **No.** It allows only listed origins: `https://drnorrie.org` gets "CORS: origin not allowed", while `localhost` is accepted. |

For Neotoma there is a relay proposal at `site/_server/neotoma_proxy.py` (not deployed).

---

## 1. Dating (`/dating/`)

**What changed**
- **HOW OLD IS THE GROUND HERE card (answer on open).** The Macrostrat unit at the user's position appears in large type, for example "70.6–66.0 million years, MAASTRICHTIAN (CRETACEOUS)". It also shows:
  - a ring giving that age as a share of Earth's 4.57 Ga history;
  - a log-scale ICS time strip;
  - the unit, rock and map scale, and the description;
  - the mapped units on a 3–5 km ring, used on a beach or over water;
  - the caveat "mapped unit at map scale; your outcrop may differ";
  - check any coordinates, mark the result in the journal, and links to Fossils and the time scale;
  - an offline answer from the cache.
- **E1 fixed: the K–Ar branching ratio.** The equation is now t = (1/λ) ln(1 + (λ/λₑ) ⁴⁰Ar\*/⁴⁰K), with a choice of constants:
  - Steiger & Jäger 1977 (default): **0.15 gives 1,603 Ma** (was 252 Ma);
  - Renne et al. 2011: 0.15 gives 1,613.6 Ma.
  - There is also a lab-report helper that turns K wt% and nl STP/g of ⁴⁰Ar\* into the ratio.
- **Every system now uses decay constants, each with its reference:**
  - Rb (Steiger & Jäger 1977, or Villa et al. 2015)
  - Sm (Lugmair & Marti 1978)
  - Lu (Söderlund et al. 2004)
  - Re (Smoliar et al. 1996)
  - U (Jaffey et al. 1971)
  - Th (Steiger & Jäger 1977)
  - An optional ratio error gives a 2σ age.
- **New Ar–Ar tab.** J comes from a standard (FCs 28.294 Ma with Renne et al. 2011, or 28.201 Ma with Steiger & Jäger 1977), and t = ln(1 + JR)/λ, with J and R errors propagated.
- **Isochron.** A York et al. (2004) regression with σx, σy and ρ, giving:
  - MSWD and the probability of fit;
  - a verdict of isochron or errorchron;
  - errors scaled by √MSWD when p < 0.05, as Isoplot does;
  - 95 % error ellipses on an SVG plot.
  - Without errors it falls back to ordinary least squares, and says so.
- **Radiocarbon (E8 fixed).**
  - Calibration on **IntCal20, SHCal20 and Marine20**, bundled as `dating/intcal20.js`, `shcal20.js` and `marine20.js` (about 100 KB each, loaded only when needed).
  - Method: the probability method on a 1-year grid. It gives 68.3 % and 95.4 % highest-density ranges in cal BP and CE/BCE, the median, and a plot of the curve, the user's age and the distribution.
  - The hemisphere is chosen automatically from GPS. ΔR is available for marine samples.
  - F above 1 is reported as post-bomb carbon (Hua et al. 2022), not as a negative BP.
  - The "1950" wording is corrected: AD 1950 is the reference year, and the convention is Stuiver & Polach 1977.
- **Concordia.**
  - One grain gives the 206/238, 207/235 and 207/206 ages and the discordance.
  - Several grains give a York discordia with upper and lower intercepts. Their 95 % ranges come from 2,000 seeded simulated fits.
  - Error ellipses are drawn. ²³⁸U/²³⁵U = 137.818 (Hiess et al. 2012).
- **New exposure-age tab (¹⁰Be and ²⁶Al).** It uses Lal 1991 with erosion and sample thickness, gives internal and total uncertainty, reports saturation, and gives the maximum erosion rate. The user enters the site production rate from CRONUS-Earth: latitude and altitude scaling is **not** computed on the phone, and the page says so.
- **New fission-track tab.** Pooled zeta age (Hurford & Green 1983), with counting-statistics errors (Green 1981).
- **New "Which came first" tab: relative dating at the outcrop.** The user enters statements (lies on, cuts, holds pebbles of, unconformable on, older than). The tab sorts them into a sequence and reports contradictions. Units the observations cannot separate are shown on one level as "order not shown". It is saved on the phone and can be marked in the journal.
- **Offline time scale tab.** Type any age to get its eon, era, period, epoch and stage. A tap-to-expand list shows every period, epoch and stage with the official colours.
- Each result card shows the age, its ± uncertainty, and the ICS period word in that period's colour, with a "Mark this in the journal" button (`NMARK.set`).
- The closure-temperature table now states its conditions (Dodson 1973). The page says plainly that a phone cannot measure isotope ratios.

**Sources:**
- Macrostrat (CC-BY 4.0)
- ICS chart v2026/06 and ChangeLog 2012–2026
- Constants: Steiger & Jäger 1977; Renne et al. 2011; Villa et al. 2015; Jaffey et al. 1971; Hiess et al. 2012
- Regression and statistics: York et al. 2004
- Radiocarbon: Reimer et al. 2020 (IntCal20); Hogg et al. 2020 (SHCal20); Heaton et al. 2020 (Marine20); Stuiver & Polach 1977; Stuiver & Reimer 1993; Bronk Ramsey 2009
- Exposure ages: Lal 1991; Gosse & Phillips 2001; Chmeleff et al. 2010; Korschinek et al. 2010; Nishiizumi 2004
- Fission track: Hurford & Green 1983; Green 1981
- Closure temperature: Dodson 1973

**Checks (`dating/check.js`, 45 of 45 pass)**
- **K–Ar:** 0.15 gives 1,602.6 Ma (Steiger & Jäger) and 1,613.6 Ma (Renne). The inverse round-trips, and the old 252 Ma defect is reproduced only by leaving out the branch ratio.
- **Ar–Ar:** a standard returns its own age; J = 0.01 and R = 10 give 171.95 Ma.
- **York 2004 on the Pearson–York data:** slope −0.48053, intercept 5.47991, σ slope 0.058.
- **χ² CDF:** matches the tables at 3.841 (1 df) and 18.307 (10 df).
- **Rb–Sr:** an exact 1,000 Ma line is recovered.
- **U–Pb:** 1 Ga gives 0.167804 and 1.67741; 207/206 = 0.072531. A constructed 2,000/500 Ma chord gives intercepts of 2,000 and 500 Ma.
- **Radiocarbon:** F 0.5 gives 5,568 BP. The Shroud of Turin date, 691 ± 31 BP, calibrates to 1273–1388 CE at 95 %, inside Damon et al. 1989's 1260–1390 CE. Calibration is self-consistent, probabilities sum to 1, and Marine20 comes out younger than IntCal20, as it should.
- **Exposure ages:** ¹⁰Be round-trips, the thickness factor is 0.97556, and saturation is detected.
- **Fission track:** the hand example gives 86.91 Ma.
- **Sequence logic:** passes.
- **ICS bases:** Cretaceous 143.1, Ordovician 486.85, Devonian 419.62, Anisian 247.0, Wuchiapingian 259.857.
- **Visual check at 375 px:** San Diego (32.67, −117.24) shows Cabrillo Formation, 70.6–66.0 Ma, Maastrichtian. 3000 ± 30 BP calibrates to 3329–3074 cal BP at 95.4 %.

**Not verified**
- Calibrated ranges have not been compared number for number with OxCal or CALIB output. The method is the standard one, and the Shroud case agrees with the published (older-curve) range, but a side-by-side with OxCal on 3–5 dates is still to do.
- The York σ for the Pearson data was checked to ±0.0015 against the commonly quoted 0.058, not to more digits.
- Exposure ages are only as good as the production rate the user types.
- The closure temperatures are typical textbook values.

**Shared-file changes needed (not made)**
- `sw.js` PAGES: add `/dating/time.js` and `/dating/geochron.js`. The three curve files can stay runtime-cached.
- The home page "Here" card (audit 06 §5) can call `NTIME.ground()` and `NTIME.span()` directly.

**5-minute founder field test**
1. Open /dating/ outdoors with location on.
   - **Pass:** within 10 s the card names a formation or unit, an age range in Ma and a coloured period word. On a beach it lists the units on the ring around you.
   - **Fail:** blank, or "NO MAP REACHED" while you have signal.
2. Open the "Decay & K–Ar" tab, leave K–Ar selected, and press Age with 0.15.
   - **Pass:** 1603 Ma, "Statherian, Paleoproterozoic".
   - **Fail:** 252 Ma.
3. Open the Radiocarbon tab and calibrate 3000 ± 30.
   - **Pass:** a 95.4 % range of about 3330–3070 cal BP (about 1380–1125 BCE), with the plot.
4. Open "Which came first" and enter: shale lies on sandstone; dyke cuts shale; gravel sits unconformably on dyke.
   - **Pass:** the sequence reads sandstone (oldest), shale, dyke, gravel (youngest).
5. Switch to airplane mode and reopen.
   - **Pass:** the same unit shows from the saved copy, and the time scale and calculators work.

---

## 2. Fossils (`/fossils/`)

**What changed** (the tool was 1/10)
- **FOSSILS RECORDED HERE card (answer on open).**
  - It reads the Macrostrat unit, then asks the **Paleobiology Database** for:
    - (a) every occurrence in that formation, searched by name with "Formation" or "Group" stripped (PBDB returns nothing with the suffix);
    - (b) every occurrence within about 11 km, widening to about 33 km when there are fewer than 5.
  - A donut chart and a large count show the records by plain group: "Sea snails", "Ammonites", "Lamp shells" and so on, about 30 groups mapped from PBDB phylum, class, order and high-rank names.
  - Each group has a PhyloPic thumbnail, its top genera, its age span named on the ICS chart, and its percentage. Tap a group for the full genus list, PBDB links and "+ age" buttons.
  - One button switches between "in this formation" and "within about 11 km".
  - It says plainly: "They are what you could find, not what is in front of you." It also says that absence from the database is not absence from the rock.
  - PBDB records are slimmed before caching, so rich areas fit the cache. The result can be marked in the journal.
- **Photograph identification** (up to 3 views) through `NVISION.askMany`, when `window.NVISION` exists (vision.js is now loaded on this page).
  - The request carries a fossil instruction: name the major group first, never a species from a fragment, name the confirming feature. It also carries the mapped unit and the local PBDB group list.
  - The answer is shown with `NVISION.render` and then **checked against the local list**: "The database records N ammonites here…" or "records no … here; check the feature".
  - If the reader is offline or the allowance is spent, it says so and points to the key.
- **Offline tap key.** 10 first answers lead to 31 results, and every result is reached in **2 taps**. Each result gives:
  - the group;
  - the one feature to check, for example the symmetry plane for bivalves against brachiopods, or frilly sutures for ammonites against nautiloids;
  - the common look-alike;
  - when the group lived;
  - whether PBDB records it here.
  - It covers "not a fossil" results (dendrite, concretion, tool marks), plays a short tone on a result, and can mark the find in the journal.
- **Age from my fossils.** Tap genera recorded near you; the page pulls each one's PBDB first and last appearance (`taxa/single.json?show=app`) into the concurrent-range tool, which gives a span in Ma and ICS names. The page explains that database ranges are minimum ranges.
- **Collecting rules card.**
  - Photograph and mark the find in place.
  - Get landowner permission.
  - US Paleontological Resources Preservation Act 2009: vertebrates always need a permit; casual collection of common invertebrates and plants is allowed on BLM, Forest Service and Reclamation land; nothing may be collected in Park Service areas; no sale from federal land.
  - It is labelled "not legal advice".
- **Signor–Lipps input** renamed to "fossil horizons", with the Strauss & Sadler formula on screen.
- The index-fossil score is now labelled as **this app's checklist, not a published scale**.
- The biostratigraphy tabs are kept and their charts made legible on a phone.

**Sources:**
- Paleobiology Database API data1.2 (CC-BY 4.0) and PhyloPic silhouettes served by PBDB
- Macrostrat
- Groups: Clarkson 1998; Benton & Harper 2020
- Range ends: Strauss & Sadler 1989; Marshall 1990
- Correlation: Shaw 1964
- Law: Paleontological Resources Preservation Act 2009

**Checks (`fossils/check.js`, 29 of 29 pass)**
- **Range ends:** α = 0.3950 for 10 horizons at 95 %, and 0.0801 at 50 %.
- **Concurrent range:** 92.0–91.0 Ma for the worked example, and empty when ranges do not overlap.
- **Graphic correlation:** slope and intercept exact.
- **Groups from real PBDB records** (Point Loma and Whitby): gastropod, bivalve, crustacean, ammonite (Baculites), bryozoan, shark, dinosaur, brachiopod, high-rank "Dinosauria" and "Belemnoidea", and gymnosperms with no class.
- **Duplicates** are dropped.
- **Formation names:** the strat key is right for "Cabrillo Formation" and "Rosario Group", and empty for "Cenozoic sedimentary rocks".
- **Key:** every result is reachable, has a feature, a look-alike and an age, and needs no more than 6 taps (the maximum is 2).
- **Live test at 375 px:**
  - **San Diego:** Cabrillo Formation, 70 records (bivalves 53 %, gastropods, bryozoans, ammonites *Baculites* and *Nostoceras*); 637 records within 11 km.
  - **Whitby, UK:** Ravenscar Group, 660 records; 1,145 within 11 km (ammonites 288: *Hildoceras*, *Dactylioceras*).

**Not verified**
- The photograph route was not exercised end to end; it needs the live `/api/vision` server.
- The collecting-law summary needs legal review before it is relied on, as the audit says.
- The group ages in the key are standard textbook ranges, written from the cited texts rather than computed.
- Field accuracy of the key against real specimens is to be tested in the founder's test below.

**Shared-file changes needed (not made)**
- **Server, `/api/vision`:** add a `fossil` mode whose system prompt carries the fossil rules (major group first, no species from a fragment, confirming feature, constrain to the supplied PBDB list). Today the page passes these as a context "answer" under the default prompt.
- **Home page finder:** "what is this fossil" should open `/fossils/` (the "What is this find?" tab is now the first tab), and Identify should mention fossils.
- `sw.js` PAGES: add `/fossils/bio.js`.

**5-minute founder field test.** Use four known specimens (an ammonite, a brachiopod, a shark tooth, a crinoid stem) at a fossil-bearing outcrop or beach.
1. Open /fossils/ with location on.
   - **Pass:** within 15 s the card shows a record count, a donut and named groups with genera and ages for this formation or within 11 km.
   - **Fail:** blank while you have signal.
2. For each specimen, tap through the key.
   - **Pass:** the right group in 3 taps or fewer, with the feature that confirms it (sutures, symmetry plane, enamel crown on a root, disc with a central hole).
3. Photograph one specimen and press "Ask about this find".
   - **Pass:** the group is named first, there is no species name for a fragment, and a line says whether PBDB records that group here.
4. Tap two genera under "Age from my fossils".
   - **Pass:** a concurrent range in Ma with its period.
5. Airplane mode.
   - **Pass:** the key still reaches the right groups, and the saved list shows.

---

## 3. Palynology (`/palynology/`) (rebuilt by a sub-agent; reviewed)

**What changed**
- **E5 fixed.** There are now two fields: "spores per tablet (certificate mean)", which is the one the arithmetic uses and the screen says so, and "batch number", for the record only. An optional certificate spread ±% is added.
  - Old saved samples are migrated without their result changing, and a note says so.
- **E10 fixed.**
  - Plantago is now periporate; Urtica is (2–)3-porate; Fraxinus and Olea are corrected.
  - The indicators are labelled "Behre 1981, with Pteridium and Elaeis added here".
  - Productivity values are labelled as approximations, and the 12 biomes as idealised, written for this app.
- **"Near you, now" card (answer on open).** Neotoma pollen sites near the user's position (rounded to 0.01°) in a 1.5° box, widening to 4°. It shows:
  - the count, the nearest site and the longest record;
  - a radar plot coloured by age;
  - the 8 nearest sites with their age range and a DOI or Neotoma link;
  - check any coordinates, the result cached, and a journal mark.
- **Real modern analogues.** The user's count is compared with up to 12 Neotoma surface samples within about 2°, by squared-chord distance.
- **Concentration limits are now exact.** The 95 % limits use Clopper–Pearson (after Maher 1981), with the tablet spread added in quadrature.
- **Broken-stick bug fixed:** it now compares against n−1 pieces.
- All the maths is in `palynology/math.js`.

**CORS.** Neotoma blocks the drnorrie.org origin, so the page goes direct first, then to `/api/neotoma/…`. **`_server/neotoma_proxy.py` is a proposal** (standard library only, allowlisted paths, a disk cache of 30 days capped at 200 MB, serves stale data, not deployed). Asking Neotoma to add drnorrie.org to its allowlist is the alternative; it needs the founder's go-ahead to contact them.

**Sources:** Neotoma API v2.0 (CC-BY 4.0); Stockmarr 1971; Maher 1981; Hurlbert 1971; Birks & Line 1992; Pielou 1966; Hill 1973; Overpeck et al. 1985; Grimm 1987; Bennett 1996; Behre 1981; Broström et al. 2008.

**Checks (`palynology/check.js`, 57 of 57 pass)**
- **Concentration:** 32,037/cm³ for the audit example, with exact limits 25,467–40,588.
- **Incomplete beta and Clopper–Pearson** match SciPy to 1e-9.
- **Rarefaction** matches full enumeration in 18 cases.
- **Diversity:** Shannon, Simpson, Hill and evenness match hand values.
- **Squared-chord distance:** 0 and 2 at the limits.
- **CONISS:** satisfies the Ward identity and recovers planted boundaries.
- **Live, at 375 px:**
  - Lucerne: 54 sites, nearest Rotsee at 3.1 km.
  - San Diego, through the relay: 12 sites.

**Not verified**
- CONISS has not been compared with Tilia or rioja on a published core.
- The n−1 broken-stick convention rests on recollection of rioja, not a re-read of its code.
- The relay is not deployed.

**Shared-file changes needed**
- Deploy a `/api/neotoma/` route using `neotoma_proxy.py` (`handle()`).
- `sw.js` PAGES: add `/palynology/math.js` and `/palynology/neotoma.js`.

**5-minute founder field test**
1. Open the page with location on.
   - **Pass:** within 15 s, a count of pollen sites, the nearest site with its distance, and the longest record. Tapping a site opens Neotoma or the DOI.
   - Until the relay is deployed this works only where Neotoma answers directly. Otherwise the card shows the honest "did not answer" message with an Explorer link.
2. New sample: Poaceae 150, Pinus 150, *Lycopodium* 100. Enter 10,679 spores per tablet, 1 tablet, 1 cm³.
   - **Pass:** 32,037/cm³, limits 25,467–40,588, and a separate "batch number (for the record only)" field.
3. Key, periporate.
   - **Pass:** Plantago is listed there.
4. Close mid-count and reopen.
   - **Pass:** the counts are intact.
5. Airplane mode.
   - **Pass:** the saved site list and the bench work.

---

## 4. Professor (`/professor/`) (rebuilt by a sub-agent; reviewed)

**What changed**
- **"What am I standing on?" card (answer on open).** It shows:
  - the Macrostrat unit, with its age span on the ICS chart and the time strip;
  - lithology, map scale and description;
  - the ring of nearby units at sea;
  - 3 xDD passages about the formation, with authors, title, year and DOI;
  - the caveat about map scale, coordinate checks, a journal mark and a cached offline answer.
  - The same answer is reachable by typing the question.
- **E2 fixed.** "No network, ever" and the misleading meta text are gone. The hint now lists exactly what goes online (position to Macrostrat; keywords to xDD, Macrostrat and OpenAlex; the server only when its button is pressed; the usage count) and what works offline.
- **E3 fixed.** Period ages come from `NTIME`. "When did the Cretaceous begin?" now answers **143.1 Ma, citing ICS chart v2026/06**, and notes the change from 145.
- **E4 fixed.**
  - Trask So = √(Q3/Q1), with the 2.5 and 4.5 classes.
  - Folk & Ward 1957 σI, with all seven classes.
  - √(d84/d16) is now named as the geometric standard deviation (Inman 1952).
- **E9 fixed.** The polarity text now says the compass "can suggest" reversed polarity, and that confirmation needs oriented samples in a lab.
- **Macrostrat search** now uses the whole term first.
- **α/β** defaults to the down-hole convention, consistent with Core; "up-hole" is available as a word in the question.
- **Optional written answer.** It goes through `/api/ask` with numbered sources and the rule "cite every sentence or say Not in the sources". The quotes stay visible.
- `i18n.js` is added.

**Sources:** Macrostrat; xDD; OpenAlex; ICS ChangeLog; Ragan 2009; Deere 1964; Haworth et al. 1985; Wentworth 1922; Krumbein 1934; Trask 1932; Folk & Ward 1957; Inman 1952.

**Checks (`professor/check.js`, 44 of 44 pass)**
- True thickness is checked against the independent Mertie/Ragan formula.
- Apparent dip is checked.
- **α/β:** horizontal bedding in a 045/60 hole gives dip 0; the audit case gives 006/32 (strike/dip) with the down-hole convention.
- RQD 14.2 of 20 gives 71.0 %, fair.
- Grain size and three-point problems check out.
- Trask and Folk & Ward: σI = 0.998 for a 1φ log-normal sample.
- Eight ICS bases match.

**Not verified**
- The α/β conversion has not been checked against a published numeric worked example; it agrees with Core's geometric checks.
- It is not confirmed that `/api/ask` accepts `from:'professor'` and enforces the sources-only rule.

**Shared-file and server changes needed**
- `sw.js`: add `/professor/calc.js`.
- Server `/api/ask`: add a professor mode that enforces "answer only from the context, cite [n]".

**5-minute founder field test**
1. Open the page with location on.
   - **Pass:** within 10 s, a unit with its age span, period and source, plus at least one passage with a DOI, or a plain statement that none exists.
2. Ask "When did the Cretaceous begin?"
   - **Pass:** 143.1 Ma, citing ICS v2026/06.
3. Ask "RQD 14.2 of 20".
   - **Pass:** 71.0 %, fair.
4. Ask "alpha beta hole 045 dip 60 alpha 60 beta 180".
   - **Pass:** dip 00.
5. Airplane mode: repeat 1 and 2, then read the hint.
   - **Pass:** the saved unit shows, the answers are unchanged, and there is no "No network, ever".

---

## 5. Core logging (`/core/`) (rebuilt by a sub-agent; reviewed)

**What changed**
- **E6 confirmed and fixed.** The old code used the up-hole convention. The default is now the standard one: β measured clockwise, looking down-hole, from the bottom-of-hole line to the **down-hole end** of the ellipse.
  - Selectors offer the down-hole or up-hole end, and the bottom-of-hole or top-of-hole reference line.
  - Every structure is recomputed from its raw α and β whenever these change.
  - Holes saved before this version keep the old convention and show a warning card that asks the user to choose; they are not silently changed.
- **Survey:** minimum curvature (Sawaryn & Thorogood 2005) replaces linear interpolation, and is included in the CSV export.
- **"Core, now" card (answer on open).** It shows:
  - a self-test ring (7 of 7);
  - the last structure;
  - length-weighted RQD;
  - the convention in force;
  - a dial of the core looking down-hole.
- Each reading shows how much ±2° in α and ±5° in β move the plane. Each new structure is marked in the journal with `NMARK.set`.
- The maths is in `core/engine.js`.

**Sources:**
- Holcombe 2023, "Oriented drillcore: measurement and calculation procedures" (HCOV Global)
- Marjoribanks, on the stereonet solution for α/β
- Sawaryn & Thorogood 2005
- Deere 1964; Deere & Deere 1988

**Checks (`core/check.js`, 17 of 17 pass)**
- **Horizontal bedding:** 045/−60, α 60, β 180 gives dip 0.0000° under all equivalent conventions.
- **Holcombe's graphical rule:** matches in 2,000 random cases, to under 0.0001°.
- **Synthetic core round trip:** error 0.002°.
- **Audit case:** 006/31.6 (strike/dip) with the down-hole convention; 159/81.8 with the old up-hole one.
- **Minimum curvature** is exact on a quarter circle.
- **RQD** 71.0 %.

**Not verified.** No free published numeric α/β example was found: the Cardiff guide returned 403, and Holcombe's examples are figures only. The check rests on the published definitions plus two independent methods.

**Shared-file changes needed**
- `sw.js`: add `/core/engine.js`.
- Outside this group: `hole/index.html` `atDepth` should interpolate along the arc.

**5-minute founder field test**
1. Open /core/.
   - **Pass:** the card shows "7 / 7" and "CONVERSION VERIFIED".
2. Enter survey 0 045 −60, then a structure with α 60, β 180.
   - **Pass:** "horizontal (0.0°)".
3. Change β to 0.
   - **Pass:** 225/60.
4. Switch to "to the up-hole end".
   - **Pass:** β 0 now reads horizontal.
5. Load the demo hole.
   - **Pass:** bedding near 150/40 and veins near 020/75.
6. Add a structure.
   - **Pass:** it appears in the journal.

---

## 6. Notes & fixes (`/feedback/`) (rebuilt by a sub-agent; reviewed)

**What changed**
- **E11 fixed.** Notes go through the existing `/api/comment` channel, so no address is needed.
- Offline, notes join comment.js's own queue (`norrie.comments.queue`, same format), so any page sends them later.
- Severity maps onto the channel's existing kinds:

  | Severity | Kind |
  |---|---|
  | blocks me | wrong |
  | it is wrong | wrong |
  | awkward | unclear |
  | something missing | missing |
  | an idea | missing |
  | this is good | good |

- Each note shows its status: reached the owner, waiting for signal, or not sent.
- The instrument list now comes from `find.json`, with the page the user came from pre-selected.
- The untrue "Nothing here is uploaded" is replaced by an exact list of what is sent. Position is never sent.
- **Screen photos stay on the phone** unless the user shares them (Web Share with files, email, message, copy or file).
- The logic is in `feedback/notes.js`.

**Checks (`feedback/check.js`, 27 of 27 pass):** the kind mapping, entry fields matching comment.js, the photo left out, the queue (no duplicates, capped at 50) and the status logic. In headless Chrome with no server, a note queues and shows "waiting".

**Not verified**
- The live `/api/comment` was not tested.
- Entries carry 3 extra fields (`via`, `severity`, `ref`); please confirm the server ignores unknown fields.

**Server change needed (proposal):** accept an image field if screenshots should reach the owner.

**5-minute founder field test**
1. In airplane mode, write a note marked "it is wrong".
   - **Pass:** it shows "waiting for signal" and the count reads 1.
2. Turn signal on, open any page, then come back.
   - **Pass:** the note shows "reached the owner".
3. Check the comment inbox.
   - **Pass:** the note is there with its instrument and severity, and no address was typed.
4. Add a photo and tap Share.
   - **Pass:** the share sheet includes the image.

---

## Shared files and server: everything to do, in one list (none of it done here)

1. **sw.js PAGES:** add the following (all are runtime-cached already after the first visit):
   - `/dating/time.js`
   - `/dating/geochron.js`
   - `/fossils/bio.js`
   - `/palynology/math.js`
   - `/palynology/neotoma.js`
   - `/professor/calc.js`
   - `/core/engine.js`
   - `/feedback/notes.js`
2. **Server:**
   - a `/api/neotoma/` relay using `_server/neotoma_proxy.py`, or ask Neotoma to allow drnorrie.org (needs the founder's go-ahead to contact them);
   - a `/api/vision` fossil mode;
   - an `/api/ask` professor mode (sources only, with citations);
   - `/api/comment`: accept the extra fields, and optionally an image.
3. **index.html (home):**
   - a "Here" card built on `NTIME.ground` plus the PBDB count (the code in dating/fossils can be lifted);
   - "what is this fossil" in the finder should go to `/fossils/`;
   - the E7 stats-strip wording.
4. **switcher.js:** audit 06 §6 (no "More" group; the groups should match home) is unchanged here.
5. **hole/index.html:** interpolate direction along the arc (found by the core work).
