# R1: the identify group, rebuilt (25 Nov 2026)

Scope: loupe, meteorite, rockchem, optics (now including gemstones), spectro, assay, lab. The lead owns identify/ and vision.js; I did not edit either.

Everything is in the working copy `C:\Users\Sephirot\DrNorrieWork\site` (git). There is one commit per tool. Nothing was deployed, nothing went over ssh, no API keys were used, and no shared file was edited.

| Tool | Commit(s) | Answer when the page opens | check.js |
|---|---|---|---|
| loupe | a3d3d2b | The rock mapped here, its typical grain size, and whether a phone can see the grains | all pass |
| meteorite | 05fd13b, ef3313d | Recorded meteorites near you: radar, nearest one, expected fall rate | all pass |
| rockchem | ea5f63d | Real USGS rock analyses near you, named on the TAS diagram | 62/62 |
| optics | 6bd3821 | The rock mapped here and its thin-section minerals in computed interference colours, plus gemstone ID | 47/47 |
| spectro | a4ce2ef, 115d89a | DAYLIGHT, NOW: the sun's position and whether sunlight calibration works right now | 20/20 |
| assay | 790c355 | A judged QA/QC batch: a worked example until the person imports their own | 40/40 |
| lab | 36d478c, 115d89a | Kitchen-scale density test, with what the rock mapped here should weigh | 33/33 |

I re-ran all seven check.js files together at the end; all pass. Every inline script passes `node --check`. Each page was rendered at 375 px with no horizontal page scroll; optics' tab strip scrolls sideways by design.

## Changes the lead needs to make (shared files and identify)

1. **sw.js precache.** Add:
   - `/optics/data.js`, `/optics/engine.js`
   - `/spectro/sun.js`, `/spectro/speclib.js`
   - `/lab/labcore.js`
   - `/rockchem/chem.js`, `/assay/qc.js`
   - `/meteorite/landings.json`, `/meteorite/met.js`, `/meteorite/metcalc.js`
   - `/loupe/loupe.js`, `/loupe/lpcalc.js`, `/loupe/stack.worker.js`

   Until then, each is cached only after the first online visit, by the existing cache-first rule.
2. **identify: read the density sent from lab.**
   - Lab writes `localStorage['norrie.testresult']` = `{test:'density', value, u95, unit:'g/cm3', n, when, src:'/lab/', top:[{name,p,lo,hi}]}` and opens `/identify/?test=density`.
   - identify should use it if it is under 6 hours old: weight candidates by density, send it as an answer, then clear the key.
3. **identify: read the close-up sent from loupe.**
   - Loupe writes `sessionStorage['norrie.handoff.identify']` = `{v:1, from:'loupe', at, images:[{b64,media,w,h,label}], answers:[{test,result}]}`.
   - identify should load the images and answers, remove the key, then run.
   - The loupe button stays hidden (`HANDOFF=false` in loupe/loupe.js) until identify reads it.
4. **loupe → lab hand-off does not match yet.**
   - Lab's point counter looks for `localStorage['norrie.loupe.last']`, a JPEG data URL under about 1.5 MB. Loupe does not write it yet.
   - Fix: have loupe also save its last stacked image under that key. This is a one-line change inside loupe; I did not make it, because the two forks finished separately.
5. **Server, meteorite mode.** The `met` prompt should ask the model to rate slag, magnetite/hematite, concretion and industrial iron explicitly (audit §2.3, upgrade 3).
6. **det.json merge.**
   - Gem constants for merging into `site/_data/det.json` are in `site/optics/data.js`:
     - `GEM`: 61 entries. Fields: RI range, birefringence, SG range, dispersion, polariscope reaction, colours. Sources: GIA Gem Reference Guide (1995); Read, *Gemmology*, 3rd ed. (2005).
     - `MIN`: 71 rock-forming minerals. Fields: n range, δ range, optic character, sign, 2V, colour, extinction. Sources: Nesse 2013; Deer, Howie & Zussman 2013.
   - Lab's 45-entry density table is in `site/lab/labcore.js`. Sources: Telford et al. 1990, Table 6.1; Handbook of Mineralogy.
7. **Server proposal, not deployed:** `site/_server/meteorite_landings_build.py`, stdlib only. It rebuilds `meteorite/landings.json`.
   - NASA's Socrata API (gh4g-9sfh) now returns 404.
   - The CKAN file has no CORS header, so a browser cannot read it directly.

Line endings: two Python patch scripts had turned lab and spectro into CRLF files. Commit 115d89a put them back to LF. All seven tools are LF.

---

## loupe (commits a3d3d2b; score 2 → target 6)

Files: `index.html`, `loupe.js`, `lpcalc.js`, `stack.worker.js`, `check.js`.

### What changed
- **Full-resolution stills.**
  - TAKE CLOSE-UPS uses `input capture=environment multiple`, which opens the phone's own camera in macro mode; the gallery also works.
  - Live camera asks getUserMedia for up to 3840×2160 and uses `ImageCapture.takePhoto` where the browser supports it. It runs an automatic focus sweep where `focusDistance` exists.
  - Frames are worked at up to 2400 px on the long edge, at most 6 frames.
- **Focus stacking in a Web Worker** (`stack.worker.js`).
  - Frames are aligned coarse to fine: 1/8 → 1/4 → 1/2 → full size, translation only.
  - Sharpness is the Laplacian summed over an integral image.
  - The result shows the frame count, the sharp area, and the hand-shake corrected in pixels.
- **Guided steps:** Coin, Close-ups, Stack, Measure, with beeps on capture and when the stack is done.
- **Measurement.**
  - Scale comes from tapping across a coin (`NGRAIN.SCALES`), with the tap error shown.
  - Grain median with a 95% range (log-normal, √(π/2)·σ/√n), sorting and Wentworth class.
  - Includes the correction for a sawn face and states the smallest grain that can be measured.
