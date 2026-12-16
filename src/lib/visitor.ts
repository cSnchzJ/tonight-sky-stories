// What the site remembers about a visitor, kept only on their phone. Nothing here is personal
// or leaves the device: a reading level, which stories they have read, and how they reached
// the current one. If storage is blocked (private mode), everything still works, just forgets.

import type { Via } from './events';

export type Level = '8-12' | '13-18';

const LEVEL = 'tss-level';
const READ = 'tss-read';
const VIA = 'tss-via';

function get(store: () => Storage, key: string): string | null {
  try {
    return store().getItem(key);
  } catch {
    return null;
  }
}
function set(store: () => Storage, key: string, value: string | null) {
  try {
    if (value === null) store().removeItem(key);
    else store().setItem(key, value);
  } catch {
    /* storage blocked: nothing to keep */
  }
}
const local = () => localStorage;
const session = () => sessionStorage;

let levelInMemory: Level | null = null;
export function getLevel(): Level | null {
  const v = get(local, LEVEL) ?? levelInMemory;
  return v === '8-12' || v === '13-18' ? v : null;
}
export function setLevel(level: Level) {
  levelInMemory = level;
  set(local, LEVEL, level);
}

export function readStories(): Set<string> {
  try {
    return new Set(JSON.parse(get(local, READ) ?? '[]'));
  } catch {
    return new Set();
  }
}
export function markRead(storyId: string) {
  const read = readStories();
  read.add(storyId);
  set(local, READ, JSON.stringify([...read]));
}

/** Remember how the visitor is about to reach a story; the story page reads it once. */
export function setVia(via: Via) {
  set(session, VIA, via);
}
export function takeVia(): Via | undefined {
  const v = get(session, VIA);
  set(session, VIA, null);
  const ok: Via[] = ['sky', 'chips', 'choose', 'surprise', 'library', 'others', 'campaign'];
  return ok.includes(v as Via) ? (v as Via) : undefined;
}
