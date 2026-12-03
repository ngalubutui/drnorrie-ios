# R4 — Surface group rebuild: results

**Date:** 25 Nov 2026.
**Working copy:** `C:\Users\Sephirot\DrNorrieWork\site` (git).
**Commits:** one per tool:

| Tool | Commit |
|---|---|
| slope (with the shared kit) | 90836d4 |
| drainage | b076b69 |
| reach | e296ed8 |
| coast | 61fd08b |
| tephra | 11735bf |
| glacial | e89f6f8 |
| geotech | d4ab67e |
| strength | 7a303d2 |
| ground | ca8226a |
| land | f9d355e |
| soil | e7860f6 |

**Not deployed.** No ssh, no API keys, no shared file edited.

## Summary

| Tool | Known defect | Status | check.js |
|---|---|---|---|
| Land | USLE about 7.6× too high | Fixed: defaults now 20.8 t/ha/yr, was 158 | 27/27 |
| Geotech | GSI took the slope-orientation penalty | Fixed: from basic RMR89, water dry, no orientation term; Romana SMR replaces the blunt adjustment | 38/38 |
| Strength | ISRM 1978 was labelled as current | Fixed: ISRM 2009 primary (20 impacts, none discarded); 1978 and ASTM kept as named secondary results | 29/29 |
| Tephra | "Wet ash = 2× dry" stated as a rule | Fixed: cited density ranges (Spence et al. 2005); VEI bands also corrected (Newhall & Self 1982) | 27/27 |
| Slope | Found in this pass: circle search missed shallow slips (FS 1.54 shown where the truth is 1.00) | Fixed: second trial family; default case 1.420 → 1.311 | 30/30 |
| Ground | Found in this pass: Barton support pressure 10× too high (kg/cm² read as MPa); mark.js never loaded | Fixed | 12/12 |
| Drainage | NPR and NAG classes uncited | Price (MEND), AMIRA 2002 and Bigham 1996 applied | 36/36 |
| Coast | — | — | 19/19 |
| Glacial | — | — | 28/28 |
| Soil | — | — | 34/34 |
| Reach | Admin page, not an instrument | Live CORS check of all surface data sources added; admin functions untouched | — |

**What every rebuilt instrument now has:**
- A HERE, NOW card that answers from position the moment the page opens.
- Named open data sources on screen.
- A guided field procedure with statistics.
- An offline cache (localStorage, capped).
- `NMARK` journal marks.
- A `?at=lat,lon` test link.

**Checks run:**
- Every inline script and every new .js file passes `node --check`.
- All pages were checked in a 375 px frame. No page-wide horizontal scroll; only the existing tab strips scroll sideways, by design.

**Shared kit.** `site/slope/surf.js` (NSURF) is used by all ten instruments. It provides:
- position;
- cached fetch, with coordinates rounded to 0.01° for third-party lookups;
- slope, aspect and relief from the elevation map (AWS Terrarium tiles + Horn 3×3, computed on the phone);
- the gravity clinometer and the compass-clinometer (conventions copied from /compass/);
- statistics: mean, SD, median, mode, Student-t 95 %, and the repeatability limit 2.77·SD;
- beeps;
- the HERE-card gauge and CSS.

**Audit correction:** the audit's Pyle test values are wrong. With "27.18 cm at 1 km², 10.00 cm at 4 km²", k = 1 and T₀ = 73.9 cm, so V = 1.48×10⁻³ km³. The audit gave 27.2 cm and 0.000544 km³.

## Shared-file changes needed (not made)

1. **`sw.js` PAGES:** add these files so they are precached at install. At present they are cached only on first use.
   - `/slope/surf.js`, `/slope/slope.js`, `/slope/page.js`
   - `/land/here.js`, `/land/soilmap.js`
   - `/soil/field.js`
   - `/geotech/here.js`, `/geotech/rm.js`
   - `/strength/here.js`, `/strength/ham.js`
   - `/ground/here.js`, `/ground/em.js`
   - `/coast/here.js`, `/coast/lib.js`
   - `/tephra/here.js`, `/tephra/lib.js`, `/tephra/volcanoes.js`
   - `/glacial/here.js`, `/glacial/lib.js`
   - `/drainage/ard.js`
   - `/reach/sources.js`
2. **Optional:** promote `slope/surf.js` to a shared `/surf.js`; the API would not change.
3. **Server proposal, never deployed:** `site/_server/gvp_proxy.py`. The Smithsonian GVP web service sends no CORS header, so Tephra uses a bundled Holocene volcano list until the proxy exists.
4. **grain.js** (not edited): the audit's upgrades still stand:
   - DGS (Buscombe 2013) for sand;
   - a watershed split for touching grains;
   - b-axis reporting and the ≥20 px rule for gravel.

   Coast's D50 → fall velocity → Dean A route and Soil's texture would benefit from all three.

## Data sources: browser (CORS) test from origin https://drnorrie.org

**Open to the browser** (`Access-Control-Allow-Origin: *`):
- Open-Meteo: elevation, forecast, marine and archive
- AWS Terrarium tiles
- USGS EPQS
- SoilGrids v2 (slow, 20–77 s, and intermittent 503s)
- USDA Soil Data Access (POST)
- USGS Landslide Inventory v3 FeatureServer
- USGS ASCE 7-22 building-codes service
- NOAA CO-OPS: metadata and predictions
- USGS HANS
- Macrostrat
- USGS NLDI (`api.water.usgs.gov/nldi`)
- USGS MRDS

**Blocked in the browser:** Smithsonian GVP WFS (proxy proposal above).

The Reach page now re-runs this test live from any phone.

---
## Slope (`/slope/`) — commit 90836d4

**What changed**
- **HERE, NOW card (opens with an answer).** From the GPS position (or `?at=lat,lon`, or typed coordinates):
  - **Map slope, aspect, elevation and local relief.** These are computed on the phone from AWS Terrain Tiles (Terrarium, zoom 14, about 8–10 m pixels) using Horn's 3×3 method. Only the tile address leaves the phone. The card shows a semicircular gauge with the slope range within about 35 m.
  - **Verdict word from the page's own infinite-slope physics:**
    - GENTLE: below the saturated limit angle atan[(1−γw/γ)tanφ′], which is 15.6° for φ′ 30°, γ 19.
    - WATER-SENSITIVE: 15.6–30°.
    - STEEP: 30–40°.
    - VERY STEEP: over 40°.
  - **Rain over the last 72 h and the next 48 h** (Open-Meteo hourly). The wettest spell is shown as a percentage of the Caine (1980) global threshold I = 14.82·D^−0.39.
  - **Shaking (US only):** USGS ASCE 7-22 PGA_M, giving kₕ = ½·PGA (Hynes-Griffin & Franklin 1984). It fills the kₕ input automatically.
  - **Landslides on record within about 3 km:** USGS U.S. Landslide Inventory v3, giving type, inventory, year, confidence class, distance and direction.
  - Every source is named on the card. Results are cached in localStorage (600 kB cap shared by the kit), so the card works offline and shows the date of the saved copy.
- **Measure this slope (guided field procedure).**
  - Uses the phone's gravity vector only, so no compass is involved.
  - Each reading is averaged over 2.5 s (about 150 samples). A stillness test gives a high beep and vibration for a still reading, and a low beep if the phone moved.
  - Shows mean, SD and Student-t 95 % interval, plus the repeatability limit (2.77·SD, ISO 5725).
  - Includes an end-for-end reversal step that cancels the sensor's own offset.
  - Compares the reading with the map slope and explains the difference.
  - "Use this angle" fills the Shallow slide, Circular slip and Water panels and marks the journal (`NMARK.set`).
- **Probability of failure (new card in Shallow slide).**
  - Monte Carlo with 20,000 samples of φ′, c′ and β, each given a mean and 1 SD.
  - Uses a fixed-seed generator, so the result repeats exactly.
  - Reports P(FS<1) ± sampling error, the 5–95 % FS band and the median.
  - The β spread is filled from the clinometer SD.
- **Defect found and fixed: the circular-slip search missed shallow surfaces.**
  - For a cohesionless slope at its friction angle (H 10, β 30°, c′ 0, φ′ 30°) it reported Bishop FS **1.54**. The true answer is 1.00, since the critical surface is a shallow sliver.
  - Fix: a second family of trial circles, defined by entry point, exit point and depth (chord and sagitta). The search now returns **1.001**.
  - On the page's default case the critical FS falls from 1.420 to **1.311**, because the old grid had missed a more critical circle. This was an unsafe error.
- **Code layout.**
  - The engine moved unchanged into `slope/slope.js`, so node and the phone run the same code. New functions: satLimit, probFailure, caineI/Ratio, khHG.
  - The page logic is in `slope/page.js`.
  - The shared surface kit `slope/surf.js` (NSURF) is used by all ten tools in this group. It provides position, cached fetch, DEM, clinometer, compass-clinometer (same conventions as /compass/), statistics, the gauge and the HERE-card CSS.

**Sources on screen**
- AWS Terrain Tiles / Mapzen Terrarium (SRTM, USGS 3DEP, GMTED and others).
- Open-Meteo forecast API (precipitation).
- USGS Seismic Design Web Services, ASCE 7-22 (`earthquake.usgs.gov/ws/building-codes/asce7-22/calculate`).
- USGS U.S. Landslide Inventory v3 (ArcGIS FeatureServer).
- Caine 1980 (Geografiska Annaler 62A).
- Hynes-Griffin & Franklin 1984 (USACE MP GL-84-13).
- Skempton & DeLory 1957 / Duncan, Wright & Brandon 2014 for the infinite slope.
- Hoek & Bray for plane failure.
- Bishop 1955 and Fellenius for circular slip.

