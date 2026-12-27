/**
 * Fêtes du calendrier hindou, calculées sans table ni connexion : Intl ne connaît que le calendrier
 * civil indien. Une fête tombe un « tithi » (trentième du mois lunaire, 12° d'écart entre la Lune et
 * le Soleil) d'un mois nommé d'après la place du Soleil parmi les étoiles. Le jour retenu est celui où
 * le tithi est en cours à l'heure propre à la fête (lever du soleil, midi, soir, minuit), à Delhi.
 * Positions du Soleil et de la Lune : Meeus, « Astronomical Algorithms », à 0,05° près. Dates
 * vérifiées de 2024 à 2030 (`hindu.test.ts`) ; d'une région à l'autre, elles varient d'un jour.
 */
import { addDays, makeDay, type DayKey } from "../tasks/day";

/** Mois lunaires, dans l'ordre (0 : Chaitra, en mars ou avril). */
const CHAITRA = 0;
const VAISHAKHA = 1;
const ASHADHA = 3;
const SHRAVANA = 4;
const BHADRAPADA = 5;
const ASHWIN = 6;
const KARTIKA = 7;
const MAGHA = 10;
const PHALGUNA = 11;

const RAD = Math.PI / 180;
const J2000 = 2451545;
/** Écart entre l'heure des calculs et l'heure universelle (environ 70 s), en jours. */
const DELTA_T = 70 / 86400;
const turn = (degrees: number) => ((degrees % 360) + 360) % 360;
/** Écart signé entre deux angles, de -180 à 180. */
const gap = (degrees: number) => turn(degrees + 180) - 180;
const sin = (degrees: number) => Math.sin(degrees * RAD);
const cos = (degrees: number) => Math.cos(degrees * RAD);

/** Longitude du Soleil, à l'instant `jd` (jour julien, heure universelle). */
function sunLongitude(jd: number): number {
  const t = (jd + DELTA_T - J2000) / 36525;
  const m = 357.52911 + 35999.05029 * t;
  return turn(280.46646 + 36000.76983 * t + (1.914602 - 0.004817 * t) * sin(m) + 0.019993 * sin(2 * m) + 0.000289 * sin(3 * m) - 0.0057);
}

/** Principales inégalités de la Lune : coefficient, puis multiples de D, M, M' et F. */
const MOON_TERMS: readonly (readonly [number, number, number, number, number])[] = [
  [6.288774, 0, 0, 1, 0],
  [1.274027, 2, 0, -1, 0],
  [0.658314, 2, 0, 0, 0],
  [0.213618, 0, 0, 2, 0],
  [-0.185116, 0, 1, 0, 0],
  [-0.114332, 0, 0, 0, 2],
  [0.058793, 2, 0, -2, 0],
  [0.057066, 2, -1, -1, 0],
  [0.053322, 2, 0, 1, 0],
  [0.045758, 2, -1, 0, 0],
  [-0.040923, 0, 1, -1, 0],
  [-0.03472, 1, 0, 0, 0],
  [-0.030383, 0, 1, 1, 0],
  [0.015327, 2, 0, 0, -2],
  [-0.012528, 0, 0, 1, 2],
  [0.01098, 0, 0, 1, -2],
  [0.010675, 4, 0, -1, 0],
  [0.010034, 0, 0, 3, 0],
];

function moonLongitude(jd: number): number {
  const t = (jd + DELTA_T - J2000) / 36525;
  const d = 297.8501921 + 445267.1114034 * t;
  const m = 357.5291092 + 35999.0502909 * t;
  const mp = 134.9633964 + 477198.8675055 * t;
  const f = 93.272095 + 483202.0175233 * t;
  return turn(MOON_TERMS.reduce((sum, [c, a, b, e, g]) => sum + c * sin(a * d + b * m + e * mp + g * f), 218.3164477 + 481267.88123421 * t));
}

const elongation = (jd: number) => turn(moonLongitude(jd) - sunLongitude(jd));

/** Précession depuis l'origine du zodiaque indien (Lahiri, officielle en Inde). */
const ayanamsa = (jd: number) => 23.853 + ((jd - J2000) / 365.25) * (50.29 / 3600);
const siderealSun = (jd: number) => turn(sunLongitude(jd) - ayanamsa(jd));
const siderealMoon = (jd: number) => turn(moonLongitude(jd) - ayanamsa(jd));

/** Instant proche de `from` où l'angle vaut `target` (`speed` : degrés par jour). */
function solve(angle: (jd: number) => number, target: number, from: number, speed: number): number {
  let jd = from;
  for (let i = 0; i < 12; i++) jd -= gap(angle(jd) - target) / speed;
  return jd;
}

