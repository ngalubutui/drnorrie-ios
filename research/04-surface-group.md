# Surface processes and engineering geology: audit and upgrade research

**Scope:** slope, land, glacial, coast, drainage, tephra, soil, ground, geotech, strength, plus the shared grain-size engine `grain.js`, which Loupe and Identify use and Soil reads through `norrie.lastGrain`.
**Prepared:** 24 Nov 2026. This is research only; no file in `www\` was changed.
**Method:**
- Each tool's `index.html` was read and its formulas checked by hand.
- Web research covered field apps, published methods and free APIs.
- Where a claim could not be confirmed it is marked **[unverified]**. Nothing below should go into the app as fact until it has been checked.

---

## 0. The one finding that explains "useless in the field"

All ten tools in this group are **desk calculators with typed inputs**. None of them does any of the following:

- reads the GPS or the phone's compass and tilt;
- uses the camera;
- looks up the ground under the user's feet through a public API.

The app already has every one of those capabilities, but only in **other** tools:

| Capability | Where it already lives | Tools in this group that use it |
|---|---|---|
| Compass and tilt sensors (`deviceorientation`) | compass, field, navigate | none |
| Saved planes (`norrie_planes`, `norrie_lines`) | compass | none (Geotech asks you to retype dip direction and dip) |
| Camera or photo input | loupe, identify, structure, spectro, map… | none |
| DEM with slope and aspect (AWS Terrarium tiles, Horn 3×3) | terrain | none (Slope and Land ask you to type the slope angle) |
| Geology under your feet (Macrostrat) | sense.js / map | Soil and Geotech load sense.js, but only for context |
| GPS fix and MGRS (mark.js) | every page | only for the "mark" button |

So the single highest-value change costs very little: **wire the sensors and data the app already has into these ten tools.** A field geologist expects to point the phone at a joint, a slope or a beach and get a number. Today these tools expect the geologist to arrive already holding laboratory numbers.

### Correctness problems found (fix before anything else)

1. **Land → Erosion: unit mismatch, so the default answer is about 7.6× too high.**
   - Neither R nor K carries a unit label.
   - The default R = 1200 is an SI value (MJ·mm·ha⁻¹·h⁻¹·yr⁻¹). The default K = 0.32 is a US-customary value; SI K values run about 0.01–0.07.
   - The code multiplies the two and labels the result "t/ha/yr". With the defaults it shows **158 t/ha/yr**. With the SI K (0.32 × 0.1317 = 0.042) it should show **about 21 t/ha/yr**.
   - The "×1 t/ha/yr soil formation" and "years to strip 15 cm" figures inherit the same error.
   - This breaks the "nothing untrue" rule and is the most urgent fix.
   - **Fix:** label the units on both inputs, add a US/SI switch, and use the conversion K(SI) = 0.1317 × K(US) and R(SI) = 17.02 × R(US).
2. **Geotech: GSI is estimated from the orientation-adjusted RMR.**
   - `gsi = total − 5`, where `total` already includes the slope orientation adjustment r6 (−5, −25 or −50).
   - GSI must come from the basic RMR89, with the groundwater rating set to 15 (dry) and **no** orientation adjustment (Hoek 1995).
   - Today, logging one plane that daylights drops the GSI by 45 points. That GSI then feeds Hoek-Brown in the same tool, so the rock-mass strength comes out badly understated.
3. **Geotech: the RMR "slope orientation adjustment" is not Romana's SMR.**
   - It is a blunt −50, −25 or −5, triggered only by whether Markland found anything. With no planes logged it still subtracts 5.
   - Professionals use SMR (Romana 1985, continuous functions F1·F2·F3 + F4).
   - It should be labelled honestly, or replaced with SMR.
4. **Strength → Schmidt hammer: the method quoted as "ISRM" is the 1978 one.**
   - The tool reduces the readings to the "mean of the upper half".
   - The ISRM Suggested Method revised in 2009 (Aydin 2009, IJRMMS 46:627–634) asks for 20 readings with **no discarding**, reported as mean, median, mode and range.
   - The label should read "ISRM 1978", and the 2009 statistics should be added as the primary result.
5. **Land → Capability:** the slope classes and class rules are generic. The class system differs by country (USDA LCC, the Canadian CLI, Australian state systems). The page should say which system it follows. **[Check which one the author intended.]**
6. **Tephra → wet ash = 2 × dry density.** This is plausible as an upper bound, but it is stated as a rule. Literature values for dry fall deposits are about 400–1600 kg/m³, and saturation adds roughly 30–100% depending on porosity. Show it as a range.

**Formulas checked and correct:**

- Slope: infinite slope with pore pressure and pseudo-static load; Hoek-Bray plane failure with tension crack; Fellenius; Bishop with a convergence residual.
- Coast: wave dispersion by bisection (robust); Dean A = 0.067·w^0.44.
- Tephra: Pyle V = 2T₀/k² with the units handled correctly.
- Drainage: acid potential factor derived as 31.2.
- Ground: Serafim-Pereira and Bieniawski moduli.
- grain.js: Otsu threshold with border exclusion, deterministic.

The engineering maths is good. The problem is what surrounds it.

---

## 1. What professionals actually use in 2026 (research summary)

Sources are given inline. **[V]** means the claim was confirmed against a web source this session. **[M]** means it comes from background knowledge and still needs checking.

### Rock mass and slopes

**Classification apps**
- **NGI "Q System"** (iOS, free) does Q calculations [V] https://apps.apple.com/us/app/id1048782407
- **Rock Mapper** (iOS) covers Q and RMR, and maps onto photos or LiDAR scans [V] https://apps.apple.com/app/id1449579380
- **SMR app** (Univ. Porto, Android) takes slope and joint orientation from the phone sensors [V]
- **Clino / FieldMove, StraboSpot, Stereonet Mobile (Allmendinger), Rocklogger** are the field compass-clinometers [M]
- I found no mobile field companion from Rocscience **[unverified]**. Slide2/3, Dips and RSData are desktop programs.
- A 2022 review found phone compass-clinometer orientations comparable to an analogue compass (Tavani et al.) [V] https://iris.uniroma1.it/bitstream/11573/1638124/4/Tavani_Smartphone_2022_postprint.pdf

**Q-slope** (Bar & Barton 2017, RMRE 50:3307) [V paper]
- Gives the stable slope angle for bench-scale rock slopes without any stability analysis.
- Formula: β = 20·log₁₀(Q-slope) + 65°.
- It uses the Q inputs the user already enters in Geotech.
- **This is the cheapest high-value addition in the whole group.**

**Quantified GSI** (Hoek, Carter & Diederichs 2013): GSI = 1.5·JCond89 + RQD/2 [M]. Geotech already holds both inputs.

**Phone LiDAR and photogrammetry**
- Useful at short range only: an iPhone LiDAR study found the best accuracy at about 0.3 m and a field balance at about 2.5 m [V] https://repositorio.unesp.br/bitstreams/b2da14ef-87fc-4747-8843-03e919c57aee/download
- Terrestrial laser scanning is still far better for characterising discontinuities [V] EGU24-7226.
- **A web page cannot capture LiDAR depth on iOS. That needs native code.**

**Slope stability software**
- Rocscience Slide2/3 and GeoStudio SLOPE/W are paid; prices are not published [M].
- Free alternatives: pyCSS and xslope [V] (https://github.com/eamontoyaa/pyCSS, https://pypi.org/project/xslope/), and SSAP2010 [M].
- 3D limit equilibrium and finite-element analysis are not feasible on a phone page.

**Hazard APIs (free)**

| What | Endpoint | Status |
|---|---|---|
| USGS US Landslide Inventory v3 (Feb 2025) | ArcGIS FeatureServer, point query (`services.arcgis.com/v01gqwM5QqNysAAi/.../US_Landslide_poly_v2/FeatureServer/12/query?geometry=lon,lat&geometryType=esriGeometryPoint&inSR=4326&f=geojson`) | [V] |
| NASA LHASA landslide nowcast | Refreshed every 3 h; PMM Publisher API | [V exists, current status unverified] |
| NASA COOLR landslide reports | MapServer | [V] |
| NASA Landslide Reporter | Web form; deep-link to it, no API submission | [V] |
| FEMA NFHL flood zones | `hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?...&f=geojson` | [V] |
| USGS ASCE 7-22 design values | `earthquake.usgs.gov/ws/designmaps/asce7-22.json?latitude=&longitude=&riskCategory=II&siteClass=C&title=x` | [V]. Gives a defensible seismic coefficient instead of a typed kₕ. Labelled provisional by USGS. |
| USGS ground-failure (per earthquake) and historical ground-failure database | ComCat products | [V/M] |

Browser access from the app's own origin (CORS) must be tested for each endpoint. ArcGIS REST and the USGS web services generally allow it [M].

### Schmidt hammer
- **ISRM 2009:** 20 impacts, at least one plunger diameter apart, hammer at 90° ±5°, report the full statistics with no discarding [V citation; details M].
- **Published correlations** (L-type) [M; check the coefficients against the originals before use]:
  - Katz et al. 2000: UCS = 2.208·e^(0.067R)
  - Aydin & Basu 2005: UCS = 1.4459·e^(0.0697R)
  - They disagree. The app's current "calibrate on your own rock" stance is defensible, but showing the published range alongside it would be more useful than showing nothing.
- **Hardware:** Proceq / Screening Eagle RockSchmidt is a digital hammer with its own app [M; price unverified].
- **SHED (Schmidt hammer exposure dating):** dates glacial landforms from rebound values.
  - Tomkins et al. 2017 provide a calibration procedure and the free calculator **shed.earth** [V].
  - **The curves are regional.** A Pyrenees-specific curve exists [V], and a 2025 Great Lakes study found no usable relationship [V].
  - Never apply a single global curve.

### Soil
- **LandPKS** (USDA-ARS; free) does guided texture by feel, soil colour from the camera with a reference card, slope, and soil ID offline [V] https://par.nsf.gov//servlets/purl/10476622
- **Smartphone Munsell colour**
  - Uncorrected camera colour gives about 9% top-5 accuracy; with colour correction it reaches about 74% (Sensors 2023) [V] https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10058488/
  - A card corrects Hue and Value but **not Chroma** (EGU25-7408) [V].
  - So: possible, with honest limits.
- **SoilGrids 2.0** (ISRIC, global, 250 m): `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=&lat=&property=sand&property=silt&property=clay&depth=0-5cm&value=mean` [V]. Still beta, with intermittent downtime; values come in g/kg ×10.
- **USDA Soil Data Access** (US): a SQL POST that returns map unit, texture, `kwfact` (erodibility K) and land capability class [V endpoint; CORS unverified].
- **Dynamic cone penetrometer:** no standout app was found. The ASTM D6951 correlation CBR = 292/DCP^1.12 is trivial to compute [M].

### Grain size from photographs
- **USACE SandSnap** (SediNet CNN): photograph sand next to a US coin. Reported median-size (D50) mean absolute error is under 15%, but that figure is self-reported and I found no independent validation [V].
- **Digital Grain Size (DGS, Buscombe 2013):** autocorrelation/wavelet method that works on sand without separating individual grains. USGS offers a free web/mobile version [V]. Pure maths, easy in JS.
- **PebbleCounts** (Purinton & Bookhagen 2019): gravel. It needs a b-axis of at least about 20 px to be accurate [V].
- **ImageGrains 2.0** (Cellpose-SAM, 2026) [V]: too heavy for a phone.
  - **SlimSAM** runs in the browser through Transformers.js: 5.5M parameters, with a 14 MB INT8 build for plain-CPU (WASM) browsers [V]. No phone speed benchmarks were found.
- **Granumetrics** (iOS) uses a ChArUco calibration board for scale [V].
- **Wolman pebble count** (100 clasts) is still the field standard [V].
- The app names "Sedimentrix", "SandCam" and "GrainSizer" were **not found**. Do not cite them.

### Coast
- **CoastSnap** (Harley et al. 2019, *Coastal Engineering* 150:175): fixed phone cradles; each photo is rectified to the ground using surveyed control points; more than 220 stations in 22 countries [V]. **I could not confirm an accuracy figure in metres. Do not quote one.**
- **CoastSat** (open source; Landsat and Sentinel-2 shorelines) needs Google Earth Engine. It is a server job, not a phone job [V].
- **Tides:** NOAA CO-OPS predictions API (US stations) [M endpoint]. Worldwide offline prediction is possible by shipping harmonic constants per location (FES2022/TPXO via pyTMD), **subject to the models' licences** [V tools; licence unverified].
- **Waves:** Open-Meteo Marine (`marine-api.open-meteo.com/v1/marine?...&hourly=wave_height,wave_period,wave_direction`) is free for non-commercial use, needs no key, and allows fewer than 10k calls a day [V]. NOAA NDBC buoy files may need a proxy because of CORS [unverified].
- **Emery beach profile:** the phone's tilt sensor can replace sighting to the horizon. Expect about 0.5–1° per reading, accumulating along the profile [M].

### Tephra
- **TephraFits** (Biass et al. 2019, open MATLAB) fits Pyle exponential, Bonadonna-Houghton power-law and Weibull together [V]. All three are least-squares fits that port easily to JS.
- **Roof load**
  - USGS: collapse usually needs more than 100 mm of ash; weak or low-pitched roofs may fail at less [V] https://volcanoes.usgs.gov/volcanic_ash/roof_loading.html
  - Field surveys show collapse at about 1–10 kPa [V].
- **USGS HANS public API:** elevated volcanoes and volcano notices, in JSON [V]. The Smithsonian GVP has no official REST API [unverified].

### Glacial
- Benn 1994 fabric eigenvalues and ternary plot, Sneed & Folk shape triangle, and the C40/RA indices are all arithmetic [M]. The app already computes them.
- **RGI 7.0** (NSIDC-0770) via the GLIMS WMS/WFS. No point-query REST API was found [V/unverified].
- Ice thickness (Farinotti 2019, Millan 2022) comes as grid downloads only; it would have to be pre-tiled.
- Frost depth from freezing degree-days: Open-Meteo historical air temperature [M].

### Terrain and hydrology (needed by Slope, Land and Coast)
- **AWS Terrarium tiles** (already used by Terrain; open CORS; zoom ≤15).
- **USGS EPQS 3DEP point elevation** (US, lidar-grade where available): `epqs.nationalmap.gov/v1/json?x=&y=&wkid=4326&units=Meters` [V].
- **Copernicus GLO-30** as cloud-optimised GeoTIFFs on AWS, readable with geotiff.js [M].
- **OpenTopography** needs a free key and limits calls to 50–200 a day [V], so it is not suitable for every user.
- **USGS StreamStats:** the legacy services were retired on 30 Jan 2026. The replacements are SS-Delineate and SS-Hydro [V]; the new endpoint paths are **[unverified]**.
- **On-device processing is fine at about 512²:** depression filling, D8 / D-infinity flow, flow accumulation, Strahler order, point-to-basin delineation and the LS-factor all run comfortably.

### Acid rock drainage
- The GARD Guide (INAP) is the standard reference.
- Paste pH and NAG (pH below 4.5 means potentially acid forming) [M].
- Phone reading of pH strips works only with a reference card [V], and has not been validated for acid rock drainage.

---

## 2. Tool by tool

Scores are out of 10 for usefulness **to a field geologist standing on the ground today**, not for code quality.

---

### 2.1 Slope (`/slope/`)
**What it does today**
- Five tabs:
  - Shallow (infinite-slope) factor of safety, with a saturation fraction and a seismic coefficient kₕ.
  - Plane failure, Hoek-Bray style, with tension crack, water and bolt force.
  - Circular slip: a grid search for the critical circle by Bishop and Fellenius.
  - "What water does": the saturation that brings the slope to FS = 1.
  - "Reading a slope": a table of field signs (scarps, leaning trees, seeps, toe cuts).
- Every input is typed. The maths is correct and well explained.

**Score now: 4/10.** It is a good textbook, but on a hillside it cannot see the hill.

**Gap**
- No measured slope angle: neither the phone's tilt nor the DEM.
- No location context: landslide inventory, rainfall, seismic design value.
- No uncertainty, even though φ′ "known to a few degrees" is the dominant error and the page says so itself.
- No layered profile.
- No rock-slope empirical design (Q-slope).

**Upgrades, ranked**
1. **Measure β with the phone.** Lay the phone on the slope and read the tilt (`deviceorientation` beta), averaged over 3 s, with a "hold still" indicator. Alongside it, show the **DEM slope at the GPS point** from Terrain's Terrarium tiles and Horn 3×3 code, with the resolution stated, e.g. "30 m DEM: 22°".
   - On-device, free; the code already exists in terrain/compass.
2. **Probability of failure (Monte Carlo).** Let the user enter φ′, c′ and depth as mean ± spread. Run 20,000 samples in about 10 ms and report P(FS<1) next to the FS. This is the honest answer to "FS is not a probability".
   - On-device, free.
3. **"What's known here" card**, cached per site with the date fetched:
   - USGS landslide inventory polygons within 500 m (US);
   - NASA COOLR reports nearby (global);
   - LHASA nowcast (global; status to verify);
   - USGS ASCE 7-22 design values, to suggest kₕ (US; e.g. kₕ ≈ 0.5·PGA_M/g as a commonly used pseudo-static starting point **[M — must cite a source such as Hynes-Griffin & Franklin 1984 before showing]**).
   - Free APIs. Each needs a CORS check.
4. **Q-slope tab.** Take the Q inputs, add the slope-specific Jwice and SRF tables and the O-factor, and output the stable angle β = 20 log Q-slope + 65°. Link it to Geotech so the inputs are not typed twice. On-device.
5. **Two-layer infinite slope and residual-strength toggle.** The page already says that relict shears at residual φ are the commonest cause of reactivation. Let the user switch φ′ to φ′r.
6. **Photo log for the "Reading a slope" checklist.** Tick the signs seen, attach photos, and save the station through mark.js. Deep-link to the NASA Landslide Reporter to submit a report.

**Impossible on a phone:** 3D limit equilibrium, finite-element strength reduction, seepage analysis with real geometry, and anything needing borehole data that is not there.

**FIELD TEST (3 min)**
- **A. Cohesionless check.** In Shallow slide enter β = 30, c′ = 0, φ′ = 30, dry, kₕ = 0.
  - Pass: FS = 1.00 (tan30/tan30).
  - Then set water to "saturated", γ = 20. Pass: FS ≈ 0.51, i.e. (1 − 9.81/20) × 1.
- **B. Plane.** In Plane failure enter H = 30, ψf = 60, ψp = 35, c = 0, φ = 35, crack = 0, water = 0, bolt = 0.
  - Pass: FS = 1.00.
- **C. Circle.** In Circular slip enter H = 10, β = 30, c′ = 0, φ′ = 30, rᵤ = 0.
  - Pass: Bishop FS between 0.95 and 1.15. A cohesionless slope at its friction angle should be at limiting equilibrium.
- **D. Field (after upgrade 1).** On any grassy bank, read β with the phone three times. Pass: the readings agree within ±1°, and agree within ±2° with a phone held against a straight board laid on the slope. The DEM value is shown separately and labelled with its resolution.
  - Today the tool fails D, because it has no measurement.

---

### 2.2 Land (`/land/`)
**What it does today**
- **Available water:** horizons are typed as depth, field capacity, wilting point and stones, and the tool computes millimetres of available water and an irrigation interval.
- **Erosion:** the USLE, A = R·K·LS·C·P, with the LS-factor computed from slope and length.
- **Compaction:** porosity from bulk density against a root-limiting density.
- **Capability:** class I–VIII set by the worst limitation.

**Score now: 3/10.** Two of the four tabs need lab data. The erosion tab gives a figure about 7.6× too high with its own defaults (§0.1).

**Gap**
- Unit bug.
- No R, K or C values for the location.
- Slope is typed, not measured.
- The capability system is not named.
- LandPKS, which is free, does texture by feel, colour, slope and land capability in one flow.

**Upgrades, ranked**
1. **Fix the units** (§0.1). Add unit labels, a US/SI toggle, and a range check that warns when K > 0.1 in SI mode.
2. **Auto-fill K and the land capability class**:
   - US: USDA Soil Data Access, which returns `kwfact`, `nirrcapcl` and texture by map unit. This needs a CORS test; a small proxy may be required.
   - Elsewhere: SoilGrids texture → K via Wischmeier's nomograph or the Williams (EPIC) equation **[M — cite source]**.
3. **Fill LS from the DEM**: slope plus the flow-path length up to the divide, both computed on-device from Terrarium tiles, using the McCool 1987/1989 RUSLE LS **[M]**. Or measure the slope with the phone tilt.
4. **R-factor**: bundle a coarse global R raster (GloREDa/Panagos 2017 at about 1 km, ESDAC licence, attribution required [V]) as tiles for offline use. Check the ESDAC terms before distributing.
5. **C-factor from land cover**: an ESA WorldCover lookup table [M], or a photo picker of cover types.
6. **Name the capability system** (USDA LCC) and link the inputs to Soil's texture-by-feel result.

**Impossible on a phone:** measuring field capacity or wilting point without a lab or a sensor. A tensiometer or soil-moisture probe would be needed.

**FIELD TEST (3 min)**
- **A. Unit plot.** In Erosion enter R = 1, K = 1, slope 9%, length 22.13 m, C = 1, P = 1.
  - Pass: LS ≈ 1.00 and A ≈ 1.0. This is the definition of the USLE unit plot.
- **B. Units bug check.** Leave the defaults (R 1200, K 0.32, 9%, 60 m, C 0.25).
  - Today it shows about 158 t/ha/yr. That is a FAIL: the page must say which units it is in.
  - After the fix, SI mode with K = 0.042 must give about 21 t/ha/yr.
- **C. Water.** Enter one horizon "0-100, 30, 15, 0" and a root depth of 100.
  - Pass: 150 mm available water.

---

### 2.3 Glacial (`/glacial/`)
**What it does today**
- **Till fabric:** a typed list of trend and plunge goes in, and the tool returns eigenvalues S1–S3 with a fabric strength.
- **Clast shape:** single a, b, c axes, or a list of them; returns C40 and RA. The angular count is typed.
- **Ice thickness:** from driving stress, τ = ρgh·sin α, solved in both directions.
- **Frost depth:** Stefan equation.
- **"Which way":** a table of indicators that tell the direction of ice flow.

**Score now: 4/10.** The maths is right, but entering 50 clast orientations by hand in the field is exactly the job a phone should do.

**Gap**
- No compass or tilt capture.
- No Benn ternary plot.
- No Sneed & Folk triangle.
- No glacier or location context.
- Frost depth needs a freezing index that nobody carries in their head.

**Upgrades, ranked**
1. **"Lay the phone along the clast" capture.** Each tap records trend and plunge from the sensors, reusing compass.js logic, including iOS `webkitCompassHeading`, declination already stored in `norrie_decl`, and the calibration check. Fifty clasts then take about 5 minutes instead of 20 with a Brunton plus typing.
   - On-device. **Caveat:** magnetometers vary by phone, so offer a check against a known bearing.
2. **Benn 1994 ternary (isotropy against elongation)** with the published till-type envelopes, plus an equal-area stereonet of the clasts. On-device.
3. **Sneed & Folk triangle and RA/C40 covariance plot** (Benn & Ballantyne 1994), with an optional "control sample" of fluvial clasts. On-device.
4. **Freezing index from location.** Use Open-Meteo's historical air temperature: sum the negative daily means over a winter. That fills the Stefan input. Free API.
5. **Schmidt hammer exposure dating link.** Feed readings from Strength into a SHED estimate with a **user-chosen regional calibration**, never a global curve [V], and link to shed.earth.
6. **Nearest glacier** from RGI 7.0 / GLIMS WFS. Optional; needs an endpoint test.

**Impossible on a phone:** cosmogenic or OSL dating, and measuring ice thickness in the field (that needs ground-penetrating radar).

**FIELD TEST (4 min)**
- **A. Maths.** Enter ten lines of "045, 00".
  - Pass: S1 = 1.000, S2 = S3 = 0.
  - Then enter "000,00 / 090,00 / 180,00 / 270,00". Pass: S1 ≈ S2 ≈ 0.5, S3 ≈ 0 (a girdle in the horizontal plane).
- **B. Shape.** Enter a = 100, b = 50, c = 40.
  - Pass: c/a = 0.40, counted inside C40 (≤ 0.40).
- **C. Ice.** Enter thickness 100 m, slope 5°, density 917.
  - Pass: τ ≈ 78 kPa.
- **D. Beach or gravel bar (after upgrade 1).** Line up 10 elongate pebbles all pointing at one landmark, and capture each with the phone.
  - Pass: S1 > 0.9, and the mean trend is within ±5° of the bearing to the landmark from Compass.
  - Today D cannot be run, which is a FAIL.

---

### 2.4 Coast (`/coast/`)
**What it does today**
- **Waves:** wavelength and celerity from the period and depth, using the full dispersion relation; breaking depth ≈ H/0.78.
- **Longshore drift:** transport ∝ Hb^2.5·sin 2α·K.
- **Dean equilibrium beach profile.**
- **Bruun rule** shoreline retreat.
- **Sea-level indicators** table.

**Score now: 3/10.** On a beach it does not know the tide, the waves, the beach slope or where the shoreline used to be.

**Gap**
- No live tide or wave data.
- No way to measure the beach profile.
- No repeat-photo shoreline tracking.
- No sand-size link (the Dean profile needs the fall velocity, which comes from grain size).

**Upgrades, ranked**
1. **"Now at this beach" card.**
   - Open-Meteo Marine gives significant wave height, period and direction for the GPS point. It is free and needs no key, and it fills the Waves and Drift inputs.
   - NOAA CO-OPS gives tide predictions for the nearest US station.
   - Worldwide offline tides need harmonic constants per location; check the licence first.
2. **Phone beach profile (Emery method).** Two people with poles, or one person using the phone's tilt along a tape. Tilt is read per segment and accumulated into a profile, then compared with the Dean curve.
   - Show the accumulated error honestly (about 0.5–1° per reading).
   - On-device.
3. **Repeat-photo shoreline station.** The user saves a "station" (GPS + bearing + tilt + reference photo). On each return the app overlays a ghost of the first photo so the framing matches, then records the waterline and berm positions.
   - This is CoastSnap-like **without** proper rectification, so it is a comparison, not a measurement. True rectification needs surveyed control points.
   - Link to the official CoastSnap stations where they exist.
4. **Sand to fall velocity to Dean A.** Take D50 from the grain-size photo (grain.js) and compute fall velocity with Ferguson & Church 2004 **[M]**. That removes the "fall velocity" input nobody knows.
5. **Shoreline change context:** USGS National Assessment of Shoreline Change rates (US) and NOAA SLR projections, as cached lookups.
6. **Wave period from the phone.** Tap each time a crest passes a fixed point; the app returns the mean period ± spread.

**Impossible on a phone:** satellite shoreline extraction (CoastSat needs Google Earth Engine; it would have to be precomputed on a server); bathymetry; and the volume of sediment moved, for which the K value is uncertain by a factor of 4 and the page says so.

**FIELD TEST (beach, 5 min)**
- **A. Maths.** Enter T = 10 s and a deep-water depth of 200 m.
  - Pass: L ≈ 156 m and C ≈ 15.6 m/s.
  - Then enter depth 1 m. Pass: C ≈ 3.1 m/s (√(gd)).
- **B. Beach period.** Stand at the shore and time 11 crests (10 intervals) with the phone stopwatch, and enter T.
  - Compare with the Open-Meteo Marine forecast period, or a nearby NOAA buoy, for that hour.
  - Pass: within ±20%. Wind sea and swell can differ, so record both.
  - After upgrade 1 the comparison is automatic.
- **C. Dean.** With w = 0.04 m/s (medium sand) and x = 100 m.
  - Pass: h ≈ 2.65 m.
- **D. Profile (after upgrade 2).** Walk the same 30 m profile twice.
  - Pass: elevations at the seaward end agree within ±15 cm.

---

### 2.5 Drainage (`/drainage/`) — acid rock drainage (not drainage basins)
**What it does today**
- **Acid-base accounting:** total sulphur and sulphate sulphur give the acid potential (factor derived as 31.2); with the neutralising potential it returns NNP and NPR and a risk class.
- **NAG test classification.**
- **Lag time** to acid onset.
- **Field reading:** pH plus ochre colour (jarosite, schwertmannite, ferrihydrite).

**Score now: 4/10.** It is correct and well taught, but it is useful only to someone holding assay results. The field tab is the only part usable on the ground.

**Gap**
- No photo pH reading.
- No photo ochre colour reading.
- No conductivity or ORP logging.
- No link to the sampling station.
- **Naming:** users looking for "drainage" (stream networks, watersheds) land here. Drainage-basin morphometry has no home in this group.

**Upgrades, ranked**
1. **Rename the tile "Acid rock drainage"** so it is not mistaken for watershed analysis. Give drainage-basin analysis a place: either in Terrain, or as a tab using on-device D8 flow on Terrarium tiles. The tab would show flow direction, flow accumulation, basin above a tapped point, Strahler order and drainage density.
2. **pH strip read by camera with a reference card.** Literature shows it works with a card, and depends on lighting without one [V]. Return the nearest strip patch and state the step width, ±0.5 pH. On-device.
3. **Seep log.** A per-station record: pH, EC, temperature, flow estimate (bucket and stopwatch), ochre colour from a photo, and a GPS mark. Exportable as CSV through share.js.
4. **Paste-pH procedure card** (1:1 or 2:1 water to solid, Sobek 1978 [M]) and NAG pH thresholds (NAG pH < 4.5 means potentially acid forming [M]), with the GARD Guide reference.

**Impossible on a phone:** sulphur speciation, NP titration, and kinetic column tests.

**FIELD TEST (3 min)**
- **A. ABA.** Enter total S = 1.00%, sulphate S = 0, NP = 62.5.
  - Pass: AP = 31.2, NNP ≈ 31.3, NPR ≈ 2.0, and the class reads "low risk, not proven safe" (or the band at NPR = 2).
- **B. Kitchen field test.** Dip a pH strip in white vinegar (about pH 2.5–3) and in tap water, and enter each value in "Reading it in the field".
  - Pass: the vinegar result reads as acid and the tap water does not.
  - After upgrade 2, photograph the strips next to the card. Pass: the camera reading is within ±1 pH step of your eye.

---

### 2.6 Tephra (`/tephra/`)
**What it does today**
- **Isopach volume:** typed thickness and area pairs, fitted with the Pyle exponential and integrated, with a log-thickness plot.
- **Ash roof load:** in kPa, with a "wet ×2" figure and a verdict band.
- **Energy-cone runout:** H/L from a selector.
- **VEI** from bulk volume.

**Score now: 3/10.** Nobody in the field has isopach areas. The roof-load tab is the only one usable in a crisis.

**Gap**
- Single method only. The professional standard compares exponential, power-law and Weibull fits.
- No field thickness logging that builds the isopachs.
- No volcano status.
- No ash sampling protocol.
- The roof-load bands are uncited.

**Upgrades, ranked**
1. **Field thickness log.** Each tap records GPS, thickness, layer photo and a scale. When there are enough points, the tool contours them, computes isopach areas, fits all three models (port TephraFits' least-squares fits [V]), and shows a volume range.
   - This turns the tool from "bring me a map" into "build the map".
   - On-device.
2. **Cite the roof-load thresholds.** USGS: more than 100 mm is usually needed, weak roofs fail lower [V]; field collapses at about 1–10 kPa [V]. Show dry and wet as a density **range**, not a fixed ×2.
3. **Volcano status card.** USGS HANS public API for elevated US volcanoes and notices [V]. Elsewhere, link to the Smithsonian GVP weekly report and the relevant Volcanic Ash Advisory Centre. Cached.
4. **Ash grain size by photo.** grain.js or DGS on a close-up with a scale. **Be honest:** particles under about 63 µm cannot be resolved without a clip-on macro or microscope lens.
5. **Safe-sampling checklist:** respiratory protection, roof safety, sample bagging (IVHHN guidelines [M]).

**Impossible on a phone:** the eruption column height inversion done properly (e.g. Carey & Sparks isopleths need clast data and models), and dispersal modelling (Tephra2, HYSPLIT run on servers).

**FIELD TEST (3 min)**
- **A. Pyle.** Enter two points: "27.18, 1" and "10.00, 4".
  - Pass: k ≈ 1.00 per √km², T₀ ≈ 27.2 cm, V ≈ 0.000544 km³.
- **B. Roof.** Enter 100 mm at 1000 kg/m³.
  - Pass: 0.98 kPa and 98 kg/m².
- **C. VEI.** Enter 0.5 km³. Pass: VEI 4.
- **D. Field (after upgrade 1).** Treat a sand layer in a sandbox or a beach berm as "ash". Log the thickness at 6 points with GPS.
  - Pass: every point is saved with coordinates and a photo, and the contour/fit runs without retyping.

---

### 2.7 Soil (`/soil/`)
**What it does today**
- **USDA texture triangle** from typed sand, silt and clay percentages.
- **Atterberg limits:** PI, A-line, liquidity index, activity.
- **USCS / AASHTO classification.**
- **Phase relations.**
- **Proctor plot** with the zero-air-voids line.
- **Terzaghi/Vesic bearing capacity.**
- **SPT corrections:** N60 and (N1)60, giving relative density and φ′.
- **Consolidation settlement.**
- **In the field:** a texture-by-feel question key, horizon descriptions, and the dilatancy, dry strength, toughness and HCl tests.
- It also reads the last grain-size result from the Loupe.

**Score now: 5/10.** This is the strongest field content in the group (the feel key and the field tests), but there is no colour, no location data, and the feel key is not linked to the triangle and does not save its result.

**Gap**
- No Munsell colour, which every soil description needs.
- No "expected soil here" lookup.
- No pit or horizon log with depth and photo.
- No slope measurement.
- No DCP log.

**Upgrades, ranked**
1. **Munsell colour from the camera with a grey or colour card.**
   - Method: getUserMedia frame → white-balance to the card patch → convert to CIELAB → nearest chip in the Munsell renotation table.
   - Expected accuracy: Hue and Value roughly ±1 step; **Chroma is unreliable even after correction**, and the page must say so [V]. Uncorrected camera colour is close to useless, at about 9% top-5 [V], so require the card.
   - Readings should be taken on moist and dry soil, out of direct sun.
   - On-device. Free, apart from the user's own card: an 18% photographic grey card costs a few dollars. **[A printable on-screen card does not work: printers and screens vary.]**
2. **"What the maps say here"** from SoilGrids 2.0 (global: sand, silt, clay, pH, SOC by depth [V]) and SSURGO via SDA (US: map unit, series, capability class). The feel result is compared with the map, and disagreement is shown honestly; 250 m maps are often wrong at a point. Cached.
3. **Pit log.** For each horizon: depth, feel texture, colour, structure, HCl reaction, roots, and a photo with a tape in it. Exported as a standard profile description (USDA Field Book for Describing and Sampling Soils, v3.0 [M]).
4. **Texture by feel → triangle.** The key's answer should plot on the triangle as a zone, not a point. LandPKS proved this route [V].
5. **DCP log:** blows against depth, mm per blow, and CBR = 292/DCP^1.12 (ASTM D6951 [M]).
6. **Slope from the phone's tilt** for the site record.

**Impossible on a phone:** laboratory particle size, Atterberg limits (needs the Casagrande cup or fall cone), and exact Munsell Chroma.

**FIELD TEST (beach + garden, 5 min)**
- **A. Triangle.** Enter 40/40/20.
  - Pass: loam.
  - Enter 92/5/3. Pass: sand.
- **B. Atterberg.** Enter LL 50, PL 20.
  - Pass: PI 30; A-line at 21.9; plots above the A-line at LL = 50. By ASTM D2487, LL ≥ 50 is "high plasticity", so with fines over 50% it should read CH. If the tool says CL, record it as a fail.
- **C. Feel key on the beach.** Take a walnut of wet beach sand and run the key.
  - Pass: it ends at "sand".
  - Repeat with garden soil and note the class. Today the result does not save; after upgrade 3 it must appear in the pit log.
- **D. Colour (after upgrade 1).** Photograph the same moist soil three times under shade, with the card.
  - Pass: the same Hue page and Value within 1 step on all three shots.

---

### 2.8 Ground (`/ground/`)
**What it does today**
- Vertical and horizontal stress at depth.
- Rock-mass modulus: Serafim-Pereira and Bieniawski 1978 run side by side.
- Elastic footing settlement on rock.
- Tunnel closure, u = p·a/2G.
- Support pressure from Q (Barton).
- Rippability from seismic velocity.
- It reads RMR or Q values it has been given.

**Score now: 3/10.** These are design-office calculations. Nothing here is measured in the field.

**Gap**
- Does not pull RMR, Q, UCS or GSI from Geotech and Strength automatically; the "Next door" text implies it should.
- No Hoek-Diederichs 2006 modulus, the current standard from GSI.
- No rippability chart reference.
- No measured seismic velocity; a hammer-seismic method using the phone microphone is possible but crude.

**Upgrades, ranked**
1. **Carry the numbers across.** Read the latest RMR, Q, GSI and UCS from Geotech and Strength (localStorage), showing where each came from. On-device.
2. **Add Hoek & Diederichs 2006** Em from GSI and D [M — cite]. Show all three relations and their spread.
3. **Phone hammer-seismic refraction (experimental).** A hammer strike near the phone's microphone, with a second phone or a known trigger, could estimate first-arrival velocity over a few metres.
   - **Timing accuracy on consumer phones is the limit**, and audio latency varies. Treat it as research and do not ship it until it has been validated against a real seismograph.
4. **Rippability:** cite Caterpillar Handbook charts per rock type and machine **[M]**, rather than a single velocity table.

**Impossible on a phone:** in-situ stress measurement, and plate load or pressuremeter tests.

**FIELD TEST (2 min)**
- **A. Stress.** Enter 100 m and 2700 kg/m³.
  - Pass: σv ≈ 2.65 MPa.
- **B. Modulus.** Enter RMR 50.
  - Pass: Serafim-Pereira 10.0 GPa; Bieniawski 0 GPa or "not valid below RMR 50", which must be explained.
- **C. Tunnel.** Enter p = 10 MPa, a = 3 m, Em = 10 GPa, ν = 0.25.
  - Pass: u = 3.75 mm.
- **D. Hand-over (after upgrade 1).** Finish a Geotech survey, then open Ground.
  - Pass: the RMR and Q are already filled in and labelled "from Geotech, <time>".

---

### 2.9 Geotech (`/geotech/`)
**What it does today**
- **Discontinuity survey:** typed dip direction, dip, set, spacing, persistence, aperture, roughness, infill, weathering and groundwater.
- **Live results:** RMR89 sub-ratings, Q, a GSI estimate, a stereonet, and Markland planar, wedge and toppling tests against a typed slope face.
- **Terzaghi correction** for scanline sampling bias.
- **Planar FS** with water.
- **Hoek-Brown** strength from GSI.
- **Barton Q** with Jv and RQD from joint spacing.
- **CSV export.**

**Score now: 6/10.** This is the most professional tool in the group. It is let down by typing every orientation (the Compass tool next door already measures planes) and by the GSI error (§0.2).

**Gap**
- No sensor capture, and no import from Compass's `norrie_planes`.
- GSI derived from the adjusted RMR.
- Orientation adjustment is not SMR.
- No Q-slope.
- No quantified GSI chart.
- No JRC.
- No face photo.
- The Q option lists are shortened: SRF has five choices, Jw four.

**Upgrades, ranked**
1. **Measure planes with the phone.** Add a "Measure" button: lay the phone on the joint and capture dip direction and dip (compass.js logic, declination, a 3 s average and a stability check). Also add an "Import from Compass" button. Pros already work this way (SMR app, Clino, FieldMove) [V], and phone orientations are comparable to an analogue compass [V].
2. **Fix GSI** (§0.2), and add the **quantified GSI** chart, GSI = 1.5·JCond89 + RQD/2 [M — verify against Hoek et al. 2013], as a second estimate beside RMR − 5.
3. **Replace the blunt r6 with Romana's SMR**, using F1·F2·F3 + F4 for each failure mode against each joint set.
4. **Q-slope** (Bar & Barton 2017) from the same Q inputs: the stable bench angle for the logged rock [V].
5. **Full Q-system 2015 tables** for Jr, Ja, Jw and SRF, including the "competent rock, stress problems" SRF branch.
6. **JRC from a photo.** Photograph a profile gauge (Barton comb) on a scale card; the app traces the edge, computes Z2, and returns JRC = 32.2 + 32.47·log₁₀Z2 (Tse & Cruden 1979 [M]), plus a visual comparison against the 10 standard profiles.
7. **Face photo with plane traces.** Draw joint traces on a photo, tie them to set IDs, and export them with the CSV.
8. **Import a point cloud (optional).** Take a PLY from a free LiDAR app (Polycam, 3d Scanner App, Scaniverse) and fit facets with RANSAC/PCA in JS to get orientations. Feasible up to about 1–2 million points. iPhone LiDAR is good only within a few metres [V]. **Live LiDAR capture in a web page is not possible on iOS.**

**Impossible on a phone:** live LiDAR capture inside the web app (it needs native code), and a proper 3D discontinuity network.

**FIELD TEST (5 min, any wall or book)**
- **A. Kinematics.** Set the face to 090/60 and φ = 30, then add a joint 090/40.
  - Pass: planar failure flagged.
  - Change the joint to 270/40. Pass: no planar failure (it dips into the slope).
- **B. GSI bug.** Note the GSI with no joints. Add joint 090/40, which triggers planar failure.
  - Today: GSI drops by about 45. **FAIL.**
  - After the fix: GSI is unchanged by orientation.
- **C. Phone capture (after upgrade 1).** Open a hardback book on a table at a known tilt, set with a protractor (e.g. 30°). Measure its dip three times with the phone.
  - Pass: dip within ±2°, dip direction within ±5° of a compass bearing.
  - Then press Import from Compass. Pass: the planes saved in Compass appear in the survey.
- **D. Q.** Enter RQD 90, Jn 9, Jr 1.5, Ja 1, Jw 1, SRF 1.
  - Pass: Q = 15.0, class "good".

---

### 2.10 Strength (`/strength/`)
**What it does today**
- **Point load index:** ISRM size correction, with diametral, axial, irregular and block test types; UCS = k·Is50; anisotropy index.
- **"By hand"** ISRM field grades R0–R6.
- **Schmidt hammer:** typed rebounds, reduced as the mean of the upper half and the ASTM ±7 rule. A UCS figure comes only from your own calibration pairs.
- **Brazilian tensile test.**
- **Unit conversions.**

**Score now: 5/10.** It is honest and correct apart from the ISRM label (§0.4). The R0–R6 field grades are the most-used thing here. Professionals would want the hammer statistics done to ISRM 2009 and at least a published range of UCS.

**Gap**
- ISRM 2009 method missing.
- No angle (impact direction) correction.
- No published-correlation range.
- No SHED.
- No photo record.
- Strength values do not flow into Geotech or Ground.

**Upgrades, ranked**
1. **ISRM 2009 reduction:** mean, median, mode, range and standard deviation, with no discarding. Keep the 1978 and ASTM rules as secondary results, each named. On-device.
2. **Impact direction correction** for down, horizontal and up impacts [M — use the manufacturer's tables, cited].
3. **Published correlation band**, e.g. Katz 2000 and Aydin & Basu 2005 [M — verify coefficients], shown as a **range**, clearly labelled as correlations, and kept beside the "your rock" fit.
4. **Hammer type L/N** with conversion [M — cite].
5. **SHED option** for glacial work: a regional calibration curve chosen by the user, and a link to shed.earth [V].
6. **"By hand" as a guided flow:** fingernail, knife, one blow, several blows. The result logs straight to Geotech's UCS rating as a **band**.
7. **Voice entry of rebounds.** The Web Speech API is available in Chrome; iOS Safari support is partial **[unverified]**. Hands are busy holding the hammer.

**Impossible on a phone:** measuring the rebound itself. That needs the hammer; a phone accelerometer cannot replace a Schmidt hammer.

**FIELD TEST (3 min)**
- **A. Point load.** Diametral test, P = 5 kN, D = 50 mm.
  - Pass: Is = 2.00 MPa and Is50 = 2.00 MPa (F = 1 at 50 mm).
  - Change D to 25 mm. Pass: Is50 = Is × (25/50)^0.45 ≈ 0.73 × Is, where Is = 8.0, so Is50 ≈ 5.86.
- **B. Hammer stats.** Use the default 20 readings.
  - Note the "upper half" mean. **Today it is labelled ISRM; it should say ISRM 1978.**
  - After the fix: mean of all 20 = 44.0 and median = 44.0 (hand-computed from the defaults), with nothing dropped.
- **C. Field grades on the beach.** Take three pebbles (e.g. sandstone, granite, mudstone) through the "By hand" scale with a knife and a hammer.
  - Pass: each lands in one ISRM grade, and you can say which test decided it.

---

### 2.11 Grain size from a photo (`grain.js`, used by Loupe and Identify; Soil reads its last result)
**What it does today**
- Scale comes from a dragged line across a known object (ID card, AA cell, or about 25 national coins worldwide).
- Segmentation uses Otsu's threshold, then connected components, excluding grains that touch the border.
- Reports equivalent-circle diameters, Wentworth class, φ statistics and percentiles.
- The 4/π correction for cut surfaces is offered, not applied silently.
- Results are deterministic.

**Score now: 4/10.**
- Honest and scaled.
- A single Otsu threshold merges touching grains. On beach sand, where grains touch everywhere, that merging pushes the measured size up, with no correction.
- On gravel, shadows split stones or merge them.
- The method does not match how sand is measured in practice (SandSnap/SediNet, DGS) or gravel (PebbleCounts with b-axis, Wolman).

**Upgrades, ranked**
1. **Sand: add Digital Grain Size (DGS, Buscombe 2013).** It reads the image's autocorrelation or wavelet spectrum and needs no segmentation [V]. Run it beside the current result; where the two agree, show the size, and where they do not, show the disagreement. Pure JS, on-device.
2. **Split touching grains** with a distance-transform watershed (OpenCV.js, about 8 MB, or a small hand-written routine). That is the core of PebbleCounts [V].
3. **Gravel: report the b-axis** (the minimum Feret width of the fitted ellipse) rather than the equivalent circle, enforce the ≥20 px b-axis rule [V], and add a **Wolman 100-count tapper** mode (tap each clast under a grid on the photo, or type the measured b-axes).
4. **Optional AI segmentation:** SlimSAM via Transformers.js (WASM INT8, about 14 MB, downloaded once on request) [V]. Phone speed is unverified, so benchmark it before shipping. On-device, free.
5. **ChArUco or printed-card scale** as an alternative to a coin, for better scale in oblique shots (Granumetrics approach [V]). Warn when the camera is tilted more than about 10° from straight down.
6. **Repeatability statistic:** take two photos of the same patch and report the D50 difference.

**Impossible on a phone:** silt and clay sizing (below about 63 µm needs a microscope lens or a lab method such as laser diffraction or a pipette), and shape factors for sieving equivalence.

**FIELD TEST (beach, 5 min)**
- **A. Scale sanity.** Photograph a ruler and a coin together, then drag across the coin.
  - Pass: a 10 mm span on the ruler measures 10 ± 0.3 mm.
- **B. Sand.** Photograph dry beach sand straight down from about 10 cm, with a coin in the frame. Take 3 photos of the same patch.
  - Pass: D50 is in the same Wentworth class as a grain-size comparator card or a hand lens against a mm scale (most beaches give 0.125–1 mm), **and** the three D50 values agree within ±15%.
  - If the tool reports coarse sand or granules for obviously fine sand, touching grains have been merged. That is a FAIL, and it is what upgrades 1–2 address.
- **C. Gravel.** Lay 10 pebbles with known b-axes (measure them with a ruler) on a plain board with a card.
  - Pass: the median measured size is within ±10% of the ruler median, once the b-axis reporting of upgrade 3 is in place.

---

## 3. Summary table

| Tool | Score now | Biggest gap | No. 1 upgrade |
|---|---|---|---|
| Geotech | 6 | Typing orientations; GSI error | Phone plane capture and Compass import; fix GSI |
| Soil | 5 | No colour; no location data | Card-calibrated Munsell from the camera |
| Strength | 5 | Uses the 1978 ISRM method | ISRM 2009 statistics with a published correlation band |
| Slope | 4 | No measured slope; no context | Phone and DEM slope, Monte Carlo PoF, hazard lookups |
| Glacial | 4 | Typing 50 clast axes | Phone clast capture, Benn ternary |
| Drainage (acid rock drainage) | 4 | Lab inputs; misleading name | Rename; seep log with camera pH |
| grain.js | 4 | Touching grains merge | DGS for sand, watershed split, b-axis for gravel |
| Land | 3 | **USLE units wrong (×7.6)** | Fix units; auto-fill K, LS and R |
| Coast | 3 | No tide or wave data; nothing measured | Open-Meteo Marine and tides, phone beach profile |
| Tephra | 3 | Needs isopach areas nobody has | Field thickness log, three-model fit |
| Ground | 3 | Desk-only; no hand-over | Pull RMR, Q and UCS from Geotech and Strength |

## 4. Order of work

1. **Fix what is untrue** (one day): USLE units, GSI from the unadjusted RMR, the ISRM 1978 label, a range for wet ash.
2. **One shared "measure plane / measure tilt" component** taken from compass.js, used by Geotech, Glacial, Slope, Coast and Soil. This is one build that lifts five tools.
3. **One shared "here" context service:** GPS → DEM slope, SoilGrids/SDA, landslide inventory, FEMA, ASCE 7-22, Open-Meteo Marine, USGS HANS. All cached per station, each showing the date it was fetched and its source. A CORS test is needed for each endpoint, with a small proxy only where it fails.
4. **Camera measurements:** Munsell colour with a card, DGS plus watershed for grain size, pH strip reading, JRC profile.
5. **New engineering outputs:** Q-slope, SMR, quantified GSI, Monte Carlo probability of failure, the three-model tephra fit, ISRM 2009 statistics.

**Every item needs a check before it ships:**
- Formulas marked [M] must be checked against the original paper.
- Each API needs a live CORS and availability test from drnorrie.org.
- The field test above must pass.

All items are free to build and run. None needs ads or purchases. The only costs to users are optional cheap physical aids: an 18% grey card and pH strips.
