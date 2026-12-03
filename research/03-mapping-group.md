# 03 — Field mapping & data group: audit and research

Dr. Norrie's Geologist App · tools covered: compass, structure, field, journal, samples, section, crosssection, correlate, survey, navigate, map, terrain, today, team
Prepared 24 Nov 2026. This is research only: no file in `www\` was changed.

**Method.** I read the source of each tool (`www\<tool>\index.html`) and the shared scripts it depends on (`mark.js`, `keep.js`, `sense.js`, `native\norrie-native.js`). I then researched the field-software landscape and the accuracy literature. Sources are listed at the end, and anything I could not verify is marked **UNVERIFIED**.

**Scores** run from 0 to 10 and measure how useful each tool is today to a working field geologist, compared with the best free tool for the same job. They are not a judgement of effort or code quality.

---

## 0. Summary of the group

### The four problems that make the group feel "useless" in the field

These are found in the code, not guessed.

**1. The "Field" notebook's strike is wrong in most placements, and it has no declination.**
- `field/index.html` sets `strike = heading − 90` and `dip = total tilt of the phone`.
- That is only correct when the top edge of the phone happens to point straight down-dip.
- Lay the phone any other way on the bedding plane and the strike is wrong by the angle between the phone's long axis and the dip direction, up to 90°. The screen does not tell the user to align the phone.
- The page applies no declination at all, yet the dial is captioned "red tick is true north, always". On Android, which gives a magnetic heading, the error is the local declination (about 11–12° in Southern California) on top of the placement error.
- The Compass tool does this correctly, using the full rotation matrix and Fisher averaging. The two tools do not share code.

**2. On Android the heading may interleave two reference frames.**
- `compass`, `field` and `navigate` all attach the same handler to both `deviceorientationabsolute` and `deviceorientation`.
- On Chrome for Android, `deviceorientation` reports a *relative* alpha whose zero is arbitrary. The code uses whichever event arrived last.
- If both events fire, the heading jumps between two frames many times a second. The steadiness meter then reads "INTERFERENCE", and every strike and bearing is unreliable.
- This needs confirming on a real Android phone (field test C-1 below). It is a likely cause of "the compass is useless".

**3. The "Geology" layer on the Map is not a geological map.**
- `map/index.html` asks Macrostrat for the *single* unit under the centre of the screen. It then paints one flat colour at 22 % opacity over the *whole screen*.
- There are no polygons, no contacts and no faults. Panning changes the tint, nothing more.
- None of it is cached for offline use. With no signal there is no geology at all, while the base map still works.
- Macrostrat publishes free CC-BY map tiles (`tiles.macrostrat.org/carto/{z}/{x}/{y}.png`, plus `.mvt` vector tiles). These would show real mapped polygons and can be cached like the base map.

**4. On iPhone, declination is probably never applied.**
- `compass` and `navigate` treat iOS `webkitCompassHeading` as a true-north heading.
- The available evidence says it is magnetic (§2). If so, every iPhone bearing and strike is about 11–13° off in California, labelled "true".
- Field test C-2 confirms it in five minutes.

### Two structural problems behind most of the smaller complaints

**Data is split across five stores that do not talk to each other.**

| Store | Written by | Read by |
|---|---|---|
| `norrie_app_v1` | Field stations | Field, Team |
| `norrie_planes` / `norrie_lines` | Compass | Structure, Map, Cross-section, Terrain, Today |
| NMARK journal | all MARK buttons | Journal, Map, Navigate |
| `norrie_samp_v1` | Samples | Team |
| `norrie_sec_v1` | Measured section | Team |

- A dip recorded in Field never appears on the Map, the Cross-section, the 3D Terrain or the Stereonet.
- Team's "Pull" skips the compass planes and the journal marks.
- A professional app (StraboSpot, FieldMOVE, Rockd) has **one observation record** ("spot") that holds position, photos, orientations, samples and notes. Every view reads that one record.

**Photos are stored as base64 text inside `localStorage`.**
- The limit is about 5 MB per site, which is a few dozen 1024-px photos. After that the station will not save ("STORAGE FULL").
- `keep.js` already requests persistent storage, which is good. Photos still belong in IndexedDB or OPFS as binary blobs, and in the iOS app in the Files container.
- `field/index.html` also embeds the same 215 KB JPEG twice, which is 430 KB of a 513 KB page.

### Scores at a glance

| Tool | Now | Main gap |
|---|---|---|
| compass | **5** | Strike/dip maths are correct, but: Android frame bug (probable), no automatic declination, no AR sighting, no calibration routine, stats overstate precision |
| structure | **7** | Correct stereonet maths. The rose diagram is plotted at doubled azimuths (bug). No true contour lines, no lineations-with-planes, no Stereonet/Strabo import |
| field | **3** | Wrong strike unless aligned; no declination; photos in localStorage; separate from all other tools |
| journal | **6** | Good one-tap marks and exports; no map behind the plot, no photos, no orientation data |
| samples | **6** | Solid chain-of-custody and Code 128 labels; no QR, no IGSN, no link to stations |
| section | **6** | Good graphic log and true-thickness maths; no Jacob's-staff mode, no SVG patterns to FGDC standard |
| crosssection | **6** | Correct apparent dip and DEM profile; geology sampled at only 5 points; ignores Field dips |
| correlate | **4** | Text-only input; does not read the Section logs; the Wheeler diagram is a presence/absence grid |
| survey | **4** | Correct calculators, but every angle must be typed although the phone has a clinometer; no photo measuring |
| navigate | **7** | Anchors, backtrack, pace-and-compass, SOS: genuinely useful. Same heading bug; trail stops when the screen sleeps (stated honestly) |
| map | **4** | Offline base maps and georeferenced sheets are good; the geology is a single tint; bulk OSM downloads break OSM tile policy |
| terrain | **6** | Real WebGL 3D with planes as discs, profiles, slope; 30 m DEM (stated honestly) |
| today | **5** | Pleasant day summary and sunset warning; dashboard only |
| team | **5** | Merge-by-union is sound; misses compass planes and journal marks; duplicates section beds on every pull (bug) |

---

## 1. What professional field geologists use in 2026

Sources for this section are listed in §17.

**FieldMOVE Clino (phone) and FieldMOVE (iPad), Petroleum Experts (Petex)**
- Both are free.
- Clino exports CSV, KMZ and MOVE files.
- I found **no official retirement notice**. The apps are in maintenance mode: the last Clino iOS release is v3.1.3 (June 2025) and the last FieldMOVE iPad release is v1.7.6 (Oct 2024).
- The Android tablet app appears to have been delisted from Google Play in January 2025. This comes from a third-party aggregator and Petex has not confirmed it.
- "Retired" should not be stated. "Maintenance-only" is accurate.

**StraboField / StraboSpot (NSF-funded, free, open source)**
- iOS and Android, offline basemaps.
- Data model: Project → Dataset → **Spot**, stored as GeoJSON Feature.
- Each spot carries `orientation_data` (strike, dip, dip_direction, trend, plunge, rake), `samples`, `images` and tags.
- It has a public REST API with Basic authentication.
- This is the community interchange standard. Stereonet Mobile already syncs with it.

**Stereonet Mobile (R. Allmendinger)**
- Free, but Apple devices only.
- Measures planes and lines with the phone, including **augmented-reality sighting through the camera** of planes you cannot touch.
- Analysis: means, cylindrical best fit, contours, rose diagrams, rotations, slope stability. Since v4.5 it corrects for the camera bump.
- Moves data to and from Stereonet 11 desktop and StraboSpot.
- This is the benchmark for the Compass and Structure tools.

**Rockd (Macrostrat)**
- Free.
- Geologic map under your feet, with an offline cache. Check-ins carry photo, notes and strike/dip, and are tagged to Macrostrat units.
- Reviews report lost unsynced check-ins, so data safety is a known weakness of the leader.

**QField (QGIS)**
- Free, open-source GIS in the field, working with GeoPackage.
- The free QFieldCloud tier has 100 MB.
- Professionals use it for serious mapping forms.

**Mergin Maps**
- No longer has a free hosted tier, except for academic and non-profit users.

**Avenza Maps**
- The free tier **no longer allows importing your own maps**; Plus costs $34.99 a year.
- This opens an opportunity: free georeferenced-sheet import already exists in our Map tool.

**SW Maps**
- Free GNSS and GIS collector.
- Exports KMZ with photos, Shapefile, GeoJSON, GeoPackage and CSV. Has an NTRIP client for corrections.

**BGS**
- Retired the iGeology app in 2022 and replaced it with the **BGS Geology Viewer, a PWA**. A national survey chose the same delivery model as this app.

**What a modern field geologist expects, at minimum:**
1. Phone strike/dip with a calibration warning.
2. A real geologic map offline.
3. One record per outcrop holding photos, orientations, samples and notes.
4. Export to CSV, GeoJSON, KML and ideally StraboSpot.
5. A stereonet.

Our app has most of these pieces. They are spread across tools that do not share data.

---

## 2. Phone sensors: what the research says

Findings from the literature brief; citations are in §17.

- **Dip is reliable.** Dip comes from gravity through the accelerometer.
  - Nováková & Pavlis (2017) measured pitch error under ±1°.
  - Tavani et al. (2022) compared about 500 planes measured with an iPhone 12 Pro against a Brunton TruArc. They found a mean difference of about 3.6° (SD about 3.4°), driven by **strike/azimuth, not dip**.
- **Strike/azimuth is the weak part.** It comes from the magnetometer.
  - Allmendinger, Siron & Scott (2017, *J. Struct. Geol.* 102) found iOS devices adequate for all but the most demanding work, provided they are kept away from metal and electronics, and questioned Android sensors. Phones are also about 10× faster than an analog compass, which makes repeat readings cheap. Their full checklist sits behind a paywall and is **UNVERIFIED** in detail.
  - Nováková & Pavlis (2017, *J. Struct. Geol.* 97) tested an Android phone with seven apps against a Freiberg compass on 25 fractures. Azimuth discrepancies reached **80°**, even after the phone had passed a stability test. A tablet's magnetometer was "unacceptably unstable".
  - Their recommendations:
    - calibrate first;
    - beware magnets, including **magnetic phone-case clasps**, magnetic rocks, steel, power lines, watches and field computers;
    - many free apps have no calibration tool.
  - A GSA 2017 abstract found Brunton-versus-phone differences statistically significant, but no significant difference between iOS and Android. This is counter-evidence worth stating.
  - The professional rule is to **check against a Brunton or a known bearing at the start of each day**, wait for the reading to settle, take several readings per surface, and record which device was used.
- **iOS Safari exposes `webkitCompassHeading`, which iOS computes itself.**
  - Apple's original proposal defined it as measured "from magnetic north", and compatibility notes describe it the same way. Apple's current documentation was not retrieved, so this is second-hand. The working rule is to **treat it as magnetic and apply declination yourself**.
  - `compass` assumes it is true north, and so applies no declination on iPhone. If it is magnetic, every iOS bearing and strike is off by the declination: about +11° in Los Angeles and +13° in San Francisco. Field test C-2 settles this on the owner's phone.
  - There is also `webkitCompassAccuracy`, a ± figure in degrees that the app could show and use to gate readings. The app does not use it today.
- **GPS height and accuracy.**
  - The W3C Geolocation spec defines `altitude` as height **above the WGS84 ellipsoid**, not above sea level. In California the two differ by about 30–35 m.
  - It defines `accuracy` at **68 % confidence (1σ)**.
  - Field, Journal and Navigate show phone altitude as "Elevation". It should be converted to sea-level height with a geoid model (EGM96 or EGM2008 grid, a small file used on the device) or labelled "GPS height (ellipsoid)".
  - On iPhone, Core Location in the native app returns sea-level altitude directly.
- **Chrome for Android: use only `deviceorientationabsolute`.** `deviceorientation` is relative.
- **No browser exposes raw GNSS.** The Generic Sensor `Magnetometer` is not available in Safari and is behind a flag in Chrome, so the app's "field strength" check almost never runs.
  - A native layer (the Capacitor iOS app) *could* read Core Motion's calibrated magnetic field, heading accuracy (`CLHeading.headingAccuracy`) and Core Location's true heading.
  - It currently forwards only the WebKit events.
- **Declination.** The World Magnetic Model WMM2025 was released on 17 Dec 2024 and is valid 2025–2030.
  - It is public domain and can be computed on the device with no network.
  - The free npm package `geomagnetism` 0.2.0 (Apache-2.0) bundles `wmm-2025.json`.
  - A local run for 24 Nov 2026 gave these declinations (east):

    | Place | Declination |
    |---|---|
    | San Diego | 10.85° |
    | Los Angeles | 11.33° |
    | Bakersfield | 11.74° |
    | San Francisco | 12.82° |
    | Eureka | 13.69° |

  - NOAA's online calculator API requires a key, so on-device is the better route.
- **No calibration state reaches a web page.** No web API exposes magnetometer calibration events, so the app must prompt the figure-8 motion itself and run a known-bearing check. The Capacitor Motion plugin only wraps the same web events, so a true heading in the iOS app needs a small custom Core Location plugin.
- **Lidar from the web.** iOS Safari has no WebXR `immersive-ar`, so a web page cannot reach the iPhone lidar. Android Chrome supports WebXR with the ARCore Depth API on some phones.
- **iPhone Pro lidar.**
  - Luetzenburg et al. (2021, *Sci. Rep.* 11:22221) found about ±1 cm accuracy on objects larger than about 10 cm, ±10 cm on a 130 m cliff, and a maximum range of about 5 m.
  - Tavani et al. (2022) found an effective range in the field of about 3 m, and pose drift on scenes wider than about 10 m.
    - Their 3D Scanner App and Polycam models had a correct vertical axis, **but X/Y were not tied to north**.
    - A georeferenced model needed 5 % rescaling and a large rotation to match RTK survey points.
    - The planes are good for casual and geo-heritage use. Their azimuths need a separate compass reference.
  - For planes on point clouds on a computer, the CloudCompare Compass plugin (Thiele et al. 2017, *Solid Earth*) is the free standard.
  - RealityCapture, renamed RealityScan 2.0, is free below US$1M revenue.
  - Lidar is **not reachable from a web page**: iOS Safari exposes no depth or WebXR depth API. It would need native ARKit code in the iOS app.
- **Photogrammetry.**
  - Structure-from-motion outcrop models (Agisoft Metashape, RealityCapture, Meshroom, OpenDroneMap) are processed on a computer or server, not in a phone browser.
  - The phone's job is to *capture properly*. Our Survey tool's shot-planning advice is correct and useful.

---

## 3. COMPASS (`/compass/`) — score 5/10

### What it does today
1. The user taps START SENSORS. iOS asks for motion permission.
2. A dial and a large heading appear.
3. Below the dial: true heading, magnetic heading, declination, back-bearing, tilt (level / tilted / too tilted), and "steadiness" (the circular standard deviation of the last 25 headings, flagged as INTERFERENCE above 4°).
4. There are six modes:
   - **Plane:** lay the phone on the rock and press HOLD STILL & RECORD. It averages 30 sensor samples (about 0.5 s) and shows strike/dip, dip direction, quadrant notation, dip from gravity, Fisher κ and α95.
     - The records are kept (up to 500) with position and UTC time.
     - They can be exported as CSV (strike RHR, dip, dip direction, n, κ, α95, latitude, longitude, UTC), shared as a file, or sent to Structure.
   - **Lineation:** trend and plunge with the same averaging.
   - **Bearings:** named sightings.
   - **Sight:** a camera view with a crosshair.
   - **Sun compass:** computes the sun's azimuth and elevation from time and GPS. Recovers true north from a shadow, and can estimate declination.
   - **Resection:** intersects back-bearings to two or three landmarks typed in as latitude/longitude.
5. **Check for iron** compares dip from the orientation sensor with dip from gravity, and runs a raw magnetometer check where the browser allows it.

**Sensors used:** DeviceOrientation (magnetometer and gyroscope fusion), DeviceMotion (gravity), geolocation, camera.
**Offline:** fully offline once loaded.

### Verified correct
- The pole/strike/dip maths from the rotation matrix.
- The equal-area and Fisher formulas.
- Dip taken from gravity.
- The sun position (NOAA low-precision formula, about 0.01° in declination).
- The resection geometry.

### Defects and gaps
1. **Probable Android frame mixing**: both orientation events feed the same handler (see §0).
2. **Declination defaults to 0.** Android users get magnetic strike labelled "true" unless they type in a value.
   - There is no WMM model on the device.
   - The code treats iOS `webkitCompassHeading` as true north and applies no correction. The available evidence says it is magnetic, which would put every iPhone strike about 11–13° wrong in California (§2).
3. **α95 overstates precision.** The 30 samples are taken within about half a second, so they are not independent. The α95 measures hand tremor, not measurement error.
   - A real uncertainty needs 3–5 *separate placements* of the phone, which is the practice Allmendinger recommends.
4. **Steep planes on iOS.** On iOS the azimuth comes from `webkitCompassHeading`, which iOS defines for the phone's top edge. On near-vertical planes it can become unstable.
   - A robust method takes the azimuth of the pole vector from a fused quaternion, using the native Core Motion attitude in the iOS app.
5. **Declination from the sun is impractical as built.** It asks the user to point the top of the phone at the sun. With the phone tilted up toward the sun, the heading is degraded.
   - Better: lay the phone flat and align its long edge with the shadow of a vertical pencil. The app knows the shadow azimuth, so declination = shadow azimuth − magnetic heading.
6. **Camera sight.** It uses the same heading formula. That happens to be correct when the phone is exactly upright with no roll, but is not derived from the camera axis. It also shows a red "too tilted" warning, because the phone is necessarily upright when sighting.
7. There is no "calibrate now" guidance (the figure-8 motion), no daily check against a known bearing, and the device model is not recorded with each reading.

### Ranked upgrades
1. **Listen to one event only.** Use `deviceorientationabsolute` when it exists, otherwise `deviceorientation` with `webkitCompassHeading`. Show a hard red banner if only a relative heading is available.
   - On device, free, about one hour. Fixes the probable Android defect.
2. **On-device WMM2025 declination.** Compute it automatically from the GPS fix and show its value. Let the user override it.
   - Public-domain coefficients; WMM JavaScript ports exist (e.g. the `geomagnetism` package on npm). Free, offline.
3. **Settle the iOS heading reference** with field test C-2, then hard-code the correct conversion.
4. **Repeat-placement protocol.** "Record" collects 3–5 separate placements and reports their spread as the uncertainty. Flag outliers more than 5° from the mean.
5. **Daily calibration check.** Point at a known bearing — a straight road on the map, two survey monuments, or the sun's shadow. The app stores the device's offset and applies it, and every reading carries its device and offset.
6. **Native heading in the iOS app.** Core Location `trueHeading` plus `headingAccuracy`, and Core Motion `CMAttitudeReferenceFrameXTrueNorthZVertical` for a gimbal-free pole vector.
   - Capacitor plugin, free, on device.
7. **Augmented-reality sighting of planes you cannot reach**, as in Stereonet Mobile: hold the phone up and align an on-screen plane with the outcrop.
   - In a browser, use the camera with orientation; natively, ARKit plane detection.
8. **Lidar plane picking** (iPhone Pro, native ARKit only): scan a face and tap three or more points to get a best-fit plane. Tavani et al. (2022) show this works within the about-5 m range.
9. Export a StraboSpot-compatible GeoJSON with `orientation_data`, and a Stereonet-readable text file.

**Impossible from a web page:** raw magnetometer access in Safari, lidar, and a guaranteed true-heading source. All three are possible in the native iOS wrapper.

### Field tests (the owner can run these)
- **C-1 Android frame check (2 min).** Lay the phone flat on a table, start the sensors, wait 20 s.
  - **Pass:** the steadiness reading stays below 1.5° and the heading never jumps.
  - **Fail:** the heading flickers between two values, or "INTERFERENCE" shows on a still table away from metal.
- **C-2 Known street bearing (5 min).** Find a long straight street on Google Maps. Get its bearing from two points: right-click → "Measure distance", or read the azimuth in Terrain → Profile. Stand on the kerb and point the phone's long edge along the street, away from cars.
  - **Pass:** within 3° of the map bearing.
  - **Fail by about 11–12° in Southern California:** declination is missing or doubled. Note which phone it was.
- **C-3 Dip of a tilted book (3 min).** Prop a hardback book at an angle and measure that angle with a school protractor or a second phone's spirit level. Lay the phone on the cover and record.
  - **Pass:** dip within 1°.
  - Then rotate the phone 90° on the same cover and record again. **Pass:** strike unchanged within 3° and dip within 1°. This also proves the reading does not depend on how the phone is placed.
- **C-4 Iron (2 min).** Record a plane on the book, then repeat with a hammer or a steel tape 10 cm from the phone.
  - **Pass:** the dip is unchanged and the app warns that the azimuth is suspect.
  - **Fail:** strike changes silently.
- **C-5 Sun declination (3 min, sunny day).** Stand a pencil upright and read the shadow azimuth the app predicts. Lay the phone with its long edge along the shadow.
  - **Pass:** the heading on the screen equals the predicted shadow azimuth within 3°. That holds on iOS, and on Android once declination is set.

---

## 4. STRUCTURE (`/structure/`) — score 7/10

### What it does today
- Paste or load measurements in one of three formats: strike/dip (RHR), dip direction/dip, or trend/plunge.
- Plots, on a lower-hemisphere equal-area (Schmidt) net:
  - poles
  - Kamb density, drawn as shaded 8-px cells
  - great circles
  - a rose diagram
- **Orientation-tensor eigenanalysis** with Woodcock K and C, a fabric label, and the Fisher mean with κ and an α95 cone drawn on the net.
- Automatic π-axis when the poles form a girdle.
- A **"methods paragraph"** ready to paste into a paper.
- Further tools: intersection of two planes, rake ↔ trend/plunge, rotation (unfolding), P/T axes for a fault and slip, Bingham axes.
- Export as SVG or a statistics CSV.
- Receives readings from Compass.
- Fully offline.

### Verified correct
- The equal-area projection, r = R·√(1−z).
- The Kamb counting-circle area and its expected count and σ.
- The inverse projection.
- The Jacobi eigen-decomposition.
- The Fisher α95.

### Defects and gaps
1. **The rose diagram is plotted at doubled azimuths.**
   - Strikes are binned into 36 bins of 5°, each covering 0–180°, then drawn as 10° sectors. A strike of 045° appears at 090°.
   - The mirror sector is written to index +18, which spills past the array and draws strike 045° at 270° instead of 225°.
   - The rose currently shows wrong directions.
2. Kamb is shown as shaded squares, not contour lines at 2σ, 4σ, 6σ…. There is also no 1 % area contouring and no Schmidt grid net to read from.
3. Fisher statistics are reported even for girdles, where they mean nothing. The label should switch to Bingham when K < 1.
4. Planes and lines cannot be plotted together: a plane with its slickenline, or a fold-axis check against measured hinge lines.
5. Data cannot be separated by type or station; there is no tagging (bedding, cleavage, joint, fault).
6. There is no import from Field stations or journal marks, and no import of Stereonet 11 or StraboSpot files.

### Ranked upgrades
1. **Fix the rose binning**: 36 bins of 10° over 0–360°, mirrored for axial data. Under an hour.
2. **Data sets with types and colours**: bedding, foliation, joints, faults, lineations. Plot them together, and plot planes and lines on the same net.
3. **Real Kamb contour lines** (marching squares on a finer grid) with labelled σ levels, plus a 10° grid net.
4. Choose Fisher or Bingham automatically from the fabric, and add bootstrap confidence cones for small n.
5. Import from every store in the app (see §0), plus Stereonet text and StraboSpot GeoJSON.
6. Fault-slip inversion (Angelier or Michael methods) for sets of fault/slickenline pairs, run on the device.

**Nothing in this list is impossible on a phone.**

### Field tests
- **S-1 Rose check (2 min).** Clear the box and type `045 30` four times. Switch to Rose.
  - **Pass:** the petals point NE and SW.
  - **Fail:** the petals point E and W. This is the current bug.
- **S-2 Known fold (2 min).** Press "Demo: fold".
  - **Pass:** the π-axis is reported close to 042/0x (trend about 040–045°, shallow plunge). The demo uses a strike centred on 042°.
- **S-3 Round trip from Compass (3 min).** Record three planes on the tilted book from C-3 and send them to Structure.
  - **Pass:** the mean plane equals the book's strike and dip within 2°, and α95 is small.

---

## 5. FIELD notebook (`/field/`) — score 3/10

### What it does today
A five-tab notebook:

- **Log**
  - CAPTURE POSITION averages GPS for up to 90 s. It reports the scatter and an honest standard error, never better than 0.5 m.
  - Shows latitude/longitude (DMS and decimal), UTM, elevation and accuracy.
  - "Write it in your book" displays the details in large type for hand copying.
  - Sketch, photo of a notebook page, voice note (Web Speech API, English only), camera and library photos, paste.
  - A strike & dip dial, "attach reading", and save station.
- **Tools:** mineral identification key, loupe grain-size analysis, true-thickness and three-point calculators, reference search.
- **Net:** stereonet of the station dips, with automatic fold-axis search.
- **Home:** straight-line bearing and distance to home, plus the track.
- **Data:** CSV, GeoJSON (stations plus track), full JSON backup, erase.

Offline except voice (iOS speech recognition may need a network). Data is held in `localStorage` (`norrie_app_v1`).

### Defects
1. **Strike/dip is wrong unless the phone's top edge points down-dip.** See §0. The code is `strike = heading − 90; dip = tilt`.
2. **No declination at all,** while claiming true north.
3. **Photos are base64 in `localStorage`.** Storage runs out after a few dozen photos. Saving then fails and the station is not stored, although a toast does warn the user.
4. Stations are invisible to Map, Cross-section, Terrain and Structure, because those read `norrie_planes` and the journal.
5. Voice notes are fixed to `en-US`.
6. The page is 513 KB, because one 215 KB photo is embedded twice.

### Ranked upgrades
1. **Replace the dial with the Compass engine** (shared module): full-matrix pole, gravity dip, WMM declination, repeat placements. This is the most important single fix in the group.
2. **One observation store.**
   - Every station holds position, any number of planes and lines with their type, samples, photos and notes, saved as a StraboSpot-style spot in IndexedDB.
   - Photos go in as blobs; in the iOS app they go to the Files container.
   - Every other tool reads this store.
3. Export: StraboSpot GeoJSON; KMZ with photos; CSV with planes as rows (station, type, strike, dip, dip direction, trend, plunge, device, declination applied); GeoPackage, possibly via `sql.js` (free, on device).
4. Use the phone's language for voice, and make the "speak a reading" grammar parse phrases like "strike one-twenty dip thirty-five".
5. A recognition-ready photo: store the camera heading and tilt with each photo (EXIF-like metadata) so the photo can be placed in the 3D Terrain.

**Impossible on a phone:** nothing in the list. Sub-metre GPS needs an external GNSS receiver, which can be supported through Bluetooth NMEA in the native app.

### Field tests
- **F-1 Placement independence (3 min).** Prop the book as in C-3. In Field, start the sensors and lay the phone with its top edge pointing *along strike*, i.e. level across the slope.
  - **Pass:** strike equals the Compass tool's strike within 3°.
  - **Today it fails by about 90°.**
- **F-2 Storage (5 min).** Save a station with 10 camera photos, then another, and repeat.
  - **Pass:** 20 stations with 10 photos each save without "STORAGE FULL".
- **F-3 Does the station appear on the Map?** Save a station with a dip, then open Map.
  - **Pass:** a strike-dip symbol shows at the station.
  - **Today it fails**, because the Map reads only compass planes.

---

## 6. JOURNAL (`/journal/`) — score 6/10

### What it does today
- Lists every MARK taken anywhere in the app. Each entry shows:
  - ID, UTC time, the "what" label
  - MGRS, latitude/longitude, accuracy and number of fixes averaged
  - elevation
  - the Macrostrat unit (when online)
  - notes
- Each entry can be copied, noted, opened in OpenStreetMap, or deleted.
- A scale-true canvas plot shows the marks with their accuracy circles, a scale bar and north.
- Exports CSV, GeoJSON and GPX (to the clipboard or the share sheet). "Share everything from today" bundles the day.
- The persistence/backup card comes from `keep.js`.
- Offline, except the OSM link and the unit lookup.

### Gaps
1. No photos, sketches or orientation readings in a journal entry.
2. The plot has no background (no tiles or contours).
3. The claim "Nothing here was typed by hand, so nothing here can be mistranscribed" is not true of the notes field. It should be reworded, since nothing untrue may be stated.
4. GPX waypoints carry no structural data. KML/KMZ, which Google Earth users expect, is not offered.

### Ranked upgrades
1. Merge the journal with the single observation store (§5, upgrade 2), so a journal entry *is* a station.
2. KMZ export with strike-dip symbols as rotated icons and the photos embedded.
3. A mini-map behind the plot using cached tiles from the Map tool.
4. Search and filter by date, unit or type.

### Field test
- **J-1 (3 min).** Mark three spots about 20 m apart on a known street corner. Export GeoJSON, then open geojson.io on a computer and paste it in.
  - **Pass:** each point lies within its stated accuracy circle of the real spot.

---

## 7. SAMPLES (`/samples/`) — score 6/10

### What it does today
- Project code and collector name.
- A new sample takes: type (rock, core, soil, water, QC duplicate, blank or standard…), station, depth, mass, preservation/container, description, GPS position, and a photo stored as a 700-px JPEG in `localStorage`.
- Creates an ID `PROJ-YY-0001` with a **Code 128B barcode** that can be scanned.
- The custody chain is append-only: relinquished, received, shipped, stored, analysed, returned, each with a typed signature and a timestamp.
- Prints labels and a lab submission form, exports CSV and the custody log, and runs a QC check.
- Offline.

### Gaps
1. A `localStorage` edit can still change or delete records, so "append-only" is a UI promise, not a tamper-evident record. Tamper evidence needs, for example, a hash chain, where each entry stores the SHA-256 of the previous one. Web Crypto, free.
2. No QR code (phones scan QR more readily than 1-D barcodes) and no scanning in the app to look a sample up.
3. No **IGSN** (International Generic Sample Number). That is the persistent sample identifier journals increasingly ask for, minted free through SESAR (US).
4. Not linked to a station or journal mark; the station is free text.

### Ranked upgrades
1. QR labels with the ID plus a short URL, and in-app scanning: `BarcodeDetector` on Android Chrome, and the native Vision framework in the iOS app.
2. Hash-chained custody log, with the hash printed on the submission form.
3. Link each sample to the current station automatically.
4. An IGSN-ready export (SESAR batch-upload spreadsheet columns). Registration itself happens on the user's own SESAR account.

### Field test
- **SA-1 (3 min).** Create a sample, print or show its label, and scan the barcode with any free scanner app.
  - **Pass:** the scanned text equals the ID exactly.

---

## 8. MEASURED SECTION (`/section/`) — score 6/10

### What it does today
- Logs beds from the base up. Each bed takes: thickness, lithology (15 colours), grain size (Udden–Wentworth, clay to cobble), basal contact, structures (16 chips), fossils (10), palaeocurrent, sample ID and description.
- **True-thickness calculator** from measured length, slope angle and azimuth, and dip and dip azimuth.
- Draws a graphic log (canvas) with a grain-size profile.
- Trend analysis, SVG and CSV export, a demo section.
- Offline.

### Verified
- True thickness = t·|n·v| with the bedding pole and the traverse vector. This is correct when "slope azimuth" is the direction the traverse descends.

### Gaps
1. The label "Slope az" is ambiguous: it must say "direction you walked downhill". Entering an uphill traverse direction gives a wrong thickness for oblique traverses.
2. No **Jacob's-staff mode**. The phone strapped to a 1.5 m staff and tilted to the dip is the standard way to measure section, and the phone's clinometer could set the tilt live.
3. Lithology fills are flat colours, not the USGS/FGDC standard patterns.
4. Only one section is stored, and it is not shared with Correlate.

### Ranked upgrades
1. **Jacob's-staff mode.** Enter the staff length. The phone shows the tilt from vertical needed to stand perpendicular to bedding, from the dip recorded in Compass. Each tap adds one staff-height increment to the bed.
2. Several named sections, with "send to Correlate".
3. FGDC lithology patterns in the SVG export. The patterns are public domain (USGS FGDC-STD-013-2006).
4. Use dip readings from the station automatically in the true-thickness calculation.

### Field test
- **SE-1 (2 min).** Enter measured 10 m, slope 0°, dip 30°, with the dip azimuth equal to the slope azimuth.
  - **Pass:** 5.000 m (10 × sin 30°).
- **SE-2.** Then enter slope 30° with the traverse going down-dip on a slope equal to the dip.
  - **Pass:** about 0 m, since the traverse runs parallel to bedding.

---

## 9. CROSS-SECTION (`/crosssection/`) — score 6/10

### What it does today
- Line A–A′ from two journal marks, from "where I stand" plus azimuth and length, or from typed coordinates.
- Ground profile from AWS Terrarium elevation tiles at zoom 11–13, cached in IndexedDB so it works offline after the first build. Choice of vertical exaggeration.
- Projects **compass planes** within a corridor (±m) onto the line with their **apparent dip**, tan α = tan δ · |cos β|. Readings more than 150 m off the line are flagged.
- "Where is that horizon underneath me?" carries a contact down at apparent dip and gives its depth and predicted outcrop.
- Three-point problem, filled from marks and DEM heights.
- Macrostrat units sampled at five points along the line, with their names.
- Shares the section as an image.

### Gaps
1. Geology is sampled at only five points, so contacts are not located. They should come from the unit changes along the profile, sampled every cell from Macrostrat tiles or the API.
2. It ignores Field station dips, because the data is split (§0).
3. Elevation uses the nearest pixel with no bilinear interpolation. That is fine at 30 m data resolution.
4. There are no drawing tools for interpreted contacts, faults or form lines below ground. Kink-band or arc construction (Busk method) is standard in textbooks.
5. The "public domain" wording is not quite right. The AWS Terrain Tiles licence requires attribution of the underlying sources (SRTM, NED/3DEP, ETOPO, and others).

### Ranked upgrades
1. Sample Macrostrat along the whole line and draw the contacts on the profile.
2. Read every orientation from the single store.
3. Busk arc and kink construction from the projected dips, drawn as dashed interpretation.
4. US-only, optional: USGS 3DEP point queries for about 1–10 m DEM accuracy along short lines (free).

### Field test
- **X-1 (3 min).** Draw a line straight across a valley you know.
  - **Pass:** the profile's lowest point falls at the valley floor, and its elevation is within about 10 m of the topographic map.
- **X-2 (1 min).** Set the section azimuth equal to the dip direction of a recorded plane, then perpendicular to it.
  - **Pass:** apparent dip = true dip, then about 0°.

---

## 10. CORRELATE (`/correlate/`) — score 4/10

### What it does today
- Logs are typed as text lines in the form `name, km, unit:thickness, …`.
- "Hang the logs" draws a fence panel hung on a named datum, with thickening/thinning trends.
- A Wheeler-style chart showing each unit present or absent in each section.
- Decompaction (Athy porosity law with standard φ₀ and c).
- Sedimentation rates with the interval-length (Sadler) caution.
- Offline.

### Gaps
1. **It does not read the Measured Section logs.** Everything must be retyped.
2. The panel draws columns but no correlation lines between them.
3. The "Wheeler diagram" is a presence/absence grid of units. A real Wheeler diagram needs time lines, so the claim should be scoped to "presence/absence chart".
4. No well/borehole import (LAS files) and no lithology patterns.

### Ranked upgrades
1. Read every saved section directly.
2. Draw tie lines between the same unit tops.
3. Rename the chart honestly, or add age controls (tie points from Dating) to make a real chronostratigraphic chart.
4. LAS 2.0 import for borehole logs (text format, parsed on the device).

### Field test
- **CO-1 (2 min).** Use the default four logs and hang them on ASH.
  - **Pass:** the ASH bed sits on one horizontal dashed line in every column, and Kestrel's limestone is reported as absent.

---

## 11. SURVEY — measuring a face from a distance (`/survey/`) — score 4/10

### What it does today
Five calculators, all with typed inputs:
1. Height from a distance and the angles to the top and base, with error propagation.
2. Height from a baseline and two angles.
3. Size from a photo, given distance, focal length and pixels.
4. Stereo depth, Z = f·B/d.
5. Photogrammetry shot planning, with correct rules: 60–80 % overlap, walk rather than pivot, convergent end shots, scale bars, fixed focus.

Offline. The baseline formula was corrected in the code earlier, and I checked it again.

### Gaps
1. **The phone is a clinometer, but the user must type the angles.** There is no "sight through the camera, tap to record the angle".
2. No measuring on the actual photo: tapping two points on an image with a scale bar in it.
3. The focal length and image width must be typed. They are in the photo's EXIF data, which can be read on the device.

### Ranked upgrades
1. **Live angle capture.** Open the camera with a crosshair, aim at the top and tap, aim at the base and tap. Elevation angles come from gravity (DeviceMotion), so they work in a browser.
2. **Photo measuring.** Load a photo, tap the scale bar ends and enter the bar's length, then tap any two points to read the distance. Optional EXIF focal length.
3. Distance by pacing or GPS between two stations.
4. Native iOS only: lidar distance to the face up to about 5 m, and ARKit measurements.

**Impossible from a web page:** lidar range and on-device 3D reconstruction of a face. The photos can be captured properly and processed in OpenDroneMap or Metashape later.

### Field test
- **SU-1 (5 min).** Stand a measured 20 m from a building whose height you know (e.g. two storeys and a roof line from plans), or a lamp post of known height. Read the angles to the top and base with Compass → Lineation (plunge) and type them in.
  - **Pass:** within 5 % of the known height.

---

## 12. NAVIGATE (`/navigate/`) — score 7/10

### What it does today
- **Home:** anchors for Vehicle, Camp or Trailhead, with an arrow, distance and bearing.
- **Backtrack:** follows the recorded trail back, aiming about 25 m down the trail. Shows "off the path" distance and remaining distance.
- **No signal:** dead reckoning. A step detector reads the accelerometer, stride = 0.415 × height (or the measured value), and the heading comes from the compass. The reported drift is honest.
- **Emergency:** MGRS, latitude/longitude, UTM and elevation for rescuers; call the emergency number; send the position by text; "lost" guidance.
- Trail statistics, Wake Lock, GPX export and share.
- A link to the Safety check-in.
- Offline.

### Gaps
1. Same heading-event issue as Compass. The arrow on Android may spin.
2. A browser trail stops when the screen sleeps. The app says so honestly. In the iOS app, native background location (Capacitor background geolocation) can record continuously.
3. The text-message position does not include a Google/Apple Maps link that rescuers can tap. Worth checking the template.
4. No elevation profile of the way back (time and ascent remaining), and no sunset-vs-walk-time warning. Today has the sunset; Navigate does not.

### Ranked upgrades
1. Fix the heading source.
2. Native background tracking in the iOS app.
3. "Time to car versus sunset": a Naismith's-rule estimate from the trail distance and DEM ascent.
4. A plain-text emergency SMS including `https://maps.google.com/?q=lat,lon`, the MGRS and the accuracy.