- **Colour groups.** "Phase" is renamed "colour group", with the statement that colour groups are not minerals.
- **Answer on open: WHAT TO LOOK FOR HERE.**
  - The Macrostrat map unit at the position, rounded to 0.01°, cached for 20 cells.
  - The typical grain size of that rock and a verdict: "a phone can see its grains", "coarser grains only" or "too fine for a phone loupe".
  - A log-scale grain-size gauge showing what the eye, the main camera, macro mode, a clip-on lens and "this photograph" can each resolve.
- **READ THE CLOSE-UP** sends the stacked image, plus an optional overview, to `NVISION.askMany` with the grain size and the map rock as answers.
- Results go to `NMARK.set`. The image can be saved with its scale bar, and the numbers copied.

### Sources
- Macrostrat, https://macrostrat.org/api/v2/geologic_units/map. CORS `*` checked; CC-BY 4.0.
- Wentworth 1922; Folk & Ward 1957; Hecht, *Optics* (Airy disc); Kendall & Stuart (efficiency of the median); the method in `grain.js`.

### Checks run
`node loupe/check.js`: all pass.
- Eye resolution: 1′ at 250 mm = 0.0727 mm. Airy radius at f/1.8 = 1.208 µm.
- Field of view 138.5 mm and 34.3 µm per pixel. Smallest grain 3.909 px.
- Phone figures 0.134 mm and 0.054 mm.
- Median confidence-interval worked example: 0.306–0.401 mm.
- Wentworth class edges, and classifying a rock from the map text.
- The worker, run in node on synthetic frames, recovers shakes of (7, −5) and (−19, 23) pixels through defocus, and picks the sharp half 100% of the time.

In the browser at 375 px:
- Two synthetic frames shifted by 15/−9 stacked in 1.7 s and reported 17 px of shake corrected.
- The coin scale and the measurement worked.
- Yosemite gives "Sentinel Granodiorite, 1–10 mm, A PHONE CAN SEE ITS GRAINS".
- No horizontal overflow.

### Unverified
- The real-phone capture paths: iOS multiple capture, ImageCapture, the focus sweep.
- `askMany` against the live server.
- Memory use with 6 frames at 2400 px on a low-end phone.
- The typical-phone resolution figures are calculations; their assumptions are shown on screen.

### Shared-file change needed
- The identify hand-off and the loupe → lab key: items 3 and 4 above.
- sw.js precache: item 1 above.

### 5-minute founder field test
1. Open /loupe/ outdoors with location on. **Pass:** before any tap, the card names the mapped rock, a grain-size range in mm and a verdict word.
2. Put a coin beside granite or coarse sand. Press TAKE CLOSE-UPS in macro mode and take 3 shots, refocusing each time, then press STACK. **Pass:** it finishes in under 10 s and shows a sharp area and a shake figure.
3. Tap across the coin, then choose the coin. **Pass:** a scale bar appears, and "this camera" shows about 0.05–0.15 mm.
4. Press MEASURE. **Pass:** d50 is within ±25% of a ruler or grain-size card, and a 95% range is shown.
5. Press READ THE CLOSE-UP. **Pass:** it returns a rock name that mentions the grains it saw, for example quartz or feldspar.

---

## meteorite (commits 05fd13b, ef3313d; score 6 → target 8)

Files: `index.html`, `met.js`, `metcalc.js`, `landings.json`, `check.js`; plus `_server/meteorite_landings_build.py`.

### What changed
- **Untrue statements removed** (audit §2.3, plus others found on review).
  - These are gone:
    - "every meteorite class is heavier than rock";
    - "light rules out every class";
    - "density will separate carbonaceous chondrites";
    - "density settles most arguments";
    - "no meteorite class is this light".
  - The page now says: ordinary chondrites 3.2–3.7, irons 7.5–8, and a few rare carbonaceous ones are lighter (2.1–2.4). The key accepts "light for its size" for carbonaceous chondrites.
  - "No bubbles, ever" now reads "very few stony meteorites have holes" (WUSTL).
  - Magnet advice: use a cheap fridge magnet, never neodymium; about 95% of meteorites attract one (WUSTL).
  - "86% of falls" now reads "about three in four observed falls". This is computed from the shipped data: 77% of recorded falls are ordinary chondrites.
  - The age of chondrules is now about 4.56 Ga. The Widmanstätten cooling-rate claim is corrected.
  - Pallasites are now "0.2% of the record".
  - Nickel content now reads "at least about 5%", with the warning that stainless steel also tests positive.
  - The unsourced "1 in 1,000" is replaced by the University of Minnesota's verified statement.
  - A display bug that printed a literal `…` is fixed.
- **Answer on open: NEAR YOU, ON RECORD.**
  - A radar of recorded meteorites within 1,000 km on a log-distance scale: falls are gold diamonds, finds are grey dots.
  - A big number for the distance to the nearest recorded meteorite, with a verdict word.
  - Tiles: how many within 100 km; the nearest fall someone saw; expected falls over 10 g within 10 km, "1 per 14–90 yr" (from 36–222 falls per million km² per year).
  - The five nearest meteorites, each linked to its Meteoritical Bulletin entry, and a "check a place" box.
  - All of this is computed on the phone; the position is not sent anywhere. The result is cached (8 kB cap).
- **Data.**
  - NASA Meteorite Landings is shipped as `landings.json`: 561 kB, 167 kB gzipped. It holds 10,087 records outside Antarctica, plus 75 one-degree cells for Antarctica; 32,186 records in all.
  - The page says plainly that this is a snapshot of records up to 2013.
