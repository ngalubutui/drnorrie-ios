# Hazards group audit and research: radiation, safety, mercury, heat, cave, karst

Audit date: 24 Nov 2026. I read the source of each tool in `C:\Users\Sephirot\DrNorrieIOS\www\` (`radiation`, `safety`, `mercury`, `heat`, `cave`, `karst`) and the shared `guard.js`, `sense.js` and `native/norrie-native.js`. I also checked `ios/App/App/Info.plist` and the Android TWA (`C:\Users\Sephirot\DrNorrieAndroid`). **I changed no file in `www\`.** I ran no tool on a phone. Everything about what the user sees comes from reading the code, so each field test in section 9 is the step that confirms it.

The owner made two decisions while this work was in progress. They are built into the report:
1. **No extra gadget.** All the design effort goes into the phone on its own. The Bluetooth detector gets one line (section 2.6).
2. **The app must warn before it is opened.** This needs a background geofence alert in the installed store apps (section 3).

---

## 0. The short answer: why the beach produced nothing

1. **The beach really was at natural background, and the phone camera cannot see natural background.** It cannot even see 10 times background.
   - Ordinary outdoor background is about **0.03 to 0.15 µSv/h**. UNSCEAR's world average is about 59 nGy/h, roughly 0.06 µSv/h, plus cosmic radiation.
   - Published tests of camera counters show their floor:
     - **GammaPix** (native app, Brookhaven test, 2020): lowest threshold **2.5 to 10 mrem/h, about 25 to 100 µSv/h**. Most phones gave no reading at all at 2.5 mrem/h. The authors warned that the slow response could leave users over-exposed in high fields. ([OSTI 1633327](https://www.osti.gov/servlets/purl/1633327))
     - **RadioactivityCounter** on an iPhone 6s (native app, lens taped, calibrated Cs-137; Sci. Reports 2021): the response was "weak" below about **10 µSv/h**. It was proportional only above about **20 µSv/h**, and a reading took **4 to 10 minutes** to settle. A 0.35 µSv/h calibration pad was **not detected**. ([PMC8209145](https://pmc.ncbi.nlm.nih.gov/articles/PMC8209145))
   - So the honest floor of the best native camera method is **about 10 to 100 µSv/h, which is 100 to 1,000 times natural background**. The browser method in this app is weaker still, and the page says so itself.
   - Even the most famous radioactive beach in the world, monazite sand at Guarapari in Brazil, reads **10 to 30 µSv/h** at its hottest spots ([World J Nucl Med 2025](https://thieme-connect.de/products/ejournals/abstract/10.1055/s-0044-1791695)). That is right at the edge of the best native camera. **Silence at an ordinary beach was the physically correct result.**
2. **The tool never said so.** It shows no expected background for the spot, no "this is normal", and no detection floor in µSv/h. It never explains that silence here means "nothing above roughly 10 to 100 µSv/h", not "nothing".
3. **The alarm could not have fired anyway** because of code faults in `radiation/index.html`:
   - The alarm, the significance test and the "vs background" readout run only `if(relBase && relBase.rate>0)` (line 744). On first use no background is saved, so the screen shows "save a background first" and **no alarm is armed**.
   - At real background the camera records **zero hits**. Saving a background then stores `rate = 0`, and `relBase.rate>0` stays false. **The alarm can never arm on an honest detector.**
   - "Save background" checks only `frames>=60`, about 2 seconds at 30 fps. The alert box says "at least a minute", but the code does not enforce it.
   - If the owner saved a background at the beach and then pointed the phone at beach rocks, he compared the beach with itself. The result is 0σ by design.
4. **The map warning (section 1) gives a non-answer at a beach.** Macrostrat usually maps a beach as Quaternary sand or "beach deposits". That text matches nothing in `matchUnit`. Either the page says the unit "does not match anything in the table. Pick the closest", or `NSENSE.priors()` returns null and the page says **"Waiting on a position"** indefinitely, even though it has a position (see 1.3). Neither tells the user anything.

---

## 1. RADIATION (`/radiation/`): what it does today, from the user's side

### 1.1 Step by step
1. **Opening the page.** A red warning box and a "what is likely to hurt you" table appear first: radon, then dust, then samples, then external gamma. The text is good and accurate.
2. **Section 1, "The map is the first detector".**
   - It reads `NSENSE.priors()`, which holds the Macrostrat unit cached in `localStorage` by `sense.js`, and matches the text to 18 lithologies with 4 risk levels.
   - It retries every 4 seconds until it has priors.
   - When the unit changes and it is level 2 or higher, it vibrates and beeps.
   - Its own `watchPosition` re-asks after 80 m of movement.
   - `guard.js` runs separately on every page. After two consistent fixes it shows a banner for uranium, ultramafic or asbestos, mine waste, pegmatite, alkaline rock, placer or phosphorite units. It announces each unit once a week.
3. **Section 2, the camera.** The user presses START and grants camera permission. The page then:
   - tries `applyConstraints` for manual exposure, longest shutter and maximum ISO. Safari on iOS exposes none of these, so the status reads "auto only — reduced sensitivity";
   - spends **180 frames (about 6 s at 30 fps)** building a per-pixel mean and variance model;
   - then counts 1 to 6 pixel clusters above 6σ and +18 grey levels, and clicks once per hit.
   
   The screen shows frames, hits, a 30-second rate, the whole-session rate, and four rows that stay "—" or say "save a background first" until a background is saved.
4. **Section 2b, Bluetooth and USB.** It connects only to the **Nordic UART service** and reads any number followed by CPS, CPM or µSv/h. It sends no commands.
   - RadiaCode uses its own service: request/response on characteristics `e63215e6-…` (write) and `e63215e7-…` (notify), per the [cdump/radiacode](https://github.com/cdump/radiacode) source.
   - GQ GMC counters must be sent a command before they return data.
   - **In practice the connector matches almost no common detector.** Safari has no Web Bluetooth, WebUSB or Web Serial, and the page says so.
5. **Section 2c, calibration.** A two-point scale against someone else's meter.
6. **Sections 3 to 5.** A manual log, an underground entry and exit timer, and a CSV export. These are useful.

### 1.2 Usefulness score now: **3/10**
The doctrine text and the map idea are good. The camera cannot detect anything natural, does not say what its silence means, and has the arming bugs above. The Bluetooth path fits almost no real device.

### 1.3 Defects found (exact)
| # | Where | Defect | Effect |
|---|---|---|---|
| R1 | line 744 | alarm and significance only if `relBase.rate>0` | never armed on first use; never armed when background = 0 hits (the honest case) |
| R2 | line 892 | "≥ 1 minute" enforced as `frames>=60` (about 2 s) | a background from 2 s is meaningless |
| R3 | `trendRising`, line 524 | if the older half is 0 and any later hit occurs, returns `rising:true`, factor ∞ | one noise hit after silence fires **"GETTING STRONGER… go back the way you came"**, a false alarm |
| R4 | `sense.js` `priors()` | returns null when the lithology matches none of its 16 keyword groups; the radiation page then shows "Waiting on a position" forever | misleading non-answer (likely at beaches and on many mixed units) |
| R5 | `sense.js` `loadCtx()` | the cached map unit is kept **30 days** and is not checked against the current position before use | offline, the page can say "YOU ARE STANDING ON …" about **where you were last week**. This is untrue and must be fixed first |
| R6 | `matchUnit` last rule | any `shale/mudstone/siltstone` maps to "Black shale (organic-rich)", Elevated | false "Elevated" on ordinary shale |
| R7 | CSS | `var(--gold)` is used but not defined | the trend colour falls back to inherit (cosmetic) |
| R8 | 2b | generic Nordic UART only; serial read with no command | only a few hobby devices will ever connect |
| R9 | Info.plist | the location text says "stored on this iPhone and is not sent to us", but coordinates go to macrostrat.org at 4 decimals (about 11 m) | true as written ("not to us"), but coordinates should be rounded to about 0.01° before any third-party lookup |

### 1.4 Research summary (2026)
- **The physics floor of the camera.** Native camera apps detect at **about 10 to 100 µSv/h** and need **3 to 10 minutes** for a stable reading (GammaPix, BNL; RadioactivityCounter, Sci. Rep. 2021). Idaho National Laboratory's CellRad work showed that the sensitive silicon is only about 10 µm thick ([arXiv 1401.0766](https://ar5iv.labs.arxiv.org/html/1401.0766)). That thinness is why a phone sensor stops only a tiny fraction of gamma rays. Averaging for longer cannot reach background, because the sensor's own dark and thermal noise is larger than the background signal.
- **Native versus browser.**
  - The browser gets a processed and compressed YUV stream, in which temporal noise reduction erases single-frame hits.
  - Android **Camera2** can deliver **RAW_SENSOR** frames with manual `SENSOR_EXPOSURE_TIME`, `SENSOR_SENSITIVITY`, noise reduction OFF and hot-pixel correction OFF on devices that report the MANUAL_SENSOR and RAW capabilities.
  - iOS **AVFoundation** allows custom exposure (`setExposureModeCustom`) and Bayer RAW capture on supported devices.
  - A native plugin removes the processing that kills events. That is what GammaPix and RadioactivityCounter do. Even so, both land at about 10 to 100 µSv/h.
  - **Native improves the floor by perhaps 3 to 10 times over the browser** (an estimate; to be confirmed by field test F-R2). It does **not** reach background.
- **Natural levels to show the user** (µSv/h, approximate):

  | Situation | Level |
  |---|---|
  | World outdoor average | 0.06 (UNSCEAR 59 nGy/h) |
  | US terrestrial only | 0.024 ([HPS](https://www.nrc.gov/docs/ml1710/ML17100A802.pdf)) |
  | Granite terrain | 0.1 to 0.3 |
  | Kerala monazite average | about 10 (9,795 nGy/h; [PLOS One](https://pmc.ncbi.nlm.nih.gov/articles/PMC3503973)) |
  | Guarapari hottest sand | 10 to 30 |
  | Airliner at cruise | about 3 to 5 |

- **Expected-background data that is free and works offline:**
  - **USGS** gridded airborne gamma-ray data for the US and Canada (OFR 2005-1413: `NAMrad_K.grd`, `NAMrad_U.grd`, `NAMrad_Th.grd` and **`NAMrad_exp.grd`, an exposure or dose grid**). Public domain. ([USGS](https://pubs.usgs.gov/of/2005/1413/datafiles.htm))
  - USGS also has a newer Bayesian NURE regridding ([data.usgs.gov](https://www.usgs.gov/index.php/data/bayesian-modeling-nure-airborne-radiometric-data-conterminous-united-states-predictions-and)) and an Alaska grid (OFR 2016-1191).
  - Converting K, U and Th to dose: **D (nGy/h) = 13.08·K% + 5.43·eU ppm + 2.69·eTh ppm**. This is the standard IAEA airborne conversion; UNSCEAR gives the same in Bq/kg ([ICTP](https://indico.ictp.it/event/9819/session/32/contribution/160/material/slides/0.pdf)). Add cosmic radiation, about 30 to 40 nSv/h at sea level and roughly doubling every 1.5 to 2 km of altitude.
  - **Safecast:** CC0 licence, no key, `https://api.safecast.org/measurements.json?latitude=&longitude=&distance=` ([docs](https://simplemap.safecast.org/docs/)). Crowd bGeigie readings in CPM; µSv/h uses Cs-137 calibration and is approximate for natural radiation.
  - **EURDEP:** hourly station data. Its terms say the data is the providers' copyright and may not be reused without written agreement ([JRC](https://remap.jrc.ec.europa.eu/simple.aspx)). **Do not build on EURDEP without permission.** The JRC European Atlas of Natural Radiation terrestrial-gamma map is the EU reference; its licence needs to be checked before use.
  - Outside the US, Canada and Australia (Geoscience Australia radiometric grids are CC BY) the app falls back to a **lithology-based estimate**, labelled as an estimate.