### Field tests
- **N-1 (5 min).** Set the anchor at your car, walk 200 m around a block, and press Backtrack.
  - **Pass:** the arrow points along your route, and the remaining distance is within 15 % of the actual distance.
- **N-2 (5 min).** Measure your stride over 50 m. Start reckoning and walk 100 m along a straight street.
  - **Pass:** the reckoned distance is within 10 m, and the end position is within 15 m of GPS.

---

## 13. MAP (`/map/`) — score 4/10

### What it does today
- A canvas map with a choice of base: OpenTopoMap, OpenStreetMap, Esri World Imagery, USGS Topo.
- Overlays: my marks, trail, and strike-dip symbols drawn as proper map symbols from the compass planes.
- **Offline:** saves the visible area down to z14–z17 into IndexedDB, with a tile and size estimate.
- **My map:** import a scanned sheet (PNG, JPG, GeoTIFF with a built-in LZW and deflate decoder, or a world file). It can also be pinned by hand with control points, using an affine fit with a residual.
- **Draw:** points, lines and areas with labels and colours; length and area; export GeoJSON.
- **Info:** tap for the Macrostrat unit (name, age, lithology, description) with a CC-BY note.

### Defects and gaps
1. **The geology layer is a single colour wash** (§0). It is not a map and does not work offline.
2. **Tile-policy problems.**
   - The OpenStreetMap Foundation's tile usage policy forbids bulk downloading and prefetching for offline use from `tile.openstreetmap.org`.
   - OpenTopoMap asks the same.
   - Esri World Imagery is licensed for use through Esri products and accounts.
   - The "Save this area" button currently does what those policies prohibit. That is a risk of being blocked, and a matter of fairness to volunteer servers.