All five endpoints were tested with `Origin: https://drnorrie.org` and return `Access-Control-Allow-Origin: *`. The old `earthquake.usgs.gov/ws/designmaps/...` path redirects; the page uses the new building-codes path directly.

**Checks (`node site/slope/check.js`): 31 checks, all pass.** They cover:
- Infinite slope: dry FS 1.000, saturated 0.5097 (γ 20), the cohesive closed form, the pseudo-static closed form, critical saturation and the saturated limit angle.
- Plane failure: c=0 case 1.000, and the full Hoek–Bray formula with crack and water.
- Circular slip:
  - The cohesionless circle lands in 0.95–1.15 (it gives 1.001).
  - The Taylor (1948) chart, φ=0, β=60° (N=0.191), agrees within 5 % (0.847 against 0.827).
  - Fellenius ≤ Bishop, with residual 8e-12.
  - The undrained closed form agrees with Bishop at φ=0.
- Monte Carlo: P=0.50 in the symmetric case, P=Φ(−2.5)=0.0062 analytically, and repeatable.
- Caine thresholds, kₕ, Horn slope and aspect, pixel size, Terrarium decode, gravity dip and plunge, and the t-interval.
- `node --check`: both inline scripts, surf.js, slope.js and page.js are OK.
- Visual check: a 375 px iframe on the real page at 37.85, −122.49 gave scrollWidth 375. Only the existing horizontally scrolling tab strip extends past the edge, by design. All four live sources answered: map slope 33.4°, 96 inventory slides in the box, PGA_M 0.63 g, rain 3 mm.

**Unverified (kept out of the app or labelled)**
- The SD of phone tilt error. The page says "about 0.5–1° uncalibrated", which is general knowledge and not measured here; the reversal step measures it on the user's phone.
- The Terrarium source resolution at a given spot: it varies by country, and the page says 1–90 m.
- The USGS inventory confidence scale is shown as 1 (low) to 8 (high), from the inventory documentation as I recall it; not re-read this session.
- LHASA/COOLR (NASA) were not added, because their API status was not verified.

**Shared-file changes needed**
- `sw.js` PAGES: add `/slope/surf.js`, `/slope/slope.js`, `/slope/page.js`. They are cached at runtime on first use, but precaching makes them offline-ready on install.
- Optionally promote `slope/surf.js` to a shared `/surf.js`. It is used by ten tools; the API stays the same.

**5-minute founder field test (any grassy bank or driveway ramp)**
1. Open drnorrie.org/slope/ outdoors with location on.
   - **Pass:** within about 10 s the HERE card shows a slope in degrees with a coloured word, ground height, rain in mm, and (in the US) kₕ and a landslide list or "None in the USGS inventory"; every source is named under it.
2. Press **Start the clinometer** and allow motion. Lay a clipboard on the bank, put the phone on it, and press **Take a reading** three times at three spots.
   - **Pass:** three beeps; three readings within ±1.5° of each other on an even bank; a mean ± 95 % figure appears.
3. Take one reading, turn the phone end for end on the clipboard, and read again.
   - **Pass:** the two differ by no more than 2°. Half the difference is your phone's offset.
4. Press **Use this angle below**.
   - **Pass:** the Shallow slide β changes to your mean, FS recomputes, and the MARK button shows the slope entry.
5. Press **Probability it fails**.
   - **Pass:** a percentage appears in under 1 s, and pressing again gives exactly the same number.
6. Desk check: in Circular slip enter H 10, β 30, c′ 0, φ′ 30, rᵤ 0.
   - **Pass:** Bishop FS between 0.95 and 1.15 (it shows about 1.00).


---

## Land (`/land/`)

**What changed**
- **Unit defect fixed (audit §0.1).** The Erosion tab now has a units box (SI or US customary), with the unit printed on R and K. Everything is computed in SI. Switching the box converts the numbers already typed: R(SI) = 17.02 × R(US), K(SI) = 0.1317 × K(US) (Foster et al. 1981). The default K is now the SI value 0.042, so the defaults give **20.8 t/ha/yr** instead of 158. A range check warns when an SI K is above 0.1 (it is probably a US K), when a US K is below 0.01, and when an SI R is below 30. The result is also shown in ton/ac/yr, and the USDA tolerable loss T (2.2–11 t/ha/yr) is shown alongside.
- **LS** is shown by both USLE (AH 537) and RUSLE (McCool 1987/1989, AH 703), because they diverge on steep slopes. The USLE exponent m now follows AH 537: 0.3 below 3.5 %, 0.4 from 3.5 to 5 % (previously 0.3 below 3 %).
- **The capability system is named:** in the style of the USDA LCC (Klingebiel & Montgomery 1961, AH 210). The page says plainly that its thresholds are teaching thresholds, not the NRCS criteria. In the US, the card at the top shows the mapped class from SSURGO.
- **New HERE, NOW card** (`#here`, gauge on a log scale from 0.1 to 1000 t/ha/yr), which answers from the position at once:
  - Slope, aspect, ground height and local slope range, computed on the phone from Terrarium tiles with Horn 3×3 (`NSURF.dem`).
  - R from five whole years (2021–2025) of ERA5 rain (Open-Meteo archive) through Renard & Freimund 1994.
  - K from the SSURGO surface Kw in the US (Soil Data Access); elsewhere from SoilGrids topsoil texture and organic carbon through EPIC (Sharpley & Williams 1990).
  - The big number is the bare-soil loss (C = P = 1) per 22.13 m of slope. The white arc shows the spread across USLE/RUSLE × SSURGO/EPIC K.
  - Also shown: the capability class (US), plant-available water to 100 cm (SSURGO awc_r, or SoilGrids texture through Saxton & Rawls 2006), and the loss under dense grass (C ≤ 0.01).
  - A verdict word in colour, from HOLDS ITS SOIL to SEVERE WHEN BARE.
  - Buttons: "Put these in the calculators" fills Erosion (SI) and Capability; "Mark this in the journal"; and "Check a place" by coordinates. The page also accepts `?at=lat,lon` for testing.
- **New field procedure, "measure the slope with the phone"** (`.ft`):
  - Board on the fall line, phone flat on it, 2.5 s gravity average with a beep.
  - An end-for-end reversal check that must agree within 1°, then ≥3 more readings.
  - Live mean, SD, 95 % CI (Student t) and repeatability limit (2.77 × SD), compared with the map slope.
  - "Use the mean" fills Erosion and Capability and marks the result (`NSURF.mark`).
- **New files:**
  - `land/soilmap.js` (NSOILMAP): USLE/RUSLE, R(P), EPIC K, Saxton–Rawls, USDA texture, SDA and SoilGrids clients and parsers, ERA5 rain. Soil uses it too.
  - `land/here.js`: the card and the procedure.
  - `land/check.js`.
- **Offline:** every lookup is cached through `NSURF.fetchJSON` (localStorage, size-capped):
  - SoilGrids, SDA and rain: 365 days;
  - DEM results: per point.
  - When the network fails, the saved answer is shown with its age.
- **Privacy:** SDA, SoilGrids and Open-Meteo are queried at coordinates rounded to 0.01°, and the card says so. The DEM sends only the tile address.

**Sources (on screen):** AWS Terrain Tiles (Terrarium); Open-Meteo historical weather (ERA5); USDA-NRCS SSURGO via Soil Data Access; ISRIC SoilGrids 2.0. Formula references: Wischmeier & Smith 1978; Renard et al. 1997; McCool 1987/1989; Foster et al. 1981; Renard & Freimund 1994; Sharpley & Williams 1990; Saxton & Rawls 2006; Klingebiel & Montgomery 1961.

**CORS (tested 25 Nov from curl with an Origin header)**
- SDA POST: `Access-Control-Allow-Origin: *`.
- SoilGrids: `*`, but it took 60–77 s for one point and then returned **503 Service Temporarily Unavailable** after a few calls. It is rate-limited. The client waits 90 s, retries once after 20 s, and says so on screen.
- Open-Meteo archive: `*`, about 1 s.
- Terrarium tiles: `*`.

**Checks (`node land/check.js`, all 27 pass)**
- USLE unit plot (22.13 m, 9 %): LS = 0.9993. RUSLE: LS = 1.006. A = 1.00 with R = K = C = P = 1.
- Old mixed defaults reproduce the bug: 158.0. With K in SI: 20.80 t/ha/yr (audit expects about 21).
- 17.02 × 0.1317 = 2.2415, matching ton/ac → t/ha (2.2417).
- Renard–Freimund branches meet at 850 mm: 2514 against 2518 (0.15 %).
- EPIC K for 40/40/20 with 1.5 % OC: 0.1442 (US units), matching the hand calculation.
- Saxton–Rawls loam: wilting point 13.7 %, field capacity 28.0 %.
- Available water for 0–100 cm at 30/15 %: 150 mm (audit test C).
- 12 USDA texture classes, and parsing of a captured SDA response (Iowa).
- `node --check` passes on both inline scripts and all three js files.
- Visual check: Chrome headless in a 375 px iframe at 42.0, −93.6 (Iowa).
  - The card filled with slope 3.3°, R 2725, K 0.022 (Kw 0.17), Class Vs, 170 mm, and **33 t/ha/yr, NEEDS COVER**.
  - scrollWidth is 375. The only element past 375 px is the tab strip, which scrolls sideways by design (it did before).

