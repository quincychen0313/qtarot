# Natal Core Validation Record

Validation date: 2026-09-02

## Astrodoor golden fixture

`node tests/core.test.js` passes the public Astrodoor reference for 1972-03-13 15:00, 121°30′ E / 25°03′ N, GMT+8, Tropical, Geocentric, True Nodes, Placidus.

The locked checks cover:

- Four angles
- Twelve Placidus cusps
- Ten planetary positions, houses, and retrograde states
- True North/South Nodes, Part of Fortune, and Vertex
- Mercury in House 9 rather than Equal-House 8
- Astrodoor-style aspect-orb boundaries
- IANA and explicit-offset equivalence for Taipei
- DST gaps and repeated local times
- Fractional UTC offsets
- 0°/360° house wrapping and exact-cusp assignment
- Fail-closed engine behavior
- Full-day unknown-time scans and six-hour approximate-time scans
- Moon sign uncertainty across a calendar date
- Removal of time-dependent houses, angles, Part of Fortune, and Vertex
- Stable-only aspects across the entire selected range

## Independent 1,000-chart cross-check

A deterministic sample of 1,000 charts from 1900–2100, latitudes -50° to +50°, and longitudes -180° to +180° was compared against Swiss Ephemeris 2.10.03 during development. Swiss Ephemeris is not bundled with or required by the app.

Maximum circular differences found:

| Quantity | Maximum difference |
| --- | ---: |
| Ascendant | 0.068′ |
| Midheaven | 0.037′ |
| Placidus cusps | 0.068′ |
| True lunar node | 0.940′ |
| Vertex | 0.203′ |
| Planetary longitude | 1.170′ |

The small planetary maximum reflects the documented compact-model accuracy of Astronomy Engine. The reference Astrodoor chart remains within the displayed-minute tolerance and all house assignments match.

## v9 professional and forecasting checks

`node tests/professional-core.test.js` validates 18 professional-layer invariants, including all 12 house analyses, traditional rulers, chart ruler, dignity state, canonical metadata, explicit-orb synastry, and reciprocal Placidus overlays.

`node tests/prediction-core.test.js` validates 25 forecasting invariants using the locked 1972 Taipei natal chart. The 2026 test resolves 35 exact seven-day transit events, a 54.473-year secondary progression, a 53.4941° solar arc, three lunar returns in 90 days, four global eclipse events, and the solar return at `2026-03-13T09:29:52.969Z` with a solar-longitude residual of `0.000195°`.

`node tests/ui-static.test.js` validates 46 production UI connections, including professional detail panels, permanent rectification provenance, formal synastry, exact transits, secondary progressions, solar arcs, solar/lunar returns, eclipses, dependency order, and removal of fabricated daily scores.
