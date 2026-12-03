# R3a — Field measurement tools rebuilt to the instrument standard

Tools: compass, structure, field, navigate, survey, section, crosssection, correlate.
Working copy: `C:\Users\Sephirot\DrNorrieWork\site\` (git). Nothing has been deployed.
Date: 25 Nov 2026.

## Commits (one per tool, plus one line-ending fix)

| Commit | Tool |
|---|---|
| 556d07b, then a follow-up "restore LF line endings" | compass |
| d56283b | field |
| 51d9718 | navigate |
| 272f7c5 | structure |
| 2fbd522 | survey |
| 0a2e970 | section |
| 7940894 | correlate |
| f3c34ec | crosssection |

## How everything was checked

- **Formula checks.** Each tool has `site/<tool>/check.js`. Run it with `node site/<tool>/check.js`. Every one passes:

  | Tool | Checks passed |
  |---|---|
  | compass | 504 |
  | structure | 31 |
  | field | 14 |
  | navigate | 12 |
  | survey | 17 |
  | section | 8 |
  | crosssection | 19 |
  | correlate | 14 |

  Where possible, the checks lift the function source straight out of `index.html`, so they test the code that ships rather than a copy of it.
- **Inline scripts.** Every inline script in the 8 pages passes `node --check`, as do `compass/wmm.js`, `compass/orient.js` and `navigate/walk.js`.
- **Visual check.** Each page was loaded at 375 px from a local `python -m http.server`, with simulated orientation events and real Macrostrat calls. No page scrolls sideways; section had a sideways scroll, which was found and fixed. The server is stopped and the test tab closed.

## Shared engine (new files inside my own tool folders)

### `site/compass/wmm.js` — World Magnetic Model 2025, computed on the phone

- The coefficients are copied unchanged from NOAA's `WMM2025COF.zip`, downloaded from ncei.noaa.gov.
- **Verified against all 100 official NOAA test values** (`WMM2025_TestValues.txt`). Worst differences:
  - declination 0.005°
  - inclination 0.005°
  - total field 0.0004 nT

  The test values are rounded to 0.01°, so this is exact to the precision NOAA publishes.
- The California values match the `geomagnetism` package figures in report 03: San Diego 10.85°, Los Angeles 11.33°, Bakersfield 11.74°, San Francisco 12.82°, Eureka 13.69° E.
- NOAA's online calculator API needs a key, so it was not queried. NOAA's own test file is the stronger check.

### `site/compass/orient.js` — one orientation engine, used by Compass, Field, Navigate and Survey

**One heading event per platform; the two are never mixed.**
- Chrome/Android: only `deviceorientationabsolute`.
- iOS: `deviceorientation` with `webkitCompassHeading`.
- Otherwise the source is flagged as relative and shown in red.

**iOS heading is magnetic — now settled from source, not guessed.**
- WebKit's `Source/WebCore/platform/ios/WebCoreMotionManager.mm` sets the heading from `CLHeading.magneticHeading`.
- So declination is now added on iPhone too. The old code treated it as true north, which put every iPhone strike about 11–13° off in California.
- iOS alpha comes from Core Motion in an arbitrary frame. The engine keeps the offset between that frame and the compass, updated only while the phone is within 45° of flat. Steep and upright readings are carried by the gyroscope.
- `webkitCompassAccuracy` is shown on screen and used for the warnings.

**Other parts of the engine:**
- Dip and plunge come from gravity.
- The camera axis is computed properly (azimuth and elevation of −Z).
- Sun position uses the NOAA solar equations (after Meeus).
- Also included: circular statistics, Student-t 95 % intervals, beeps and vibration.

**Checks in `compass/check.js`:**
- Sun against Meeus Example 25.a (declination −7.785°) and Example 28.a (equation of time 13.71 min).
- Sun against the NREL SPA test case (Reda & Andreas 2004): azimuth 194.343° against 194.340°, zenith 50.109° against 50.112°.
- Placement independence: 6 planes × 24 phone rotations give a strike error of 0. The old Field formula is wrong by up to 180°.
- Plane and line round trips, Fisher R, and Butler's α95 approximation.

---

## 1. COMPASS

### What changed
- **HERE, NOW card, before any tap**:
  - declination at your GPS position (WMM2025), its annual change, inclination and field strength;
  - the sun's azimuth and elevation, and the direction an upright stick's shadow points;
  - this phone's own measured error from its last calibration.
- The dial shows the magnetic-north line and the sun.
- **Single heading source**, and declination is added on **every** platform, iPhone included. Declination can be overridden by hand; the source is shown with every heading.
- **Calibrate** mode, about 3 minutes:
  1. Figure-eight for 15 s, timed with tones.
  2. Still test for 10 s. Pass: SD under 1° and no jumps. This is the Android frame-mixing test (C-1) built into the app.
  3. Five separate placements against a known direction: either the computed sun shadow (refused above 70° elevation or below 2°) or a typed map bearing.

  The result shows the mean error, the SD, the Student-t 95 % interval of the mean, the worst placement, and a verdict word. The offset can be applied and is stored per phone. The text states the measured value, plus the literature figures (Nováková & Pavlis 2017; Tavani et al. 2022) as context.
- **Plane and lineation: repeat placements.**
  - Each placement averages 1 s of readings.
  - The uncertainty is the spread between placements, plus α95 once there are 3 or more. This replaces the old α95 taken from 30 samples in 0.5 s, which measured hand tremor.
  - A placement more than 5° from the mean is marked red.
  - Each reading keeps the plane type, device, declination and its source, the calibration offset, and the heading source.
- **Sight**: the bearing and elevation of the **camera axis**, with the "too tilted" warning removed.
- **Sun compass**: a live "sun minus phone" difference, and declination measured from the shadow, with the phone flat.
- **Exports**: CSV with all the metadata, and GeoJSON with StraboSpot-style `orientation_data`.
- **Iron check**: compares measured field strength with the WMM total field where the Magnetometer API exists, and reports the iOS accuracy figure.
- The `<script src="/share.js">` with an inline body never ran, so the share button was dead. The script is now split and the button works.

### Sources
- NOAA/BGS WMM2025 and its test values.
- WebKit source (WebCoreMotionManager.mm).
- Meeus, *Astronomical Algorithms* (1998).
- Reda & Andreas (2004), NREL SPA.
- Fisher (1953).
- Butler (1992).
- Allmendinger, Siron & Scott (2017).
- Nováková & Pavlis (2017).
- Tavani et al. (2022).

### Checks
504 pass. The figures are under the shared engine above.

### Unverified
- The accuracy actually achieved on the founder's phones. The app measures it; I did not.
- Android Chrome emitting both events at once (the cause of C-1) is not reproduced here. The code now listens to only one event, whatever Chrome does.

### Shared-file changes needed
- `sw.js`: add `/compass/wmm.js`, `/compass/orient.js` and `/navigate/walk.js` to `PAGES` so they are precached. They are already cached on first use through the cache-first asset path.

### 5-minute founder test (phone)
1. Open Compass outdoors with location on.
   - **See:** "MAGNETIC NORTH IS 11.x° EAST OF TRUE" in Ventura or Los Angeles.
   - **Pass:** within 0.1° of NOAA's calculator for the same place.
2. Tap START, lay the phone on a table, then Calibrate → step 2.
   - **Pass:** PASS, with SD under 1° and 0 jumps.
3. In sun, put a pen upright on the ground and lay the phone along its shadow, top away from the pen. Run Calibrate step 3 five times.
   - **See:** mean error, SD and 95 %.
   - **Pass:** |mean| ≤ 3° and SD ≤ 2°, on the iPhone **and** on an Android.
4. Plane mode on a tilted book: 4 placements, rotating the phone 90° each time.
   - **Pass:** spread ≤ 3°, and dip within 1° of a protractor.

---

## 2. FIELD notebook

### What changed
- **Strike/dip rebuilt on the shared engine.**
  - Strike comes from the pole of the screen (full rotation matrix), so any placement works. Dip comes from gravity, with WMM declination.
  - Old formula: `strike = heading − 90`, `dip = tilt`. `check.js` shows it was wrong by up to 180° in strike direction, or 90° in the strike line.
  - The dial caption now states the declination and its source.
- **Repeat placements** (3–5) with spread, α95, red outliers and beeps; then ATTACH puts the reading on the station.
- **HERE, NOW card on open:**
  - the Macrostrat unit under you (name, age, lithology, description; queried at 0.01°, last 60 spots cached);
  - declination;
  - GPS accuracy;
  - storage used, with the limit stated in numbers (about 5 MB, which is roughly 15–25 photos).
- A saved station's plane is now **appended to `norrie_planes`** (`src:'field'`, with its station number). Map, Structure, Cross-section and Terrain all read that store, so Field dips now appear in them (F-3).
- The duplicated 215 KB portrait is removed: the "about" image copies the splash image's src. The page went from **513 KB to 312 KB**.
- GPS altitude is labelled "GPS height (WGS84 ellipsoid, not sea level)".
- Voice notes use `navigator.language`.
- "Slope azimuth" is relabelled "Direction walked downhill".

### Sources
- Macrostrat API (CC-BY 4.0), CORS checked (`Access-Control-Allow-Origin: *`).
- WMM2025.
- Snyder (1987), *Map Projections — A Working Manual*, USGS PP 1395.
- Ragan (2009).

### Checks
14 pass:
- placement independence;
- true thickness — SE-1 = 5.00 m, SE-2 = 0.00 m, opposed slope 7.66 m, along strike 0;
- three-point — exact 045/30 recovered;
- UTM on the Clarke 1866 ellipsoid against Snyder's worked example: 627106 E, 4484124 N against 627106.5 and 4484124.4;
- DMS and haversine.

### Unverified / not done
- **Photos still live in localStorage.** The limit is now stated on screen, but moving photos to IndexedDB blobs is still to do.
- A StraboSpot export of whole stations is not done. Compass exports planes as GeoJSON.

### Shared-file changes needed
None.

### 5-minute founder test
1. Open Field.
   - **See:** HERE, NOW naming the rock unit under you, and the declination.
2. Prop a book at an angle. START SENSORS, then lay the phone on it with the top edge pointing **along strike** (level across the slope) and CAPTURE. Rotate 90° and capture again, then twice more.
   - **Pass:** spread ≤ 3°. The strike equals the Compass Plane reading within 3°. This was the 90° failure (F-1).
3. ATTACH, CAPTURE POSITION, SAVE STATION, then open Structure.
   - **Pass:** the plane is in "YOUR READINGS", marked as coming from Field.

---

## 3. NAVIGATE

### What changed
- The heading now comes from the shared engine: one event per platform, iPhone treated as magnetic, WMM declination applied.
  - The camera direction is used when the phone is upright.
  - A red notice shows if the browser gives only a relative heading.
  - If the iPhone rates its own accuracy worse than ±15°, the page asks for a figure-eight.
- **LIGHT LEFT · WALK BACK card** on the Home tab:
  - sunset and the end of civil dusk for where you stand;
  - walking time back by Naismith's rule, along the recorded trail with the ascent counted, or as a straight line;
  - a verdict: "BACK BY 16:05 · 40 min OF LIGHT SPARE", "LEAVE NOW", or "YOU WOULD ARRIVE … AFTER SUNSET".
- The emergency SMS now includes `https://maps.google.com/?q=lat,lon`, the MGRS position and the accuracy.

