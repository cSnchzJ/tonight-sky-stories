// "Esta semana en el cielo": what happens in the visitor's sky in the next seven nights, computed
// in the browser with astronomy-engine. Nothing here is written by hand, so nothing needs a
// source beyond the ephemeris itself: Moon phases, the Moon passing close to a planet or a
// bright star, planets at opposition, solstices and equinoxes. (Meteor showers are left out on
// purpose: their dates come from a published calendar, which would have to be cited.)

import { clockLabel, directionOf, eveningMoment, getPlace, position } from './sky';
import type { Focus } from './skyview';

export interface SkyEvent {
  when: Date; // the moment to show in the sky (in the evening window, 7 pm to 5 am)
  title: string;
  detail: string;
  icon: 'moon' | 'planets' | 'stars' | 'constellations';
  focus?: Focus;
}

/** A fixed thing the Moon can pass by (from the catalog): J2000 RA in hours, Dec in degrees. */
export interface Landmark {
  name: string;
  ra: number;
  dec: number;
}

type Planet = 'Venus' | 'Mars' | 'Jupiter' | 'Saturn';
const PLANETS: Record<Planet, string> = { Venus: 'Venus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno' };

const DAY = 86_400_000;
const CLOSE = 6; // degrees: closer than this, "la Luna junto a…" is worth going out for
const MIN_ALT = 15; // both must be well above the buildings

const MOON: Focus = { kind: 'body', body: 'Moon', label: 'La Luna' };

// Phases: what anyone can see that night, true for every month (geometry, not folklore).
const PHASES = [
  { title: 'Luna nueva', hour: 21, focus: false, detail: 'La Luna no se ve: es la noche más oscura del mes, la mejor para buscar estrellas.' },
  { title: 'Cuarto creciente', hour: 20, focus: true, detail: 'Media Luna iluminada. Se ve desde que anochece hasta cerca de la medianoche.' },
  { title: 'Luna llena', hour: 22, focus: true, detail: 'Sale por el este cuando se pone el Sol y está en el cielo toda la noche.' },
  { title: 'Cuarto menguante', hour: 28, focus: true, detail: 'La otra media Luna. Sale cerca de la medianoche y se ve de madrugada.' },
];

export interface MoonNight {
  when: Date; // when to look: the Moon at its highest between 7 pm and 5 am
  evening: Date; // 9 pm, to name the night
  lit: number; // fraction of the disc that is lit, 0 to 1
  waxing: boolean; // lit side on the right (as seen from Mexico) while it grows
  up: boolean; // clears the buildings at some moment of the night
}

/** The Moon of the next seven nights. */
export async function moonNights(now: Date): Promise<MoonNight[]> {
  const A = await import('astronomy-engine');
  const at = getPlace();
  const obs = new A.Observer(at.lat, at.lon, at.elev ?? 0);
  const start = eveningMoment(now, 12);
  return Array.from({ length: 7 }, (_, night) => {
    const day = new Date(start.getTime() + night * DAY);
    let best = { when: eveningMoment(day, 21), alt: -90 };
    for (let h = 19; h <= 29; h++) {
      const when = eveningMoment(day, h);
      const e = A.Equator(A.Body.Moon, when, obs, true, true);
      const { altitude: alt } = A.Horizon(when, obs, e.ra, e.dec);
      if (alt > best.alt) best = { when, alt };
    }
    return {
      when: best.when,
      evening: eveningMoment(day, 21),
      lit: A.Illumination(A.Body.Moon, best.when).phase_fraction,
      waxing: A.MoonPhase(best.when) < 180,
      up: best.alt >= MIN_ALT,
    };
  });
}

