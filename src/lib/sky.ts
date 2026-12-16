// Where an object stands in tonight's sky, seen from the visitor's place (Mexico City unless they
// picked another one; see places.ts).
// Fixed objects (stars, constellations) use their J2000 coordinates: good to about a degree,
// enough to say "high in the east at 9 pm". The Moon and planets move against the stars, so
// their coordinates for each moment come from astronomy-engine, loaded only when needed.

import { CDMX, validPlace, type Place } from './places';

// The place every calculation uses. In the browser, the one the visitor picked (kept on their
// phone only); at build time, and by default, Mexico City (the Zócalo: every borough is within
// ~0.3°, which changes nothing here).
let here: Place = CDMX;
if (typeof localStorage !== 'undefined') {
  try {
    here = validPlace(JSON.parse(localStorage.getItem('tss-place') ?? 'null')) ?? CDMX;
  } catch {
    /* storage blocked or bad data: Mexico City */
  }
}
export const getPlace = () => here;

/** Remember a place on this phone. The page reloads so everything is computed for it. */
export function choosePlace(p: Place) {
  try {
    localStorage.setItem('tss-place', JSON.stringify(p));
  } catch {
    /* storage blocked: it lasts this page only */
  }
  here = p;
}

/** Hours to add to UTC for local clock time at the place, on that date (daylight saving included). */
const offsets = new Map<string, number>();
export function offsetHours(when: Date): number {
  const key = `${here.tz}|${Math.floor(when.getTime() / 3_600_000)}`;
  let off = offsets.get(key);
  if (off === undefined) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: here.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    }).formatToParts(when);
    const n = (t: string) => Number(parts.find((x) => x.type === t)!.value);
    const asUtc = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'));
    const minute = Math.floor(when.getTime() / 60_000) * 60_000; // the clock parts have no seconds
    off = Math.round((asUtc - minute) / 60_000) / 60;
    offsets.set(key, off);
  }
  return off;
}

// Evening window we recommend for families: 7 pm to 11:30 pm, every half hour.
const EVENING_HOURS = [19, 19.5, 20, 20.5, 21, 21.5, 22, 22.5, 23, 23.5];
const MIN_ALTITUDE = 20; // below this, buildings and haze usually hide it

const rad = Math.PI / 180;

export interface SkyPosition {
  alt: number; // degrees above the horizon
  az: number; // degrees from north, clockwise (90 = east)
}

/** Altitude and azimuth of an object (J2000 RA in hours, Dec in degrees) at a moment. */
export function position(ra: number, dec: number, when: Date): SkyPosition {
  const days = (when.getTime() - Date.UTC(2000, 0, 1, 12)) / 86_400_000;
  const gmst = 18.697374558 + 24.06570982441908 * days; // sidereal time at Greenwich, hours
  const lst = (((gmst + here.lon / 15) % 24) + 24) % 24;
  const ha = (lst - ra) * 15 * rad; // hour angle
  const [phi, delta] = [here.lat * rad, dec * rad];

  const sinAlt = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(ha);
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(
    -Math.sin(ha) * Math.cos(delta),
    Math.sin(delta) * Math.cos(phi) - Math.cos(delta) * Math.sin(phi) * Math.cos(ha),
  );
  return { alt: alt / rad, az: ((az / rad) + 360) % 360 };
}

export interface Tonight {
  visible: boolean;
  hour: number; // local hour of the best moment, e.g. 21.5 = 9:30 pm
  alt: number;
  az: number;
}

type Coords = (when: Date) => { ra: number; dec: number };

export type SkyObject =
  | { kind: 'fixed'; ra: number; dec: number }
  | { kind: 'body'; body: 'Moon' | 'Mars' | 'Jupiter' | 'Saturn' | 'Venus' };

/** Only the fields the calculation needs, so pages send the browser nothing else. */
export function skyObject(o: SkyObject): SkyObject {
  return o.kind === 'fixed' ? { kind: 'fixed', ra: o.ra, dec: o.dec } : { kind: 'body', body: o.body };
}

const MIN_MOON_LIT = 0.1; // a Moon less than 10% lit is a thin sliver near the Sun: skip it

