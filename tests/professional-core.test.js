const assert = require('node:assert/strict');
const Astronomy = require('../vendor/astronomy.browser.min.js');
const NatalCore = require('../astro-core.js');
const ProfessionalCore = require('../professional-core.js');
const fixture = require('./astrodoor-1972-03-13.json');

const natal = ProfessionalCore.enrichChart(NatalCore.calculate(fixture.input, Astronomy));
assert.equal(natal.professional.positions.length, 10);
assert.equal(natal.professional.houses.length, 12);
assert.equal(natal.professional.houses[0].traditionalRuler, 'Sun', 'Leo first-house cusp must be ruled by the Sun');
assert.equal(natal.professional.summary.chartRuler, 'Sun');
assert.ok(natal.professional.metadata.settingsHash.startsWith('fnv1a-'));
assert.equal(natal.professional.metadata.confidence, 'confirmed');
assert.ok(natal.points.every(point => Number.isFinite(point.speed)), 'Every planet must expose a daily speed');
assert.ok(natal.aspects.filter(item => item.a.kind === 'planet' && item.b.kind === 'planet').every(item => ['applying', 'separating', 'stationary'].includes(item.phase)));

const rectified = ProfessionalCore.enrichChart(NatalCore.calculate({
  ...fixture.input,
  timeMode: 'rectified',
  rectificationMethod: 'event',
  rectificationConfidence: 'medium',
  rectificationNote: 'Regression fixture',
}, Astronomy));
assert.equal(rectified.timeMode, 'rectified');
assert.equal(rectified.professional.metadata.confidence, 'rectified');
assert.ok(rectified.professional.houses.every(house => house.provenance === 'rectified'));

const other = ProfessionalCore.enrichChart(NatalCore.calculate({
  name: 'Other', date: '1990-10-20', time: '12:00', lat: 25.033, lon: 121.5654,
  timezone: 8, timezoneId: 'Asia/Taipei',
}, Astronomy));
const synastry = ProfessionalCore.synastry(natal, other);
assert.ok(synastry.aspects.length > 0);
assert.ok(synastry.aspects.every(item => item.actualOrb <= item.orbLimit));
assert.equal(synastry.overlayAInB.length, 10);
assert.equal(synastry.overlayBInA.length, 10);

const noForcedAspect = ProfessionalCore.synastry(
  { points: [{ key: 'Mercury', longitude: 0 }], specialPoints: [], houses: Array.from({ length: 12 }, (_, i) => i * 30) },
  { points: [{ key: 'Venus', longitude: 20 }], specialPoints: [], houses: Array.from({ length: 12 }, (_, i) => i * 30) },
);
assert.equal(noForcedAspect.aspects.length, 0, 'A 20° separation must not be forced into the nearest major aspect');

console.log(JSON.stringify({
  status: 'ok',
  professionalCoreChecks: 18,
  chartRuler: natal.professional.summary.chartRuler,
  houseCount: natal.professional.houses.length,
  synastryAspects: synastry.aspects.length,
}, null, 2));
