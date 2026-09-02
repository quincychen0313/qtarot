# qZodiac v9 — Professional Astrology Engine

qZodiac is a responsive bilingual Western astrology web app. Version 9 adds solar arc directions, exact lunar returns, and global eclipse forecasting to the exact transits, secondary progressions, solar returns, professional natal data, synastry, and rectification layers introduced in v7–v8.

## Natal calculation status

The completed natal core provides:

- Tropical, geocentric Sun–Pluto positions
- Placidus house cusps and correct wrap-safe house assignment
- ASC, DES, MC, and IC
- True North and South lunar nodes
- Sect-aware Part of Fortune
- Vertex
- Major natal aspects with a versioned Astrodoor-style orb profile
- IANA historical time-zone conversion for built-in cities
- Hong Kong birth, synastry, and return-chart location using `Asia/Hong_Kong`, including historical daylight-saving rules
- Explicit errors for ambiguous or nonexistent daylight-saving times
- Fail-closed behavior when the astronomy engine is unavailable
- Exact, approximate-range, and birth-time-unknown calculation modes
- Manual/event rectification mode with confidence, evidence notes, explicit acknowledgement, and permanent provenance badges
- Planet speeds plus applying/separating aspect state

The chart wheel renders unequal Placidus cusps. Five detail panels provide the same information density as a professional chart result page:

- Overview and chart ruler
- Complete planetary positions, houses, motion and essential dignity
- Twelve cusps, traditional/modern rulers, Almuten and occupants
- Major aspects, explicit orbs and applying/separating state
- Angles, True Nodes, Part of Fortune and Vertex

The professional layer also produces element, modality, polarity, sect, dignity, dispositorship and calculation-provenance metadata.

## Calculation engine

Planetary longitudes are calculated locally with Astronomy Engine 2.1.19. The library is based on VSOP87 and NOVAS models and is designed for approximately ±1 arcminute accuracy. The Placidus geometry, house assignment, true-node derivation, Part of Fortune, Vertex, time conversion, and aspect filtering are implemented in `astro-core.js`.

The calculation metadata is fixed and returned with every chart:

- Zodiac: Tropical
- Center: Geocentric
- Houses: Placidus
- Lunar node: True Node
- Orb profile: `astrodoor-page-2026-09-01`

No fabricated chart is generated if the engine or input is invalid.

## Birth-time certainty and rectification

The birth form supports four levels of certainty:

- Exact time: calculates the complete Placidus chart.
- Approximate range: scans the selected six-hour range in 15-minute steps.
- Completely unknown: scans the full local birth date in 15-minute steps.
- Rectified candidate: calculates a complete possible chart after the user records the method, confidence and evidence; every time-dependent result is permanently marked as rectified.

Approximate and unknown modes do not publish a single Ascendant, MC, house placement, Part of Fortune, Vertex, or sect. They return planetary ranges, possible Moon signs, possible Rising signs for approximate ranges, True Nodes, and only those natal aspects that remain valid throughout every sampled instant. Nonexistent DST instants are skipped; repeated instants are evaluated in both offsets.

## Astrodoor regression reference

The fixture in `tests/astrodoor-1972-03-13.json` records the public Astrodoor result for:

- 1972-03-13 15:00 local time
- 121°30′ E, 25°03′ N
- GMT+8 / `Asia/Taipei`
- Tropical, Geocentric, True Nodes, Placidus

Critical locked results include:

- ASC Leo 13°11′
- MC Taurus 9°55′
- Mercury Aries 11°02′ in House 9
- True North Node Aquarius 4°16′ in House 6
- Part of Fortune Cancer 13°27′ in House 11
- Vertex Sagittarius 9°45′ in House 4

Run the automated regression suite with:

```bash
node tests/core.test.js
```

The suite also checks all 12 house cusps, all 10 planets and houses, retrograde states, the special points, IANA/DST handling, fractional UTC offsets, 0°/360° wrapping, cusp assignment, aspect-orb boundaries, and engine failure behavior.

It additionally verifies full-day unknown-time mode, Moon sign changes across a date, six-hour approximate ranges, the removal of houses/angles/Fortune/Vertex, possible Rising signs, and stable-only aspects.

## Forecasting engine

Daily transits compare current ephemeris positions with the user’s natal planets, angles and True Node. The dedicated Forecast page adds:

- Exact major transit-event solving over 7, 30, or 90 days
- Six-hour bracketing followed by bisection to one-minute time tolerance
- Secondary progressions using the day-for-a-year method and a 365.2425-day tropical year
- Progressed-to-natal aspects with a strict 1.5° orb
- Tropical geocentric solar returns solved to the exact natal Sun longitude
- User-selectable solar-return location and a full Placidus return chart
- Solar arc directions based on the secondary-progressed Sun arc
- Directed planets, angles and True Node with a strict 1° aspect orb
- Exact lunar returns over the next 90 days, including return ASC and MC for the selected location
- Global solar and lunar eclipse search using the astronomy engine’s eclipse solver
- Eclipse kind, obscuration, peak time, tropical longitude, natal-house placement and natal triggers within 3°
- Permanent rectification provenance on every dependent forecast result

Daily and weekly results include explicit orb and applying/separating state; fabricated lucky scores and seeded prose have been removed.

## Formal synastry

Formal synastry calculates all A×B cross-aspects inside explicit per-point orb limits and reciprocal A-in-B/B-in-A Placidus house overlays. It deliberately avoids an opaque “destiny percentage.”

## Current boundary

This browser build does not yet include fixed stars, Arabic Parts beyond Fortune, mundane ingress charts, electional search, primary directions, astrocartography, or a server-side Swiss Ephemeris Professional API. These belong to subsequent engine releases and must not be presented as already implemented.

## Run or deploy

Upload the entire extracted `qzodiac` folder to the desired Hostinger document root. No build command is required. Keep these scripts in this order at the end of `index.html`:

1. `vendor/astronomy.browser.min.js`
2. `astro-core.js`
3. `professional-core.js`
4. `prediction-core.js`
5. `app.js`

## Third-party software

Astronomy Engine 2.1.19 is distributed under the MIT License. Its license is included at `vendor/ASTRONOMY-ENGINE-LICENSE.txt`.