3. Drawn features have no geological attributes (contact certain or approximate, fault type, and so on).
4. The structure layer shows only compass planes.

### Ranked upgrades
1. **Real geology tiles.** Show `tiles.macrostrat.org/carto/{z}/{x}/{y}.png` as a semi-transparent layer and cache it for offline use (CC-BY 4.0, cite Macrostrat).
   - Vector `.mvt` tiles allow tap-to-identify while offline.
   - Optional US layer: the USGS NGMDB/MapView services (ArcGIS REST, not formally documented, **UNVERIFIED** for tile reuse).
2. **Offline base maps from sources that allow it.**
   - The USGS National Map topo (public domain, US).
   - Self-hosted **Protomaps PMTiles** built from OSM data (ODbL, attribution), served from drnorrie.org or a free object store. Cost: storage and bandwidth only.
   - Then remove bulk OSM and OTM tile downloading.
3. **Geologic mapping symbols**: contacts (solid, dashed, dotted), faults with tick and teeth, fold axes; FGDC symbol set.
4. Read the single observation store, and export everything as KMZ, GeoJSON and GeoPackage.
5. GeoPDF/georeferenced-PDF import. Avenza's free tier no longer imports maps, so this would be a real draw. It needs pdf.js plus GeoPDF metadata parsing, on the device.

