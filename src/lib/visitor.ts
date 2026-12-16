// What the site remembers about a visitor, kept only on their phone. Nothing here is personal
// or leaves the device: a reading level, which stories they have read and found (the campaign
// seals), and how they reached the current one. If storage is blocked (private mode),
// everything still works, it just forgets.

import type { Via } from './events';

export type Level = '8-12' | '13-18';

const LEVEL = 'tss-level';
const READ = 'tss-read';
const VIA = 'tss-via';
const FOUND = 'tss-found';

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

function idSet(key: string): Set<string> {
  try {
    return new Set(JSON.parse(get(local, key) ?? '[]'));
  } catch {
    return new Set();
  }
}
function addId(key: string, id: string) {
  const ids = idSet(key);
  ids.add(id);
  set(local, key, JSON.stringify([...ids]));
}

export const readStories = () => idSet(READ);
export const markRead = (storyId: string) => addId(READ, storyId);

/** Stories whose object the visitor went out and found: the seals of the campaigns. */
export const foundStories = () => idSet(FOUND);
export const markFound = (storyId: string) => addId(FOUND, storyId);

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