### 1.5 Ranked upgrades: phone only, per the owner's decision
| Rank | Upgrade | How | Where it runs | Cost |
|---|---|---|---|---|
| 1 | **Fix R5 (stale map unit) and R1 to R4** | check that `CTX.cell` matches the current fix; arm the alarm against a *map-expected* background when none is saved; minimum background of 3 to 5 minutes; treat a zero-hit background as "below floor"; require ≥3 hits before any trend message | on-device JS | hours |
| 2 | **"Expected background here" panel, instant on opening** (section 2) | USGS grid tiles bundled for the US, Safecast for nearby points, cosmic radiation by altitude, lithology fallback | on-device, plus an optional Safecast fetch with rounded coordinates | free |
| 3 | **Background geofence alert with the app closed** (section 3) | native region monitoring plus an offline hazard index | native iOS; Android needs Capacitor | about 1 to 2 weeks of development; free data |
| 4 | **Native camera counter plugin** (section 4) | Camera2 RAW or manual on Android, AVFoundation custom exposure on iOS, per-device dark calibration | native | about 2 weeks |
| 5 | **State the detection floor in µSv/h on the screen** | "This phone can see ≥ X µSv/h after Y min; here is about 0.08" | JS | hours |
| 6 | **Black-sand helper** | magnet test, colour and grain guide (magnetite and ilmenite are not radioactive; monazite is honey-brown and non-magnetic; zircon only slightly radioactive), plus a list of known monazite beaches | JS and data | days |
| 7 | Round every third-party coordinate to 0.01° (fixes R9) | JS | — | hours |