### Sources
- Naismith (1892), as stated in Scarf (2007), *J. Sports Sci.* 25:719.
- NOAA solar equations.
- US Naval Observatory, *Almanac for Computers* (1990), as the independent sunset check.
- Haversine: Sinnott (1984).
- Aviation Formulary: LAX–JFK, 2144 nm.

### Checks
12 pass:
- Naismith: 8 km + 600 m = 2.6 h.
- Sunset agrees with the USNO method within 1 minute at 5 places: Los Angeles, New York, Sydney, Fairbanks and Greenwich. Los Angeles on 24 Nov 2026 is 16:45 PST.
- Ascent ignores GPS wiggles under 5 m.
- Dead-reckoning step round trip.
- LAX–JFK distance.

### Unverified
- The 5 m noise band on GPS ascent is a judgement and has not been field-tested.
- Naismith suits a fit adult on a path. The screen says so.

### Shared-file changes needed
- `sw.js`: precache `/navigate/walk.js`.

### 5-minute founder test
1. At the car, tap Vehicle. Walk about 300 m with the screen on, past a slope if there is one.
   - **See:** the LIGHT LEFT card showing sunset, walk-back time and a verdict.
   - **Pass:** sunset within 2 min of timeanddate.com, and walk time within about 30 % of what the return actually takes.
