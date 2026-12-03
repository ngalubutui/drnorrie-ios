# R2: hazards group rebuilt (safety, mercury, heat, cave, karst)

Date: 25 Nov 2026. Working copy `C:\Users\Sephirot\DrNorrieWork\site\`. One commit per tool:
`d71ebd5` safety, `4e9762b` heat, `8e898d5` mercury, `73f2cfc` cave, `a489326` karst. Nothing deployed. No shared file edited
(`sw.js` and `version.json` show as modified in the tree; that is not my change and was not committed by me).

How each tool was checked:
- `node <tool>/check.js` (all pass: heat 16, safety 32, mercury 21, cave 22, karst 23).
- `node --check` on every inline script and every new `.js` file.
- Each "here" engine run in node against live APIs.
- Visual check at 375 px in Chrome through a local `python -m http.server` (stopped afterwards), with position injected. No horizontal scroll on any of the five pages.

All five pages now open on a `#here` card in the radiation design: gradient card, mono labels, large number, SVG gauge or chart, and a verdict word in colour. Each fetch is cached in localStorage with a size cap, so the pages work offline after first use. Third-party lookups use the position rounded to 0.01°. Nothing goes to our server. Results are marked with `NMARK.set`.

---

## 1. Safety (`/safety/`): the false claim is fixed

### What changed
**The untrue text is gone.** "The alarm raises itself" and "this does not need you to be able to act" are removed. The page now says: **"Your contact does. This page sends nothing by itself."** A table lists exactly what is and is not automatic:

| Situation | Automatic? |
|---|---|
| Countdown, sound and vibration, page open and screen on | yes |
| Phone locked or browser closed | no |
| Reminder in your own calendar | yes |
| Reminder in your contact's calendar | yes |
| Telling the contact you are overdue | no: needs SEND and signal |
| Server notice | "not available yet" until wired in |
| Store apps | the build note |

The overdue card reads "OVERDUE · NOTHING HAS BEEN SENT".

**Behaviour now built in the browser:**
- **Back-by time** is a date-time field. Shortcuts: +2 h, +4 h, +6 h, and "before dark" (sunset − 30 min).
- **The plan message** states the back-by time as clock time with zone and UTC, for example "BACK BY: 14:35 PST, Tue 24 Nov 2026 (22:35 UTC 24 Nov)". It gives an explicit act-by time (grace of 15, 30 or 60 min) and emergency numbers by region. It says the contact is the alarm.
- **Calendar files (.ics, RFC 5545).** These are the one real browser path to an alert with the app closed:
  - "Back-by reminder in my calendar": rings at −15 min and at the back-by time.
  - "Calendar reminder for my contact": rings at the act-by time.
  - Delivered through the share sheet, or as a download.
- **While the page is open:**
  - Screen Wake Lock (opt-in) so the alarm can sound.
  - WebAudio beeps at −15 min and when overdue, unlocked on START.
  - Vibration, and a Notification if permitted.
- **Contact messages:**
  - "Text contact I'm OK", and "Text contact the new back-by time" after +30 min.
  - "Tell contact I'm back" on END.
  - Call 911 and 112 buttons.
- **Movement** now counts only when larger than 2× the GPS accuracy (minimum 15 m), so GPS jitter no longer resets "no movement for 45 min".
- **HERE, NOW card "BEFORE YOU GO":**
  - Daylight arc with daylight left and a suggested back-by time.
  - Sunset and civil dusk (NOAA algorithm).
  - Next 12 h from Open-Meteo: temperature, rain, gusts, and thunderstorm or snow codes.
  - US NWS active alerts. Outside the US it says to use the national service.
- **Prefill from the cave page:** `?where=&back=&note=`.

**Server proposal: `site/_server/checkin.py`.** Python standard library, not deployed.
- It pushes a web-push notice to the traveller's own phone at the back-by time and again at the act-by time, reusing `norrie_api.push_one`.
- It holds no position. It stores only the install id, the due time and the grace period.
- The page probes `GET /api/checkin` and offers it only when it answers.
- A message to the contact (a true dead-man switch) is deliberately left out. It needs a founder decision: contact data held on our server, and SMS cost.

