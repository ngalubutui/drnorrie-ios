# R5 - Subsurface group rebuild: geophys, gravity, seismic, hole, wellsite, exploration, resource, hydro, water, pumping, processing

Date: 24-25 Nov 2026. Working copy: `C:\Users\Sephirot\DrNorrieWork\site` (git, one commit per tool, nothing deployed). Standard: `INSTRUMENT_STANDARD.md`. Audit: `05-subsurface-group.md`.

## Summary

| Tool | Commit | Answer on open | Phone sensor / procedure | check.js |
|---|---|---|---|---|
| seismic | c6fb8ba | USGS+EMSC quakes within 250 km, predicted intensity here, 1970+ record with b-value, nearest seismometer | accelerometer shake recorder with measured noise floor | 19/19 |
| gravity | 181ee3f | WGS84 normal and theoretical gravity at your height; USGS anomaly via proposed server squares | accelerometer vs theory (sensor check, not gravimetry) | 33/33 |
| geophys | 07c9735 | WMM2025 expected field (F, D, I) offline; BGS IGRF-14 cross-check | magnetometer base/target test (Android flag only; says so) | 143/143 |
| hole | 90820f9 | averaged GPS collar in UTM, height, rock underfoot, nearest USGS wells with depths | calibrated rig dip and sighted azimuth, plan-a-hole | 20/20 |
| wellsite | 1118161 | Macrostrat column below you, CalGEM oil/gas wells (CA) | tray photos; lag calculator; LAS round-trip defect fixed | 25/25 |
| exploration | a96c189 | MRDS / Geoscience Australia deposits within 25 km, unit underfoot | GPS sample log, censored values | 13/13 |
| resource | 79cb8be | mines near you | announcement check, metal equivalent | 17/17 |
| processing | 8cf7a16 | placer and heavy-mineral records near you | pan and sluice grade with Poisson ranges | 24/24 |
| hydro | 3c94e38, 393193a | nearest USGS gauge: flow, stage, percentile for the date | float-method procedure with beeps and statistics | 27/27 |
| pumping | b0e003f | nearest USGS groundwater levels with 10-year trend | live pumping-test mode, running Cooper-Jacob | 20/20 |
| water | 49458fe | WQP nitrate/arsenic/fluoride near you vs EPA limits | purge timer, three-point flow from GPS taps | 26/26 |

Every inline script on all 11 pages passes `node --check`. All pages were rendered headless at 375 px with no horizontal page scroll.

## Shared-file and server changes needed (not made; for the lead)
1. **`sw.js` PAGES:** add the new engine files so they are precached rather than only runtime-cached:
   - `/seismic/quake.js`, `/hole/drill.js`, `/wellsite/well.js`
   - `/geophys/wmm.js`, `/geophys/refr.js`, `/gravity/grav.js`
   - `/hydro/{flow,here,near}.js`, `/water/{here,near,wq}.js`, `/pumping/{here,near,wells}.js`
   - `/exploration/{here,near}.js`, `/resource/{calc,here,near}.js`, `/processing/{here,near,pan}.js`
2. **`site/_server/gravity_model.py`** (proposal, stdlib only, never deployed): builds one-degree gravity-anomaly squares from the USGS US grids. A local run gave 1,306 squares, 25 MB. Run it once on the server to make the gravity anomaly lookup live.
3. **`compass/index.html`** should use `/geophys/wmm.js` for declination and stop relying on the flag-only `Magnetometer` (audit §0). hole already reads declination from `/geophys/wmm.js`.
4. **USGS Water Data API:** no key is used. Unauthenticated requests are rate-limited per IP. If usage grows, a cached server proxy should replace direct calls. The old USGS statistics service behind the hydro percentile is scheduled for retirement; see hydro.
5. **Process note:** some build agents used the Claude-in-Chrome browser tools during visual checks. Check that no stray tabs were left open on the founder's PC.

## Platform limits stated on screen (unchanged physics, from the audit)
- No gravimetry from a phone.
- No magnetometer on iPhone web, and only behind a flag on Android web.
- No refraction timing from a phone.
- No downhole survey.
- No water-level sensing from the barometer.
- Phones detect only strong nearby shaking.

---

## seismic (commit c6fb8ba)

**What changed**
- **HERE, NOW card, on opening.** Lists every earthquake of M1.5 or more within 250 km in the last 30 days, from USGS ComCat merged with EMSC (duplicates removed if within 20 s and 60 km).
  - For each event: the intensity predicted at the user's spot, with a dial from I to X in USGS ShakeMap colours, the verdict word (NOT FELT … EXTREME), always shown as "PREDICTED, NOT MEASURED", and the one-sigma range.
  - Counts for the last 24 h and the last 30 days.
  - The nearest seismometer (EarthScope station service) with a link to its station page.
  - An event list with magnitude, place, time ago, depth, distance and direction, intensity here, the USGS "felt" report count, and a link.
- **The record here.** Earthquakes of M3 or more within 100 km since 1970 (USGS count first, then CSV; the minimum magnitude rises to 3.5 or 4 when there are more than 6,000 events).
  - Count, rate per year and the largest event.
  - b-value by maximum likelihood (Aki/Utsu), with its error (Shi & Bolt) and Mc by maximum curvature + 0.2.
  - A magnitude-frequency plot and the Gutenberg–Richter recurrence of M5+ and M6+, worded as a rate from the record, not a forecast, with a link to the USGS hazard toolbox.
- **Shake recorder** (`devicemotion`; the iOS permission is requested on the button tap).
  - Four steps: lay it flat → 20 s noise floor → 60 s record → verdict.
  - Live trace with the detection threshold drawn on it; threshold = max(5 × noise RMS, 1.2 × baseline peak).
  - Reports PGA in m/s² and % g. Above the threshold it also gives the intensity that acceleration would mean (Worden 2012), with a warning that footsteps and machinery register too.
  - Below the threshold it says "NOTHING ABOVE THE PHONE'S NOISE", with the threshold and the intensity it corresponds to, never "no shaking".
  - Beeps and vibration mark each step, and the result is marked in the journal.
  - "Compare with the USGS / EMSC list" looks for any catalogued event whose predicted S arrival falls within 60 s of the peak, and explains the catalogue delay.
- **Magnitude tab:** new card "magnitude from a mapped scarp" (Wells & Coppersmith 1994, from surface rupture length, maximum displacement and rupture area), with ± σ and a warning outside the data range.
- Offline: the last list per 0.1° cell and the record (refreshed weekly) are kept in localStorage, capped at 10 entries. Third-party lookups use 0.01°.
- Engine in `site/seismic/quake.js`.

**Sources** (all answered with `Access-Control-Allow-Origin: *` from Origin drnorrie.org, 24 Nov):
- USGS FDSN event (`/query` geojson + csv, `/count`).
- EMSC FDSN (`seismicportal.eu`).
- EarthScope station service (`service.earthscope.org/fdsnws/station`).
- Raspberry Shake station service timed out twice (40 s), so it is not wired.
- Formulas:
  - Allen, Wald & Worden 2012, J. Seismol. 16:409 (coefficients as in OpenQuake `AllenEtAl2012Rhypo`).
  - Worden et al. 2012, BSSA 102:204 (coefficients as in USGS ShakeLib `wgrw12`).
  - Wells & Coppersmith 1994, BSSA 84:974, Tables 2A/2B, read from the paper itself.
  - Aki 1965; Utsu 1966; Shi & Bolt 1982; Wiemer & Wyss 2000.

**Checks** (`node seismic/check.js`): **19/19 pass**.
- S−P 81.73 km; Mw 7.236.
- Wells & Coppersmith (SRL 100 km → 7.40; Landers 77 km → 7.27, against Mw 7.3).
- Worden: continuity at log PGA 1.57; 0.1 g → 5.77.
- Allen et al.: South Napa M6.0 at 20 km → 6.23 (DYFI there was about VI).
- Aki formula worked by hand 0.897; a synthetic b = 1.00 catalogue recovers 0.992 ± 0.019.
- Haversine LA–SF 559.1 km.
- A quiet record is not flagged; a 1.5 m/s² stomp is flagged.
- All 3 inline scripts pass `node --check`.
- Headless Edge at 375 px, Ventura: 144 quakes in 30 days, b = 0.95 ± 0.03 (Mc 3.3), Northridge M6.7 listed as the largest, no horizontal scroll.