**Unverified items, kept honest in the app**
- The Saxton & Rawls Table 3 loam values (14 % / 28 %) are recalled, not re-read. The equation coefficients are from memory of Table 1 and should be checked against the paper.
- The EPIC K equation is taken from the SWAT theory document (Neitsch et al. 2011, eq. 4:1.1.5). There is no published worked example to test it against, so it is checked only against a hand calculation.
- The Renard & Freimund 1994 coefficients are from memory. Branch continuity at 850 mm supports them. The regression was fitted on the conterminous US, and the page says to treat R elsewhere as good to about a factor of two (that factor is a stated caution, not a measured statistic).
- "Dense grass C below 0.01, AH 537 Table 10": the table number is from memory.
- "Phone tilt good to about half a degree on a steady surface" is a general figure, not measured on the founder's phone. The reversal check measures it on his phone.
- ERA5 under-reads rain in steep mountains and on small islands. This is not quantified on screen.

**Shared-file changes needed**
- `sw.js` PAGES: add `/slope/surf.js`, `/land/soilmap.js`, `/land/here.js` and `/soil/field.js` to the precache list. They are already runtime-cached after first use, so this is optional.
- None to `surf.js`. It worked as given. (My scratch copy of the harness found `.hx` collapsing inside `main`; the parent has already added `flex:none`.)

**5-minute founder field test**
1. Open /land/ outdoors on the phone and allow location.
   - Within about 5 s, the card shows a slope in ° and %, an R value, and the place name or coordinates.
   - In the US, K, Class and Water fill within about 10 s. Elsewhere K arrives when SoilGrids answers (up to about 2 min, or "did not answer", which is stated).
   - **Pass:** a number and a coloured verdict word appear with no typing, and each source is named under the card.
2. Erosion tab:
   - Enter R 1, K 1, slope 9, length 22.13, C 1, P 1. **Pass:** LS (USLE) is 0.999 and A is 1.0.
   - Leave the defaults (R 1200, K 0.042, 9 %, 60 m, C 0.25). **Pass:** A is 20.8 t/ha/yr.
   - Switch units to US. **Pass:** R becomes 70.5, K becomes 0.319, and the answer stays 20.8.
   - Type K 0.32 while in SI. **Pass:** an orange warning says it looks like a US K.
3. On a grassy bank, lay a book on the fall line and the phone on the book.
   - Take a reading, turn the phone end for end and take another, then three more a pace apart.
   - **Pass:** the end-for-end readings agree within 1°, and the SD shown is ≤ 1° on an even bank. The map slope is shown beside it with its cell size, and a difference on a short bank is explained, not hidden.
4. Press "Use the mean", then MARK. **Pass:** the slope appears in the journal entry.
5. Airplane mode, reload. **Pass:** the card refills from saved values, with their age.


---

## Soil (`/soil/`)

**What changed**
- **New HERE, NOW card: "what the maps say here".**
  - **pH gauge** (3–10), coloured by acidity class. The white arc is SoilGrids' 90 % prediction range at 0–5 cm.
  - **Verdict word:** the topsoil texture class.
  - **Mini texture triangle**, drawn in the same class colours as the Texture tab, showing:
    - the SoilGrids texture at 0–5, 5–15, 15–30, 30–60 and 60–100 cm as a blue line;
    - a bar for the 90 % clay range at 0–5 cm;
    - the SSURGO surface horizon of the main component as an orange diamond (US only);
    - **your texture-by-feel class as a white zone** (a zone, not a point, as the audit asked).
  - A sentence comparing hand and map. When they disagree it says that a 250 m map cell is often a class or more off at a point, so the hand should be trusted at the spot.
  - **Tiles:** sand/silt/clay (0–15 cm), organic carbon, and the US soil series with drainage and capability class.
  - **Depth rows:** texture, clay 90 % range, organic C and pH for each depth.
  - Surface LL/PI from SSURGO, labelled as survey estimates, not tests.
  - **Buttons:** "Plot it on the triangle" fills the Texture tab; "Mark this in the journal"; "Check a place"; and `?at=lat,lon` for testing.
- **Texture by feel is saved** (`norrie.soil.feel`). Its class is drawn as a white zone on both triangles and pre-filled into the pit log.
- **New pit log** (`.ft` card in "In the field"):
  - Fields per horizon: top and base depth, horizon name, texture, Munsell colour (checked against Munsell notation), structure, HCl reaction, roots and notes.
  - Saved on the phone with the position of the first horizon.
  - Can be marked (NMARK), copied as text, or started afresh.
  - The page explains why camera colour is not offered yet: about 9 % top-5 accuracy uncorrected (Sensors 2023), and chroma stays unreliable even with a card.
- **New DCP log** (ASTM D6951):
  - Guided steps; a big blow counter that clicks on every tap; "Record depth".
  - Per-interval DCP index (mm/blow) and CBR by the D6951 correlations, with separate equations for CL (CBR < 10) and CH.
  - A depth-weighted summary and a CBR range.
  - Saved on the phone and markable. The limits are stated: it is a correlation, not a CBR test, and stones read high.
- **Atterberg (audit test B):** the existing classifier was already correct (LL 50 and PL 20 give CH). There is now an explicit row, "USCS if fines ≥ 50 %", showing the group live with the LL ≥ 50 high-plasticity rule.
- **New files:**
  - `soil/field.js`: the card, the pit log, the DCP log, and the triangle overlay hook (`SOILX`).
  - `soil/check.js`.
  - The page also loads `/land/soilmap.js` (SDA and SoilGrids clients, texture rules) and `/slope/surf.js`.
- **Offline:** SoilGrids and SDA answers are cached for 365 days (shared with Land, using the same cache key), so one slow SoilGrids call serves both tools. The pit and DCP logs live in localStorage.
- **Privacy:** lookups use coordinates rounded to 0.01°, and this is stated on screen.

**Sources (on screen):** ISRIC SoilGrids 2.0 (Poggio et al. 2021), USDA-NRCS SSURGO via Soil Data Access, ASTM D6951, ASTM D2487, the USDA Soil Survey Manual texture classes, and the USDA Field Book for Describing and Sampling Soils (named as the order of description).

**Checks (`node soil/check.js`, all 34 pass).** The check reads the maths block out of `index.html`, so it tests the page's own code.
- 12 USDA texture classes, including audit test A (40/40/20 is loam; 92/5/3 is sand). The page classifier and `soilmap.js` agree on all 5,151 integer points of the triangle.
- Atterberg LL 50 / PL 20: PI 30, A-line 21.9, above it, **CH**. Also CL and MH cases.
- AASHTO group index (F 58, LL 35, PL 23): GI = 5.
- Phases (e 0.72, Gs 2.65, w 18 %): S = 66.25 % and γd = 15.11 kN/m³.
- Bearing capacity: Nc = 5.14 at φ = 0. At 30°: Nq 18.40, Nc 30.14 and Nγ 22.40, matching Vesic's table.
- Consolidation: 161.2 mm (hand calculation).
- DCP: CBR at 20 mm/blow is 10.19. CH at 20 mm/blow is 17.4. CL at 40 mm/blow is 2.16. CL at 5 mm/blow falls back to the general equation. Interval arithmetic is correct.
- `node --check` passes on both inline scripts, `field.js` and `check.js`.

**Unverified items**
- **DCP coefficients.** The three D6951 correlations (292/DCP^1.12; 1/(0.017019·DCP)²; 1/(0.002871·DCP)) and the 8 kg / 575 mm hammer are written from memory of ASTM D6951 Appendix X1 and the USACE work behind it (Webster et al. 1992). The checks only confirm the arithmetic. **Verify against the standard's text before release.**
- **SoilGrids accuracy figure.** The global validation statistics (Poggio et al. 2021) are not quoted on screen because I could not confirm the numbers. The page shows SoilGrids' own 90 % prediction range instead.
- **Live data at publish time.**
  - SoilGrids returned 503 (rate limit) during testing, after earlier answers that took 60–77 s. The card states this when it happens; the US path (SDA, about 1 s) is not affected.

**Visual check:** Chrome headless, 375 px iframe, at 42.0, −93.6 (Iowa).
- The card showed pH 6.5, SANDY LOAM TOPSOIL, the Hanlon series (60 %), Class Vs, and LL 30 · PI 7.5. The SSURGO diamond was plotted on both triangles.
- SoilGrids answered 503, and the card printed "SoilGrids did not answer (HTTP 503)" instead of a blank.
- scrollWidth is 375. The only element past 375 px is the tab strip, which scrolls sideways by design.
- The Field tab (pit and DCP cards) was not screenshotted. Its tables sit in an overflow-x container.
- **Munsell regex.** It accepts standard hue pages and neutral N. Unusual notations are saved as typed, with a note.

**Shared-file changes needed**
- `sw.js` PAGES: add `/soil/field.js` and `/land/soilmap.js` (optional; they are runtime-cached after first use).
- `grain.js`: none needed for this work. Soil still reads `norrie.lastGrain` as before.

**5-minute founder field test**
1. Open /soil/ in a garden or field (US or elsewhere).
   - **Pass:** with no typing, the card shows a topsoil pH on the gauge, a texture class word, and the triangle with a blue depth line. In the US, a soil series name appears within a few seconds. If SoilGrids is busy, the card says so instead of staying blank.
2. Go to "In the field" and run texture by feel on wet beach sand.
   - **Pass:** it ends at "sand", and a white zone appears in the sand corner of the triangle in the top card and in the Texture tab.
   - Repeat with garden soil, then look at the top card. **Pass:** it states whether your hand and the map agree.