### Sources
- NOAA GML solar calculator algorithm (Meeus 1998, chapters 25 and 28).
- Open-Meteo forecast.
- api.weather.gov alerts.
- RFC 5545.

### Checks (`safety/check.js`)
| Check | Reference | Result |
|---|---|---|
| True longitude, apparent longitude, declination | Meeus Ex. 25.a: 199.90988, 199.90895, −7.78507° | 199.90987, 199.90894, −7.78507° |
| Equation of time | Meeus Ex. 28.b: 13.71 min | 13.711 min |
| Sunset vs a second algorithm, 4 cities × 3 dates | — | ≤ 1.2 min, except Reykjavík at the equinox at 2.1 min (the second method's single noon declination; tolerance 2.5 min there) |
| Sunset vs Open-Meteo, 4 cities, 25 Nov 2026 | — | ≤ 0.75 min |
| Polar day and night | — | detected |
| Day length at the equator at the equinox | 727 min | 727 min |
| ICS: CRLF, ≤ 75 octets per line, escapes, UTC DTSTART, triggers −PT15M and PT0S, unfolding round trip | RFC 5545 | all pass |
| Plan text gives zone time and act-by time | — | pass |

### Unverified
- Whether iOS Safari and Android Chrome open the .ics from the share sheet or download straight into the calendar on every OS version. Field test below.
- Wake Lock behaviour in iOS Low Power Mode.

### Shared-file changes needed
- None for the browser behaviour.
- For the server notice: wire `checkin.handle` and `checkin.loop` into `norrie_api.py`, with `subscriptions_for(iid)` from the existing push table.
- Store apps: add `@capacitor/local-notifications` at the back-by time.

### Founder 5-minute field test
1. Open `/safety/` outdoors with location allowed.
   - **PASS:** within 5 s, daylight left, sunset time, the 12 h forecast and warnings appear (US: "none active" or an alert list).
2. Set yourself as the contact, back-by **now + 4 min**, and press "Send plan by SMS".
   - **PASS:** the SMS reads "BACK BY: hh:mm PST, <date>" and gives the act-by time 30 min later.
3. Press "Back-by reminder in my calendar" and add it. Press START, then lock the phone.
   - **PASS:** the calendar reminder rings at back-by − 15 min (move it to 3 min for the test if needed) with the browser closed.
4. Unlock and reopen the page.
   - **PASS:** the "OVERDUE · NOTHING HAS BEEN SENT" card shows, and nothing was sent to anyone.
   - **FAIL:** any wording that says the alarm raised itself, or any message sent without a tap.

---

## 2. Heat (`/heat/`)

### What changed
**New "HEAT STRESS, NOW" card** (the geothermal calculators remain below, unchanged and still correct):
- **WBGT estimate:** Liljegren et al. 2008, ported line by line from the author's own C code (Argonne `wbgt.c` v1.1, open-source licence, acknowledgement kept) into `heat/wbgt.js`.
  - Inputs are Open-Meteo hourly temperature, humidity, 10 m wind, shortwave radiation, pressure and cloud cover.
  - The sun is centred on the half hour, because Open-Meteo radiation is a preceding-hour mean.
  - 10 m wind is converted to 2 m with the EPA stability-class exponent.
- **The label always says forecast:** "°C WBGT IN SUN · FORECAST ESTIMATE", or "SUN DOWN".
- **Gauge zones** come from NIOSH 2016:
  - RAL = 59.9 − 14.1·log M (unacclimatised).
  - REL = 56.7 − 11.5·log M (acclimatised).
  - Workloads: light 180 W, moderate 300 W, heavy 415 W, very heavy 520 W.
  - Acclimatised toggle; the default is not acclimatised.
- **Verdict:** "WORK n MIN, REST m MIN EACH HOUR". It comes from the largest work fraction that keeps the time-weighted metabolic rate under the limit.
- **Water guidance:** about 240 mL every 15–20 min, not more than about 1.4 L/h.
- **Detail panels:** air, sun (with the globe temperature and the WBGT in full shade), and wind.
- **24 h strip** coloured by zone, with the peak and the hours below the alert limit.
- **Guided thermometer check:** 3 shaded readings. It gives the mean difference between measured and forecast air with a 95 % interval, and recomputes WBGT with your reading. The page states the phone has no air thermometer.
- **Heat-illness actions table.**
- **Thermal ground within 25 km** from OpenStreetMap (hot_spring, geyser, fumarole, volcanic_vent), with crust advice. The H₂S and CO₂ table gives numbers:
  - H₂S: NIOSH ceiling 10 ppm; IDLH 100 ppm, with olfactory fatigue.
  - CO₂: REL 5,000 ppm; IDLH 40,000 ppm.
- **IHFC heat-flow database:** linked by DOI. **`site/_server/heatflow.py`** is a proposal that serves the GHFDB in 1° cells (privacy rule).
- **Bug avoided:** the page already had an id `hGo` (the Horner button). The new card uses `wGo`, `wLa` and `wLo`.

### Sources
- Liljegren et al. 2008, J. Occup. Environ. Hyg. 5:645.
- NIOSH Criteria 2016-106.
- Open-Meteo.
- OpenStreetMap (ODbL).
- NIOSH Pocket Guide.
- IHFC GHFDB 2024 (doi:10.5880/fidgeo.2024.014).

### Checks (`heat/check.js`)
| Check | Reference | Result |
|---|---|---|
| Psychrometric wet bulb, 20 °C, 50 % | Stull 2011: 13.7 °C | 13.63 °C |
| Buck esat at 0 °C and 25 °C | — | pass |
| Solar declination, June solstice 2026 | 23.44° | 23.435° |
| Highest sun, Los Angeles | 79.39° | pass |
| **Independent implementation:** HeatStress R package test set (Salamanca 2003, 59 days), same settings reproduced | — | WBGT mean difference −0.012 °C, max 0.034 °C; Tg max 0.015 °C; Tnwb max 0.051 °C |
| NIOSH REL(300 W) | 28.2 °C | 28.2 °C |
| NIOSH RAL(300 W) | 25.0 °C | 25.0 °C |
| NIOSH REL(115 W) | 33.0 °C | 33.0 °C |
| Work-fraction limits | — | pass |
| Rybach heat production, default granite | 2.48 µW/m³ | 2.48 µW/m³ |
| Fourier heat flow | 84 mW/m² | 84 mW/m² |

### Unverified
- How far the forecast WBGT is from a field WGBT meter. The thermometer check measures the air part; a WBGT meter would settle the whole value.
- Overpass (OpenStreetMap) answers browsers with CORS `*`. From scripts it returned 200, 502 (capacity) or 406. It worked in Chrome during the test. The page falls back to a saved copy, or says "MAP NOT REACHED".

### Shared-file changes needed
- None.
- Optional: deploy `_server/heatflow.py`, then I add the nearest-measured-values panel.

### Founder 5-minute field test
1. Open `/heat/` outdoors at midday.
   - **PASS:** within 5 s it shows WBGT, the "FORECAST ESTIMATE" label, a verdict with work/rest minutes or "below alert limit", and the next-24 h strip.
2. Tap "Heavy", then "Acclimatised".
   - **PASS:** the verdict and zones change.
3. Hang any thermometer in shade for 3 min and enter the reading, 3 times.
   - **PASS:** the mean difference is within ±3 °C.
4. Geothermal tab "Heat the rock makes", defaults.
   - **PASS:** 2.48 µW/m³.

---

## 3. Mercury (`/mercury/`)

### What changed
- **"MERCURY ON RECORD NEAR YOU" card:**
  - Data: the USGS MRDS WFS (public domain; CORS confirmed), filtered to records whose commodity list includes HG, within 25 km.
  - SVG radar: you at the centre, area-true rings at 5, 10 and 25 km. Red = Hg first-listed; a larger dot = producer.
  - List of records with distance, direction and a link to each MRDS record.
  - Honest empty state: MRDS is patchy outside the US.
  - The server cannot combine a bbox with a filter (tested), so the page fetches the bbox and filters on the phone. That is about 1 KB per record; New Almaden returned 241 records in 1.1 s.
- **Geologist card:**
  - Cinnabar recognition: scarlet streak, H 2–2.5, SG about 8.1, typical settings.
  - Never heat it or dry-cut it. Bag it.
  - Furnace and retort sites; calcines; warm closed workings.
- **Vapour in numbers:** ACGIH 0.025, NIOSH 0.05, OSHA ceiling 0.1, IDLH 10 mg/m³.
  - A temperature-driven calculator of saturated mercury vapour uses the Huber–Laesecke–Friend 2006 correlation.
  - Example: 25 °C gives 21.1 mg/m³, which is 846× the ACGIH TLV.
- **Fish-advisory links:** EPA, California OEHHA, FDA. Links only.
- **Calculator fixes (audit defects):**
  - The price starts blank, with a note to enter the local price.
  - **Retort cost is an input.** It replaces the hidden 30.
  - **Model corrected.** A retort only catches what is burned off the amalgam (default 1.3 g Hg per g Au, editable). In whole-ore amalgamation the rest goes to tailings and is shown separately. The old page overstated the savings by about 10× for whole ore.
  - Payback = retort cost ÷ daily saving.

### Sources
- USGS MRDS.
- NISTIR 6643 (Huber, Laesecke & Friend 2006).
- ACGIH, NIOSH and OSHA limits.
- UNEP 2012 ASGM practical guide, and Telmer & Veiga 2009 (the 1.3 ratio and the 95 % retort recovery).

### Checks (`mercury/check.js`)
| Check | Reference | Result |
|---|---|---|
| Vapour pressure at 20 °C and 25 °C | NISTIR 6643 Table 4: 0.1712619 and 0.2613271 Pa | match |
| Saturated concentration at 0, 20 and 25 °C | 2.3837, 14.094 and 21.146 mg/m³ | match to 4 figures |
| Retort arithmetic | worked by hand | exact |
| No price entered | — | no money figure invented |
| MRDS parser on a real response fragment | — | pass |
| Haversine, 1° of latitude | 111.195 km | pass |

### Unverified
- The 1.3 g/g "burned" default and the 95 % retort figure are as quoted from UNEP and Telmer & Veiga. I did not re-read those PDFs in this session. Both are editable inputs.

### Shared-file changes needed
- The audit's suggestion: add MRDS Hg records to the offline hazard index in `guard.js` (the lead's work).

