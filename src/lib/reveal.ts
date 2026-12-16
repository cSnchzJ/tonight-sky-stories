// Cinematic reveals: a few seconds, one per civilization, that open a story. They happen on top
// of the real sky (the city's lights can go out and come back) and end by sending what was drawn
// up to where the object really is tonight. Skippable, silent, and skipped entirely for people
// who ask for reduced motion.
//
// Every element drawn must come from a verified claim of the stories it opens: no people, no
// costumes, no glyphs copied from codices. See the notes on each drawing.

import './reveal.css';

export interface RevealSky {
  fadeCity(to: number, ms: number): Promise<void>;
  screenPos(id: string): { x: number; y: number } | null;
}
export interface RevealOptions {
  culture: string; // as in the story, e.g. "Mexica"
  object: string; // object id, e.g. "pleyades"
  sky?: RevealSky;
  short?: boolean; // ~1 s transition when the visitor chose the culture themselves
  centerX?: number; // where to centre the scene, if a side panel covers part of the sky
}

type Template = (o: RevealOptions, st: Stage) => Promise<void>;
const TEMPLATES: Record<string, Template> = { mexica };

export const hasReveal = (culture: string) => culture.toLowerCase() in TEMPLATES;

export async function playReveal(o: RevealOptions): Promise<void> {
  const template = TEMPLATES[o.culture.toLowerCase()];
  if (!template || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const st = new Stage(o.culture);
  if (o.centerX !== undefined) st.root.parentElement!.style.setProperty('--amate-cx', `${o.centerX}px`);
  try {
    await template(o, st);
  } finally {
    st.close();
    await o.sky?.fadeCity(1, 0); // whatever happened, the city's lights come back
  }
}

// ---------------------------------------------------------------- stage

class Stage {
  root: HTMLElement;
  skipped = false;
  private onSkip!: () => void;
  /** Resolves when the visitor skips: race long waits (like the city's lights) against it. */
  skipSignal = new Promise<void>((r) => (this.onSkip = r));
  private skip: HTMLButtonElement;
  private onKey = (e: KeyboardEvent) => e.key === 'Escape' && this.end();

  constructor(culture: string) {
    this.root = document.createElement('div');
    this.root.className = 'reveal';
    this.skip = document.createElement('button');
    this.skip.type = 'button';
    this.skip.className = 'reveal-skip';
    this.skip.textContent = 'Saltar ›';
    const label = document.createElement('p');
    label.className = 'reveal-label';
    label.setAttribute('role', 'status');
    label.textContent = culture;
    const wrap = document.createElement('div');
    wrap.append(this.root, label, this.skip);
    wrap.className = 'reveal-wrap';
    document.body.append(wrap);
    // Tap anywhere, the button or Esc: go straight to the story.
    wrap.addEventListener('click', () => this.end());
    document.addEventListener('keydown', this.onKey);
    this.skip.focus({ preventScroll: true });
  }

  /** Duration, or 0 once skipped so every remaining step lands at once. */
  d(ms: number) {
    return this.skipped ? 0 : ms;
  }

  anim(el: Element, frames: Keyframe[], ms: number, delay = 0): Promise<unknown> {
    return el.animate(frames, { duration: this.d(ms), delay: this.d(delay), easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' }).finished;
  }

  wait(ms: number) {
    return new Promise((r) => setTimeout(r, this.d(ms)));
  }

  /** Wait for `p`, unless the visitor skips first. */
  until(p: Promise<unknown> | undefined) {
    return Promise.race([p, this.skipSignal]);
  }

  end() {
    this.skipped = true;
    this.onSkip();
    for (const a of this.root.parentElement!.getAnimations({ subtree: true })) {
      try {
        a.finish();
      } catch {
        a.cancel(); // endless ones (the fire's flicker) can't finish
      }
    }
  }

  close() {
    document.removeEventListener('keydown', this.onKey);
    this.root.parentElement!.remove();
  }
}

// ---------------------------------------------------------------- mexica

// The night of the New Fire, from the Mexica Pleiades story (Florentine Codex, Book 4 appendix,
// f. 80r): every fire put out; priests on the hill Huixachtécatl watch the Pleiades cross the top
// of the sky; a new fire is lit and seen from the hills around; people shout. For the Moon story
// (Book 7, ch. II): the rabbit on the Moon's face. The folding amate book stands for the
// civilization, not the source: the Florentine Codex itself is a colonial book on European paper.
const INK = '#1d140c';
const RED = '#a3241a';

const HILL = `
  <path class="ink" d="M24 150 H376" />
  <path class="ink" d="M40 150 C 78 148 104 124 128 100 C 152 76 176 64 200 64 C 224 64 248 76 272 100 C 296 124 322 148 360 150" />
  <path class="ink thin" d="M150 118 C 168 108 186 104 200 104 C 214 104 232 108 250 118" />
  <g class="dots">
    <circle cx="186" cy="26" r="4" /><circle cx="199" cy="19" r="4" /><circle cx="212" cy="27" r="4" />
    <circle cx="203" cy="36" r="4" /><circle cx="216" cy="14" r="3.4" /><circle cx="190" cy="39" r="3.4" />
  </g>
  <g class="fire">
    <path d="M200 66 C 186 58 188 44 199 28 C 202 40 216 44 211 58 C 209 62 205 65 200 66 Z" fill="#d8531f" />
    <path d="M200 65 C 193 60 194 52 200 43 C 203 51 208 54 205 60 C 204 63 202 64 200 65 Z" fill="#f2c66d" />
  </g>`;

const MOON = `
  <circle class="disc" cx="200" cy="86" r="62" fill="#efe9d6" opacity="0" />
  <path class="ink" d="M200 24 A 62 62 0 1 1 199.9 24 Z" />
  <g class="dots">
    <path class="ink red" d="M228 128 C 234 110 226 96 212 92 C 208 80 202 66 190 56 C 185 53 182 57 186 62 C 192 70 196 80 197 91 C 185 95 175 104 172 116 C 170 125 176 131 186 131 Z" />
    <path class="ink red" d="M206 90 C 208 76 212 62 222 54 C 226 52 228 56 225 60 C 218 70 214 80 213 92" />
    <circle cx="190" cy="104" r="2.6" />
  </g>`;

async function mexica(o: RevealOptions, st: Stage) {
  const moon = o.object === 'luna';
  const short = Boolean(o.short);

  // 1. Every fire in the city goes out.
  if (!short) await st.until(o.sky?.fadeCity(0, st.d(500)));

  // 2. The amate book unfolds, panel by panel.
  st.root.innerHTML = `
    <div class="amate">
      <div class="amate-panels">${'<div class="amate-panel"></div>'.repeat(4)}</div>
      <svg class="amate-ink" viewBox="0 0 400 170" aria-hidden="true">${moon ? MOON : HILL}</svg>
    </div>`;
  // Ink starts undrawn: each stroke is a dash as long as itself, pushed fully out of view.
  for (const path of st.root.querySelectorAll<SVGPathElement>('.ink')) {
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
  }
  const panels = [...st.root.querySelectorAll('.amate-panel')];
  await Promise.all(
    panels.map((p, i) =>
      st.anim(p, [{ transform: `rotateY(${i % 2 ? 100 : -100}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], short ? 280 : 360, (short ? 50 : 110) * i),
    ),
  );

  // 3. Black ink draws the hill (or the Moon); red marks the Pleiades (or the rabbit).
  const svg = st.root.querySelector('svg')!;
  const black = [...svg.querySelectorAll<SVGPathElement>('.ink:not(.red)')];
  const red = [...svg.querySelectorAll<SVGPathElement>('.ink.red')];
  const draw = (path: SVGPathElement, ms: number, delay: number) => {
    const len = path.getTotalLength();
    return st.anim(path, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], ms, delay);
  };
  const dots = [...svg.querySelectorAll('.dots circle')];
  await Promise.all([
    ...black.map((p, i) => draw(p, short ? 250 : 550, i * (short ? 40 : 90))),
    ...red.map((p, i) => draw(p, short ? 250 : 500, (short ? 150 : 350) + i * 120)),
    ...dots.map((c, i) => st.anim(c, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 200, (short ? 150 : 400) + i * (short ? 25 : 50))),
  ]);

  // 4. Hill: the new fire is lit, and the city's lights come back. Moon: it begins to shine.
  if (!short) {
    if (moon) {
      await st.anim(svg.querySelector('.disc')!, [{ opacity: 0 }, { opacity: 0.85 }], 500);
    } else {
      const fire = svg.querySelector('.fire')!;
      fire.classList.add('lit');
      o.sky?.fadeCity(1, st.d(900)); // keeps going while the stars rise
      await st.anim(fire, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], 500);
      await st.wait(200);
    }
  }

  // 5. What was drawn in red rises from the paper to where it really is tonight.
  const target = o.sky?.screenPos(o.object) ?? { x: innerWidth / 2, y: innerHeight * 0.2 };
  const sources = moon ? [svg.querySelector('.dots')!] : dots;
  const flights = sources.map((el, i) => {
    const r = el.getBoundingClientRect();
    const fly = document.createElement('div');
    fly.className = 'reveal-star';
    fly.style.left = `${r.left + r.width / 2}px`;
    fly.style.top = `${r.top + r.height / 2}px`;
    st.root.append(fly);
    const dx = target.x - (r.left + r.width / 2) + (moon ? 0 : (i - 2.5) * 3);
    const dy = target.y - (r.top + r.height / 2) + (moon ? 0 : ((i * 7) % 5) - 2);
    return st.anim(
      fly,
      [
        { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.3)', opacity: 1, offset: 0.15 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 1, offset: 0.85 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.4)`, opacity: 0 },
      ],
      short ? 550 : 800,
      i * (short ? 30 : 40),
    );
  });
  sources.forEach((el) => st.anim(el, [{ opacity: 1 }, { opacity: 0 }], 200));
  const fold = st.anim(st.root.querySelector('.amate')!, [{ opacity: 1, transform: 'translate(-50%, 0)' }, { opacity: 0, transform: 'translate(-50%, 12px)' }], short ? 350 : 500, short ? 150 : 250);
  await Promise.all([...flights, fold]);
}
