# R3b: Map, Terrain, Today, Team, Journal, Samples, rebuilt

25 Nov 2026. Working copy `C:\Users\Sephirot\DrNorrieWork\site\` (git). One commit per tool:

| Tool | Commit | Check | Result (live sources on) |
|---|---|---|---|
| map | b1644d9 | `node site/map/check.js` | 21 of 21 |
| today | f72dcce | `node site/today/check.js` | 20 of 20 |
| journal | 19117d8 | `node site/journal/check.js` | 13 of 13 |
| terrain | 19d6f1d | `node site/terrain/check.js` | 7 of 7 |
| team | 03a5929 | `node site/team/check.js` | 11 of 11 |
| samples | d2171b1 | `node site/samples/check.js` | 13 of 13 (QR read-back needs Python with opencv) |

What was run:
- Every inline script in the six pages passed `node --check`. So did every new `.js` file.
- Each page was opened in Chrome from `python -m http.server` on 127.0.0.1:8731, with seeded test data. The server was then stopped and the test origin's storage cleared.
- Nothing was deployed. No ssh, no API keys, and no shared file was edited.

Every new data source was called from the browser origin and returns `Access-Control-Allow-Origin: *`:
- Macrostrat vector and raster tiles, and its point API
- Open-Meteo
- USGS FDSN event query
- NOAA CO-OPS data getter and station list

No server module was needed.

New files are all inside my tool folders:
- `map/geo.js`, `map/check.js`
- `today/brief.js`, `today/tides.js`, `today/check.js`
- `journal/journal.js`, `journal/check.js`
- `terrain/trace.js`, `terrain/check.js`
- `team/core.js`, `team/check.js`
- `samples/codes.js`, `samples/check.js`

---

## 1. MAP

**What changed**
- **The geology is now the real map, not a tint.**
  - From z9 up, the page decodes Macrostrat's free vector tiles (`tiles.macrostrat.org/carto/{z}/{x}/{y}.mvt`, CC-BY 4.0).
  - Every unit polygon is drawn in the source map's own colour, with contacts as thin dark lines.
  - Faults are red lines: solid where located, dashed where approximate, dotted where concealed.
  - Below z9, the Macrostrat raster tiles give the overview.
  - A "Geology strength" slider runs from 15 to 95 %.
- **Tap to identify, offline once stored.** The tap is answered from the same tile, which is cached in IndexedDB (`norrie-geo`, capped at 900 tiles, oldest dropped first). It shows:
  - unit name
  - interval and numeric age, "x–y million years ago" or "… to the present"
  - lithology, taken from the lith fields when `lith` is blank
  - full description
  - source map citation and link (authors, year, title, series)
  - nearest mapped fault, with distance and compass direction
  - the tapped polygon outlined in gold
- **Answer on opening.** An "UNDER YOU" card floats on the map: unit, age, rock, nearest fault and source. On first use the map centres on you. Until a position arrives, the card shows the unit under the map centre.
- **Legend.** It lists the units actually on screen, largest first.
- **Tile policy fixed** (audit defect 2):
  - USGS topo (public domain) saves in full.
  - OSM and OpenTopoMap save at most 400 tiles, no deeper than z16, two at a time (OSMF tile policy).
  - Esri imagery is not bulk-saved.
  - The geological map is always saved with the area.
  - The reason is shown on screen.
- **Strike and dip layer.** It now also shows Field notebook stations that carry a strike and dip, not just compass planes.
- **Marking a tapped point** records that point with an honest accuracy of about 6 screen pixels of ground. Before, it was saved with the GPS fix's accuracy and MGRS.
- **Privacy.** The old point lookup sent coordinates at 4 decimals (about 11 m). Tile requests reveal only a tile of about 2 km at z14.

**Sources:** Macrostrat carto tiles (CC-BY 4.0); the source maps named per unit; Mapbox Vector Tile spec 2.1.

**Checks (`map/check.js`):**
- MVT spec examples: zigzag table, the spec polygon and linestring.
- Point-in-polygon with a hole.
- Slippy-map tile maths.
- Ground metres per tile unit at the equator and at 60°.
- Fault distance and bearing.
- The guaranteed fault-search radius.
- Unit description and surficial flag.
- **Live:** the z14 polygon under downtown Los Angeles has the same name and `map_id` (2665032, "Alluvial-fan deposits") as Macrostrat's own point API.

**Limits stated in the app:**
- Boundaries are only as good as the source map: 0.5 mm of line is 50 m of ground on a 1:100 000 map and 12 m on 1:24 000.
- The fault search is guaranteed complete only to the stated radius, usually about 6 km at 34° N.
- "No mapped fault within X km" means only that.

**Unverified:**
- Macrostrat does not publish a numeric scale per polygon, so the app gives the general rule rather than the exact figure for each unit.
- The vector-tile line layer held only faults in the tiles I sampled. If Macrostrat adds other line types, they are drawn as thin dark lines.

**Field test M (5 min):**
1. Open Map outdoors with location on.
   - Pass: within about 10 s the top-left card says UNDER YOU with a unit name and age.
   - Pass: the map shows coloured polygons with visible boundaries. A single wash fails.
2. Tap a different-coloured polygon.
   - Pass: the card changes, that polygon is outlined in gold, and Info shows the source map title.
3. Compare with rockd.org or macrostrat.org/map at the same spot.
   - Pass: same unit name.
4. Go to Offline and press Save, then turn on airplane mode, reload and tap a unit.
   - Pass: the unit still identifies, and the card says "from the copy on this phone".

## 2. TODAY

**What changed**
- **"HERE, NOW" card at the top**, in the style of the radiation `#here` card.
  - **Geology under your feet** (Macrostrat): unit, age, rock and nearest fault. Surficial cover is flagged.
  - **Daylight dial (SVG).** It shows sunrise to sunset with the sun's position, hour ticks and the sun's elevation. The large number is daylight left, civil twilight left, or time until sunrise.
  - **Air**, from Open-Meteo: temperature in °C and °F, condition, feels-like, wind and gusts, humidity.
  - **Heat & sun:**
    - NWS heat index with the NWS caution bands, when at or above 80 °F;
    - otherwise NWS wind chill, when it applies;
    - otherwise the UV index with its WHO category;
    - plus today's minimum and maximum.
  - **Earthquakes:** USGS events of M1.5+ within 100 km over 7 days, with the largest one's magnitude, distance, direction, age and depth.
  - **Radiation expected:** `NRAD.here()` from rad.js, which guard.js already loads. It shows the range and "from maps, not measured".
  - **Tide:**
    - the nearest NOAA CO-OPS prediction station, from a bundled list of 3,502 stations (`today/tides.js`, 158 KB, loaded only by this page);
    - if one is within 60 km, the next high and low with heights above MLLW;
    - otherwise it says how far the nearest station is, and that NOAA covers US waters only.
  - **One verdict line.** It names the worst of:
    - a thunderstorm forecast in the next 12 h;
    - not enough light for the walk back (straight-line distance to your nearest anchor by Naismith's rule, against civil dusk);
    - heat at or above "extreme caution";
    - standing inside a recorded radioactive site;
    - an M4.5+ within 60 km this week;
    - under an hour of light;
    - UV of 8 or more.

    If nothing is flagged, it lists what was checked and says "not a promise about the ground". It never says "safe".
  - **Sources line** naming every source.
  - **Offline:** each source's last answer is kept in localStorage (`norrie.today.v1`, capped at 60 KB) and shown with "as of … ago". The light is computed on the phone and needs no signal.
- **Footer** fixed from "twenty-four" to "all 54 instruments".
- **New "Before you call it a day" checklist:**
  - anchor set
  - stations marked today
  - backed up off the phone, with the number of marks since the last backup
  - samples logged today
- **Privacy:** 0.01° to Open-Meteo and USGS, a station ID to NOAA, tiles to Macrostrat.

**Sources:**
- Open-Meteo (CC-BY 4.0)
- USGS ComCat FDSN
- NOAA CO-OPS
- Macrostrat
- rad.js sources: USGS NURE and UNSCEAR 2000
- NOAA GML solar position algorithm
- NWS heat index (Rothfusz with NWS adjustments) and wind chill (2001)
- WHO UV index
- Naismith's rule

**Checks (`today/check.js`):**
- **NWS heat-index chart:**
  - 90 °F at 70 % gives 105.9 (chart 106);
  - 100 °F at 40 % gives 109.3 (chart 109);
  - 96 °F at 65 % gives 121.0 (chart 121);
  - 80 °F at 40 % gives 79.6 (chart 80).
- **NWS wind-chill chart:** 0 °F / 15 mph gives −19.4 (chart −19); 30 °F / 10 mph gives 21.3 (chart 21); −10 °F / 30 mph gives −39.4 (chart −39).
- WHO UV bands.
- Haversine distance.
- Naismith's rule.
- Noon sun at the equinox.
- Polar night at Tromsø.
- **Live:** sunrise and sunset against Open-Meteo's independent computation:
  - within 1 min at Los Angeles, Quito and Sydney;
  - 2–3 min at Anchorage and Reykjavik (tolerance 5 min above 60°, where NOAA's own stated accuracy degrades).

**Unverified:**
- Tide times use NOAA's station-local time (`lst_ldt`), shown as phone-local. This is correct when the phone is in the station's time zone, which a station within 60 km normally is.
- The verdict thresholds (M4.5 within 60 km, UV 8 or more, 30 min of spare light) are my choices. They are not from a standard.

**Field test TO (5 min):**
1. Open Today outdoors.
   - Pass: within 10 s the card shows a unit name, a daylight number, temperature, an earthquake count, a radiation figure in µSv/h, and a tide line or an "inland" line.
2. Compare sunset with timeanddate.com for your town. Pass: within 2 min.
3. Compare temperature with the phone's weather app. Pass: within 3 °C.
4. Compare the earthquake count with earthquake.usgs.gov (map, past 7 days, 100 km). Pass: same largest event.
5. At the coast, compare the next high tide with tidesandcurrents.noaa.gov for the named station. Pass: same time.

## 3. JOURNAL

**What changed**
- **New "YOUR RECORDS, NOW" card**, the page's answer on opening:
  - a ring with the total marks and the percentage backed up;
  - the NKEEP verdict word (NOT SAFE, AT RISK, ONE COPY ONLY, BACK IT UP AGAIN, or KEPT, AND BACKED UP);
  - **On this phone only:** marks made since the last backup;
  - **Browser storage:** persistent or not, with records size and usage against quota;
  - **Last backup:** age and date.
- **Automatic backup reminder.** An orange banner appears at the top whenever a backup is due. The rule is in `journal.js` and tested:
  - never backed up, with at least one record;
  - 10 or more marks since the last backup;
  - any mark since a backup that is more than 24 h old.
- **Back up everything now.** One tap writes the full NKEEP backup file through the share sheet (AirDrop, Files, Drive, email) or to Downloads, and records the backup time.
- **Ask the browser to keep it.** Calls `navigator.storage.persist()` and shows the browser's answer. If refused, it explains that a page cannot force this, and that adding the app to the home screen is what grants it on iPhone and Android.
- **The risk is stated plainly:**
  - iPhone clears site data after 7 days without a visit unless the app is on the home screen;
  - the backup file is the only protection against a lost phone;
  - restore merges and never overwrites.
- **Duplicate mark IDs.**
  - mark.js numbers a new mark from the list length, so after a delete an ID can repeat. keep.js restores merge on `id`, so one of the pair would be lost on restore.
  - The card detects duplicate IDs and offers "Rename the newer ones" (the older keeps its ID).
- **Wording fixed** (audit gap 3): "The position, time and grid reference were never typed … Notes you add are your own words."
- **KML (Google Earth) export added**, OGC KML 2.2, lon,lat order, escaped.
- **Search box added**, by word, ID, unit or date.

**Sources:** W3C Storage Standard (`persist`, `persisted`, `estimate`); OGC KML 2.2.

**Checks (`journal/check.js`):**
- KML coordinate order, escaping, well-formedness and time stamp;
- each case of the reminder rule;
- duplicate detection and repair.

**Unverified:**
- How iOS answers `persist()` for a home-screen PWA was not tested on a device in this session. The app shows whatever the browser returns.

**Field test J (5 min):**
1. Open Journal on the phone. Pass: the card shows a verdict word and the "never" or last-backup date. If marks exist and none were backed up, the orange banner shows.
2. Tap "Back up everything now" and save to Files. Pass: the banner disappears, "Last backup" says "just now", and "On this phone only" is 0.
3. Mark a spot on any page, return to the Journal, and wait 24 h, or mark 10 spots. Pass: the banner returns.
4. Export KML and open it in Google Earth. Pass: the points sit where they were taken.

## 4. TERRAIN

**What changed**
- **Loads where you stand on opening.** There is no "press load" any more. The view starts at 5 km around you.
- **New "THE GROUND UNDER YOU" card:**
  - height above sea level from the model, as a large number;
  - a slope gauge (SVG) and a verdict word (FLAT, GENTLE, STEEP, NEAR THE ANGLE OF REPOSE, VERY STEEP);
  - slope and aspect here (Horn 3 × 3);
  - relief in view;
  - high and low points, with distance, direction and height above or below you;
  - the geology here (Macrostrat);
  - the number of predicted bed traces.
- **New imagery options:** "geological map (Macrostrat)" and "geology over satellite" (55 % blend). Both are saved by the offline tab.
- **Predicted bed traces** (audit upgrade 1).
  - Each compass plane is extended to where it meets the ground, within 1.5 km, and drawn as dashed gold lines on the 3D view.
  - This is the rule of V's done numerically: the zero line of plane height minus ground height, found by marching squares.
  - The legend states it is a guide, not a map.
- **Defect fixed:**
  - The "Take it offline" tab stored tiles in Cache Storage (`norrie-terrain`), but nothing ever read them back. The service worker ignores cross-origin requests, so a downloaded area did not work offline.
  - `loadImage` now reads that cache first.
- **SRTM accuracy stated:** ±16 m (90 %).

**Sources:** AWS Terrarium tiles (SRTM, NED/3DEP and others); Macrostrat; Esri; USGS; the rule of V's (Ragan, *Structural Geology: An Introduction to Geometrical Techniques*; Lisle, *Geological Structures and Maps*); Horn (1981) slope.

**Checks (`terrain/check.js`):**
- plane height down-dip (100 tan 30° = 57.735 m);
- flat ground gives the strike line;
- a horizontal bed follows the contour;
- a 45° bed on a 0.1 slope gives the trace x = −0.1y;
- in a V-shaped valley the trace lies at N = 0 on the floor and N = −109.9 m on the wall, so the V points down-dip;
- no ground data gives no trace.
- In the browser, a WebGL readback confirmed the mesh draws the geology-over-satellite texture. The screenshot tool does not capture WebGL.

**Unverified:**
- Traces assume a planar, unfolded, unfaulted bed through the measured point at the model's height. On 30 m data the trace is good to about one cell where the slope is gentle relative to the dip, and worse where the two are similar. This is stated as "a guide for where to look".

**Field test T (5 min):**
1. Open Terrain outdoors. Pass: the ground card fills by itself, and the height is within 20 m of a topographic map for your spot.
2. Record a plane in Compass on a dipping road cut or bed, then reopen Terrain. Pass: a dashed gold line runs across the hillside through your station, and its shape bends up valleys in the down-dip direction.
3. On the Offline tab, download, switch to airplane mode, and load again. Pass: the 3D view appears.

## 5. TEAM

**What changed**
- **Duplicate-bed bug fixed** (audit defect 1).
  - Every record's key is now device | kind | cyrb53 hash of its canonical JSON. Pulling or importing twice adds nothing.
  - Old stores are re-keyed on first open and their duplicates folded; the page says how many.
  - Bundles from old versions are re-keyed on import.
- **Records gathered automatically when the page opens:**
  - journal marks and compass planes and lines (missed before, audit defect 2);
  - Field stations, samples, section beds, notebook, and structure and radiation logs.
- **Photos are left out of bundles by default** (audit defect 3). A tick box includes them. The page reports how many photos were left out and the bundle size. Pasted bundles never include photos.
- **New "THE CREW, NOW" card:**
  - an SVG radar with you at the centre and each teammate's last position on rings at 100 m, 1 km, 10 km and 100 km;
  - a verdict word naming the longest-quiet teammate and for how long;
  - tiles: records held (yours and the crew's), your records not yet exported, last merge.
- **Export** goes through the share sheet, so AirDrop works.
- All `alert()` boxes were replaced with inline messages.
- **Limits stated on the page:** "not live tracking"; edits arrive as a second record; collision odds.

**Sources:** Shapiro et al. 2011 (CRDT grow-only set); cyrb53 (bryc, public domain).

**Checks (`team/check.js`):**
- canonical JSON is independent of key order;
- pulling twice gives 5 records, then 0;
- planes and marks are pulled;
- photos are stripped (762-character bundle) and kept on request;
- A∪B equals B∪A;
- re-import adds 0;
- a lean copy does not duplicate the full record;
- legacy duplicates fold.

**Unverified:**
- The collision odds come from the birthday bound for 53 bits. That is arithmetic, not measured.

**Field test TE (5 min, two phones):**
1. On phone A, save one Field station and one section bed, then open Team twice. Pass: "Pulled … 0 new" on the second visit.
2. Export the bundle, AirDrop it to phone B, and import it twice. Pass: the first import adds the records and the second adds 0.
3. On B, check the card. Pass: A's name appears on the radar with its distance and "in touch".

## 6. SAMPLES

**What changed**
- **New "NEXT SAMPLE, READY" card**, the answer on opening:
  - the next ID and its QR code;
  - the averaged position from mark.js with its accuracy;
  - today's journal mark within 50 m as the station;
  - the mapped unit underneath;
  - a verdict word: CHAIN INTACT · n SAMPLES, or CUSTODY RECORD ALTERED: id;
  - tiles: samples, still with the collector, QC percentage against the 5 % minimum, and samples with no position.
- **Create sample:**
  - uses the app's averaged position if Capture was not pressed, and says so;
  - fills in the station and unit;
  - sets the MARK button label for the journal.
- **QR codes added** (audit upgrade 1).
  - New QR encoder: ISO/IEC 18004 byte mode, level M, versions 1–10.
  - The QR is on every list entry and printed label, carrying ID | type | position | date | station.
- **Hash-chained custody** (audit gap 1).
  - Every entry carries SHA-256(previous hash + entry); the first links to the sample ID.
  - Entries made before this existed are sealed on first open, and the sample records when (`sealedAt`).
  - The chain is verified on every load. Each sample shows "chain intact" or "chain altered at entry k".
  - The submission form prints each chain head hash and explains how to recompute it from the custody CSV, which now includes `epoch_ms` and `sha256`.
  - **Honest limit, on screen:** this is tamper evidence, not tamper-proofing; and a typed name is not a verified signature.
- **Scan a label to find its sample.**
  - Uses BarcodeDetector (QR or Code 128) where the browser has it, which is Android Chrome.
  - On iPhone the page says to use the phone camera on the QR, which shows the text.
- **Security fix:** user text (description, names, notes) was inserted into the page without escaping; it is now escaped.
- `alert()` boxes were replaced with inline messages.

**Sources:** ISO/IEC 15417 (Code 128); ISO/IEC 18004 (QR) as structured in Nayuki's reference generator (MIT); FIPS 180-2 (SHA-256).

**Checks (`samples/check.js`):**
- Code 128 table entries, 11 modules per symbol, and the check symbol for "PJJ123C" (55).
- Reed-Solomon codewords for the "HELLO WORLD" 1-M worked example: 196 35 39 119 235 215 231 226 93 23.
- GF(256) arithmetic.
- SHA-256("abc") test vector.
- The chain verifies, and edits and removals are detected at the right entry.
- **QR read-back by OpenCV:** versions 1, 2, 5 and 9 (including version info and two block groups, and UTF-8) all decode with at least one of OpenCV's two decoders. Versions 3–10 with masks 0 and 7 also decode in a separate run.
- **Note:** OpenCV's classic decoder misses one version-5 symbol with mask 2; its ArUco decoder reads it. **Unverified:** reading by phone camera apps (Apple Camera, Google Lens). That is the field test below.

**Field test SA (5 min):**
1. Open Samples outdoors. Pass: the card shows the next ID, a QR, your position with ±m, and "CHAIN INTACT" or "NO SAMPLES YET".
2. Create a sample and record one transfer. Pass: the list shows "chain intact" and the entries show #hash fragments.
3. Point the iPhone camera, and Google Lens on Android, at the on-screen QR. Pass: the text starts with the sample ID exactly.
4. Scan the barcode with any free scanner app. Pass: it reads the ID exactly.
5. On Android Chrome, press "Scan a label…" and show it a printed label. Pass: the sample is highlighted.

---

## Changes needed in shared files (not made)

1. **mark.js, `record()` IDs.**
   - Problem: `id='N'+(arr.length+1)` repeats an ID after a delete. keep.js `RECORDS['norrie.journal']='id'` then merges two different marks into one on restore. This loses data.
   - Fix: take the next number from `max(existing)+1`, or store a counter (`norrie.lastId` is already in keep.js KEYS but unused here).
   - Meanwhile, the Journal detects duplicates and repairs them.
2. **mark.js, `lookup()` privacy.**
   - Problem: it sends position to Macrostrat at 5 decimals (about 1 m). The privacy rule allows 0.01° for third parties.
   - Fix: use `NGEO.at()` from `/map/geo.js` (tile-level, works offline), or round to 2 decimals.
3. **mark.js, backup reminder on every page.**
   - After `record()`, if `NJOUR.backupDue(...)` (or the same rule inline) is due and no reminder has been shown today, `flash()` one line: "N marks exist only on this phone. Back up → /journal/#backup".
4. **sw.js PAGES.** Add the new files so they are available offline from install. The runtime cache picks them up after first use anyway.
   - `/map/geo.js`
   - `/today/brief.js`, `/today/tides.js`
   - `/journal/journal.js`
   - `/terrain/trace.js`
   - `/team/core.js`
   - `/samples/codes.js`
5. **keep.js KEYS.** Consider adding:
   - `norrie_samp_v1`, `norrie_team_v1`, `norrie_app_v1`, `norrie_sec_v1` to KEYS. They are already swept in by the "norrie" prefix rule.
   - `norrie_samp_v1` to RECORDS, with a merge on `samples[].id`. As written, a restore *replaces* the whole samples store, because it is an object rather than an array.
6. **index.html / find.json.** Today's description changed. The switcher's search text for Today, Map and Samples could mention "weather, tide, earthquakes", "geological map polygons" and "QR".
7. **Terrain offline tab.** It still bulk-downloads OSM, OpenTopoMap and Esri tiles. This is the same policy issue fixed in Map. I left it, because restricting it needs a decision on which imagery to allow. Suggest the same rules as Map.

## Unverified items, collected

- iPhone `persist()` behaviour for an installed PWA.
- QR scanning by phone camera apps.
- Tide time-zone handling for a station across a zone border.
- Macrostrat per-unit map scale.
- The Today verdict thresholds are my choices.
- Trace accuracy on 30 m data is a reasoned estimate.
