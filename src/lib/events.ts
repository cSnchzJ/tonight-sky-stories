// Anonymous usage events. Fire-and-forget: track() returns at once and never throws.
// If the backend is unreachable (or paused on the free plan), the page works the same;
// only the count is lost. The table and its rules: migrations/*events*.sql.

type Level = '8-12' | '13-18';

/** How the visitor got there: see migrations/*_events_pick_where_via.sql. */
export type Via = 'sky' | 'chips' | 'choose' | 'surprise' | 'library' | 'others' | 'campaign';

export type AppEvent =
  | { kind: 'pick'; level: Level; interest: string; via: 'sky' | 'chips' } // tapped an object
  | { kind: 'story_open'; story_id: string; level: Level; via?: Via }
  | { kind: 'found'; story_id: string; level: Level }
  | { kind: 'where'; story_id: string; level: Level; borough: string }; // "¿desde dónde lo viste?"

const SRC_KEY = 'tss-src';
const SRC_RE = /^[a-z0-9_-]{1,40}$/;

// The campaign channel arrives once as ?src=ipn and is kept for the rest of the visit,
// so a "found" two pages later still counts for that channel. Anything else is dropped,
// which also keeps free text (an email, a name) out of the table.
export function channel(): string | null {
  try {
    const fromUrl = new URLSearchParams(location.search).get('src')?.toLowerCase();
    if (fromUrl && SRC_RE.test(fromUrl)) sessionStorage.setItem(SRC_KEY, fromUrl);
    const src = sessionStorage.getItem(SRC_KEY);
    return src && SRC_RE.test(src) ? src : null;
  } catch {
    return null; // storage blocked (private mode): count without a channel
  }
}

// The QR on a computer moves the visit to a phone. It keeps the channel that brought them
// (linkedin -> linkedin-qr), so a "found" on the phone still counts for LinkedIn.
export function qrChannel(): string {
  const src = channel();
  if (!src || src === 'qr') return 'qr';
  return src.endsWith('-qr') ? src : `${src.slice(0, 37)}-qr`; // 40 characters at most, as in the table
}

let client: Promise<any> | null = null;

function backend() {
  const url = import.meta.env.AMPLIFY_BACKEND_URL;
  const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) return null; // built without a backend: tracking is off
  // Loaded on first use, so the SDK never delays the story itself.
  client ??= import('@aws-amplifygen3/backend-client-js').then((m) => m.createClient(url, key));
  return client;
}

export function track(event: AppEvent): void {
  const ready = backend();
  if (!ready) return;
  ready
    // Plain insert, no .select(): visitors may insert but not read the row back.
    .then((b) => b.from('events').insert({ ...event, src: channel() }))
    .then((res: { error?: unknown }) => {
      if (res?.error && import.meta.env.DEV) console.warn('[events]', res.error);
    })
    .catch((err: unknown) => {
      if (import.meta.env.DEV) console.warn('[events]', err);
    });
}
