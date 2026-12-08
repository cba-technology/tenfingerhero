// The saved game. Everything stays in the browser (localStorage) – no account, no server.

import { allMissions, previousMission } from '../content/de/curriculum.js';

const STORAGE_KEY = 'tenfingerhero.v1';

export function emptyState() {
  return {
    v: 1,
    name: '',
    missions: {}, // id -> { stars, acc, cpm, plays }
    keys: {}, // char -> { r, f }
    day: { date: '', count: 0 },
    seen: {}, // story parts already shown
    sound: true,
    allOpen: false, // grown-ups can unlock every mission
  };
}

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const data = JSON.parse(raw);
    return data && data.v === 1 ? { ...emptyState(), ...data } : emptyState();
  } catch {
    return emptyState();
  }
}

export function save(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: the game still works, it just cannot remember.
  }
}

export function reset(storage = globalThis.localStorage) {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // nothing to remove
  }
}

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const starsOf = (state, id) => state.missions[id]?.stars ?? 0;

export const totalStars = (state) => Object.values(state.missions).reduce((sum, x) => sum + x.stars, 0);

export function isUnlocked(state, id) {
  if (state.allOpen) return true;
  const prev = previousMission(id);
  return !prev || starsOf(state, prev.id) > 0;
}

/** The mission the child should play next: the first unlocked one without a star. */
export function currentMission(state) {
  const missions = allMissions();
  return missions.find((x) => starsOf(state, x.id) === 0 && isUnlocked(state, x.id)) || missions.at(-1);
}

export function missionsToday(state, date = today()) {
  return state.day.date === date ? state.day.count : 0;
}

/**
 * Stores the outcome of a run. Only the best result per mission is kept.
 * @param {string|null} id  mission id, or null for free training
 */
export function recordResult(state, id, { stars, acc, cpm }, keyStats, date = today()) {
  for (const [ch, s] of Object.entries(keyStats)) {
    const total = (state.keys[ch] ??= { r: 0, f: 0 });
    total.r += s.r;
    total.f += s.f;
  }
  if (stars > 0) {
    state.day = { date, count: missionsToday(state, date) + 1 };
  }
  if (id) {
    const old = state.missions[id] ?? { stars: 0, acc: 0, cpm: 0, plays: 0 };
    state.missions[id] = {
      stars: Math.max(old.stars, stars),
      acc: Math.max(old.acc, acc),
      cpm: stars > 0 ? Math.max(old.cpm, cpm) : old.cpm,
      plays: old.plays + 1,
    };
  }
  return state;
}

/** Keys the child has learned so far: everything from missions that earned at least one star. */
export function learnedKeys(state) {
  const known = new Set([' ']);
  for (const mission of allMissions()) {
    if (state.allOpen || starsOf(state, mission.id) > 0) mission.neu.forEach((k) => known.add(k));
  }
  return known;
}

/** The `n` characters with the highest error rate among `known`. */
export function weakestKeys(state, known, n = 4) {
  return [...known]
    .filter((ch) => ch.length === 1 && ch !== ' ')
    .map((ch) => {
      const s = state.keys[ch] ?? { r: 0, f: 0 };
      // Unpractised keys count as shaky; a few tries are not enough to call a key safe.
      return { ch, rate: (s.f + 1) / (s.r + s.f + 2) };
    })
    .sort((a, b) => b.rate - a.rate)
    .slice(0, n)
    .map((x) => x.ch);
}