- **Phone-compass magnet test** (`NVISION.magnetTest`).
  - Three passes, with beeps, a ring gauge and the median swing.
  - MAGNETIC needs at least 2 of 3 passes over 6°. Otherwise the verdict is UNCERTAIN or NOT STRONGLY MAGNETIC.
  - The detection limit is stated in numbers, and the result feeds the key.
- **Density.**
  - Dry weight plus three readings under water, with scale step and water temperature.
  - Result ρ ± 2u (GUM uncertainty, Kell water density).
  - Shown on a band chart of meteorites and look-alikes (Britt & Consolmagno 2003). The result feeds the key.
- **Three photographs:** outside, a fresh face, and wet. They are sent through `NVISION.askMany(imgs,'met',{userMode:true,answers})` with the key, magnet and density results.
- **The test that settles it, and who can examine a stone.**
  - The DMG nickel spot test, with its caveats.
  - Services checked on 25 Nov 2026: PSU Cascadia (photos by email), University of Minnesota (photos), University of Alberta (classification about US$300–350), Field Museum ID days.
  - The page also says that ASU stopped in 2010 and that TCU does not identify from photos.
- Results go to `NMARK.set`.

### Sources
- WUSTL meteorite realities: https://sites.wustl.edu/meteoritesite/items/some-meteorite-realities/
- University of Minnesota: https://cse.umn.edu/esci/rock-mineral-fossil-and-meteorite-id
- PSU Cascadia: https://meteorites.pdx.edu/possible-met.htm
- University of Alberta: https://www.ualberta.ca/en/science/meteorites/index.html
- Field Museum: https://meteorites.fieldmuseum.org/outreach/public-meteorite-id-requests
- ASU: https://meteorites.asu.edu/faq/faq-sample-identification
- TCU Monnig: https://monnigmuseum.tcu.edu/meteorite-testing/
- NASA Meteorite Landings: https://data.nasa.gov/dataset/meteorite-landings
- Meteoritical Bulletin: https://www.lpi.usra.edu/meteor/
- Fall rate: Bland et al. 1996 (MNRAS 283:551); Drouard et al. 2019.
- Britt & Consolmagno 2003; Kell 1975; Hunt et al. 1995 (magnetite susceptibility).

### Checks run
`node meteorite/check.js`: all pass.
- Haversine distance BNA–LAX = 2886.45 km. Aviation Formulary LAX–JFK course: 0.623585 rad, 66°.
- Kell water density at 20 °C and 4 °C.
- Archimedes density: steel ball 7.85, quartz 2.65, with GUM uncertainties.
- The audit's dipole case: 6.25 µT at 1 cm and 0.78 µT at 2 cm, a 1/r³ ratio of 8. Basalt gives less than 0.15 µT.
- A 6° compass swing = 2.63 µT. Binomial false-alarm tails.
- Expected falls within 10 km: 0.0113–0.0697 per year.
- The "three in four" ordinary-chondrite share, computed from the shipped data.

`node --check` passes on every script. At 375 px there is no overflow, and the density result feeds the key.

### Unverified
- Whether the Meteoritical Bulletin `metbull.php?code=<NASA id>` links resolve. Their site blocks curl behind a Cloudflare check.
- `askMany` and the compass on a real phone.
- The Field Museum ID-day dates.
- The band edges from Britt & Consolmagno are approximate.

### Shared-file change needed
- sw.js precache: item 1 above.
- Server prompt: item 5 above.

### 5-minute founder field test
1. Open /meteorite/ with location on. **Pass:** within 3 s, with no taps, a radar, a distance in km and the nearest meteorite's name appear. Near Los Angeles this should be Littlerock, 57 km NE.
2. Run the magnet card three times with a magnetite or black-sand pebble swept over the top edge of the phone. **Pass:** MAGNETIC, median swing at least 6°. With a quartz pebble, **pass:** NOT STRONGLY MAGNETIC.
3. Density: enter 30 g dry, then 11.3, 11.4 and 11.3 g under water. **Pass:** 2.64 ± 0.02 g/cm³, and "No meteorite class has this density".
4. Search the page for "every meteorite". **Pass:** not found.
5. Run the key with streak black-grey, magnet holds, on slag or a black pebble. **Pass:** the result is a look-alike (magnetite or slag), with a reason.

---

## rockchem (commit ea5f63d; score 6 for professionals, and now useful in the field)

Files: `index.html`, `chem.js`, `check.js`.

### What changed
- **Answer on open: real analyses near you.**
  - The page takes `NMARK.pos()`, rounds it to 0.01°, and pulls USGS National Geochemical Database rock analyses within about 13 km. If fewer than 5 are found, it widens to about 50 km.
  - Each igneous analysis is named on the TAS diagram.
  - The card shows the nearest analysed rock as a big name, with its distance and direction, a "mostly X" verdict, and tiles for analyses nearby, silica range and the Macrostrat unit.
  - Below that: a TAS plot of the nearby samples and a list; tapping a sample loads it into the calculator.
  - There is a "check a place" box. Results are cached on the phone: 12 places, 60 KB each, 30 days.
  - Outside the US the page says what was searched and links GEOROC and EarthChem.
  - Tested at 44.10, −121.70 (Oregon Cascades): 279 USGS samples, 14 igneous analyses, and the nearest is a basalt 707 m east.
- **Defects fixed.**
  - The TAS field corners did not match Le Bas et al. 1986: the 45/9.4 corner was missing, and the trachyte top, phonolite and foidite fields were wrong. They now follow the GCDkit 6.1 coordinates.
  - The chondrite values were labelled "Sun and McDonough" but are McDonough & Sun 1995 (CI). The label is corrected, and Boynton 1984 is offered as well.
  - The page took one sample only and drew on a canvas. It now takes many samples and draws in SVG.
