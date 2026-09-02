const assert = require('node:assert/strict');
const fixture = require('./astrodoor-1972-03-13.json');
const Astronomy = require('../vendor/astronomy.browser.min.js');
const NatalCore = require('../astro-core.js');
const ProfessionalCore = require('../professional-core.js');

function displayTuple(longitude) {
  const parts = NatalCore.astrodoorDisplayParts(longitude);
  return [parts.signIndex, parts.degree, parts.minute];
}

function assertDisplay(longitude, expected, label) {
  assert.deepEqual(displayTuple(longitude), expected, `${label} should match Astrodoor to the displayed arcminute`);
}

function assertWithinDisplayedMinute(longitude, expected, label) {
  const expectedStart = expected[0] * 30 + expected[1] + expected[2] / 60;
  const expectedEnd = expectedStart + 1 / 60;
  const value = NatalCore.normalize(longitude);
  const below = Math.abs(NatalCore.signedAngle(value - expectedStart));
  const above = Math.abs(NatalCore.signedAngle(value - expectedEnd));
  const inside = NatalCore.normalize(value - expectedStart) < 1 / 60;
  assert.ok(inside || Math.min(below, above) <= 1 / 60, `${label} should be within one arcminute of Astrodoor's displayed value`);
}

const reference = NatalCore.calculate(fixture.input, Astronomy);
assert.deepEqual(reference.settings, { ...fixture.settings, orbProfile: 'astrodoor-page-2026-09-01' });
assert.equal(reference.date.toISOString(), '1972-03-13T07:00:00.000Z');
assert.equal(reference.timeZone.id, 'Asia/Taipei');
assert.equal(reference.timeZone.offsetMinutes, 480);
assert.equal(reference.sect, 'day');
assert.equal(reference.fallback, false);
assert.equal(reference.points.length, 10);
assert.equal(reference.specialPoints.length, 8);
assert.equal(reference.houses.length, 12);

const specialByKey = Object.fromEntries(reference.specialPoints.map(point => [point.key, point]));
for (const [key, expected] of Object.entries(fixture.angles)) assertDisplay(specialByKey[key].longitude, expected, key);
fixture.houses.forEach((expected, index) => assertDisplay(reference.houses[index], expected, `House ${index + 1}`));

const pointByKey = Object.fromEntries(reference.points.map(point => [point.key, point]));
for (const [key, expected] of Object.entries(fixture.points)) {
  assertWithinDisplayedMinute(pointByKey[key].longitude, expected.position, key);
  assert.equal(pointByKey[key].house, expected.house, `${key} house`);
  assert.equal(pointByKey[key].retrograde, expected.retrograde, `${key} retrograde state`);
}
for (const [key, expected] of Object.entries(fixture.specialPoints)) {
  assertDisplay(specialByKey[key].longitude, expected.position, key);
  assert.equal(specialByKey[key].house, expected.house, `${key} house`);
}

assert.equal(pointByKey.Mercury.house, 9, 'Placidus regression: Mercury must be in House 9, not Equal-House 8');
assert.ok(Math.abs(reference.asc - 133.1875) < 1 / 60, 'Ascendant must be within one arcminute of the reference');
assert.ok(Math.abs(reference.mc - 39.9185) < 1 / 60, 'MC must be within one arcminute of the reference');

const explicitOffset = NatalCore.calculate({ ...fixture.input, timezoneId: null }, Astronomy);
assert.ok(Math.abs(explicitOffset.asc - reference.asc) < 1e-8, 'GMT+8 and Asia/Taipei must resolve to the same instant');

