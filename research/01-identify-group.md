# 01 — The "what is this rock?" group: audit and research

Scope: identify, loupe, meteorite, rockchem, optics, spectro, assay, lab, plus the shared vision.js, grain.js, spectra.js, and sense.js (the map prior).
Method:
- Read every file in `C:\Users\Sephirot\DrNorrieIOS\www\` for these tools.
- Read the live server handler `C:\Users\Sephirot\DrNorrieStaging\_server\norrie_api.live.py` (the `/api/vision` route and its `VISION_SYSTEM` prompt).
- Web research on the state of the art, done in Nov 2026; sources are at the end.

No file in `www\` was changed.

Tags on research claims: **[V]** = checked against a source this session; **[BK]** = standard background knowledge, not re-checked; **[CALC]** = my own calculation.

---

## 0. Why the beach test failed — read from the code, not guessed

What a person standing on a beach actually gets, step by step:

1. **The photo goes out in "Mineral" mode.**
   - The camera card is the first thing on the Identify page, above the Mineral / Rock / Gem / Beach & pan selector.
   - The selector defaults to Mineral (`var mode='min'`), and the camera script reads `window.mode` when it sends.
   - So a pebble photographed straight away is sent to the model as "This is a mineral specimen."
   - Most beach pebbles are rocks (basalt, granite, quartzite, chert, sandstone), not single minerals. The model is told the wrong thing before it starts.
2. **It is one photo, reduced to 1092 px on the long edge** (`MAXPX=1092`).
   - There is no way to add a second view: wet surface, broken face, close-up, or backlit.
   - Every published system that works in the field depends on more than one view or a physical test (§R2, §R3).
3. **The answer is written for a geologist and wrapped in disclaimers.**
   - The model returns 2–4 names with percentages, "features visible", and one "test that would settle it".
   - The page then adds three separate "a photograph cannot settle an identification" messages: one in the prompt's spirit, one in the result footer, one in the ranking note.
   - It never says, in plain words, what the thing is, what it is made of, how it formed, or why it is on this beach.
   - The "settling test" is usually a streak plate, acid, or a steel file, which nobody carries to the beach.
4. **The ranking under the photo contradicts the photo.**
   - The photo's names are matched against the curated candidate list for the current mode (46 minerals in Mineral mode).
   - "Basalt", "granite" or "quartzite" do not exist in that list, so every candidate gets the same 0.7 weight.
   - "What it might be" therefore shows five minerals at about 2% each. Even when a name does match, the photo is capped by design at about 3:1, so the ranking shows something like "Quartz 4%".
   - The person sees "Basalt 70%" in one card and "Quartz 4%, Calcite 2%…" in the card below it.
5. **The question key opens with tests that need tools.**
   - Mineral mode asks "What scratches it — and what does it scratch?" (fingernail, coin, knife, glass, file).
   - Beach & pan mode is really a gold-panning key: its questions are hardness on glass, heft, magnet, streak, and "does it flatten when hit".
   - Its 18 candidates include gold, pyrite, garnet sand, slag and concrete, but have **no granite, sandstone, quartzite, slate, andesite/rhyolite, schist, gneiss, serpentinite, obsidian, brick, or Petoskey/fossil coral**. Those are most of what lies on a real beach.
6. **The map prior is either missing or misleading at the shoreline.**
   - The geologic-map lookup (Macrostrat) returns "Water" with an empty lithology for points just offshore [V]. For beach-sand polygons it hits the "surficial" rule, so no weighting is applied.
   - When the GPS fix falls on the bluff behind the beach, the bedrock unit (for example a shale) is sent to the model as "weight your candidates accordingly".
   - But beach pebbles are transported: by rivers, by longshore drift, and by glaciers [V, §R4]. So that instruction pushes the model the wrong way.
7. **Server limits (defaults in code).**
   - 25 AI calls per phone per day, 300 calls per day for all users together, 250 photos per install per month.
   - If the 300/day ceiling is ever hit, a new user is told "the limit for everyone today has been reached". That is fine today but will break at any real scale.

**Biggest single reason, in one sentence:** the app treats its best instrument (the photo reading) as weak, side-line evidence, sends it in the wrong mode, then drops the person into a tool-dependent scratch-test questionnaire whose candidate list does not contain the common beach rocks, so the screen ends with contradictory, near-flat percentages and no plain-language answer.

---

## 1. What each tool really does today, with scores

Usefulness scores are 0–10, honest, for a field geologist or curious layperson with only a phone. Niche professional tools are scored against their own audience.

| Tool | What it actually does | Score now | Best-in-class reference |
|---|---|---|---|
| **identify** | Photo → Claude Sonnet: 2–4 candidates with %, features seen, one test. Plus a 20-question key over 4 hand-curated lists (46 minerals, 37 rocks, 28 gems, 18 beach/pan), using information-gain ordering. Plus a lookup by name (6,363-species registry offline, Wikipedia, Macrostrat lithologies) | **3** (beach layperson) / **4** (geologist) | Rock Identifier (Next Vision): instant single label, paywalled, often wrong [V]. Nothing on the market combines photo, physical tests and map well; that is the opening |
| **vision.js** (shared) | Shrinks one image to 1092 px, posts to `/api/vision`, renders JSON, looks up registry hardness and formula. No multi-image, no follow-up, no history | **5** as an engine | — |
| **grain.js** | Scale from a dragged line across a coin or card, Otsu threshold, grain equivalent diameters, d16/d50/d84, sorting, Wentworth class; excludes edge grains; deterministic | **4** | Lab image analysis (e.g. sand-grain apps, ImageJ). Fine for sand on a contrasting background; poor on a rock face where grains are not separated by a threshold |
| **loupe** | Live camera at **480×360**; maximum digital zoom; focus stack (automatic sweep only where the browser exposes `focusDistance`, which is most Android Chrome; manual taps on iPhone); 4-colour k-means "phases"; grain measure | **2** | The phone's own camera app in macro mode (iPhone 13 Pro and later, many Androids) beats it at once. 480×360 throws away about 95% of the sensor's pixels. Its output does not feed identify |
| **meteorite** | 8-question key over 11 candidates, including the classic meteorwrongs (slag, magnetite, hematite, industrial iron, basalt, concretion). Camera helpers for streak colour, metal flecks and holes; photo AI in 'met' mode; Archimedes density; find-spot in UTM/MGRS plus map unit | **6** | Washington Univ. St. Louis meteorite site and the ASU 5-question quiz [V]. The app is already close to these. **Contains an untrue statement (§2.3)** |
| **rockchem** | Paste oxides → anhydrous recalculation, TAS name (Le Bas/IUGS), AFM, chondrite-normalised REE with Eu anomaly, Ishikawa and CCPI alteration indices | **6** (pros holding lab data) / **0** in the field | GCDkit (R), ioGAS. Missing: CSV import, other diagrams, CIPW norm |
| **optics** | Calculators: Michel-Lévy chart computed from physics, birefringence ↔ thickness, extinction angle, relief, uniaxial/biaxial sign | **5** (thin-section student) | Mineral-optics determinative tables and apps; the Webmineral search. Gap: no "find the mineral from the optical properties" search, no image capture |
| **spectro** | Diffraction-grating spectroscope: 2-point calibration on the mercury lines at 435.8 and 546.1 nm, reference vs sample absorbance, band finder, matched against a 30-entry gemmological ion library (spectra.js) | **3** | GoSpectro (400–750 nm, ~10 nm) [V]; a gemmologist's hand spectroscope. Gap: mercury tubes are disappearing (LED lighting), and it is useless on opaque pebbles |
| **spectra.js** | Ion-first band library (Cr³⁺, Fe²⁺, Co²⁺, U, Mn…) with generous tolerances; adds weights to identify's ranking | **4** | Correct physics; small library; gem-only |
| **assay** | Grade unit conversions, contained metal, CRM standards check (2σ/3σ plus bias runs), duplicates (HARD), blanks after high-grade samples, handling of values below detection | **6** (exploration QA/QC) | Commercial QA/QC software (e.g. in acQuire or Datamine). Gap: no file import and no persistent control charts |
| **lab** | Point counter with Van der Plas–Tobi error and QAPF name; Folk & Ward sieve statistics; density and porosity with Kell water density; LOI; solutions and dilution; carbonate and feldspar stain recipes with HF safety; notebook | **6** | Lab bench software. Its density module is the best ID aid in the group, yet it is not connected to identify |

**For the owner's beach question, only identify, vision.js, meteorite and (indirectly) loupe matter.** rockchem, optics, assay and lab are honest professional calculators. They are not broken, but they are not field-identification tools and should not be judged as such.

---

## 2. Tool-by-tool: gap, ranked upgrades, impossibilities, field test

### 2.1 identify + vision.js — the core (score 3 → target 8)

**Gap vs best-in-class.**
- Commercial apps give one confident label in about 2 s, but are often wrong and charge $25–40 a year [V]. Their known failures: everything is "jasper"; a fist of quartz called "diamond"; glass and slag misread; a different answer each time [V].
- Geologists on forums distrust them. The WUSTL meteorite site says photo-AI meteorite IDs are "nearly always wrong" [V].
- No published benchmark exists for general vision-language models on hand specimens. The nearest result: GPT-4o scored about 57% on salt-crystal photos (arXiv 2412.10587) [V].
- In GeoMMBench (CVPR 2026), human experts beat every model [V].
- Systems that add physical tests do far better: a model given photo + Mohs hardness reached 90.6% top-1 and 99.6% top-5 on 36 minerals (Minerals 2021, 11:506) [V]. Abstaining when unsure also raises accuracy [V].
- **So the winning design is photo + plain-language answer + one or two cheap tests + a transport-aware map hint, fed back in a loop.** No app on the market does this. The app already has every part of it, but wired weakly.

**Ranked upgrades (largest usefulness gain first):**

1. **One "Identify" flow with the photo first, and the mode inferred rather than chosen.** Server prompt only, no new cost.
   - Remove the default-to-Mineral bug: send `mode:'auto'` unless the person picked a mode.
   - Have the model return `kind: rock | mineral | gem | man-made (glass, slag, brick, concrete, ceramic) | fossil/shell/bone | meteorite-candidate`.
   - Then route the key to that list.
2. **Answer in two layers.**
   - Top layer, plain: **"Most likely: basalt — a dark volcanic rock, cooled lava. Common on this coast because…"** Then: what it is made of, how it formed, how sure (a word plus %), and what it is usually confused with.
   - Expert layer, behind a tap: the current features, percentages and registry data.
   - Keep the honesty, but say it once, in one line, not three times.
   - Prompt change plus new JSON fields (`plain_name`, `one_line`, `formed`, `why_here`, `confused_with`, `confidence_word`). Output grows by about 200 tokens, about $0.003 more per call at the server's $15/M output rate.
3. **Two to four photos per identification, guided.**
   - Overview with a coin; close-up of a fresh or broken face; the same face **wet**; and for anything translucent, **backlit with the phone torch** (the agate / chalcedony / sea-glass test [V]).
   - Send all of them in one Claude call; the Messages API accepts several images per message.
   - Raise the long edge to the model's native resolution (check current Anthropic docs; 1092 px is conservative).
   - Cost: about 1,200–1,600 input tokens per image. Three images ≈ 4,500 tokens ≈ **$0.014 input** per identification at $3/M, about $0.025 all-in.
   - Count one identification as one allowance unit, not one per photo.
4. **Close the loop: tests the person can do at the beach, fed back to the model.**
   - Replace "the ONE test" with a short list of **tests needing no equipment**, ordered by what separates the top two candidates:
     - wet it / backlight it with the phone torch;
     - scratch it with a steel key or knife (or scratch glass with it);
     - a magnet, or the phone compass (see 5);
     - heft against a similar pebble;
     - does it fizz in vinegar (a later test, at home);
     - does it float (pumice), or is it bubbly and glassy (slag).
   - The answer buttons send the result back (`previous: {candidates, test, answer}`) and the model updates.
   - This is what the scratch-key engine was meant to do; the model plays the expert asking the next question.
   - Keep the deterministic key as the offline fallback.
5. **Phone-compass magnetism test (magnetite, iron slag, most meteorites).**
   - The phone magnetometer resolves about ±150 nT [V].
   - A 1 cm magnetite pebble gives about 6 µT at 1 cm, falling to about 0.75 µT at 2 cm [CALC]. That is easily seen. Ordinary rocks give under 0.05 µT, which is invisible.
   - In the browser: watch the compass heading (`webkitCompassHeading` on iOS, `deviceorientationabsolute` on Android) while the pebble is swept past the top of the phone. A swing of more than about 5° that returns when the pebble is removed = "magnetic".
   - In the native Capacitor builds, read the raw magnetometer (CoreMotion / Android `TYPE_MAGNETIC_FIELD`) and show the µT change.
   - As far as I know, the W3C Generic Sensor `Magnetometer` API is not on by default in mobile browsers. Treat the compass-swing method as the web path and verify on devices.
   - On-device, free.
6. **A beach candidate set that matches real beaches.**
   - Rebuild "Beach & pan" as two lists. **Beach pebbles:** quartz, quartzite, chert/flint, jasper, agate/chalcedony, basalt, andesite, rhyolite, granite, diorite/gabbro, sandstone, siltstone/shale, slate, schist, gneiss, limestone, marble, serpentinite, obsidian, pumice, scoria, fossil coral (Petoskey), concretion, coal. **Man-made:** sea glass, slag (incl. "Leland blue" [V]), brick, concrete, ceramic, beach-tumbled asphalt.
   - Keep gold panning as its own small key.
   - Data work only; on-device.
7. **Transport-aware map context.**
   - Snap an offshore GPS fix to the nearest land polygon.
   - Query Macrostrat at about 5 points within 2–10 km inland and along the coast. Send the model "rocks exposed nearby: …" rather than "weight your candidates accordingly".
   - Never tell the model to weight a beach clast by the polygon under the person's feet. Pebble provenance is the catchment, up-drift coast and glacial deposits [V].
   - Free API, on-device calls. Cache by cell, as the app already does.
8. **Same photo, same answer.**
   - Users complain when the same photo gives a different answer each time [V].
   - Use temperature 0 for `/api/vision` and cache by image hash for 24 h, so a re-tap does not spend allowance or change the answer.
9. **A record of finds.** A local "my finds" list (photo thumbnail, place, answer, tests done) that can be exported. Field geologists log every observation (StraboSpot, QField [V]). On-device storage.
10. **Fix the ranking card.**
    - When the photo's top name is not in the curated list, show the photo's own list as the ranking. Do not show a flat uniform list beneath it.
    - Lift the 3:1 cap once the person has answered one or more no-tool tests that agree with the photo.

**Physically impossible on a phone (say so plainly in the app).**
- True Mohs hardness, streak and acid all need contact with tools.
- Chemistry (XRF; $14K–40K handheld units [V]).
- Crystal structure (XRD).
- Infrared minerals: clays, micas and carbonates show their bands at 1,300–2,500 nm, beyond any phone camera [V].
- Ultraviolet fluorescence: the phone flash is a white LED, not UV.
- Telling chert from jasper from flint is often a naming convention, not something a photo can settle.

**FIELD TEST (identify, 5 min)** — run now as a baseline and after each upgrade:
1. On the beach, open Identify. Do **not** touch the mode buttons. Photograph a dark, fine-grained pebble next to a coin.
2. *Today*: expect an answer in about 4 s. Check whether the request went out as Mineral (it does), whether the ranking card agrees with the photo card (today it does not), and whether any sentence a non-geologist can act on appears.
3. *Pass criteria after the upgrade*, all five needed:
   - (a) a plain name plus a one-line meaning within 6 s;
   - (b) the ranking matches the photo card;
   - (c) at least one test needing no tools is offered;
   - (d) tapping its answer changes the result;
   - (e) the same photo resubmitted gives the same top answer.
4. Repeat on four more objects: a white quartz pebble, a translucent agate or a piece of sea glass (backlit with the torch), a granite pebble, and a piece of brick or concrete.
5. Score: at least 4 of 5 correct at the "rock family" level (e.g. "volcanic, basalt-like") **and** the man-made item identified as man-made.

### 2.2 loupe (score 2 → target 6)

**Gap.**
- It grabs video frames at 480×360. A modern phone camera gives 12–48 MP, and macro-capable phones focus at about 2 cm natively.
- The focus sweep only drives the lens where the browser exposes `focusDistance`.
- The k-means "phases" are colour clusters, not minerals.
- The output goes nowhere: it is not sent to identify.

**Ranked upgrades:**
1. **Use the native camera's full-resolution still** instead of video frames: `<input type=file capture>` or ImageCapture `takePhoto()`. Tell the person to use their phone's macro mode, or a $5–15 clip-on 10×–15× lens. That alone gives the image quality a hand lens shows.
2. **"Send to Identify" button.** The stacked or full-resolution close-up becomes the second photo in the multi-image call (§2.1 upgrade 3). This is where the loupe earns its place.
3. Raise the stacking resolution to at least 1920×1080 (process in a Web Worker so the page does not freeze), and align frames before merging; hand-held frames shift.
4. Rename "phase 1–4" to "colour group" and say that it is not mineral identification.

**Impossible:** true optical magnification beyond the lens hardware; digital zoom adds no detail.

**FIELD TEST (3 min):** photograph a coarse granite or a sandy surface with a coin. Pass if:
- the saved image shows individual grains about 0.5 mm across, sharply;
- grain-size d50 is within ±25% of a ruler or grain-size-card reading;
- after the upgrade, "Send to Identify" returns a rock name that uses the close-up (e.g. it mentions feldspar or quartz grains).

### 2.3 meteorite (score 6 → target 8)

**Gap.**
- It is already in line with WUSTL and ASU practice [V]: magnet, streak, fusion crust, holes, metal flecks, meteorwrongs.
- **Untrue statements to fix:**
  - The heft feedback says "Every meteorite class is heavier than [2.6–2.9 g/cm³]". CI and CM carbonaceous chondrites are about 2.1–2.4 g/cm³ [BK], lighter than ordinary crustal rock.
  - The candidate note says the density "will separate" a carbonaceous chondrite from dark rock. It cannot for that class.
  - The card title says "density settles most arguments", but WUSTL calls density "not particularly useful" [V].
  - Suggested wording: "Most meteorites are denser than ordinary rock (ordinary chondrites 3.2–3.7, irons 7.5–8); a few rare carbonaceous ones are lighter."
- No phone-magnetometer test.

**Ranked upgrades:**
1. Correct the density wording above. This is required by the "nothing untrue" rule.
2. A phone-compass magnetism test (same as §2.1 upgrade 5), with WUSTL's advice: a cheap fridge magnet, never a strong neodymium magnet, which can wipe the meteorite's magnetic record [V].
3. Multi-photo AI: exterior, fresh face, and wet exterior (fusion crust looks darker when wet [V]). Ask the model to rate each meteorwrong explicitly: slag, magnetite/hematite, concretion, industrial iron.
4. Add the nickel spot test (dimethylglyoxime kit, a few dollars [BK]) as the "settling" test for metal, and point to institutions that examine specimens; ASU stopped its identification programme in 2010 [V].

**Impossible:** confirming a meteorite by phone. Confirmation needs a thin section or a Ni/Cr analysis in a laboratory. Say so.

**FIELD TEST (5 min):** take a piece of slag or a magnet-attracting black pebble (black beach sand will do, or a magnetite pebble). Run the key: magnet yes, streak (on the back of a tile) grey-black. Pass if:
- the result is "not a meteorite — magnetite or slag" with a reason;
- no screen states that every meteorite is denser than rock;
- after the upgrade, the compass test shows "magnetic" with the pebble at 1 cm and "not magnetic" for a beach quartz pebble.

### 2.4 rockchem (score 6 for pros; not a field tool)

**Ranked upgrades:**
1. Import CSV/XLSX lab and handheld-XRF exports (several samples at once), and plot them all on TAS/AFM.
2. Add immobile-element diagrams for altered rocks: Winchester–Floyd Zr/Ti vs Nb/Y (Pearce 1996 version) and Th/Yb vs Nb/Yb. These are standard when alteration ruins TAS.
3. CIPW norm.
4. Link to identify: "If you have an analysis, name it here."

All on-device. **Impossible:** obtaining the analysis by phone.

**FIELD TEST (2 min):** paste the default basalt analysis, then press Name it. Pass if:
- TAS returns basalt;
- the AFM point plots on the tholeiitic side;
- after the upgrade, a 10-row CSV plots 10 points.

### 2.5 optics (score 5)

**Ranked upgrades:**
1. **A reverse search:** enter relief, birefringence (from the chart), extinction, uniaxial/biaxial and sign, and get ranked minerals. Data from a standard optical-mineralogy table (licence needed, or compiled from public-domain references).
2. A "photograph down the eyepiece" capture with a scale bar, sent to the point counter.
3. Read the colour from a crossed-polar photo onto the computed Michel-Lévy chart. Hint only; the camera's white balance shifts colours.

**Impossible:** thin-section work without a polarising microscope and a 30 µm section.

**FIELD TEST (2 min):**
- Enter first-order white at 30 µm and expect birefringence ≈ 0.009 (quartz).
- Enter relief n = 1.54 against medium 1.54 and expect "low relief".
- Pass if both are correct. After the upgrade, also pass if the reverse search puts quartz in the top 3 for the inputs "low relief, δ 0.009, uniaxial +".

### 2.6 spectro + spectra.js (score 3)

**Gap.**
- Calibration needs a mercury fluorescent tube or CFL. Many homes now have only LEDs [BK; EU restrictions on mercury lamps].
- An opaque beach pebble gives almost nothing in transmission.
- The physics, the range (about 400–700 nm) and the honesty are right.

**Ranked upgrades:**
1. **Calibrate on sunlight**: the solar Fraunhofer absorption lines (H-α 656.3, Na D 589.0/589.6, Mg b about 517, H-β 486.1 nm) [BK]. Sunlight is everywhere and these are physical constants. Keep mercury as the alternative.
2. A reflectance mode for opaque stones, with a white reference (paper or the inside of the box). Useful for iron-oxide colour: hematite has a reflectance edge near 550–580 nm and goethite a band near 650 nm [BK]. This helps separate red jasper (hematite) from yellow-brown (goethite) stones.
3. Extend the library to rare-earth sharp lines (didymium, monazite, apatite near 580 nm [BK]) and cobalt glass. Cobalt glass is a common beach sea-glass colour and the app already has a "Blue glass" entry; promote it on the sea-glass route.

**Impossible:** shortwave infrared (clays, micas, carbonates), Raman and XRF on an unmodified phone. Phone sensors are filtered and blind beyond about 700 nm [V].

**FIELD TEST (5 min):**
- With 1000 lines/mm grating film over the lens, under a fluorescent lamp (or, after the upgrade, sunlight), calibrate, then record a red wine glass or a blue bottle against the lamp.
- Pass if:
  - the green line lands at 546 ± 5 nm;
  - a cobalt-blue bottle shows its three bands (about 540/580/635 nm) and is matched as "Blue glass / cobalt";
  - after the upgrade, sunlight calibration puts Na D within 589 ± 5 nm.

### 2.7 assay (score 6 for exploration QA/QC)

**Ranked upgrades:**
1. CSV import of batches.
2. Persistent control charts per certified standard, stored on the phone.
3. Thompson–Howarth precision plot.
4. A pXRF-vs-laboratory regression check.

All on-device. Not a field ID tool.

**FIELD TEST (2 min):**
- Enter 1 oz/short ton and expect 34.2857 g/t.
- Run the default standards set and expect it to flag bias or 2σ correctly.
- Pass if the blank of 0.071 after the 24.5 g/t sample is flagged as carry-over.

### 2.8 lab (score 6)

**Ranked upgrades:**
1. **Link density to identify.**
   - The kitchen-scale Archimedes method: weigh dry; then hang the stone in a cup of water standing on the zeroed scale; the scale's gain in grams = volume in cm³ [BK].
   - That gives specific gravity to about ±0.05 for pebbles over 20 g. That is enough to separate quartz/agate (2.65) from basalt (about 2.9–3.0), garnet/heavy minerals (above 3.5) and slag/iron.
   - Send the value into the identify ranking as a test result.
2. A camera reading for the stains (alizarin red: pink = calcite) to replace judging colour by eye.
3. The point counter accepts the loupe's stacked image.

**FIELD TEST (4 min):** at home, with a 0.1 g kitchen scale, a quartz pebble of 30 g or more, and a cup of water. Pass if the density module returns 2.60–2.70 g/cm³. A basalt pebble should give 2.8–3.1.

### 2.9 grain.js (score 4)

**Upgrades:**
1. A watershed or distance-transform split so touching grains separate.
2. A colour (not only brightness) threshold.
3. Coin auto-detection with a Hough circle, to skip the manual drag.

**FIELD TEST (3 min):** photograph beach sand spread thinly on white paper beside a coin, then drag across the coin. Pass if d50 matches the grain-size card class (fine / medium / coarse sand).

---

## 3. The top five upgrades for the whole group, ranked by usefulness gain

1. **Photo-first, mode-inferred answer in plain language with an expert layer** (identify/vision; server prompt plus rendering). Fixes the Mineral-mode bug and the "useless-sounding" answer. Cost about +$0.003 per call.
2. **Guided multi-photo (overview, wet close-up, backlit, broken face) in one call**, with the loupe's full-resolution macro as one of the photos. About $0.025 per identification all-in on the existing metered server.
3. **Closed test loop with no-tool beach tests** (wet, backlight, key or knife scratch, heft, float, compass magnetism), answers fed back to the model, plus a deterministic offline key over a **real beach candidate list** that includes man-made items.
4. **Phone-compass / native magnetometer magnetism test** (identify plus meteorite). On-device, free, settles magnetite, iron slag and most meteorites.
5. **Transport-aware geologic context**: snap offshore fixes to land, sample nearby inland and up-coast units, and stop telling the model to weight beach clasts by the polygon underfoot.

Must-fix untrue text, separate from the ranking: the meteorite density claims (§2.3).

Cost and free-ness check:
- Everything above uses the existing metered `/api/vision` (Claude Sonnet) or runs on the phone. There are no per-user keys, no ads and no purchases.
- At 250 identifications per install per month and about $0.025 each, the worst case per heavy user is about $6 a month. Typical users will make a few identifications.
- Raise the global `calls_per_day` default (300) before any publicity, or new users will be refused.

---

## R. Research notes (sources)

**R1 — consumer apps.**
- Rock Identifier: Stone ID (Next Vision): freemium, about $39.99/yr, ads plus a watermark when free. https://apps.apple.com/us/app/id1546796934 [V]
- RockPic: $4.99/wk – $29.99/yr. https://apps.apple.com/us/app/-/id6743698832 [V]
- Complaints: a dark igneous rock returned as "quartz"; petrified wood and amethyst both called "jasper"; quartz called "diamond"; different answers on retry; glass and slag fool them.
  - https://justuseapp.com/en/app/6469999508/rock-id-stone-identifier/reviews
  - https://www.complaintsboard.com/rock-identifier-b149039
  - https://www.lilachbullock.com/best-rock-identifier-app/ [V]
- Rockd (Macrostrat): free; shows the map unit, columns and Mindat-linked minerals; no photo identification. https://apps.apple.com/us/app/rockd/id1153056624 [V]
- StraboSpot/StraboField: offline field data logging, IGSN support (2025). https://apps.apple.com/us/app/strabofield/id1555903455 [V]
- I could not verify listings for "Rocki", "Mindat Mobile" or "StrataSpot".

**R2 — accuracy.**
- GPT-4o on salt crystals ≈ 57% (chance 8%). https://arxiv.org/abs/2412.10587 [V]
- GeoMMBench, CVPR 2026: experts 86.5%, ahead of all models. https://openaccess.thecvf.com/content/CVPR2026/papers/Xiao_GeoMMBench_and_GeoMMAgent_Toward_Expert-Level_Multimodal_Intelligence_in_Geoscience_and_CVPR_2026_paper.pdf [partly V]
- Large multimodal models agree weakly with humans on rock-specific textures. https://pmc.ncbi.nlm.nih.gov/articles/PMC12178973 [V]
- Photo + Mohs hardness: 90.6% top-1, 99.6% top-5 on 36 minerals. https://www.mdpi.com/2075-163x/11/5/506 [V]
- Rock CNNs: 63% on open web photos versus 88–99% on curated sets with few classes.
  - https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8478565/
  - https://www.frontiersin.org/articles/10.3389/feart.2022.1079447/full [V]
- Abstaining when unsure raises accuracy (Mars rover classifier, 90.3%). https://arxiv.org/pdf/2102.05011 [V]
- Field photos need segmentation help. https://meetingorganizer.copernicus.org/EGU21/EGU21-11144.html [V]

**R3 — multiple views and wetting.**
- Fusing several views helps when training data is scarce. https://arxiv.org/pdf/2302.08062v1 [V]
- Wetting and backlighting are the standard agate techniques.
  - https://www.michigan.gov/egle/newsroom/mi-environment/2024/07/01/egle-staffer-offers-tips-for-finding-lake-superior-agates
  - https://www.minnesotamonthly.com/travel-recreation/how-to-start-agate-hunting-on-the-north-shore/ [V]
- I found no controlled study of multi-photo hand-specimen ID by language models. This is a design inference.

**R4 — map context and beach provenance.**
- Macrostrat `/api/v2/geologic_units/map` returns several map scales, and `lith` is sometimes empty; an offshore point returned "Water" [V].
- Beach gravel provenance comes from glacial drift, rivers and drift along the coast, not the bedrock underfoot.
  - https://geoguide.scottishgeologytrust.org/page/2349.pdf
  - https://icce-ojs-tamu.tdl.org/icce/article/download/2449/2114/10651
  - https://eprints.utas.edu.au/13897/4/1987_Davies_Sources.pdf [V]

**R5 — beach specifics.**
- Sea glass vs agate: bubbles, crisp edges, frosting, C-marks (unreliable on their own).
  - https://www.beachcombingmagazine.com/blogs/news/genuine-vs-fake
  - https://seaglassassociation.org/genuine-vs-artificial/ [V]
- Leland blue slag. https://www.fishtownmi.org/2024/04/leland-blue-and-the-iron-works-history/ [V]
- Yooperlites (sodalite syenite) glow orange under filtered 365 nm UV. https://www.michigan.gov/egle/newsroom/mi-environment/2023/06/05/egle-rockhound-offers-tips-to-find-elusive-glowing-yooperlites [V]

**R6 — phone sensors.**
- Phone magnetometer resolution ≈ ±150 nT. https://doaj.org/article/f68397fa7d8e4bb585eee244a49a5c68 [V]
- Magnetite pebble signal: §2.1 upgrade 5 [CALC].
- No published phone method for measuring magnetic susceptibility was found. A KT-10 susceptibility meter costs about £2,200. https://www.axialsupplies.com/product/kt-10-magnetic-susceptibility-meter/ [V]

**R7 — spectroscopy.**
- GoSpectro: 400–750 nm, about 10 nm resolution. https://www.axiomoptics.com/products/gospectro [V]
- Shortwave infrared (1,300–2,500 nm) is needed for clays, micas and carbonates. https://www.mdpi.com/2075-163X/14/11/1098 [V]
- Handheld XRF: $14K–40K new. https://ims.evidentscientific.com/en/insights/which-xrf-analyzer-is-right-for-me [V]

**R8 — UV.**
- 365 nm torches cost $15–30; a ZWB2 filter helps; fluorescence can be photographed on a phone with long exposures. https://petapixel.com/2023/07/09/how-to-capture-ultraviolet-induced-fluorescence-uvif-photos/ [V]
- The phone flash is not UV, so the app should say "needs a 365 nm torch", not offer a phone-only UV test.

**R9 — what professionals carry.**
- Hand lens (10×/20×), streak plate, magnet, 10% HCl, grain-size card, knife or steel point, compass, notebook [BK].
- Digital: StraboSpot, FieldMove Clino, Rockd, QField [V].
- Instruments: KT-10 [V]; handheld XRF in exploration [V].

**R10 — meteorites.**
- WUSTL: concretions and slag are the most common meteorwrongs; use a cheap magnet; about 95% of meteorites attract one; fusion crust is 1–2 mm thick; density "not particularly useful"; AI photo apps "nearly always wrong". https://sites.wustl.edu/meteoritesite/items/some-meteorite-realities/ [V]
- ASU 5-question quiz; streak colours. https://meteorites.asu.edu/meteorites/meteorite-id [V]
- TCU Monnig Museum testing page. https://monnigmuseum.tcu.edu/meteorite-testing/ [V]