3. Pit log: add two horizons (0–20 Ap, loam, 10YR 3/2, granular; 20–50 Bw, clay loam, 10YR 5/4, blocky), press "Mark the pit", then MARK.
   - **Pass:** both horizons are listed in depth order; they are still there after a reload; the journal entry carries them.
4. Classify tab: LL 50, PL 20.
   - **Pass:** PI 30.0, A-line 21.9 "above it", and "USCS if fines ≥ 50 %" reads **CH — fat clay**.
5. DCP (no cone needed for the test): set zero to 0, tap Blow 5 times, then record depth 100. Tap Blow 10 times, then record 150.
   - **Pass:** the rows read 20.0 mm/blow → CBR 10.2, and 5.0 mm/blow → CBR 48.


---

## Geotech (`/geotech/`)

**Files:** `geotech/index.html` (edited), new `geotech/rm.js` (rock-mass engine, pure functions), `geotech/here.js` (card, phone capture, import, Q-slope, hand-overs), `geotech/check.js`. Loads `/slope/surf.js`.

### What changed
- **Defect fixed: GSI.** GSI is now RMR89′ − 5, where RMR89′ has the groundwater rating forced to 15 and no orientation term (Hoek, Kaiser & Bawden 1995). It is flagged as not valid when RMR89′ ≤ 23. Logging a daylighting plane no longer moves GSI: tested in the browser at 54 → 54.
- **Quantified GSI** shown beside it: GSI = 1.5·JCond89 + RQD/2 (Hoek, Carter & Diederichs 2013).
- **Defect fixed: the blunt −50/−25/−5 "orientation adjustment" is gone.** It is replaced by Romana's (1985) SMR = RMR89 + F1·F2·F3 + F4:
  - discrete F1, F2 and F3 tables, evaluated for planar and toppling on every plane, and for wedges on every intersection line (Anbalagan et al. 1992);
  - F4 selector;
  - the worst case is reported with its factors.
  - The RMR89 shown is the basic value, labelled.
- **Q-system selectors now carry the full NGI *Q-system handbook* (2025) Tables 3-2 to 3-6** (Jn A–J, Jr A–H, Ja A–P, Jw A–F, SRF A–P). Where NGI gives a range, the value used is stated.
- **Jv → RQD** now uses Palmström 2005 (110 − 2.5·Jv), as quoted by NGI 2025, with 1982 kept beside it.
- **Q-slope card** (Bar & Barton 2017): β = 20·log₁₀Q-slope + 65°, compared with the face angle. The O-factor, Jwice and SRFslope are numeric inputs, default 1. Their tables are not reproduced because I could not verify them (see Unverified).
- **HERE, NOW card**, in the #here design, at the top:
  - Before any planes are logged it shows the map slope at the point (Terrarium + Horn) as a ring with the local min–max arc, plus aspect.
  - The three tiles show geology (Macrostrat: unit, age, typical mi from Marinos & Hoek 2000), earthquake loading (USGS ASCE 7-22 PGA_M, site class C, labelled provisional, with ½·PGA as the Hynes-Griffin & Franklin 1984 starting coefficient) and ground height.
  - Once planes exist, the card switches to the GSI ring: the white needle is RMR-based GSI, the blue diamond is quantified GSI, and the arc spans the two. The verdict is the SMR class, with Romana's recorded failure types and the line "A classification is not a stability analysis."
  - It has a check-a-place entry and supports `?at=lat,lon`.
- **Measure a plane with the phone** (guided .ft card):
  - The live reading shows dip direction / dip; three placements are taken, 2.5 s each, with a beep.
  - Statistics: mean dip, dip SD, circular-mean dip direction and its spread. The acceptance target (dip SD ≤ 2°, spread ≤ 5°) is shown in colour, with the 95 % interval on the dip.
  - Result goes to the face or to the new-discontinuity fields, and is marked through NMARK.
  - Magnetic vs true heading is stated, with the declination applied.
- **Import planes saved in Compass** (`norrie_planes`). Duplicates are skipped by timestamp.
- **Hand-overs:**
  - "Use the survey's GSI and UCS" fills Hoek-Brown.
  - The suggested mi from the mapped rock fills mi.
  - The Rock strength result (`norrie.strength.last`) is offered for UCS.
  - Results are saved to `norrie.geotech.last` for Ground.
- CSV now carries RMR89′, both GSIs, SMR and the face.
- Fixed a duplicate id `qCls` (the Barton Q card wrote into the classification card).

### Sources (on screen)
- Macrostrat (CC-BY 4.0)
- USGS ASCE 7-22 web service (`earthquake.usgs.gov/ws/building-codes/asce7-22/calculate`)
- AWS Terrain Tiles
- Bieniawski 1989; Hoek et al. 1995; Hoek, Carter & Diederichs 2013; Romana 1985; Anbalagan et al. 1992
- NGI Q-handbook 2025; Palmström 1982 and 2005; Bar & Barton 2017
- Hoek, Carranza-Torres & Corkum 2002; Marinos & Hoek 2000; Hynes-Griffin & Franklin 1984; Tavani et al. 2022

Every lookup is cached in localStorage through NSURF and uses coordinates rounded to 0.01°. CORS is open on all three (Macrostrat, USGS building-codes, Terrarium); I tested this with curl and confirmed it in headless Chrome.

### Checks
`node geotech/check.js`: **38/38 pass.** The cases:
- Q = 15.0 "good" for RQD 90, Jn 9, Jr 1.5, Ja 1, Jw 1, SRF 1.
- RMR89 sub-ratings.
- GSI identical for any groundwater rating; invalid at RMR89′ ≤ 23.
- Quantified GSI 70 for JCond 20, RQD 80.
- Markland: 090/40 under 090/60 is planar; 270/40 is not.
- Hand-worked SMR: face 090/60, joint 100/50, RMRb 60, natural slope gives 32.5, class IV. Plus individual F1, F2, F3 table points.
- Q-slope: 1 → 65°, 10 → 85°, 0.1 → 45°.
- Palmström: Jv 10 → RQD 85 (2005) and 82 (1982).
- Hoek-Brown at GSI 100 (s = 1, a = 0.5) and GSI 50 (mb 1.6767, s 0.0038659, a 0.505734).

The three inline scripts pass `node --check`; `rm.js`, `here.js` and `check.js` also pass.

Browser test (headless Chrome, dump-dom):
- Compass import of two planes worked.
- GSI stayed at 54 before and after the daylighting plane.
- SMR showed 23, class IV, worst case planar J1 90/40.
- Q showed 15.00 "good"; Q-slope 89° against a 60° face.
- Strength hand-over filled 44 MPa; Hoek-Brown hand-over worked.
- `norrie.geotech.last` was written.

At a 375 px frame: scrollWidth 360, nothing overflowing.

### Unverified (kept out of the app or labelled)
- **Q-slope tables** (O-factor, Jwice, SRFslope) could not be confirmed online, so the app asks for the values rather than offering tables.
- **The mi table** (Marinos & Hoek 2000) values are from memory: granite 32±3, granodiorite 29±3, sandstone 17±4, limestone 10±2, shale 6±2, and the others. Check them against the paper before release.
- **Romana's F3 boundary handling** at exactly 0° and ±10° follows the usual reading of his table. The continuous functions of Tomás et al. (2007) were not used.
- **½·PGA as a pseudo-static coefficient:** the statement cites Hynes-Griffin & Franklin 1984. I have not reopened the original to confirm it was proposed for PGA_M specifically. The text says "a common starting coefficient", not a design value.

### Shared-file changes needed
- Add `/geotech/rm.js` and `/geotech/here.js` (and `/slope/surf.js`) to `sw.js` PAGES, so the first offline open works without a prior online visit. They are cached at runtime after one online visit anyway.

### 5-minute founder field test
1. Open `/geotech/` outdoors with location allowed.
   - **Pass:** within about 10 s the card shows a slope in degrees with "facing" a direction, a geology unit name, and either a PGA_M value (in the US) or the sentence explaining it is US-only.
2. Lay a hardback book on a table, raised to about 30° with a protractor. In "Measure a plane with the phone", tap TAKE READING three times, lifting and re-laying the phone each time.
   - **Pass:** dip SD ≤ 2°, the mean dip within ±2° of the protractor, and the dip direction within ±5° of a Compass bearing taken along the book's fall line.
3. Set the face to 090/60 and φ to 30. Add joint 090/40, and note the GSI before and after.
   - **Pass:** Planar sliding is flagged, the SMR drops, and **the GSI does not change**.
   - Change the joint to 270/40. **Pass:** no planar flag.
4. Press "Import planes saved in Compass" after saving one plane in Compass.
   - **Pass:** it appears in the table.


---

## Rock strength (`/strength/`)

**Files:**
- `strength/index.html` (edited)
- new `strength/ham.js` (engine)
- new `strength/here.js` (card, guided flows, hand-over)
- new `strength/check.js`
- loads `/slope/surf.js`

### What changed
- **Defect fixed: the Schmidt hammer reduction now follows ISRM 2009** (Aydin 2009, IJRMMS 46:627–634).
  - The primary result uses all readings, with none discarded: mean, median, mode, range and SD.
  - Where several values tie for most frequent, the mode reads "none: 43, 44, 45, 46 each 3×".
  - Secondary results, each named: ISRM 1978 (mean of the upper half) and ASTM D5873 (discard > 7 units from the mean).
  - The hammer type (L/N) and the impact direction are recorded. No angle correction is applied, and the page says so.