const MOON_SPEED = 360 / 29.530588861;
const SUN_SPEED = 360 / 365.25636;

/** Minuit de Delhi (heure de l'Inde) au début du jour, en jour julien. */
const midnight = (day: DayKey) => Date.parse(`${day}T00:00:00+05:30`) / 86_400_000 + 2440587.5;
const dayAt = (jd: number): DayKey => new Date((jd - 2440587.5) * 86_400_000 + 5.5 * 3_600_000).toISOString().slice(0, 10);

const LATITUDE = 28.64;
const LONGITUDE = 77.21;

/** Lever et coucher du soleil à Delhi. */
function daylight(day: DayKey): { rise: number; set: number } {
  const noonGuess = midnight(day) + 0.5;
  const sun = sunLongitude(noonGuess);
  const mean = 280.46646 + 0.98564736 * (noonGuess - J2000);
  const ascension = Math.atan2(cos(23.436) * sin(sun), cos(sun)) / RAD;
  // Midi solaire : décalage de Delhi sur le méridien de l'heure indienne (82,5°) et équation du temps.
  const noon = midnight(day) + 0.5 + (82.5 - LONGITUDE) / 360 - gap(mean - 0.0057 - ascension) / 360;
  const declination = Math.asin(sin(23.436) * sin(sun)) / RAD;
  const half = Math.acos((sin(-0.833) - sin(LATITUDE) * sin(declination)) / (cos(LATITUDE) * cos(declination))) / RAD / 360;
  return { rise: noon - half, set: noon + half };
}

/** Moment du jour qui décide de la date d'une fête. */
type Moment = "lever" | "matin" | "midi" | "apres-midi" | "soir" | "minuit";

function momentOf(day: DayKey, moment: Moment): number {
  const { rise, set } = daylight(day);
  if (moment === "lever") return rise;
  // Le tithi doit durer encore 2 h 24 (trois « muhurtas ») après le lever.
  if (moment === "matin") return rise + 0.1;
  if (moment === "midi") return (rise + set) / 2;
  // « Aparahna » : quatrième cinquième du jour.
  if (moment === "apres-midi") return rise + (set - rise) * 0.7;
  if (moment === "soir") return set + 0.08;
  return (set + daylight(addDays(day, 1)).rise) / 2;
}

/**
 * Jour où le tithi, de `start` à `end`, est en cours au moment voulu. Deux jours conviennent : le
 * premier, ou le dernier (`last`). Aucun : le jour où il commence
 * pour une fête du lever du soleil, sinon celui où il finit.
 */
function dayOfTithi(start: number, end: number, moment: Moment, last = false): DayKey {
  const first = dayAt(start - 1);
  const days = Array.from({ length: 4 }, (_, i) => addDays(first, i)).filter((d) => {
    const at = momentOf(d, moment);
    return at >= start && at < end;
  });
  return (last ? days[days.length - 1] : days[0]) ?? dayAt(moment === "lever" ? start : end);
}

/** Nouvelle lune qui ouvre chaque mois lunaire de l'année ; un mois intercalaire est laissé de côté. */
function monthStarts(year: number): Map<number, number> {
  const starts = new Map<number, number>();
  const first = Math.floor((midnight(`${year}-01-01`) - 2451550.09766) / 29.530588861) - 1;
  const moons = Array.from({ length: 16 }, (_, i) => solve(elongation, 0, 2451550.09766 + 29.530588861 * (first + i), MOON_SPEED));
  const sign = (jd: number) => Math.floor(siderealSun(jd) / 30);
  for (let i = 0; i < moons.length - 1; i++) {
    const at = sign(moons[i]!);
    if (at === sign(moons[i + 1]!)) continue;
    const month = (at + 1) % 12;
    // Magha et Phalguna de l'année ; les mois qui débordent sur l'année suivante sont écartés.
    if (dayAt(moons[i]! + 15).startsWith(String(year)) && !starts.has(month)) starts.set(month, moons[i]!);
  }
  return starts;
}

export type HinduFeast =
  | "sankranti"
  | "vasant"
  | "shivaratri"
  | "holi"
  | "vaisakhi"
  | "ugadi"
  | "rama"
  | "mahavir"
  | "hanuman"
  | "bouddha"
  | "ratha"
  | "raksha"
  | "janmashtami"
  | "ganesh"
  | "onam"
  | "navaratri"
  | "dussehra"
  | "karva"
  | "dhanteras"
  | "diwali"
  | "bhai"
  | "chhath"
  | "nanak";

