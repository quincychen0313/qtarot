const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

assert.match(app, /id: 'hong-kong'.*Asia\/Hong_Kong/, 'Hong Kong must be available with its IANA historical time zone');

for (const id of [
  'birthTimeMode', 'birthTimeRange', 'birthTimeRangeField', 'birthTimeNotice',
  'birthTimeField', 'chartAccuracyNotice', 'birthForm', 'planetTable', 'bigThree',
  'rectificationFields', 'rectificationConsent', 'houseTable', 'aspectTable', 'angleTable',
  'synastryAspectTable', 'overlayAInB', 'overlayBInA', 'transitList',
  'predictionForm', 'predictionTargetDate', 'predictionWindow', 'returnCity',
  'exactTransitTable', 'progressionPositionTable', 'progressionAspectTable', 'solarReturnTable',
  'solarArcPositionTable', 'solarArcAspectTable', 'lunarReturnTable', 'eclipseTable',
]) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `index.html should include #${id}`);
}

const astronomyIndex = html.indexOf('vendor/astronomy.browser.min.js');
const coreIndex = html.indexOf('astro-core.js');
const professionalIndex = html.indexOf('professional-core.js');
const predictionIndex = html.indexOf('prediction-core.js');
const appIndex = html.indexOf('app.js');
assert.ok(astronomyIndex >= 0 && astronomyIndex < coreIndex && coreIndex < professionalIndex && professionalIndex < predictionIndex && predictionIndex < appIndex, 'Calculation scripts must load in dependency order');

for (const token of [
  "['exact', t('exactTime')]", "['approximate', t('approximateTime')]", "['unknown', t('unknownTime')]",
  "['rectified', t('rectifiedTime')]", 'calculateUncertain', 'renderUncertainChartResults', 'possibleAscendantSigns', 'stableAspectsOnly',
  'renderProfessionalPanels', 'qZodiacProfessionalCore.synastry', 'rectificationConsentRequired',
  'transitHitsAt', 'collectTransitPeriod', 'transitPhase',
  'calculatePredictionData', 'renderPredictionData', 'qZodiacPredictionCore.scanTransitEvents',
  'qZodiacPredictionCore.solarArcDirections', 'qZodiacPredictionCore.lunarReturns', 'qZodiacPredictionCore.eclipseForecast',
]) {
  assert.ok(app.includes(token), `app.js should wire ${token}`);
}

assert.ok(css.includes('.time-accuracy-notice'));
assert.ok(css.includes('.chart-accuracy-notice'));
assert.ok(css.includes('.big-card.uncertain-card'));
assert.ok(css.includes('.detail-tabs'));
assert.ok(css.includes('.professional-table'));
assert.ok(css.includes('.provenance-badge.rectified'));
assert.ok(css.includes('.transit-hit'));
assert.ok(css.includes('.prediction-layout'));
assert.doesNotMatch(html, /計算完整星盤/);
assert.doesNotMatch(app, /seededRange|pairScore|dailyMessages|weeklyMessages/);

console.log(JSON.stringify({ status: 'ok', uiWiringChecks: 46 }, null, 2));