### Field tests
- **M-1 Geology (2 min).** Turn Geology on over a known contact; for Southern California, any mapped fault or range front visible in Macrostrat on rockd.org.
  - **Pass:** you can see *boundaries*.
  - **Today it fails:** you see a uniform tint.
- **M-2 Offline (5 min).** Save an area, switch to airplane mode, then reload the app.
  - **Pass:** base map, marks and (after the upgrade) geology all show.
- **M-3 Sheet pinning (5 min).** Photograph a paper map and pin three road intersections.
  - **Pass:** residual under 20 m, and your blue dot sits on the right street.

---

## 14. TERRAIN (`/terrain/`) — score 6/10

### What it does today
- A WebGL 3D terrain mesh from Terrarium tiles with satellite, USGS, OpenTopoMap or OSM imagery draped over it.
- Vertical exaggeration; orbit, zoom and tilt gestures.
- **Stations, track and measured planes shown as discs at their own dip.**
- Profile between two points or along the traverse, with stations projected onto it.
- Slope, aspect and curvature at a point.
- Offline download with a size estimate.
- A candid "what it is not" panel: 30 m data, needs the network once, geoid versus ellipsoid heights.
- Saves the view as a picture.

### Gaps
1. 30 m global data. US 3DEP (1–10 m) and lidar point clouds (OpenTopography) are far finer.
2. The planes are drawn as discs, but they are not extended to their *intersection with the topography*, the "three-point / V-rule" trace. That is the most useful thing a 3D view can do for a mapper: where does this bed crop out on the hillside?
3. No geology draped over the terrain.
4. Planes come only from Compass (the split store again).