**Unverified**
- The Allen 2012 and Worden 2012 coefficients were taken from implementations (OpenQuake, ShakeLib), not re-read in the papers.
- The Napa comparison is a plausibility check, not a published worked example.
- On a real phone, not yet checked: the sample rate (50–100/s expected) and the noise-floor numbers.

**Shared-file / server changes needed**
- Add `/seismic/quake.js` to `PAGES` in `sw.js` for precaching. It is runtime-cached on first load anyway.

**5-minute founder field test**
1. Open drnorrie.org/seismic/ with location on.
   - **Pass:** within 10 s the card shows the list. The top event matches earthquake.usgs.gov (time, magnitude, place). The dial and word show a predicted intensity.
2. Scroll to "THE RECORD HERE".
   - **Pass:** a count, the largest event (for Ventura, Northridge 1994 M6.7) and a b-value with ±.
3. Shake recorder: phone flat on a wooden floor, tap START, stay still for 20 s, then stomp at 1 m, 5 m and 10 m during the 60 s record.
   - **Pass:** noise RMS of about 0.01–0.05 m/s². Clear spikes at 1 m and 5 m, smaller with distance. "MOTION DETECTED" with a PGA.
4. Repeat without stomping.
   - **Pass:** "NOTHING ABOVE THE PHONE'S NOISE".
   - **Fail:** a quiet floor reported as motion.

## hole (commit 90820f9)

**What changed**
- **HERE, NOW card: the collar where you stand.**
  - The position averaged by mark.js, refreshed every 4 s while it tightens. Shown as UTM (zone, E, N) and lat/lon, with an accuracy ring and the verdict COLLAR FIX GOOD (±5 m or better) / FAIR (±15 m or better) / POOR.
  - Height from GPS (with its ±), or the Open-Meteo terrain model when the GPS gives none.
  - The rock unit underfoot (Macrostrat).
  - USGS groundwater wells within about 11 km: count, median and deepest drilled depth, and the 6 nearest with depth in m and ft, aquifer, year and a link to the waterdata page.
  - "Use as the collar below" fills collar E/N/RL and runs the desurvey. "Mark collar in journal". "Check a place".