export async function skyWeek(now: Date, landmarks: Landmark[]): Promise<{ week: SkyEvent[]; coming: SkyEvent[] }> {
  const A = await import('astronomy-engine');
  const at = getPlace();
  const obs = new A.Observer(at.lat, at.lon, at.elev ?? 0);
  const start = eveningMoment(now, 12); // noon before tonight
  const end = new Date(start.getTime() + 7 * DAY);
  const inWeek = (d: Date) => d >= start && d < end;
  const week: SkyEvent[] = [];
  const coming: SkyEvent[] = [];

  // 1. Moon phases.
  for (let q = A.SearchMoonQuarter(start); q.time.date < end; q = A.NextMoonQuarter(q)) {
    const p = PHASES[q.quarter];
    week.push({
      when: eveningMoment(q.time.date, p.hour),
      title: p.title,
      detail: p.detail,
      icon: 'moon',
      focus: p.focus ? MOON : undefined,
    });
  }

  // 2. The Moon close to a planet or a bright star: each night, every hour, both above 15°.
  // J2000 coordinates for all, topocentric for the Moon (from CDMX it shifts up to a degree).
  const radec = (body: string, t: Date) => {
    const e = A.Equator(body as any, t, obs, false, true);
    return { ra: e.ra, dec: e.dec };
  };
  const partners = [
    ...(Object.keys(PLANETS) as Planet[]).map((b) => ({ name: PLANETS[b], at: (t: Date) => radec(b, t), planet: b as Planet | null })),
    ...landmarks.map((l) => ({ name: l.name, at: () => ({ ra: l.ra, dec: l.dec }), planet: null })),
  ];
  for (const p of partners) {
    let best: { sep: number; t: Date; az: number } | null = null;
    for (let night = 0; night < 7; night++) {
      for (let h = 19; h <= 29; h++) {
        const t = eveningMoment(new Date(start.getTime() + night * DAY), h);
        const m = radec('Moon', t);
        const o = p.at(t);
        const mh = position(m.ra, m.dec, t);
        const oh = position(o.ra, o.dec, t);
        if (mh.alt < MIN_ALT || oh.alt < MIN_ALT) continue;
        const sep = separation(m.ra, m.dec, o.ra, o.dec);
        if (!best || sep < best.sep) best = { sep, t, az: mh.az };
      }
    }
    if (best && best.sep < CLOSE) {
      const deg = Math.max(1, Math.round(best.sep));
      week.push({
        when: best.t,
        title: `La Luna junto a ${p.name}`,
        detail: `A las ${clockLabel(best.t)}, hacia el ${directionOf(best.az)}: están a ${deg}°, menos que un puño con el brazo estirado.`,
        icon: p.planet ? 'planets' : 'stars',
        focus: { ...MOON, label: `La Luna y ${p.name}` },
      });
    }
  }

  // 3. Planets at opposition: Earth passes between the Sun and the planet, which is then up all
  // night and at its brightest of the year. Within a week it's news; within ~10 weeks, a countdown.
  for (const b of ['Mars', 'Jupiter', 'Saturn'] as const) {
    const t = A.SearchRelativeLongitude(b, 0, start).date;
    const ev: SkyEvent = {
      when: eveningMoment(t, 24),
      title: `${PLANETS[b]} en oposición`,
      detail: `La Tierra pasa entre el Sol y ${PLANETS[b]}: sale al anochecer, está toda la noche y brilla más que en todo el año.`,
      icon: 'planets',
      focus: { kind: 'body', body: b, label: PLANETS[b] },
    };
    if (inWeek(t)) week.push(ev);
    else if (t.getTime() - start.getTime() < 75 * DAY) coming.push(ev);
  }

  // 4. Solstices and equinoxes.
  const y = start.getUTCFullYear();
  for (const s of [A.Seasons(y), A.Seasons(y + 1)]) {
    const seasons = [
      { t: s.mar_equinox.date, title: 'Equinoccio de primavera', detail: 'El día y la noche duran casi lo mismo.' },
      { t: s.jun_solstice.date, title: 'Solsticio de verano', detail: 'La noche más corta del año en el hemisferio norte.' },
      { t: s.sep_equinox.date, title: 'Equinoccio de otoño', detail: 'El día y la noche duran casi lo mismo.' },
      { t: s.dec_solstice.date, title: 'Solsticio de invierno', detail: 'La noche más larga del año en el hemisferio norte.' },
    ];
    for (const e of seasons) if (inWeek(e.t)) week.push({ when: eveningMoment(e.t, 21), title: e.title, detail: e.detail, icon: 'stars' });
  }

  week.sort((a, b) => a.when.getTime() - b.when.getTime());
  coming.sort((a, b) => a.when.getTime() - b.when.getTime());
  return { week, coming };
}

/** Angle between two points of the sky (RA in hours, Dec in degrees), in degrees. */
function separation(ra1: number, dec1: number, ra2: number, dec2: number): number {
  const r = Math.PI / 180;
  const c =
    Math.sin(dec1 * r) * Math.sin(dec2 * r) + Math.cos(dec1 * r) * Math.cos(dec2 * r) * Math.cos((ra1 - ra2) * 15 * r);
  return Math.acos(Math.min(1, Math.max(-1, c))) / r;
}