- **New.**
  - Le Bas 1986 sub-names, and the Le Bas 2000 high-Mg names (picrite, komatiite, boninite).
  - Irvine & Baragar's alkaline line and AFM divider.
  - **How sure the name is:** the analysis is varied 4,000 times within the lab's precision and re-named each time, e.g. "Basalt in 100 of 100".
  - A four-part trust check: total, volatiles, alteration, name certainty.
  - CIPW norm and Mg#.
  - Immobile-element diagrams: Pearce 1996 Zr/Ti vs Nb/Y, and Pearce 2008 Th/Yb vs Nb/Yb.
  - Rare-earth slopes with the Eu and Ce anomalies, and an alteration plot.
  - CSV, TSV or spreadsheet paste with several samples.
  - Results go to `NMARK.set`.

### Sources
- USGS NGDB rock: https://mrdata.usgs.gov/ngdb/rock/. It answers from a browser; checked.
- Macrostrat.
- GCDkit 6.1 coordinates: https://github.com/geonet-myanmar/GCDkit
- NORM4 worked example: doi:10.5281/zenodo.5818037
- BHVO-2 certificate: https://muse.union.edu/hollochk/files/2021/07/usgs-bhvo2.pdf
- Le Bas et al. 1986; McDonough & Sun 1995; Pearce 1996, 2008; Irvine & Baragar 1971.

### Checks run
`node rockchem/check.js`: 62/62 pass.
- The BHVO-2 certificate comes out as a subalkaline tholeiitic basalt.
- The CIPW norm matches Hollocher's NORM4 example within 0.03 wt%.
- Mass balance holds on every branch of the norm.
- N-MORB, E-MORB and OIB fall inside the Pearce 2008 array.
- A 10-row CSV gives 10 samples, and "<5" is left out rather than read as 5.

### Unverified
- The Le Bas 2000 high-Mg thresholds.
- The volatile caution (above 2% H₂O⁺ or 0.5% CO₂).
- The "fresh rock AI 20–60" range.

All three come from background knowledge and were not re-read. The Pearce 2008 array uses GCDkit's straight-line version.

### Server or shared change
- sw.js precache: item 1 above.
- No server module is needed. EarthChem's old REST service is down and the GEOROC API needs a key, so both are linked rather than queried.

### 5-minute founder field test
1. Open /rockchem/ with location on, or type 44.10, −121.70 into "Check a place". **Pass:** a rock name with a distance within about 10 s, more than 5 analyses listed, and points on TAS.
2. Press NAME IT on the default analysis. **Pass:** "Basalt (subalkaline)", Basalt 100%, AFM tholeiitic, and the CIPW tab shows Q ≈ 1.7 and Hy ≈ 18.
3. Tap "Ten-sample example". **Pass:** 10 points on TAS and AFM.
4. Tap a nearby sample. **Pass:** it loads and is named.

---

## spectro (commits a4ce2ef, 115d89a; score 3 → target 6–7)

Files: `index.html`, `sun.js`, `speclib.js`, `check.js`.

### What changed
- **Answer on open: DAYLIGHT, NOW.**
  - Sun elevation and bearing, computed on the phone from `NMARK.pos()`.
  - Today's sun curve with a "now" marker.
  - Verdict in colour: READY FOR SUNLIGHT CALIBRATION / LOW SUN · STILL WORKS / TWILIGHT · USE A LAMP / SUN DOWN · USE A FLUORESCENT LAMP.
  - When good light (sun 10° up) starts or ends, a "check a place" box, and a diagram of the calibration lines.
  - At night the rig switches to lamp calibration by itself.
- **Sunlight calibration** on the dark lines in sunlight. Air wavelengths in nm:
  - C 656.281
  - D 589.29 (the 589.592/588.995 pair seen as one)
  - E 527.039
  - b 517.45 (516.73–518.36 seen as one)
  - F 486.134
  - G 430.78
  - the atmosphere's oxygen B line 686.719
- **Mercury calibration kept:** 404.656, 435.833, 546.074, the 576.96/579.07 pair seen as one, and an approximate 611.6 phosphor line.
- **How calibration works.**
  - Tap a line and the app snaps to the nearest dip or peak at sub-pixel precision.
  - After two lines it predicts the rest, locks the ones that stand clear of the noise, and throws out a single bad lock.
  - Fit: weighted least squares, a straight line for 2–3 lines, quadratic for 4 or more. A table shows each line's residual and the RMS.
  - With a lamp, "Find the lines for me" locks 436 and 546 nm by their colour.
  - The calibration is kept for 30 days.
- **Measuring.**
  - The light alone and the light through the stone are each averaged over 30 frames, keeping the noise of every pixel.
  - A band is reported only if A ≥ 0.03 and at least 3σ above the noise.
  - Each band is given as position ± (calibration RMS combined with half a pixel), and its strength in σ.
  - Over-exposure is flagged. Manual white balance and exposure are requested where the camera allows.
- **Matching.**
  - The library is `spectra.js` (unchanged) plus `speclib.js`: didymium glass (585/573/529/513/473 nm) and the apatite rare-earth lines (580/584/525 nm).
  - It writes `NSPEC.record` so identify sees the result, and `NMARK.set`.
  - A cobalt match adds a note that this is the common blue of sea glass.
- **Reflectance mode for opaque stones**, with white paper as the reference.
  - The iron band is found from the second derivative of the curve.
  - It is classed as hematite-type (521–565 nm) or goethite-type (479–499 nm), after Scheinost et al. 1998.
- CSV export with the calibration included, tones at each step, and limits stated in numbers.