/** Mois, tithi (1 à 15 : lune croissante, 16 à 30 : décroissante), moment du jour, dernier des deux jours. */
const FEASTS: Record<Exclude<HinduFeast, "sankranti" | "vaisakhi" | "onam" | "holi">, readonly [number, number, Moment, boolean?]> = {
  vasant: [MAGHA, 5, "midi"],
  shivaratri: [MAGHA, 29, "minuit"],
  ugadi: [CHAITRA, 1, "lever"],
  rama: [CHAITRA, 9, "midi"],
  mahavir: [CHAITRA, 13, "lever"],
  hanuman: [CHAITRA, 15, "lever"],
  bouddha: [VAISHAKHA, 15, "lever"],
  ratha: [ASHADHA, 2, "lever"],
  raksha: [SHRAVANA, 15, "matin"],
  janmashtami: [SHRAVANA, 23, "lever"],
  ganesh: [BHADRAPADA, 4, "midi"],
  navaratri: [ASHWIN, 1, "lever"],
  dussehra: [ASHWIN, 10, "apres-midi"],
  karva: [ASHWIN, 19, "soir"],
  dhanteras: [ASHWIN, 28, "soir"],
  diwali: [ASHWIN, 30, "soir", true],
  bhai: [KARTIKA, 2, "apres-midi", true],
  chhath: [KARTIKA, 6, "lever"],
  nanak: [KARTIKA, 15, "lever"],
};

/** Dates fixées autrement par le gouvernement indien (listes officielles des jours fériés). */
const OFFICIAL: Partial<Record<HinduFeast, Record<number, DayKey>>> = {
  holi: { 2026: "2026-03-04", 2027: "2027-03-23" },
  diwali: { 2024: "2024-10-31" },
};

const cache = new Map<number, Record<HinduFeast, DayKey | null>>();

/** Date de chaque fête dans l'année grégorienne (`null` si elle n'y tombe pas). */
export function hinduFeasts(year: number): Record<HinduFeast, DayKey | null> {
  const known = cache.get(year);
  if (known) return known;
  const starts = monthStarts(year);
  const tithi = (month: number, n: number): [number, number] | null => {
    const start = starts.get(month);
    if (start === undefined) return null;
    const at = (k: number) => solve(elongation, (k * 12) % 360, start + (k * 29.530588861) / 30, MOON_SPEED);
    return [at(n - 1), at(n)];
  };
  const result = {} as Record<HinduFeast, DayKey | null>;
  for (const [feast, [month, n, moment, last]] of Object.entries(FEASTS) as [keyof typeof FEASTS, readonly [number, number, Moment, boolean?]][]) {
    const span = tithi(month, n);
    result[feast] = span ? dayOfTithi(span[0], span[1], moment, last) : null;
  }
  // Holi : le lendemain du soir de pleine lune où brûlent les feux (Holika Dahan).
  const full = tithi(PHALGUNA, 15);
  result.holi = full ? addDays(dayOfTithi(full[0], full[1], "soir", true), 1) : null;
  // Makar Sankranti : entrée du Soleil dans le Capricorne ; le lendemain si elle a lieu après le coucher.
  const entry = solve(siderealSun, 270, midnight(`${year}-01-14`), SUN_SPEED);
  const entryDay = dayAt(entry);
  result.sankranti = entry > daylight(entryDay).set ? addDays(entryDay, 1) : entryDay;
  // Vaisakhi, nouvel an solaire : entrée du Soleil dans le Bélier.
  result.vaisakhi = dayAt(solve(siderealSun, 0, midnight(`${year}-04-14`), SUN_SPEED));
  // Onam : la Lune dans Shravana (280° à 293° 20') pendant que le Soleil est dans le Lion.
  result.onam = onam(year);
  for (const [feast, dates] of Object.entries(OFFICIAL) as [HinduFeast, Record<number, DayKey>][]) if (dates[year]) result[feast] = dates[year];
  cache.set(year, result);
  return result;
}

function onam(year: number): DayKey | null {
  let found: DayKey | null = null;
  for (let day = makeDay(year, 8, 15)!; day <= `${year}-09-18`; day = addDays(day, 1)) {
    const { rise } = daylight(day);
    const sun = siderealSun(rise);
    const moon = siderealMoon(rise);
    if (sun < 120 || sun >= 150) continue;
    // Le mois du Lion peut contenir deux fois cette étoile : la seconde est retenue. Passée entre
    // deux levers du soleil, elle compte pour le jour où elle commence.
    const next = siderealMoon(daylight(addDays(day, 1)).rise);
    if ((moon >= 280 && moon < 280 + 40 / 3) || (moon < 280 && moon > 260 && next >= 280 + 40 / 3)) found = day;
  }
  return found;
}