2. On Android, hold the phone flat.
   - **Pass:** the arrow points to the car and does not flicker.
3. Emergency → send position by text to yourself.
   - **Pass:** the message contains a tappable maps link.

---

## 4. STRUCTURE

### What changed
- **The rose is fixed.**
  - 36 bins of 10° over 0–360°. Strikes are mirrored to strike + 180; lineations are binned by trend with no mirroring.
  - Petal area is proportional to count (Nemec 1988).
  - The old rose drew 045° at 090° and 270°.
- **The Kamb counting area was wrong.**
  - The code used A = 3/n. Kamb (1959) requires E = 3σ, which gives A = 9/(n+9).
  - Contours are now real marching-squares lines at 2σ, 4σ, 6σ…, labelled, with E and σ stated in the legend.
  - There is an optional 10° equal-area grid.
- **Hand-over bug:** readings sent from the clinometer were placed in the box, but `compute()` ran on empty data. They are now parsed.
- **YOUR READINGS card on open:**
  - loads every plane from Compass and Field, and plots Compass lineations on the same net as blue triangles;
  - shows the mean plane, Woodcock K and C, the fold axis, and a verdict word (CLUSTER or GIRDLE · FOLDED);
  - when there is no data, offers a worked example with a known answer: an exact fold about 030→20, labelled synthetic.
