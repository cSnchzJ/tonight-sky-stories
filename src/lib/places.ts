// Where you look from. The site was piloted in Mexico City; the sky math works anywhere, so the
// visitor can pick any state capital (or their own location, which never leaves the phone).
// Coordinates are city centres to about 0.05°: for "high in the east at 9 pm" a few kilometres
// change nothing. Each place keeps its IANA time zone, so Quintana Roo (UTC-5), Sonora (UTC-7,
// no daylight saving) and Baja California (UTC-8, with daylight saving) get their own clocks.

export interface Place {
  id: string;
  name: string;
  state?: string; // for the list: "Mexicali (Baja California)"
  lat: number;
  lon: number;
  tz: string; // IANA time zone
  elev?: number; // metres above sea level, for the Moon's position (it shifts a little with height)
  horizon?: 'cdmx'; // the hand-made horizon with its volcanoes; elsewhere, a generic city
}

export const CDMX: Place = {
  id: 'cdmx', name: 'Ciudad de México', state: 'Ciudad de México', lat: 19.43, lon: -99.13, tz: 'America/Mexico_City', elev: 2240, horizon: 'cdmx',
};

export const PLACES: Place[] = [
  { id: 'ags', name: 'Aguascalientes', state: 'Aguascalientes', lat: 21.88, lon: -102.29, tz: 'America/Mexico_City', elev: 1880 },
  { id: 'mxl', name: 'Mexicali', state: 'Baja California', lat: 32.62, lon: -115.45, tz: 'America/Tijuana' },
  { id: 'lpz', name: 'La Paz', state: 'Baja California Sur', lat: 24.14, lon: -110.31, tz: 'America/Mazatlan' },
  { id: 'cam', name: 'Campeche', state: 'Campeche', lat: 19.85, lon: -90.53, tz: 'America/Merida' },
  { id: 'tgz', name: 'Tuxtla Gutiérrez', state: 'Chiapas', lat: 16.75, lon: -93.12, tz: 'America/Mexico_City', elev: 520 },
  { id: 'chh', name: 'Chihuahua', state: 'Chihuahua', lat: 28.63, lon: -106.09, tz: 'America/Chihuahua', elev: 1440 },
  CDMX,
  { id: 'slw', name: 'Saltillo', state: 'Coahuila', lat: 25.42, lon: -101.0, tz: 'America/Monterrey', elev: 1600 },
  { id: 'col', name: 'Colima', state: 'Colima', lat: 19.24, lon: -103.72, tz: 'America/Mexico_City', elev: 490 },
  { id: 'dgo', name: 'Durango', state: 'Durango', lat: 24.02, lon: -104.66, tz: 'America/Monterrey', elev: 1890 },
  { id: 'gto', name: 'Guanajuato', state: 'Guanajuato', lat: 21.02, lon: -101.26, tz: 'America/Mexico_City', elev: 2000 },
  { id: 'chi', name: 'Chilpancingo', state: 'Guerrero', lat: 17.55, lon: -99.5, tz: 'America/Mexico_City', elev: 1250 },
  { id: 'pac', name: 'Pachuca', state: 'Hidalgo', lat: 20.1, lon: -98.75, tz: 'America/Mexico_City', elev: 2400 },
  { id: 'gdl', name: 'Guadalajara', state: 'Jalisco', lat: 20.67, lon: -103.35, tz: 'America/Mexico_City', elev: 1560 },
  { id: 'tlc', name: 'Toluca', state: 'Estado de México', lat: 19.29, lon: -99.66, tz: 'America/Mexico_City', elev: 2660 },
  { id: 'mlm', name: 'Morelia', state: 'Michoacán', lat: 19.7, lon: -101.19, tz: 'America/Mexico_City', elev: 1920 },
  { id: 'cvj', name: 'Cuernavaca', state: 'Morelos', lat: 18.92, lon: -99.23, tz: 'America/Mexico_City', elev: 1510 },
  { id: 'tep', name: 'Tepic', state: 'Nayarit', lat: 21.5, lon: -104.89, tz: 'America/Mazatlan', elev: 920 },
  { id: 'mty', name: 'Monterrey', state: 'Nuevo León', lat: 25.69, lon: -100.32, tz: 'America/Monterrey', elev: 540 },
  { id: 'oax', name: 'Oaxaca', state: 'Oaxaca', lat: 17.06, lon: -96.73, tz: 'America/Mexico_City', elev: 1550 },
  { id: 'pue', name: 'Puebla', state: 'Puebla', lat: 19.04, lon: -98.21, tz: 'America/Mexico_City', elev: 2140 },
  { id: 'qro', name: 'Querétaro', state: 'Querétaro', lat: 20.59, lon: -100.39, tz: 'America/Mexico_City', elev: 1820 },
  { id: 'ctm', name: 'Chetumal', state: 'Quintana Roo', lat: 18.5, lon: -88.3, tz: 'America/Cancun' },
  { id: 'slp', name: 'San Luis Potosí', state: 'San Luis Potosí', lat: 22.15, lon: -100.98, tz: 'America/Mexico_City', elev: 1860 },
  { id: 'cul', name: 'Culiacán', state: 'Sinaloa', lat: 24.81, lon: -107.39, tz: 'America/Mazatlan' },
  { id: 'hmo', name: 'Hermosillo', state: 'Sonora', lat: 29.07, lon: -110.96, tz: 'America/Hermosillo' },
  { id: 'vsa', name: 'Villahermosa', state: 'Tabasco', lat: 17.99, lon: -92.93, tz: 'America/Mexico_City' },
  { id: 'cvm', name: 'Ciudad Victoria', state: 'Tamaulipas', lat: 23.74, lon: -99.15, tz: 'America/Monterrey', elev: 320 },
  { id: 'tla', name: 'Tlaxcala', state: 'Tlaxcala', lat: 19.32, lon: -98.24, tz: 'America/Mexico_City', elev: 2250 },
  { id: 'jal', name: 'Xalapa', state: 'Veracruz', lat: 19.54, lon: -96.91, tz: 'America/Mexico_City', elev: 1420 },
  { id: 'mid', name: 'Mérida', state: 'Yucatán', lat: 20.97, lon: -89.62, tz: 'America/Merida' },
  { id: 'zcl', name: 'Zacatecas', state: 'Zacatecas', lat: 22.77, lon: -102.58, tz: 'America/Mexico_City', elev: 2440 },
];

/** A place the visitor stored (from the list, or "Tu ubicación"), checked before use. */
export function validPlace(x: unknown): Place | null {
  const p = x as Place;
  if (!p || typeof p !== 'object') return null;
  if (typeof p.name !== 'string' || typeof p.tz !== 'string') return null;
  if (!(Math.abs(p.lat) <= 90) || !(Math.abs(p.lon) <= 180)) return null;
  try {
    new Intl.DateTimeFormat('en', { timeZone: p.tz }); // throws on an unknown zone
  } catch {
    return null;
  }
  const known = PLACES.find((k) => k.id === p.id);
  return known ?? { id: 'here', name: p.name.slice(0, 40), lat: p.lat, lon: p.lon, tz: p.tz };
}
