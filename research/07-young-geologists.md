# 07: Young Geologists, a section for kids and young adults

**Scope:** a new part of Dr. Norrie's Geologist App (https://drnorrie.org) for children aged about 6 to 12 and for teens and young adults aged 13 to 22.
**Method:** I read the mirrored app source in `C:\Users\Sephirot\DrNorrieIOS\www\` and the live server code in `C:\Users\Sephirot\DrNorrieWork\live\` (`norrie_api.py`, `vision2.py`, `vision.js`). I researched the web on 24 Nov 2026. Every outside fact has a numbered source (list at the end). Nothing in the app was edited, nothing was deployed, and nobody was contacted.
**Fixed rules for this section:** only "Dr. Norrie" appears, never her full name. Free forever, with no ads and no purchases. Nothing untrue. Nothing about a child leaves the phone.

---

## 0. The short version

**Name:** *Young Geologists*, at `/young/`. It has two lanes: **Explorers** (ages 6–12) and **Field Crew** (ages 13–22).

**Top five things to build, best first:**

| # | What | Why | Effort |
|---|---|---|---|
| 1 | **No-collection rule for `/young/`.** No install-number pings, no "Say something", no free-text questions sent to the server, no notification prompt, and coordinates rounded before any map lookup. A photo ID sends **no install number**; the server meters it from a shared "young" pool instead. | This is required before any page invites children. COPPA counts a persistent identifier and a photo showing a child as personal information [1]. The app's own privacy page says today that it is "not directed at children under 13" (`privacy/index.html` §6). That sentence stops being true the day this section goes live. | 1 day (client ½, server ½), plus counsel review of the privacy text |
| 2 | **My Rock Collection.** Every photo ID becomes a card (name, one-line story, how it formed, a small thumbnail) kept on the phone. | The camera answer already returns exactly the fields a card needs (`plain_name`, `one_line`, `made_of`, `formed`, `field_tests` in `vision2.py`). Collecting is what turns one visit into many. | 1 day |
| 3 | **Five kitchen-and-beach tests as guided pages:** Scratch, Streak, Fizz, Magnet Sand, Salt Crystal. | The tests are already written inside the identification key (`identify/index.html`). They only need kid wording, pictures and a "Done!" button. | 1 day for all five |
| 4 | **Ranks and badges**, stored on the phone, with a printable certificate. | Badges help a little; research shows small positive effects, not miracles [17]. A clear path ("3 more tests to Rock Detective") gives children a reason to come back. | ½ day |
| 5 | **Teacher/parent sheets**, one printable page per activity with its NGSS code, and a **Careers page** for teens with real pay, real paths and real scholarships. | Teachers bring whole classes, and teens need a reason that reaches past age 18. | 2–3 days of writing, little code |

**Can be built in one day:** #1 (client half), #2, #3 and #4 together, if one person works only on this. The privacy text needs a lawyer's read before launch. That is a gate, not a build task.

---

## 1. What already exists and can be re-used

I read every tool's title and description. The relevant code is below.

### 1.1 Content that is already close to kid-friendly

| Where | What is there | Kid use |
|---|---|---|
| `identify/index.html`, the twenty-question key | Household tests are already written in plain words. **Hardness:** "fingernail (2.5), copper coin (3.5), a steel knife or window glass (5.5), a steel file (6.5)". **Streak**, "the colour of its powder". **Fizz:** "A drop of household vinegar on a fresh surface". **Magnetism:** "An ordinary fridge magnet held close… Magnetite holds its own weight." **Lustre:** "Metallic looks like a coin. Vitreous looks like broken glass." | The core of five activities. The text can be lifted and simplified. |
| `meteorite/` | "Is It a Meteorite? 8 Simple Tests at Home… mostly with things from your kitchen". The tests are Streak, Bubbles, Inside, Crust, Dents, Heft, Magnet and Where. | A ready-made "Space Rock Check" activity. |
| `vision.js` + server `vision2.py` (Rock ID v2, live since 24 Nov 2026) | Photo → one plain name, a one-sentence explanation, what it is made of, how it formed, and 2–4 field tests that use "ONLY what a person on a beach has: water… the phone torch… a steel key… a glass bottle, a coin… the phone's compass (magnetism)… vinegar at home". | The engine behind the Rock Collection. The answer is already written "plainly first, for anyone". |
| `loupe/` | The phone camera works as a hand lens, with focus stacking. | "Super-Zoom Sand" and crystal photos. |
| `compass/` | Uses the magnetometer and shows "Magnetic heading". It warns that a compass disturbance corrupts the strike. | That disturbance is a feature for kids: a magnetite-rich rock makes the heading swing. |
| `journal/` + `mark.js` | One tap puts the spot in the journal. Everything is stored on the device, and export happens only when the user presses Share. | "My Field Notebook". |
| `today/`, `map/`, `sense.js` | Macrostrat lookup: "which mapped rock unit you are standing on". | "What's Under My Feet?" |
| `soil/` | USDA soil texture triangle. | Jar-test activity: type in layer heights and see the soil name. |
| `professor/` | Bundled offline reference, every answer with a source. | Kid questions answered offline. No free text goes to the server in kid mode. |
| `keep.js` | One backup file holds everything, with no accounts "and there never will be". | Add the new keys (`norrie.young.*`) so a child's collection survives a phone change. |
| `share.js` | "Nothing here ever uploads anything". It uses the phone's own share sheet. | Kids can AirDrop a collection card to a parent. |
| `i18n.js` | 11 languages (ar, en, es, fr, he, hi, id, pt, ru, sw, zh). | Kid pages should use the same system. |

### 1.2 Gaps and problems found

1. **No page is written for children.** `fossils/` is biostratigraphy (range zones, graphic correlation) and is not usable by a child.
2. **The privacy page excludes children.** §6 reads: "The app is a scientific tool and is not directed at children under 13." A Young Geologists section makes at least part of the site child-directed. Under COPPA, a "mixed audience" service is a subset of "directed to children" [1]. That text, and what the app sends, must change before launch (§3).
3. **What leaves the phone today** (from `privacy/index.html` and the server code):
   - Install number (`norrie.iid`) pings on every instrument page. This is a persistent identifier [1].
   - The photo and the install number go to `/api/vision`. The server forwards the photo to `api.anthropic.com` (`norrie_api.py` line 264).
     - **Good:** the server does not store the image. It caches only the parsed answer, keyed by a hash (`vision2.key_of`). The client redraws the photo on a canvas before sending (`vision.js prepare()`), and redrawing drops the EXIF location.
     - **Good:** no coordinates go to our server. Only the names of nearby map units do (`vision.js` lines 120–135). The phone itself sends coordinates to Macrostrat, at 4 decimal places (about 11 m).
   - "Say something" (`comment.js`) sends free text, an optional name and the install number.
   - `/api/ask` sends free-text questions.
   - Push subscription.
4. **Allowances would block a class.** The server defaults are `free_per_month = 250` photo IDs per install and `calls_per_day = 300` for the whole app (`norrie_api.py` lines 268–277). One class of 30 children each identifying 10 rocks would use the whole app's daily allowance. The kid pool needs its own ceiling, and teachers should use the question key (unlimited and offline) for class work.
5. **Small accuracy note for kid text.** The key gives the copper coin as 3.5. Published classroom tables give 3 to 3.5 [36]. Kid pages should say "about 3".

---

## 2. What the research says

### 2.1 What actually builds lasting interest

- **Interest grows in steps.** The Hidi & Renninger four-phase model runs: triggered situational interest → maintained situational interest → emerging individual interest → well-developed individual interest [16]. Without outside support, interest can go dormant [16]. A 2017 primary-school study found that triggering situational interest did raise individual interest over time, but it notes that the model "enjoys only limited empirical support" [16b].
  - **Design consequence:** the first 30 seconds must give a real, surprising answer (the photo ID: "This is basalt. It was once lava."). After that, something must bring the child back (the collection, the next badge).
- **Badges and game elements help, a little.** The Sailer & Homner (2020) meta-analysis found small positive effects of gamification: cognitive g = .49, motivational g = .36, behavioural g = .25 [17]. Only the cognitive effect held up in the high-rigour studies [17]. A story frame ("game fiction") and social interaction mattered for behaviour [17].
  - **Design consequence:** use a story ("Help Dr. Norrie map your neighbourhood") and *in-person* social play (family, class). Do **not** use online social features, which would break the privacy rule.
- **Badges work when tied to real activity.** NPS Junior Paleontologist is a free booklet plus a badge, earned by doing the activities and mailing the booklet in or showing it to a ranger [18]. Between 14 July 2010 and 21 March 2019 the NPS handed out 122,841 booklets and 78,901 badges [18b].
  - **Design consequence:** our badges should be earned by doing a real test, never by tapping through screens.

### 2.2 NGSS standards the activities map to

Exact wording from nextgenscience.org unless noted.

| Band | Code | Statement (first sentence) | Our activities |
|---|---|---|---|
| Grade 2 | 2-PS1-1 | "Plan and conduct an investigation to describe and classify different kinds of materials by their observable properties." [5] | Scratch, Streak, Fizz, Magnet Sand, Rock Collection |
| Grade 2 | 2-ESS1-1 | "Use information from several sources to provide evidence that Earth events can occur quickly or slowly." [6] | Jump Quake, What's Under My Feet |
| Grade 2 | 2-ESS2-1 | "Compare multiple solutions designed to slow or prevent wind or water from changing the shape of the land." [7] | Jar Test extension (erosion tray) |
| Grade 3 | 3-LS4-1 | "Analyze and interpret data from fossils to provide evidence of the organisms and the environments in which they lived long ago." [8] | Fossil Finder |
| Grade 4 | 4-ESS1-1 | "Identify evidence from patterns in rock formations and fossils in rock layers to support an explanation for changes in a landscape over time." [9] | Layer Jar, Fossil Finder, What's Under My Feet |
| Grade 4 | 4-ESS2-1 | "Make observations and/or measurements to provide evidence of the effects of weathering or the rate of erosion by water, ice, wind, or vegetation." [9] | Super-Zoom Sand, Jar Test |
| Grade 4 | 4-ESS2-2 | "Analyze and interpret data from maps to describe patterns of Earth's features." [9] | What's Under My Feet (map) |
| Grade 4 | 4-ESS3-2 | "Generate and compare multiple solutions to reduce the impacts of natural Earth processes on humans." [9] | Jump Quake (teen extension) |
| Middle school | MS-ESS2-1 | "Develop a model to describe the cycling of Earth's materials and the flow of energy that drives this process." [10] | Rock Cycle trail through the Collection |
| Middle school | MS-ESS1-4 | "Construct a scientific explanation based on evidence from rock strata for how the geologic time scale is used to organize Earth's 4.6-billion-year-old history." [11] | What's Under My Feet (age of the unit), Layer Jar |
| Middle school | MS-ESS2-2 | "Construct an explanation based on evidence for how geoscience processes have changed Earth's surface at varying time and spatial scales." [11] | Super-Zoom Sand |
| Middle school | MS-ESS2-3 | "Analyze and interpret data on the distribution of fossils and rocks, continental shapes, and seafloor structures to provide evidence of the past plate motions." [11] | Teen challenge |
| Middle school | MS-ESS3-1 | "…how the uneven distributions of Earth's mineral, energy, and groundwater resources are the result of past and current geoscience processes." [12] | Magnet Sand (heavy minerals), Careers (critical minerals) |
| High school | HS-ESS1-5 | "Evaluate evidence of the past and current movements of continental and oceanic crust and the theory of plate tectonics to explain the ages of crustal rocks." [14] | Teen challenge |
| High school | HS-ESS2-5 | "Plan and conduct an investigation of the properties of water and its effects on Earth materials and surface processes." [13] | Jar Test, Salt Crystal |
| High school | HS-ESS3-1 | "Construct an explanation based on evidence for how the availability of natural resources, occurrence of natural hazards, and changes in climate have influenced human activity." [15] | Jump Quake + DYFI, Careers |

### 2.3 Programs worth linking to (outside links only, opened in the browser)

- **NPS Junior Paleontologist.** Free booklet in English and Spanish. A child mails the finished booklet to NPS (Denver) with a name and return address to get a badge, or checks in at a park [18]. That exchange is between the family and NPS, not the app.
- **NPS virtual programs.** The C&O Canal *Junior Geoscientist* virtual program covers what a volcanologist does and the rock types in your region [19]. Grand Canyon runs online Junior Ranger tracks for ages 4–7 and 8+ [19b]. There is also a *Junior Cave Scientist* booklet [19c].
- **Earth Science Week** (AGI): 11–17 October 2026, theme "Critical Minerals for a Thriving Society" [32]. **National Fossil Day:** Wednesday 14 October 2026 [32b]. Both fall in October every year and are natural moments for a teacher push.
- **GSA K-12** resources were written by geoscience teachers for teachers [28b]. **AGI Career Explorer** has resources for educators [29].

### 2.4 Citizen science: what a family can really join

| Project | Status | Fit |
|---|---|---|
| **USGS "Did You Feel It?"** | Active. The public describes shaking and USGS turns the reports into intensity maps. It had more than 2.8 million responses at the time of the USGS 20-year review [21]. | Teens; children with a parent. It is an outside USGS form, and the app only links to it. |
| **Smithsonian Fossil Atmospheres** (ginkgo stomata) | The Smithsonian says the experimental part **ended in 2022** and the team is now analysing data [22]. | **Do not present it as open.** It can be told as a true story of how volunteers helped. |
| **iNaturalist** | Open to ages 13 and up, or younger with parental permission [23]. | Teens only. For younger children, iNaturalist points to **Seek**, which keeps records on the device by default and needs no account [23b]. Common Sense Media notes that in Seek children do not share their own photos or locations [23c]. **Seek is the privacy model to copy.** |
| **MyShake** (phone seismic network) | A global smartphone network. Detection runs on the phone, and only triggers go to a server [24]. | Teens with a parent, as an outside app. |

### 2.5 What teens and young adults want: real careers, real money, real paths

- **Pay and jobs (US).** Median pay for geoscientists was **$99,240** in May 2024. Employment is projected to grow 3% from 2024 to 2034, with about 2,000 openings a year. There were about 25,100 jobs in 2024. Entry usually needs a bachelor's degree, and many positions need a state licence [25]. Related BLS pages: geological and petroleum technicians; mining and geological engineers [25].
- **Workforce gap.** AGI's 2019–2029 brief estimated that 27% of the workforce would retire by 2029, leaving a deficit of about 130,000 full-time geoscientists [26]. This projection is older and model-based, so the page must say "projected".
- **High-school preparation.** A university geophysics department advises chemistry, biology, physics and math, ideally at least through precalculus [43].
- **Competitions.**
  - **USESO** National Open Exam: open to any middle or high school student. Its training camp selects the US team [30].
  - **International Earth Science Olympiad** 2026: Turin, Italy, 20–27 August [30].
  - **Science Olympiad "Rocks & Minerals"**, Division B: identify and classify rocks and minerals. Competitors may bring a magnifier, one field guide and the 2026 national list [31]. The 2026 rules are on soinc.org [31].
- **Scholarships (college level).**
  - AGI **Next Horizons** First-Generation Geoscience Scholarship, $5,000 [27b].
  - AGI scholarship for advancing diversity, $5,000 [27].
  - GSA **On To the Future**: partial travel funding, registration and a year of membership for a student's first GSA Annual Meeting [28].
  - Amounts and deadlines change every year. The page must link to the source and show a "checked on" date.

### 2.6 Rules children and parents must know before collecting

- **National parks:** taking rocks, minerals or fossils is prohibited (36 CFR 2.1) [33].
- **California state parks and beaches:** 14 CCR §4307 prohibits removing rocks, minerals and paleontological features [34]. Rockhounding is allowed only where a unit permits it, never in swimming or boat-launch areas, and never for sale (§4611) [34b].
  - **The founder's own test beach rule:** in a state park, photograph, test and *leave it*. Elsewhere, follow the signs.
- **BLM land:** casual collecting of common rocks and minerals is generally allowed in reasonable amounts. There are special limits for petrified wood, and vertebrate fossils need a permit [35][35b].
  - **App rule:** the Collection is a collection of *photos and test results*. Collecting the rock itself is optional and depends on the place.

### 2.7 Safety facts for the activities

- **Borax:** poison centres report rashes, burns and eye irritation from borax slime [41].
  - **Design consequence:** our crystal activity uses **table salt**. Salt forms cubic halite crystals as water evaporates [40][40b].
- **Hot water:** dissolving salt goes faster in hot water. The Exploratorium's version is meant for adult help [40c]. The kid page says "ask a grown-up to pour".
- **Vinegar** is dilute acetic acid. It makes calcite fizz by giving off carbon dioxide, and the fizz is weaker than with the lab acid geologists use [38][38b].
  - Concrete and many bricks also fizz, so a fizz is a clue, not a proof [38].
- **Scratch test with glass:** use a thick glass bottle on a table, never a window or a hand-held glass. Adults hold the glass for children under 10. (This is a safety choice made in this design, not a sourced fact.)

### 2.8 Child-privacy rules (COPPA and the stores)

- **What counts as personal information.** COPPA covers it when collected from children under 13. It includes "a persistent identifier that can be used to recognize a user over time" and a photo, video or audio file "where such file contains a child's image or voice" [1].
- **The internal-operations exception.** A persistent identifier collected **solely** to support internal operations, with no other personal information, is exempt from prior parental consent [1].
- **A site with no personal information.** COPPA applies only to services that collect, use or disclose children's personal information. The FTC still recommends that child-directed sites post a privacy policy [1].
- **Mixed-audience sites.** They may age-screen in a neutral way, but may not block children from taking part altogether [1].
- **Volunteered information counts.** The Rule covers personal information a child *volunteers*, such as typing a name into a free-text box [1]. That is why kid pages must not send free text anywhere.
- **The amended Rule.** It took effect 23 June 2025, and the compliance deadline was **22 April 2026**. It adds separate parental consent before disclosing children's data to third parties [2][3]. Sending a child's face to an AI provider would be such a disclosure. Our design never sends one.
- **Apple Kids Category.** Apps in the Kids Category should not include third-party advertising or analytics or send data to third parties [4]. If the iOS wrapper ever lists in the Kids Category, the `/young/` rules below already satisfy this.

---

## 3. The no-collection design for `/young/`

The rule is simple to state and to test: **on any page under `/young/`, the phone sends nothing that identifies the phone or the child.**

| Today (adult app) | Under `/young/` | How |
|---|---|---|
| Install-number ping on page open | **Off.** No ping. | In `guard.js`/`common.js`: skip `/api/ping` when `location.pathname` starts with `/young/`. |
| "Say something" button | **Hidden** | Do not load `comment.js` on `/young/` pages. |
| `/api/ask` free text | **Off.** Questions are answered from the bundled offline Professor corpus, by tapping one of the listed questions, so there is no typing. | Reuse the `professor/` corpus. |
| Push-notification prompt | **Never shown** | Do not load the push code. |
| Photo ID sends photo + install number | **Photo sends with no install number.** | Client: send `id:"young"`. Server: meter `young` as one shared pool with its own daily ceiling (e.g. 150/day), separate from the 300 adult cap. |
| A person could appear in the photo | **"Put the rock in the box."** The client crops to a centre square before upload, so faces and backgrounds are cut away. The server prompt for `young` adds: if a person is visible, return `usable:false` and do not describe them. | `vision.js prepare()` already redraws on a canvas, so cropping is a few lines. |
| Map lookup sends coordinates (4 d.p., about 11 m) to Macrostrat | **Rounded to 2 d.p. (about 1 km)** before the request | `sense.js` / `vision.js nearby()` |
| Collection, ranks, notebook | **On the phone only** (IndexedDB for thumbnails, localStorage for ranks), included in `keep.js` backup | New keys `norrie.young.cards`, `norrie.young.ranks` |
| Child's name on a certificate | **Typed and printed on the phone. Never stored or sent.** | `window.print()` on a local page |
| Outside links (NPS, USGS DYFI, iNaturalist) | Shown with a **"Ask a grown-up first"** gate: one simple adult question before the link opens | Plain JS |

**Privacy page, §6 rewrite.** The draft below needs counsel's read before it goes live:

> *Young Geologists.* The Young Geologists pages are made for children and families. On those pages the app sends us nothing that identifies the phone or the person: no install number, no names, no messages, no location. A photo sent for a rock reading is cropped to the rock, sent without any number, used only to give the answer and not kept by us. The child's collection, badges and notebook stay on the phone.

**5-minute test.** A phone browser cannot show its own network traffic, so this check runs on a laptop. Open `drnorrie.org/young/` in desktop Chrome with DevTools → Network, or ask Claude to run a live network capture.
- Do: open three kid pages, take one photo ID, add a card.
- Pass: no request carries `norrie.iid`; no `/api/ping`, `/api/comment` or `/api/ask` call appears; the only `/api/vision` body has `"id":"young"`.

---

## 4. The section: Young Geologists

### 4.1 Home card (on the main home screen, top row, next to Identify)

> **🪨 Young Geologists**
> Every rock has a story. Find it.
> *12 adventures · your own rock collection · free forever*

(Kid pages may use icons and warm wording. The founder-facing text stays plain.)

**Hub page `/young/`:**
- Big button: **"What did I find?"** opens the camera and leads to the Collection.
- Two lanes:
  - **Explorers (6–12):** big pictures, one step per screen, read-aloud button (the phone's own speech engine, so no network).
  - **Field Crew (13–22):** the same activities plus "The real science" boxes, data, careers and challenges.
- My Collection · My Rank · For Grown-ups and Teachers.

**The story frame** (game fiction, [17]):
> "Dr. Norrie is a geologist. She has spent her life reading the stories hidden in rocks. Now she needs Young Geologists to find the stories near *your* home. Every rock you test is a page in your field book."

(Only "Dr. Norrie". No full name, anywhere, including alt text and metadata.)

### 4.2 Ranks and badges (all on the phone)

| Rank | How to earn it | Unlocks |
|---|---|---|
| **Pebble Finder** | First photo ID saved to the Collection | Collection page |
| **Rock Detective** | 3 different tests done (Scratch, Streak, Fizz, Magnet) | Printable Rock Detective card |
| **Crystal Keeper** | Salt Crystal grown and photographed on day 1 and day 3 | Crystal badge |
| **Junior Geologist** | 8 activities done + 5 cards in the Collection, including at least one igneous, one sedimentary and one metamorphic rock (the rock cycle, MS-ESS2-1 [10]) | **Printable Junior Geologist certificate "awarded by Dr. Norrie"** with the child's name typed locally |
| **Field Geologist** (Field Crew) | All 12 activities + one "real science" challenge (e.g. a DYFI report with a parent, or a Science Olympiad practice set) | Field Geologist certificate + Careers page highlight |
| **Dr. Norrie's Field Crew** (13–22) | Field Geologist + Careers page read + one plan written in the notebook ("my next step: USESO exam / college course / field camp") | Final certificate |

- Badges are earned by **doing** a test and recording the result. This matches how Junior Ranger badges are earned [18].
- Each badge screen states the true science fact learned. There are no streaks, no timers and no "you lost your streak" pressure.
- **Rock-cycle trail:** cards in the Collection are tagged igneous, sedimentary, metamorphic, mineral or fossil (from `kind` and the name). A ring diagram lights up each part of the rock cycle as the child finds one.

### 4.3 My Rock Collection

- **Fills from:** every successful photo ID (from the Explorer camera, or from `identify/` when the user taps "Add to my collection").
- **Card contents:**
  - from the vision answer: `plain_name`, `confidence_word`, `one_line`, `made_of`, `formed`;
  - from the child: the tests they did and their results, entered by tapping;
  - date, and an optional place word the child chooses ("Grandma's beach"), stored only on the phone;
  - a 160-px thumbnail.
- **Kid wording rule:** show `plain_name` big, then `one_line`. If `confidence_word` is "possible" or "uncertain", the card says: **"Mystery rock! Do the Scratch and Fizz tests to crack the case."** That is true, and it turns uncertainty into the next activity.
- **Storage:** IndexedDB, up to about 300 cards. Backed up through `keep.js`. Shared only with the phone's share sheet, as an image of the card.

### 4.4 The 12 activities

Each activity has: age band · what you need · steps · the science · the tool it reuses · NGSS · **5-minute founder test**.

---

#### A1. Rock Detective: what did I find?
- **Ages:** 6–22 (Explorers see the short answer; Field Crew also see candidates and percents).
- **Need:** a phone and any rock.
- **Steps:**
  1. Put the rock on a plain surface in daylight.
  2. Fill the box with the rock.
  3. Snap. Read the answer.
  4. Wet the rock and snap again if the app asks; wetting brings out colour.
  5. Tap **Add to my collection**.
- **Science:** geologists name rocks by what they are made of and how they formed. The answer shows both (`made_of`, `formed`).
- **Tool:** `vision.js` → `/api/vision` (v2). Bench on 20 labelled photos: about 17–18 of 20 right as the top answer.
- **NGSS:** 2-PS1-1 [5].
- **5-minute test:** photograph a basalt and a granite (or any two different stones from the garden).
  - Pass: each gives one plain name within ~10 s and the card saves.
  - Then turn on flight mode and open the Collection. Pass: both cards are still there.

#### A2. The Scratch Test: how hard is it?
- **Ages:** 6–12 with an adult for the glass step; 13+ alone.
- **Need:** your fingernail, a coin, a steel spoon or key, a thick glass bottle on a table.
- **Steps:**
  1. Find a fresh, clean corner of the rock.
  2. Try the fingernail. Did it leave a groove? (Rub to check it is a real groove, not just a mark.)
  3. No? Try the coin.
  4. Then the steel.
  5. Then try the rock on the glass bottle.
  6. Stop at the first thing that scratches. Tap the answer.
- **Science:** the Mohs scale ranks minerals by which scratches which. Classroom values: fingernail about 2–2.5, copper coin about 3–3.5, steel knife about 5–6, glass about 5–5.5 [36][36b]. The steps are not equal: each number up is not the same jump in hardness [36].
- **Tool:** `identify/` hardness question (`id:'h'`). The kid answer feeds the vision re-ask (`answers`), which already "weigh[s] them heavily and update[s]".
- **NGSS:** 2-PS1-1 [5].
- **5-minute test:** take a piece of quartz (a clear or white beach pebble) and a piece of chalk or soapstone.
  - Pass: the chalk is marked by a fingernail; the quartz scratches the bottle.
  - Pass: the app's result changes the candidates.

#### A3. The Streak Secret: what colour is its powder?
- **Ages:** 8–22.
- **Need:** the unglazed back of a white ceramic tile (check that it is rough and not shiny).
- **Steps:**
  1. Rub the rock hard across the back of the tile.
  2. Look at the powder line, not the rock.
  3. Pick the colour.
- **Science:** a mineral's powder colour is more reliable than its outside colour. Hematite gives reddish-brown whether it looks silver or red; pyrite gives black to dark grey [37][37b]. Use a fresh surface, because weathered skins can streak differently [37b].
- **Tool:** `identify/` streak question (`id:'s'`); `meteorite/` Streak test.
- **NGSS:** 2-PS1-1 [5].
- **5-minute test:** a rusty red stone, or a hematite tumble from a gift shop, on a tile back. Pass: red-brown line; the app picks "Red or red-brown" and the card records it.

#### A4. The Fizz Test: is there limestone in it?
- **Ages:** 6–22 (an adult hands out the vinegar for under-8s).
- **Need:** white vinegar, a spoon, a plate.
- **Steps:**
  1. Put the rock on the plate.
  2. Drop a few drops of vinegar on a fresh spot.
  3. Look closely, or with the Super-Zoom: tiny bubbles?
  4. Nothing? Scratch a little powder off and try again.
  5. Wash your hands and the rock.
- **Science:**
  - Vinegar (acetic acid) reacts with calcite. That gives off carbon dioxide gas, which is the bubbles [38][38b].
  - Geologists use stronger acid; vinegar is gentler and slower [38].
  - Concrete and many bricks also fizz [38], and dolomite fizzes only weakly, best as powder (also stated in the app's own key).
  - Fossil shells made of calcite fizz too, which is the basis of the KU "Fizzy Fossils" activity [38c].
- **Tool:** `identify/` fizz question; `loupe/` to see the bubbles.
- **NGSS:** 2-PS1-1 [5]; MS-ESS2-1 [10] (limestone as a sedimentary rock).
- **5-minute test:** vinegar on a piece of chalk, a seashell or a piece of concrete, then on a beach quartz pebble. Pass: the first fizzes and the second does not; both are recorded on their cards.

#### A5. Magnet Sand Hunt: iron from the beach
- **Ages:** 6–22.
- **Need:** a fridge magnet (stronger is better), a zip-lock bag, dry sand, white paper.
- **Steps:**
  1. Put the magnet inside the bag.
  2. Drag it through dry sand.
  3. Over white paper, pull the magnet out of the bag; the black grains fall onto the paper.
  4. Zoom in with Super-Zoom.
  5. **Bonus:** open the Compass and bring the pile of black grains near the top of the phone. Does the heading jump?
- **Science:**
  - Sand that sticks to a magnet usually contains **magnetite**, an iron-oxide mineral [39].
  - Not every black sand is magnetic. Some black volcanic beaches have little magnetite [39b], so "no stick" is a real result too.
  - The phone's compass is a magnetometer, which is why a magnetic rock disturbs it (the app's compass page warns about this for strike readings).
- **Tool:** `compass/` (magnetic heading), `loupe/`, and the magnet question in `identify/` and `meteorite/`.
- **NGSS:** 2-PS1-1 [5]; MS-ESS3-1 [12] (heavy minerals concentrate by waves, which is a resource story for teens).
- **5-minute test:** a teaspoon of the darkest streaks of sand on a local beach. Bag + magnet. Pass: grains collect. If none stick, that is a true result for that beach [39b]; try another dark streak. Then hold them near the phone in Compass: the heading moves several degrees.

#### A6. Super-Zoom Sand: a beach under the microscope
- **Ages:** 6–22.
- **Need:** a pinch of sand on white paper, the phone.
- **Steps:**
  1. Open Super-Zoom (the Loupe) and stack a sharp photo.
  2. Count 20 grains: clear or glassy (probably quartz), white and broken (shell bits), black (maybe magnetite), coloured.
  3. Tap the counts in.
  4. Ask yourself: are the grains rounded or sharp?
- **Science:**
  - Sand is broken-down rock, and its grains tell where it came from.
  - Rounded grains have been rolled a long way by water or wind. This is weathering and erosion, the subject of 4-ESS2-1 [9].
- **Tool:** `loupe/` (focus-stacking hand lens); counts stored like `lab/` point counting, in kid form.
- **NGSS:** 4-ESS2-1 [9]; MS-ESS2-2 [11].
- **5-minute test:** beach sand and playground sand side by side. Pass: the stacked image shows individual grains sharp enough to count; counts save to a card.

#### A7. Grow a Salt Crystal: make a mineral in your kitchen
- **Ages:** 6–22 (an adult pours hot water).
- **Need:** table salt, warm water, a shallow dark dish, a sunny or warm spot.
- **Steps:**
  1. Grown-up: stir salt into warm water until no more dissolves.
  2. Pour a thin layer into the dish.
  3. Photograph it on day 1, 2 and 3 with Super-Zoom.
  4. Look for tiny square boxes.
- **Science:**
  - As water evaporates, there is not enough water left to keep the salt dissolved, so it comes out as crystals [40].
  - Salt is the mineral **halite**, and its atoms pack into **cubes** [40b].
  - This is how evaporite rock layers form where seas dry up [40].
  - We use salt, **not borax**, because borax can burn skin and irritate eyes [41].
- **Tool:** `loupe/`; `journal/` for the day-by-day photos; Crystal Keeper badge.
- **NGSS:** 2-PS1-1 [5]; HS-ESS2-5 [13].
- **5-minute test:** set up the dish (about 3 minutes). Pass: the app saves day 1, reminds you on reopen ("Day 2: check your crystal"; this is a local reminder, not a push), and a day-3 photo completes the badge.

#### A8. What's Under My Feet? The rock map
- **Ages:** 8–22.
- **Need:** the phone, outdoors.
- **Steps:**
  1. Tap **Where am I standing?**
  2. Read the name of the rock unit mapped below you and its age.
  3. Tap the time ribbon: were dinosaurs alive then? Were there people?
- **Science:**
  - Geologists map rock units and give them ages. The geologic time scale organises Earth's 4.6-billion-year history [11].
  - **Truth note:** the map shows what is mapped *here*. A beach pebble may have been carried in by a river. The app's vision prompt already says this, and the kid page must say it too.
- **Tool:** Macrostrat lookup in `sense.js`/`today/`, with coordinates rounded to 2 d.p. under `/young/` (§3).
- **NGSS:** 4-ESS2-2 [9]; MS-ESS1-4 [11].
- **5-minute test:** at home (Ventura or Los Angeles). Pass: a unit name and an age appear in under 5 s; the ribbon places it correctly against the dinosaur era (66 Ma end-Cretaceous); a network capture shows only a 2-decimal latitude/longitude.

#### A9. The Layer Jar: build a cliff in a jar
- **Ages:** 6–22.
- **Need:** a clear jar with a lid, garden soil, water, a ruler.
- **Steps:**
  1. Fill the jar one-third with soil, then nearly full with water.
  2. Shake hard for a minute.
  3. Watch: sand drops first, then silt, and clay last [42c].
  4. After 1 minute, mark the sand line; after 2 hours, the rest [42].
  5. Type the layer heights into the app and get your soil's name.
- **Science:**
  - Heavy grains settle first. That is why rock layers sort by size, and why the oldest layer is usually at the bottom.
  - Layer percent = layer height ÷ total height × 100 [42][42b]. The home method tends to underestimate clay [42b], and the app says so.
- **Tool:** `soil/` (USDA texture triangle).
- **NGSS:** 2-ESS2-1 (extension: tray of soil, pour water, test ways to stop the erosion) [7]; 4-ESS1-1 [9]; HS-ESS2-5 [13].
- **5-minute test:** shake the jar and enter made-up heights (e.g. sand 10 mm, silt 8, clay 5). Pass: the triangle returns the correct texture class (loam for this example, which is about 43% sand, 35% silt and 22% clay; check it on the app's own triangle).

#### A10. Jump Quake: be the earthquake
- **Ages:** 6–22 (teens add the real USGS data).
- **Need:** the phone on the floor or a table.
- **Steps:**
  1. Put the phone flat and tap **Listen**.
  2. Jump next to it, then jump from farther away, then stamp lightly.
  3. Watch the wiggly line get smaller with distance.
  4. **Field Crew:** compare with a real earthquake trace and the USGS "Did You Feel It?" map (outside link, with the grown-up gate).
- **Science:**
  - A phone has an accelerometer, a motion sensor that can record shaking like a small seismometer. IRIS uses exactly this in a classroom lesson where students jump next to the sensor [24b].
  - The MyShake network uses phones to detect real earthquakes [24].
  - The public's "Did You Feel It?" reports help USGS map shaking [21].
- **Tool:** **New small page** (`devicemotion`, which the app already reads in `compass/` and `navigate/`). This is the only activity that needs new sensor code.
- **NGSS:** 2-ESS1-1 [6]; 4-ESS3-2 [9]; HS-ESS3-1 [15].
- **5-minute test:** phone on the floor, jump at 1 m, then at 3 m. Pass: two clearly different peaks on the trace, with the bigger one near; works in flight mode.

#### A11. Fossil Finder: who lived here long ago?
- **Ages:** 6–22.
- **Need:** a rock with a shell, leaf or bone pattern (or a seashell to practise on).
- **Steps:**
  1. Snap it with Rock Detective.
  2. If the app says *fossil*, look for the pattern: ribs, a spiral, a leaf vein.
  3. Do the Fizz Test: shell fossils of calcite fizz [38c].
  4. Ask: did this live in the sea or on land?
  5. **Rule:** in a national or state park, photograph it and leave it [33][34].
- **Science:**
  - Fossils show what lived long ago and in what environment. Sea shells found in rock on dry land mean the sea was once there. That is 3-LS4-1 [8] and the shell-over-plant example in 4-ESS1-1 [9].
  - **Field Crew link:** the NPS Junior Paleontologist booklet, free [18].
- **Tool:** `vision2.py` `kind:"fossil"`; `professor/` offline corpus for "what is a fossil".
- **NGSS:** 3-LS4-1 [8]; 4-ESS1-1 [9].
- **5-minute test:** photograph a seashell, then a fossil-shell rock if available (gift-shop brachiopods work). Pass: `kind` comes back fossil (or shell) and the card is tagged Fossil on the rock-cycle ring.

#### A12. Space Rock Check: did it fall from the sky?
- **Ages:** 8–22.
- **Need:** the rock, a magnet, the streak tile, a kitchen scale or a similar-sized ordinary pebble to compare weight.
- **Steps:** follow the app's existing 8 tests (Streak, Bubbles, Inside, Crust, Dents, Heft, Magnet, Where).
- **Science:** most "meteorite" finds are Earth rocks. The app's own vision prompt allows "meteorite candidate" only with a fusion crust, thumbprint hollows or metal flecks. The kid page must say plainly: "Most suspects turn out to be Earth rocks. That's still a great find!"
- **Tool:** `meteorite/` as it is, with a kid wrapper.
- **NGSS:** 2-PS1-1 [5].
- **5-minute test:** run a heavy dark beach pebble through it. Pass: the result says "Earth rock" with the reason (no fusion crust), and the card saves without a false "meteorite".

### 4.5 For Grown-ups and Teachers

- **No accounts, no class codes, no student data.** A teacher prints and teaches. Children's collections stay on their own (or the family's) phones.
- **One printable page per activity**, generated on the phone with `window.print()`. Each page has:
  1. Title, ages, time (15–45 min), NGSS code(s) from §2.2.
  2. Materials list, with the safety line in bold (glass held by adult, vinegar wash-up, salt not borax [41], collecting rules [33][34]).
  3. Steps in the same words the child sees.
  4. "What's happening" (the science paragraph, with its source).
  5. Three discussion questions and one exit question. Example for A9: "Which layer settled first, and why?"
  6. "Do it in the app": a QR code to `/young/a9`. The QR code is drawn locally, so no tracking parameters.
- **Class planner:** the Explorer path as a 6-week unit for grades 2–4 and a 4-week unit for middle school, with the matching NGSS codes. October suggestion: tie the unit to **Earth Science Week** and **National Fossil Day** [32][32b].
- **Class use and the camera allowance:** the page tells teachers plainly that the question key is unlimited and offline, and that the camera reading is shared. "Use one teacher phone for camera readings, and let the class use the question key."
- **Parent note:** what the app sends (nothing from these pages, apart from a cropped rock photo with no number), where to find the collection backup, and the collecting rules.

### 4.6 Careers page (Field Crew, ages 13–22)

Plain, true, with sources and a "checked on" date.

1. **"What do geologists actually do?"** Six real jobs, one paragraph each:
   - hydrogeologist (finding and protecting groundwater);
   - engineering geologist (making slopes, dams and foundations safe);
   - environmental geologist (cleaning up land and water);
   - mineral and critical-minerals geologist (the 2026 Earth Science Week theme [32]);
   - volcano and earthquake scientist;
   - paleontologist.
   - Link each to AGI's Career Explorer [29].
2. **The money and the jobs:** median pay $99,240 (May 2024), 3% projected growth 2024–2034, about 2,000 openings a year, usually a bachelor's degree, and often a state licence [25]. AGI's older projection of a large retirement-driven shortage [26] is shown as "projected".
3. **What to take in high school:** chemistry, biology, physics, math through precalculus [43]; any earth-science or environmental course; a summer field trip or museum volunteering.
4. **Compete:** USESO National Open Exam (middle and high school) → training camp → US team for the International Earth Science Olympiad (2026: Turin, 20–27 Aug) [30]. Science Olympiad Rocks & Minerals (Div B/C) [31], with the app's Scratch, Streak and Fizz pages as practice.
5. **Real data now:** USGS "Did You Feel It?" [21], iNaturalist at 13+ [23], MyShake [24], Macrostrat (already inside the app).
6. **Paying for college:** AGI scholarships page [27], Next Horizons first-generation $5,000 [27b], GSA On To the Future for a first conference [28]. Each is a live link with "check the current deadline".
7. **Dr. Norrie's advice:** a short line from Dr. Norrie herself, *only if she writes or approves it*. Nothing is put in her mouth.

---

## 5. Ranking: impact vs build effort

Impact: 1–5, how much it moves a child to come back and learn. Effort: developer days.

| Rank | Item | Impact | Effort | One day? |
|---|---|---|---|---|
| 1 | §3 no-collection rule (client) | Gate | 0.5 | **Yes** |
| 2 | §3 server "young" pool, no id, crop + no-person prompt | Gate | 0.5 | **Yes** |
| 3 | A1 Rock Detective + §4.3 Collection | 5 | 1 | **Yes** |
| 4 | Hub `/young/` + home card + §4.2 ranks (local) | 4 | 0.5 | **Yes** |
| 5 | A2 Scratch, A3 Streak, A4 Fizz (lift key text, kid words) | 4 | 0.5 | **Yes** |
| 6 | A5 Magnet Sand (uses Compass) | 4 | 0.25 | **Yes** |
| 7 | A7 Salt Crystal (multi-day, local reminder) | 4 | 0.5 | Yes, with item 6 |
| 8 | A11 Fossil Finder (vision `fossil` + Fizz) | 4 | 0.25 | Yes |
| 9 | A12 Space Rock Check (wrap `meteorite/`) | 3 | 0.25 | Yes |
| 10 | A8 What's Under My Feet (rounded coords + time ribbon) | 4 | 0.75 | Next day |
| 11 | A9 Layer Jar (wrap `soil/`) | 3 | 0.5 | Next day |
| 12 | A6 Super-Zoom Sand (wrap `loupe/` + counter) | 3 | 0.5 | Next day |
| 13 | A10 Jump Quake (new `devicemotion` trace page) | 5 | 1 | No |
| 14 | §4.6 Careers page (writing + sources) | 4 (teens) | 0.5 | Yes, writing only |
| 15 | §4.5 printable lesson sheets × 12 | 4 (teachers) | 2 | No |
| 16 | Certificates (local print) | 3 | 0.25 | Yes |
| 17 | Read-aloud (phone speech) + 11 languages through `i18n.js` | 4 | 2–3 | No |
| 18 | Privacy page §6 rewrite | Gate | counsel | Founder/counsel |

**Day 1 (one builder):** items 1–9 + 16. That gives a working section with the Collection, 7 activities, ranks and certificates, all no-collection.
**Day 2:** items 10–12, 14.
**Days 3–5:** items 13, 15, 17.
**Launch gate:** item 18 signed off, and the §3 network test passed.

---

## 6. Open points for the founder

1. **Counsel read** of the §3 rules and the privacy §6 text before `/young/` is linked from the home screen.
2. **Dr. Norrie's own words:** would she record or write one line per lane (Explorers and Field Crew)? Nothing will be attributed to her that she has not approved.
3. **Kid pool ceiling:** a proposed 150 camera readings a day for all children combined. This is a cost decision, and the question key stays unlimited either way.

---

## Sources

1. FTC, *Complying with COPPA: Frequently Asked Questions* (A.3, A.10, C.1, C.5, D.4, D.6, F.1, I.2). https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions
2. Federal Register, *Children's Online Privacy Protection Rule*, 22 Apr 2025. https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
3. The Toy Association, "Updated COPPA Rule requirements take effect April 22" (2026). https://www.toyassociation.org/PressRoom2/News/2026-News/updated-coppa-rule-requirements-take-effect-april-22.aspx
4. Apple Developer News, Kids Category guideline update. https://developer.apple.com/news/?id=06032019j
5. NGSS 2-PS1-1. https://www.nextgenscience.org/pe/2-ps1-1-matter-and-its-interactions
6. NGSS 2-ESS1-1. https://www.nextgenscience.org/pe/2-ess1-1-earths-place-universe
7. NGSS 2-ESS2-1. https://www.nextgenscience.org/pe/2-ess2-1-earths-systems
8. NGSS 3-LS4-1. https://www.nextgenscience.org/pe/3-ls4-1-biological-evolution-unity-and-diversity
9. NGSS Grade 4, Earth's Systems (4-ESS1-1, 4-ESS2-1, 4-ESS2-2, 4-ESS3-2). https://www.nextgenscience.org/topic-arrangement/4earths-systems-processes-shape-earth
10. NGSS MS Earth's Systems (MS-ESS2-1). https://www.nextgenscience.org/topic-arrangement/msearths-systems
11. NGSS MS History of Earth (MS-ESS1-4, MS-ESS2-2, MS-ESS2-3). https://www.nextgenscience.org/topic-arrangement/mshistory-earth
12. NGSS MS-ESS3-1. https://www.nextgenscience.org/pe/ms-ess3-1-earth-and-human-activity
13. NGSS HS Earth's Systems (HS-ESS2-3, -5, -6, -7). https://www.nextgenscience.org/topic-arrangement/hsearths-systems
14. NGSS HS-ESS1-5. https://www.nextgenscience.org/pe/hs-ess1-5-earths-place-universe
15. NGSS HS-ESS3-1. https://www.nextgenscience.org/pe/hs-ess3-1-earth-and-human-activity
16. Hidi & Renninger (2006), The four-phase model of interest development, *Educational Psychologist* 41(2). https://www.tandfonline.com/doi/abs/10.1207/s15326985ep4102_4
16b. Rotgans & Schmidt (2017), situational and individual interest in primary school. https://pmc.ncbi.nlm.nih.gov/articles/PMC5839644
17. Sailer & Homner (2020), The gamification of learning: a meta-analysis, *Educational Psychology Review* 32, 77–112. https://link.springer.com/article/10.1007/s10648-019-09498-w
18. NPS, Junior Paleontologist. https://www.nps.gov/subjects/fossils/junior-paleontologist.htm
18b. NPS, Park Paleontology, Spring 2019 (Junior Paleontologist counts). https://www.nps.gov/articles/park-paleo-spring-2019-jrpaleo.htm
19. NPS C&O Canal, Junior Geoscientist virtual program. https://www.nps.gov/choh/learn/kidsyouth/junior-geoscientist.htm
19b. NPS Grand Canyon, Online Junior Ranger ages 8 and up (and 4–7). https://home.nps.gov/grca/learn/kidsyouth/online-junior-ranger-ages-8-and-up.htm
19c. NPS, Junior Cave Scientist program. https://home.nps.gov/subjects/caves/junior-cave-scientist-program.htm
21. USGS, Did You Feel It? https://earthquake.usgs.gov/data/dyfi/ and the 20-year review: https://pubs.usgs.gov/publication/70210212
22. Smithsonian, Fossil Atmospheres. https://www.si.edu/fossil-atmospheres
23. iNaturalist Help, account for a child under 13. https://help.inaturalist.org/en/support/solutions/articles/151000216150-how-can-i-make-an-account-for-my-child-who-is-under-13-years-of-age-
23b. Seek Privacy Policy. https://www.inaturalist.org/pages/seek_privacy_policy
23c. Common Sense Media, Seek by iNaturalist review. https://www.commonsensemedia.org/app-reviews/seek-by-inaturalist
24. Real-world accelerometer data quality in MyShake (arXiv 2407.03570). https://arxiv.org/pdf/2407.03570
24b. IRIS, Exploring three-component seismic data with accelerometers. https://www.iris.edu/hq/inclass/lesson/exploring_threecomponent_seismic_data_with_accelerometers
25. US BLS, Occupational Outlook Handbook: Geoscientists. https://www.bls.gov/ooh/life-physical-and-social-science/geoscientists.htm
26. AGI Geoscience Currents, Employment projections 2019–2029. https://www.americangeosciences.org/static/files/profession/geoscience-currents/DB_2020-025_EmploymentProjections2019-2029.pdf
27. AGI Scholarships. https://www.americangeosciences.org/workforce-excellence/scholarships
27b. AGI Next Horizons First-Generation Scholarship. https://profession.americangeosciences.org/collections/scholarships/nexthorizons/
28. GSA On To the Future. https://www.geosociety.org/otf
28b. GSA K-12 educators. https://www.geosociety.org/what-we-do/k-12-educators
29. AGI Career Explorer, educators. https://careerexplorer.americangeosciences.org/educators/
30. United States Earth Science Organization (USESO). https://useso.org and FAQ https://useso.org/?p=296
31. Science Olympiad Division B Rules 2026. https://www.soinc.org/sites/default/files/uploaded_files/Science_Olympiad_Div_B_Rules_2026_for_Web_Secured.pdf and NC Science Olympiad, Rocks & Minerals: https://ncscienceolympiad.ncsu.edu/resources/middle-school/rocks-minerals
32. AGI, Earth Science Week 2026 theme. https://www.americangeosciences.org/news/press-releases/2026-january-earth-science-week-2026-theme/
32b. NPS, National Fossil Day 2026 artwork (14 Oct 2026). https://www.nps.gov/subjects/fossils/national-fossil-day-2026-artwork.htm
33. NPS, Rock Hunting Guidance (36 CFR 2.1). https://www.nps.gov/subjects/policy/upload/Rock_Hunting_Guidance.pdf
34. 14 CCR §4307 Geological Features. https://regulations.justia.com/states/california/title-14/division-3/chapter-1/section-4307
34b. 14 CCR §4611 Rockhounding. https://law.cornell.edu/regulations/california/14-CCR-4611
35. BLM, Can I Keep This? https://www.blm.gov/learn/can-i-keep-this
35b. BLM, Collecting fossils. https://www.blm.gov/programs/paleontology/collecting-fossils
36. Maine Geological Survey, hardness activity. https://apps.web.maine.gov/dacf/mgs/education/lessons/act20.pdf
36b. Univ. of Notre Dame, Mohs scale lab sheet. https://www3.nd.edu/~cneal/planetearth/Lab-Mineral-ID/MOH.pdf
37. Geology.com, The Streak Test. https://geology.com/minerals/streak-test.shtml
37b. Perkins et al., *Mineralogy*, 3.4.04 Streak (LibreTexts). https://geo.libretexts.org/Bookshelves/Geology/Mineralogy_(Perkins_et_al.)/03%3A_Mineral_Properties/3.04%3A_Mineral_Appearance/3.4.04%3A_Streak
38. Geology.com, The Acid Test. https://geology.com/minerals/acid-test.shtml
38b. University of Minnesota, Common Minerals: Calcite. https://commonminerals.esci.umn.edu/minerals-f/calcite-and-aragonite
38c. University of Kansas Biodiversity Institute, Fizzy Fossils. https://biodiversity.ku.edu/sites/biodiversity/files/files/FizzyFossils.pdf
39. University of Hawaiʻi at Mānoa, Exploring Our Fluid Earth (sand and magnetite). https://www.manoa.hawaii.edu/exploringourfluidearth/node/1189
39b. Popular Science, "Uncovering a natural (magnetic) attraction". https://www.popsci.com/diy/article/2004-07/uncovering-natural-magnetic-attraction/
40. NC Department of Environmental Quality, Evaporite Basins at Home. https://deq.nc.gov/education-outreach/geology-ms-activity-evaporitebasinsathome/download
40b. Scientific American, Salt Sculpture Stalactites. https://www.scientificamerican.com/article/salt-sculpture-stalactites/
40c. Exploratorium, Salt sculpture activity. https://annex.exploratorium.edu/cooking/seasoning/kitchen/activity-saltsculpture.html
41. National Capital Poison Center, Is homemade slime safe? https://www.poison.org/articles/is-homemade-slime-safe-borax-burns-rashes-and-ingestion
42. Clemson HGIC, Soil texture analysis: the jar test. https://hgic.clemson.edu/factsheet/soil-texture-analysis-the-jar-test/
42b. Oregon State University Extension, jar test. https://extension.oregonstate.edu/node/139461
42c. NC DEQ, Sediment jar activity. https://deq.nc.gov/energy-mineral-and-land-resources/erosion-and-sediment-control/esc-education/sediment-jar-activity-sheet-0/open
43. University of Houston, Preparation for a geosciences career. https://uh.edu/~jbutler/geophysics/preparation.html

*App facts (allowances, fields, endpoints, what is sent) come from the source files named in each line: `www/privacy/index.html`, `www/identify/index.html`, `www/meteorite/index.html`, `www/comment.js`, `www/share.js`, `www/keep.js`, `live/vision.js`, `live/vision2.py`, `live/norrie_api.py`, read 24 Nov 2026.*