- For girdle data (K < 1) the page says the Fisher mean is not meaningful and leads with the π-axis.
- The share buttons were dead (same `share.js` problem as Compass). Fixed.

### Sources
- Kamb (1959); Vollmer (1995).
- Woodcock (1977).
- Fisher (1953).
- Lisle & Leyshon (2004), *Stereographic Projection Techniques*.
- Ragan (2009).
- Nemec (1988).

### Checks
31 pass:
- equal-area radius at 30° plunge = 0.7071 R;
- Kamb E/σ = 3 for n = 10–1000;
- Jacobi eigenvalues 3, 1, 1;
- Woodcock K;
- rose S-1 bins (four entries of 045 fill the 040–050° and 220–230° bins);
- π-axis of the exact fold = 30.00 / 20.00;
- rake 30° on 000/30 gives 026.57 / 14.48, as Ragan's formula gives;
- plane intersection against the apparent-dip formula;
- P/T of a normal fault (P plunges 75°);
- unfolding about strike.

### Unverified
- No dataset from a published paper is embedded. The worked example is synthetic, with an exact known answer, and is labelled as such.

### Shared-file changes needed
None.

### 5-minute founder test
1. **S-1:** clear the box, type `045 30` four times, choose Rose.
   - **Pass:** petals point NE and SW.
2. Press "Load the worked example".
   - **Pass:** GIRDLE · FOLDED, with fold axis 030→20.
3. **S-3:** after Field test step 3, choose "Load my readings".
   - **Pass:** the mean plane equals the book within 2°.

---

## 5. SURVEY

### What changed
- **LIVE CLINOMETER card at the top:**
  - rear camera with a crosshair;
  - the camera-axis elevation in large type, computed from gravity (β, γ) with no magnetometer;
  - TOP and BASE taps, each averaging 0.5 s, with tones;
  - for each target: n, SD and Student-t 95 %;
  - the height with its error, propagated from the measured angle spread and, where known, the distance error.
- **Distance options:**
  - typed;
  - paces × measured pace length (±3 % stated);
  - two GPS positions, averaged by mark.js, with the error taken as the two accuracies combined.
- **Measuring on a photo:** load a photo with a scale bar, tap the bar's ends, then tap any two points. Tapping error (±2 px per tap) is stated, along with the square-to-camera assumption.
- Results go to the journal through `NMARK.set`.

