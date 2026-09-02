(function exposeProfessionalCore(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.qZodiacProfessionalCore = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';

  const SIGN_KEYS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const CLASSICAL_PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  const PLANET_GLYPHS = { Sun: '☉', Moon: '☾', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇' };
  const SIGN_META = [
    ['火', 'Fire', '本位', 'Cardinal', '陽', 'Positive'], ['土', 'Earth', '固定', 'Fixed', '陰', 'Negative'],
    ['風', 'Air', '變動', 'Mutable', '陽', 'Positive'], ['水', 'Water', '本位', 'Cardinal', '陰', 'Negative'],
    ['火', 'Fire', '固定', 'Fixed', '陽', 'Positive'], ['土', 'Earth', '變動', 'Mutable', '陰', 'Negative'],
    ['風', 'Air', '本位', 'Cardinal', '陽', 'Positive'], ['水', 'Water', '固定', 'Fixed', '陰', 'Negative'],
    ['火', 'Fire', '變動', 'Mutable', '陽', 'Positive'], ['土', 'Earth', '本位', 'Cardinal', '陰', 'Negative'],
    ['風', 'Air', '固定', 'Fixed', '陽', 'Positive'], ['水', 'Water', '變動', 'Mutable', '陰', 'Negative'],
  ];
  const TRADITIONAL_RULER = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
  const MODERN_RULER = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Pluto', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
  const EXALTATION_RULER = { 0: 'Sun', 1: 'Moon', 3: 'Jupiter', 5: 'Mercury', 6: 'Saturn', 9: 'Mars', 11: 'Venus' };
  const EXALTATION_DEGREE = { Sun: 19, Moon: 3, Jupiter: 15, Mercury: 15, Saturn: 21, Mars: 28, Venus: 27 };
  const HOUSE_NAMES = [
    ['命宮', 'Self'], ['財帛宮', 'Resources'], ['兄弟宮', 'Communication'], ['田宅宮', 'Home'],
    ['男女宮', 'Creativity'], ['奴僕宮', 'Work & Health'], ['夫妻宮', 'Partnership'], ['疾厄宮', 'Shared Resources'],
    ['遷移宮', 'Beliefs & Travel'], ['官祿宮', 'Career'], ['福德宮', 'Community'], ['玄秘宮', 'Inner Life'],
  ];
  const ASPECT_TYPES = [
    { key: 'conjunction', angle: 0, glyph: '☌', zh: '合相', en: 'Conjunction', nature: 'fusion' },
    { key: 'sextile', angle: 60, glyph: '⚹', zh: '六分相', en: 'Sextile', nature: 'supportive' },
    { key: 'square', angle: 90, glyph: '□', zh: '四分相', en: 'Square', nature: 'challenging' },
    { key: 'trine', angle: 120, glyph: '△', zh: '三分相', en: 'Trine', nature: 'supportive' },
    { key: 'opposition', angle: 180, glyph: '☍', zh: '二分相', en: 'Opposition', nature: 'challenging' },
  ];
  const POINT_ORBS = { Sun: 8, Moon: 8, Ascendant: 6, Midheaven: 6, TrueNode: 4, SouthNode: 4, Vertex: 3, Fortune: 3 };

  // Egyptian bounds: [end degree, ruler].
  const EGYPTIAN_BOUNDS = [
    [[6,'Jupiter'],[12,'Venus'],[20,'Mercury'],[25,'Mars'],[30,'Saturn']],
    [[8,'Venus'],[14,'Mercury'],[22,'Jupiter'],[27,'Saturn'],[30,'Mars']],
    [[6,'Mercury'],[12,'Jupiter'],[17,'Venus'],[24,'Mars'],[30,'Saturn']],
    [[7,'Mars'],[13,'Venus'],[19,'Mercury'],[26,'Jupiter'],[30,'Saturn']],
    [[6,'Jupiter'],[11,'Venus'],[18,'Saturn'],[24,'Mercury'],[30,'Mars']],
    [[7,'Mercury'],[17,'Venus'],[21,'Jupiter'],[28,'Mars'],[30,'Saturn']],
    [[6,'Saturn'],[14,'Mercury'],[21,'Jupiter'],[28,'Venus'],[30,'Mars']],
    [[7,'Mars'],[11,'Venus'],[19,'Mercury'],[24,'Jupiter'],[30,'Saturn']],
    [[12,'Jupiter'],[17,'Venus'],[21,'Mercury'],[26,'Saturn'],[30,'Mars']],
    [[7,'Mercury'],[14,'Jupiter'],[22,'Venus'],[26,'Saturn'],[30,'Mars']],
    [[7,'Mercury'],[13,'Venus'],[20,'Jupiter'],[25,'Mars'],[30,'Saturn']],
    [[12,'Venus'],[16,'Jupiter'],[19,'Mercury'],[28,'Mars'],[30,'Saturn']],
  ];
  const CHALDEAN_FACE_ORDER = ['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'];
  const FACE_START_INDEX = [0, 3, 6, 2, 5, 1, 4, 0, 3, 6, 2, 5];
  const TRIPLICITY = {
    Fire: { day: 'Sun', night: 'Jupiter', participating: 'Saturn' },
    Earth: { day: 'Venus', night: 'Moon', participating: 'Mars' },
    Air: { day: 'Saturn', night: 'Mercury', participating: 'Jupiter' },
    Water: { day: 'Venus', night: 'Mars', participating: 'Moon' },
  };

  function normalize(value) { return ((Number(value) % 360) + 360) % 360; }
  function signedAngle(value) { const n = normalize(value); return n > 180 ? n - 360 : n; }
  function signIndex(longitude) { return Math.floor(normalize(longitude) / 30); }
  function degreeInSign(longitude) { return normalize(longitude) % 30; }
  function rulerForSign(index, modern = false) { return (modern ? MODERN_RULER : TRADITIONAL_RULER)[index]; }
  function oppositeSign(index) { return (index + 6) % 12; }
  function boundRuler(index, degree) { return EGYPTIAN_BOUNDS[index].find(([end]) => degree < end)?.[1] || EGYPTIAN_BOUNDS[index][4][1]; }
  function faceRuler(index, degree) {
    const decan = Math.min(2, Math.floor(degree / 10));
    return CHALDEAN_FACE_ORDER[(FACE_START_INDEX[index] + decan) % 7];
  }
  function elementEn(index) { return SIGN_META[index][1]; }

  function essentialStatus(planetKey, longitude) {
    const index = signIndex(longitude);
    const dignity = [];
    if (TRADITIONAL_RULER[index] === planetKey) dignity.push('domicile');
    if (EXALTATION_RULER[index] === planetKey) dignity.push('exaltation');
    if (TRADITIONAL_RULER[oppositeSign(index)] === planetKey) dignity.push('detriment');
    if (EXALTATION_RULER[oppositeSign(index)] === planetKey) dignity.push('fall');
    return dignity;
  }

  function essentialScore(planetKey, longitude, sect) {
    const index = signIndex(longitude);
    const degree = degreeInSign(longitude);
    const element = elementEn(index);
    let score = 0;
    const reasons = [];
    if (TRADITIONAL_RULER[index] === planetKey) { score += 5; reasons.push('domicile'); }
    if (EXALTATION_RULER[index] === planetKey) { score += 4; reasons.push('exaltation'); }
    const triplicity = TRIPLICITY[element];
    if (triplicity?.[sect] === planetKey) { score += 3; reasons.push(`${sect}-triplicity`); }
    if (triplicity?.participating === planetKey) { score += 1; reasons.push('participating-triplicity'); }
    if (boundRuler(index, degree) === planetKey) { score += 2; reasons.push('bound'); }
    if (faceRuler(index, degree) === planetKey) { score += 1; reasons.push('face'); }
    return { planet: planetKey, score, reasons };
  }

  function almutenAt(longitude, sect = 'day') {
    const scores = CLASSICAL_PLANETS.map(key => essentialScore(key, longitude, sect)).sort((a, b) => b.score - a.score || CLASSICAL_PLANETS.indexOf(a.planet) - CLASSICAL_PLANETS.indexOf(b.planet));
    return { winner: scores[0].planet, score: scores[0].score, scores };
  }

  function assignHouse(longitude, houses) {
    if (!Array.isArray(houses) || houses.length !== 12) return null;
    for (let index = 0; index < 12; index += 1) {
      const start = normalize(houses[index]);
      const span = normalize(houses[(index + 1) % 12] - start);
      const offset = normalize(longitude - start);
      if (offset < span || (index === 11 && Math.abs(offset - span) < 1e-9)) return index + 1;
    }
    return null;
  }

  function houseAnalysis(chart) {
    if (!chart?.timeKnown || !Array.isArray(chart.houses) || chart.houses.length !== 12) return [];
    return chart.houses.map((cusp, index) => {
      const sIndex = signIndex(cusp);
      const traditionalRuler = rulerForSign(sIndex, false);
      const modernRuler = rulerForSign(sIndex, true);
      const almuten = almutenAt(cusp, chart.sect || 'day');
      return {
        house: index + 1,
        nameZh: HOUSE_NAMES[index][0], nameEn: HOUSE_NAMES[index][1], cusp,
        signIndex: sIndex, traditionalRuler, modernRuler, almuten,
        occupants: chart.points.filter(point => point.house === index + 1).map(point => point.key),
        provenance: chart.timeMode === 'rectified' ? 'rectified' : 'confirmed',
      };
    });
  }

  function dispositors(chart, modern = false) {
    const byKey = new Map(chart.points.map(point => [point.key, point]));
    const links = chart.points.map(point => ({
      body: point.key,
      dispositor: rulerForSign(signIndex(point.longitude), modern),
    }));
    const final = [...new Set(links.filter(link => link.body === link.dispositor || !byKey.has(link.dispositor)).map(link => link.dispositor))];
    const mutual = [];
    links.forEach(link => {
      const reverse = links.find(item => item.body === link.dispositor && item.dispositor === link.body);
      if (reverse) {
        const pair = [link.body, link.dispositor].sort();
        if (!mutual.some(item => item[0] === pair[0] && item[1] === pair[1])) mutual.push(pair);
      }
    });
    return { system: modern ? 'modern' : 'traditional', links, final, mutual };
  }

  function chartSummary(chart) {
    const counts = {
      elements: { Fire: 0, Earth: 0, Air: 0, Water: 0 },
      modes: { Cardinal: 0, Fixed: 0, Mutable: 0 },
      polarities: { Positive: 0, Negative: 0 },
    };
    chart.points.forEach(point => {
      const meta = SIGN_META[signIndex(point.longitude)];
      counts.elements[meta[1]] += 1;
      counts.modes[meta[3]] += 1;
      counts.polarities[meta[5]] += 1;
    });
    const risingSign = chart.timeKnown ? signIndex(chart.asc) : null;
    return {
      ...counts,
      chartRuler: risingSign == null ? null : rulerForSign(risingSign, false),
      modernChartRuler: risingSign == null ? null : rulerForSign(risingSign, true),
      traditionalDispositors: dispositors(chart, false),
      modernDispositors: dispositors(chart, true),
    };
  }

  function positionAnalysis(chart) {
    return chart.points.map(point => ({
      ...point,
      signIndex: signIndex(point.longitude),
      degreeInSign: degreeInSign(point.longitude),
      ruler: rulerForSign(signIndex(point.longitude), false),
      modernRuler: rulerForSign(signIndex(point.longitude), true),
      essentialStatus: essentialStatus(point.key, point.longitude),
      provenance: chart.timeMode === 'rectified' && point.house ? 'rectified-house' : 'confirmed',
    }));
  }

  function canonicalMetadata(chart) {
    const settingsText = JSON.stringify(chart.settings || {});
    let hash = 2166136261;
    for (const char of settingsText) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
    return {
      schemaVersion: '1.0.0',
      engine: { name: 'Astronomy Engine', version: '2.1.19', role: 'client-calculation-core' },
      settingsHash: `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`,
      calculatedAt: new Date().toISOString(),
      confidence: chart.timeMode === 'rectified' ? 'rectified' : chart.timeKnown ? 'confirmed' : 'range-derived',
      warnings: chart.timeMode === 'rectified' ? ['Birth time was selected through rectification; time-dependent results are possibilities, not confirmed facts.'] : [],
    };
  }

  function enrichChart(chart) {
    return {
      ...chart,
      professional: {
        metadata: canonicalMetadata(chart),
        positions: positionAnalysis(chart),
        houses: houseAnalysis(chart),
        summary: chartSummary(chart),
      },
    };
  }

  function pointSet(chart) {
    return [
      ...chart.points,
      ...chart.specialPoints.filter(point => ['Ascendant', 'Midheaven', 'TrueNode', 'SouthNode', 'Vertex', 'Fortune'].includes(point.key)),
    ];
  }
  function orbLimit(a, b, aspect) {
    const base = aspect.key === 'sextile' ? 5 : 6;
    return Math.min(8, Math.max(base, POINT_ORBS[a.key] || 0, POINT_ORBS[b.key] || 0));
  }
  function closestAspect(separation) {
    return ASPECT_TYPES.map(type => ({ ...type, actualOrb: Math.abs(separation - type.angle) })).sort((a, b) => a.actualOrb - b.actualOrb)[0];
  }
  function synastry(chartA, chartB) {
    const pointsA = pointSet(chartA);
    const pointsB = pointSet(chartB);
    const aspects = [];
    pointsA.forEach(a => pointsB.forEach(b => {
      const separation = Math.abs(signedAngle(b.longitude - a.longitude));
      const aspect = closestAspect(separation);
      const limit = orbLimit(a, b, aspect);
      if (aspect.actualOrb <= limit) aspects.push({
        a, b, separation, ...aspect, orbLimit: limit,
        exactness: Math.max(0, 1 - aspect.actualOrb / limit),
      });
    }));
    aspects.sort((a, b) => a.actualOrb - b.actualOrb);
    const overlayAInB = chartA.points.map(point => ({ body: point.key, house: assignHouse(point.longitude, chartB.houses), longitude: point.longitude }));
    const overlayBInA = chartB.points.map(point => ({ body: point.key, house: assignHouse(point.longitude, chartA.houses), longitude: point.longitude }));
    const supportive = aspects.filter(item => item.nature === 'supportive').length;
    const challenging = aspects.filter(item => item.nature === 'challenging').length;
    return {
      aspects, overlayAInB, overlayBInA,
      summary: { total: aspects.length, exact: aspects.filter(item => item.actualOrb <= 1).length, supportive, challenging, fusion: aspects.filter(item => item.nature === 'fusion').length },
      methodology: 'All A×B cross-aspects within explicit per-point orb limits; reciprocal house overlays use each person’s Placidus cusps.',
    };
  }

  return Object.freeze({
    SIGN_KEYS, HOUSE_NAMES, PLANET_GLYPHS, ASPECT_TYPES,
    normalize, signIndex, degreeInSign, rulerForSign, essentialStatus, essentialScore, almutenAt,
    assignHouse, houseAnalysis, dispositors, chartSummary, positionAnalysis, canonicalMetadata, enrichChart, synastry,
  });
}));