### Ranked upgrades
1. **Bed-trace prediction.** Intersect each measured plane with the DEM and draw the predicted outcrop line on the 3D view and on the Map. On device, free. A `planeTrace` function already exists to build on.
2. Macrostrat geology tiles draped as the texture.
3. US: 3DEP 10 m elevation tiles where available; elsewhere Copernicus GLO-30 (free, Cloud-Optimized GeoTIFF on AWS).
4. Native only: import a 3D Scanner App or Polycam outcrop model (OBJ or PLY) and pick planes on it.

### Field test
- **T-1 (3 min).** Load your home area and drag a profile across a hill you know.
  - **Pass:** the summit height is within 15 m of the topographic map.
- **T-2.** Record a plane on a sloping driveway or road ramp with Compass.
  - **Pass:** in Terrain the disc lies on the 3D ground at the same tilt and facing direction.

---

## 15. TODAY (`/today/`) — score 5/10

### What it does today
- A narrative of the day: "You are standing on [Macrostrat unit] …, walked X km, climbed Y m, recorded N stations / M structural readings, the car is Z away, the sun sets at hh:mm".
- "Worth saying" notices from `sense.js`, each with its evidence.
- A seven-step arc of a field day with links.
- A plot of track, anchors and marks; recent tools; share everything.
- The footer says "all twenty-four instruments"; the app has 54 tools, so this needs correcting.