### 1.6 What is physically impossible with a phone alone (to be stated plainly in the app)
- Measuring natural background, or telling a beach of 0.05 from one of 0.5 µSv/h. Not possible with any phone camera, native or browser.
- Detecting anything below about **10 µSv/h** (best native case) within minutes.
- Measuring anything at all with the app closed. iOS and Android stop the camera when the app leaves the screen.
- Detecting radon or alpha particles. The camera lens and cover block alpha, and radon is a gas.
- Therefore the app must **never say "safe" because of a camera reading**. The truthful wording is: "Nothing above about X µSv/h. Below that, this phone is blind."

---

## 2. Radiation at the beach: a useful answer in under 30 seconds, phone only

**On opening (0 to 3 s, no button):**
```
HERE, NOW                                    ● from maps, not measured
Expected natural radiation at this spot:  about 0.07 µSv/h  (range 0.05–0.10)
  Source: USGS airborne survey cell (K 1.6 %, eU 2.0 ppm, eTh 7 ppm) + cosmic at 4 m.
  Safecast: 23 readings within 2 km, median 0.06 µSv/h (2016–2025).
That is ordinary. Normal outdoor levels worldwide run about 0.03–0.3 µSv/h.

Nothing radioactive is recorded on the map within 2 km.
(Map records only. This is not a measurement.)
```
**Scale bar** (log scale, the "this is what X looks like" part): here 0.07 · granite outcrop 0.2 · airliner 3 · richest monazite sand at Guarapari 10–30 · **phone camera starts to see things at about 10–100**. A single picture showing the camera's floor as two orders of magnitude above the beach answers the owner's question for good.

