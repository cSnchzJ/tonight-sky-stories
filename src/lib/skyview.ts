// Tonight's sky over Mexico City, drawn as an illustration that is true to the sky: real stars
// with their color and brightness, constellation lines and names in Spanish, the Milky Way, the
// ecliptic, the Moon with tonight's phase and the planets where they really are, over the city's
// horizon with its mountains at their real compass bearing.
//
// Stereographic projection centred on where you look, like planetarium software: shapes stay
// true near the centre, so Orion looks like Orion.

import data from '../data/sky.json';
import { getPlace, offsetHours, position } from './sky';

const rad = Math.PI / 180;
const FONT = '"Fraunces Variable", Georgia, serif';

export type Body = 'Moon' | 'Mars' | 'Jupiter' | 'Saturn' | 'Venus';
export type Focus =
  | { kind: 'fixed'; ra: number; dec: number; constellation?: string; label: string }
  | { kind: 'body'; body: Body; label: string };

export interface SkyViewOptions {
  /** hero: wide view, horizon low, drag to look around. object: narrower view centred on `focus`. */
  mode: 'hero' | 'object';
  when: Date;
  focus?: Focus;
  /** Where to look first, degrees from north (hero only). */
  startAz?: number;
  /** hero: objects you can tap (they get a halo), and what to do when one is tapped. */
  targets?: { id: string; focus: Focus }[];
  onPick?: (id: string) => void;
  /** Called with the moment drawn, at the start and whenever it changes. */
  onTime?: (when: Date) => void;
}

/** The moment to draw: now if it is night in CDMX, else 9 pm tonight. */
export function skyMoment(now = new Date()): { when: Date; live: boolean } {
  const off = offsetHours(now);
  const local = new Date(now.getTime() + off * 3_600_000);
  const h = local.getUTCHours();
  if (h >= 19 || h < 5) return { when: now, live: true };
  const nine = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 21 - off);
  return { when: new Date(nine), live: false };
}

// ---------------------------------------------------------------- star look

/**
 * How a star of magnitude `mag` is drawn: radius in CSS pixels and opacity 0-1.
 * Smaller magnitude = brighter (Sirius -1.5, Polaris 2, the faintest in the data 5).
 */
function starStyle(mag: number): { r: number; a: number } {
  // TODO(human): decide how faint stars look under the city's light pollution.
  return { r: Math.max(0.6, 2.8 - 0.45 * mag), a: Math.min(1, Math.max(0.15, 1.25 - 0.2 * mag)) };
}

// Star colour from its B-V index: blue-white hot stars to orange cool ones.
const BV: [number, number, number, number][] = [
  [-0.3, 155, 176, 255], [0, 202, 216, 255], [0.3, 248, 247, 255], [0.6, 255, 244, 232],
  [0.9, 255, 228, 196], [1.2, 255, 210, 161], [1.6, 255, 181, 108],
];
function starColor(bv: number): string {
  let i = 0;
  while (i < BV.length - 2 && bv > BV[i + 1][0]) i++;
  const [b0, r0, g0, l0] = BV[i], [b1, r1, g1, l1] = BV[i + 1];
  const t = Math.min(1, Math.max(0, (bv - b0) / (b1 - b0)));
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `${m(r0, r1)},${m(g0, g1)},${m(l0, l1)}`;
}

