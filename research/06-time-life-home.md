# 06: Time, life and the home screen

**Group:** dating · fossils · palynology · professor · home screen (`index.html`) · tool switcher (`switcher.js`)
**Leftovers audited:** `core` (Core logging) and `feedback` (Notes & fixes). Neither was in any other group's list.
**Skipped:** `heat`. It is in another group's list.
**Not tools:** `native/`, `privacy/`, `terms/`.
**Method:** I read every line of code in the six assigned files. I ran the live public APIs (Macrostrat, PBDB, Neotoma, xDD) from this PC on 24 Nov 2026 and recomputed the key formulas with node. Nothing in `www/` was edited.
**Scores:** 0–10, from the point of view of a geologist standing at an outcrop or a beach with a phone. A textbook-correct calculator that does not help in the field gets a low score.

---

## 0. Errors found that should be fixed before anything else

These are cases where the app gives a wrong number or says something untrue today. The owner's rule is that nothing untrue may be stated, so these come first.

| # | Where | What is wrong | Evidence |
|---|---|---|---|
| E1 | `dating` → Decay, system "K–Ar / Ar–Ar" | **The K–Ar age is wrong by a factor of about 6.** It uses the total ⁴⁰K decay constant with no branching ratio. Only about 10.5% of ⁴⁰K decays to ⁴⁰Ar. The correct equation is t = (1/λ)·ln(1 + (λ/λₑ)·⁴⁰Ar*/⁴⁰K). | Input ⁴⁰Ar*/⁴⁰K = 0.15. The app returns **251.6 Ma**. The correct answer is **1,603 Ma** (Steiger & Jäger 1977 constants) or 1,620 Ma (Min et al. 2000). Recomputed with node. Ar–Ar also needs a J-factor, not a D/P ratio. |
| E2 | `professor` bottom hint | It says "**No network, ever.**" The same page queries xDD, Macrostrat and OpenAlex whenever it is online. The meta description ("Ask a geology question offline") is also misleading. | `professor/index.html` lines 71–72 contradict lines 293–362. |
| E3 | `professor` → "Geological time — periods" | **Stale ages.** In ICS chart v2024/12, the base of the Cretaceous is **143.1 Ma** (the app says 145), Ordovician **486.85** (app says 485.4), Silurian **443.1** (app says 443.8), Devonian **419.62** (app says 419.2) and Carboniferous **358.86**. A 2026/06 chart also exists; its changes do not move any period base. | ICS ChangeLog2012-2026.txt. |
| E4 | `professor` → "Sorting coefficient" | **Wrong citation.** It is labelled Trask 1932, but Trask's So = √(Q3/Q1) uses quartiles, with thresholds of 2.5 and 4.5. The app computes √(d84/d16), which is a different measure. | Corpus line 83 and calculator line 231. |
| E5 | `palynology` → Concentration | **The field labelled "Tablet batch" is actually used as spores per tablet** (`added = s.batch*s.tabs`). The prep text tells the user to "record the batch number … it is the number the whole concentration rests on". Anyone who types the batch number printed on the tube gets a wrong concentration. Lund *Lycopodium* tablets carry both a batch number and a mean spore count. | Lines 242, 362, 915. |
| E6 | `core` (leftover), and the same maths in `professor` | **The β convention looks reversed.** The code puts the pole at +β around the core. The usual convention (Holcombe, and the Cardiff structural-geology-in-core guide) measures β clockwise from the bottom-of-hole line to the **down-hole end** of the ellipse. My derivation says the code matches the less common **up-hole** convention. For hole 045/60 with α35 and β210, the app gives **159/82**. The down-hole convention gives **006/32**. A horizontal bed in an inclined hole comes out at β=0 in the app, against β=180 under the usual convention. The built-in "self-test" checks only α=0 and α=90 cases, where β has no effect, so it cannot catch this. | Recomputed with node (scratch script). **Verify against a published worked example (for example, Holcombe's GeoCalculator) before changing anything.** Whatever the result, add an explicit "β measured to: down-hole / up-hole end" selector. |
| E7 | Home page status strip | It shows "**0 tracking**". Every page sends `/api/ping` with a random install ID, the page, the language and the time zone. This is disclosed in "What this app counts", and the user can switch it off. The headline still contradicts what the app does. The install note "nothing is uploaded" also conflicts with `/api/ask`, `/api/vision` and the ping. | `index.html` line 136 and the `/*count*/` script on every page. Suggested wording: "0 ads · 0 accounts · no location or notes sent". |
| E8 | `dating` → Radiocarbon | "BP counts from 1950, the year the convention was fixed" is inaccurate. AD 1950 is the *reference year*; the reporting convention was formalised later (Stuiver & Polach 1977). F > 1 (post-bomb carbon) is accepted and produces a negative "BP" with no explanation. | Lines 146 and 358. |
| E9 | `professor` → "Magnetic polarity in the field" | This overstates the compass test. The deflection near an outcrop mixes induced and remanent magnetisation. The text should say the test *can suggest* reversed polarity in strongly remanent lavas and must be confirmed with oriented samples in a lab. | Corpus line 115. |
| E10 | `palynology` → Key | *Plantago* is listed under tricolporate; it is periporate. *Urtica* is listed under periporate; it is mostly (2–)3-porate. The hint calls the human-indicator list "Behre's", but the code also adds *Elaeis* and *Pteridium*. The tropical "relative pollen productivity" values are not published estimates and should be labelled as approximations. | Lines 1259, 1273, 502, 420–429. |
| E11 | `feedback` (leftover) | The "send to" address is blank and the page says it is "kept only on this phone". A member of the public has nowhere to send notes, so **field feedback never reaches the owner** unless the user already knows an address. The attached screenshot is not included in the email. The `comment.js` → `/api/comment` channel already exists and is the better route. | Lines 102 and 205. |

---

## 1. Dating a rock (`/dating/`)

**What it does today.** There are five tabs. **Decay** takes a D/P ratio and a half-life (9 systems in a dropdown) and returns the age, and also works the other way. **Isochron** is an unweighted least-squares fit through pasted points, giving age ± error, initial ratio and r². **Radiocarbon** converts fraction modern to a conventional ¹⁴C age, with both Libby and Cambridge half-lives. **Concordia** draws the U–Pb concordia, plots one ²⁰⁶Pb/²³⁸U–²⁰⁷Pb/²³⁵U point and gives a discordance %. **What is being dated** is a closure-temperature table. Everything is offline; nothing uses location. The writing is good.

**Score now: 3/10.** It is a clean teaching calculator. A field geologist almost never holds isotope ratios at the outcrop. What they want there is "how old is this rock I am standing on, and what period is that?", and the tool cannot answer it. It also has the K–Ar error (E1).

**The gap.** There is no link to the published age of the ground at the user's GPS point. There is no offline geologic time scale to browse. There is no relative-dating aid (superposition, cross-cutting, inclusions, unconformities walked through on a photo or sketch). Radiocarbon has no calibration step, although calibration is what anyone with a lab date needs. The isochron ignores analytical errors; the field standard is York regression with MSWD. Concordia has no error ellipses.

**Upgrades, ranked:**
1. **"How old is the ground here?" card at the top.** GPS → Macrostrat `geologic_units/map?lat&lng`, which returns name, `best_int_name`, `b_age`/`t_age`, lithology and description. I tested it: at Point Loma (San Diego) it returns "Point Loma Formation, Late Cretaceous, 80.7–70.6 Ma", with the nannofossil age in the description. Show the age range on an ICS timeline and the period colour, and add "this is the mapped unit at map scale; your outcrop may differ". `sense.js` already fetches and caches this, so the work is mostly display. Cost: free (CC-BY 4.0). Server: Macrostrat, cached for offline use.
2. **Fix K–Ar (E1).** Add the branching ratio and a separate Ar–Ar mode (J-factor input, t = ln(1 + J·R)/λ). Add the Villa et al. 2015 Rb decay constant as an alternative (t½ ≈ 49.6 Ga against the app's 48.8 Ga). On-device, cost nil.
3. **Offline ICS time scale (v2024/12, with a note about 2026/06).** A browsable eon → stage chart with official colours, used to resolve any age the app shows ("80 Ma = Campanian, Late Cretaceous"). It is about 30 KB of JSON. Professor should share the same table so E3 cannot happen again.
4. **Radiocarbon calibration on-device.** Bundle IntCal20, SHCal20 and Marine20 (about 9,500 rows each, roughly 300 KB) and compute the calibrated probability distribution and 68/95% ranges, the same maths as OxCal or CALIB. Choose the hemisphere automatically from GPS; for marine samples add a ΔR input. The IntCal20 suite is the current standard; I found no 2025 successor, but check before shipping.
5. **Relative-dating walkthrough.** Photograph an outcrop, tag the units, tap "A cuts B" and "C lies on B", and the app produces the sequence (a topological sort) and flags contradictions. This is fully on-device and is what a traditional field geologist actually does with a dating aid at the outcrop.
6. **Isochron and concordia done properly.** York (2004) regression with per-point σ and correlation, MSWD and probability of fit; concordia with 2σ ellipses and lower/upper intercepts. On-device. This brings it to Isoplot or IsoplotR-lite level for students and lab users.

**Impossible on a phone:** measuring any isotope ratio. Say so plainly.

**Field test (3 minutes):**
1. Decay tab, system K–Ar, ratio 0.15, press Age. **Pass:** 1.60 Ga ± 0.02. **Fail:** 252 Ma (today's result).
2. Radiocarbon, F = 0.5. **Pass:** 5,570 BP conventional (passes today). After upgrade 4, a calibrated range must also appear.
3. After upgrade 1: stand at a spot whose geology you know (a road cut on a USGS map), with location on. **Pass:** within 10 s the card names the same formation (or its group) and an age range that overlaps the map's. **Fail:** nothing, or a unit that contradicts the published map.

---

## 2. Fossils and time (`/fossils/`)

**What it does today.** This is biostratigraphy maths, not fossils. There are four tabs. **Concurrent range zone:** you type taxa with FAD/LAD in Ma and the tool intersects their ranges. **Shaw graphic correlation:** OLS through event levels in two sections. **Index-fossil score:** five dropdowns produce a /15 score, a heuristic the app invented. **Signor–Lipps:** the Strauss & Sadler confidence interval on a range end. The maths is correct, but the confidence-interval input should be the number of *fossil horizons*, not specimens. It is offline and has no location or images.

**Score now: 1/10 for a field geologist, 4/10 for a biostratigrapher at a desk.** Someone holding a fossil has nothing to do here. The home-screen finder makes this worse. Typing "what is this fossil" strips the stop-words to "fossil" and sends the user here. "What is this rock?" (identify) never mentions fossils.

**The gap.** It cannot identify a fossil, tell the user what fossils are recorded in this formation or near here, or give an age from a fossil. It has no collecting ethics or law, which matters in practice.

**State of the art (researched):**
- **iNaturalist / Seek** discourage fossil observations; they are marked "not recent evidence" and become casual records. Their computer vision is not a fossil identifier, so it is not a usable route.
- **Published AI fossil classifiers** work for narrow, well-imaged groups: foraminifera 95–99%, nannofossils about 94.6%. The broad Fossil Image Dataset of 2022 has about 415,000 images in 50 clades. Field photos of fragments are much harder; reviews name dataset quality and imaging variability as the limit. **No free on-device model identifies a field fossil to species reliably. Do not claim one.**
- **PBDB (Paleobiology Database) API** is free, CORS-open (`Access-Control-Allow-Origin: *`) and queryable by bounding box or formation. My test `occs/list.json?strat=Point Loma&show=class` returned **72 occurrences**: gastropods 38, bivalves 17, bryozoans, crabs, *Baculites lomaensis*, an ankylosaur. That is exactly the "what could this be" list a person on the beach needs.
- **Rockd** (Macrostrat lab) already pairs a Macrostrat unit with a PBDB taxa summary. Reviewers say the fossil part is hard to use. This is the bar to beat.

**Upgrades, ranked:**
1. **New first tab, "What fossil is this?"**
   - (a) GPS → Macrostrat unit and age (shared with Dating).
   - (b) PBDB occurrences for that `strat_name`, falling back to a bounding box of about 10–25 km and then the unit's age range. Group them by class and order, with counts and a silhouette for each group (PBDB `show=img` gives PhyloPic image IDs).
   - (c) An optional photo sent to the existing `/api/vision` path, with a fossil-specific prompt that **constrains the answer to the PBDB candidate list for that place**, returns the major group first (brachiopod, bivalve, ammonite, crinoid, coral, trilobite, shark tooth, plant…), and names the one feature to check (for example, the symmetry plane: brachiopod vs bivalve).
   - (d) "Not a fossil" checks: concretions, dendrites, trace fossils vs tool marks.

   Cost: free APIs plus the existing vision allowance. Offline: cache the PBDB list per area, as map tiles are cached.
2. **Offline 30-group fossil key** (symmetry, ornament, septa, segments), built the way the mineral key is, with line drawings. On-device and free. This is what still works when there is no signal.
3. **"Age from my fossils."** Put the chosen taxa straight into the concurrent-range tool, pulling FAD/LAD from PBDB's `firstapp`/`lastapp` data instead of making the user type Ma values. This connects the existing maths to real data.
4. **Collecting rules card.** Rules depend on land ownership. In the US, the Paleontological Resources Preservation Act (2009) requires a permit for vertebrate fossils on federal land. Photograph and record the GPS before removing anything. Have this text legally reviewed before it ships.
5. Rename the existing tabs "Biostratigraphy" and change the Signor–Lipps input label to "fossil horizons".

**Impossible on a phone:** a species-level ID from a field photo with honest confidence, and microfossil ID without a microscope. Say "group level, check this feature".

**Field test (5 minutes):** take 4 known specimens (a shop or museum ammonite, brachiopod, shark tooth and crinoid stem, or your own) and stand on a fossiliferous outcrop.
- **Pass:** for each specimen, within 60 s the app names the right major group, states the feature that confirms it, and lists taxa PBDB records from this formation. Offline (airplane mode), the key still reaches the right group in 6 taps or fewer.
- **Fail:** no identification route, or a confident species name for a fragment. Today's app fails.

---

## 3. Palynology (`/palynology/`)

**What it does today.** This is a full microscope-bench counter. It has a one-tap tally board (70 taxa, European, North American and African), a pollen sum with configurable groups, AP:NAP, and *Lycopodium* concentration with a 95% CI and influx. It computes rarefaction, Shannon, Simpson and Hill numbers, draws a pollen diagram, and runs CONISS with a broken-stick test. It has a nearest "biome" matched by squared-chord distance against **12 idealised assemblages**, a Behre human-impact panel and a productivity correction. It has an aperture → sculpture → size key, and a preparation protocol with good HF and acetolysis warnings. An "Ask" box sends the counts to `/api/ask`, an AI answer limited to a monthly allowance. Counts are saved locally and exported as CSV and PNG.

**Score now: 6/10** for its real users, palynologists at a microscope. It is the most substantial tool in this group. It is a lab tool, not a field tool, and should be presented that way. The batch-number bug (E5) is the serious problem.

**The gap.** The modern-analogue comparison uses 12 invented assemblages rather than real surface samples. There is no link to the user's own region's fossil pollen record. There is no access to reference images. The key is small (12 entries).

**State of the art (researched):** CNN pollen classifiers reach 94–99% on *narrow* sets with controlled imaging: conifer genera with ResNet101 at 99%, honey pollen with ResNet152 at κ 0.94 against an expert, with lower accuracy on reticulate exines. I found **no released, broad, open model** that works on a phone-through-eyepiece image. The **Neotoma API** is free and works: my test query (GeoJSON polygon, `datasettype=pollen`) returned North American Pollen Database cores near San Diego with ages and DOIs.

**Upgrades, ranked:**
1. **Fix E5.** Use two fields: "batch number (for the record)" and "spores per tablet (from the certificate)", and say which one drives the arithmetic. Fix the E10 key errors. On-device, a few minutes' work.
2. **Real modern analogues.** Replace or extend the 12 biomes with Neotoma modern surface-sample datasets near the user's location. The squared-chord-distance code already exists. Show "your sample is closest to surface sample X (site, distance)". Free via the Neotoma API, cached.
3. **"Pollen records near me".** List Neotoma sites within a radius, with age range and DOI, so a user can compare their core with the published regional record. Free.
4. **Reference images.** Link each key result to Global Pollen Project and Neotoma taxon pages. This is a link, not bundled images.
5. **Photo assist (honest).** For phone-on-eyepiece images, use the existing vision route only to suggest *aperture and sculpture class*, which feeds the key, never a taxon. Label it "suggestion". A taxon-level ID on a phone image would not be truthful today.
6. Ground the "Ask" answer by sending Neotoma nearest-site summaries with the counts, so answers can cite real sites.

**Impossible on a phone:** pollen ID without a microscope, and reliable taxon ID from eyepiece photos.

**Field test (5 minutes, at a desk):**
1. New sample. Tap Poaceae 150, Pinus 150 and the *Lycopodium* marker 100. On Concentration, enter 1 tablet, 10,679 spores per tablet and 1 cm³. **Pass:** 32,037 grains/cm³ and a clear label saying the number is spores per tablet. **Fail:** the field is still called "Tablet batch".
2. In the Key, choose "periporate". **Pass:** *Plantago* appears there and not under tricolporate.
3. Close the browser mid-count and reopen. **Pass:** the count is intact.

---

## 4. The Professor (`/professor/`)

**What it does today.** It is a chat-style box over **44 bundled reference paragraphs**, ranked by keyword TF-IDF, plus **9 regex calculators**: true thickness, apparent dip, α/β, RQD, Haworth, grain size, three-point, sorting and ft↔m. When online it also shows raw xDD snippets, Macrostrat lithology and stratigraphic-name lookups (first word of the query only), and OpenAlex paper titles. It never generates an answer. It loads no `i18n.js`, so it is English-only in an "11-language" app. It ignores the user's location.

**Score now: 3/10.** It is honest by design (it quotes, cites and refuses), which is the right instinct. But 44 paragraphs answer very little, ranked snippets are not an explanation, it says untrue things (E2–E4, E9), and the obvious field question, "what am I looking at here?", gets nothing.

**What makes an AI geology tutor accurate (researched):** retrieval-grounded answering over a curated geoscience corpus. GeoGPT-RAG reports top-5 retrieval recall of 0.95 on its GeoRAG-QA benchmark. Answers should be restricted to what the retrieved passages and computed numbers support, with citations, and should refuse otherwise. **Location context** (Macrostrat unit, age, lithology; PBDB taxa; nearby xDD papers mentioning the formation) turns a generic tutor into a field tutor. That is the difference between "sandstones form by…" and "you are on the Point Loma Formation, Campanian turbidites; look for…".

**Upgrades, ranked:**
1. **Fix E2–E4 and E9** and share the ICS table with Dating. On-device.
2. **Grounded answers.** Route a question to the existing `/api/ask` (the server LLM with an allowance, already used by palynology and identify). Send it: (a) the top bundled passages, (b) the Macrostrat unit and age at the user's GPS, (c) 3–5 xDD snippets for the formation or term, and (d) any calculator result. The system prompt should require "answer only from these sources, cite each sentence, say 'not in the sources' otherwise". Keep showing the raw quotes under the answer so a reader can check them. Cost: the existing allowance. Offline, it falls back to today's behaviour.
3. **On-device answering in the iOS app.** Apple's Foundation Models framework (an on-device model on Apple Intelligence-capable iPhones) can run the same grounded prompt free and offline through a small Capacitor plugin. On Android or older phones, fall back to the server or bundled answers. Check device support before promising it.
4. **Grow the offline corpus from the app itself.** `find.json` already indexes about 4,000 terms from the 55 instruments. Index the teaching text of every instrument (it is already written and correct) so Professor answers with "the Optics instrument explains: …" and opens it.
5. **Macrostrat query fix.** Use the whole term and the formation at the user's location, not `key.split(' ')[0]`.
6. Add `i18n.js` so the page appears in the chosen language. Answers can stay in English, labelled as such, until translations exist.

**Impossible on a phone:** a large general LLM fully offline on most Android devices.

**Field test (4 minutes):** ask these 5 questions, online and then in airplane mode.
1. "When did the Cretaceous begin?" **Pass:** 143.1 Ma, citing ICS 2024/12. Today it says 145, so it fails.
2. "What am I standing on?" **Pass:** the mapped unit and age at your location, with Macrostrat cited. Today it fails.
3. "Amphibole or pyroxene?" **Pass:** the 56/124° against ~90° cleavage answer with its source (passes today).
4. "RQD 14.2 of 20" **Pass:** 71.0%, fair (passes today).
5. Read the bottom hint. **Pass:** it describes what the page does online and offline, with no "No network, ever".

Any answer sentence without a source counts as a fail.

---

## 5. Home screen (`/index.html`): the first experience

**What it does today.** From top to bottom: language selector, portrait, title, "54 field instruments…", a stats strip (54 · 0 accounts · 0 tracking · $0), a sticky "What do you want to do?" finder (about 420 hand-written task phrases plus tile text), then **55 tiles in 5 groups**. "Start here" has 7 tiles, "In the field" 5, "Measure" 6, "Specialist" 9, and **"Records and crew" 28**. That last group holds Dating, Fossils, Coast, Karst, Slope, Terrain, Optics and others; the name no longer matches its contents. Below the tiles come privacy and backup notes, the install instructions, a dedication, a biography of Dr. Norrie (no full name appears; this complies), and a push-notice opt-in. **After 2.2 s an install sheet slides up over everything** on a first visit. There is no location-based result on the home screen, although `sense.js` already fetches the mapped unit under the user.

**Score now: 4/10.** The finder is good and well tuned. Everything else asks a first-time user to read 55 descriptions, some 60 words long, before anything useful happens.

**Research: how the best apps reach a useful result fast.**
- **Seek (iNaturalist):** no account and a single call to action, "open the camera". The identification meter shows confidence. Location is rounded to 2 decimals before sending.
- **Rockd:** opens on a dashboard that already shows "the geologic unit where you stand", with a summary, age, map and fossils. The value arrives with zero taps beyond the location permission.
- **StraboField:** a professional data-capture tool. Its first screen is a map plus "add a spot"; its value is in recording, not in a menu of calculators.
- **Choice overload:** Hick's law says decision time grows with the number of choices. 55 equal-weight tiles is a usability problem for a newcomer. It is fine for a returning expert who uses search or "where you were", and both of those already exist.

**What the first screen should offer someone on a beach or outcrop:**
1. A **"Here" card** before any tiles. After one location tap, show: the formation, rock type and age range; a period colour band; "X fossil groups recorded in this formation" (PBDB); and the distance to the nearest mapped contact if cheap. Each line links to Map, Fossils, Dating or Today. Cache it for offline. (Data already flows through `sense.js`; PBDB adds one call.)
2. **Three big actions:** **Identify** (camera/photo → identify, with fossils added), **Measure a plane** (compass) and **Mark this spot** (field/journal). These cover most of the first minute of real fieldwork.
3. **Then** search, "where you were", and the full instrument list **collapsed by discipline**: Rocks & minerals, Structure & mapping, Sediments & stratigraphy (dating, fossils, palynology, correlate, section), Water, Engineering ground, Exploration & mining, Hazards & safety, Records. Each tile description should be one short line, with the long text moved to the tool.
4. **Delay the install sheet** until after the first useful result, or the second visit. Today it interrupts the first 3 seconds.
5. Fix the stats strip (E7), and send "what is this fossil" in the finder to the new fossil-ID tab, not to biostratigraphy.

**Field test (2 minutes, with a stopwatch):** hand the phone, with the app freshly opened in a private window, to someone who has never seen it, while standing at an outcrop or beach.
- **Pass:** they learn one true fact about the ground they are standing on (unit or rock type and age) in **30 s or less and 2 or fewer taps**. They can start a rock or fossil identification within 2 more taps. Nothing covers the screen before that.
- **Fail:** they scroll the tile list, hit the install sheet first, or never see a location-based result. Today's build fails all three.

---

## 6. Tool switcher (`switcher.js`)

**What it does today.** The h1 of every instrument becomes a dropdown that opens a full-screen sheet. The sheet has search over `find.json` (55 docs, about 4,000 terms lifted from the instruments, with prefix, fuzzy bigram and name boosting), "where you were" chips, and the full list grouped. It works offline. It is well engineered.

**Score now: 6/10.** Search is good. The grouping is poor: **29 of 55 instruments are in a group called "More"**, and its groups differ from the home page groups, so the same tool lives in different places on the two screens. The comment inside still says "Twenty-six instruments". It is not obvious that the title is a button; there is only a small chevron.

**Upgrades:** (1) generate `find.json` groups from the same discipline list as the home page and abolish "More"; (2) add a visible "All tools" label or icon beside the chevron; (3) put the 3 big actions and the "Here" card at the top of the sheet; (4) on a search with no result, offer "Ask the Professor" with the query pre-filled. All on-device.

**Field test (2 minutes):** inside Compass, tap the title and type "atterburg" (misspelled). **Pass:** Soil is the first result. Then clear the search. **Pass:** no group is called "More", and the groups match the home screen. Today the first check passes and the second fails.

---

## 7. Leftovers

### Core logging (`/core/`), not assigned to any other group
**What it does.** Survey stations are interpolated linearly in azimuth and dip. Structures are entered by α/β and converted, then plotted on an SVG stereonet. Intervals give RQD and recovery. It exports CSV and stereonet text and has a demo hole and a self-test. The layout is desktop-style (`.w`).
**Score: 5/10**, which drops to **2/10 if E6 is confirmed** (wrong orientations look confident). Minimum curvature would be better than linear interpolation of the survey (the `hole` tool already has it).
**Upgrades:** settle the β convention and add a selector; add a self-test case where β matters (a horizontal bed in an inclined hole, with a known answer); reuse `hole`'s minimum-curvature desurvey; photograph the core tray with a depth tag.
**Field test (3 minutes):** hole 045/−60. Log a structure you know is horizontal bedding: on the core, α = 60, and the ellipse's down-hole end sits on the top-of-hole side, so β = 180 measured to the down-hole end. **Pass:** the true orientation comes out with dip 0–2°. **Fail:** any other dip.

### Notes & fixes (`/feedback/`)
**What it does.** Saves notes offline with severity, voice and a screen photo, then sends them by mailto, SMS, copy or file to an address **the user must type**.
**Score: 3/10.** Feedback never reaches the owner unless the user already knows an address (E11). **Upgrade:** send through the existing `/api/comment` queue, which carries page and version, waits for signal, and needs no address. Keep email as an option. Include the screenshot. **Field test:** write a note in airplane mode, then turn signal back on. **Pass:** the owner receives it without typing any address.

### Not tools
`native/` (Capacitor bridge), `privacy/` and `terms/`. `privacy/` should be checked for consistency with E7 (what the ping sends).

---

## 8. Summary scores

| Tool | Now | Main reason | After the top 2 upgrades (estimate) |
|---|---|---|---|
| dating | 3 | wrong K–Ar; no location age | 7 |
| fossils | 1 (field) | cannot identify or list local fossils | 7 |
| palynology | 6 | batch-label bug; invented analogues | 8 |
| professor | 3 | 44 paragraphs, stale facts, untrue claim | 7 |
| home | 4 | 55 tiles, nothing about "here" | 8 |
| switcher | 6 | "More" junk drawer | 7 |
| core (leftover) | 5, or 2 if E6 is confirmed | β convention, self-test cannot catch it | 7 |
| feedback (leftover) | 3 | no recipient | 7 |

## Sources
- ICS chart change log (2012–2026): https://stratigraphy.org/ICSchart/ChangeLog2012-2026.txt · chart v2024/12: https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf
- Macrostrat API (tested live): https://macrostrat.org/api/v2/geologic_units/map
- PBDB API (tested live, CORS open): https://paleobiodb.org/data1.2/
- Neotoma API (tested live): https://api.neotomadb.org/v2.0/data/datasets
- xDD snippets (tested live): https://xdd.wisc.edu/api/snippets
- iNaturalist on fossils (forum, staff replies): https://forum.inaturalist.org/t/does-inaturalist-allow-observations-of-fossils/45245
- Seek: https://www.inaturalist.org/pages/seek_app · https://www.inaturalist.org/pages/seek_privacy_policy
- Rockd (App Store): https://apps.apple.com/us/app/-/id1153056624
- StraboField (App Store): https://apps.apple.com/us/app/strabofield/id1555903455
- Fossil deep learning: https://arxiv.org/html/2512.00912v1 · https://www.frontiersin.org/articles/10.3389/fevo.2024.1363423/full · https://link.springer.com/article/10.1007/s10462-024-11080-y
- Pollen deep learning: https://www.frontiersin.org/journals/big-data/articles/10.3389/fdata.2025.1507036/full · https://www.mdpi.com/2076-3417/15/24/13009
- IntCal20: https://www.cambridge.org/core/journals/radiocarbon/article/intcal20-northern-hemisphere-radiocarbon-age-calibration-curve-055-cal-kbp/83257B63DC3AF9CFA6243F59D7503EFF
- GeoGPT-RAG: https://arxiv.org/pdf/2509.09686
- Oriented core β convention: https://orca.cardiff.ac.uk/57098/1/StructuralGeologyinDrillCore.pdf · https://www.rocscience.com/help/dips/v9/documentation/home/analysis/orientation-data/traverse-types/borehole-oriented-core
