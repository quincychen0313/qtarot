(function predictionCoreFactory(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.qZodiacPredictionCore = api;
}(typeof window !== 'undefined' ? window : globalThis, function createPredictionCore() {
  'use strict';

  const DAY_MS = 86400000;
  const TROPICAL_YEAR_DAYS = 365.2425;
  const PLANET_KEYS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const NATAL_TARGET_KEYS = [...PLANET_KEYS, 'Ascendant', 'Midheaven', 'TrueNode'];
  const ASPECTS = [
    { key: 'conjunction', angle: 0, nature: 'fusion' },
    { key: 'sextile', angle: 60, nature: 'supportive' },
    { key: 'square', angle: 90, nature: 'challenging' },
    { key: 'trine', angle: 120, nature: 'supportive' },
    { key: 'opposition', angle: 180, nature: 'challenging' },
  ];

  function normalize(value) { return ((value % 360) + 360) % 360; }
  function signedAngle(value) { const result = normalize(value); return result > 180 ? result - 360 : result; }
  function pointSet(chart, keys = NATAL_TARGET_KEYS) {
    const allowed = new Set(keys);
    return [...(chart.points || []), ...(chart.specialPoints || [])].filter(point => allowed.has(point.key));
  }
  function pointMap(chart) { return new Map(pointSet(chart, [...PLANET_KEYS, ...NATAL_TARGET_KEYS]).map(point => [point.key, point])); }
  function orientations(aspect) {
    if (aspect.angle === 0 || aspect.angle === 180) return [aspect.angle];
    return [aspect.angle, -aspect.angle];
  }
  function aspectError(transitLongitude, natalLongitude, orientation) {
    return signedAngle(transitLongitude - natalLongitude - orientation);
  }
  function crossesZero(left, right) {
    if (Math.abs(left) < 1e-10 || Math.abs(right) < 1e-10) return true;
    return left * right < 0 && Math.abs(right - left) < 180;
  }

  function bisectExactTime({ leftMs, rightMs, transitKey, natalLongitude, orientation, snapshotAt, toleranceMs = 30000 }) {
    let left = leftMs;
    let right = rightMs;
    let leftPoint = pointMap(snapshotAt(new Date(left))).get(transitKey);
    if (!leftPoint) return null;
    let leftError = aspectError(leftPoint.longitude, natalLongitude, orientation);
    while (right - left > toleranceMs) {
      const middle = Math.round((left + right) / 2);
      const middlePoint = pointMap(snapshotAt(new Date(middle))).get(transitKey);
      if (!middlePoint) return null;
      const middleError = aspectError(middlePoint.longitude, natalLongitude, orientation);
      if (Math.abs(middleError) < 1e-8) return middle;
      if (crossesZero(leftError, middleError)) right = middle;
      else { left = middle; leftError = middleError; }
    }
    return Math.round((left + right) / 2);
  }

  function scanTransitEvents({ natalChart, start, end, snapshotAt, stepHours = 6, toleranceMinutes = 1 }) {
    if (!(start instanceof Date) || !(end instanceof Date) || end <= start) throw new Error('A valid transit interval is required.');
    if (typeof snapshotAt !== 'function') throw new Error('snapshotAt is required.');
    const natalTargets = pointSet(natalChart);
    const cache = new Map();
    const cachedSnapshotAt = instant => {
      const key = instant.getTime();
      if (!cache.has(key)) cache.set(key, snapshotAt(instant));
      return cache.get(key);
    };
    const stepMs = Math.max(1, stepHours) * 3600000;
    const events = [];
    for (let leftMs = start.getTime(); leftMs < end.getTime(); leftMs += stepMs) {
      const rightMs = Math.min(end.getTime(), leftMs + stepMs);
      const leftMap = pointMap(cachedSnapshotAt(new Date(leftMs)));
      const rightMap = pointMap(cachedSnapshotAt(new Date(rightMs)));
      PLANET_KEYS.forEach(transitKey => {
        const leftPoint = leftMap.get(transitKey);
        const rightPoint = rightMap.get(transitKey);
        if (!leftPoint || !rightPoint) return;
        natalTargets.forEach(natalPoint => ASPECTS.forEach(aspect => orientations(aspect).forEach(orientation => {
          const leftError = aspectError(leftPoint.longitude, natalPoint.longitude, orientation);
          const rightError = aspectError(rightPoint.longitude, natalPoint.longitude, orientation);
          if (!crossesZero(leftError, rightError)) return;
          const exactMs = bisectExactTime({
            leftMs, rightMs, transitKey, natalLongitude: natalPoint.longitude, orientation,
            snapshotAt: cachedSnapshotAt, toleranceMs: toleranceMinutes * 60000,
          });
          if (exactMs === null) return;
          const exactChart = cachedSnapshotAt(new Date(exactMs));
          const exactPoint = pointMap(exactChart).get(transitKey);
          const identity = `${transitKey}|${natalPoint.key}|${aspect.key}`;
          if (events.some(event => event.identity === identity && Math.abs(event.exactAt.getTime() - exactMs) < 3600000)) return;
          events.push({
            identity, transit: exactPoint, natal: natalPoint, key: aspect.key, angle: aspect.angle,
            nature: aspect.nature, orientation, exactAt: new Date(exactMs), actualOrb: Math.abs(aspectError(exactPoint.longitude, natalPoint.longitude, orientation)),
          });
        })));
      });
    }
    return events.sort((a, b) => a.exactAt - b.exactAt);
  }

  function crossAspects(pointsA, pointsB, orbLimit = 1.5) {
    const results = [];
    pointsA.forEach(a => pointsB.forEach(b => {
      const separation = Math.abs(signedAngle(a.longitude - b.longitude));
      const match = ASPECTS.map(aspect => ({ ...aspect, actualOrb: Math.abs(separation - aspect.angle) })).sort((x, y) => x.actualOrb - y.actualOrb)[0];
      if (match.actualOrb <= orbLimit) results.push({ a, b, separation, orbLimit, ...match });
    }));
    return results.sort((a, b) => a.actualOrb - b.actualOrb);
  }

  function assignHouse(longitude, houses) {
    if (!Array.isArray(houses) || houses.length !== 12) return null;
    for (let index = 0; index < 12; index += 1) {
      const start = normalize(houses[index]);
      const span = normalize(houses[(index + 1) % 12] - start);
      const offset = normalize(longitude - start);
      if (offset < span || Math.abs(offset) < 1e-10) return index + 1;
    }
    return null;
  }

  function secondaryProgression({ natalChart, targetDate, snapshotAt, orbLimit = 1.5 }) {
    const target = targetDate instanceof Date ? targetDate : new Date(targetDate);
    const natalInstant = natalChart.date instanceof Date ? natalChart.date : new Date(natalChart.date);
    if (!Number.isFinite(target.getTime()) || !Number.isFinite(natalInstant.getTime()) || target < natalInstant) throw new Error('A valid target date after birth is required.');
    const ageYears = (target.getTime() - natalInstant.getTime()) / (DAY_MS * TROPICAL_YEAR_DAYS);
    const progressedInstant = new Date(natalInstant.getTime() + ageYears * DAY_MS);
    const progressedChart = snapshotAt(progressedInstant);
    const progressedPoints = pointSet(progressedChart, PLANET_KEYS);
    const natalTargets = pointSet(natalChart);
    return {
      method: 'Secondary progressions · day-for-a-year · tropical year 365.2425 days',
      targetDate: target, ageYears, progressedInstant, points: progressedPoints,
      aspects: crossAspects(progressedPoints, natalTargets, orbLimit), orbLimit,
    };
  }

  function solarArcDirections({ natalChart, targetDate, snapshotAt, orbLimit = 1 }) {
    const progression = secondaryProgression({ natalChart, targetDate, snapshotAt, orbLimit });
    const natalSun = pointSet(natalChart, ['Sun'])[0];
    const progressedSun = progression.points.find(point => point.key === 'Sun');
    const arc = normalize(progressedSun.longitude - natalSun.longitude);
    const sourcePoints = pointSet(natalChart, [...PLANET_KEYS, 'Ascendant', 'Midheaven', 'TrueNode']);
    const directedPoints = sourcePoints.map(point => ({
      ...point,
      key: `SolarArc${point.key}`,
      sourceKey: point.key,
      kind: 'solar-arc-direction',
      longitude: normalize(point.longitude + arc),
      house: assignHouse(normalize(point.longitude + arc), natalChart.houses),
      speed: null,
      retrograde: false,
    }));
    return {
      method: 'Solar arc directions · arc equals secondary-progressed Sun minus natal Sun',
      targetDate: progression.targetDate, ageYears: progression.ageYears, progressedInstant: progression.progressedInstant,
      arc, points: directedPoints,
      aspects: crossAspects(directedPoints, sourcePoints, orbLimit), orbLimit,
    };
  }

  function bodyReturns({ bodyKey, natalLongitude, start, end, snapshotAt, stepHours = 6, toleranceMinutes = 1 }) {
    if (!(start instanceof Date) || !(end instanceof Date) || end <= start) throw new Error('A valid return interval is required.');
    const cache = new Map();
    const cached = instant => {
      const key = instant.getTime();
      if (!cache.has(key)) cache.set(key, snapshotAt(instant));
      return cache.get(key);
    };
    const results = [];
    const stepMs = stepHours * 3600000;
    for (let left = start.getTime(); left < end.getTime(); left += stepMs) {
      const right = Math.min(end.getTime(), left + stepMs);
      const leftPoint = pointMap(cached(new Date(left))).get(bodyKey);
      const rightPoint = pointMap(cached(new Date(right))).get(bodyKey);
      if (!leftPoint || !rightPoint) continue;
      const leftError = aspectError(leftPoint.longitude, natalLongitude, 0);
      const rightError = aspectError(rightPoint.longitude, natalLongitude, 0);
      if (!crossesZero(leftError, rightError)) continue;
      const exactMs = bisectExactTime({
        leftMs: left, rightMs: right, transitKey: bodyKey, natalLongitude, orientation: 0,
        snapshotAt: cached, toleranceMs: toleranceMinutes * 60000,
      });
      if (exactMs === null || results.some(item => Math.abs(item.exactAt.getTime() - exactMs) < 3600000)) continue;
      const chart = cached(new Date(exactMs));
      const point = pointMap(chart).get(bodyKey);
      results.push({
        bodyKey, exactAt: new Date(exactMs), chart, longitude: point.longitude,
        actualOrb: Math.abs(signedAngle(point.longitude - natalLongitude)),
      });
    }
    return results.sort((a, b) => a.exactAt - b.exactAt);
  }

  function lunarReturns({ natalChart, start, end, snapshotAt, toleranceMinutes = 1 }) {
    const natalMoon = pointSet(natalChart, ['Moon'])[0];
    if (!natalMoon) throw new Error('Natal Moon is required.');
    return bodyReturns({
      bodyKey: 'Moon', natalLongitude: natalMoon.longitude, start, end, snapshotAt,
      stepHours: 4, toleranceMinutes,
    }).map(result => ({ ...result, method: 'Tropical geocentric lunar return · exact natal Moon longitude' }));
  }

  function eclipseForecast({ Astronomy, natalChart, start, end, snapshotAt, orbLimit = 3 }) {
    if (!Astronomy || typeof Astronomy.SearchGlobalSolarEclipse !== 'function' || typeof Astronomy.SearchLunarEclipse !== 'function') throw new Error('Eclipse search engine is unavailable.');
    const natalTargets = pointSet(natalChart);
    const events = [];
    let solar = Astronomy.SearchGlobalSolarEclipse(start);
    while (solar.peak.date <= end) {
      const chart = snapshotAt(solar.peak.date);
      const point = pointSet(chart, ['Sun'])[0];
      events.push({
        type: 'solar', kind: solar.kind, peak: solar.peak.date, obscuration: solar.obscuration,
        latitude: solar.latitude, longitudeOnEarth: solar.longitude, zodiacLongitude: point.longitude,
        natalHouse: assignHouse(point.longitude, natalChart.houses),
        triggers: crossAspects([{ ...point, key: 'SolarEclipse' }], natalTargets, orbLimit), orbLimit,
      });
      solar = Astronomy.NextGlobalSolarEclipse(solar.peak);
    }
    let lunar = Astronomy.SearchLunarEclipse(start);
    while (lunar.peak.date <= end) {
      const chart = snapshotAt(lunar.peak.date);
      const point = pointSet(chart, ['Moon'])[0];
      events.push({
        type: 'lunar', kind: lunar.kind, peak: lunar.peak.date, obscuration: lunar.obscuration,
        zodiacLongitude: point.longitude, natalHouse: assignHouse(point.longitude, natalChart.houses),
        triggers: crossAspects([{ ...point, key: 'LunarEclipse' }], natalTargets, orbLimit), orbLimit,
      });
      lunar = Astronomy.NextLunarEclipse(lunar.peak);
    }
    return events.filter(event => event.peak >= start).sort((a, b) => a.peak - b.peak);
  }

  function solarReturn({ natalChart, year, snapshotAt, toleranceMinutes = 1 }) {
    const natalInstant = natalChart.date instanceof Date ? natalChart.date : new Date(natalChart.date);
    const natalSun = pointSet(natalChart, ['Sun'])[0];
    if (!natalSun || !Number.isInteger(year)) throw new Error('Natal Sun and target year are required.');
    const start = Date.UTC(year, natalInstant.getUTCMonth(), natalInstant.getUTCDate() - 3, 0, 0, 0);
    const end = start + 7 * DAY_MS;
    const cache = new Map();
    const cached = instant => {
      const key = instant.getTime();
      if (!cache.has(key)) cache.set(key, snapshotAt(instant));
      return cache.get(key);
    };
    let found = null;
    for (let left = start; left < end && found === null; left += 6 * 3600000) {
      const right = Math.min(end, left + 6 * 3600000);
      const leftSun = pointMap(cached(new Date(left))).get('Sun');
      const rightSun = pointMap(cached(new Date(right))).get('Sun');
      const leftError = aspectError(leftSun.longitude, natalSun.longitude, 0);
      const rightError = aspectError(rightSun.longitude, natalSun.longitude, 0);
      if (crossesZero(leftError, rightError)) found = bisectExactTime({
        leftMs: left, rightMs: right, transitKey: 'Sun', natalLongitude: natalSun.longitude,
        orientation: 0, snapshotAt: cached, toleranceMs: toleranceMinutes * 60000,
      });
    }
    if (found === null) throw new Error('Solar return could not be resolved in the search window.');
    const chart = cached(new Date(found));
    const returnSun = pointMap(chart).get('Sun');
    return {
      method: 'Tropical geocentric solar return · exact natal Sun longitude', year,
      exactAt: new Date(found), chart,
      actualOrb: Math.abs(signedAngle(returnSun.longitude - natalSun.longitude)),
    };
  }

  return Object.freeze({
    DAY_MS, TROPICAL_YEAR_DAYS, PLANET_KEYS, NATAL_TARGET_KEYS, ASPECTS,
    normalize, signedAngle, aspectError, assignHouse, crossAspects, scanTransitEvents,
    secondaryProgression, solarArcDirections, bodyReturns, lunarReturns, eclipseForecast, solarReturn,
  });
}));
