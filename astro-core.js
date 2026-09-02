(function exposeNatalCore(root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.qZodiacNatalCore = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';

  const MS_PER_DAY = 86400000;
  const J2000_UTC = Date.UTC(2000, 0, 1, 12, 0, 0);
  const PLANET_KEYS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const ASPECT_TYPES = [
    { key: 'conjunction', angle: 0 },
    { key: 'sextile', angle: 60 },
    { key: 'square', angle: 90 },
    { key: 'trine', angle: 120 },
    { key: 'opposition', angle: 180 },
  ];
  const SETTINGS = Object.freeze({
    zodiac: 'tropical',
    center: 'geocentric',
    houseSystem: 'placidus',
    nodeType: 'true',
    orbProfile: 'astrodoor-page-2026-09-01',
  });

  function normalize(value) { return ((value % 360) + 360) % 360; }
  function signedAngle(value) { const n = normalize(value); return n > 180 ? n - 360 : n; }
  function degToRad(value) { return value * Math.PI / 180; }
  function radToDeg(value) { return value * 180 / Math.PI; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function calculationError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
  }

  function parseLocalDateTime(dateText, timeText) {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateText || ''));
    const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeText || ''));
    if (!dateMatch || !timeMatch) throw calculationError('INVALID_LOCAL_TIME', 'A complete birth date and time are required.');
    const parts = {
      year: Number(dateMatch[1]), month: Number(dateMatch[2]), day: Number(dateMatch[3]),
      hour: Number(timeMatch[1]), minute: Number(timeMatch[2]), second: Number(timeMatch[3] || 0),
    };
    const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second));
    if (check.getUTCFullYear() !== parts.year || check.getUTCMonth() !== parts.month - 1 || check.getUTCDate() !== parts.day
      || parts.hour > 23 || parts.minute > 59 || parts.second > 59) {
      throw calculationError('INVALID_LOCAL_TIME', 'The birth date or time is invalid.');
    }
    return parts;
  }

  function formatterForTimeZone(timeZoneId) {
    try {
      return new Intl.DateTimeFormat('en-CA-u-ca-gregory', {
        timeZone: timeZoneId,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hourCycle: 'h23',
      });
    } catch (error) {
      throw calculationError('INVALID_TIME_ZONE', `Unsupported IANA time zone: ${timeZoneId}`);
    }
  }

  function zonedParts(formatter, epochMs) {
    const values = {};
    formatter.formatToParts(new Date(epochMs)).forEach(part => {
      if (part.type !== 'literal') values[part.type] = Number(part.value);
    });
    if (values.hour === 24) values.hour = 0;
    return values;
  }

  function partsEqual(a, b) {
    return ['year', 'month', 'day', 'hour', 'minute', 'second'].every(key => a[key] === b[key]);
  }

  function timeZoneOffsetMinutes(formatter, epochMs) {
    const wholeSecond = Math.floor(epochMs / 1000) * 1000;
    const parts = zonedParts(formatter, wholeSecond);
    return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - wholeSecond) / 60000);
  }

  function resolveIanaLocalTime(parts, timeZoneId, disambiguation) {
    const formatter = formatterForTimeZone(timeZoneId);
    const localAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const offsets = new Set();
    for (let hour = -36; hour <= 36; hour += 6) offsets.add(timeZoneOffsetMinutes(formatter, localAsUtc + hour * 3600000));
    const candidates = [...offsets]
      .map(offsetMinutes => ({ epochMs: localAsUtc - offsetMinutes * 60000, offsetMinutes }))
      .filter(candidate => partsEqual(zonedParts(formatter, candidate.epochMs), parts))
      .sort((a, b) => a.epochMs - b.epochMs);

    if (!candidates.length) {
      throw calculationError('NONEXISTENT_LOCAL_TIME', `The local birth time did not exist in ${timeZoneId} because of a clock change.`);
    }
    if (candidates.length > 1 && !['earlier', 'later'].includes(disambiguation)) {
      const error = calculationError('AMBIGUOUS_LOCAL_TIME', `The local birth time occurred twice in ${timeZoneId}.`);
      error.candidates = candidates.map(item => ({ utc: new Date(item.epochMs).toISOString(), offsetMinutes: item.offsetMinutes }));
      throw error;
    }
    const selected = candidates[disambiguation === 'later' ? candidates.length - 1 : 0];
    return {
      date: new Date(selected.epochMs),
      timeZone: {
        mode: 'iana', id: timeZoneId, offsetMinutes: selected.offsetMinutes,
        disambiguation: candidates.length > 1 ? disambiguation : null,
      },
    };
  }

  function resolveBirthTime(input) {
    const parts = parseLocalDateTime(input.date, input.time);
    if (input.timezoneId) return resolveIanaLocalTime(parts, input.timezoneId, input.timeDisambiguation);
    const offsetHours = Number(input.timezone);
    if (!Number.isFinite(offsetHours) || offsetHours < -14 || offsetHours > 14) {
      throw calculationError('INVALID_TIME_ZONE', 'A valid birth UTC offset or IANA time zone is required.');
    }
    const epochMs = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
      - offsetHours * 3600000;
    return { date: new Date(epochMs), timeZone: { mode: 'offset', id: null, offsetMinutes: offsetHours * 60, disambiguation: null } };
  }

  function meanObliquity(date) {
    const centuries = ((date.getTime() - J2000_UTC) / MS_PER_DAY) / 36525;
    const arcseconds = 21.448 - 46.8150 * centuries - 0.00059 * centuries ** 2 + 0.001813 * centuries ** 3;
    return 23 + 26 / 60 + arcseconds / 3600;
  }

  function longitudeFromRightAscension(rightAscension, obliquity) {
    const ra = degToRad(rightAscension);
    const eps = degToRad(obliquity);
    return normalize(radToDeg(Math.atan2(Math.sin(ra) / Math.cos(eps), Math.cos(ra))));
  }

  function eclipticEquatorialData(longitude, obliquity, latitude) {
    const lon = degToRad(longitude);
    const eps = degToRad(obliquity);
    const phi = degToRad(latitude);
    const rightAscension = normalize(radToDeg(Math.atan2(Math.sin(lon) * Math.cos(eps), Math.cos(lon))));
    const declination = radToDeg(Math.asin(Math.sin(lon) * Math.sin(eps)));
    const ascensionalArgument = Math.tan(phi) * Math.tan(degToRad(declination));
    if (Math.abs(ascensionalArgument) >= 1) return null;
    const semiDiurnalArc = 90 + radToDeg(Math.asin(clamp(ascensionalArgument, -1, 1)));
    return { rightAscension, declination, semiDiurnalArc };
  }

  function calculateAxes(Astronomy, date, latitude, longitude) {
    const armc = normalize(Astronomy.SiderealTime(date) * 15 + longitude);
    const obliquity = Astronomy.e_tilt && Astronomy.AstroTime
      ? Astronomy.e_tilt(new Astronomy.AstroTime(date)).tobl
      : meanObliquity(date);
    const theta = degToRad(armc);
    const phi = degToRad(latitude);
    const epsilon = degToRad(obliquity);
    const westernHorizon = radToDeg(Math.atan2(
      -Math.cos(theta),
      Math.sin(epsilon) * Math.tan(phi) + Math.cos(epsilon) * Math.sin(theta),
    ));
    const mc = normalize(radToDeg(Math.atan2(Math.sin(theta), Math.cos(theta) * Math.cos(epsilon))));
    return { asc: normalize(westernHorizon + 180), mc, armc, obliquity };
  }

  function solvePlacidusCusp(armc, latitude, obliquity, cuspKey) {
    const initial = { h11: 30, h12: 60, h2: 120, h3: 150 }[cuspKey];
    if (initial === undefined) throw calculationError('INVALID_CUSP', `Unsupported Placidus cusp: ${cuspKey}`);
    let rightAscension = armc + initial;
    for (let iteration = 0; iteration < 40; iteration += 1) {
      const longitude = longitudeFromRightAscension(rightAscension, obliquity);
      const data = eclipticEquatorialData(longitude, obliquity, latitude);
      if (!data) {
        throw calculationError('PLACIDUS_UNAVAILABLE', 'Placidus houses are undefined for this latitude, time, and ecliptic position.');
      }
      const sda = data.semiDiurnalArc;
      const target = normalize({
        h11: armc + sda / 3,
        h12: armc + 2 * sda / 3,
        h2: armc + 60 + 2 * sda / 3,
        h3: armc + 120 + sda / 3,
      }[cuspKey]);
      const correction = signedAngle(target - rightAscension);
      rightAscension += correction;
      if (Math.abs(correction) < 1e-10) return longitudeFromRightAscension(rightAscension, obliquity);
    }
    throw calculationError('PLACIDUS_DID_NOT_CONVERGE', `Placidus cusp ${cuspKey} did not converge.`);
  }

  function calculatePlacidusHouses(axes, latitude) {
    if (!Number.isFinite(latitude) || latitude <= -90 || latitude >= 90) {
      throw calculationError('INVALID_LATITUDE', 'Latitude must be greater than -90 and less than 90 degrees.');
    }
    const h11 = solvePlacidusCusp(axes.armc, latitude, axes.obliquity, 'h11');
    const h12 = solvePlacidusCusp(axes.armc, latitude, axes.obliquity, 'h12');
    const h2 = solvePlacidusCusp(axes.armc, latitude, axes.obliquity, 'h2');
    const h3 = solvePlacidusCusp(axes.armc, latitude, axes.obliquity, 'h3');
    const houses = [
      axes.asc, h2, h3, normalize(axes.mc + 180), normalize(h11 + 180), normalize(h12 + 180),
      normalize(axes.asc + 180), normalize(h2 + 180), normalize(h3 + 180), axes.mc, h11, h12,
    ].map(normalize);
    for (let index = 0; index < 12; index += 1) {
      const span = normalize(houses[(index + 1) % 12] - houses[index]);
      if (!(span > 0 && span < 90)) throw calculationError('INVALID_HOUSE_SEQUENCE', 'The calculated Placidus house cusps are not in zodiacal order.');
    }
    return houses;
  }

  function assignHouse(longitude, houses) {
    const value = normalize(longitude);
    for (let index = 0; index < 12; index += 1) {
      const start = houses[index];
      const end = houses[(index + 1) % 12];
      const span = normalize(end - start);
      const distance = normalize(value - start);
      if (distance < span || distance < 1e-9) return index + 1;
    }
    throw calculationError('HOUSE_ASSIGNMENT_FAILED', `Could not assign longitude ${value} to a house.`);
  }

  function getPlanetLongitude(Astronomy, key, date) {
    if (key === 'Sun') return normalize(Astronomy.SunPosition(date).elon);
    if (key === 'Moon') return normalize(Astronomy.EclipticGeoMoon(date).lon);
    const vector = Astronomy.GeoVector(Astronomy.Body[key], date, true);
    return normalize(Astronomy.Ecliptic(vector).elon);
  }

  function planetIsRetrograde(Astronomy, key, date) {
    if (key === 'Sun' || key === 'Moon') return false;
    const before = new Date(date.getTime() - 12 * 3600000);
    const after = new Date(date.getTime() + 12 * 3600000);
    return signedAngle(getPlanetLongitude(Astronomy, key, after) - getPlanetLongitude(Astronomy, key, before)) < 0;
  }

  function planetSpeed(Astronomy, key, date) {
    const before = new Date(date.getTime() - 6 * 3600000);
    const after = new Date(date.getTime() + 6 * 3600000);
    return signedAngle(getPlanetLongitude(Astronomy, key, after) - getPlanetLongitude(Astronomy, key, before)) * 2;
  }

  function trueNodeLongitude(Astronomy, date) {
    if (!Astronomy.GeoMoonState || !Astronomy.Rotation_EQJ_ECT || !Astronomy.RotateState) {
      throw calculationError('NODE_CALCULATION_UNAVAILABLE', 'The astronomy engine cannot calculate the true lunar node.');
    }
    const eclipticState = Astronomy.RotateState(Astronomy.Rotation_EQJ_ECT(date), Astronomy.GeoMoonState(date));
    const angularMomentum = {
      x: eclipticState.y * eclipticState.vz - eclipticState.z * eclipticState.vy,
      y: eclipticState.z * eclipticState.vx - eclipticState.x * eclipticState.vz,
      z: eclipticState.x * eclipticState.vy - eclipticState.y * eclipticState.vx,
    };
    const nodeX = -angularMomentum.y;
    const nodeY = angularMomentum.x;
    if (Math.hypot(nodeX, nodeY) < 1e-14) throw calculationError('NODE_CALCULATION_FAILED', 'The true lunar node is numerically undefined.');
    return normalize(radToDeg(Math.atan2(nodeY, nodeX)));
  }

  function cross(a, b) {
    return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
  }

  function vertexLongitude(axes, latitude) {
    const theta = degToRad(axes.armc);
    const phi = degToRad(latitude);
    const eps = degToRad(axes.obliquity);
    const north = { x: -Math.sin(phi) * Math.cos(theta), y: -Math.sin(phi) * Math.sin(theta), z: Math.cos(phi) };
    const eclipticNorth = { x: 0, y: -Math.sin(eps), z: Math.cos(eps) };
    const east = { x: -Math.sin(theta), y: Math.cos(theta), z: 0 };
    let vertex = cross(eclipticNorth, north);
    if (vertex.x * east.x + vertex.y * east.y + vertex.z * east.z > 0) {
      vertex = { x: -vertex.x, y: -vertex.y, z: -vertex.z };
    }
    const eclipticY = vertex.y * Math.cos(eps) + vertex.z * Math.sin(eps);
    return normalize(radToDeg(Math.atan2(eclipticY, vertex.x)));
  }

  function isAboveHorizon(longitude, axes, latitude) {
    const data = eclipticEquatorialData(longitude, axes.obliquity, latitude);
    if (!data) return false;
    const hourAngle = degToRad(signedAngle(axes.armc - data.rightAscension));
    const phi = degToRad(latitude);
    const dec = degToRad(data.declination);
    return Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle) >= 0;
  }

  function aspectOrbLimit(pointA, pointB, aspectKey) {
    if (aspectKey === 'sextile') return 6;
    if (['Sun', 'Moon'].includes(pointA.key) || ['Sun', 'Moon'].includes(pointB.key)) return 10;
    return 7;
  }

  function calculateAspects(points) {
    const aspects = [];
    for (let first = 0; first < points.length; first += 1) {
      for (let second = first + 1; second < points.length; second += 1) {
        const pointA = points[first];
        const pointB = points[second];
        const separation = Math.abs(signedAngle(pointA.longitude - pointB.longitude));
        const match = ASPECT_TYPES
          .map(type => ({ ...type, actualOrb: Math.abs(separation - type.angle), orbLimit: aspectOrbLimit(pointA, pointB, type.key) }))
          .filter(type => type.actualOrb <= type.orbLimit + 1e-10)
          .sort((a, b) => a.actualOrb - b.actualOrb)[0];
        if (match) {
          const speedsAvailable = Number.isFinite(pointA.speed) && Number.isFinite(pointB.speed);
          let phase = null;
          if (speedsAvailable) {
            const futureSeparation = Math.abs(signedAngle(
              (pointA.longitude + pointA.speed / 100) - (pointB.longitude + pointB.speed / 100),
            ));
            const futureOrb = Math.abs(futureSeparation - match.angle);
            phase = Math.abs(futureOrb - match.actualOrb) < 1e-8 ? 'stationary' : futureOrb < match.actualOrb ? 'applying' : 'separating';
          }
          aspects.push({ a: pointA, b: pointB, separation, phase, ...match });
        }
      }
    }
    return aspects.sort((a, b) => a.actualOrb - b.actualOrb);
  }

  function calculate(input, Astronomy) {
    if (!Astronomy) throw calculationError('ENGINE_UNAVAILABLE', 'The astronomy calculation engine is unavailable.');
    const latitude = Number(input.lat);
    const longitude = Number(input.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw calculationError('INVALID_COORDINATES', 'Valid birth latitude and longitude are required.');
    }
    const resolvedTime = resolveBirthTime(input);
    const date = resolvedTime.date;
    const axes = calculateAxes(Astronomy, date, latitude, longitude);
    const houses = calculatePlacidusHouses(axes, latitude);
    const points = PLANET_KEYS.map(key => {
      const pointLongitude = getPlanetLongitude(Astronomy, key, date);
      const speed = planetSpeed(Astronomy, key, date);
      return { key, kind: 'planet', longitude: pointLongitude, house: assignHouse(pointLongitude, houses), speed, retrograde: speed < 0 };
    });

    const pointByKey = key => points.find(point => point.key === key);
    const northNode = trueNodeLongitude(Astronomy, date);
    const southNode = normalize(northNode + 180);
    const isDayChart = isAboveHorizon(pointByKey('Sun').longitude, axes, latitude);
    const fortune = normalize(axes.asc + (isDayChart
      ? pointByKey('Moon').longitude - pointByKey('Sun').longitude
      : pointByKey('Sun').longitude - pointByKey('Moon').longitude));
    const vertex = vertexLongitude(axes, latitude);
    const specialPoints = [
      { key: 'Ascendant', kind: 'angle', longitude: axes.asc, house: 1 },
      { key: 'Descendant', kind: 'angle', longitude: normalize(axes.asc + 180), house: 7 },
      { key: 'Midheaven', kind: 'angle', longitude: axes.mc, house: 10 },
      { key: 'ImumCoeli', kind: 'angle', longitude: normalize(axes.mc + 180), house: 4 },
      { key: 'TrueNode', kind: 'node', longitude: northNode, house: assignHouse(northNode, houses) },
      { key: 'SouthNode', kind: 'node', longitude: southNode, house: assignHouse(southNode, houses) },
      { key: 'Fortune', kind: 'arabic-part', longitude: fortune, house: assignHouse(fortune, houses) },
      { key: 'Vertex', kind: 'auxiliary-angle', longitude: vertex, house: assignHouse(vertex, houses) },
    ];
    const aspectPoints = [
      ...points,
      ...specialPoints.filter(point => ['Ascendant', 'Midheaven', 'TrueNode', 'Fortune'].includes(point.key)),
    ];
    return {
      input: { ...input }, date, timeZone: resolvedTime.timeZone,
      points, specialPoints, houses,
      asc: axes.asc, mc: axes.mc, armc: axes.armc, obliquity: axes.obliquity,
      aspects: calculateAspects(aspectPoints),
      sect: isDayChart ? 'day' : 'night', settings: { ...SETTINGS }, fallback: false,
      timeKnown: true, timeMode: input.timeMode === 'rectified' ? 'rectified' : 'exact', uncertainty: null,
      rectification: input.timeMode === 'rectified' ? {
        method: input.rectificationMethod || 'manual',
        confidence: input.rectificationConfidence || 'medium',
        note: input.rectificationNote || '',
        provenance: 'user-selected rectified time',
      } : null,
    };
  }

  function clockMinutes(value) {
    const match = /^(\d{2}):(\d{2})$/.exec(String(value || ''));
    if (!match) throw calculationError('INVALID_TIME_RANGE', `Invalid time range value: ${value}`);
    const minutes = Number(match[1]) * 60 + Number(match[2]);
    if (minutes < 0 || minutes > 1439) throw calculationError('INVALID_TIME_RANGE', `Invalid time range value: ${value}`);
    return minutes;
  }

  function clockText(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function calculateTimeSnapshot(input, Astronomy) {
    const latitude = Number(input.lat);
    const longitude = Number(input.lon);
    const resolvedTime = resolveBirthTime(input);
    const date = resolvedTime.date;
    const axes = calculateAxes(Astronomy, date, latitude, longitude);
    const points = PLANET_KEYS.map(key => {
      const pointLongitude = getPlanetLongitude(Astronomy, key, date);
      const speed = planetSpeed(Astronomy, key, date);
      return { key, kind: 'planet', longitude: pointLongitude, house: null, speed, retrograde: speed < 0 };
    });
    const northNode = { key: 'TrueNode', kind: 'node', longitude: trueNodeLongitude(Astronomy, date), house: null };
    return {
      input: { ...input }, date, timeZone: resolvedTime.timeZone, axes, points,
      northNode,
      aspects: calculateAspects([...points, northNode]),
    };
  }

  function signIndicesFor(longitudes) {
    return [...new Set(longitudes.map(longitude => Math.floor(normalize(longitude) / 30)))].sort((a, b) => a - b);
  }

  function enrichUncertainPoint(referencePoint, samples) {
    const longitudes = samples.map(point => point.longitude);
    const offsets = longitudes.map(longitude => signedAngle(longitude - referencePoint.longitude));
    return {
      ...referencePoint,
      house: null,
      possibleSignIndices: signIndicesFor(longitudes),
      longitudeMin: normalize(referencePoint.longitude + Math.min(...offsets)),
      longitudeMax: normalize(referencePoint.longitude + Math.max(...offsets)),
      longitudeSpan: Math.max(...offsets) - Math.min(...offsets),
    };
  }

  function stableUncertainAspects(snapshots, allReferencePoints) {
    const aspectMaps = snapshots.map(snapshot => new Map(snapshot.aspects.map(aspect => [
      `${aspect.a.key}|${aspect.b.key}|${aspect.key}`,
      aspect,
    ])));
    if (!aspectMaps.length) return [];
    const stable = [];
    for (const [key, firstAspect] of aspectMaps[0]) {
      const occurrences = aspectMaps.map(map => map.get(key));
      if (occurrences.some(aspect => !aspect)) continue;
      const maxOrb = Math.max(...occurrences.map(aspect => aspect.actualOrb));
      const minOrb = Math.min(...occurrences.map(aspect => aspect.actualOrb));
      stable.push({
        ...firstAspect,
        a: allReferencePoints.find(point => point.key === firstAspect.a.key),
        b: allReferencePoints.find(point => point.key === firstAspect.b.key),
        actualOrb: maxOrb,
        minOrb,
        maxOrb,
        stableAcrossRange: true,
      });
    }
    return stable.sort((a, b) => a.maxOrb - b.maxOrb);
  }

  function calculateUncertain(input, Astronomy) {
    if (!Astronomy) throw calculationError('ENGINE_UNAVAILABLE', 'The astronomy calculation engine is unavailable.');
    const latitude = Number(input.lat);
    const longitude = Number(input.lon);
    if (!Number.isFinite(latitude) || latitude <= -90 || latitude >= 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw calculationError('INVALID_COORDINATES', 'Valid birth latitude and longitude are required.');
    }
    const timeMode = input.timeMode === 'approximate' ? 'approximate' : 'unknown';
    const startMinute = timeMode === 'unknown' ? 0 : clockMinutes(input.timeRangeStart);
    const endMinute = timeMode === 'unknown' ? 1439 : clockMinutes(input.timeRangeEnd);
    if (endMinute <= startMinute) throw calculationError('INVALID_TIME_RANGE', 'The approximate birth-time range must end after it starts.');
    const requestedMinutes = [];
    for (let minute = startMinute; minute <= endMinute; minute += 15) requestedMinutes.push(minute);
    if (requestedMinutes[requestedMinutes.length - 1] !== endMinute) requestedMinutes.push(endMinute);

    const sampled = [];
    requestedMinutes.forEach(localMinute => {
      const sampleInput = { ...input, time: clockText(localMinute), timeMode: 'exact' };
      try {
        sampled.push({ localMinute, snapshot: calculateTimeSnapshot(sampleInput, Astronomy) });
      } catch (error) {
        if (error.code === 'NONEXISTENT_LOCAL_TIME') return;
        if (error.code === 'AMBIGUOUS_LOCAL_TIME') {
          ['earlier', 'later'].forEach(timeDisambiguation => {
            sampled.push({ localMinute, snapshot: calculateTimeSnapshot({ ...sampleInput, timeDisambiguation }, Astronomy) });
          });
          return;
        }
        throw error;
      }
    });
    if (!sampled.length) throw calculationError('TIME_RANGE_UNAVAILABLE', 'No valid instants exist in the selected birth-time range.');

    const midpoint = (startMinute + endMinute) / 2;
    const referenceSample = [...sampled].sort((a, b) => Math.abs(a.localMinute - midpoint) - Math.abs(b.localMinute - midpoint))[0];
    const snapshots = sampled.map(item => item.snapshot);
    const reference = referenceSample.snapshot;
    const points = reference.points.map(point => enrichUncertainPoint(
      point,
      snapshots.map(snapshot => snapshot.points.find(candidate => candidate.key === point.key)),
    ));
    const trueNode = enrichUncertainPoint(reference.northNode, snapshots.map(snapshot => snapshot.northNode));
    const southNode = {
      ...trueNode,
      key: 'SouthNode',
      longitude: normalize(trueNode.longitude + 180),
      longitudeMin: normalize(trueNode.longitudeMin + 180),
      longitudeMax: normalize(trueNode.longitudeMax + 180),
      possibleSignIndices: trueNode.possibleSignIndices.map(signIndex => (signIndex + 6) % 12).sort((a, b) => a - b),
    };
    const specialPoints = [trueNode, southNode];
    const allReferencePoints = [...points, ...specialPoints];
    const aspects = stableUncertainAspects(snapshots, allReferencePoints);
    const possibleAscendantSigns = [...new Set(snapshots.map(snapshot => Math.floor(snapshot.axes.asc / 30)))].sort((a, b) => a - b);

    return {
      input: { ...input }, date: reference.date, timeZone: reference.timeZone,
      points, specialPoints, houses: [], asc: null, mc: null, armc: null, obliquity: reference.axes.obliquity,
      aspects, sect: null, settings: { ...SETTINGS }, fallback: false,
      timeKnown: false, timeMode,
      uncertainty: {
        start: clockText(startMinute), end: clockText(endMinute), sampleCount: snapshots.length,
        possibleAscendantSigns,
        moonSignConfirmed: points.find(point => point.key === 'Moon').possibleSignIndices.length === 1,
        disabled: ['houses', 'angles', 'fortune', 'vertex', 'sect'],
      },
    };
  }

  function astrodoorDisplayParts(longitude) {
    const normalized = normalize(longitude);
    const signIndex = Math.floor(normalized / 30);
    const withinSign = normalized - signIndex * 30;
    const degree = Math.floor(withinSign + 1e-10);
    const minute = Math.floor((withinSign - degree) * 60 + 1e-8);
    return { signIndex, degree, minute };
  }

  return Object.freeze({
    SETTINGS,
    normalize,
    signedAngle,
    resolveBirthTime,
    meanObliquity,
    calculateAxes,
    calculatePlacidusHouses,
    assignHouse,
    trueNodeLongitude,
    vertexLongitude,
    calculateAspects,
    astrodoorDisplayParts,
    calculate,
    calculateUncertain,
  });
}));