- **Published correlation band, L-type only:** Katz et al. 2000, 2.208·e^(0.067R), and Aydin & Basu 2005 (granite), 1.4459·e^(0.0697R).
  - The band is evaluated at the median and labelled as correlations, not measurements.
  - Your own calibration line, once fitted, is shown beside it with its ± scatter.
  - For an N-type hammer, no strength is shown.
- **Guided 20-impact counter:**
  - large count "n / 20" and the rule on plunger spacing;
  - a beep on every entry, a higher beep every fifth, and a two-tone beep at 20;
  - Enter key works, plus Undo;
  - live ISRM 2009 statistics;
  - "REDUCE THEM" runs the full reduction.
- **Guided "Grade it by hand" flow:**
  - Up to six yes/no questions run in ISRM order: thumbnail, knife, knife with difficulty, one blow, a few blows, many blows.
  - It ends on a grade R0–R6 with its MPa band and the test that decided it.
  - It warns that the result is ± one grade between observers. That figure is my estimate, written as a common experience, and is not cited.
- **HERE, NOW card:**
  - A log-scale UCS ring, 0.25–400 MPa, coloured by the R0–R6 bands.
  - With no test yet, it shows the grade the mapped rock (Macrostrat) falls in when fresh, using the examples from Hoek's field-estimate table, e.g. granite R5–R6, sandstone R4–R5. It states that weathering can drop it several grades.
  - After any test (point load, by hand, or hammer) it shows that result, its range and its age.
  - Tiles: geology, your last test, and the Geotech rock mass.
- **Record:** every result is saved to `norrie.strength.last` as `{ucs, lo, hi, grade, how, note, t}` for Geotech and Ground, and marked through NMARK.
  - The point load range uses k = 20–25 (ISRM 1985).
- Labels now read "ISRM 1985 suggested method" (point load) and "ISRM 2009 statistics, nothing discarded" (hammer). The old code comment now names ISRM 1978.

### Sources (on screen)
- Aydin 2009 (ISRM 2009 hammer method)
- ISRM 1978 and ASTM D5873
- Katz et al. 2000; Aydin & Basu 2005
- ISRM 1985 (point load)
- ISRM 1981 grades; Hoek 2007, *Practical Rock Engineering* (grade examples)
- Macrostrat, at coordinates rounded to 0.01°, cached

### Checks
`node strength/check.js`: **29/29 pass.**
- **Point load:** P 5 kN, D 50 mm gives Is = Is50 = 2.00. At D 25 mm, Is = 8.00, F = 0.7320 and Is50 = 5.856. The block De is also checked.
- **Defaults, ISRM 2009:** n = 20, mean 44.0, median 44.0, modes 43/44/45/46 (3× each), range 9, SD = √(110/19) = 2.406.
- **Secondary reductions:** ISRM 1978 gives 45.9; ASTM gives 44.0 with none dropped, and drops an outlier in a second case.
- **Correlations at R 44:** Katz 42.11 MPa, Aydin & Basu 31.05 MPa.
- **Grade boundaries, Brazilian and least-squares fit** are also checked.

Both inline scripts, `ham.js` and `here.js` pass `node --check`.

**Browser run (headless Chrome, dump-dom):**
- Entering the 20 default rebounds through the guided counter gave 20/20, mean 44.0, median 44.0 and mode "none". The reduction gave the 31–42 MPa band.
- By hand No, No, No, Yes gave "R3, 25–50 MPa, broke with one firm blow". The card updated.
- The point load wrote `norrie.strength.last`.
- At 375 px, scrollWidth is 375. Only the existing horizontally scrolling tab strip extends beyond, by design.

### Unverified
- **Correlation coefficients:** a secondary review table (search result, Ince 2025 / SAIMM 2024) confirms them only after rounding (2.21·e^(0.07R) and 1.45·e^(0.07R)). Check the full-precision values against Katz 2000 and Aydin & Basu 2005 before release.
  - That both were fitted with L-type hammers is from memory.
- **Grade examples** from Hoek's field-estimate table are recalled, not re-read.
- **ISRM 2009 details** shown in the steps (90° ± 5°, one plunger diameter apart) are from the audit [M] and memory. Check them against Aydin 2009.

### Shared-file changes needed
- Add `/strength/ham.js`, `/strength/here.js` and `/slope/surf.js` to `sw.js` PAGES.

### 5-minute founder field test
1. **Open `/strength/` outdoors.**
   - **Pass:** the card names the mapped rock and shows an expected grade range when fresh, or "TEST THE ROCK" where the rock is not on the table.
2. **By hand:** take a pebble and a knife, then run By hand.
   - **Pass:** it ends on one grade, names the deciding test, and the top card switches to that band, labelled "just now".
3. **Schmidt hammer:** type the 20 default numbers (42 45 44 39 47 46 43 41 48 44 45 40 46 43 44 47 42 45 43 46) into the counter.
   - **Pass:** beeps on each entry; mean 44.0, median 44.0, mode "none"; ISRM 1978 shows 45.9 as a secondary result; the band shows 31–42 MPa.
4. **Open `/ground/`.**
   - **Pass:** the intact-strength tile shows the last result with "Strength, n min ago".


---

## Foundations and tunnels (`/ground/`)

**Files:**
- `ground/index.html` (edited)
- New `ground/em.js` (engine)
- New `ground/here.js` (card and hand-over)
- New `ground/check.js`
- Loads `/slope/surf.js`, and now also `/mark.js`, which the page did not load before.

### What changed
- **Numbers carry across from the other tools.**
  - Ground reads `norrie.geotech.last` (RMR, GSI, Q, Jr) and `norrie.strength.last` (UCS band) and fills the inputs: RMR, GSI, Q, Jr, UCS, and the moduli used for settlement and tunnel convergence.
  - Every field it fills is labelled with its source and age, e.g. "Geotech 10 min ago".
  - The fields update when the other pages save (storage event).
- **Hoek & Diederichs (2006) is added.** It runs beside Serafim & Pereira (1983) and Bieniawski (1978), with GSI and disturbance D inputs.
  - Simplified form: Erm = 100 000·(1 − D/2)/(1 + e^((75+25D−GSI)/11)) MPa.
  - The form using intact modulus Ei is also computed when Ei is given.
  - The output shows the spread of the relations as a multiple (e.g. ×1.2) and advises using the low end for settlement.
- **HERE, NOW card:** a log-scale modulus ring (0.1–100 GPa).
  - The needle sits at the median of the relations. The white arc spans their range. A diamond marks each relation.
  - The verdict reads RELATIONS AGREE, DIFFER or DISAGREE, with the ratio.
  - The three tiles show rock mass, intact strength and geology (Macrostrat).
  - USGS ASCE 7-22 values (PGA_M, S_DS, S_D1, site class C, provisional) are shown on the card.
  - With nothing logged and a US location, the headline becomes the design PGA_M on a 0–2 g ring, labelled for site class C, with the steps to log a face. Outside the US it says NOTHING LOGGED YET and explains.
- **Barton support pressure: the units are now stated honestly.** Barton et al. (1974) give (2/Jr)·Q^(−1/3) in kg/cm². The page previously presented the result as MPa, which is 10× larger. Both readings are now shown, and the user is told to check the original before design.
- The excavatability table is labelled as a general guide.

### Sources (on screen)
- Moduli: Serafim & Pereira 1983, Bieniawski 1978, Hoek & Diederichs 2006 (IJRMMS 43:203–215).
- Support pressure: Barton, Lien & Lunde 1974.
- Design values: USGS ASCE 7-22 web service.
- Geology: Macrostrat, queried at coordinates rounded to 0.01°.
- All lookups are cached on the phone.

### Checks
`node ground/check.js` passes **12/12**:
- **Vertical stress (audit A):** σv = 2.648 MPa at 100 m and 2700 kg/m³.
- **Moduli at RMR 50 (audit B):** Serafim & Pereira gives 10 GPa. Bieniawski is not valid there; at RMR 65 it gives 30 GPa.
- **Tunnel convergence (audit C):** u = 3.75 mm for p 10 MPa, a 3 m, E 10 GPa, ν 0.25.
- **Hoek & Diederichs simplified:**
  - GSI 75, D 0 gives exactly 50 GPa (the exponent vanishes).
  - GSI 50, D 0 gives 9.341 GPa.
  - GSI 50, D 1 gives 0.525 GPa.
- **Hoek & Diederichs with Ei:** GSI 60, Ei 40 gives 20.8 GPa.
- **Elastic settlement:** 0.1441 mm for the page defaults.
- **Barton:** Q 8, Jr 2 gives 0.5.
- **Moduli list:** returns four relations when RMR, GSI and Ei are all given.

All three inline scripts, `em.js` and `here.js` pass `node --check`.

**Browser test** (seeded Geotech RMR 62 / GSI 60 and Strength R4 50–100 MPa):
- The card showed 20–24 GPa, "RELATIONS AGREE ×1.2": Serafim 20, Bieniawski 24, H&D 20.
- The UCS input was filled and labelled "Strength 2 min ago".
- At 375 px, scrollWidth was 375. The only thing extending past the edge is the existing scrolling tab strip.

### Unverified
- **Barton 1974 units.** I could not open the original. The kg/cm² reading is from memory; a 2016 tunnel paper quotes the expression in MPa. The app shows both and says so.
- **Hoek & Diederichs coefficients.** The formula is as I recall it from the 2006 paper. The check values are hand evaluations of that formula, not values printed in the paper. Check one tabulated example in the paper before release.