### Sources
- Fraunhofer lines: https://en.wikipedia.org/wiki/Fraunhofer_lines (checked).
- NIST mercury lines: https://physics.nist.gov/PhysRefData/Handbook/Tables/mercurytable2.htm (checked).
- NOAA solar calculator, https://gml.noaa.gov/grad/solcalc/calcdetails.html, after Meeus, *Astronomical Algorithms* (1998).
- Scheinost et al. 1998, *Clays Clay Miner.* 46:528. Checked at abstract level only.
- USGS Spectral Library v7: https://crustal.usgs.gov/speclab/, doi:10.5066/F7RR1WDJ.
- Anderson & Payne, *The Spectroscope and Gemmology* (1998).

### Checks run
`node spectro/check.js`: 20/20 pass.
- Meeus Example 25.a: declination −7.78507° and mean anomaly 278.99397°, exact.
- Meeus Example 28.b: equation of time 13.711 min against 13.710.
- Noon geometry exact, azimuth 180.00°. Solstice declination 23.438°.
- Los Angeles sunrise on 25 Nov 2026: 06:35.1 PST. This compares with a value extrapolated from a published 2026 table, not a published figure.
- The least-squares fit recovers an exact quadratic. Sub-pixel snap 10.3 exact. Beer–Lambert gives A = 1.
- The iron-band finder: a constructed 535 nm band reads 536, and a 485 nm band reads 485.
- A didymium pattern matches didymium first.

At 375 px there is no overflow and no script errors.

### Unverified
- The apatite and didymium line positions, and the cobalt sea-glass wording, are background knowledge.
- The hematite/goethite call has not been tried on real stones. Phone colour processing adds error.
- Nothing has been tried on a real phone. The snap window and the automatic lamp lock are untested there.

### Shared-file change needed
- sw.js precache: item 1 above.

### 5-minute founder field test
1. Outdoors in daylight, open /spectro/. **Pass:** the elevation is within about 1° of NOAA or timeanddate for the spot, and the verdict is a green READY.
2. Put 1000 lines/mm grating film over the back camera. Aim at white paper in sunlight, never at the sun. Choose Sunlight, tap the D and F dips and name them. **Pass:** at least one more line (C or b) locks by itself, and the RMS is 2 nm or less.
3. Record the light alone, then through a cobalt-blue bottle or blue sea glass. **Pass:** bands near 540/585/635 nm (±8 nm), and the top match is cobalt glass.
4. At night, **pass:** the card says SUN DOWN. Under a fluorescent tube press "Find the lines for me". **Pass:** the green line at 546 ± 3 nm.
5. Opaque mode on red jasper or brick. **Pass:** HEMATITE-TYPE, with a band at 521–565 nm.

---

## assay (commit 790c355; score 6 for exploration QA/QC)

Files: `index.html`, `qc.js`, `check.js`.

### What changed
- **Answer on open: a batch already judged.**
  - Until the person imports their own, this is a worked example, labelled on screen "illustrative numbers, not real assays". After an import it shows their last batch.
  - Verdict word, a "controls in limits" ring, tiles for standards, blanks and duplicates, and the reasons.
- **Control charts for each certified standard**, kept on the phone: up to 400 results per standard and 15 standards, 250 KB cap. Batches import as a CSV of id, type, value and reference.
- **Defects fixed.**
  - Carry-over was tested with a fixed "previous sample above 10". It is now measured against the blank's fail limit, with the percentage carried over shown.
  - "Four on one side = bias" is replaced by the Westgard rules (1-2s, 1-3s, 2-2s, R-4s, 4-1s, 10-x), plus a t-test of the mean against the certificate.
- **New.**
  - Thompson–Howarth precision, with a simulated set whose answer is known.
  - Handheld XRF against the laboratory by EPA Method 6200: r ≥ 0.7 for screening, r ≥ 0.9 possibly definitive; log scale beyond a tenfold range.
  - A batch planner that shows the smallest bias the batch can detect.
  - Troy ounces per tonne.
  - Contained metal is valued only at a price the person types. There is no free, key-less live price, and the page says so.
  - Results go to `NMARK.set`.

### Sources
- Westgard et al. 1981, *Clin. Chem.* 27:493.
- Stanley & Lawie 2007.
- Thompson & Howarth 1976, with the procedure from Matysek et al. 1984: https://cmscontent.nrs.gov.bc.ca/geoscience/publicationcatalogue/Paper/BCGS_P1984-01-35_Matysek.pdf
- EPA Method 6200: https://www.epa.gov/sites/production/files/2015-12/documents/6200.pdf
- Helsel 2012 (values below detection).

### Checks run
`node assay/check.js`: 40/40 pass.
- 1 troy oz per short ton = 34.2857 g/t; per long ton = 30.6122 g/t.
- Student t against the tables.
- Anscombe set I: slope 0.500, r² 0.667.
- Every Westgard rule fires on its own test sequence.
- The 0.071 blank after the 24.5 g/t sample is flagged as carry-over (0.29%).
- The Thompson–Howarth constant 1.048, and the method recovers the simulated precision.

### Unverified
- The 20/10/5% duplicate targets, shown on screen as rules of thumb.
- The default XRF pairs are illustrative and labelled so.

### Shared-file change needed
- sw.js precache: item 1 above.

### 5-minute founder field test
1. Open /assay/. **Pass:** "INVESTIGATE BEFORE USE", with "2 blanks failed right after high-grade material: carry-over" and "CRM-A: 1-2s warning".
2. In Grade units, enter 1 troy oz per short ton. **Pass:** 34.2857 g/t.
3. Open Blanks. **Pass:** 0.071 is marked as carry-over, 0.29%.
4. Open One standard. **Pass:** insert 5 is flagged 1-2s, with bias +1.99%.
5. Import a 4-row CSV containing a standard. **Pass:** the verdict changes, and the chart still holds that result after a reload.