const fractionalOffset = NatalCore.resolveBirthTime({ date: '2026-01-01', time: '12:00', timezone: 5.5 });
assert.equal(fractionalOffset.date.toISOString(), '2026-01-01T06:30:00.000Z');
const hongKongStandard = NatalCore.resolveBirthTime({ date: '1972-03-13', time: '12:00', timezoneId: 'Asia/Hong_Kong' });
const hongKongSummer = NatalCore.resolveBirthTime({ date: '1972-07-01', time: '12:00', timezoneId: 'Asia/Hong_Kong' });
const hongKongModern = NatalCore.resolveBirthTime({ date: '2026-07-01', time: '12:00', timezoneId: 'Asia/Hong_Kong' });
assert.equal(hongKongStandard.timeZone.offsetMinutes, 480, 'Hong Kong standard time in March 1972 must be UTC+8');
assert.equal(hongKongSummer.timeZone.offsetMinutes, 540, 'Hong Kong summer time in July 1972 must be UTC+9');
assert.equal(hongKongModern.timeZone.offsetMinutes, 480, 'Modern Hong Kong time must be UTC+8');
assert.throws(
  () => NatalCore.resolveBirthTime({ date: '2024-03-10', time: '02:30', timezoneId: 'America/New_York' }),
  error => error.code === 'NONEXISTENT_LOCAL_TIME',
  'DST spring-forward gaps must fail closed',
);
assert.throws(
  () => NatalCore.resolveBirthTime({ date: '2024-11-03', time: '01:30', timezoneId: 'America/New_York' }),
  error => error.code === 'AMBIGUOUS_LOCAL_TIME' && error.candidates.length === 2,
  'Repeated DST times must require disambiguation',
);
const earlier = NatalCore.resolveBirthTime({ date: '2024-11-03', time: '01:30', timezoneId: 'America/New_York', timeDisambiguation: 'earlier' });
const later = NatalCore.resolveBirthTime({ date: '2024-11-03', time: '01:30', timezoneId: 'America/New_York', timeDisambiguation: 'later' });
assert.equal(later.date.getTime() - earlier.date.getTime(), 3600000);

const crossingHouses = Array.from({ length: 12 }, (_, index) => NatalCore.normalize(350 + index * 30));
assert.equal(NatalCore.assignHouse(359, crossingHouses), 1);
assert.equal(NatalCore.assignHouse(20, crossingHouses), 2, 'A cusp point belongs to the following house');

const exactBoundary = NatalCore.calculateAspects([{ key: 'Sun', longitude: 0 }, { key: 'Moon', longitude: 10 }]);
assert.equal(exactBoundary.length, 1);
assert.equal(exactBoundary[0].key, 'conjunction');
assert.equal(exactBoundary[0].actualOrb, 10);
assert.equal(NatalCore.calculateAspects([{ key: 'Sun', longitude: 0 }, { key: 'Moon', longitude: 10.0001 }]).length, 0);
assert.equal(NatalCore.calculateAspects([{ key: 'Mercury', longitude: 0 }, { key: 'Venus', longitude: 20 }]).length, 0, 'Non-aspects must not be forced into the nearest aspect');
assert.throws(() => NatalCore.calculate(fixture.input, null), error => error.code === 'ENGINE_UNAVAILABLE');