**Minerals panel (beach detected from the map unit, coast distance, or user tap "I'm on a beach"):**
"Dark sand here is most likely magnetite or ilmenite (not radioactive; a magnet lifts magnetite), garnet (pink or red), or basalt grains on volcanic coasts (low). **Black does not mean radioactive.** Monazite, the radioactive one, is honey-yellow to brown, glassy, non-magnetic and heavy. It is concentrated on some beaches: southern Kerala and Tamil Nadu, Espírito Santo and Rio (Brazil), western Sri Lanka, Western Australia and eastern Australian mineral-sand coasts, the Nile delta, Madagascar, Malaysia and others (each to be cited in the data file). Even there, a visit is not hazardous; don't concentrate it or keep bags of it indoors."

**Measuring panel:** "Cover the lens to try the camera. **It cannot see this beach**: its floor is about 10 µSv/h, roughly 150 times what is expected here. Silence means nothing very strong is present, not that the place is measured clean." After the run: "Counted 7 min. No hits above the phone's own noise. Consistent with anything below about 10 µSv/h."

**Wording rules:** never "safe", never "clean", never "all clear". Allowed: "ordinary", "normal natural level" (only when it comes from an expected-background source and is labelled as such), and "not measured".

*(2.6, the one line requested on detectors: a pocket scintillation detector such as the RadiaCode 102/103/110, $229 to $369, 30 to 77 cps per µSv/h ([radiacode.com](https://www.radiacode.com/products)), would see background in seconds. It is not designed in, per the owner's decision.)*

---

## 3. Warning before the app is opened: background geofence (owner requirement)

### 3.1 What is possible
- **The installed iOS app (Capacitor)** can do it with Core Location **region monitoring**, which works with the app suspended or terminated by the system, plus the **significant-location-change** service to re-plan.
  - Both are low-power, using cell and Wi-Fi rather than GPS.
  - Both need **"Always" authorization**. Region monitoring itself needs no `UIBackgroundModes: location`.
- **Android:** the current app is a **TWA (Bubblewrap)**. It has no native code and only `POST_NOTIFICATIONS` permission, so **it cannot do this as it stands.** It needs a switch to Capacitor Android, the same web bundle as iOS, or a native module added to the TWA wrapper. The Android Geofencing API then allows **100 geofences per app**, needs `ACCESS_BACKGROUND_LOCATION`, and on Android 8+ delivers events "every couple of minutes" ([Android docs](https://developer.android.com/develop/sensors-and-location/location/geofencing)).
- **A PWA in Safari or Chrome cannot do this at all.** There is no background geolocation on the web.

### 3.2 Platform rules and limits
- **iOS 20-region limit.** Both CLCircularRegion and CLMonitor allow 20 at a time ([Apple forum, 731294](https://developer.apple.com/forums/thread/731294)).
  - Developers report problems with CLMonitor on iOS 18 and 26: missed entries, and no relaunch after a user force-quit on iOS 26 ([826964](https://developer.apple.com/forums/thread/826964), [806783](https://developer.apple.com/forums/thread/806783)).
  - **Recommendation:** use the legacy `CLCircularRegion` API plus significant-change, and test on iOS 26.
  - **State in the app:** "If you swipe the app away, iOS may stop these warnings until you open it again."
- **Rotation strategy for 20 regions:**
  1. On every wake (significant-change, region exit, or app open), query the offline hazard index on-device for the **19 nearest hazard sites within about 30 km**.
  2. Register them with a radius of max(site radius, 200 m). Below about 100 to 200 m, iOS cannot resolve a region without GPS.
  3. Register **1 "re-plan" region** centred on the user, with a radius of half the distance to the 19th site (minimum 1 km). Leaving it wakes the app to rotate again.
  4. Significant-change, triggered by about 500 m of movement, is the backstop.
  5. Android works the same way with 99 sites plus 1 re-plan region.
- **Store review.**
  - Apple guidelines 5.1.1 and 2.5.4: background location must serve a clear user benefit, and the purpose text must say exactly that. The current `NSLocationAlwaysAndWhenInUseUsageDescription` text ("used while the app is open…") **must be rewritten**, for example: "With Always allowed, the app can warn you when you come near mapped radioactive or hazardous ground, even when it is closed. Your position stays on this iPhone."
  - Google Play requires a background-location declaration and review, and approval is not guaranteed ([Android](https://developer.android.com/training/location/background)).
  - Make "Always" **opt-in from the radiation page**, never asked at first launch.
- **Battery.** Region monitoring and significant-change use almost no power. The rotation query takes milliseconds on a local index. Target: under 1 to 2% per day attributable to the app (test F-G3).

### 3.3 Radioactive-ground data, packaged offline
| Layer | Source | Licence | Notes | Size, packed |
|---|---|---|---|---|
| U/Th mines, prospects, occurrences | USGS **MRDS** (filter commodity U, Th, REE-monazite) | US public domain | legacy, no longer updated; locations sometimes about 100 m to 1 km off | US subset about 1 MB |
| Mine features (adits, shafts, prospect pits) in U districts | USGS **USMIN** | public domain | topographic-map symbols, actively maintained | about 1 to 3 MB for U districts |
| Abandoned uranium mines | **EPA Uranium Mines and Mills Location Database** (about 15,000 locations, 4,000+ with production; [EPA](https://epa.gov/radiation/uranium-mines-and-mills-location-database-0)) and **EPA Region 9 Navajo AUM geodatabase** ([data.gov](https://catalog.data.gov/dataset/abandoned-uranium-mines-map-service-navajo-nation-2021-u-s-epa-region-913)), including excess Bi-214 aerial-survey polygons | public domain | best US source for real gamma at mines | about 1 to 2 MB |
| High-radiation ground cells | USGS NURE / `NAMrad` grids: cells with computed dose above about 150 nGy/h, or eU ≥ 5 ppm, or eTh ≥ 25 ppm (thresholds to be set at about the 99th percentile) | public domain | polygonised | about 1 to 2 MB |
| Measured hotspots | Safecast 1 km cells with median ≥ 0.3 µSv/h and ≥ 20 readings | CC0 | includes the Fukushima zone (real, man-made) | about 1 to 3 MB |
| Monazite beaches | hand-curated list, each entry citing a paper | own | about 50 to 150 sites | under 50 KB |
| Rest of world | Geoscience Australia radiometrics (CC BY), NRCan Canada (OGL), then lithology classes from Macrostrat | various | — | Australia about 2 MB |

Total about **8 to 12 MB**, shipped as a compressed spatial grid index (for example a geohash-sorted binary) in the app bundle and refreshed with app updates.

### 3.4 Notification wording (map-based, never "safe")
- **Uranium mine:**
  - Title: "Mapped uranium mine about 300 m ahead"
  - Body: "Map record (EPA/USGS): Section 32 Mine, produced uranium. Waste rock and adits at old mines can be well above natural levels. Don't enter workings or take rock. This is a map record, not a measurement. Open for what to do."
- **High-radiation ground cell:** "Mapped higher natural radiation here: airborne survey shows thorium- and uranium-rich ground (expected about 0.3 µSv/h, several times typical). Not harmful for a visit; matters in closed spaces (radon) and for samples kept at home."
- **Monazite beach:** "This beach is on a list of monazite (thorium) black sands. Brown-yellow sand streaks may be mildly radioactive. Visiting is not hazardous; don't concentrate or keep the sand indoors."
- **Leaving a site:** no notification, and never "you are clear".
- Each site is announced **once per 7 days**.
- Every alert carries the line: "Silence from this app is never an all-clear."

### 3.5 Implementation steps
1. Build the offline index with a script from the sources above and write `hazard-index.bin` with a citation field per record.
2. iOS: a Swift Capacitor plugin `HazardWatch` using `CLLocationManager` region monitoring, significant-change, a local index lookup, and `UNUserNotificationCenter` with interruption level `.timeSensitive` (no special entitlement needed; Critical Alerts need Apple approval and do not fit this use).
3. Rewrite the Info.plist purpose strings. Add an opt-in screen on `/radiation/`.
4. Android: move from TWA to Capacitor Android, or add a native service to the TWA. Use `GeofencingClient` with the same index and a notification channel "Hazard warnings". Complete the Play declaration and video.
5. The JS side (`guard.js`) keeps its in-app role. The native watch hands its events to the page on next open.

### 3.6 What cannot be done
- In a PWA: no background location, so no warning before opening.
- No guarantee of delivery after a user force-quit on iOS 26 (reported), when location is set to "While Using", when Low Power Mode delays events, or with no fix underground.
- Unmapped sources (a drum, a spill, an unrecorded prospect) are invisible. The banner already says so, correctly.

---

## 4. The camera counter made as good as physics allows (native)

- **Android, Capacitor plugin on Camera2:**
  - Choose the camera with the largest pixel pitch, often the main or wide camera.
  - Request `RAW_SENSOR` at the longest exposure the device allows, and the highest analogue `SENSOR_SENSITIVITY` that does not clip.
  - Set noise reduction, edge enhancement and hot-pixel modes to OFF, and lock AE, AF and AWB.
  - Process the Bayer data in native code (or WASM): keep a per-pixel dark mean and variance, use a per-device hot-pixel mask kept between sessions, and find temporal outliers with cluster sizes of 1 to 6.
  - Keep sensor temperature in check: rest when the battery is above about 40 °C, because dark current rises steeply with heat.
- **iOS, AVFoundation plugin:** `setExposureModeCustom(duration: activeFormat.maxExposureDuration, iso: maxISO)`, Bayer RAW via `AVCapturePhotoOutput`, or a 420v video stream with noise reduction off where the device permits. Expect fewer controls than Android.
- **Two minutes of calibration per phone, once:** a dark run of 5 to 10 minutes stores the noise floor (false-hit rate b₀). The **detection floor is then computed and shown**: the smallest excess that gives 3σ in the chosen time, converted to µSv/h with the literature sensitivity for that sensor class. The app says it is uncalibrated unless the user later supplies a reference.
- **Honest expectations to put on screen:** floor about **10 to 100 µSv/h**; first meaningful verdict after **3 to 5 minutes**; stable after **about 10 minutes**. Native will be several times better than the browser on most Android phones. It may not improve much on iPhones (estimate; field test F-R2 decides).
- **What it is good for:** a warning near a strong source, such as a mine-dump hot spot, a lost industrial source or a very rich specimen at contact. Plus teaching. It is **not** for measuring a place.

---

## 5. SAFETY (`/safety/`)

**What it does.**
- The user fills in a plan (name, hours, route, vehicle, contact, phone, email) and can send it by SMS or email before leaving.
- START sets a countdown. The page tracks the last movement (more than 15 m), battery, and a "no movement for 45 min" card.
- When time runs out *and the page is open*, it vibrates, shows an OVERDUE card, and offers **buttons for the user to send** an SMS or email. A Notification fires only if the page is running.

**The critical problem: an untrue claim on a life-safety page.**
- The page says: "If you do not check in, **the alarm raises itself** — and it hands your contact your route, your last known position…" and "**this does not need you to be able to act**."
- Neither is true. Nothing is sent unless the person in trouble taps SEND.
- The timer does not run with the app closed or the phone locked (PWA, and no native notifications plugin exists in `package.json`).
- The only mechanism that really protects the user is the **plan sent beforehand**, and that message says "Expected back: in 6 hours from departure". It gives **no clock time**, so the contact may not know when to act.

**Score now: 3/10** (useful plan message; dangerous false claim).

**Upgrades, ranked:**
1. **Fix the text today.** Say that nothing is sent automatically, and that the contact is the alarm. Put an **absolute due time and date with time zone** in the plan message.
2. **Native local notification at the due time.** `@capacitor/local-notifications` fires even with the app closed. It reminds the *user*; it still cannot tell the contact.
3. **An automatic message to the contact needs a server.** For example, a dead-man timer on drnorrie.org that texts or emails the contact if no check-in arrives. SMS costs money per message; email is nearly free. The server must keep the last position (privacy: only for the trip, deleted after). Without signal, no phone app can send. Say so, and recommend a satellite messenger for remote work. Recent iPhones offer **Emergency SOS via satellite** and **Messages via satellite** in supported countries; that is built in, not in this app.
4. Keep showing the last known position as plain coordinates with a map link (already done).

**What is impossible:** a phone with no signal cannot notify anyone. A PWA cannot run a timer in the background.

---

## 6. MERCURY (`/mercury/`)

**What it does.** A text guide for artisanal gold miners: retorts, the six rules, gravity and borax methods, symptoms, methylmercury, cyanide. Plus a calculator for mercury used, lost and saved, and money per year.

**Issues.**
- The default mercury price of $60/kg is probably well below current artisanal-mining street prices. Prices are local and rose after Minamata, so the field should start blank with a note to enter the local price.
- The payback line hard-codes a retort cost of **30 currency units** without saying so: `Math.round(30/(yearMoney/12)*30)`. Show the assumed retort cost as an input.
- Nothing is aimed at **field geologists**, who meet mercury as cinnabar, calcines and mine waste (Coast Ranges, Almadén, Idrija, Huancavelica), hot-spring sinter, old retort and mill sites, and warm adits.

**Score now:** 6/10 for artisanal miners, 2/10 for field geologists.

**Research.**
- No phone sensor detects mercury vapour.
- Real instruments are expensive: Jerome J405 rents for about $465 a day ([Field Environmental](https://www.fieldenvironmental.com/new/jerome-j405-mercury-vapor-analyzer.html)); the Picoyune personal monitor costs $4,590 to $5,590 ([HazmatResource](https://hazmatresource.com/product/field-testing-and-detection/personal-mercury-vapor-detector/)); Lumex RA-915 and the ION Science MVI are similar or higher.
- Outdoors at an outcrop, cinnabar vapour exposure is negligible. The risks are heating (burning amalgam, retort and furnace sites), confined workings, and eating fish downstream.

**Upgrades.**
1. A geologist card: recognise cinnabar (scarlet streak, SG about 8.1, epithermal and hot-spring setting). Never heat or saw-cut it dry, and bag it. Old retort and furnace sites: don't dig or sit in them. Calcine piles are metal-rich fines, so the guidance is the same as for tailings.
2. **Mercury mine geofence:** add USGS MRDS records with commodity Hg to the same offline index (section 3) and the `guard.js` mine-waste class.
3. Local fish advisories by link (US EPA, state agencies). A link only, with no claim.

**Impossible:** measuring mercury in air, water or soil with a phone.

---

## 7. HEAT (`/heat/`)

**What it does.** A **geothermal** calculator: gradient and heat flow (q = k·dT/dz), radiogenic heat (Rybach: A = ρ·10⁻⁵·(9.52U + 2.56Th + 3.48K)), Horner bottom-hole correction, and heat in place. **I checked the arithmetic and it is correct.** The default granite gives 2.48 µW/m³, and k = 2.8 at 30 °C/km gives 84 mW/m².

**The gap.** It sits in "hazards" but covers no hazard. A field geologist's real heat risk is **heat stress**, and the geothermal risk is **hot springs and ground** (scalding, thin crusts, H₂S, CO₂).

**Score now:** 6/10 as a geothermal calculator; 0/10 as a hazard tool.

**Upgrades.**
1. **Heat-stress panel:** a WBGT estimate (Liljegren method) from **Open-Meteo**, which is free with no key: temperature, humidity, wind and shortwave radiation for the GPS point, hourly. Add work and rest advice in line with ACGIH/NIOSH, and water intake. The phone has no air thermometer (battery temperature is not air temperature), so this is a **forecast-based estimate** and must say so. Cache the forecast for offline use.
2. Heat-flow context at the point from the **IHFC Global Heat Flow Database 2024** (91,182 values, **CC BY 4.0**, DOI 10.5880/fidgeo.2024.014; [IHFC](https://ihfc-iugg.org/products/global-heat-flow-database/data)): the nearest measured values and their quality codes.
3. Thermal-area warning: add mapped hot springs (USGS / NOAA thermal springs list) to the geofence index, with the advice "crust can be thin; boiling water; H₂S".

**Impossible:** measuring air temperature, ground temperature or H₂S with the phone alone.

---

## 8. CAVE (`/cave/`) and KARST (`/karst/`)

### Cave: what it does
A survey-book calculator. It turns typed shots into a traverse, plan and profile, closes loops with Bowditch's rule, lists BCRA grades, and estimates random versus systematic drift. **The arithmetic is correct.** It has **no hazard content** beyond a link to radon.

Issues:
- Declination defaults to 0 and must be typed. An uncorrected declination is a systematic error, as the page itself explains.
- No import from cave instruments.

**Score now: 5/10.**

Upgrades:
1. Fill in **declination automatically** from the on-device WMM2025 model (small coefficient file, no network).
2. A **cave-trip card** linked to Safety: callout time with an absolute clock time, the cave name, and the expected exit.
3. A **flood check before entry:** Open-Meteo precipitation for the past 24 hours and the next 12 hours over the catchment, plus NWS alerts in the US (`api.weather.gov/alerts?point=`, free). Wording: "Rain forecast upstream. Flood-prone caves can fill hours after rain stops." Never "dry, safe to enter".
4. **Foul air:** CO₂ above 1% is "foul air"; the first signs are faster breathing and pulse, and the flame test is unreliable ([WASG / Smith](https://wasg.org.au/specialties/environmental-hazards/foul-air), [NSS](https://legacy.caves.org/section/medical/air.htm)). The phone cannot measure CO₂ or O₂. The card teaches the symptoms and the rule to turn back at once.
5. Import and export Survex `.svx` and TopoDroid CSV (text formats; on-device).
6. A phone clinometer from the accelerometer (good to about 0.5° after calibration) for a quick grade-3 survey. The phone compass is unreliable near steel or a helmet lamp, so warn.

### Karst: what it does
- A map-unit solubility check.
- A collapse-type key that names the confirming test, including the honest "leaking pipe" case.
- Ravel setback geometry (spread = z·tan(90°−φ); correct).
- Crack-trend fitting with a test for acceleration.
- Drawdown load (9.81 kPa per metre; correct).
- A tap-sounding comparison (FFT plus a −30 dB decay).

The opening text ("No phone can find a void") is exactly the right honesty.

Issues:
- `paintUnit` runs once. If there is no position yet, it never retries.
- The same stale-cache problem as R5.
- Sounding starts recording the moment the button is pressed and takes 1.5 s, with no strike detection, so a late tap is missed. It uses the deprecated `ScriptProcessor`. iOS may still apply automatic gain.
- The solubility "about a hundred times" for gypsum against limestone uses calcite in CO₂-free water (15 mg/L). In CO₂-charged groundwater calcite dissolves to hundreds of mg/L, so the ratio is nearer **about 10 times**. Say "in pure water".

**Score now: 6/10.**

Upgrades:
1. Retry and stale-cache fixes.
2. Strike-triggered capture: wait for an onset, then record 1 s.
3. Free ground-motion context by link: **NASA OPERA DISP-S1** (North America) and the **European Ground Motion Service** (InSAR mm/yr). USGS karst map of the US (Weary and Doctor 2014) and state sinkhole inventories (for example Florida) in the offline index.
4. A rain-trigger watch from Open-Meteo: "heavy rain in the last 48 h; collapses cluster after rain".
5. A crack gauge by photo: a credit card for scale, repeat photos from the same spot. On iPhone Pro, LiDAR depth for measuring a hole (native).

**Impossible:** finding a void, predicting a collapse, measuring CO₂ or radon.

---

## 9. Field tests the owner can run (2 to 5 minutes each)

**F-R1 Radiation, beach or garden (today's build).**
- Steps: open `/radiation/` outdoors and note section 1. Press START with the lens fully covered by a thumb and black tape, and wait 3 minutes.
- Expected today: section 1 shows "does not match" or "Waiting on a position"; about 0 hits; no alarm.
- PASS after fixes: within 3 s an expected background of about 0.03 to 0.15 µSv/h appears with its sources; the floor ("this phone sees ≥ X µSv/h") is visible; after 3 minutes the screen reads "nothing above about X". No "GETTING STRONGER" appears at any time with no source. **FAIL** if any alarm or "rising" appears with no source, or if the words safe, clean or clear appear.

**F-R2 Radiation, test sources (camera; honest expectations).**
- Sources, in increasing strength:
  1. **Potassium-chloride salt substitute** (for example Nu-Salt or NoSalt, nearly pure KCl, about 16 Bq per gram of KCl; a 300 g tub is about 5 kBq).
  2. A **granite worktop**, about 0.1 to 0.3 µSv/h at contact.
  3. A **pre-1973 orange-red Fiestaware plate**, uranium oxide glaze, often several to tens of µSv/h at contact on gamma meters. Don't eat from it.
  4. An **old thoriated lantern mantle**, sealed in a zip bag, a few µSv/h at contact. Don't burn it or handle it unbagged.
  
  All four are legal to own.
- Method: 5 minutes with the phone flat on the source, lens covered, then 5 minutes away.
- **Expected, browser camera:** no difference for KCl, granite or the mantle. The Fiestaware plate *may* show a few extra hits; most likely none.
- **Expected, native camera plugin:** KCl and granite still nothing. Fiestaware or the mantle at contact, a possible small excess. A **PASS for the native build** is a statistically significant excess (≥3σ) on the plate after ≤5 minutes on at least one test phone, and zero false alarms in the 5-minute control.
- This test is the honest proof of what the camera can and cannot do. Publish the result on the page.

**F-G1 Geofence, test site.** Developer menu: "Create a test hazard 400 m from here". Lock the phone without force-quitting and walk or drive into it. PASS: notification within ≤3 min of crossing, in 3 of 3 runs on iOS and Android. **F-G2:** repeat with the app swiped away and record the result (iOS 26 may fail; the app must then say so). **F-G3:** one normal day with the watch on. PASS: under 2% battery attributable; zero notifications away from real sites.

**F-G2b Real site.** Drive past a mapped EPA or USGS uranium mine record (there are hundreds in the Mojave and Colorado Plateau) without the app open. PASS: one correct notification naming the site and its source; no repeat within 7 days.

**F-S Safety (3 min).** Start a 0.05-hour (3-minute) trip with yourself as the contact, then lock the phone. PASS after fix: a local notification at the due time with the app closed, and the plan SMS shows an absolute "back by 14:35 PST, 24 Nov". **FAIL today:** expect no notification with the page closed.

**F-Hg Mercury (2 min).** Open the calculator and change "retort cost". PASS after fix: the payback changes, and the default price field is blank with a note.

**F-Heat (3 min).** Open the heat-stress panel at noon outdoors. PASS: WBGT and its source are shown within 5 s, with the label "forecast estimate". Compare air temperature with any thermometer; within 3 °C passes. Geothermal check: the default granite must give 2.48 µW/m³.

**F-Cave (3 min).** Enter the 4-shot square loop (30 m on 000/090/180/271). PASS: misclosure about 0.52 m (0.5 to 0.6). Declination auto-filled to within 0.5° of NOAA's online value for the location.

**F-Karst (3 min).** Tap a concrete floor (control), then a hollow wooden step (suspect), pressing record *before* striking. PASS: the suspect reads lower pitch or longer ring in 3 of 3 tries; tapping late still captures with strike detection. The map row must update within 10 s of the first fix, with no reload.

---

## 10. Scores and top items

| Tool | Now | After the listed phone-only upgrades |
|---|---|---|
| Radiation | 3 | 7 (expected background, geofence, honest floor, native camera) |
| Safety | 3 (false claim) | 6 (honest, local notifications); 8 with a server dead-man timer |
| Mercury | 6 miners / 2 geologists | 7 / 5 |
| Heat | 6 calculator / 0 hazard | 8 with heat stress and heat-flow database |
| Cave | 5 | 7 |
| Karst | 6 | 8 |

**Fix first, because they are untrue or dangerous:**
1. Safety: "the alarm raises itself" is false.
2. Radiation R5: a stale 30-day map unit is presented as "you are standing on".
3. Radiation R3: a false "GETTING STRONGER, go back" from one noise hit.
4. Radiation R1 and R2: the alarm can never arm.

Sources: as linked inline above. Claims marked "estimate" or "to be confirmed" need the named field test before they appear in the app.