### Gaps
- It does not count Field stations, because of the split store.
- No weather, no daylight-remaining warning tied to the walk-back distance, and no battery estimate.

### Ranked upgrades
1. Read the single store.
2. A "walk-back time vs light" warning, using the Navigate estimate.
3. A weather and lightning risk line from free APIs: NOAA/NWS in the US, or Open-Meteo (free, no key, non-commercial terms). Online only; cache the morning forecast.
4. An end-of-day checklist: export done, backup done, samples labelled.

### Field test
- **TO-1 (5 min).** Set an anchor, walk 300 m, take one mark and one compass plane, then open Today.
  - **Pass:** it states the distance walked, 1 station, 1 reading, the distance to the anchor, and the correct sunset time (check against timeanddate.com).

---

## 16. TEAM sync (`/team/`) — score 5/10

### What it does today
- Gives the device an ID and records its holder's name.
- Leaves a position breadcrumb every 5 minutes while the page is open.
- "Pull from the other modules" copies records from Field stations, Samples, `norrie_core_v1`, Section beds and radiation events.
- Exports a JSON bundle (AirDrop, files, or a pasted message). Import merges by **union**: records are never overwritten.
- Roll call shows each teammate's last-seen time and position.
- Merged CSV and GeoJSON export.
- Offline. This is a sound design (a grow-only set, conflict-free).