- **Rig alignment card (the audit's top upgrade).**
  - Step 1 is an end-for-end reversal check of the accelerometer: two 4 s readings that separate the surface tilt from the sensor offset.
  - Step 2 reads the dip on the mast or rod: 5 s, with mean, SD and SE. A reading is rejected if its spread is over 0.5°.
  - Step 3 reads the azimuth by sighting from 5–10 m behind the rig: `webkitCompassHeading` on iOS or `deviceorientationabsolute` on Android, with a circular mean and SD.
  - Magnetic declination is filled automatically from WMM2025 (`/geophys/wmm.js`); Ventura gives 11.6° E.
  - Verdict: SET-UP MATCHES / DIFFERS FROM THE PLAN, with the difference and its ±.
  - "Put this set-up into the survey" writes the 0 m station. Beeps at each step; the result is marked in the journal.
- **New "Plan a hole" tab:** collar to target gives azimuth, dip and length, with the grid-convergence and magnetic caveat, and feeds the planned values into the rig check.
- Engine in `site/hole/drill.js`.

**Sources**
- USGS Water Data OGC API `monitoring-locations` (CORS `*`, about 15 kB per query using `properties=`).
- Macrostrat `geologic_units/map` (CORS `*`).
- Open-Meteo elevation (CORS `*`).
- WMM2025 from the geophys tool.
- Formulas:
  - Inclinometer tilt asin(g_y/|g|) and two-position reversal (Analog Devices AN-1057).
  - Circular statistics (Mardia & Jupp 2000).
  - The page's own minimum curvature, unchanged.

**Checks** (`node hole/check.js`): **20/20 pass.** It runs the page's own inline desurvey code:
- Audit cases: vertical hole TVD 100.0; −60° east → E 50.0, TVD 86.60.
- A constant-build arc against the exact arc geometry (8.7045 m N).
- True thickness 10.0 / 5.0 / 10.0 m.
- Tilt of 30° and independence from roll.
- Reversal arithmetic; circular mean across north (358°, 4° → 1°).
- Planned hole 45° / −45° / 200 m.
- Inline scripts pass `node --check`. Headless 375 px: no horizontal scroll; 43 wells and "Alluvial fan deposits" shown for Ventura.

**Unverified**
- Not yet tried on a phone: the dip accuracy (target ±0.5°, field pass ±1°), the compass behaviour near steel, and iOS `requestPermission` for both motion and orientation.
- USGS well depths are as recorded (ft); some are depth of hole, some of the well.

**Shared-file / server changes needed**
- Add `/hole/drill.js` to `sw.js` `PAGES`.
- hole loads `/geophys/wmm.js` (the geophys tool's file). If that file were ever renamed, the declination field falls back to manual entry.

**5-minute founder field test**
1. Open drnorrie.org/hole/ outdoors.
   - **Pass:** a UTM E/N appears within 15 s and the ± ring tightens to ±5 m or better within a minute (word "COLLAR FIX GOOD"). The wells list shows depths. Ventura: about 40 wells, median about 150 m.
2. Tap "Use as the collar below".
   - **Pass:** collar E/N/RL filled and the desurvey drawn.
3. Rig card: tap reading 1 on a table, turn the phone end for end, tap reading 2. Then prop the phone along a 30° set square (or a book propped at a measured angle) and read the dip.
   - **Pass:** 30 ± 1° (shown as −30.0).
4. Walk 10 m from cars, point the top of the phone at a known landmark bearing and read the azimuth.
   - **Pass:** within ±5° of the map bearing, and the declination field shows about 11.6.

## wellsite (commit 1118161)

**What changed**
- **HERE, NOW card.**
  - The published stratigraphic column below the user (Macrostrat units, `response=long`), drawn as a coloured strip column with depth ticks.
  - The display number is the total maximum thickness (Ventura: 5,720 m, 10 units), with the min–max range.
  - Each unit's name, lithology, age and thickness range; economic tags (e.g. aquifer) in the verdict word.
  - California oil and gas wells within 3 km from CalGEM WellSTAR: count by status, oil field name, nearest well (lease, number, type, operator, field, spud year, API) and the 6 nearest.
  - Outside California it states that only California is wired.
  - Buttons: put the field into the header, mark in journal, check a place.
- **Lag calculator (audit upgrade 5).**
  - Inputs: bit depth, hole, pipe and collars, optional casing ID/shoe, triplex liner, stroke, efficiency, SPM.
  - Outputs: pump output, annular volume (bbl and m³), lag in minutes and strokes, the depth now at the shaker (from ROP).
  - From a measured carbide lag, it gives the washout volume and the average open-hole diameter.
- **Tray photos (audit upgrade 1).** White-light and UV photos per interval, resized to 1000 px JPEG, kept in IndexedDB with depth and time, shown as tap-to-download thumbnails and marked in the journal. Stated: a record of the evidence, not a fluorescence measurement.
- **Defect fixed: the LAS round trip lost data.**
  - Import rebuilt every interval as mid-depth ± median step and set every lithology to "Sandstone 100".
  - Export now writes STEP 0 when intervals are irregular (LAS 2.0 rule).
  - Import now restores the exact intervals, lithology %, description and show from the `~Other` lines this tool writes.
- **Defect fixed:** pre-existing 4 px horizontal scroll at 375 px (`.grid>div{min-width:0}`).
- The intro now says what leaves the phone: only the position, rounded to about 1 km for the card; never the log.

**Sources**
- Macrostrat `units` (CORS `*`, CC-BY 4.0).
- CalGEM WellSTAR ArcGIS REST (`gis.conservation.ca.gov/.../WellSTAR/Wells/MapServer/0/query`, CORS echoes the origin). The WellFinder page returns 403 to scripts, so the on-screen link goes to CalGEM's Online Data page.
- Formulas from Lapeyrouse, *Formulas and Calculations for Drilling, Production and Workover* (2002): annular capacity (Dh² − Dp²)/1029.4 and triplex 0.000243·d²·L·eff.

**Checks** (`node wellsite/check.js`): **25/25 pass.** It runs the page's own `ratios`, `buildLAS` and `importLAS`:
- Haworth audit case: Wh 15.254, Bh 13.75, Ch 0.6.
- LAS round trip with unequal intervals: depths, lithology, description, show and gas identical; STEP 0 when irregular, 10 when equal.
- Annular capacity 12.25 × 5 in = 0.1215 bbl/ft; triplex 6 × 12 in = 0.104976 bbl/stroke.
- Lag arithmetic.
- The check caught one bug in my own edit (an undeclared variable), fixed before commit.
- Headless 375 px: no horizontal scroll.

**Unverified**
- **The Haworth interpretation text is unverified:** when Wh is in the gas range (0.5–17.5) but Bh < Wh, the existing code says "oil". Common summaries describe that case as wet gas / condensate. I could not reach SPE 12914 to confirm, so I left it unchanged. Read the paper before it is relied on.
- Pixler ratios are not added (zone limits not re-verified).
- The LAS 2.0 "STEP = 0 when irregular" rule is from my knowledge of the CWLS spec; I did not re-read it.
- Macrostrat thicknesses are for the column polygon, not the exact spot (stated on screen).

**Shared-file / server changes needed**
- Add `/wellsite/well.js` to `sw.js` `PAGES`.

**5-minute founder field test**
1. Open drnorrie.org/wellsite/ in Ventura.
   - **Pass:** the column strip and the unit list appear (Ventura: 10 units, about 5,700 m). Wells within 3 km are listed with status and API; the field shows "Ventura" or a neighbouring field.
2. Load demo well → Export LAS 2.0 → Clear → Import that file.
   - **Pass:** the alert says intervals were restored, and the table matches the demo (depths, lithology, gas).
3. Lag card with the defaults → Lag.
   - **Pass:** 0.0997 bbl/stroke, 357.1 bbl, 35.8 min.
4. Set top 1820 / base 1830, tap "Tray, white light" and take a photo.
   - **Pass:** a thumbnail labelled 1820–1830 appears and stays after closing and reopening the browser.


---

## geophys — Shallow geophysics (commit 07c9735)

**What changed**
- New **HERE, NOW** card at the top, in the #here visual language. When the page opens it shows the expected magnetic field at the user's position and today's date, computed on the phone from **WMM2025**, which is embedded as `site/geophys/wmm.js`. It works offline.
  - Big number: total field F in nT, the value a proton or Overhauser magnetometer is tuned to. Verdict: "TUNE TO 45,900 nT", or a warning in the NCEI caution zone or blackout zone.
  - Declination: shown with its 1σ error, plus a small true-north and magnetic-north rose.
  - Inclination, H and Z: each with the WMM2025 1σ uncertainty.
  - A gauge running from the equator value (20k) to the pole value (70k).
- **Independent second model.** The card asks the BGS IGRF-14 web service for the same spot (rounded to 0.01°). It then shows the difference between the two models and whether that difference is inside the stated uncertainty. The result is cached in localStorage.
- **Phone magnetometer test** (base, then target, then verdict, with a beep and vibration at the start and end of each read).
  - Each read is 10 s at 10 Hz through the Generic Sensor `Magnetometer`, giving the median and a scatter of 1.4826 × MAD.
  - Base reading against WMM: "anomalous" only if the difference exceeds 2,000 nT + 3σ, because the phone's zero can be off by up to ±2,000 nT.
  - Target minus base: "STRONG MAGNETIC ANOMALY" only if the difference exceeds 1,000 nT + 3σ_combined. Otherwise the verdict is "NO ANOMALY THIS PHONE CAN SEE", and the threshold is shown in nT.
  - Where the browser exposes no magnetometer (every iPhone, and Android without the flag), one plain sentence says so and states that nothing was measured.
- **Reversed refraction (dipping refractor):**
  - Inputs: picks from both ends.
  - Outputs: true V2, dip and its direction, vertical depth under A and B, the harmonic-mean shortcut, and the reciprocal-time check (a warning appears if the two times differ by more than 3 ms).
  - A worked-example button builds the picks from a known model.
- **GPS stamp of the line:** "I am at A" and "I am at B" give the line length (± from the GPS accuracy) and the true bearing. The line is marked into the journal.
- Journal: the field result, the phone readings and the refraction result all go to `NMARK.set`.
- Position: `NMARK.pos()` if acc < 200 m, otherwise geolocation. "Check a place" lets the user type latitude and longitude, and the last place is reused when location is off.
- localStorage keys `norrie.geophys.*`, capped at 6 entries.
- New files: `geophys/wmm.js` and `geophys/refr.js` (pure functions shared by the page and the check).

**Sources (all named on screen)**
- WMM2025 coefficients `WMM.COF` (NOAA NCEI / BGS, public domain), from https://www.ncei.noaa.gov/products/world-magnetic-model. Embedded, so no CORS question arises.
- WMM2025 error model, https://www.ncei.noaa.gov/products/world-magnetic-model/accuracy-limitations-error-model: X 137, Y 89, Z 141, H 133, F 138 nT; I 0.20°; D = √(0.26² + (5417/H)²)°, 1σ. Blackout zone H < 2,000 nT; caution zone 2,000-6,000 nT.
- Technical report: Chulliat et al. 2025, doi:10.25923/prbc-s316.
- BGS IGRF-14 service, `https://geomag.bgs.ac.uk/web_service/GMModels/igrf/14/?latitude=&longitude=&altitude=0&date=&format=json`. **CORS `*` verified on 25 Nov 2026.**
- Refraction: Telford, Geldart & Sheriff 1990, *Applied Geophysics* 2nd ed. §4.3; Lowrie 2007 §3.6.
- Robust statistics: Rousseeuw & Croux 1993.
- Phone magnetometer limits (about 150 nT resolution, about 200 nT scatter, ±2,000 nT drift): from the audit's sources (AGU 2012; IEEE Access 2018).

**Checks** (`node geophys/check.js`: **ALL PASS, 143 checks**)
- WMM2025 against all **100 official test points** (WMM2025_TestValues.txt). Worst differences: D 0.005°, I 0.005° (the test file rounds both to 0.01°), H 0.001 nT, Z 0.000 nT, F 0.000 nT.
- Cross-model check at Ventura (34.28, −119.29), 24 Nov 2026: WMM 45,857 nT, D 11.583°, I 58.711°. BGS IGRF-14 gives 45,862 nT, 11.585°, 58.725°, a difference of 5 nT.
- Wenner a = 10 m, 100 mV, 50 mA: 125.66 Ω·m (audit field test).
- Schlumberger K(10, 1) = 155.51 m.
- Archie: F = 25; 2.5 Ω·m at Sw = 1; 10 Ω·m at Sw = 0.5.
- Audit refraction test: V1 2000 and V2 5000 m/s, with intercept and crossover depths both 7.64 m.
- Exact two-layer synthetic (V1 500, V2 1500, z 5 m): depth recovered to 0.01 m.
- Reversed line: four forward models (dips −8° to 12°) inverted back to V1 ±0.5 m/s, V2 ±0.2 %, dip ±0.05° and depths ±0.02 m, with reciprocal times equal.
- Median and MAD; haversine (1° of meridian = 111,195.08 m); bearings.
- D-uncertainty formula and blackout zone.
- `node --check` on all 3 inline scripts plus wmm.js, refr.js and check.js: OK.
- Browser check at 375 px: no horizontal scroll, the field renders, the IGRF cross-check returns, and the refraction demo solves (3000 m/s, 5.0°, 6.02 / 14.42 m).

**Unverified items**
- The NCEI page renders the declination term as "0.262". I read it as 0.26² (superscript lost), consistent with the WMM2020 form. Confirm against the WMM2025 technical report PDF.
- The magnetometer procedure has not been run on a real Android phone with the flag set, and no browser here exposed the sensor. The thresholds rest on the published phone figures and have not been measured by us.
- The reversed-refraction solution is verified by forward modelling, not against a published field data set.

**Shared-file / server changes needed**
- `sw.js`: add `/geophys/wmm.js` and `/geophys/refr.js` to `PAGES` so they are precached. The runtime cache already keeps them after the first visit.
- `compass/` (another group): it should use `NWMM.field()` from `/geophys/wmm.js` for declination, and should stop failing silently on `new Magnetometer()`.
- The native app needs a small plugin (CoreMotion `CMDeviceMotion` calibrated field) so iPhone users can run the magnetometer test.

**5-minute founder field test**
1. Open drnorrie.org/geophys/ outdoors and allow location.
   - **Pass:** within 3 s, a total field of about 45,800-45,900 nT for Ventura, with declination about 11.6° E and inclination about +58.7°.
   - The "SECOND MODEL" line differs by under 138 nT and under 0.5°.
2. Compare with https://www.ngdc.noaa.gov/geomag/calculators/magcalc.shtml (WMM, same coordinates).
   - **Pass:** F agrees within 5 nT and D within 0.05°.
3. Airplane mode, then reload.
   - **Pass:** the field still appears. The IGRF line shows the saved value or "not reached".
4. On iPhone, look at the magnetometer section.
   - **Pass:** the orange "THIS BROWSER GIVES NO MAGNETOMETER" sentence appears, and no number is invented.
5. Refraction tab: tap "Fill a worked example", then "Solve the reversed line".
   - **Pass:** true V2 3000 m/s, dip 5.0° deepening from A toward B, 6.02 m under A, 14.42 m under B, and reciprocal times 56.4 / 56.4 ms.
6. Tap "I am at A", walk about 30 paces, then tap "I am at B".
   - **Pass:** the length is within ±10 m of the paced distance, and the bearing matches the compass (plus declination) within about 10°.


---

## gravity — Gravity and magnetics (commit 181ee3f)

**What changed**
- New **HERE, NOW** card at the top, in the #here visual language.
  - When the page opens it shows the **theoretical gravity at the user's latitude and height** on WGS84. The big number is in m/s², with mGal given as the verdict line.
  - A gauge runs from the equator value (9.780) to the pole value (9.832).
- Three tiles:
  - **On the ellipsoid:** closed-form Somigliana.
  - **Your height:** second-order WGS84 height term, beside the linear 0.3086 mGal/m figure and the local gradient.
  - **Bouguer slab:** 2,670 kg/m³ at that height.
- Height comes from the Open-Meteo elevation API (Copernicus 90 m DEM, coordinates rounded to 0.01°). The fallback is GPS altitude, labelled as ellipsoidal, with its stated accuracy.
- The height error is converted to mGal on screen: ±10 m becomes ±3.1 mGal.
- **Measured anomaly near you:**
  - The card fetches the one-degree square `/grav/t/{lat}_{lon}.json` and shows the USGS complete Bouguer and isostatic residual anomaly at the nearest grid point within 6 km, with its distance.
  - Until the server holds the squares, it says plainly that the data is not available yet. It links the USGS gravity map (US) and BGI WGM2012 (worldwide).
- **Accelerometer against theory, 20 s** (steps, beeps and vibration):
  - The phone lies flat. On iOS, `DeviceMotionEvent.requestPermission` is requested on the button tap.
  - The check records the mean |accelerationIncludingGravity| ± standard error, the SD (noise) and the screen-axis flatness.
  - It compares the result with theory, giving the % and the difference in mGal.
  - It is labelled **"This calibrates the sensor; it is not gravimetry"**, with the numbers: noise 0.01-0.07 m/s² is 1,000-7,000 mGal, against anomalies of 1-50 mGal and a gravimeter resolution of 0.001 mGal.
  - Any run with SD over 0.08 m/s² is rejected as "phone moved".
- **Audit defect fixed (GPS autofill):** the "Fill the reduction below" button fills latitude and height into the reduction tab and latitude into the Eötvös calculator, with the height-error warning shown.
- The Magnetics tab's field strength is filled with the WMM2025 F for the user's spot, with a link to /geophys/.
- Marking into the journal goes through `NMARK.set`. It records normal gravity, height and source, slab, the USGS anomaly and the phone result.
- localStorage keys `norrie.gravity.*`, capped at 6 entries.
- Text correction: Bouguer gradient 0.1119 → **0.1120 mGal/m** (2πGρ with G = 6.67430e-11 gives 0.11197).

**Sources**
- WGS84: NIMA TR8350.2, 3rd ed. 2000, eq. 4-1 and 4-3, with Table 3.4 constants.
- GRS80 (existing tab): Moritz 2000, J. Geodesy 74:128.
- Free-air gradient: Heiskanen & Moritz 1967 eq. 2-124.
- Eötvös: Glicken 1962, via Telford et al. 1990.
- Open-Meteo elevation, `https://api.open-meteo.com/v1/elevation?latitude=&longitude=`. **CORS `*` verified.**
- USGS gravity grids of the conterminous US: https://mrdata.usgs.gov/gravity/ (Kucks 1999 in Phillips, Duval & Ambroziak 1993, USGS DDS-9). These are 4 km grids, NAD27, in mGal.
  - **No browser access:** the WMS layers are `queryable="0"`, and the xyz.gz grids are download-only.
- ICGEM (EGM2008/WGM2012 point calculation): **no CORS header** (302 to an HTML form), so it cannot be used from the page.
- **Server module proposal: `site/_server/gravity_model.py`** (Python stdlib only, NOT deployed). It builds `/grav/t/{lat}_{lon}.json` from the USGS bouguer.xyz.gz and isograv.xyz.gz files.
  - I ran it locally into the scratchpad: **1,306 squares, 728,657 points, 25 MB**, built in under a minute.
  - Ventura's nearest point (1.8 km away): Bouguer −78 mGal, isostatic −66 mGal.
  - USGS returns 403 to the default Python user agent, so the script sends a generic browser user agent.

**Checks** (`node gravity/check.js`: **ALL PASS, 33 checks**)
- WGS84 Somigliana: equator 9.7803253359 and both poles 9.8321849378 m/s², to 2e-10 (TR8350.2 Table 3.4).
- GRS80 tab: equator, pole, and 45° = 9.806199203 (Moritz 2000), which is 980,619.92 mGal (audit test). WGS84 and GRS80 differ by 0.14 mGal at 45°.
- Free-air gradient against Heiskanen & Moritz at 0-90° (every 15°): agreement within 1.5e-5 mGal/m (their constants are GRS67).
- At 45°: 0.30855 mGal/m.
- 1,000 m: the second-order decrement is 308.48 mGal, against 308.6 mGal from the linear gradient. The h² term is +0.072 mGal.
- Bouguer slab at 2,670 kg/m³ and 100 m: 11.197 mGal (audit 11.20).
- Eötvös: 10 kn east at the equator gives 75.443 mGal; Glicken's formula gives 75.445.
- Sphere half-width factor: 1.3048, with the half-amplitude property verified exactly. Cylinder: half-width = depth.
- Magnetisation: J = κB/μ0 = 1.90986 A/m (κ 0.05, 48,000 nT).
- Mean, SD and SE statistics.
- `node --check` on all inline scripts plus grav.js and check.js: OK.
- Browser check at 375 px:
  - No horizontal scroll.
  - Ventura: 9.79665 m/s² at 25 m.
  - Anomaly line from a locally built square: "−78 mGal Bouguer · −66 isostatic". The temporary square was removed after the check.
  - Fill button works.

**Unverified items**
- The accelerometer check has not been run on a phone here (desktop has no sensor). Its 0.08 m/s² "phone moved" threshold is my choice, based on the published 0.01-0.07 m/s² noise.
- Browsers report GPS altitude above the ellipsoid. The geoid separation (up to about ±100 m worldwide, about −35 m in California) is not removed in the GPS-only fallback, which could add up to about 30 mGal of error there. The primary path (Open-Meteo, height above sea level) is not affected.
- The USGS grid is a 1993-1999 compilation. Its accuracy per cell is not stated on screen beyond "4 km grid, regional".

**Shared-file / server changes needed**
- Server: review and run `_server/gravity_model.py` once on the server's static root, so that `/grav/t/*.json` is served. The tiles are static and total 25 MB.
- `sw.js`: add `/gravity/grav.js` and `/geophys/wmm.js` (gravity loads both) to `PAGES`.

**5-minute founder field test**
1. Open drnorrie.org/gravity/ at home and allow location.
   - **Pass:** within 3 s, about 9.7966 m/s² for Ventura (979,66x mGal).
   - The height tile says about 25 m "above sea level, from the terrain map", and the message states ±3.1 mGal per 10 m.
2. Compare with any online WGS84 normal-gravity calculator, or the GRS80 tab below (the reduction tab's normal gravity at the same latitude).
   - **Pass:** agreement within 0.2 mGal (WGS84 vs GRS80).
3. Lay the phone on a firm table and tap START (allow motion on iPhone). Do not touch it for 20 s.
   - **Pass:** two beeps, then a reading of 9.7-9.9 m/s² with a standard error, a difference in % and mGal, and the words "not gravimetry".
   - Pick the phone up and repeat. **Pass:** "PHONE MOVED: RESULT NOT USABLE".
4. Tap "Fill the reduction below".
   - **Pass:** latitude and height appear in the reduction tab with the 3.1 mGal warning. The Magnetics tab's field strength reads about 45,857 nT.
5. Anomaly line before the server module is deployed.
   - **Pass:** "not available yet" with the USGS and BGI links, and no number shown.
   - After deployment: **Pass:** about −78 mGal Bouguer for Ventura, nearest point under 4 km away.


---

## exploration — Geochemical exploration (commit a96c189)

**What changed**
- **HERE, NOW card** at the top, in the #here visual language: a ring of mineral records within 25 km by status (producer, past producer, prospect, occurrence, unknown), a verdict word in colour (MINED DISTRICT / MINERALISED GROUND ON RECORD / INDUSTRIAL MINERALS ONLY / NOTHING ON RECORD), three tiles (count, closest record, rock unit underfoot), commodity chips, the 8 nearest records (name, commodities in words, status, distance and bearing, link to the USGS record), and a pathfinder line for the commonest metal (from the tool's own pathfinder table). Also "Check a place" (lat/lon), "Mark this in the journal" (NMARK.set + NMARK.record) and "Look again here".
- **GPS sample log**: "Drop sample here" stores ID, medium, note, position, accuracy and time (localStorage `norrie.exploration.samples`, 500 cap), marks the journal, auto-increments the ID, exports CSV, and draws a north-up map with a scale bar. Pasting "ID, value" assays colours points above the robust threshold (needs 8 or more assays).
- **Censored values** in the threshold tab: "<5" entries and values at or below the DL box are either replaced by DL/2 or dropped. The choice is named on screen and counted ("below detection: n of N, treated as ...").
- New files: `exploration/near.js` (the shared data module: MRDS + GA + Macrostrat, cache, position, ring; an identical copy sits in resource/ and processing/), `exploration/here.js`, `exploration/check.js`.
- Offline: the last 8 places per tool are cached (each under 160 kB). With no connection, the nearest cached place within 5 km is shown, labelled with its date.
- Privacy: every lookup is rounded to 0.01°.

**Sources (CORS checked 24-25 Nov 2026 from Origin https://drnorrie.org)**
- USGS MRDS WFS 1.1.0, `https://mrdata.usgs.gov/services/wfs/mrds?...&bbox=lonmin,latmin,lonmax,latmax`: `access-control-allow-origin: *`. It returns GML only (outputFormat=json is refused) and is parsed with DOMParser. The USGS MRDS page says "As of 2011, USGS has ceased systematic updates to MRDS"; the app says so on screen.
- Geoscience Australia WFS 2.0 `erl:MineralOccurrenceView` (outputFormat=application/json): `Access-Control-Allow-Origin: *`. It is used only inside an Australian bounding box.
- Macrostrat `geologic_units/map`: `Access-Control-Allow-Origin: *` (CC-BY 4.0).
- MRDS commodity code names: 74 codes, each checked against the name USGS prints on a live record carrying that code. Surprises found this way: GRT = granite (not garnet), ABR_G = garnet, MG = magnesite, TI_M = titanium metal.

**Checks** (`node exploration/check.js`: 13 passed, 0 failed). It runs the page's own inline script in a sandbox.
- Built-in demo: robust threshold 19.93 is below mean+2sd 99.01; all five high values (63, 74, 96, 148, 212) are flagged. 21 is also flagged as the top of the background tail. mean+2sd flags only 2 values.
- MAD-to-sigma constant 1.4826 = 1/Φ⁻¹(0.75).
- Duplicate precision equals the Stanley & Lawie (2007) CV_RMS: 6.33 % on the demo pairs.
- Censoring: DL/2 and drop modes behave as described.
- Grid detection: expected hits 4.8; P(≥2) = 0.95227.
- Haversine: 111.195 km per degree at the equator; Big Ben to the Statue of Liberty 5574.8 km.
- Code names: ABR_G and GRT confirmed.
- Live browser test (localhost, 375 px iframe, no horizontal page scroll):
  - Ventura 34.45, −119.30: 37 records, MINERALISED GROUND ON RECORD (4 uranium occurrences). The list includes Wheeler Gorge Quarry. Unit: Sespe Formation.
  - Kalgoorlie −30.75, 121.47: MRDS plus GA, 262 records, MINED DISTRICT, nearest Mt. Charlotte (Producer, gold).
- `node --check`: 2 inline scripts plus near.js, here.js and check.js, 0 failures.

**Unverified / limits**
- MRDS positions and statuses come from old reports. The app says "can be well off" and that the status describes the record, not today's permit. No accuracy number is claimed.
- The pathfinder suggestion is based on the commonest metal only. Deposit style is not in the WFS view, and the app says so (for example, Ventura uranium is shown with the table's only uranium style, unconformity).
- MRDS maxFeatures is 600. When it is hit, the card says the count is incomplete.
- Not run on a real phone: GPS sample drop, the journal mark and CSV download on iOS Safari.

**Shared-file / server changes needed:** none. MRDS answers directly from the browser, so no server module was written. An optional all-commodity 1-degree square cache (like /rad/t) would only add speed and first-use offline cover. I judged it not worthwhile now.

**5-minute founder field test**
1. Open drnorrie.org/exploration/ at home in Ventura with location allowed. **Pass:** within about 10 s the card shows a record count, a coloured verdict word and a list that includes "Wheeler Gorge Quarry". Tap one record: the USGS page opens with the same name and commodity.
2. Type 39.26 and −121.02 and tap Check a place. **Pass:** "MINED DISTRICT" with gold as the top chip.
3. Sample log: tap Drop sample here twice, a few metres apart. **Pass:** S001 and S002 appear with positions and ±m accuracy, the ID advances, two dots show on the map, and the journal has two new entries. Export CSV. **Pass:** the file opens with both rows.
4. Threshold tab: add "<5 <5 <5" to the demo and choose DL/2. **Pass:** "below detection 3 of 51, treated as half the detection limit (DL/2)" is shown.
5. Turn on airplane mode and reload. **Pass:** the Ventura result returns from the saved copy, with its date.


---

## resource — Resource estimation (commit 79cb8be)

**What changed**
- **HERE, NOW card: "what has been mined near here."** Producers and past producers within 25 km from USGS MRDS (and Geoscience Australia in Australia).
  - Ring by status over all records, with the number of mines in the centre.
  - Verdict word: METAL MINES ON RECORD / PAST METAL PRODUCTION / QUARRIES AND PITS ONLY / NO PRODUCTION ON RECORD.
  - Tiles for the count (metal vs quarry), the nearest mine and the unit underfoot (Macrostrat).
  - Chips showing what was produced, and a list of mines with metal mines first.
  - Check a place, and a Mark in the journal button.
  - States that "Producer" means producing when the record was made.
- **New tab "Check an announcement"** (now the first tab). Paste from/to/grade and it gives:
  - the length-weighted grade, the top-cut grade (with the number capped), and the straight average labelled wrong;
  - grade × length, and the share of the metal in the best sample, shown as a ring with verdict EVENLY CARRIED / TOP-HEAVY / CARRIED BY ONE SAMPLE;
  - the grade without the best sample;
  - true thickness from hole dip and azimuth against body dip and dip direction (vector method), with a warning below 30° incidence;
  - whether a typed "reported grade" is reproduced, or matches only the top-cut figure or a straight average.
- **New tab "Metal equivalent"**: AuEq or CuEq from Au, Ag, Cu, Zn and Pb with explicit prices and recoveries. The figure is shown with and without recoveries, plus the difference. The prices are labelled "examples, not today's", and the date they were typed is shown.
- mark.js is now loaded on this page (it was missing).
- New files: `resource/near.js` (identical copy), `resource/calc.js` (pure functions), `resource/here.js`, `resource/check.js`.

**Sources:** USGS MRDS WFS, Geoscience Australia WFS and Macrostrat, as in exploration (all CORS `*`, verified). JORC Code 2012 Clause 50 (metal equivalents must state prices and recoveries). The true-thickness construction is standard (Marjoribanks 2010, Geological Methods in Mineral Exploration and Mining, ch. 7).

**Checks** (`node resource/check.js`: 17 passed, 0 failed)
- The page's own composite gives 1.456 g/t over 7.0 m, and a straight average of 2.263 (shown only as wrong).
- Top cut 5 gives 1.199 g/t.
- The audit reproduces both figures. Best-sample share 42.2 %; without the best sample 0.906 g/t.
- True thickness:
  - vertical hole, flat body: 10.0 m;
  - vertical hole, body dipping 60°: 5.0 m;
  - −60 hole into a vertical body: 5.0 m;
  - hole perpendicular to the body: 10.0 m.
- Break-even cut-off 0.7556 g/t, matching the hand calculation.
- AuEq hand-worked: Au 1.2 g/t, Ag 15, Cu 0.4 % gives 1.864 g/t with recoveries and 1.936 without. 1 % = 22.046 lb/t.
- Browser (375 px, no page overflow):
  - Ventura: QUARRIES AND PITS ONLY, 27 mines.
  - Grass Valley 39.26, −121.02: METAL MINES ON RECORD, 150 mines, gold first.
- `node --check`: 3 inline scripts plus the new js files, 0 failures.

**Unverified / limits**
- MRDS gives no tonnage or grade in the WFS view. The card says to open the record for those.
- No live metal prices, deliberately; prices are typed by the user.
- True thickness assumes a planar body.
- Not tested on a real phone.

**Shared-file / server changes needed:** none.

**5-minute founder field test**
1. Open /resource/ in Ventura. **Pass:** the HERE card shows "QUARRIES AND PITS ONLY" (or a metal verdict if a metal producer is within 25 km), with a mine count and a list of named pits and quarries with distances.
2. Check a place: 39.26, −121.02. **Pass:** "METAL MINES ON RECORD", with gold the top chip.
3. "Check an announcement" with the built-in demo:
   - **Pass:** length-weighted 1.456 g/t, top cut 1.199 g/t, best sample holds 42 %.
   - Type 2.26 in "reported grade". **Pass:** the page says it matches a straight average, the wrong calculation.
   - Set hole dip −90 and body dip 60. **Pass:** true thickness 3.50 m (50 % of 7.0).
4. Metal equivalent, default inputs. **Pass:** AuEq 1.86 g/t with recoveries and 1.94 without.
5. Composite tab demo. **Pass:** 1.456 g/t over 7.0 m, unchanged from before.


---

## processing — Ore processing (commit 8cf7a16)

**What changed**
- **HERE, NOW card: placer and heavy-mineral context.** It covers MRDS (and Geoscience Australia) records within 25 km whose commodities a pan or sluice can catch: gold, PGE, tin, tungsten, titanium, zircon, REE, thorium, garnet, gems, chromium, Nb/Ta, mercury.
  - Ring by status, with the heavy-mineral count in the centre.
  - Verdict: PLACER GOLD ON RECORD (a gold record whose name contains placer, bar, gravel, dredge, sand or beach), GOLD ON RECORD NEARBY, HEAVY MINERALS ON RECORD, or NO PLACER RECORD NEARBY.
  - Tiles for gold records (how many have a placer-type name, how many produced), the nearest gold record, and the unit underfoot. The unit tile tells the user whether young gravels are mapped there (age ≤ 2.58 Ma or alluvial words) or to look in the stream gravels instead.
  - List with gold and placer-named records first. It notes that claims and land status are not shown.
- **New first tab "Pan and sluice".**
  - Gold colours are counted in 5 width classes (geometric middles 0.18, 0.35, 0.71, 1.41 and 2.8 mm), or a weighed mass in mg is entered instead.
  - Flake thickness ÷ width (default 0.25, editable and stated as an assumption) and fineness (default 850, which gives density by ideal Au-Ag mixing) are inputs.
  - Volume: pans, pans per bucket, bucket litres, and swell (loose ÷ in place). Swell can be typed (default 1.20) or measured by digging a hole of known volume; the procedure is on screen.
  - Outputs: mg per pan, g/m³ in place (headline), g/yd³, and g/m³ loose.
  - Uncertainty: an exact Garwood 95 % Poisson range on the count, plus the effective particle number n_eff = (Σm)²/Σm² and a 95 % range that allows for flake sizes (labelled an approximation).
  - Verdict ring "effective / 20" with ENOUGH GOLD TO GRADE (≥20), INDICATIVE ONLY (5-19) or TOO FEW TO GRADE (<5), following Clifton et al. 1969.
- **Concentration criterion presets**: gold, cassiterite, garnet and magnetite against quartz in water.
- The CC 1.5-1.75 band was corrected from 1.5 mm to 1.7 mm (Wills & Finch table; see the unverified items).
- New files: `processing/near.js` (identical copy), `processing/pan.js` (pure), `processing/here.js`, `processing/check.js`.

**Sources**
- USGS MRDS WFS, Geoscience Australia WFS and Macrostrat (CORS `*`, verified).
- Clifton, Hunter, Swanson & Phillips 1969, USGS Prof. Paper 625-C (https://pubs.usgs.gov/pp/0625c/report.pdf). Read: "the precision afforded by 20 particles per sample is deemed sufficient for most purposes"; particle-size variability is a major cause of imprecision.
- Garwood 1936 exact Poisson interval.
- Taggart (1945) concentration criterion bands, via Wills & Finch 2016.
- Bond 1961.

**Checks** (`node processing/check.js`: 24 passed, 0 failed)
- Plant formulas:
  - two-product f 2, c 20, t 0.2: recovery 90.909 %, mass 9.091 %;
  - Bond: Wi 15, F80 10000, P80 100 gives 13.5 kWh/t;
  - CC gold/quartz 11.09, cassiterite 3.61, garnet 1.82, magnetite 2.52.
- Garwood limits match published tables: n=0 upper 3.689; n=3 0.619-8.767; n=20 12.22-30.89. Γ(6) = 120.
- Gold density: 19.32 at 1000 fine; 17.15 at 850 fine.
- Particle mass: a 1 mm sphere is 10.12 mg; a 1 mm flake with thickness 0.25 is 3.79 mg.
- Volume: 80 L loose / 1.25 = 64 L in place, giving 0.0593 g/m³ for one flake.
- n_eff: 10 equal flakes give 10; 9 small plus 1 eight-times-heavier gives 3.96.
- Browser (375 px, no page overflow):
  - Grass Valley: PLACER GOLD ON RECORD, 341 gold records, 35 placer-named, nearest Gravel Hill Placer at the top of the list.
  - Ventura: NO PLACER RECORD NEARBY.
  - Pan demo (24 colours): 0.226 g/m³ in place, n_eff 2.1 because the one 1-2 mm flake dominates, giving TOO FEW TO GRADE.
- `node --check`: 0 failures.

**Unverified / limits**
- Mass per colour is a geometric estimate. The thickness ratio is the user's assumption, and no size-to-mass table is claimed: the Clifton 1969 flake curve is graphical, and I could not extract it.
- The CC band edges (75 µm / 150 µm / 1.7 mm / 6.35 mm) were written from Wills & Finch from memory and not re-read online this session.
- The default swell of 1.20 is an editable example, not a measured value; the app says to measure it.
- "Placer-type name" is a name match only.
- Pan losses of fine gold are not corrected, and the app says so.

**Shared-file / server changes needed:** none.

**5-minute founder field test**
1. Open /processing/ at home. **Pass:** the card answers within about 10 s. Ventura should give "NO PLACER RECORD NEARBY" with the unit underfoot named.
2. Check a place: 39.26, −121.02. **Pass:** "PLACER GOLD ON RECORD", with a placer-named record such as "Gravel Hill Placer" near the top.
3. Pan and sluice tab, demo values. **Pass:** about 0.226 g/m³ in place, effective particles about 2.1, verdict "TOO FEW TO GRADE".
   - Set the 1-2 mm count to 0 and under 0.25 mm to 40. **Pass:** the verdict moves up (INDICATIVE ONLY or better) and the range narrows.
4. Type 27 in "litres of hole dug". **Pass:** the swell line says "measured" and the in-place grade changes.
5. "Can gravity do it?" tab: tap the garnet preset. **Pass:** CC 1.82, "down to about 150 µm".


---

## hydro: Water moving (commits 3c94e38, 393193a)

**What changed**
- **New card: HERE, NOW · STREAMS**, at the top of the page. On open it shows:
  - The nearest USGS stream gauge that has reported in the last 14 days.
  - Its discharge now, in m³/s and ft³/s, its stage, and the age of the reading. Readings are marked provisional where USGS says so.
  - A percentile dial that places that flow among every year on record **for today's calendar day**. It uses the USGS WaterWatch classes, from much below normal to much above normal, and flags the record minimum and maximum.
  - Up to 6 gauges, each linked to its waterdata.usgs.gov page.
  - Search radius: about 28 km, widening to about 67 km.
  - Outside the US it names the national services not yet wired: NRFA, HYDAT, BoM, GRDC.
  - "Check a place" box and a journal mark.
- **New procedure: float method.**
  - Tap start and stop as the float crosses the paced reach. Each tap beeps, and a ring shows the run count.
  - Run statistics: mean, SD, CV and spread. The runs must agree within 20 %; the verdict is RUNS AGREE or RUNS DISAGREE.
  - Q = k × mean surface velocity × width × mean depth.
  - Q comes with one standard uncertainty, combined in quadrature from velocity SE, coefficient, width (2 %) and depth SE.
  - The two published sources disagree on k, and the card says so:
    - USGS TM 3-A8, p. 23: 0.84–0.90, for deep, swift streams.
    - USBR Water Measurement Manual, Table 13-1: 0.66–0.80, by depth.
    - The card uses the mean of 0.85 and the USBR value, carries half the gap as uncertainty, and shows both answers.
  - Runs are saved offline and can be marked in the journal.
- **New files:**
  - `hydro/near.js`: shared helper copy. It handles position, 0.01° rounding, a capped cache (8 entries × 300 kB), beeps, wake lock and local metres.
  - `hydro/flow.js`: the maths, as pure functions.
  - `hydro/here.js`: the card logic.
  - `hydro/check.js`: the checks.
- The existing tabs are unchanged.

**Sources** (checked from Origin https://drnorrie.org, 24–25 Nov 2026; all returned `Access-Control-Allow-Origin: *`)

| Request | Use | Cache |
|---|---|---|
| `https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?bbox=…&parameter_code=00060,00065` | latest discharge and stage | 15 min |
| `.../collections/monitoring-locations/items?id=…` | names, drainage area | 30 days |
| `https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=…&statReportType=daily&statTypeCd=all&parameterCd=00060` (legacy) | daily statistics for the percentile | 30 days |

No rate-limit headers were returned without a key. The card makes 3 requests per new place.

**Checks**
- `node hydro/check.js`: **27/27 pass**. It runs the page's own inline script and `flow.js` against these cases:
  - Mid-section (TM 3-A8): the demo gives 0.3426 m³/s, matching a hand calculation.
  - Manning: the R `hydraulics` manual example (b 3, z 2, y 1.83, n 0.013, S 0.0005) gives 22.2 m³/s.
  - Darcy, audit case: q 0.100, v 0.40.
  - Cooper-Jacob, audit case: T 1205.7.
  - Float statistics and the USBR table interpolation.
  - ft³/s to m³/s: exactly 0.3048³.
  - Percentile from a real USGS stat row (11118500, 1 Jan): 13.9 ft³/s is the 72.6th percentile, NORMAL. Ties at zero flow give MUCH BELOW NORMAL.
- Live run at Ventura (34.28, −119.29): Ventura R nr Ventura, 13.9 ft³/s, 87th percentile, ABOVE NORMAL, 67 years of record.
- Live runs elsewhere: London shows the outside-US message; a zero-flow gauge in Nevada displays correctly.
- Headless Chrome at 375 px: scrollWidth 375, so no horizontal scroll.
- `node --check` passes on every inline script and every .js file.

**Unverified**
- The card compares a 15-minute value with daily means, as WaterWatch does. I did not confirm WaterWatch's exact interpolation.
- The legacy NWIS stat endpoint is due to be retired in the move to the OGC API. When it goes, the card falls back to "statistics service did not answer". I did not find its replacement in the OGC API.
- The "5–10 %" revision wording is general practice, not a cited figure.

**Shared-file / server changes needed**
- `sw.js`: add `/hydro/near.js`, `/hydro/flow.js` and `/hydro/here.js` to PAGES so that a first visit made offline works. Until then they are cached on first online use.
- No server module.

**5-minute founder field test**
1. Open drnorrie.org/hydro/ with location on, anywhere in the US.
   - **Pass:** within 10 s the card shows a gauge name, distance, m³/s, stage and a percentile word.
   - **Pass:** tap the gauge row. The waterdata.usgs.gov page shows the same discharge for the same 15-minute time.
2. At any stream or gutter, pace 10 m and enter the width and 3–5 depths. Tap START when a leaf crosses the upper mark and STOP at the lower mark. Do this three times.
   - **Pass:** each tap beeps and the three times are listed.
   - **Pass:** "RUNS AGREE" if the runs are within 20 % of each other.
   - **Pass:** Q is shown with its ± % and with both coefficients.
3. Turn on airplane mode and reopen the page.
   - **Pass:** the last gauge reading shows, marked "saved … (offline)", not a blank card.


---

## water: Water chemistry and hydrogeology (commit 49458fe)

**What changed**
- **HERE, NOW · WATER QUALITY card (new).**
  - Shows published analyses from the last 10 years within 10 miles (16 km), widening to 25 miles if none are found.
  - Analytes: nitrate (as N, including nitrate + nitrite), arsenic and fluoride.
  - Three rings show the highest latest value among the 8 nearest stations as a % of the EPA maximum contaminant level: 10 mg/L N, 10 µg/L As, 4 mg/L F (40 CFR 141.62).
  - A station list gives the latest value per analyte, its year and a link to the record on the Water Quality Portal (WQP).
  - Units are made consistent: µg/L converts to mg/L, and NO₃ converts to N by 14.007/62.005. A "not detected" result stays not detected. Where a result does not state its nitrate basis, the card says so.
  - Verdicts are "ABOVE A LIMIT NEARBY" or "PUBLISHED VALUES UNDER THE LIMITS".
    - Both always say these are analyses of other water at other times, not a test of yours.
    - The word "safe" is never used.
  - Outside the US the card says which national archives are not wired yet: EEA Waterbase and the UK Environment Agency archive.
  - "Check a place" and a journal mark.
- **Purge timer (new).**
  - Works out one and three well volumes from casing inside diameter, well depth and depth to water.
  - Litres purged = rate × time, shown on a ring as a number of well volumes.
  - Beeps each time a reading is due. Asks the browser to keep the screen on (wake lock).
  - Each press of the existing ADD PURGE READING is stamped with the time and the litres purged.
  - The existing stabilisation test is unchanged.
- **Three-point flow from GPS (new).**
  - Stand at each well and tap. The phone averages GPS for 12 s. Then type each well's head.
  - The three wells are converted to local metres and copied into the existing three-well card.
  - Direction and gradient come with ± one SD, from 800 random trials that move each well by its GPS accuracy and each head by its stated uncertainty.
  - Above 15° SD the card warns that the direction is not settled.
  - The card says not to use GPS altitude for heads.
- **Defect fixed: saturation indices ignored the Temperature field.** They used fixed 25 °C constants.
  - They now use Plummer & Busenberg (1982) log K(T) for calcite and K2.
  - Gypsum now uses the phreeqc.dat expression.
  - Both are valid from 0 to 90 °C.
- **New files:** `water/near.js`, `water/wq.js`, `water/here.js`, `water/check.js`.

**Sources**
- Water Quality Portal, two calls per place:
  - Results: `https://www.waterqualitydata.us/data/Result/search?lat&long&within&characteristicName=…&startDateLo=…&mimeType=csv&dataProfile=narrowResult`
  - Station positions: `.../Station/search?…&mimeType=geojson`
- CORS `*`, no key needed, answers in about 2.5 s.
- Answers are cached for 7 days.

**Checks**
`node water/check.js`: **26/26 pass**. It runs both inline scripts of the page and `wq.js`.
- **Three wells (audit case):** 090°, gradient 0.01000, in both the page and wq.js.
- **Monte Carlo spread:** 0 when there is no error; 2.9° with 3 m GPS error over 100 m.
- **Purge stabilisation (audit case):** stabilised; with a pH of 7.40, not stabilised.
- **Charge balance:** exactly 0.00 % for 1 mmol/L CaCl₂ and for 1 mmol/L NaHCO₃; the demo gives +1.27 %.
- **Davies activity coefficient:** γ(z=2, I=0.1) = 0.3735.
- **Equilibrium constants against Plummer & Busenberg:**

  | log K | 25 °C | 0 °C |
  |---|---|---|
  | calcite | −8.480 | −8.381 |
  | K2 | −10.329 | −10.629 |
  | gypsum | −4.581 | not checked |

- **Saturation index:** a water built to be at calcite equilibrium reads SI 0.00 at 25 °C, and −0.31 at 5 °C.
- **Unit handling and limits:** NO₃ to N conversion, µg/L to mg/L, not-detected results, comparison with the MCL, CSV with quoted commas, and 2-inch casing = 0.163 gal/ft.
- **Live run, Tulare basin (36.30, −119.80):** arsenic 114 µg/L at a well 6.1 km SE; verdict "ABOVE A LIMIT NEARBY" (2 of 8 stations).
- **Layout and syntax:** no horizontal scroll at 375 px; `node --check` passes.

**Unverified**
- Davies A is fixed at 0.5085, its 25 °C value.
- The SI leaves out aqueous complexes (CaHCO₃⁺, CaCO₃°, CaSO₄°), so expect it to differ from PHREEQC by roughly 0.05–0.1. I have not compared it with PHREEQC.
- The "about 0.37" tabulated Davies value was not traced to a specific table.
- Nitrate results with no stated basis are compared with 10 mg/L as N. If they were actually reported as NO₃, this overstates the hazard.

**Shared-file / server changes needed**
- Add `/water/near.js`, `/water/wq.js` and `/water/here.js` to the `sw.js` precache list.

**5-minute founder field test**
1. Open drnorrie.org/water/ anywhere in the US.
   - **Pass:** within 15 s the card shows three rings, a station count and a verdict word.
   - **Pass:** tap the nearest station. Its WQP record shows the same latest arsenic or nitrate value as the card.
   - **Pass:** the word "safe" appears nowhere.
2. Purge timer: enter 51 mm, 15 m, 6.2 m, 1 L/min and every 1 min, then press START.
   - **Pass:** three volumes is about 54 L.
   - **Pass:** three beeps at 1:00.
   - **Pass:** each ADD PURGE READING is stamped with its time and litres.
3. Three-point: tap "Well A here" at three spots in a car park about 50 m apart. Enter heads 10.00, 9.50 and 10.00.
   - **Pass:** a direction appears with ± degrees, and the three-well card above is filled in.
   - **Pass:** with the spots less than 20 m apart, the "not settled" warning appears.


---

## pumping: Pumping tests (commit b0e003f)

**What changed**
- **New card: HERE, NOW · GROUNDWATER.** On open it shows:
  - The nearest USGS well with depth-to-water measurements. Among the wells within 2 km of the nearest one, it prefers a well measured in the last 10 years.
  - A drawing of the well: ground, water level and well bottom.
  - Depth to water in m and ft, the date of the last measurement and the number of readings.
  - The 10-year trend, fitted by least squares, with its standard error.
  - Verdict words:
    - WATER LEVEL FALLING or WATER LEVEL RISING.
    - WATER LEVEL STEADY, when the trend is within ±0.1 m/yr or within 2 SE.
    - OLD RECORD ONLY, when the latest reading is more than 10 years old.
  - Flowing (artesian) wells read "m above the ground".
  - Readings that USGS flags as pumping, dry, obstructed or foreign substance are left out.
  - The 6 nearest wells, linked to their USGS pages.
  - Search box ±0.15°, widening to ±0.4°.
  - An outside-US message, a "Check a place" box and a journal mark.
- **New mode: LIVE PUMPING TEST.**
  - Enter Q, r and the static level, then press PUMP ON.
  - The schedule is log-spaced: 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 45, 50, 60 minutes, and on to 3 days.
  - A countdown ring runs to each reading. One beep sounds 10 s before a reading is due, and three beeps when it is due.
  - Type the tape reading and press LOG, or press Enter. The elapsed time is taken from the phone's clock.
  - A live Cooper-Jacob fit uses the page's own `cooperJacob` and `validReadings`. It checks u < 0.01 for each reading, and says "STRAIGHT LINE REACHED" only once there are at least 3 valid readings.
  - It asks the browser to keep the screen on (wake lock).
  - The test survives a page reload.
  - "Analyse in tabs" fills both the Cooper-Jacob and Theis tabs and runs them.
- **New files:** `pumping/near.js`, `pumping/wells.js`, `pumping/here.js`, `pumping/check.js`.
- The six existing tabs are unchanged.

**Sources** (CORS `*`, checked 24–25 Nov 2026)
- Wells: `api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?site_type_code=GW&bbox=…`. Answered in 0.4 s.
- Water levels: `.../field-measurements/items?parameter_code=72019&monitoring_location_id=<the 25 nearest wells>`. Answered in 0.5 s.
- Why two requests: a single bbox query on field-measurements took 23 s for Los Angeles. Also, `sortby=-time` did not sort, so sorting is done on the phone.
- 2 requests per new place, cached 7 days.

**Checks**
- `node pumping/check.js`: **20/20 pass**.
  - W(u) against Abramowitz & Stegun Table 5.1, all within 2e-5 relative:

    | u | W(u) |
    |---|---|
    | 1e-4 | 8.63322 |
    | 0.01 | 4.03793 |
    | 0.1 | 1.82292 |
    | 1 | 0.219384 |
    | 5 | 0.001148296 |

  - Cooper-Jacob, audit case: T = 1205.7 m²/day. S and u are consistent with it.
  - Theis fit: recovers T 500 and S 2e-4 from synthetic Theis data.
  - Hvorslev: recovers K from a synthetic exponential recovery.
  - The schedule, the trend fit, and the exclusion of readings flagged "Pumping".
- Live-mode simulation with synthetic Theis drawdown (T 1200):
  - Verdict STRAIGHT LINE REACHED, T 1202.8.
  - The readings were sent to the tabs correctly.
- Live run at Santa Barbara (34.42, −119.70):
  - Nearest well 004N027W22C001S: 1.5 m to water, 141 readings, trend −1.45 ± 0.26 m/yr.
  - The neighbouring flowing wells were shown correctly.
- 375 px with no horizontal scroll. `node --check` passes.

**Unverified**
- How the timer behaves with the iOS screen locked. Browsers suspend timers when the screen locks, and the page says so.
- What the qualifier "Above" means when it appears alone. I inferred "water above land surface" from the values.
- California DWR periodic groundwater levels are not wired in. They are on CKAN with CORS `*` according to the audit. They are the obvious next source for California, where USGS records are sparse.

**Shared-file / server changes needed**
- Add `/pumping/near.js`, `/pumping/wells.js` and `/pumping/here.js` to the `sw.js` precache list.

**5-minute founder field test**
1. Open drnorrie.org/pumping/ anywhere in the US.
   - **Pass:** within 10 s the card shows a well drawing, depth to water in m, a date and a trend word.
   - **Pass:** tap a well. Its USGS page shows the same latest depth to water, in ft.
2. Run the live test with a bucket and a hose: static level 0.30 m, Q 1, r 1. Press PUMP ON as the hose starts.
   - **Pass:** one short beep near 0:20, then three beeps at 0:30, 1:00, 1:30, 2:00 and 3:00.
   - **Pass:** tap LOG at each beep. The logged time is within ±2 s of when the reading was due.
3. Reload the page in the middle of the test.
   - **Pass:** the clock and the readings carry on.
4. Press "Analyse in tabs".
   - **Pass:** the Cooper-Jacob tab shows the readings and a value for T.


---