### Shared-file changes needed
- Add `/ground/em.js`, `/ground/here.js` and `/slope/surf.js` to `sw.js` PAGES.

### 5-minute founder field test
1. Open `/ground/` before using any other tool, in the US.
   - **Pass:** the card shows a design PGA_M in g, the geology name, and "NOTHING LOGGED YET" with links.
   - Outside the US, the pass is the clear "nothing logged" message.
2. In Geotechnical, tap "Load a demo face". In Rock strength, run By hand. Return to Foundations and tunnels.
   - **Pass:** the card shows a modulus range in GPa with three markers and a verdict (AGREE/DIFFER/DISAGREE).
   - **Pass:** the RMR, GSI and UCS inputs show "Geotech … ago" and "Strength … ago".
3. In "Rock mass modulus", set GSI 75 and D 0, then press Modulus.
   - **Pass:** the Hoek & Diederichs simplified result reads 50.0 GPa.
4. In "A tunnel", enter a = 3, p = 10, Em = 10, ν = 0.25.
   - **Pass:** u = 3.8 mm (3.75).


---

## Coast (`/coast/`)

**What changed**
- New **HERE, NOW** card (opens with an answer): significant wave height on a semicircular gauge with a WMO sea-state word (code table 3700), wave period and direction, offshore wavelength and the breaking depth for that wave; swell and wind-sea split and sea temperature; tide (next high/low and the level now, interpolated) from the nearest NOAA CO-OPS station within 80 km, else the Open-Meteo model sea-level curve, labelled as a model; ground height and slope at the point from the Terrarium DEM. "Check a beach" takes any coordinates. `?at=lat,lon` for testing.
- New first tab **At the shore** with three guided procedures:
  1. **Wave period by tapping crests**: beeps per tap, intervals shown, mean, SD and Student-t 95 % interval of the mean, comparison with the model period (±20 % agreement band), fills the Waves tab, saves to the journal.
  2. **Beach profile, Emery method with the phone**: rod of known length, phone on the rod read twice (normal and turned end for end; the mean cancels the phone's offset, half the difference is shown as the phone error), falls/rises toward the sea, cumulative profile SVG with ±1σ band, error propagated per segment, Dean curve overlay from section 3, saved on the phone and to the journal.
  3. **Sand size to fall velocity to Dean A**: Ferguson & Church (2004) settling velocity from D50 and water temperature (Vogel viscosity), then Dean A; fills the Profile tab.
- Old tabs (Waves, Longshore drift, Beach profile, Sea level) kept unchanged.
- New files: `coast/lib.js` (pure functions), `coast/here.js` (card and procedures), `coast/check.js`.

**Sources on screen**
- Open-Meteo Marine API (waves, swell, wind sea, SST, `sea_level_height_msl`), CC BY 4.0; CORS verified (`access-control-allow-origin: *`).
- NOAA CO-OPS metadata API (station list, cached 30 days trimmed to id/name/lat/lon) and data API hi/lo predictions; CORS verified.
- AWS Terrain Tiles (Terrarium) via NSURF.dem.
- Formulas: linear dispersion (Dean & Dalrymple 1991); breaking H/d = 0.78 (McCowan 1894); Vogel water viscosity; Ferguson & Church 2004, J. Sed. Res. 74(6):933–937 (C1 18, C2 1.0, confirmed by web search against implementations); Dean 1987 A = 0.067 w^0.44; Bruun 1962; Emery 1961.

**Checks (`node coast/check.js`, 19/19 PASS)**: deep L = 156.08 m and c = 15.61 m/s at T 10 s; c at 1 m = 3.11 m/s; L at 10 m depth = 92.36 m; viscosity at 20 °C = 1.0017 mPa·s (reference 1.0016); w(0.2 mm, 20 °C) = 2.32 cm/s; inertial limit at 10 mm; Dean A(0.2 mm) = 0.097 (table value ~0.10); Dean h(w 0.04, x 100) = 2.656 m; Bruun; tap statistics; profile height, horizontal distance, phone offset and σ; tide interpolation. All inline scripts pass `node --check`. Visual check at 375 px: scrollWidth 375 (only the existing tab strip scrolls inside itself).

**Unverified / limits**
- Dean & Dalrymple table value A ≈ 0.10 for 0.2 mm is from memory [M]; the check passes at ±8 %.
- Seawater viscosity (a few per cent above fresh) is not modelled; the page says w is slightly high in seawater.
- Open-Meteo marine cells are coarse; nearshore waves can differ a lot (stated on screen). Model tide accuracy at the coast is limited (stated).
- NOAA tides cover US stations only; elsewhere only the model curve.
- Per-reading tilt error floor of ±0.25° is an assumption, not a measured phone specification; the flip test measures the real offset each segment.

**Shared-file changes needed**
- `sw.js`: precache `/slope/surf.js`, `/coast/lib.js`, `/coast/here.js` (they are runtime-cached after the first visit already).

**Founder 5-minute field test (beach)**
1. Open /coast/ on the beach. *See:* within ~5 s a wave height, a sea-state word, swell, the next tide time and station (US) or a model tide, and ground height near 0–5 m. *Pass:* all three tiles filled, sources line names Open-Meteo and NOAA.
2. At the shore → tap CREST for 11 crests passing a rock. *See:* mean period, SD, 95 % interval, comparison with the model. *Pass:* mean within ±20 % of the model period, or the page explains the mismatch.
3. Lay a 1.5 m board on the sand, phone on it, Read, turn phone round, Read reversed, Add segment; do 3 segments. *Pass:* each pair of readings within 1–2°; height change and ± shown; profile drawn.
4. Section 3, D50 0.25 mm. *Pass:* about 3 cm/s and A ≈ 0.11.


---

## Tephra (`/tephra/`)

**What changed**
- **Defect fixed:** "wet ash weighs about twice what dry ash does" removed. The page now states the reported ranges (dry about 400 to over 1600 kg/m³, wet about 800–2000 kg/m³, Spence et al. 2005) and computes the saturated density of the user's ash from its porosity (pores n = 1 − ρdry/2500 filled with water): +60 % at 1000 kg/m³, +22 % at 1600.
- **Roof load** now shown as: load at the given density; load if rain fills the pores; dry and wet ranges for any tephra; comparison with the mean collapse load of the chosen roof class (WE 2.0, MW 3.0, MS 4.5, ST 7.0 kPa, Spence et al. 2005 Table 5); Rabaul observation (damage above ~2 kPa, collapse likely above 7.5 kPa). The uncited verdict bands are gone; the page says a load below the class mean is not a safe load. Density table replaced with cited values (Pinatubo, Rabaul).
- **VEI corrected** to Newhall & Self (1982): VEI 0 < 10⁻⁵ km³ (was < 10⁻⁴), VEI 1 = 10⁻⁵–10⁻³ km³; frequency column now Newhall & Self's (the old "VEI 4 about yearly" was not theirs).
- **HERE, NOW card:** distance to the nearest Holocene volcano on a log gauge, its name, type and last eruption; 5 nearest; live USGS HANS elevated US volcanoes (colour code/alert level, distance, notice links); load range for 10 cm of ash. Links to GVP weekly report and VAACs for outside the US. `?at=` supported.
- **New first tab "Log a deposit":** field thickness log (thickness + GPS fix at save time + note; stored on the phone, marked in the journal, CSV download). Vent chosen from the nearest volcanoes or by coordinates. Isopach areas built on the phone as the convex hull of the vent and all points at least that thick (a stated minimum area); fits Pyle exponential and Bonadonna & Houghton power law, shows both volumes and their range, plots ln T vs √A; copies the areas into the existing isopach tab.
- **Density by weighing:** cup volume + kitchen-scale mass → bulk density, with plausibility check, copied into the roof load.
- New files: `tephra/lib.js`, `tephra/here.js`, `tephra/volcanoes.js` (GVP Holocene list, 1,209 volcanoes, 90 KB), `tephra/check.js`, and server proposal `_server/gvp_proxy.py` (stdlib; rebuilds volcanoes.js; never deployed).

**Sources**
- USGS HANS `getElevatedVolcanoes`: CORS verified. Joined to GVP by volcano number (vnum).
- Smithsonian GVP WFS: **no CORS header** (verified) → list bundled in the app; refresh script proposed in `_server/gvp_proxy.py`.
- Spence et al. 2005, NHESS 5:477–494 (densities, roof classes, Rabaul data): read from the PDF this session.
- Pyle 1989; Bonadonna & Houghton 2005; Newhall & Self 1982; energy cone (Hsu 1975; Malin & Sheridan 1982).

**Checks (`node tephra/check.js`, 27/27 PASS)**: Pyle k = 1.000, T0 = 73.88 cm, V = 1.478×10⁻³ km³; synthetic exact deposit V = 0.8 km³; power law m, Tpl and V = 0.018 km³; roof 100 mm at 1000 → 0.981 kPa, 100 kg/m²; porosity and saturated density; VEI at 10 volumes across every boundary; convex hull and isopach areas (2 and 8 km²); runout 12.5 km. Inline `veiOf` re-tested after the fix: 0,1,1,2,4,8 for 5e-6…1000 km³. All inline scripts pass `node --check`. 375 px: scrollWidth 375.
- **Audit correction:** the audit expected T0 ≈ 27.2 cm and V ≈ 0.000544 km³ for points (27.18, 1) and (10, 4). That mistakes the first point for the intercept; the correct values are T0 = 73.9 cm and V = 1.48×10⁻³ km³ (k = 1 is right).

**Unverified / limits**
- The USGS roof-loading page returned 403 to the fetcher; its ">100 mm usually needed" is quoted from the audit/search only and is **not** used on the page.
- Particle density 2500 kg/m³ for the saturation estimate is an assumption (stated on screen); vesicular pumice has closed pores and gains less.
- "P2/N95 mask" advice follows common IVHHN guidance [M, not re-read this session].
- Convex-hull isopach areas are minimum areas; volumes lean low (stated).
- HANS covers US observatories only (stated).

**Shared-file changes needed**
- `sw.js`: precache `/tephra/lib.js`, `/tephra/here.js`, `/tephra/volcanoes.js`, `/slope/surf.js`.

**Founder 5-minute field test**
1. Open /tephra/ anywhere. *Pass:* nearest volcano name and distance appear at once (also in airplane mode after one visit); US alert tile shows a count or "none" with the fetch time.
2. Log a deposit: treat a sand layer as ash; measure and save 6 points around a chosen "vent" (custom coordinates of a spot in the middle) with thicknesses 6, 5, 4, 3, 2, 1 cm going outward. *Pass:* every point saved with GPS ±m, levels ≥ 3, two volumes and a range shown, plot drawn, no retyping.
3. What ash weighs: 100 mm, 1000 kg/m³, class MW. *Pass:* 0.98 kPa dry, 1.57 kPa saturated (+60 %), ranges 0.39–1.57 dry and 0.78–1.96 wet, 52 % of the MW mean.
4. VEI: 0.5 km³ → 4; 0.00005 km³ → 1.


---

## Glacial (`/glacial/`)

**What changed**
- **HERE, NOW card:** last winter's air freezing index at the spot (largest fall of the cumulative degree-day curve), the mean and coldest of the last 5 complete winters, mean air temperature over the record, and the Stefan frost depth for bare, snow-free moist soil (uses the Frost-depth tab's soil values) on a 0–3 m gauge; stated as an upper figure. Ground height, slope and aspect from the DEM. The freezing index is written into the Frost tab. Temperature request includes the DEM height (rounded to 10 m) so Open-Meteo downscales to the ground, and coordinates rounded to 0.01°. Northern seasons Jul–Jun, southern Jan–Dec. `?at=` supported.
- **New first tab "Measure clasts":** lay the phone on each clast (top edge down-plunge) and press Capture: 2 s Fisher-averaged trend/plunge (plunge from gravity), readings with α95 > 4° refused with a fail tone, success tone otherwise; running S1, mean axis and median α95; the list fills the Till-fabric textarea; saved on the phone; journal entry with S1–S3, V1, isotropy, elongation. **Compass check** against a landmark of known bearing sets a correction applied to later clasts (warns above 10°).
- **Benn (1994) ternary** (isotropy vs elongation) drawn under the fabric result; **Sneed & Folk (1958) triangle** with the C40 line drawn under the sample shape result.
- Fabric "reading" softened: thresholds kept as strong/moderate/weak but the till-type claim now says ranges overlap (Bennett et al. 1999) and asks for a control sample; C40/RA cited to Benn & Ballantyne 1994 as indicative.
- New files: `glacial/lib.js`, `glacial/here.js`, `glacial/check.js`.