### Defects
1. **Section beds are duplicated on every Pull.** Beds have no timestamp or ID, so each pull mints new random keys.
2. Compass planes and lines, and journal marks, are not pulled. Those are the most important field data.
3. Field stations include base64 photos, so bundles grow large and pasting a bundle into a message fails.
4. "Last seen" is only as fresh as the last exchange. This is stated honestly in the UI.

### Ranked upgrades
1. Give every record a stable ID at creation (UUID) and pull from all stores. With the single store this becomes automatic.
2. Keep photos out of the bundle by default, as a separate "with photos" option.
3. Optional live sync when there is signal, through a free relay on drnorrie.org. It must be opt-in, end-to-end encrypted, and have no accounts — a shared crew passphrase.
   - Fits the "no accounts" principle stated in `keep.js`.
   - Cost: server time only.
4. Native iOS: Multipeer Connectivity, which syncs phone to phone over Bluetooth or Wi-Fi with no network at all.

### Field test
- **TE-1 (5 min, two phones).** On phone A, save one Field station and one section bed, and press Pull twice. Export the bundle and AirDrop it to phone B, then import it twice.
  - **Pass:** B shows exactly 2 new records, then 0 on the second import.
  - **Fail (today):** A shows the bed duplicated after the second pull.

---

## 17. Sources

