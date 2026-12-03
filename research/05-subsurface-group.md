# 05 - Subsurface, geophysics, resources, water: audit and research

Group: geophys, gravity, seismic, hole, wellsite, exploration, resource, hydro, water, pumping, processing (11 tools).
Source audited: `C:\Users\Sephirot\DrNorrieIOS\www\<tool>\index.html` (read only, nothing edited). Date: 24 Nov 2026.

---

## 0. The finding that explains the field complaint

**None of these 11 tools reads a single phone sensor.** A search of every file for `devicemotion`, `deviceorientation`, `Magnetometer`, `Accelerometer`, `geolocation`, `getUserMedia`, `pressure` and `fetch(` found no hits in any of them. They do not use GPS, camera, accelerometer, magnetometer or barometer, and they fetch no live data. (`resource` has one `fetch("/api/ping")`, which is a usage counter. `wellsite` and `water` load `/sense.js`, which is the map-context and notices layer, not a sensor reader.)

Every tool in this group is a **typed-in desk calculator**. The calculators are well built: the formulas I spot-checked are correct and the explanations are unusually honest. Examples:
- GRS80 Somigliana normal gravity, with a polar self-check.
- Theis W(u) by series.
- Cooper-Jacob with an automatic u < 0.01 check and a refit.
- Hvorslev slug test.
- Minimum-curvature desurvey.
- Least-squares three-circle epicentre.
- Davies activity coefficients.
- Two-product mass balance.

In the field, though, a geologist is standing on the ground with a phone. Each tool asks them to type numbers that the phone could measure, or that a public database already holds for that exact spot. That is why the tools feel useless outdoors.

Persistence is also weak. Only `wellsite` (2 calls) and `resource` (1 call) touch `localStorage`. All 11 load `keep.js`, `share.js` and `guard.js` (8 also load `mark.js`), so some saving and sharing comes from the shared layer. I did not trace what `keep.js` stores per tool; check that before relying on it.

### What the phone can and cannot give (platform facts that decide every upgrade)