### Founder 5-minute field test
1. Open `/mercury/` and press "Check a place" with 37.18, −121.82 (New Almaden).
   - **PASS:** within 5 s it shows "69" (as of 25 Nov) sites within 25 km, the nearest about 0.8 km SW, the radar dots, and MRDS links that open.
2. At your own position:
   - **PASS:** a number, or "NONE ON RECORD WITHIN 25 KM" with the MRDS coverage caveat.
3. In the calculator choose "15 whole ore", price 100, retort 50.
   - **PASS:** about 411 g/month to tailings, 37 g/month saved, payback about 411 days. Changing the retort cost changes the payback.

---

## 4. Cave (`/cave/`)

### What changed
- **"BEFORE YOU GO UNDERGROUND" card:**
  - **Rain over the catchment:** Open-Meteo hourly at **9 points** (the centre plus 8 about 11 km out); the wettest one counts.
    - Last 24 h plus next 12 h, as a bar strip and a total in mm.
    - Verdict from the AMS intensity classes (heavy > 7.6 mm/h) plus 10 mm and 25 mm totals, labelled as the page's own thresholds.
    - Wording: "Flood-prone caves can fill hours after the rain stops". It never says dry or safe. The dry case says "This is not a statement that the cave is dry".
  - US NWS alerts, with flood, rain and storm highlighted.
  - OSM cave entrances within 10 km.