**Software landscape** (research subagent brief, all fetched 24 Nov 2026)
- Petex Move Suite and Digital Field Mapping: https://www.petex.com/products/move-suite/ · https://www.petex.com/pe-geology/move-suite/digital-field-mapping/
- FieldMOVE Clino on the App Store (v3.1.3, June 2025): https://apps.apple.com/us/app/fieldmove-clino/id647463813
- FieldMOVE on the App Store (v1.7.6, Oct 2024): https://apps.apple.com/us/app/fieldmove/id968405777
- Android delisting, third-party aggregator, **UNVERIFIED**: https://www.appbrain.com/appstore/fieldmove/ios-968405777
- StraboSpot: https://www.strabospot.org/ · API: https://strabospot.org/api · Walker et al. 2019, Geosphere: https://par.nsf.gov/servlets/purl/10314123
- Stereonet Mobile: https://apps.apple.com/us/app/stereonet-mobile/id1194772610 · Stereonet 11: https://www.rickallmendinger.net/stereonet
- Rockd: https://apps.apple.com/us/app/rockd/id1153056624 · https://rockd.org/
- QField: https://qfield.org/ · https://qfield.cloud/pricing
- Mergin Maps: https://merginmaps.com/pricing
- Avenza: https://store.avenza.com/pages/avenza-maps-changes-faqs
- SW Maps: https://apps.apple.com/us/app/sw-maps/id6444248083
- Macrostrat API: https://macrostrat.org/api/v2/geologic_units/map · Tiles: https://tiles.macrostrat.org/ · https://github.com/UW-Macrostrat/tileserver
- USGS NGMDB MapView: https://ngmdb.usgs.gov/maps/mapview/
- OneGeology portal status: https://onegeology.org/use/portal-update.html
- BGS Geology Viewer (a PWA): https://www.bgs.ac.uk/map-viewers/bgs-geology-viewer/
- AWS Terrain Tiles: https://registry.opendata.aws/terrain-tiles · Copernicus DEM: https://registry.opendata.aws/copernicus-dem/
- USGS EPQS: https://epqs.nationalmap.gov/v1/docs · OpenTopography: https://opentopography.org/
- GeoJSON, RFC 7946: https://www.rfc-editor.org/rfc/rfc7946

**Accuracy and sensor literature**
- Allmendinger, Siron & Scott (2017), "Structural data collection with mobile devices: accuracy, redundancy, and best practices", *J. Struct. Geol.* 102.
- Novakova & Pavlis (2017), "Assessment of the precision of smart phones and tablets for measurement of planar orientations: a case study", *J. Struct. Geol.* 97; and Novakova & Pavlis (2019), *J. Struct. Geol.*
- Luetzenburg, Kroon & Bjørk (2021), "Evaluation of the Apple iPhone 12 Pro LiDAR for an application in geosciences", *Sci. Rep.* 11.
- Tavani et al. (2022), "Smartphone assisted fieldwork: towards the digital transition of geoscience fieldwork using LiDAR-equipped iPhones", *Earth-Sci. Rev.* 227.
- NOAA NCEI, World Magnetic Model 2025: https://www.ncei.noaa.gov/products/world-magnetic-model
- OSM Tile Usage Policy: https://operations.osmfoundation.org/policies/tiles/
- Kamb (1959); Woodcock (1977); Fisher (1953), as cited in the app.
- Tavani postprint: https://iris.uniroma1.it/bitstream/11573/1638124/4/Tavani_Smartphone_2022_postprint.pdf
- Nováková & Pavlis 2017 full text: https://tiagomirandaorg.wordpress.com/wp-content/uploads/2016/12/novakova-2017-assessment-of-the-precision-os-smart-phones-and-tablets-for-measurement-of-planar-orientations.pdf
- Luetzenburg 2021: https://pmc.ncbi.nlm.nih.gov/articles/PMC8593014
- Thiele et al. 2017 (CloudCompare Compass): https://se.copernicus.org/articles/8/1241/2017/
- MDN DeviceOrientationEvent: https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent · Chrome orientation change: https://developer.chrome.com/blog/device-orientation-changes · Apple 2011 heading proposal: https://lists.w3.org/Archives/Public/public-geolocation/2011Feb/0039.html
- W3C Geolocation (altitude = ellipsoid, accuracy 1σ): https://www.w3.org/TR/geolocation/
- WMM2025 release: https://www.ncei.noaa.gov/news/world-magnetic-model-2025-released · geomagnetism npm: https://github.com/naturalatlas/geomagnetism
- GSA 2017 counter-evidence abstract: https://gsa.confex.com/gsa/2017AM/webprogram/Paper304567.html

**Code references in this repository**
- Field strike formula: `www\field\index.html`, function `onOri`
- Both-event listeners: `www\compass\index.html` (`startSensors`), `www\field\index.html` (`startSensors`), `www\navigate\index.html` (the heading IIFE)
- Rose binning: `www\structure\index.html`, `draw()` rose branch
- Geology wash: `www\map\index.html`, `drawGeology()`
- Team pull: `www\team\index.html`, `$('#pull').onclick`