/** The best moment of this evening (CDMX) to see the object, and whether it is up at all. */
export async function tonightFor(obj: SkyObject, now = new Date()): Promise<Tonight> {
  if (obj.kind === 'fixed') return tonight(() => obj, now);

  const A = await import('astronomy-engine');
  const observer = new A.Observer(here.lat, here.lon, here.elev ?? 0); // height shifts the Moon a little
  // Coordinates of date, as seen from CDMX (the Moon is close enough for that to matter).
  const best = tonight((when) => A.Equator(obj.body as any, when, observer, true, true), now);
  if (obj.body === 'Moon' && best.visible) {
    const when = eveningMoment(now, best.hour);
    best.visible = A.Illumination(A.Body.Moon, when).phase_fraction >= MIN_MOON_LIT;
  }
  return best;
}

// Local evening date: after midnight (before 6 am) it is still last night.
function eveningDate(now: Date): [number, number, number] {
  const local = new Date(now.getTime() + offsetHours(now) * 3_600_000);
  if (local.getUTCHours() < 6) local.setUTCDate(local.getUTCDate() - 1);
  return [local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()];
}

/** The moment `hour` (local, e.g. 21.5) of this evening in CDMX. */
export function eveningMoment(now: Date, hour: number): Date {
  const [y, m, d] = eveningDate(now);
  const noon = new Date(Date.UTC(y, m, d, 12));
  return new Date(Date.UTC(y, m, d) + (hour - offsetHours(noon)) * 3_600_000);
}

function tonight(coords: Coords, now: Date): Tonight {
  let best: Tonight = { visible: false, hour: EVENING_HOURS[0], alt: -90, az: 0 };
  for (const hour of EVENING_HOURS) {
    const when = eveningMoment(now, hour);
    const { ra, dec } = coords(when);
    const p = position(ra, dec, when);
    if (p.alt > best.alt) best = { visible: false, hour, ...p };
  }
  best.visible = best.alt >= MIN_ALTITUDE;
  return best;
}

const DIRECTIONS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];

/** "hacia el este, a media altura, a las 9:30 de la noche" */
export function describe(t: Tonight): string {
  const dir = DIRECTIONS[Math.round(t.az / 45) % 8];
  const height =
    t.alt >= 70 ? 'muy alto, casi sobre tu cabeza' : t.alt >= 40 ? 'a media altura' : 'bajito sobre el horizonte';
  const h = Math.floor(t.hour);
  const time = `${h - 12}:${t.hour % 1 ? '30' : '00'} de la noche`;
  return t.alt >= 70 ? `${height}, a las ${time}` : `hacia el ${dir}, ${height}, a las ${time}`;
}

/** "9:30 de la noche", "1:10 de la madrugada": the CDMX clock time of a moment, in words. */
export function clockLabel(when: Date): string {
  const local = new Date(when.getTime() + offsetHours(when) * 3_600_000);
  const h = local.getUTCHours();
  const m = String(local.getUTCMinutes()).padStart(2, '0');
  if (h >= 19 || h === 0) return `${h === 0 ? 12 : h - 12}:${m} de la noche`;
  if (h < 6) return `${h}:${m} de la madrugada`;
  if (h < 12) return `${h}:${m} de la mañana`;
  return `${h === 12 ? 12 : h - 12}:${m} de la tarde`;
}

/** "norte", "suroeste"... for an azimuth in degrees. */
export function directionOf(az: number): string {
  return DIRECTIONS[Math.round(az / 45) % 8];
}

/** "Esta noche", "Mañana", "sábado 19": which night a moment belongs to (after midnight counts as the night before). */
export function nightLabel(when: Date, now = new Date()): string {
  const night = (d: Date) => eveningMoment(d, 12).getTime();
  const days = Math.round((night(when) - night(now)) / 86_400_000);
  if (days === 0) return 'Esta noche';
  if (days === 1) return 'Mañana';
  if (days === -1) return 'Anoche';
  return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: days > 6 ? 'long' : undefined, timeZone: here.tz })
    .format(eveningMoment(when, 12))
    .replace(',', '');
}