---

## lab (commits 36d478c, 115d89a; score 6 → target 8)

Files: `index.html`, `labcore.js`, `check.js`.

### What changed
- **Answer on open: WEIGH A STONE · KITCHEN SCALE**, in the `#rocktest` style.
  - Macrostrat at the position rounded to 0.01°, cached for 40 cells.
  - It says what density the rock mapped there should have. On loose sediment, it says the stones came from elsewhere.
- **Four guided steps:** dry weight; cup of water zeroed; stone hanging in the water; verdict.
  - Repeat readings are entered as chips. Scale step and water temperature are inputs.
  - Density = dry ÷ gain × (ρ_water − ρ_air) + ρ_air, with water density from Kell 1975 and the air-buoyancy correction used by density kits.
  - Uncertainty by GUM: s/√n combined with step/√12, carried through the division; a 95% range from Student's t.
  - A single reading is flagged as covering only the scale step.
  - Shown as a big number ± 95%, on a density ladder from water (1) to gold (19.3), with a verdict word in colour.
- **Ranked "what it could be"** over 45 rocks, minerals, meteorites and man-made materials.
  - Each range is treated as uniform and convolved with the measurement; every entry starts equal.
  - The screen says these are not the odds of what is on a given beach.
  - The wording does not claim that every meteorite is denser than rock.
- **USE IN IDENTIFY** writes `norrie.testresult` (item 2 above). Results also go to `NMARK.set` and the notebook.
- **Camera stain reader.**
  - Photograph the stained surface, then tap the white card, the stained spot and an unstained part.
  - Colour is corrected against the card. The reading is calcite / ferroan calcite / ferroan dolomite / unstained (after Dickson 1966), with the change from the unstained rock.
  - It refuses to read if the card is over-exposed. Limits are stated.
- **Point counter:** an optional grid, and "Use the last loupe picture" (needs item 4 above).
- **Fixes.**
  - `mark.js` was missing, so position and the journal never worked on this page.
  - Tabs collapsed on narrow screens.
  - The old three-weighing tool is renamed "Porosity".
  - The QAPF names are completed.
  - The maths is moved into `labcore.js`, which `check.js` tests.

### Sources
- Kell 1975, *J. Chem. Eng. Data* 20:97; Tanaka et al. 2001, *Metrologia* 38:301; JCGM 100:2008 (GUM).
- Van der Plas & Tobi 1965, *Am. J. Sci.* 263:87; Folk & Ward 1957, *J. Sed. Petrol.* 27:3; Streckeisen 1976; Dickson 1966, *J. Sed. Petrol.* 36:491.
- Telford, Geldart & Sheriff 1990, Table 6.1; Handbook of Mineralogy, https://www.handbookofmineralogy.org/; Britt & Consolmagno 2003; Macrostrat.

### Checks run
`node lab/check.js`: 33/33 pass.
- Kell against the Tanaka table at 0–40 °C, within 0.01 kg/m³.
- Density formula exact (2.650000). The air correction is about 0.002 g/cm³.
- A three-repeat example by hand: 2.64325, u = 0.01099, ±0.0473 at 95% (t = 4.303).
- Ranking: 2.65 gives quartz, 5.15 magnetite, 7.8 iron.
- Φ(1.96) = 0.975002.
- Van der Plas & Tobi: 2.5% at 50% of 400 points; 1.789% at 20% of 500.
- Folk & Ward on a normal curve: 2.000 / 0.498 / 0.000 / 0.9998.
- QAPF: monzogranite, quartz diorite and syenite.
- CIELAB for white and red.
- Stain hue cases.

At 375 px there is no overflow and no script errors.

### Unverified
- The density ranges come from recall of Telford Table 6.1 and the Handbook of Mineralogy, not re-fetched; entries marked `bk` are general reference values.
- The stain hue boundaries were set by the app and have not been tried on real stained slides.
- Not tried on a real phone.

### Shared or lead change needed
- Items 1, 2 and 4 above.

### 5-minute founder field test (at home)
1. Open /lab/. **Pass:** within about 5 s, before any typing, the card names the rock mapped near him, or says there is none.
2. On a 0.1 g kitchen scale, weigh a quartz pebble of 30 g or more three times (ADD each). Zero a cup of water, hang the pebble in it by a thread three times (ADD each). **Pass:** 2.60–2.70 with ±0.06 or less, and quartz or chalcedony first.
3. Do the same with a basalt pebble. **Pass:** 2.8–3.1, with basalt or gabbro in the top three.
4. Press USE IN IDENTIFY. **Pass:** identify opens. It will use the value only after item 2 above.
5. In the Stains tab, photograph something pink beside white paper, then tap the paper, the pink and a plain area. **Pass:** "pink to red".

---

## optics (commit 6bd3821)

Files: `site/optics/index.html`, `site/optics/data.js`, `site/optics/engine.js`, `site/optics/check.js`.

### What changed
- **The answer when the page opens: HERE, UNDER THE MICROSCOPE.** This card uses the same visual style as `#here`.
  - It reads the position from `NMARK.pos()`. If that gives nothing within 8 s, it asks the browser for the position once.
  - It asks Macrostrat about 7 points (the spot plus a ring of radius about 4 km), rounded to 0.01°.
  - Loose cover (alluvium, beach, dune) is skipped in favour of the bedrock mapped within 5 km.
  - The card names the rock family: one of 27, from granite to mudrock. It then shows the minerals a 30 µm thin section of that rock will contain. Each mineral has its computed interference colour (a swatch, plus a marker on a colour strip covering the first three orders), its relief word, optic character, maximum δ and a field note. Each mineral links to Mindat.
  - Before the position arrives, and when offline, it shows granite labelled as an example.
  - A rock picker works with no position at all.
  - Results are cached in localStorage (`norrie.optics.near`, capped at 40 cells).
  - Checked live: Yosemite (37.75, −119.55) gives "Granite family, bedrock within 5 km: Early Cretaceous plutonic". Kīlauea gives "Basalt". Santa Barbara alluvium gives "Sand or sandstone" from the bedrock nearby. London gives "Mudrock, Eocene claystone".