const unknownTime = NatalCore.calculateUncertain({
  ...fixture.input, time: undefined, timeMode: 'unknown',
}, Astronomy);
assert.equal(unknownTime.timeKnown, false);
assert.equal(unknownTime.timeMode, 'unknown');
assert.equal(unknownTime.asc, null);
assert.equal(unknownTime.mc, null);
assert.deepEqual(unknownTime.houses, []);
assert.deepEqual(unknownTime.specialPoints.map(point => point.key), ['TrueNode', 'SouthNode']);
assert.ok(unknownTime.points.every(point => point.house === null));
assert.equal(unknownTime.uncertainty.start, '00:00');
assert.equal(unknownTime.uncertainty.end, '23:59');
assert.deepEqual(unknownTime.uncertainty.possibleAscendantSigns, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
assert.equal(unknownTime.uncertainty.moonSignConfirmed, true);
assert.ok(unknownTime.aspects.every(aspect => aspect.stableAcrossRange && !['Ascendant', 'Midheaven', 'Fortune', 'Vertex'].includes(aspect.a.key) && !['Ascendant', 'Midheaven', 'Fortune', 'Vertex'].includes(aspect.b.key)));

const moonCrossing = NatalCore.calculateUncertain({
  ...fixture.input, date: '1972-03-14', time: undefined, timeMode: 'unknown',
}, Astronomy);
assert.equal(moonCrossing.uncertainty.moonSignConfirmed, false);
assert.deepEqual(moonCrossing.points.find(point => point.key === 'Moon').possibleSignIndices, [10, 11]);

const approximateEvening = NatalCore.calculateUncertain({
  ...fixture.input, time: undefined, timeMode: 'approximate', timeRangeStart: '18:00', timeRangeEnd: '23:59',
}, Astronomy);
assert.equal(approximateEvening.timeMode, 'approximate');
assert.deepEqual(approximateEvening.uncertainty.possibleAscendantSigns, [5, 6, 7, 8]);
assert.deepEqual(approximateEvening.houses, []);
assert.throws(
  () => NatalCore.calculateUncertain({ ...fixture.input, timeMode: 'approximate', timeRangeStart: '18:00', timeRangeEnd: '12:00' }, Astronomy),
  error => error.code === 'INVALID_TIME_RANGE',
);

global.Astronomy = Astronomy;
global.window = { Astronomy, qZodiacNatalCore: NatalCore, qZodiacProfessionalCore: ProfessionalCore };
global.localStorage = { getItem() { return null; }, setItem() {} };
global.document = {
  readyState: 'loading', addEventListener() {},
  querySelector() { return null; }, querySelectorAll() { return []; },
};
require('../app.js');

const appCore = global.window.qZodiacCore;
assert.ok(appCore, 'App core API should be exposed');
assert.equal(appCore.sunSignFromDate('1972-03-13').key, 'pisces');
assert.equal(appCore.sunSignFromDate('1990-10-20').key, 'libra');
assert.equal(appCore.sunSignFromDate('2026-04-20').key, 'taurus');

const appReference = appCore.calculateChart(fixture.input);
assert.equal(appReference.points.length, 10);
assert.equal(appReference.specialPoints.length, 8);
assert.equal(appReference.points.find(point => point.key === 'Mercury').house, 9);
assert.equal(appReference.settings.houseSystem, 'placidus');

const appUnknown = appCore.calculateChart({ ...fixture.input, timeMode: 'unknown' });
assert.equal(appUnknown.timeKnown, false);
assert.equal(appUnknown.specialPoints.length, 2);
assert.ok(appUnknown.points.every(point => point.house === null));

const other = appCore.calculateChart({
  name: 'Other', date: '1990-10-20', time: '12:00', lat: 25.033, lon: 121.5654,
  timezone: 8, timezoneId: 'Asia/Taipei',
});
const compatibility = appCore.calculateCompatibility(appReference, other);
assert.ok(compatibility.aspects.length > 0, 'Formal synastry should return accepted cross-aspects');
assert.equal(compatibility.overlayAInB.length, 10);
assert.equal(compatibility.overlayBInA.length, 10);
assert.ok(compatibility.aspects.every(item => item.actualOrb <= item.orbLimit), 'No nearest-aspect forcing is allowed');

console.log(JSON.stringify({
  status: 'ok',
  reference: {
    ascendant: displayTuple(reference.asc), midheaven: displayTuple(reference.mc),
    mercuryHouse: pointByKey.Mercury.house, trueNode: displayTuple(specialByKey.TrueNode.longitude),
    fortune: displayTuple(specialByKey.Fortune.longitude), vertex: displayTuple(specialByKey.Vertex.longitude),
  },
  timeUncertainty: {
    fullDayAscendantSigns: unknownTime.uncertainty.possibleAscendantSigns.length,
    moonCrossingSigns: moonCrossing.points.find(point => point.key === 'Moon').possibleSignIndices,
    eveningAscendantSigns: approximateEvening.uncertainty.possibleAscendantSigns,
    housesDisabled: unknownTime.houses.length === 0,
  },
  astrodoorFixtureChecks: 63,
}, null, 2));