/** Blend two #rrggbb colours. */
function mix(a: string, b: string, t: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t)).join(',')})`;
}

// ---------------------------------------------------------------- the horizon of CDMX

// Mountains as seen from the Zócalo: [azimuth, altitude] profiles. Bearings and heights are
// computed from their summits' coordinates and elevation (e.g. Popocatépetl 5,426 m, 70 km at
// 130°: 2.3° above the horizon); heights are drawn 3x so they read on a phone.
const EXAGGERATE = 3;
const MOUNTAINS: [number, number][][] = [
  // Sierra de Guadalupe, north
  [[334, 0], [342, 0.9], [350, 1.6], [356, 1.4], [3, 2], [10, 1.5], [18, 1], [28, 0]],
  // Iztaccíhuatl (the sleeping woman: head, chest, knees, feet) and Popocatépetl, east-southeast
  [[104, 0], [109, 0.4], [111.5, 1.3], [112.6, 1.75], [113.6, 1.55], [115.2, 2.05], [117, 2.45],
   [118.4, 2.7], [119.5, 2.4], [120.6, 2.5], [122, 2.0], [123.4, 1.5], [124.6, 1.1], [127, 1.7],
   [128.8, 2.25], [129.6, 2.3], [130.6, 2.3], [132, 1.85], [135, 1.0], [139, 0.3], [143, 0]],
  // Ajusco, south-southwest
  [[188, 0], [195, 0.5], [200, 1.4], [205, 2.7], [208.5, 3.3], [212, 3.0], [217, 1.9], [224, 0.7], [232, 0]],
];

// Buildings all around, taller towards Reforma (west) — deterministic, so the city never shuffles.
const BUILDINGS: { az: number; w: number; h: number; lit: number }[] = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = [];
  for (let az = 0; az < 360; ) {
    const w = 0.6 + rnd() * 1.6;
    const reforma = az > 245 && az < 295;
    const h = (reforma ? 0.8 : 0.25) + rnd() * (reforma ? 1.8 : 0.7);
    out.push({ az, w, h, lit: Math.floor(rnd() * 1e6) });
    az += w + rnd() * 0.4;
  }
  return out;
})();

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

// ---------------------------------------------------------------- geometry

interface View { az0: number; alt0: number; scale: number; cx: number; cy: number; w: number; h: number }
type XY = [number, number] | null;

function projector(v: View) {
  const sa0 = Math.sin(v.alt0 * rad), ca0 = Math.cos(v.alt0 * rad);
  return (alt: number, az: number, limit = -0.2): XY => {
    const sa = Math.sin(alt * rad), ca = Math.cos(alt * rad);
    const d = (az - v.az0) * rad, cd = Math.cos(d);
    const cosc = sa0 * sa + ca0 * ca * cd;
    if (cosc < limit) return null; // behind you
    const k = (2 / (1 + cosc)) * v.scale;
    return [v.cx + k * ca * Math.sin(d), v.cy - k * (ca0 * sa - sa0 * ca * cd)];
  };
}

/** Unit vector in the horizon frame (x east, y north, z up). */
const vec = (alt: number, az: number) => [Math.cos(alt * rad) * Math.sin(az * rad), Math.cos(alt * rad) * Math.cos(az * rad), Math.sin(alt * rad)];
const altaz = (v: number[]) => {
  const n = Math.hypot(v[0], v[1], v[2]);
  return { alt: Math.asin(v[2] / n) / rad, az: ((Math.atan2(v[0], v[1]) / rad) + 360) % 360 };
};

// ---------------------------------------------------------------- the view

interface BodyPos { body: Body; alt: number; az: number; phase?: number; sunAlt?: number; sunAz?: number }

export function createSkyView(canvas: HTMLCanvasElement, opts: SkyViewOptions) {
  const ctx = canvas.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let when = opts.when;
  let focus = opts.focus;
  let az0 = opts.startAz ?? 110;
  let lift = 0; // hero: degrees the view tilts up so a high object clears the title
  let city = 1; // city lights, 0 (all out, as on the night of the New Fire) to 1
  let sunAlt = -90; // degrees; between 0 and -18 the sky still holds the Sun's light (twilight)
  let bodies: BodyPos[] = [];
  let focusPos: { alt: number; az: number } | null = null;
  const targets = opts.targets ?? [];
  let targetPos: ({ alt: number; az: number } | null)[] = [];
  let hits: { id: string; x: number; y: number }[] = []; // where each target was last drawn

  // Horizontal coordinates of everything fixed, computed once per moment.
  const S = data.stars as number[];
  const n = S.length / 4;
  const starAlt = new Float32Array(n), starAz = new Float32Array(n);
  const starRGB: string[] = [];
  const twinkle = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    starRGB.push(starColor(S[i * 4 + 3]));
    twinkle[i] = Math.random() * Math.PI * 2;
  }
  const toHoriz = (raDeg: number, dec: number) => position(raDeg / 15, dec, when);
  let lines: { id: string; segs: { alt: number; az: number }[][] }[] = [];
  let names: { id: string; name: string; alt: number; az: number; rank: number }[] = [];
  let milky: { level: number; pts: { alt: number; az: number }[] }[] = [];
  let ecliptic: { alt: number; az: number }[] = [];

  function computeFixed() {
    for (let i = 0; i < n; i++) {
      const p = toHoriz(S[i * 4], S[i * 4 + 1]);
      starAlt[i] = p.alt;
      starAz[i] = p.az;
    }
    const L = data.lines as Record<string, number[][]>;
    lines = Object.entries(L).map(([id, segs]) => ({
      id,
      segs: segs.map((s) => Array.from({ length: s.length / 2 }, (_, j) => toHoriz(s[j * 2], s[j * 2 + 1]))),
    }));
    const N = data.names as unknown as Record<string, [string, number, number, number]>;
    names = Object.entries(N).map(([id, [name, ra, dec, rank]]) => ({ id, name, rank, ...toHoriz(ra, dec) }));
    milky = (data.milkyWay as unknown as [number, number[]][]).map(([level, r]) => ({
      level,
      pts: Array.from({ length: r.length / 2 }, (_, j) => toHoriz(r[j * 2], r[j * 2 + 1])),
    }));
    const eps = 23.44 * rad;
    ecliptic = [];
    for (let l = 0; l <= 360; l += 4) {
      const L2 = l * rad;
      const ra = Math.atan2(Math.sin(L2) * Math.cos(eps), Math.cos(L2)) / rad;
      const dec = Math.asin(Math.sin(eps) * Math.sin(L2)) / rad;
      ecliptic.push(toHoriz((ra + 360) % 360, dec));
    }
  }

  async function computeBodies() {
    const A = await import('astronomy-engine');
    const at = getPlace();
    const obs = new A.Observer(at.lat, at.lon, at.elev ?? 0);
    const hz = (b: string) => {
      const eq = A.Equator(b as any, when, obs, true, true);
      const h = A.Horizon(when, obs, eq.ra, eq.dec);
      return { alt: h.altitude, az: h.azimuth };
    };
    const sun = hz('Sun');
    sunAlt = sun.alt;
    bodies = (['Venus', 'Mars', 'Jupiter', 'Saturn', 'Moon'] as Body[]).map((body) => ({
      body,
      ...hz(body),
      ...(body === 'Moon' ? { phase: A.Illumination(A.Body.Moon, when).phase_angle, sunAlt: sun.alt, sunAz: sun.az } : {}),
    }));
  }

  function computeTargets() {
    targetPos = targets.map(({ focus: f }) => {
      if (f.kind === 'fixed') return toHoriz(f.ra * 15, f.dec);
      const b = bodies.find((x) => x.body === f.body);
      return b ? { alt: b.alt, az: b.az } : null;
    });
  }

  function computeFocus() {
    if (!focus) return (focusPos = null);
    if (focus.kind === 'fixed') return (focusPos = toHoriz(focus.ra * 15, focus.dec));
    const f = focus;
    const b = bodies.find((x) => x.body === f.body);
    focusPos = b ? { alt: b.alt, az: b.az } : null;
  }

  /** 0 at full night (Sun 18° or more below the horizon), 1 at sunset. */
  function dusk() {
    return Math.min(1, Math.max(0, (sunAlt + 18) / 18)) ** 1.5;
  }

  // ---------------------------------------------------------------- sizing

  let W = 0, H = 0, dpr = 1;
  let inset = 0; // pixels covered by a side panel on the right; the sky centres on what's left
  // Horizontal field of view. On a big screen a narrower one makes the constellations big,
  // like a planetarium dome, instead of a far-away strip.
  const fovDeg = () => (opts.mode === 'hero' ? (W < 600 ? 100 : W < 960 ? 110 : 90) : W < 600 ? 70 : 80);
  function view(): View {
    const fov = fovDeg() * rad;
    const scale = (W - inset) / 2 / (2 * Math.tan(fov / 4));
    const cx = (W - inset) / 2, cy = H / 2;
    // alt0 that puts the horizon (straight ahead) at a given fraction of the height
    const altFor = (frac: number) => (2 * Math.atan((frac * H - cy) / (2 * scale))) / rad;
    const alt0 = opts.mode === 'hero' || !focusPos ? altFor(0.8) + lift : Math.max(focusPos.alt, altFor(0.86));
    return { az0, alt0, scale, cx, cy, w: W, h: H };
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    dirty = true;
  }

  // ---------------------------------------------------------------- drawing

  // Two still layers are cached; between them, the stars twinkle every frame.
  // back: sky, Milky Way, lines, names. Redrawn when the view or the time changes.
  // front: horizon and city. Redrawn only when the view or the city's lights change, so moving
  // the clock never touches it.
  const back = document.createElement('canvas');
  const bctx = back.getContext('2d')!;
  const front = document.createElement('canvas');
  const fctx = front.getContext('2d')!;
  let dirty = true;
  let frontKey = '';
  // While the sky moves (clock, drag, turn), back is drawn at one pixel per CSS pixel: on a sharp
  // screen that is a quarter of the work. It goes back to full sharpness when it stops.
  let quick = false;
  let settle = 0;
  let lastSet = -Infinity;
  function onTheMove() {
    quick = true;
    clearTimeout(settle);
    settle = window.setTimeout(() => { quick = false; dirty = true; kick(); }, 160);
  }
  // The Milky Way is drawn small and stretched: the stretching softens it. A blur filter on the
  // whole screen took a third of a second per frame, and older iPhones ignore it.
  const SOFT = 8; // CSS pixels per pixel of the small canvas
  const milk = document.createElement('canvas');
  const mctx = milk.getContext('2d')!;

  function polyline(c: CanvasRenderingContext2D, P: ReturnType<typeof projector>, pts: { alt: number; az: number }[], minAlt = -3) {
    let open = false;
    for (const p of pts) {
      const xy = p.alt > minAlt ? P(p.alt, p.az) : null;
      if (!xy) { open = false; continue; }
      if (open) c.lineTo(xy[0], xy[1]);
      else { c.moveTo(xy[0], xy[1]); open = true; }
    }
  }

  /** Resize only if needed: setting a canvas's size, even to the same one, throws it away. */
  function fit(c: HTMLCanvasElement, w: number, h: number) {
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
  }

  function drawBack(v: View) {
    const q = quick ? Math.min(1, dpr) : dpr;
    fit(back, Math.round(W * q), Math.round(H * q));
    const c = bctx;
    c.setTransform(q, 0, 0, q, 0, 0);
    const P = projector(v);

    // Sky: deep blue overhead to the city's warm glow at the horizon.
    const hy = v.cy + 2 * Math.tan((v.alt0 * rad) / 2) * v.scale;
    const g = c.createLinearGradient(0, 0, 0, Math.max(hy, 1));
    // Twilight: until the Sun is 18° below the horizon the sky keeps some of its light.
    const tw = dusk();
    // Under a story the night is bluer: it sits among coloured bands, and black would look like a hole.
    const story = opts.mode === 'object';
    g.addColorStop(0, mix(story ? '#0b1440' : '#03050f', '#1c3366', tw));
    g.addColorStop(0.55, mix(story ? '#14205c' : '#0a1230', '#35508c', tw));
    g.addColorStop(0.85, mix(story ? '#2b3080' : '#1b2050', '#7a6a9a', tw));
    g.addColorStop(1, mix('#3a2a4a', '#e0855a', tw));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Milky Way: five nested bands, softened.
    fit(milk, Math.ceil(W / SOFT), Math.ceil(H / SOFT));
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, milk.width, milk.height);
    mctx.setTransform(1 / SOFT, 0, 0, 1 / SOFT, 0, 0);
    for (const m of milky) {
      mctx.beginPath();
      let ok = true;
      for (let i = 0; i < m.pts.length && ok; i++) {
        const xy = P(m.pts[i].alt, m.pts[i].az, -0.6);
        if (!xy) ok = false;
        else if (i) mctx.lineTo(xy[0], xy[1]);
        else mctx.moveTo(xy[0], xy[1]);
      }
      if (!ok) continue;
      mctx.closePath();
      mctx.fillStyle = `rgba(190,200,255,${0.035 + m.level * 0.012})`;
      mctx.fill();
    }
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(milk, 0, 0, milk.width * SOFT, milk.height * SOFT);

    // Altitude rings at 30° and 60°, like an old star chart.
    c.setLineDash([1, 5]);
    c.strokeStyle = 'rgba(233,200,140,0.16)';
    c.lineWidth = 1;
    for (const alt of [30, 60]) {
      c.beginPath();
      polyline(c, P, Array.from({ length: 91 }, (_, i) => ({ alt, az: i * 4 })));
      c.stroke();
    }

    // Ecliptic: the road the Sun, the Moon and the planets travel.
    c.setLineDash([6, 6]);
    c.strokeStyle = 'rgba(242,198,109,0.28)';
    c.beginPath();
    polyline(c, P, ecliptic, -1);
    c.stroke();
    c.setLineDash([]);

    // Constellation lines; the one we are telling a story about, brighter.
    const hi = focus?.kind === 'fixed' ? focus.constellation : undefined;
    // One stroke for all the quiet ones: 88 separate strokes were most of the cost of a redraw.
    for (const on of [false, true]) {
      c.strokeStyle = on ? 'rgba(255,214,140,0.95)' : 'rgba(233,200,140,0.32)';
      c.lineWidth = on ? 1.8 : 1;
      c.beginPath();
      for (const l of lines) if ((l.id === hi) === on) for (const s of l.segs) polyline(c, P, s);
      c.stroke();
    }

    // Names in Spanish: the big ones always, the rest when they are the focus or in object view.
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const nm of names) {
      const on = nm.id === hi;
      if (on) continue; // the focus label already names it
      if (nm.alt < 4 || nm.rank > (opts.mode === 'hero' ? 1 : 2)) continue;
      const xy = P(nm.alt, nm.az);
      if (!xy) continue;
      c.font = `italic ${on ? 600 : 400} ${on ? 15 : 12}px ${FONT}`;
      c.fillStyle = on ? 'rgba(255,220,160,1)' : 'rgba(233,200,140,0.62)';
      c.fillText(nm.name, xy[0], xy[1]);
    }
    dirty = false;
  }

  function drawStars(v: View, t: number) {
    const P = projector(v);
    for (let i = 0; i < n; i++) {
      const alt = starAlt[i];
      if (alt < -1) continue;
      const xy = P(alt, starAz[i]);
      if (!xy || xy[0] < -8 || xy[0] > W + 8 || xy[1] < -8 || xy[1] > H) continue;
      const mag = S[i * 4 + 2];
      const { r, a: a0 } = starStyle(mag);
      // Near the horizon the air dims and reddens starlight, and stars twinkle more.
      const ext = alt < 15 ? 0.35 + (0.65 * Math.max(alt, 0)) / 15 : 1;
      const tw = reduced ? 1 : 1 - (alt < 30 ? 0.35 : 0.18) * (0.5 + 0.5 * Math.sin(t * 0.003 + twinkle[i]));
      // In twilight the faint stars are drowned first; the brightest come out while it's still blue.
      const a = a0 * ext * tw * Math.max(0, 1 - dusk() * (0.5 + 0.35 * Math.max(mag, 0)));
      const rgb = starRGB[i];
      if (mag < 1.6) {
        const halo = ctx.createRadialGradient(xy[0], xy[1], 0, xy[0], xy[1], r * 5);
        halo.addColorStop(0, `rgba(${rgb},${0.45 * a})`);
        halo.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(xy[0] - r * 5, xy[1] - r * 5, r * 10, r * 10);
      }
      if (mag < 0.8) {
        // The four-point sparkle of an illustrated star.
        ctx.strokeStyle = `rgba(${rgb},${0.55 * a})`;
        ctx.lineWidth = 0.8;
        const s = r * 4.5;
        ctx.beginPath();
        ctx.moveTo(xy[0] - s, xy[1]); ctx.lineTo(xy[0] + s, xy[1]);
        ctx.moveTo(xy[0], xy[1] - s); ctx.lineTo(xy[0], xy[1] + s);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${rgb},${a})`;
      ctx.beginPath();
      ctx.arc(xy[0], xy[1], r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMoon(x: number, y: number, r: number, b: BodyPos, P: ReturnType<typeof projector>) {
    // Which way the lit side faces: towards the Sun, found by stepping from the Moon towards it.
    const vm = vec(b.alt, b.az), vs = vec(b.sunAlt!, b.sunAz!);
    const step = altaz(vm.map((m, i) => m + (vs[i] - m) * 0.02));
    const q = P(step.alt, step.az, -1);
    const ang = q ? Math.atan2(q[1] - y, q[0] - x) : 0;
    const glow = ctx.createRadialGradient(x, y, r, x, y, r * 4);
    glow.addColorStop(0, 'rgba(240,235,215,0.25)');
    glow.addColorStop(1, 'rgba(240,235,215,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = '#efe9d6';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    // The dark "seas" that make the rabbit (and the face, and the woman with the basket).
    ctx.fillStyle = 'rgba(150,150,150,0.35)';
    for (const [mx, my, mr] of [[-0.25, -0.3, 0.32], [0.2, -0.15, 0.22], [0.05, 0.3, 0.26], [-0.4, 0.15, 0.18]]) {
      ctx.beginPath();
      ctx.arc(mx * r, my * r, mr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shadow: from the far limb to the terminator, an ellipse whose width follows the phase.
    const ci = Math.cos((b.phase ?? 0) * rad);
    ctx.fillStyle = 'rgba(8,12,30,0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 0.5, -Math.PI / 2, Math.PI / 2, true);
    ctx.ellipse(0, 0, Math.abs(ci) * r, r + 0.5, 0, Math.PI / 2, ci > 0 ? (3 * Math.PI) / 2 : -Math.PI / 2, ci <= 0);
    ctx.fill();
    ctx.restore();
  }

  function drawBodies(v: View) {
    const P = projector(v);
    const u = Math.min(1.5, Math.max(1, W / 420));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const b of bodies) {
      if (b.alt < -1) continue;
      const xy = P(b.alt, b.az);
      if (!xy) continue;
      const [x, y] = xy;
      let r = 4 * u;
      if (b.body === 'Moon') {
        r = 13 * u;
        drawMoon(x, y, r, b, P);
      } else {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        const tint = { Venus: '255,250,235', Mars: '255,150,100', Jupiter: '255,236,205', Saturn: '240,215,160' }[b.body];
        glow.addColorStop(0, `rgba(${tint},0.5)`);
        glow.addColorStop(1, `rgba(${tint},0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
        if (b.body === 'Saturn') {
          ctx.strokeStyle = 'rgba(230,205,150,0.9)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 2, r * 0.7, -0.35, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = `rgb(${tint})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (b.body === 'Jupiter') {
          ctx.fillStyle = 'rgba(170,120,80,0.55)';
          ctx.fillRect(x - r * 0.9, y - r * 0.35, r * 1.8, r * 0.22);
          ctx.fillRect(x - r * 0.9, y + 0.15 * r, r * 1.8, r * 0.22);
        }
      }
      if (focus?.kind === 'body' && focus.body === b.body) continue; // the focus label names it
      ctx.font = `italic 500 12px ${FONT}`;
      ctx.fillStyle = 'rgba(255,240,215,0.85)';
      const label = { Moon: 'Luna', Venus: 'Venus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno' }[b.body];
      ctx.fillText(label, x, y + r + 5);
    }
  }

  function drawGround(v: View) {
    fit(front, canvas.width, canvas.height);
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, front.width, front.height);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = projector(v);
    // The city's glow, following the curve of the horizon.
    fctx.lineCap = 'round';
    for (let alt = 14; alt >= 0; alt -= 2) {
      fctx.strokeStyle = `rgba(255,150,90,${0.05 * (0.2 + 0.8 * city) * (1 - alt / 14) ** 2})`;
      fctx.lineWidth = 2 * v.scale * Math.tan(rad);
      fctx.beginPath();
      polyline(fctx, P, Array.from({ length: 73 }, (_, i) => ({ alt, az: v.az0 - 180 + i * 5 })), -90);
      fctx.stroke();
    }

    const fill = (pts: { alt: number; az: number }[], color: string) => {
      fctx.beginPath();
      polyline(fctx, P, pts, -90);
      fctx.fillStyle = color;
      fctx.fill();
    };
    // Mountains: far, so a little lighter and bluer than the city in front.
    const cdmx = getPlace().horizon === 'cdmx';
    for (const m of cdmx ? MOUNTAINS : []) {
      fill([...m.map(([az, alt]) => ({ az, alt: alt * EXAGGERATE })), { az: m[m.length - 1][0], alt: -3 }, { az: m[0][0], alt: -3 }], '#151a38');
    }
    // Snow on the two volcanoes' summits.
    fctx.fillStyle = 'rgba(220,225,245,0.55)';
    for (const [a1, a2, top] of cdmx ? [[117.6, 119.2, 2.7], [129.1, 131.1, 2.3]] : []) {
      fctx.beginPath();
      polyline(fctx, P, [{ az: a1, alt: (top - 0.35) * EXAGGERATE }, { az: (a1 + a2) / 2 - 0.4, alt: top * EXAGGERATE }, { az: (a1 + a2) / 2 + 0.4, alt: top * EXAGGERATE }, { az: a2, alt: (top - 0.35) * EXAGGERATE }], -90);
      fctx.fill();
    }
    // The city.
    for (const b of BUILDINGS) {
      if (Math.abs(((b.az - v.az0 + 540) % 360) - 180) > 100) continue;
      const h = b.h * EXAGGERATE * 0.7;
      fill([{ az: b.az, alt: -3 }, { az: b.az, alt: h }, { az: b.az + b.w, alt: h }, { az: b.az + b.w, alt: -3 }], '#070914');
      // Lit windows. Each has its own threshold, so they go out (and come back) one by one.
      let s = b.lit;
      for (let k = 0; k < 4; k++) {
        s = (s * 9301 + 49297) % 233280;
        if (s % 2 || (s % 1000) / 1000 >= city) continue;
        const xy = P((h * (s % 97)) / 110, b.az + (b.w * (s % 89)) / 100, -90);
        if (!xy) continue;
        fctx.fillStyle = 'rgba(255,200,120,0.55)';
        fctx.fillRect(xy[0], xy[1], 1.6, 1.6);
      }
    }
    // Ground: everything outside the horizon circle (looking up, that circle surrounds you).
    fctx.beginPath();
    fctx.rect(-W, -H, 3 * W, 3 * H);
    for (let i = 0; i <= 180; i++) {
      const xy = P(0, i * 2, -0.995);
      if (!xy) continue;
      if (i) fctx.lineTo(xy[0], xy[1]);
      else fctx.moveTo(xy[0], xy[1]);
    }
    fctx.closePath();
    fctx.fillStyle = '#05060d';
    fctx.fill('evenodd');
    // Compass points on the ground.
    fctx.font = `600 13px ${FONT}`;
    fctx.textAlign = 'center';
    fctx.textBaseline = 'top';
    fctx.fillStyle = 'rgba(233,200,140,0.75)';
    CARDINALS.forEach((name, i) => {
      const xy = P(-3, i * 45);
      if (xy && xy[0] > 10 && xy[0] < W - 10) fctx.fillText(name, xy[0], Math.min(xy[1], H - 18));
    });
  }

  // A soft pulse on everything you can tap, so the sky says "touch me" without words.
  function drawTargets(v: View, t: number) {
    const P = projector(v);
    hits = [];
    targets.forEach((tg, i) => {
      const p = targetPos[i];
      if (!p || p.alt < 2) return;
      const xy = P(p.alt, p.az);
      if (!xy || xy[0] < 0 || xy[0] > W || xy[1] < 0 || xy[1] > H) return;
      hits.push({ id: tg.id, x: xy[0], y: xy[1] });
      if (focus && tg.focus.label === focus.label) return; // the focus ring takes over
      const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.0025 + i);
      const r = (tg.focus.kind === 'body' && tg.focus.body === 'Moon' ? 22 : 14) + pulse * 3;
      ctx.strokeStyle = `rgba(255,214,140,${0.18 + 0.22 * pulse})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(xy[0], xy[1], r, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawFocus(v: View, t: number) {
    if (!focus || !focusPos || focusPos.alt < -1) return;
    const xy = projector(v)(focusPos.alt, focusPos.az);
    if (!xy) return;
    const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.004);
    const r = (focus.kind === 'body' && focus.body === 'Moon' ? 26 : 18) + pulse * 4;
    ctx.strokeStyle = `rgba(255,214,140,${0.6 + 0.4 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(xy[0], xy[1], r, 0, Math.PI * 2);
    ctx.stroke();
    // Label above the ring.
    ctx.font = `600 14px ${FONT}`;
    const tw = ctx.measureText(focus.label).width + 20;
    const lx = Math.min(W - tw / 2 - 6, Math.max(tw / 2 + 6, xy[0]));
    const ly = Math.max(16, xy[1] - r - 18);
    ctx.fillStyle = 'rgba(10,14,36,0.85)';
    ctx.strokeStyle = 'rgba(255,214,140,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx - tw / 2, ly - 13, tw, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe2a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(focus.label, lx, ly + 1);
  }

  function frame(t: number) {
    if (!W || !H) return;
    const v = view();
    if (dirty) drawBack(v);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(back, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStars(v, t);
    drawBodies(v);
    drawTargets(v, t);
    const key = [v.az0, v.alt0, v.cx, W, H, dpr, city].join();
    if (key !== frontKey) {
      drawGround(v);
      frontKey = key;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(front, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFocus(v, t);
  }

  // ---------------------------------------------------------------- animation and input

  let raf = 0;
  let visible = true;
  let pan: { from: number; to: number; lift0: number; lift1: number; start: number } | null = null;
  function loop(t: number) {
    if (pan) {
      const k = Math.min(1, (t - pan.start) / 1400);
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      az0 = pan.from + (pan.to - pan.from) * e;
      lift = pan.lift0 + (pan.lift1 - pan.lift0) * e;
      dirty = true;
      onTheMove();
      if (k >= 1) pan = null;
    }
    frame(t);
    raf = visible && (!reduced || pan) ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  // Drag sideways to turn around; vertical drags still scroll the page.
  let drag: { x: number; y: number; az: number; moved: boolean } | null = null;
  const hitAt = (x: number, y: number) => {
    let best: { id: string; d: number } | null = null;
    for (const h of hits) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < 32 && (!best || d < best.d)) best = { id: h.id, d }; // a finger, not a pixel
    }
    return best?.id ?? null;
  };
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => {
    if (opts.mode !== 'hero') return;
    drag = { x: e.clientX, y: e.clientY, az: az0, moved: false };
    pan = null;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (opts.onPick) canvas.style.cursor = hitAt(...local(e)) ? 'pointer' : '';
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return; // still a tap
    drag.moved = true;
    const degPerPx = fovDeg() / (W - inset);
    az0 = (drag.az - (e.clientX - drag.x) * degPerPx + 360) % 360;
    onTheMove();
    dirty = true;
    kick();
  });
  const release = () => { if (drag) { drag = null; dirty = true; kick(); } };
  canvas.addEventListener('pointerup', (e) => {
    const tap = drag && !drag.moved;
    release();
    if (!tap || !opts.onPick) return;
    const id = hitAt(...local(e));
    if (id) opts.onPick(id);
  });
  canvas.addEventListener('pointercancel', release);

  const ro = new ResizeObserver(() => { resize(); kick(); });
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
  io.observe(canvas);

  computeFixed();
  computeTargets();
  computeFocus();
  resize();
  opts.onTime?.(when);
  if (opts.mode === 'object' && focusPos) az0 = focusPos.az;
  kick();
  // Fonts and planets arrive a moment later; redraw when they do.
  document.fonts?.load(`italic 400 12px ${FONT}`).then(() => { dirty = true; kick(); });
  computeBodies().then(() => {
    computeTargets();
    computeFocus();
    if (opts.mode === 'object' && focusPos) az0 = focusPos.az;
    dirty = true;
    kick();
  });

  return {
    /** Stop marking anything. */
    clearFocus() {
      focus = undefined;
      focusPos = null;
      dirty = true;
      kick();
    },
    /** Leave `px` on the right for a side panel (0 to give the whole width back). */
    setInset(px: number) {
      const from = inset, start = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - start) / 400);
        inset = from + (px - from) * (1 - (1 - k) ** 3);
        dirty = true;
        frame(t);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { inset = px; dirty = true; kick(); }, 450); // in case frames don't come
    },
    /** Turn the city's lights to `to` (0-1) over `ms`, window by window. */
    fadeCity(to: number, ms: number): Promise<void> {
      const from = city;
      const start = performance.now();
      return new Promise((done) => {
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          city = to;
          dirty = true;
          kick();
          done();
        };
        const step = (t: number) => {
          if (finished) return;
          const k = ms ? Math.min(1, (t - start) / ms) : 1;
          city = from + (to - from) * k;
          frame(t);
          if (k < 1) requestAnimationFrame(step);
          else finish();
        };
        requestAnimationFrame(step);
        // A page in the background gets few or no animation frames: never wait on them alone.
        setTimeout(finish, ms + 100);
      });
    },
    /** Where a tappable object is on screen right now (viewport pixels), if it is visible. */
    screenPos(id: string): { x: number; y: number } | null {
      const h = hits.find((x) => x.id === id);
      if (!h) return null;
      const r = canvas.getBoundingClientRect();
      return { x: r.left + h.x, y: r.top + h.y };
    },
    /** Turn smoothly towards an object and mark it. */
    async focus(f: Focus) {
      focus = f;
      if (f.kind === 'body' && !bodies.length) await computeBodies();
      computeFocus();
      dirty = true;
      if (focusPos) {
        const to = az0 + ((((focusPos.az - az0) % 360) + 540) % 360) - 180;
        // Tilt up just enough to put the object at 45% of the height, below the title.
        const v = view();
        const base = v.alt0 - lift;
        const want = focusPos.alt - (2 * Math.atan((0.05 * H) / (2 * v.scale))) / rad;
        const lift1 = Math.max(0, want - base);
        if (reduced) { az0 = to; lift = lift1; }
        else pan = { from: az0, to, lift0: lift, lift1, start: performance.now() };
      }
      kick();
    },
    /** Draw another moment (e.g. the best hour tonight for an object). */
    async setTime(d: Date) {
      // Two changes in a row: someone is sliding the clock.
      if (performance.now() - lastSet < 250) onTheMove();
      lastSet = performance.now();
      when = d;
      opts.onTime?.(d);
      computeFixed();
      await computeBodies();
      computeTargets();
      computeFocus();
      // The object view looks at its object: a planet moves across the sky with the hour.
      if (opts.mode === 'object' && focusPos) az0 = focusPos.az;
      dirty = true;
      kick();
    },
    destroy() {
      clearTimeout(settle);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    },
  };
}