- **Gemstone identification (new; the card uses the `#rocktest` gold style).** It has four steps, a ring showing the top match's share of the fit, a verdict word, and a line naming the next test that would separate the first two candidates.
  1. **Specific gravity by hydrostatic weighing on a kitchen or jewellery scale.** Weigh the stone dry, then hang it in a cup of water on the zeroed scale; the gain equals the volume.
     - Accepts repeat readings.
     - Gives the mean and SD. Each reading counts as ±1 digit (uniform). The uncertainty is propagated through the ratio, with water density from Kell (1975).
     - Converts carats to grams.
     - States the **minimum stone weight** this scale needs for ±0.05. Example: corundum on a 0.01 g scale needs 1.90 g (9.5 ct).
  2. **Phone-screen polariscope.** A full-white "light table" screen, with polarised sunglasses as the analyser (Devouard and others, 2010, LCD as a gemmological tool).
     - Results: singly refractive, doubly refractive, aggregate, or anomalous double refraction; plus opaque or not.
     - Includes a self-test that the screen and glasses are polarising, and the optic-axis caveat.
  3. **Refractive index from the Brewster angle (tan θB = n), measured with the tilt sensor.**
     - The person sights along the phone's long edge at a lamp's reflection in the table facet while wearing polarised sunglasses, and taps **Mark** at the darkest point. Five marks, with beeps.
     - Calibrate once on still water in a cup (n = 1.333, θB 53.12°). The surface is level by gravity, so this removes the sensor offset and how the phone is held. The calibration is stored on the phone.
     - Output is n ± u. The u combines the SD of the marks, the calibration uncertainty, and 0.5° for setting the facet level by eye, propagated as dn = sec²θ·dθ.
     - The card states the limits in numbers: 1° of angle error = ±0.06 in n at 1.54 and ±0.14 at 2.42.
     - It reads above 1.81, where a gem refractometer cannot.
     - It is labelled in the app as a new method, to be tried on a known stone first.
  4. **Look.** Colour, fire class, doubling of back facets (shows from δ ≈ 0.035 upward), and pleochroism under turning sunglasses.
  - **The finder** ranks **61 gems, synthetics and imitations** (diamond, CZ, moissanite, strontium titanate, synthetic rutile, GGG, YAG, zircon, corundum, spinel, five garnets, glass, plastic, amber and others). It uses Gaussian fits to each published range, scaled by the measured uncertainty, and a confusion matrix for the polariscope.
  - Every result can be marked with `NMARK.set`.
  - The card states what a phone cannot do: dispersion as a number, hardness, natural versus synthetic, treatments. A stone of value needs a laboratory report.