| Sensor | Web PWA (drnorrie.org) | iOS native shell (Capacitor 8, already in `DrNorrieIOS`) | Real-world quality |
|---|---|---|---|
| Accelerometer | `devicemotion` works on iOS Safari (permission prompt) and Android Chrome. About 60-100 Hz in the browser. | CoreMotion up to 100 Hz with a small custom plugin. `@capacitor/motion` is not installed; only geolocation, camera, filesystem, haptics and share are. | Noise of order 0.01-0.07 m/s² at rest ([arXiv 2501.04886](https://arxiv.org/html/2501.04886v5)). A seismometer is about 1e-9 m/s². MyShake: phones record about M5 at 10 km or less ([MyShake papers](https://escholarship.org/content/qt4sn3n37r/qt4sn3n37r.pdf?t=qaea3q), [Kong et al. 2019](https://rallen.berkeley.edu/pub/2019KongPatelInbalAllen/KongEtAl-MyShakeEqDetection-SRL-2019.pdf)). |
| Magnetometer (field strength in nT) | **iOS: not available on the web at all** (heading only). **Android Chrome: `Magnetometer` is behind the `#enable-generic-sensor-extra-classes` flag**, so a normal user cannot use it ([Chrome docs](https://developer.chrome.com/docs/capabilities/web-apis/generic-sensor.md.txt)). `compass/index.html` line 706 already tries `new Magnetometer()`, which will fail silently on most phones. | CoreMotion `CMMagnetometer` / `CMDeviceMotion` calibrated field, via a small custom plugin. | Resolution about 150 nT; point-to-point scatter about 200 nT; baseline drifts up to ±2000 nT ([AGU 2012 iPhone vs Overhauser](https://ui.adsabs.harvard.edu/abs/2012AGUFMNS13B1617O), [IEEE Access 2018](https://doaj.org/article/f68397fa7d8e4bb585eee244a49a5c68)). A proton or Overhauser magnetometer resolves 0.1 nT and a cesium one 0.01 nT. Phones still detect strong shallow targets: buried steel ([SAGEEP 2024](https://enengs.memberclicks.net/assets/docs/Symposium/SAGEEP2024/11ENG_Innes_SAGEEP_2024_Abstract_AI_MA.doc)), and shallow-source depths comparable to a proton magnetometer in Egypt ([Assiut Univ. 2024](https://journals.ekb.eg/article_352386.html)). |
| Barometer | **No web API on any browser.** | CoreMotion `CMAltimeter` (pressure in kPa, relative altitude) via a custom plugin. | Relative height change about 0.5-1 m in published tests ([HiMeter](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6022159/)). Weather moves it about 8 m per hPa, so absolute height is poor. Good for well casing heights and stage changes only with a base reading. |
| GPS | Works (web and native plugin already installed). | `@capacitor/geolocation` installed. | 3-5 m horizontal; vertical worse. |
| Camera | Works (`getUserMedia`, `@capacitor/camera` installed). | Installed. | Strip colorimetry by phone was **not better than reading by eye** in a 132-volunteer nitrate-strip study ([Topping & Kolok 2021](https://theoryandpractice.citizenscienceassociation.org/article/10.5334/cstp.346)). It works better with a printed colour reference card in the frame ([Akvo Caddisfly, Sci. Rep.](https://link.springer.com/10.1038/s41598-019-52702-8)). |

**Not possible on a phone, stated plainly:**
- **Gravimeter.** A field gravimeter (Scintrex CG-6 class) resolves about 0.001 mGal. A phone accelerometer's static noise is about 0.001-0.07 m/s², which is 100 to 7,000 mGal. Regional anomalies are 1-50 mGal, so the phone is 4 to 7 orders of magnitude short. No averaging fixes tilt, temperature and drift at that scale.
- **Microgravity by barometric levelling.** The free-air gradient is 0.3086 mGal/m, so a 0.01 mGal survey needs heights to 3 cm. A phone barometer gives about 0.5 m relative. Not feasible.
- **Seismic refraction with one phone.** First-break picks need about 1 ms ([Geometrics refraction notes](https://de.slideshare.net/oncel/seismic-refraction-surveying)). A browser samples motion at 10-17 ms, there is no shot-to-receiver trigger link, and coupling is poor.
- **Resistivity.** A phone cannot inject current into the ground.
- **Any downhole measurement** (logs, gas chromatography).

### Free data feeds verified live today (24 Nov 2026, CORS checked from Origin https://drnorrie.org)

| Feed | Endpoint (tested) | CORS | Use |
|---|---|---|---|
| USGS earthquakes (GeoJSON) | `earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson` and `/fdsnws/event/1/query?format=geojson&latitude=&longitude=&maxradiuskm=` | `*` | seismic |
| EMSC global events | `www.seismicportal.eu/fdsnws/event/1/query?format=json` | `*` | seismic (outside US) |
| EarthScope (IRIS) stations and waveforms | `service.earthscope.org/fdsnws/station/1/query` | `*` | seismic (real seismograms) |
| Raspberry Shake network | `data.raspberryshake.org/fdsnws/station/1/query` | `*` | seismic (nearest citizen seismometer) |
| USGS Water Data OGC API (replaces NWIS waterservices) | `api.waterdata.usgs.gov/ogcapi/v1/collections/{monitoring-locations, latest-continuous, daily, field-measurements}/items?bbox=` | `*` | hydro, pumping, water. Groundwater levels are in `field-measurements` (parameter 72019) and `daily` ([migration guide](https://api.waterdata.usgs.gov/docs/ogcapi/migration)). An API key is needed above "a few queries per hour"; the key is free at `/signup`. |
| Water Quality Portal (USGS + EPA + states) | `www.waterqualitydata.us/data/Station/search?lat=&long=&within=` | `*` | water (published analyses near you) |
| California DWR open data (CKAN) | `data.cnra.ca.gov/api/3/action/package_show?id=periodic-groundwater-level-measurements`; well completion reports dataset | `*` | pumping, hydro, hole (CA wells and lithology logs) |
| USGS MRDS mineral deposits | `mrdata.usgs.gov/services/wfs/mrds?service=WFS&version=1.1.0&request=GetFeature&typeName=mrds&bbox=lon,lat,lon,lat` (returned "Wheeler Gorge Quarry, Producer" for Ventura) | `*` | exploration, resource |
| BGS IGRF-14 geomagnetic model | `geomag.bgs.ac.uk/web_service/GMModels/igrf/14/?latitude=&longitude=&altitude=0&date=&format=json` | `*` | gravity/magnetics (expected total field at your spot; can also run on the device from the coefficients) |
| Macrostrat geologic units | `macrostrat.org/api/v2/geologic_units/map?lat=&lng=` | `*` | gravity (density and susceptibility priors), geophys |
| EGMS InSAR ground motion (Europe) | egms.land.copernicus.eu: the Explorer gained a machine-to-machine API with the 2020-2024 update ([Copernicus](https://land.copernicus.eu/en/news/european-ground-motion-service-releases-latest-product-update), [egms-api notebook](https://github.com/copernicus-land/egms-api)) | not verified | hydro (subsidence from pumping), Europe only. Download-oriented; likely needs a server proxy. |

What professionals actually use, for comparison:
- **Core and wellsite logging:** MX Deposit (Seequent; iPad and Android tablet, offline then sync, paid subscription), Imago (core photos), GeoSlate (Hexagon), Geobank Mobile, LogChief ([MX Deposit](https://apps.apple.com/app/id1441543154), [Hexagon](https://hexagon.com/products/hxgn-mineplan-exploration-geo)).
- **Aquifer tests:** AQTESOLV (desktop, paid; Theis, Neuman delayed yield, Moench, leaky) and SATEM freeware ([OSMRE](https://osmre.gov/node/1031), [WUR](https://edepot.wur.nl/82326)). None of these runs on a phone, so a free phone tool that ingests a logger file has a genuine gap to fill.
- **Earthquakes:** USGS/EMSC feeds, MyShake, Android Earthquake Alerts, Raspberry Shake.

---

## 1. geophys: Shallow geophysics (refraction, resistivity, Archie, blind zones)

**What it does today.** The user types (distance, first-arrival time) pairs. The tool fits two lines and gives V1, V2 and depth by both crossover and intercept, and flags disagreement. It also has:
- Wenner and Schlumberger apparent resistivity from V, I and spacing.
- Archie formation resistivity.
- A hidden-layer (blind zone) test.

It uses no sensors and does no GPS tagging. The maths is correct: Wenner at a = 10 m, 100 mV and 50 mA gives 125.66 Ω·m.

**Usefulness now: 4/10.** It is good for checking a line in the evening or for teaching. In the field it does nothing the seismograph or resistivity meter does not already do, and it handles only two layers and one array point at a time.

**Gap.** It has no multi-layer refraction, no reversed shots (dipping layers are invisible), no resistivity sounding curve (VES), no import of instrument files, and no GPS line geometry.

**Upgrades, ranked:**
1. **Reversed-shot and three-layer refraction**, plus the plus-minus (Hagedoorn) method and dip from forward and reverse shots. On device, free. This is what turns it into a real interpretation aid.
2. **VES sounding.** Enter AB/2 and ρa pairs, plot a log-log curve, fit a 1-D layered earth by inversion (a few hundred lines of JS using standard digital-filter forward modelling), and show equivalence (non-uniqueness) honestly. On device, free.
3. **Paste or import instrument CSV/SEG-2 first-break picks**, and ABEM/Syscal-style resistivity text exports. On device.
4. **GPS-stamp the line** (start and end points, azimuth) and save it in the field notebook (`keep.js`).
5. **"Phone as a hammer-seismograph" teaching mode.** Native code can sample the accelerometer at up to 400 Hz on many Android phones (the arXiv fleet ran at 403 Hz); iOS CoreMotion stops at 100 Hz. With the phone on a hard surface it can show a stomp arriving, for demonstration only. It must be labelled "demonstration, not survey-grade timing".

**Impossible:** real refraction timing from a single phone (see §0). Resistivity measurement.

**Field test (3 min, today's version):**
- Wenner tab: a = 10, V = 100 mV, I = 50 mA. **Pass:** ρa = 125.7 Ω·m (± 0.1).
- Refraction tab: enter 0,0 / 10,5 / 20,10 / 30,13 / 40,15 / 50,17 (m, ms). **Pass:** V1 ≈ 2000 m/s, V2 ≈ 5000 m/s, two depth estimates within 10 % of each other. **Fail:** any NaN, or the depths disagreeing with no warning shown.

---

## 2. gravity: Gravity and magnetics (reduction, depth to source, density, magnetics)

**What it does today.** The user types latitude, elevation, observed g, density and terrain correction. The tool gives:
- Normal gravity (GRS80), free-air, Bouguer slab, and the Bouguer anomaly.
- The Eötvös correction.
- Half-width depth for a sphere (1.305 x½) or cylinder.
- Slab effect, and a density table.
- Induced magnetisation J = κH, and a susceptibility table.

It uses no sensors. Latitude and elevation are typed even though the phone has GPS.

**Usefulness now: 3/10.** The reduction is correct but is something only someone holding a gravimeter needs. Those people use the instrument's own software or Oasis montaj. The magnetics tab is a lecture, not a tool.

**Gap.** The phone has a magnetometer and the tool ignores it. It does not offer the one potential-field thing a phone can genuinely do, which is a **strong-target magnetic traverse** (magnetite-rich float, iron slag, buried steel, BIF contacts, basalt dykes).

**Upgrades, ranked:**
1. **Phone magnetic traverse (native app only).** Add a ~60-line custom Capacitor plugin that reads `CMMagnetometer` raw values or the calibrated field from `CMDeviceMotion` (|B| in µT).
   - Record |B| about 10 times per second, with a GPS fix and step count.
   - Subtract the IGRF value for the location, computed on device or from the BGS endpoint (§0).
   - Plot the anomaly along the walk, with a running 1-second median to cut the ~200 nT jitter.
   - On Android web, offer it only if the `Magnetometer` constructor exists. Otherwise show "this phone's browser does not expose the magnetometer; use the app".
   - Label it honestly: "detects anomalies larger than about 1,000 nT, i.e. strong magnetite, iron, steel within a few metres. It is not a substitute for a proton/Overhauser magnetometer."
   - Free, on device. This is also the fix for `compass` line 706, which uses the Android-flag-only `Magnetometer`.
2. **Auto-fill latitude and elevation from GPS**, with a warning that GPS elevation error of about 10 m equals about 3 mGal of free-air error. Free.
3. **Magnetic susceptibility from the phone? No.** Hand-held kappameters (KT-10 type) use a coil oscillator, and the phone has none. Say so, and keep the table.
4. **Density and susceptibility priors from Macrostrat** (the unit under your feet gives an expected range). Free API with CORS `*`.
5. **Model gravity anomaly at your spot** (EGM2008/WGM2012 via ICGEM). This would tell a user whether a regional anomaly exists before they hire a survey. It needs a small server proxy; verify the ICGEM service terms first.
6. **Bouguer profile plotting and Nettleton density** from a pasted station list. On device.

**Impossible:** a phone gravimeter, or microgravity in any form (§0). Do not add a "gravity meter" mode: it would show noise and call it gravity.

**Field test (5 min):**
- *Today:* latitude 45, elevation 0. **Pass:** normal gravity = 980,619.92 mGal. Slab tab at 2670 kg/m³ and 100 m. **Pass:** 11.20 mGal.
- *After upgrade 1 (magnetic traverse):* stand 10 m from a parked car and start recording. Walk slowly past the car at about 1 m, then away to 10 m.
  - **Pass:** a peak or trough of at least 2,000 nT centred on the car, returning to within ±500 nT of the start level at 10 m.
  - Repeat with a fridge magnet held 5 cm from the phone. **Pass:** a reading far off scale (more than 50,000 nT change).
  - Walk the same line twice. **Pass:** the anomaly peak repeats within 1 m position and ±30 % amplitude.
  - **Fail:** no anomaly from the car, or random spikes of more than 1,000 nT in open ground.

---

## 3. seismic: Earthquakes (S−P distance, epicentre, Mw, intensity)

**What it does today.** The user types:
- An S−P time, giving distance (single layer).
- Three stations' x, y and distance, giving a least-squares epicentre and residuals.
- Rupture length, width and slip, giving M0, Mw and energy.

It also has an MMI table. No sensors, no live data.

**Usefulness now: 3/10.** It is a teaching set. In the field nobody hand-times S−P. A geologist wants to know: *what just shook? how big, how far? what has happened here historically? is this fault active?*

**Gap.** It ignores both the free real-time earthquake feeds and the phone's accelerometer.

**Upgrades, ranked:**
1. **"What just happened near me."** Pull USGS GeoJSON (and EMSC outside the US) by GPS radius. List events with magnitude, depth and distance, plus felt reports (the DYFI count is in the feed) and the ShakeMap link. Free, CORS `*`, cache offline.
2. **Historical seismicity around me.** Use the FDSN event query by radius (for example M ≥ 3 since 1970), and show a magnitude-frequency (Gutenberg-Richter b-value) plot. That is a genuine fault-assessment input. Free.
3. **Phone shake recorder.** Record the accelerometer through `devicemotion` (web OK, 60-100 Hz) as PGA in g and m/s², with a spectrum and a timestamp, then match it against the USGS feed a few minutes later. State its limit: phones on a table detect only strong nearby shaking (MyShake: about M5 within 10 km). Free, on device. It is also useful for blast and vibration monitoring at a quarry or construction site (PGA), with a disclaimer that it is not a calibrated vibration monitor.
4. **Nearest real seismometer.** Query the EarthScope or Raspberry Shake station service (CORS `*`) and link the waveform viewer. Free.
5. **Mw from a mapped scarp.** Wells & Coppersmith (1994) regressions of magnitude against surface rupture length and maximum displacement, which is what a field geologist actually measures on a trench or scarp. On device.

**Impossible:** using the phone as a seismometer for distant or small earthquakes, or locating earthquakes from one phone.

**Field test (4 min):**
- *Today:* S−P 10 s, Vp 6.0, Vs 3.46. **Pass:** 81.7 km. Rupture 100 km × 15 km × 2 m, μ 30 GPa. **Pass:** Mw 7.24.
- *After upgrade 1:* open the tool. **Pass:** within 10 s it lists the latest M2.5+ events, and the top one matches earthquake.usgs.gov in time, magnitude and place.
- *After upgrade 3:* lay the phone flat on a wooden floor or deck and record while you stomp at 1 m, 5 m and 10 m.
  - **Pass:** clear spikes at 1 m and 5 m. Amplitude decreases with distance. The 10 m stomp is small or absent, and the tool says "below the phone's noise" rather than inventing a value.
  - Quiet baseline for 30 s. **Pass:** reported noise about 0.01-0.05 m/s². **Fail:** a quiet table shows an "earthquake".

---

## 4. hole: Drillhole desurvey (minimum curvature, at-depth, true thickness)

**What it does today.** The user types the collar and survey (depth, azimuth, dip). The tool gives:
- A minimum-curvature desurvey, dogleg per 30 m, and CSV export.
- Section and plan plots.
- Position at any depth.
- True thickness from intercept, strike and dip.

No sensors. The maths is the industry method.

**Usefulness now: 5/10.** It is genuinely useful at the core shed for a quick check and for true thickness, but everything is typed, there is one hole at a time, and the collar is typed although the phone has GPS.

**Gap.** No collar from GPS, no multiple holes, no survey-file import, no way to measure the rig's set-up azimuth and dip with the phone, and no link to the core-logging tool's alpha/beta.

**Upgrades, ranked:**
1. **Rig alignment check with the phone.** Lay the phone along the drill rod or mast and read dip from the accelerometer (good to about ±0.5° when calibrated on a level surface) and azimuth from the compass heading. Warn loudly that the rig steel deflects the compass, and ask for a sighting from 5-10 m away. Free, on device. Rig geologists do this with a Brunton today.
2. **Collar from GPS**, converted to UTM, with an accuracy tag. Free.
3. **Multi-hole project**, with import of collar/survey CSVs in standard Leapfrog/Micromine column layout and export of a desurveyed composite. On device.
4. **Planned-hole designer.** Given a target point at depth, compute the collar azimuth and dip and the expected pierce point. On device.
5. **Well records nearby** (California DWR well completion reports with lithology logs; USGS monitoring locations), to see what earlier holes hit. Free APIs, CORS `*`.

**Impossible:** downhole surveying with the phone.

**Field test (3 min):**
- *Today:* survey `0,0,-90` / `100,0,-90`. **Pass:** at 100 m, TVD = 100.0 and E/N offsets = 0.
- Survey `0,90,-60` / `100,90,-60`. **Pass:** at 100 m, east +50.0 m and TVD 86.6 m.
- True thickness: hole dip −90, structure dip 0 (flat), intercept 10 m. **Pass:** 10.0 m. With structure dip 60. **Pass:** 5.0 m.
- *After upgrade 1:* lay the phone on a table propped to a known angle (for example a 30° set square). **Pass:** reads 30 ± 1°.

---

## 5. wellsite: Wellsite and mudlogging (cuttings log, Haworth gas ratios, shows, striplog, LAS 2.0)

**What it does today.**
- Header form.
- Per-interval entry of lithology percentages, ROP, total gas, C1-C5 ppm, fluorescence, cut and stain.
- Computes Haworth Wh, Bh and Ch and their interpretation.
- Draws a striplog.
- LAS 2.0 export and import, and CSV export.
- Saves to `localStorage`. Offline.

No sensors.

**Usefulness now: 5/10.** This is the most "real-work" tool in the group, but on a phone it is a lot of typing, the mudlogging unit's software already does it on site, and data held only in `localStorage` can be lost.

**Gap.** No photos of cuttings trays, no camera colour of fluorescence, no export to PDF striplog, no backup, and no depth-time link.

**Upgrades, ranked:**
1. **Photo per interval** (tray under white light and under UV), stored with depth and time, and exported in the package. Camera is already installed. Free. Professionals' biggest gap on site is image documentation (compare Imago).
2. **Durable save and backup.** Use IndexedDB plus "share as file" (LAS + CSV + photos in one zip) through `@capacitor/share` and `@capacitor/filesystem`, both installed.
3. **Striplog PDF/SVG export** at standard scale (1:200 or 1:500).
4. **Pixler and gas-ratio plots** alongside Haworth: C1/C2, C1/C3, C1/C4, C1/C5 log plot with the oil/gas/non-productive zones. On device.
5. **Lag-time calculator** (annular volume ÷ pump output) to turn sample time into true depth. On device; it is a common daily need.

**Impossible:** reading gas or fluorescence intensity quantitatively from the camera (no calibrated UV). Offer the photo only.

**Field test (4 min):**
- Load the demo well, then export LAS 2.0, then Clear, then import the exported file. **Pass:** the same intervals come back, with identical depths and gas values.
- Enter C1=10000, C2=1000, C3=500, C4=200, C5=100. **Pass:** Wh = (1800/11800)×100 = 15.3. Bh = (C1+C2)/(C3+C4+C5) = 11000/800 = 13.75.
- Close the browser fully and reopen. **Pass:** the data is still there.

---

## 6. exploration: Geochemical exploration (thresholds, duplicates, enrichment, pathfinders, grid detection)

**What it does today.**
- Paste assays; four thresholds (mean+2SD, robust median+2MAD, percentile, and others) with a histogram.
- Field-duplicate precision.
- Enrichment against crustal abundance, with an ore-grade table.
- Pathfinder lookup.
- Grid-spacing detection probability.

No sensors, no map.

**Usefulness now: 5/10.** The statistics are sound and the honesty (four thresholds that disagree on purpose) is excellent. But exploration geochemistry is spatial, and the tool has no location at all.

**Gap.** No sample points, no map, no known deposits nearby, no multi-element handling, no detection-limit handling beyond one field.

**Upgrades, ranked:**
1. **Known deposits and prospects around me.** USGS MRDS WFS by GPS bounding box (verified working, CORS `*`): name, commodity, development status and distance. Outside the US, Geoscience Australia's mineral deposits WFS and other national surveys (verify each before building). Free. This is the single most-asked exploration question.
2. **Sample log with GPS.** Tap to drop a sample point (ID, medium: soil, stream sediment or rock chip; photo). Paste assays back later by ID and see an anomaly map coloured by the chosen threshold. On device.
3. **Multi-element CSV import** (lab format: ALS/Bureau Veritas style columns), with log-ratio and CLR transforms and a correlation matrix to find pathfinder suites. On device.
4. **Censored-value handling** (below detection), with a choice of DL/2 or regression on order statistics; state which was used.
5. **pXRF data import** (Olympus/Niton CSV), since many explorationists now carry a handheld XRF. On device.

**Impossible:** chemical analysis with the phone.

**Field test (4 min):**
- *Today:* paste the built-in demo. **Pass:** the robust threshold is below the mean+2SD threshold and the five high values (148, 96, 212, 74, 63) are flagged. Duplicates demo. **Pass:** a precision percentage is shown with no error.
- *After upgrade 1:* at home, open the tool. **Pass:** it lists the nearest MRDS sites. For a Ventura location the list includes "Wheeler Gorge Quarry". Spot-check one name and commodity against mrdata.usgs.gov.

---

## 7. resource: Resource estimation (composite, cut-off, grade-tonnage, tonnage, reporting categories)

**What it does today.**
- Length-weighted composite with a top cut.
- Break-even (marginal) cut-off.
- Grade-tonnage curve from a block list.
- Tonnes and metal with dilution and recovery.
- A JORC/NI 43-101 category explainer.

No sensors.

**Usefulness now: 4/10.** The composite and cut-off are useful sanity checks. The rest is desk work that Leapfrog, Datamine and Surpac do properly. A phone user is a prospector or junior geologist checking a press-release intercept.

**Gap.** No metal-equivalent calculation, no "check an announced intercept", no live price, no sample-spacing or variogram view.

**Upgrades, ranked:**
1. **"Check an announcement" mode.** Paste from/to/grade, apply true thickness from `hole`, and show the length-weighted composite with and without the top cut and the share of metal carried by the single best sample. On device. This is the most practical phone use.
2. **Metal-equivalent calculator** (AuEq, CuEq) with recoveries shown explicitly. On device.
3. **Metal prices.** Free sources with keys or terms vary; prefer user-entered with a "last checked" date. Do not show a stale price as live.
4. **Experimental variogram** from pasted 1-D composites (down-hole), to show continuity. On device.

**Impossible:** classifying a resource. That is a competent person's legal act, and the tool already says so.

**Field test (3 min):**
- Composite tab with the built-in demo. **Pass:** 1.456 g/t over 7.0 m. The straight average would be 2.26, and the tool must not show that as the answer.
- Top cut 5. **Pass:** the composite drops to (7.0 − 0.5 × 3.6)/7 ≈ 1.199 g/t.

---

## 8. hydro: Water moving (stream discharge, Manning, Darcy, Cooper-Jacob)

**What it does today.**
- Mid-section discharge from typed verticals, and the 0.2/0.8 depth mean.
- Manning discharge for a trapezoid.
- Darcy flux and seepage velocity.
- A Cooper-Jacob line.

No sensors, no data.

**Usefulness now: 5/10.** Mid-section discharge is a real field calculation. But the user still needs a current meter, and the nearest gauging station's live flow, which usually answers the question, is not shown.

**Gap.** No live streamflow, no float method (the most common no-meter technique), no camera velocity, no GPS.

**Upgrades, ranked:**
1. **Nearest gauges, live.** USGS Water Data OGC `monitoring-locations` plus `latest-continuous` by GPS bbox: discharge and stage now, and the percentile against the daily record (`daily`). Free, CORS `*`; register a free API key. Elsewhere: national services, verified one by one.
2. **Float method with a stopwatch.** Tap start and stop as a float crosses a paced reach. Velocity × 0.85 surface coefficient (state it) gives the mean. Enter width and depths and get discharge. On device, free. This is the method geologists without a meter actually use.
3. **Camera surface velocity (LSPIV/STIV)** from a 10-second video shot from the bank, using two known points (or a measured reach) and on-device frame cross-correlation. This is the most advanced and genuinely modern option: published in hydrology, with a free reference implementation (Fudaa-LSPIV, desktop). Phone implementation effort is large, and accuracy must be checked against a gauge before launch. Treat it as phase 2.
4. **Manning n from photo choice** (Barnes/USGS reference-channel photographs), to make the weakest input less arbitrary. On device.
5. **GPS-measured reach length and slope** (slope from GPS is poor: about 5 m vertical error. Require a typed level reading or a barometer difference from the native app, stating the error).

**Impossible:** measuring velocity at depth with the phone.

**Field test (5 min):**
- *Today:* built-in mid-section demo. **Pass:** discharge appears with m³/s units. Darcy: K = 10 m/day, head drop 1 m over 100 m, porosity 0.25. **Pass:** q = 0.100 m/day, v = 0.40 m/day.
- *After upgrade 2:* at any stream or gutter, pace a 10 m reach, time a leaf three times. **Pass:** the three velocities agree within 20 % and the tool reports their mean × 0.85.
- *After upgrade 1:* **Pass:** the nearest gauge's discharge matches waterdata.usgs.gov for that site within the same 15-minute interval.

---

## 9. water: Water chemistry and hydrogeology

**What it does today.**
- Field-parameter purge log with a stabilisation test (pH ±0.1, EC ±3 %, T ±0.5 °C).
- Major ions, charge-balance error, Piper diagram (SVG export), water type, hardness, TDS.
- Three-well flow direction and gradient.
- Ochre colour to pH.
- A second section: Davies activity, calcite and gypsum saturation index, Stiff and Schoeller plots, SAR and sodium hazard.

No sensors, no data.

**Usefulness now: 6/10.** The strongest tool in the group. The purge stabilisation check is exactly what a field sampler needs, and the chemistry is correct and complete for major ions.

**Gap.** Wells for the three-point problem are typed in local metres, not taken from GPS. There is no nearby published water-quality data, no sample chain-of-custody record, no photo, and the ochre-colour chooser is by eye.

**Upgrades, ranked:**
1. **Three-point flow from GPS.** Stand at each well, tap, enter depth to water and casing height. The tool converts to local metres and computes direction and gradient. On device. It removes the most error-prone typing.
2. **Published water quality near me.** Water Quality Portal station search by GPS radius (CORS `*`), showing latest major ions and nitrate, arsenic and fluoride, plus USGS groundwater levels. Free.
3. **Purge log timer.** Auto-timestamp each reading, alarm at the next reading interval, record volume purged, and show three-well-volume progress from casing diameter and water column. On device. A daily task in contaminated-site work.
4. **Test-strip reader, honestly scoped.** Photograph the strip beside a printed reference card that the app provides as a PDF. Read hue against the card's patches and show the matched patch *and* the photo. Label it "same accuracy as reading by eye; it records the evidence" (per the Topping & Kolok result). On device. Do not claim lab accuracy.
5. **Sample label and chain-of-custody sheet export** (ID, GPS, time, bottle, preservative). On device.

**Impossible:** measuring pH, EC or ions with the phone itself. A probe or strip is needed.

**Field test (5 min):**
- Load the demo analysis and press ANALYSE. **Pass:** the charge balance error is shown and is within ±5 % for the demo, and a Piper point is drawn.
- Purge log: enter pH 7.10/7.12/7.15, EC 500/505/510, T 15.0/15.2/15.3. **Pass:** "stabilised". Change the third pH to 7.40. **Pass:** "not stabilised".
- Three wells (0,0,10), (100,0,9), (0,100,10). **Pass:** flow toward due east (090°) with gradient 0.01.

---

## 10. pumping: Pumping tests (Cooper-Jacob, Theis, recovery, step test, slug test, prediction)

**What it does today.**
- Cooper-Jacob with a per-reading u < 0.01 check and a refit without invalid readings.
- Theis fit of T and S to all readings, and a W(u) calculator.
- Theis recovery.
- Step-drawdown (Jacob/Hantush-Bierschenk) well loss and efficiency.
- Hvorslev slug test.
- Forward prediction, including interference from a neighbour.

No sensors. The mathematics is correct (W(0.01) = 4.0379 checks).

**Usefulness now: 6/10.** It already does more than most free tools and runs on a phone where AQTESOLV cannot. The gap is getting the data in: during a test, readings are written on paper and typed again.

**Gap.** No live entry with automatic elapsed time, no logger file import, no unconfined (Neuman) or leaky (Hantush-Jacob) solutions, no barometric correction.

**Upgrades, ranked:**
1. **Live test mode.** Big "pump on" button, then each tap logs a depth-to-water with automatic elapsed time. The tool beeps at the standard log-spaced schedule (0.5, 1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60 min ...) and draws the Cooper-Jacob and Theis fits as the test runs. On device. This makes it a real field instrument.
2. **Pressure-transducer file import** (Solinst Levelogger, In-Situ Level TROLL and HOBO CSV exports): time, pressure and temperature, plus baro-logger compensation. On device. Field hydrogeologists use these loggers almost universally.
3. **Unconfined (Neuman 1975 or Moench) and leaky (Hantush-Jacob) curves**, with the type-curve plot. On device. At present the tool correctly warns that an unconfined test "needs correction" but gives no solution.
4. **Barometric efficiency correction** for confined aquifers, using the logged baro series.
5. **Nearby well records and levels** (USGS `field-measurements` parameter 72019; California DWR periodic levels, CORS `*`), to set expectations for the aquifer before the test.

**Impossible:** using the phone barometer as a water-level sensor. Its resolution of about 0.5 m and its weather drift make it useless for drawdown.

**Field test (4 min):**
- Theis tab, W(u) at u = 0.01. **Pass:** 4.038.
- Cooper-Jacob: readings 10,0.5 / 100,0.652 / 1000,0.804 (0.152 m per log cycle), Q = 1000 m³/day, r = 30 m. **Pass:** T = 1205.7 m²/day (± 1).
- Slug test demo. **Pass:** K is shown in m/day with r² > 0.99.
- *After upgrade 1:* fill a bucket with a hose, press pump on, and log tape readings each time it beeps. **Pass:** each reading carries the right elapsed time within ±2 s.

---

## 11. processing: Ore processing (two-product recovery, grade-recovery, Bond grinding energy, gravity concentration criterion, route table)

**What it does today.**
- Recovery and mass split from three assays, with tailings sensitivity.
- Grade-recovery curve from flotation tests, with net smelter value to find the paying point.
- Bond energy and cost.
- Concentration criterion.
- A separation-method table.

No sensors.

**Usefulness now: 3/10 for a field geologist.** This is mineral-processing (plant) work. It is correct (f 2, c 20, t 0.2 gives 90.9 %), but field geologists rarely need it. Prospectors running a pan or sluice are the field users here.

**Gap.** Nothing for the prospector's real question: *how much heavy mineral or gold did my pan or sluice catch, and what grade is that per cubic metre?*

**Upgrades, ranked:**
1. **Pan and sluice grade calculator.** Pans per bucket, buckets per m³ (loose and bank), weight of fines, and gold "colours" counted by size class and converted with a size-to-mass table (the table's source must be cited in the tool), giving mg per pan and g per m³ with the uncertainty of small counts (Poisson, stated). On device.
2. **Concentration criterion presets** for gold, cassiterite, garnet and magnetite against quartz in water, so a prospector reads the answer directly.
3. **Magnetic fraction check** using the phone's magnetometer (native app). A magnetite-rich concentrate brought to the phone changes |B| strongly. Present it only as a yes/no indicator of a magnetic fraction, and test before stating anything more.
4. Keep the plant tools as they are.

**Impossible:** assaying with the phone.

**Field test (3 min):**
- Recovery: f = 2, c = 20, t = 0.2. **Pass:** recovery 90.9 %, concentrate mass 9.1 % of feed.
- Bond: Wi 15, F80 10000 µm, P80 100 µm. **Pass:** E = 10 × 15 × (1/√100 − 1/√10000) = 13.5 kWh/t.

---

## 12. Summary table

| Tool | Sensors used today | Usefulness now | Top upgrade | Phone limit to state |
|---|---|---|---|---|
| geophys | none | 4 | Reversed/3-layer refraction + VES inversion | No refraction timing or resistivity from a phone |
| gravity | none | 3 | **Native magnetic traverse** (CMMagnetometer + IGRF + GPS) | No gravimeter, ever |
| seismic | none | 3 | **Live USGS/EMSC "what shook near me" + history** | Phone detects only strong local shaking |
| hole | none | 5 | Phone rig-alignment check + GPS collar | No downhole survey |
| wellsite | none | 5 | Tray photos per interval + durable export | No quantitative fluorescence |
| exploration | none | 5 | **MRDS deposits near me** + GPS sample log | No assays |
| resource | none | 4 | "Check an announcement" intercept audit | Categories are a CP's legal act |
| hydro | none | 5 | **Live nearest gauge** + float-method discharge | No velocity at depth |
| water | none | 6 | GPS three-point flow + WQP nearby data + purge timer | No probe readings |
| pumping | none | 6 | **Live test mode + logger import** | Barometer is no water-level sensor |
| processing | none | 3 | Pan/sluice grade calculator | No assaying |

### Cross-cutting work (do once, benefits all 11)
1. **One small native Capacitor plugin** (Swift, about 150 lines) exposing `CMMagnetometer` / calibrated field, `CMAltimeter` pressure, and 100 Hz `CMDeviceMotion`. It unlocks gravity/magnetics, processing, hole and seismic. The web version must detect absence and say so in one sentence, not fail silently (the `compass` tool currently does fail silently on iOS and on Android without the flag).
2. **GPS autofill and stamp** on every coordinate, elevation and latitude field.
3. **One "near me" data module** that caches results offline. Sources: USGS quake, water and MRDS feeds, WQP, IGRF and Macrostrat, all CORS `*`, verified today.
4. **Durable storage and export** (IndexedDB plus file share), so field data never lives only in `localStorage`.
5. **Built-in known-answer self-tests** (the numbers in each field test above), run on load in debug builds, so a regression can never ship.