**Sources**
- Open-Meteo historical weather API (ERA5/ERA5-Land; CC BY 4.0): CORS verified. Cached 7 days, offline afterwards.
- AWS Terrain Tiles via NSURF.dem. Orientation via NSURF.orient (same conventions as /compass/).
- Woodcock 1977; Benn 1994 (J. Sed. Res. A64:910–915); Graham & Midgley 2000 (Tri-plot coordinates); Sneed & Folk 1958; Benn & Ballantyne 1994; Bennett et al. 1999; Cuffey & Paterson 2010; Stefan solution (Lunardini 1981); freezing-index definition US Army TM 5-852-6.

**Checks (`node glacial/check.js`, all PASS)**: 10 × 045/00 → S1 = 1, S2 = 0, trend 045; axial equivalence 045/10 = 225/−10; girdle 000/090/180/270 → 0.5/0.5/0, E = I = 0; three orthogonal axes → 1/3 each, I = 1, ternary corners; eigenvalues sum to 1; Sneed & Folk corners; a 100/b 50/c 40 → c/a 0.40 counted in C40; τ(100 m, 5°, 917) = 78.38 kPa; freezing index 200 (simple) and 180 with a mid-winter thaw; Stefan 1.798 m hand-worked; season split. Inline scripts pass `node --check`. 375 px: scrollWidth 375. Visual check at Anchorage: FI 1437 °C·d last winter, frost 2.04 m (upper bound).

**Unverified / limits**
- TM 5-852-6 freezing-index definition and Graham & Midgley plotting convention are from background knowledge [M].
- Benn's till-type envelopes are deliberately not drawn (overlap; not verified this session).
- The a/b ≥ 1.5 clast selection rule is a common convention [M].
- Phone magnetometer error is the main limit for trend (stated; known-bearing check provided). Real magnetometer tests on a phone were not possible here (desktop only).
- Reanalysis cells 9–25 km; Stefan overestimates (stated).

**surf.js note**: `NSURF.orient.take` returns `magnetic` and uses `norrie_decl` set by Compass; the page displays the declination in use.

**Shared-file changes needed**
- `sw.js`: precache `/glacial/lib.js`, `/glacial/here.js`, `/slope/surf.js`.

**Founder 5-minute field test (beach gravel bar)**
1. Open /glacial/. *Pass:* a frost depth (or "no freezing season") with last winter's freezing index and sources appears without typing.
2. Box 2: point the phone's top edge at a landmark whose bearing you read off the Compass tool or a map. *Pass:* correction shown and under 10°.
3. Line up 10 elongate pebbles all pointing at that landmark; capture each. *Pass:* S1 > 0.9 and mean axis within ±5° of the landmark bearing (or its reverse); Benn plot point near the CLUSTER corner.
4. Till fabric tab: enter "000,00 / 090,00 / 180,00 / 270,00". *Pass:* S1 ≈ S2 ≈ 0.5, S3 ≈ 0, point at the GIRDLE corner.


---

## Drainage (`/drainage/`): acid rock drainage

**Files:** `site/drainage/index.html` (rewritten body; head and CSS kept), new `site/drainage/ard.js` (pure engine shared by the page and the check), new `site/drainage/check.js`. Loads `/slope/surf.js`.

### What changed
- **HERE, NOW card, first on the page.** It answers from position before any input, or from `?at=lat,lon` for testing, or from typed coordinates ("Check a place"). It shows:
  - **Big number and log ring:** the count of USGS MRDS mine records within 10 km whose commodities are usually hosted in sulphide ore (Cu, Pb, Zn, Ni, Co, Mo, As, Sb, Hg, Ag, Au, Cd, Bi, S).
  - **Verdict word** (never "safe"):
    - ACID SOURCES ON THE MAPS (red or oxide)
    - BUFFERED GROUND ON THE MAP (green; "lowers the odds, does not clear a seep")
    - NO ACID SOURCE ON THE MAPS (gold; "maps miss small veins … a pH reading is the test")
    - COULD NOT READ THE MAPS
  - **Ground under you:** Macrostrat map units, scanned for acid-source words (pyrite, sulphide, coal, lignite, black shale, carbonaceous, graphitic, ore, mineralised, hydrothermal, altered, veins, skarn, porphyry) and for buffer words (limestone, dolomite, marl, calcareous, carbonate, chalk, marble, caliche). It is labelled "read from the map text, not from the rock".
  - **Nearest mine record:** distance, direction, status and commodities, plus a list of the 6 nearest records, each linking to its USGS record.
  - **Water goes to:** from USGS NLDI. It finds the NHDPlus flowline, then the nearest USGS water site downstream within 60 km (with a link to its data), and the catchment area above the reach, computed on the phone from the NLDI basin polygon.
  - Every source is named on screen with "saved N ago" when it comes from the cache. The card states the 0.01° rounding (about 1 km) and its consequence: the stream may be the neighbouring one.
- **Guided seep test (`.ft` card, 5 steps):**
  1. pH, with method and ± uncertainty (strip 0.5 or meter 0.1 by default; the user sets the true value).
  2. EC and temperature.
  3. **Flow by bucket and stopwatch.** A large START/STOP tap button that beeps and vibrates on each tap. Per-timing pips; n, mean Q, SD and Student-t 95 % interval; the relative precision is stated; it warns when fills are under 5 s (0.2 s hand-timing error), and gives a "done" chime when n ≥ 3 and the CI is under 10 %.
  4. Ochre colour.
  5. Save.
  - The result card shows: a verdict band; whether the ochre is consistent with the pH; free-H⁺ acid load as kg CaCO₃/day, stated as a lower bound because Fe, Al and Mn acidity is not counted.
  - The log is kept on the phone (localStorage, 300 seeps max), exports as CSV (including the raw timings), and is sent to the journal through `NSURF.mark` → `NMARK.set`.
  - Position is taken with a 4 s cap, so saving never hangs.