- **Thin section: find the mineral (the audit's upgrade 1, a reverse search).** It ranks **71 rock-forming minerals** from any of these inputs: relief, Becke line, highest interference colour or δ (taken as ±20%, and allowing for sections that show less than the maximum), uniaxial / biaxial / isotropic / opaque, sign, colour in plane light, extinction angle and 2V. Each result gives reasons, the constants and a Mindat link.
- **Michel-Lévy chart rebuilt** as the real chart: retardation 0–1800 nm against thickness 0–60 µm, a 30 µm line, and lines of constant δ for 10 minerals. Tap anywhere to read Γ, t and δ.
- **Interference colour read from a photograph** (the audit's upgrade 3). Load an eyepiece photo and tap a grain. A 9×9 px average is compared in CIELAB with the computed chart, and the nearest retardation in up to three different orders is shown, each with ΔE and δ. The card labels this a hint because white balance shifts colours.
- **Defects fixed:**
  - The CIE colour-matching fit used only the left-hand width of each lobe on both sides. It is now the full piecewise fit of Wyman, Sloan & Shirley (2013), with a D65-scaled white.
  - The relief thresholds (0.005 / 0.02 / 0.05 / 0.12) called olivine "very high" and n = 1.54 "none". They are now Nesse's classes: < 0.04 low, 0.04–0.12 moderate, ≥ 0.12 high, with the sign shown.
  - The biaxial optic-sign rule used the uniaxial quadrant rule. It now uses the convex-side colour of the isogyre with the optic axial plane NE–SW.
  - `mark.js` was not loaded; results now go to the journal.
  - Main-column flex shrink collapsed the cards; fixed.

### Sources
- Nesse, *Introduction to Optical Mineralogy*, 4th ed. (2013): relief classes as cited via https://en.wikipedia.org/wiki/Optical_relief (Nesse 1991, p. 25); optic sign, ch. 7.
- Deer, Howie & Zussman, *An Introduction to the Rock-Forming Minerals*, 3rd ed. (2013): mineral constants [BK].
- Sørensen (2013), *Eur. J. Mineral.* 25:5–10: the computed Michel-Lévy chart, I = sin²(πΓ/λ).
- Wyman, Sloan & Shirley (2013), *JCGT* 2(2): fit to the CIE 1931 observer.
- Kell (1975), *J. Chem. Eng. Data* 20:97: density of water.
- Brewster angle and the Fresnel equations: Born & Wolf, *Principles of Optics*. Brewster-angle refractometers for gems: US patents 5572314 and 7903243 (https://patents.google.com/patent/US5572314, https://patents.google.com/patent/US7903243).
- LCD screen as a polariscope: Devouard and others (2010), https://hal.archives-ouvertes.fr/hal-00849348v1; GIA polariscope reactions: https://www.gemsociety.org/article/using-a-polariscope/
- Gem constants: GIA Gem Reference Guide (1995); Read, *Gemmology*, 3rd ed. (2005) [BK].
- Map: Macrostrat `/api/v2/geologic_units/map`, CC-BY 4.0. CORS checked from a browser origin (`Access-Control-Allow-Origin: *`).

### Checks run
- `node site/optics/check.js`: **47/47 pass.** These cover:
  - quartz Γ = 270 nm;
  - CIE ȳ(555), x̄(600), z̄(450), x̄(445) within 3% of the CIE 1931 table;
  - extinction is black, and the first-order luminance minimum falls at 555 nm (within 520–580);
  - 260 nm renders white, 550 nm magenta, 650 nm blue, and the colour reader recovers 430 nm;
  - Nesse relief for quartz, apatite, olivine and fluorite;
  - the extinction angle;
  - the uniaxial and biaxial sign rules;
  - the audit field test: low relief / 0.009 / U+ puts quartz first. Also garnet, calcite and muscovite cases;
  - Kell water density at 4, 20 and 25 °C (0.99997 / 0.99820 / 0.99705);
  - a quartz SG worked example (2.650 ± 0.003) and the minimum-weight formula;
  - Brewster angles for water 53.12°, glass 56.66° and diamond 67.52°;
  - Rp = 0 at θB, R at normal incidence = 0.04, and Rp(45°, 1.5) equal to the Born & Wolf amplitude form (0.008466);
  - dn for 1° = 0.059;
  - the camera-sweep Fresnel fit recovers corundum 1.766 ± 0.002 from noisy synthetic data, and the manual-sighting mean gives tan(57.54°) = 1.571;
  - gem finder: SG 4.00 + RI 1.76 + DR gives corundum; SG 3.52 + RI 2.42 + SR + strong fire gives diamond; SG 5.8 + SR gives CZ; purple + 2.65 + DR gives the quartz/iolite pair, and quartz once no pleochroism is seen; SG 2.5 + SR + RI 1.52 gives glass;
  - every mineral named for a rock exists in the table.
- `node --check` passes on all 3 inline scripts and on data.js, engine.js and check.js.
- Browser check on a local server in a 375 px frame: no horizontal page scroll (only the tab strip scrolls, by design). The cards render; the SG, polariscope and finder flows give corundum at 81% for SG 4.01 + DR; the thin-section search gives quartz at 68% for low / white / U+. The live Macrostrat results are listed above. The server was stopped afterwards.

### Unverified
- **The Brewster-angle RI by sighting has not been tried on a real phone and stone.** The physics and arithmetic are checked; the practical accuracy (hand steadiness, how level the facet is, sky polarisation) is not. The app says so on screen.
- The camera-sweep Fresnel fit (`fitSweep`) is in the engine and checked, but **is not wired to the page**. Auto-exposure would need a reference area in the frame first. This is the next step for precision.
- The table of gem and mineral constants was compiled from standard references [BK]. I did not re-check it value by value this session.
- The sign of `accelerationIncludingGravity` differs between iOS and Android. The code uses absolute values so that it does not matter, but this is not tested on iOS.

### Shared-file change needed
- None required.
- For the lead, to merge into `det.json`: the gem constants are in `site/optics/data.js` → `GEM`. Fields per gem: RI range, birefringence, SG range, dispersion, polariscope reaction, colours. The mineral optical constants are in `MIN`. Sources: GIA Gem Reference Guide; Read 2005; Nesse 2013; Deer, Howie & Zussman 2013.
- Optional: `sw.js` could precache `/optics/data.js` and `/optics/engine.js`. Without that they are cached on first use by the existing cache-first asset rule.

### 5-minute founder field test
1. **Open Optics outdoors with location on.**
   - Expected: within about 8 s, the top card names the rock mapped where he stands or nearby (e.g. "SAND OR SANDSTONE, bedrock mapped within 5 km: …") and lists its minerals with coloured dots.
   - **Pass:** a rock name and at least 3 minerals appear without his typing anything, and the line says where the map came from.
2. **Polariscope (1 min).**
   - Steps: tap step 2, then Light table. Hold polarised sunglasses over the white screen and turn them until it is darkest. Lay a piece of window glass or a glass bead on the screen and turn it, then do the same with a quartz crystal or a clear quartz pebble.
   - **Pass:** the screen darkens with the glasses (if it does not, the page says the test cannot be done with them). The glass stays dark; the quartz blinks 4 times per turn.
3. **SG (2 min, kitchen scale reading to 0.01 g or 0.1 g, quartz pebble of 20 g or more).**
   - Steps: enter the dry weight 3 times, then the reading with the pebble hanging in water 3 times. Press WORK OUT THE SG.
   - **Pass:** 2.60–2.70, with a ± shown. Then choose Blinks and press WHAT IS IT?: quartz or a quartz-family stone is in the top two.
4. **Brewster (2 min).**
   - Steps: calibrate on a cup of water (5 marks). Then measure a flat piece of window glass lying on the table (5 marks).
   - **Pass:** the calibration offset is within ±5°, and the glass reads n between 1.42 and 1.62 (true value 1.52).
   - If it reads outside that range twice, report it: the method then needs the camera-sweep version before it is shown to users.
5. **Thin section.** Set relief low, highest colour "white", crossed polars uniaxial, sign positive, then press Find the mineral. **Pass:** Quartz is first.