- **Declination filled in automatically** from **WMM2025** in `cave/wmm.js`: on-device coefficients, no network, today's date. It shows where the value came from, and typing your own value overrides it.
- **Callout card:** cave, out-by time and callout delay give an absolute callout time, and link to Safety Check-In pre-filled.
- **Foul-air card:** a CO₂ table from 0.04 % to 6 %+, with NIOSH 0.5 % and IDLH 4 %. Symptoms first, turn back at once, the flame test is unreliable, O₂ < 19.5 % (OSHA).
- **Radon card:** dose E = C·t·F·5.56×10⁻⁶·k, using ICRP 137 coefficients of 3 or 6 mSv per mJ·h·m⁻³. It shows the trip dose, hours to 1 mSv, and the UNSCEAR 2.4 mSv/yr comparison.
- **Two-way phone clinometer:** DeviceOrientation β, 3-second averaged readings with beeps, forward and end-for-end reversed.
  - Angle = (f − r)/2. The phone's own offset is cancelled.
  - 95 % interval from the pooled scatter with Student t.
  - Pass marks for BCRA grade 5 (±1°) and grade 3 (±2.5°).
  - The page warns not to use the phone compass for bearings.
- **Survex `.svx` export** with true bearings and the declination stated in a comment.
- **Import** reads `.svx`, CSV or space- and tab-separated data lines.

