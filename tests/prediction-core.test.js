const assert = require('node:assert/strict');
const Astronomy = require('../vendor/astronomy.browser.min.js');
const NatalCore = require('../astro-core.js');
const PredictionCore = require('../prediction-core.js');
const fixture = require('./astrodoor-1972-03-13.json');

const natal = NatalCore.calculate(fixture.input, Astronomy);

function localInputAt(instant) {
  const shifted = new Date(instant.getTime() + 8 * 3600000);
  return {
    ...fixture.input,
    name: 'Ephemeris snapshot',
    date: shifted.toISOString().slice(0, 10),
    time: shifted.toISOString().slice(11, 16),
    timeMode: 'exact',
  };
}

function snapshotAt(instant) {
  return NatalCore.calculate(localInputAt(instant), Astronomy);
}

const start = new Date('2026-09-02T00:00:00.000Z');
const end = new Date('2026-09-09T00:00:00.000Z');
const events = PredictionCore.scanTransitEvents({ natalChart: natal, start, end, snapshotAt });
assert.ok(events.length > 0, 'A seven-day interval should resolve exact transit events');
assert.ok(events.every(event => event.exactAt >= start && event.exactAt <= end));
assert.ok(events.every(event => event.actualOrb < 0.02), 'Bisection should resolve exact aspects well below one arcminute for fast bodies');
assert.deepEqual([...events].sort((a, b) => a.exactAt - b.exactAt), events, 'Events should be chronological');

const progression = PredictionCore.secondaryProgression({
  natalChart: natal,
  targetDate: new Date('2026-09-02T00:00:00.000Z'),
  snapshotAt,
});
assert.ok(progression.ageYears > 54 && progression.ageYears < 55);
assert.ok(progression.progressedInstant > natal.date);
assert.equal(progression.points.length, 10);
assert.ok(progression.aspects.every(aspect => aspect.actualOrb <= 1.5));

const solarArc = PredictionCore.solarArcDirections({
  natalChart: natal,
  targetDate: new Date('2026-09-02T00:00:00.000Z'),
  snapshotAt,
});
assert.ok(solarArc.arc > 50 && solarArc.arc < 60, 'Solar arc should be close to age in degrees');
assert.equal(solarArc.points.length, 13);
assert.ok(solarArc.aspects.every(aspect => aspect.actualOrb <= 1));

const lunarReturns = PredictionCore.lunarReturns({
  natalChart: natal,
  start,
  end: new Date(start.getTime() + 90 * 86400000),
  snapshotAt,
});
assert.ok(lunarReturns.length >= 3 && lunarReturns.length <= 4, 'Ninety days should contain three or four lunar returns');
assert.ok(lunarReturns.every(item => item.actualOrb < 0.02));

const eclipses = PredictionCore.eclipseForecast({
  Astronomy,
  natalChart: natal,
  start: new Date('2026-01-01T00:00:00.000Z'),
  end: new Date('2026-12-31T23:59:59.999Z'),
  snapshotAt,
});
assert.equal(eclipses.length, 4, 'The year 2026 should contain four global eclipse events');
assert.ok(eclipses.some(event => event.type === 'solar'));
assert.ok(eclipses.some(event => event.type === 'lunar'));
assert.ok(eclipses.every(event => Number.isFinite(event.zodiacLongitude) && event.natalHouse >= 1 && event.natalHouse <= 12));

const solarReturn = PredictionCore.solarReturn({ natalChart: natal, year: 2026, snapshotAt });
assert.equal(solarReturn.year, 2026);
assert.ok(solarReturn.exactAt >= new Date('2026-03-09T00:00:00.000Z'));
assert.ok(solarReturn.exactAt <= new Date('2026-03-17T00:00:00.000Z'));
assert.ok(solarReturn.actualOrb < 0.002, 'Solar return should resolve within roughly seven arcseconds');
assert.equal(solarReturn.chart.points.length, 10);

assert.throws(
  () => PredictionCore.scanTransitEvents({ natalChart: natal, start: end, end: start, snapshotAt }),
  /valid transit interval/,
);

console.log(JSON.stringify({
  status: 'ok',
  predictionChecks: 25,
  exactTransitEvents: events.length,
  progressedAge: Number(progression.ageYears.toFixed(3)),
  solarArc: Number(solarArc.arc.toFixed(4)),
  lunarReturns: lunarReturns.length,
  eclipseEvents: eclipses.length,
  solarReturnUTC: solarReturn.exactAt.toISOString(),
  solarReturnOrb: solarReturn.actualOrb,
}, null, 2));