### Sources
- Trigonometric heighting (Uren & Price; Bannister et al.). The formula is standard, and an exact case is used.
- Stereo depth error: Hartley & Zisserman (2003).
- W3C DeviceOrientation frame.

### Checks
17 pass:
- a 40 m face from 100 m comes out at exactly 40.00 m;
- the baseline method gives 35 m and 100 m exactly;
- the worst-case error bound (0.733 m) matches linear propagation (0.732 m) and is never exceeded by Monte-Carlo (0.728 m);
- a 26 mm lens gives a 69.39° field of view;
- the camera-elevation formula matches the rotation matrix over 153 orientations;
- tap statistics.

### Unverified
- EXIF focal length is not read.
- Phone clinometer accuracy in the field has not been measured here; the app's tap spread measures it each time.

### Shared-file changes needed
None.

### 5-minute founder test (SU-1)
1. Pace or tape 20 m from a lamp post or building of known height. Tap START + CAMERA.
2. Tap TOP 3 times, then BASE 3 times.
   - **See:** height ± error.
   - **Pass:** within 5 % of the known height, with the known height inside the stated ± range.

---

## 6. SECTION (Measured sections)

### What changed
- **THE COLUMN UNDER YOU on open.** This is the Macrostrat regional column at your position:
  - every unit, top first, with its published thickness range, lithology and age;
  - total strata as a range, for example 4,778–16,413 m at the Grand Canyon test point;
  - "Load it as a reference section" turns it into a log.
- **Jacob's-staff mode:**
  - the phone is taped along the staff; its tilt from vertical comes from gravity and is compared with the bedding dip;
  - a tone sounds within 2° of perpendicular;
  - "+1 STAFF" adds one staff length of true thickness.
  - The error of a 5° lean is stated (0.4 %), and the screen says the phone does not check the lean direction.
- **Dip from the last plane** recorded in Compass or Field.
- **Named sections:** every section is kept by name in `norrie_secs_v1`, so Correlate can read them all. The current section stays in `norrie_sec_v1` for compatibility.
- The traverse label is now "Walked downhill toward az °"; the old label was ambiguous.

### Sources
- Macrostrat `/units` API (CC-BY), CORS checked.
- Ragan (2009).
- Compton (1985), *Manual of Field Geology*, for the Jacob's staff.

### Checks
8 pass:
- SE-1 = 5.000 m and SE-2 = 0.000 m;
- slope and dip opposed = l·sin(δ+σ), and the same-sense case;
- the vector form equals Ragan's sinδ·cosσ·sinα − cosδ·sinσ form for an oblique traverse;
- staff arithmetic.

### Unverified
- Lithology fills are still flat colours, not FGDC patterns.
- Mapping Macrostrat lithologies to the app's 15 lithologies is approximate.