### Sources
- NOAA/BGS WMM2025 (coefficients and official test values).
- ICRP 137 (2017), ICRP 65 PAEC constant, UNSCEAR 2008.
- AMS glossary.
- Open-Meteo, NWS, OpenStreetMap.
- NIOSH Pocket Guide; WASG and NSS foul-air notes.
- BCRA survey grades.

### Checks (`cave/check.js`)
| Check | Reference | Result |
|---|---|---|
| **WMM2025, all 100 official NOAA test values** | — | max |ΔD| = max |ΔI| = 0.005° (NOAA prints 2 decimals); max |ΔX,Y,Z,F| = 0.0007 nT |
| Radon: 300 Bq/m³, 2000 h, F 0.4, k 3 | 4.00 mSv | 4.00 mSv |
| Student t table | — | pass |
| Two-way clinometer, synthetic data | analytic: 12.0°, offset 0.8°, CI 0.1133° | exact |
| Square loop 4 × 30 m on 000/090/180/271 (read from the page's own code) | 0.5236 m (audit F-Cave 0.5–0.6) | 0.5236 m |
| Bowditch closes to 0 | — | pass |
| Declination leaves the misclosure unchanged | — | pass |
| Survex round trip, 360° wrap | — | pass |
| Rain classes | — | pass |
| Never "safe", "dry" or "clear" | — | pass |

### Unverified
- The ICRP 137 value of "6 for tourist caves": from my reading of ICRP 137; I did not open the publication this session.
- Achievable clinometer precision on real phones: the field test decides.
- Overpass availability (see Heat).

### Shared-file changes needed
- None.

### Founder 5-minute field test
1. Open `/cave/` at a cave entrance or anywhere.
   - **PASS:** within 5 s it shows mm of rain (24 h + 12 h), a verdict, declination such as "4.8° W" at Mammoth Cave, and the survey's declination box filled with "auto: WMM2025".
   - **PASS:** the declination is within 0.5° of NOAA's online calculator for the spot.
2. Loop tab, 4 shots of 30.00 m on 000/090/180/271.
   - **PASS:** misclosure 0.52 m.
3. Clinometer on a book propped at an angle: Forward, Reversed, ×3.
   - **PASS:** the angle agrees with a protractor or a second phone within the shown interval, and the interval is ≤ 1°.

---

## 5. Karst (`/karst/`)

### What changed
- **Stale-unit defect fixed.** The page no longer uses `sense.js`'s 30-day cached unit. It reads Macrostrat for **the current position** (0.01° cell), caches per cell, follows `watchPosition`, and re-reads when you move to a new cell, about 1 km.
- **Retry defect fixed.** It keeps asking for position (watch, not run once), so the map row updates as soon as the first fix arrives.
- **Classification** reads lithology and name first, then the description.
  - It distinguishes soluble rock, **cover over soluble rock** (the cover-collapse setting; Orlando gives "COVER OVER SOLUBLE ROCK"), cover with unknown bedrock (Los Angeles alluvium), and non-soluble (London).
  - It pre-selects the rock in the solubility tool.
- **"KARST HERE" card:**
  - OSM sinkholes and cave entrances within 10 km, with the nearest of each.
  - Rain over the last 48 h and the next 24 h (Open-Meteo), with "collapses cluster after heavy rain" (50 mm is labelled as the page's own threshold).
  - Links to the USGS karst map (Weary & Doctor 2014), NASA OPERA DISP, EGMS, and the Florida Geological Survey.
- **Solubility wording fixed.**
  - "In pure water" is stated.
  - Gypsum is about 160× limestone in pure water, and roughly 10–20× in CO₂-charged groundwater.
  - A computed row: calcite in water with 1 % CO₂ is about 160 mg/L, from Plummer & Busenberg constants with Davies activities.
- **Sounding rebuilt:**
  - It waits for a **strike onset**: short-term RMS > 8× the measured background and > 0.02. It captures from 50 ms before the onset to 1 s after.
  - Late taps are no longer missed. Clipped strikes are rejected.
  - Capture uses AudioWorklet, with ScriptProcessor as a fallback.
  - Beeps sound at ready and when a strike is kept, and a vibration on each kept tap.
  - Three or more taps per set, then **Welch's t test** on pitch and ring time. The verdict is reached at 95 % confidence and is never called a void.

### Sources
- Macrostrat (CC BY 4.0), OpenStreetMap, Open-Meteo.
- USGS OFR 2014-1156, NASA OPERA, EGMS, FGS.
- Plummer & Busenberg 1982; Langmuir 1997.
- Welch 1947.

### Checks (`karst/check.js`; it reads the page's own inline functions out of `index.html`)
| Check | Reference | Result |
|---|---|---|
| Ravel setback | 13.343 m spread, 15.34 m setback | match |
| Drawdown | +58.84 kPa (+71 %) | match |
| Accelerating crack | quadratic a = 0.005 recovered | flagged |
| Steady crack | — | not flagged |
| Decay to −30 dB | exact 3.4539τ = 0.1727 s | 0.1719 s |
| Dominant frequency | 440 Hz | 440 Hz |
| Onset detection | — | at the exact sample; none in noise |
| Welch t, worked by hand | t 3.674, df 4.00, t crit 2.776 | match |
| Calcite at atmospheric CO₂ | about 50 mg/L as CaCO₃ (Langmuir) | 47.8 mg/L |
| Gypsum ÷ calcite in 1 % CO₂ water | 10–20× | 14.9× |
| Map classification | — | pass |

### Unverified
- iOS may still apply automatic gain despite `autoGainControl:false`. The control-versus-suspect comparison tolerates this; absolute levels are not used.
- OSM sinkhole coverage is sparse (0 mapped within 10 km of central Orlando).

### Shared-file changes needed
- `sense.js` `loadCtx()` should check `CTX.cell` against the current fix: the audit's R5, which also affects other pages. Karst no longer depends on it.

### Founder 5-minute field test
1. Open `/karst/`.
   - **PASS:** within 10 s of the first fix the map row names the unit at your coordinates (the 0.01° cell is shown), with no reload.
   - **PASS:** walk or drive more than 1 km and the cell changes.
2. Sounding: press "LISTEN · control taps" and wait for the beep. Tap a concrete floor 3 times, deliberately late.
   - **PASS:** 3 taps are caught, each with a high beep.
3. "LISTEN · suspect taps" on a hollow wooden step, 3 times.
   - **PASS:** the verdict reads lower and/or longer than the control at 95 % in 3 of 3 sessions.
   - **FAIL:** any wording that calls it a void.

---

## Cross-cutting notes for the lead
- **Overpass (OpenStreetMap)** is used for thermal springs, cave entrances and sinkholes. It has CORS `*`.
  - It answered in Chrome.
  - Scripted clients got 406 or 502 at times.
  - The `overpass.kumi.systems` fallback did not answer from here.
  - If it proves unreliable on phones, a small `_server` cache of these three OSM tags at 1° cells would fix it. No proposal is written yet.
- **The service worker** serves cached pages (cache first, ignoring the query string). After deploy, clients get the new pages on the second load unless `sw.js`'s version is bumped (the lead's file).