- **Defects fixed:**
  - **NPR classes.** The old bands were 1 / 2 / **3** with an unsourced "low risk" band from 2 to 3. They are now Price (MEND; IMWA 2010): below 1 PAG, 1–2 uncertain, above 2 not PAG "if NP and AP are accurate". A boundary flag appears when NPR is within ±0.1 of 1 or ±0.2 of 2.
  - **NAG classes.** The old ">10 high / >5 moderate" was unsourced. It is now AMIRA 2002: NAGpH ≥ 4.5 NAF; NAGpH < 4.5 with NAG ≤ 5 kg H₂SO₄/t PAF-LC; NAGpH < 4.5 with NAG > 5 PAF. The combination now uses **NAPP** (AMIRA), not NPR: NAPP > 0 and NAGpH < 4.5 is PAF; NAPP < 0 and NAGpH ≥ 4.5 is NAF; anything else is UC. NAPP fills automatically from the accounting tab. A warning appears when total S is above 1 %, because single-addition NAG understates the acid there (AMIRA 2002).
  - **Ochre pH ranges.** The old values were ferrihydrite 5–8 and schwertmannite 3–4.5. They are now from Bigham et al. 1996: schwertmannite 2.8–4.5, a mixture at 4.5–6.5, ferrihydrite at 6.5 and above, and jarosite below about 3. A mixed option was added and the source is cited on screen.
  - The "white coating = Al more toxic to fish" claim was removed (unsourced).
- **New procedure card:** AMIRA single-addition NAG and paste pH/EC (1:2), as published. It states plainly that a field crush is an indication, not the test.
- The visible title "Acid rock drainage" was already in place; the URL is unchanged. The "Next door" card now points to Terrain and Groundwater for stream networks.

### Sources (all checked 25 Nov 2026 from `Origin: https://drnorrie.org`)
| Source | Endpoint | CORS |
|---|---|---|
| Macrostrat geologic map (CC-BY 4.0) | `macrostrat.org/api/v2/geologic_units/map` | yes |
| USGS MRDS | `mrdata.usgs.gov/services/wfs/mrds` WFS 1.0.0 GML (WFS 1.1.0 returned nothing for the same box; the GeoJSON output format is refused) | yes |
| USGS NLDI | `api.water.usgs.gov/nldi/linked-data/comid/position`, `/navigation/DM/nwissite`, `/basin` | yes |

The old `labs.waterdata.usgs.gov/api/nldi` host returns 404.

The literature behind the numbers:
- AMIRA P387A ARD Test Handbook (2002). Read from the PDF: MPA = %S × 30.6; the NAG classes; underestimation above about 1 % S; the procedures. https://www.resolutionmineeis.us/sites/default/files/references/amira-2002.pdf
- Price, IMWA 2010: NPR bands. https://imwa.info/docs/imwa_2010/IMWA2010_02_01_price_s.pdf
- Bigham et al. 1996, GCA 60:2111 (abstract via OSTI): https://www.osti.gov/biblio/287412
- The AP factor is derived from stoichiometry in code (31.21).

No server proxy was needed for this tool.

### Checks (`node site/drainage/check.js`): 36/36 PASS
- AP factor 31.214 (within 0.2 % of 31.25); MPA factor 30.59 (AMIRA 30.6).
- **Audit test A** (S 1.00 %, NP 62.5): AP 31.2, NNP 31.3, NPR 2.00 → NPAG with the boundary flag.
- Default sample: AP 63.99, NPR 0.594, NAPP 25.47 → PAG.
- AMIRA NAG classes and NAPP combinations; lag 5.846 yr.
- Bucket flow 10 L in 20/21/19 s: mean 0.5009 L/s, SD 0.0251, 95 % CI ±0.0623 (t₂ = 4.303).
- Free acid at pH 3, 1 L/s = 4.324 kg CaCO₃/day.
- Ochre consistency; map-word scan (including "more" not matching "ore"); MRDS commodity codes; GML parse of a real Leadville response.

Other checks:
- `node --check` passes on both inline scripts, `ard.js` and `check.js`.
- **Headless Chrome, 375 px iframe, at Leadville (39.25, −106.29):**
  - scrollWidth 375, so no horizontal scroll.
  - The card filled: 225+ records (box capped at 400), ACID SOURCES ON THE MAPS, nearest Coronado Mine 405 m N (Zn).
  - Water goes to "California Gl Ab Stp at Leadville, Co", 1.6 km, catchment about 30 km².
- **Scripted UI run:** 3 timings → mean 1.00 L/s. Save gives ACID DRAINAGE, ferrihydrite flagged inconsistent at pH 3.4, 1.72 kg CaCO₃/day (hand check: 10^-3.4 × 86400 / 2 × 100.09 / 1000 = 1.72). The log entry was written; ABA and NAG tabs render.

### Unverified items (kept out of the app or labelled)
- **Sobek et al. 1978** paste-pH details and thresholds could not be opened. The app cites only AMIRA 2002 for the procedures and gives no paste-pH cut-off.
- The GARD Guide chapter pages could not be read by fetch, so the NPR bands are cited to Price (MEND / IMWA 2010) instead.
- The MRDS commodity list used as "usually sulphide-hosted" is an expert grouping. Placer gold is not sulphide; the app says "usually hosted in sulphide ore", not "sulphide".
- The 0.2 s hand-timing error is an assumed human reaction time. It is labelled "about" and used only for the warning.
- A camera pH-strip reader (audit upgrade 2) was **not built**. It needs a reference card and validation; an uncalibrated phone colour reading would mislead.

### Shared-file changes needed
- `sw.js` PAGES: add `/slope/surf.js` and `/drainage/ard.js`, so the first offline visit works before the runtime cache has them. They are runtime-cached after the first online visit anyway.
- None in `grain.js`.

### Five-minute founder field test
1. Open drainage. **Pass:** with no typing, within about 10 s, the top card shows a verdict word, a mine count, "Ground under you" and "Water goes to", with sources named at the bottom.
   - At the beach in Ventura or LA, expect NO ACID SOURCE or BUFFERED, few or no sulphide mine records, and a water site named.
   - To see a positive, type 39.25 and −106.29 (Leadville) and press "Check a place". **Pass:** ACID SOURCES ON THE MAPS, 200+ records, Coronado Mine about 400 m, California Gulch.
2. Turn on airplane mode and reload. **Pass:** the same card appears, with "saved … ago" in the sources.
3. **Kitchen seep.**
   - Enter pH 3 (vinegar strip) and set the bucket to the litres of a jug.
   - Time filling it from the tap 3 times with START/STOP.
   - **Pass:** each tap beeps; the three timings show; the mean flow equals jug ÷ mean time within 2 %; a 95 % interval is shown.
   - Pick "red-brown" ochre and save. **Pass:** the verdict reads ACID DRAINAGE and the ochre is "NOT consistent".
   - Press CSV. **Pass:** a file downloads with the row and the raw timings.
4. Accounting tab: enter S 1.00, sulphate 0, NP 62.5. **Pass:** AP 31.2, NNP 31.3, NPR 2.00, "not potentially acid generating", plus the class-boundary warning.


---

## Reach (`/reach/`): admin dashboard, not an instrument

**Files:** `site/reach/index.html` (one card added before `</main>`, one script tag added), new `site/reach/sources.js`. No admin function was touched: the key gate, panel, AI, Mindat, notices and stats are byte-identical apart from the insertion.

### What changed
- **New card: "Data sources live check · no key needed".** It is visible without the admin key. One press asks each open data service that the surface instruments use for one small answer, from this browser, at fixed test points (Leadville CO, Los Angeles, Iowa, Wageningen NL). Nothing about the user or the phone is sent.
  - Each row shows the source, the tools that use it, answers/FAILS, latency, and the reason. There is a summary line at the end.
  - **Services checked:**
    - Open-Meteo elevation, marine and archive.
    - AWS Terrarium tile: an Image with crossOrigin, then `getImageData`, which proves the pixels are readable.
    - ISRIC SoilGrids.
    - USDA Soil Data Access (POST).
    - USGS US Landslide Inventory.
    - USGS ASCE 7-22, at the new `building-codes` URL. The old `designmaps/asce7-22.json` answers with a 301 redirect.
    - NOAA CO-OPS tide predictions.
    - USGS HANS.
    - Macrostrat.
    - USGS MRDS WFS.
    - USGS NLDI.
    - Smithsonian GVP WFS.
  - **How failures are reported:**
    - An HTTP error that can be read is reported as "readable, so CORS is fine; service down or refusing".
    - A fetch that throws is reported as "no CORS or no network".
    - A source that answers but with the wrong content is reported as unexpected content.

### Checks
- `node --check` passes on the inline script and on `sources.js`.
- **Headless Chrome on the local server, button clicked, 375 px: 12 of 14 sources answered.** scrollWidth was 375.
  - **GVP fails as expected:** it sends no `Access-Control-Allow-Origin` header (confirmed with curl).
  - **SoilGrids failed during the run.** A curl at the same moment returned **HTTP 503** with CORS headers present. It is an outage, not CORS; earlier the same day it returned 200 with `ACAO: *`. The audit already reports SoilGrids beta downtime. The error reporting was refined after this run, so the row now shows the 503 explicitly.
  - Latencies shown in headless mode are virtual-time artefacts. On a phone they will be real.

### Unverified items
- None shown in the app beyond pass/fail results, which are measured live.

### Shared-file changes needed
- None. The Tephra owner needs a GVP proxy (no CORS): see that tool's `_server` proposal, if one is written. Drainage needed none.

### Five-minute founder field test
1. On the phone, open drnorrie.org/reach/ (the gate shows); do not enter the key. Scroll to "Data sources live check" and press "Check every source".
   - **Pass:** within about 30 s every row is filled; at least 12 of 14 read "answers"; GVP reads FAILS with "no CORS"; the summary line shows the count and time.
2. Turn on airplane mode and press again. **Pass:** every row reads FAILS "no CORS or no network", and the page does not hang.
3. With the key entered, the existing dashboard still opens. **Pass:** tiles, comments and notices behave as before.


---