### Shared-file changes needed
- `team/index.html` (another builder's tool) could also pull `norrie_secs_v1`.

### 5-minute founder test
1. Open Section.
   - **See:** the units expected under you (Ventura: Quaternary and Neogene units), with thicknesses.
2. Enter measured 10, slope 0, dip 30, dip az 90, walked-downhill az 90.
   - **Pass:** 5.000 m.
3. Tape the phone to a broom handle, set dip 20 and START TILT, then lean the handle.
   - **Pass:** the tone sounds at 18–22° of lean.

---

## 7. CROSSSECTION

### What changed
- **Geology sampled along the whole line** instead of at 5 points:
  - up to 25 points, rounded to 0.01°, deduplicated, and cached (capped at 400 entries);
  - a coloured band of the mapped unit runs under the ground line;
  - contacts are drawn midway where the unit changes;
  - the resolution limit (about ±0.5 km) is stated.
- **On open:** the page rebuilds the last line. Otherwise it draws 2 km from where you stand along the dip direction of your nearest reading (so it shows the true dip), or due east if there is none.
- Field dips now project onto the section through the shared store.
- The "public domain" wording is corrected. AWS Terrain Tiles are built from SRTM, 3DEP/NED, ETOPO1, GMTED and others, with attribution required; the page links the Tilezen attribution list.
- **Visual check:** a 12 km N–S line from the Grand Canyon South Rim gives 722–2,094 m of relief. The units, in order, are Hermit, Supai group, Redwall, Brahma and Vishnu schist, Hakatai, Muav and Esplanade, with 9 contacts.

### Sources
- Macrostrat.
- AWS Terrain Tiles / Tilezen attribution.
- Ragan (2009) for apparent dip.
- OpenStreetMap wiki for the slippy-map tile formula.
- Movable Type (destination point).

### Checks
19 pass:
- apparent dip with δ 30°, β 40° = 23.86°;
- X-2 cases;
- three-point problem, 060/25 exact;
- vertical exaggeration: 10° at ×2 = 19.42°;
- tile maths;
- Terrarium decoding;
- destination point;
- contact placement.

### Unverified
- No Busk or kink construction yet.
- Contacts are only as precise as the Macrostrat map scale and the 0.01° rounding.

### Shared-file changes needed
None.

### 5-minute founder test
1. Open Cross-section after recording one plane in Compass.
   - **See:** a 2 km section drawn on its own, along that plane's dip direction.
2. **X-2:** set the azimuth to the plane's dip direction, then perpendicular to it.
   - **Pass:** the apparent dip shown equals the true dip, then about 0°.
3. **X-1:** draw a line across a valley you know.
   - **Pass:** the valley-floor height is within about 10 m of the topographic map.

---

## 8. CORRELATE

### What changed
- **COLUMNS AROUND YOU on open.** Up to 6 adjacent Macrostrat columns are:
  - converted to logs (thickness = the middle of the published range; consecutive members merged);
  - hung on the unit shared by the most columns;
  - drawn automatically.

  At the Grand Canyon test point: 6 columns hung on the Moenkopi Formation, which is present in all 6, across 287 km.
- "Use my measured sections" reads every saved section.
- **Tie lines** (dashed) join the top of each unit between neighbouring sections.
- **The "Wheeler diagram" is renamed "Present / absent".** Without ages it is a presence/absence chart, and the text says so. The cells read "absent", not "hiatus", and the axis reads "younger units", not "time".

### Sources
- Macrostrat `/columns` and `/units` (CC-BY), CORS checked.
- Sclater & Christie (1980), *J. Geophys. Res.* 85:3711.
- Allen & Allen, *Basin Analysis*.

### Checks
14 pass:
- **CO-1:** every ASH base sits at 0, and Kestrel's limestone is absent;
- decompaction conserves solid thickness. 100 m of shale at 2.0–2.1 km restores to 194.5 m at the surface, and the bisection solver matches an independent Newton solution;
- porosity at depth;
- the no-move and deeper-burial cases.

### Unverified
- The "limestone φ0 0.51, c 0.60/km" preset is not among the Sclater & Christie values I could confirm; shale, sandstone and chalk are. It should be sourced or removed.
- No LAS import yet.

### Shared-file changes needed
None.

### 5-minute founder test
1. Open Correlate with location on.
   - **See:** "COLUMNS AROUND YOU", a number of columns, and the unit they are hung on, with the panel drawn.
   - **Pass:** the named datum appears in each column drawn.
2. **CO-1:** paste the default four logs back in and hang them on ASH.
   - **Pass:** ASH sits on one dashed line, and Kestrel's limestone is reported absent.

---

## Shared-file changes needed (all tools)

1. **`sw.js`:** add `/compass/wmm.js`, `/compass/orient.js` and `/navigate/walk.js` to `PAGES`, and bump `VERSION`. Until then they are cached on first use, cache-first, which already works offline after one visit.
2. **`team/index.html`** (another builder's tool): pull `norrie_planes` (which now includes Field planes), `norrie_lines` and `norrie_secs_v1`.
3. **`map` and `terrain`** (another builder's tools): no change is needed for Field dips to appear, because they read `norrie_planes`. Records now carry the extra fields `src`, `type`, `decl`, `declSrc`, `cal`, `dev`, `spread`, and `n` as the number of placements. Their code ignores unknown fields.

## Data-format note

`norrie_planes` keeps its old fields (`strike`, `dip`, `dipDir`, `n`, `k`, `a95`, `when`, `pos`). Two meanings change:
- `n` is now the number of placements, not the number of samples.
- `k` is the Fisher κ of the placements.
