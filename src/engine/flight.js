// The in-between world ("Funkenflug"): Tika flies along a path and sparks come towards her.
// Each spark carries a character; typing it catches the spark. Signposts let the child choose
// the way. Nothing here can be lost: a missed spark just flies past and the flight slows down.
//
// This file is the logic only – the picture is drawn in src/ui/screens/flight.js.

import { ROWS, keyInfo } from '../content/de/layout.js';
import { focusKeys } from '../content/de/curriculum.js';
import { generate } from './generator.js';

export const FLIGHT = {
  speed: 6, // track units per second at tempo 1
  gap: 13, // distance between two sparks
  view: 46, // how far ahead things can be seen
  reach: 26, // from here on a spark shows its character and can be caught
  ring: 6, // the glitter ring right in front of Tika: catching here is perfect timing
  behind: 2, // a spark this far behind Tika has flown past
  tempoStart: 0.8,
  tempoMin: 0.55,
  tempoMax: 1.5,
};

// Horizontal centre of every key, so that sparks fly where their key lies on the keyboard.
const KEY_X = new Map();
for (const row of ROWS) {
  let x = 0;
  for (const key of row) {
    KEY_X.set(key.code, x + key.w / 2);
    x += key.w;
  }
}
const MIDDLE = 6.9; // between the two hands
const HALF = 5.6;

/** Where a character flies: -1 far left (left little finger) … +1 far right. */
export function sideOf(ch) {
  const info = keyInfo(ch);
  if (!info) return 0;
  return Math.max(-1, Math.min(1, (KEY_X.get(info.key.code) - MIDDLE) / HALF));
}

/** The characters of a flight: `focus` (the keys just learned) come most often, `rest` in between. */
export function flightChars(mission, known) {
  const keys = mission.fokus || focusKeys(mission);
  const plain = [...known].filter((c) => c.length === 1 && c !== ' ');
  const capitals = (hand) =>
    plain.filter((c) => /^[a-zäöü]$/.test(c) && keyInfo(c).hand === hand).map((c) => c.toUpperCase());
  const focus = keys
    .flatMap((k) => (k === 'SHIFT_R' ? capitals('L') : k === 'SHIFT_L' ? capitals('R') : [k]))
    .filter((c) => c.length === 1 && c !== ' ');
  return { focus, rest: plain.filter((c) => !focus.includes(c)) };
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

/**
 * Lays out one flight: groups of three to five evenly spaced sparks, a short breather between
 * the groups, and now and then a signpost.
 * @returns {object[]} items sorted by `at`:
 *   { kind: 'funke', at, ch, x, status }  or  { kind: 'gabel', at, links, rechts, status }
 */
export function planFlight(mission, known, rng = Math.random, count = 24) {
  const { focus, rest } = flightChars(mission, known);
  const all = [...focus, ...rest];
  if (!all.length) return [];

  let last = null;
  const nextChar = () => {
    let ch = last;
    for (let i = 0; i < 8 && ch === last; i++) {
      const source = focus.length && (!rest.length || rng() < 0.65) ? focus : rest;
      ch = pick(source, rng);
    }
    last = ch;
    return ch;
  };
  const onSide = (sign) => {
    const fits = (c) => Math.sign(sideOf(c)) === sign;
    const preferred = focus.filter(fits);
    const others = rest.filter(fits);
    return preferred.length && (!others.length || rng() < 0.7) ? pick(preferred, rng) : others.length ? pick(others, rng) : null;
  };

  const items = [];
  let at = FLIGHT.reach + 8; // the first spark starts out of reach, so the child sees it coming
  let sparks = 0;
  for (let group = 0; sparks < count; group++) {
    const size = Math.min(count - sparks, 3 + Math.floor(rng() * 3));
    for (let i = 0; i < size; i++) {
      // The flight opens with the new keys – one after the other while there are only a few.
      const opening = group === 0 && focus.length > 0;
      const ch = !opening ? nextChar() : (last = focus.length <= 4 ? focus[i % focus.length] : pick(focus, rng));
      items.push({ kind: 'funke', at, ch, x: sideOf(ch), status: 'offen' });
      at += FLIGHT.gap;
      sparks++;
    }
    if (sparks >= count) break;
    const links = group % 2 === 1 ? onSide(-1) : null;
    const rechts = links ? onSide(1) : null;
    if (links && rechts) {
      items.push({ kind: 'gabel', at: at + FLIGHT.gap * 0.3, links, rechts, status: 'offen' });
      at += FLIGHT.gap * 1.6;
    } else {
      at += FLIGHT.gap * 0.7;
    }
  }
  return items;
}

/** One run of a flight. Call `advance` every frame and `press` for every key. */
export class Flight {
  constructor(items) {
    this.items = items;
    this.pos = 0;
    this.tempo = FLIGHT.tempoStart;
    this.funken = items.filter((x) => x.kind === 'funke').length;
    this.gefangen = 0;
    this.glanz = 0; // caught inside the ring
    this.vorbei = 0;
    this.fehler = 0; // sparks with at least one wrong key
    this.serie = 0;
    this.keyStats = {}; // char -> { r: caught, f: wrong or missed }
    this.ende = (items.at(-1)?.at ?? 0) + 8;
    this.done = items.length === 0;
  }

  /** The next spark or signpost that is still open. */
  get ziel() {
    return this.items.find((x) => x.status === 'offen') || null;
  }

  /** Distance from Tika to an item (negative: already behind her). */
  distance(item) {
    return item.at - this.pos;
  }

  /** The open item, but only once it is close enough to show its character. */
  get inReichweite() {
    const item = this.ziel;
    return item && this.distance(item) <= FLIGHT.reach ? item : null;
  }

  get fortschritt() {
    return this.ende ? Math.min(1, this.pos / this.ende) : 1;
  }

  /** Share of sparks caught; a spark with a wrong key counts against it once. */
  get quote() {
    return this.funken ? this.gefangen / (this.funken + this.fehler) : 1;
  }

  #stat(ch) {
    return (this.keyStats[ch] ??= { r: 0, f: 0 });
  }

  /** Moves the flight on by `dt` seconds. Returns what happened: [{ type: 'vorbei', item }]. */
  advance(dt) {
    if (this.done) return [];
    this.pos += FLIGHT.speed * this.tempo * dt;
    const events = [];
    for (const item of this.items) {
      if (item.status !== 'offen') continue;
      if (this.distance(item) >= -FLIGHT.behind) break;
      item.status = 'vorbei';
      if (item.kind === 'funke') {
        this.vorbei++;
        this.serie = 0;
        this.tempo = Math.max(FLIGHT.tempoMin, this.tempo * 0.88); // slow down, no hurry
        if (!item.fehler) this.#stat(item.ch).f++;
      }
      events.push({ type: 'vorbei', item });
    }
    if (this.pos >= this.ende) this.done = true;
    return events;
  }

  /**
   * A key was typed.
   * @returns {{type: 'leer'}                                nothing in reach – nothing happens
   *         | {type: 'falsch', item, misses: number}       wrong key for the item in reach
   *         | {type: 'gefangen', item, glanz: boolean}     spark caught (glanz: inside the ring)
   *         | {type: 'abgebogen', item, richtung: -1|1}}   way chosen at a signpost
   */
  press(ch) {
    const item = this.done ? null : this.inReichweite;
    if (!item) return { type: 'leer' };

    if (item.kind === 'gabel') {
      if (ch !== item.links && ch !== item.rechts) {
        item.misses = (item.misses || 0) + 1;
        return { type: 'falsch', item, misses: item.misses };
      }
      item.status = 'gewählt';
      item.richtung = ch === item.links ? -1 : 1;
      this.#stat(ch).r++;
      return { type: 'abgebogen', item, richtung: item.richtung };
    }

    if (ch !== item.ch) {
      item.misses = (item.misses || 0) + 1;
      if (!item.fehler) {
        item.fehler = true;
        this.fehler++;
        this.#stat(item.ch).f++;
      }
      this.serie = 0;
      return { type: 'falsch', item, misses: item.misses };
    }

    item.status = 'gefangen';
    item.glanz = this.distance(item) <= FLIGHT.ring;
    this.gefangen++;
    if (item.glanz) this.glanz++;
    this.#stat(item.ch).r++;
    this.serie++;
    if (this.serie % 4 === 0) this.tempo = Math.min(FLIGHT.tempoMax, this.tempo * 1.07);
    return { type: 'gefangen', item, glanz: item.glanz };
  }
}

/** A flight always earns a star – it is a breather, not a test. More stars for more sparks. */
export function flightStars(quote) {
  return quote >= 0.92 ? 3 : quote >= 0.8 ? 2 : 1;
}

// ---------------------------------------------------------------------------------------------
// Second in-between world ("Laternenweg"): the path is dark. Every lantern carries a character;
// typing it lights the lantern and the stretch of path beneath it. Tika only flies as far as the
// path is lit and simply waits at the edge of the dark – the child sets the pace.

export const TRAIL = {
  speed: 5, // track units per second at tempo 1
  gap: 7, // distance between two lanterns
  stop: 1.5, // Tika waits this far in front of the first dark lantern
  tempoStart: 0.7,
  tempoMin: 0.4,
  tempoMax: 1.4,
};

/** The words of a lantern path: what the mission's exercises would offer, about `length` characters. */
export function trailText(mission, known, rng = Math.random, length = 38) {
  const focus = mission.fokus || focusKeys(mission);
  const lines = generate({ ...mission, art: 'woerter', boss: false, probe: false, fokus: focus }, known, rng);
  const marks = focus.filter((c) => c === '?' || c === '!');
  const words = [];
  for (const word of lines.join(' ').split(' ')) {
    if (words.join(' ').length >= length) break;
    const bare = word.replace(/[.,]$/, '');
    words.push(marks.length && words.length % 2 ? bare + marks[(words.length >> 1) % marks.length] : word);
  }
  return words.join(' ');
}

/** @returns {object[]} lanterns in typing order: { kind: 'laterne', at, ch, x, status: 'dunkel' } */
export function planTrail(mission, known, rng = Math.random) {
  return [...trailText(mission, known, rng)].map((ch, i) => ({
    kind: 'laterne', at: 12 + i * TRAIL.gap, ch, x: sideOf(ch), status: 'dunkel',
  }));
}

/** One run of a lantern path. Call `advance` every frame and `press` for every key. */
export class Trail {
  constructor(items) {
    this.items = items;
    this.pos = 0;
    this.tempo = TRAIL.tempoStart;
    this.hell = 0; // lanterns lit so far
    this.gleit = 0; // lit before Tika had to wait: she glides on without stopping
    this.fehler = 0; // lanterns with at least one wrong key
    this.wartet = false;
    this.keyStats = {};
    this.ende = (items.at(-1)?.at ?? 0) + 6;
    this.done = items.length === 0;
  }

  /** The next dark lantern. */
  get ziel() {
    return this.items[this.hell] || null;
  }

  // The same names as in Flight, so that the screen can treat both alike.
  get inReichweite() {
    return this.done ? null : this.ziel;
  }

  distance(item) {
    return item.at - this.pos;
  }

  /** The path is lit up to here. */
  get licht() {
    return this.hell ? this.items[this.hell - 1].at + TRAIL.gap * 0.5 : 4;
  }

  get fortschritt() {
    return this.items.length ? this.hell / this.items.length : 1;
  }

  get quote() {
    return this.items.length ? this.items.length / (this.items.length + this.fehler) : 1;
  }

  advance(dt) {
    if (this.done) return;
    const target = this.ziel;
    const limit = target ? target.at - TRAIL.stop : this.ende;
    const next = this.pos + TRAIL.speed * this.tempo * dt;
    if (next < limit) {
      this.pos = next;
    } else {
      this.pos = Math.max(this.pos, limit);
      if (target && !this.wartet) {
        this.wartet = true;
        this.tempo = Math.max(TRAIL.tempoMin, this.tempo * 0.92); // fly a little slower from now on
      }
      if (!target) this.done = true;
    }
  }

  /**
   * @returns {{type: 'leer'} | {type: 'falsch', item, misses: number}
   *         | {type: 'hell', item, gleit: boolean, weiter: boolean}}  weiter: Tika had been waiting
   */
  press(ch) {
    const item = this.inReichweite;
    if (!item) return { type: 'leer' };
    const stat = (this.keyStats[item.ch] ??= { r: 0, f: 0 });

    if (ch !== item.ch) {
      item.misses = (item.misses || 0) + 1;
      if (!item.fehler) {
        item.fehler = true;
        this.fehler++;
        stat.f++;
      }
      return { type: 'falsch', item, misses: item.misses };
    }

    const weiter = this.wartet;
    item.status = 'hell';
    item.gleit = !weiter;
    if (item.gleit) this.gleit++;
    this.wartet = false;
    this.hell++;
    stat.r++;
    // Well ahead of Tika: she may fly a little faster.
    if (this.distance(item) > TRAIL.gap * 2.5) this.tempo = Math.min(TRAIL.tempoMax, this.tempo * 1.04);
    return { type: 'hell', item, gleit: item.gleit, weiter };
  }
}

// ---------------------------------------------------------------------------------------------
// Third in-between world ("Sternbild"): Tika flies from star to star and draws a trail of light.
// Every line of the constellation is one word; each typed character lets the trail grow, and
// the space after the word brings Tika to the next star. No clock at all.

/** `count` words for the lines of a constellation, from what the mission's exercises would offer. */
export function planStars(mission, known, rng = Math.random, count = 10) {
  const fokus = mission.fokus || focusKeys(mission);
  const words = [];
  for (let guard = 0; guard < 40 && words.length < count; guard++) {
    const lines = generate({ ...mission, art: 'woerter', boss: false, probe: false, fokus }, known, rng);
    for (const word of lines.join(' ').split(' ')) {
      if (word.length <= 8 && words.length < count && word !== words.at(-1)) words.push(word);
    }
  }
  return words;
}

/** One run through a constellation. `press` every key; a wrong key does not move on. */
export class StarPath {
  /** @param {string[]} words  one per line of the figure */
  constructor(words) {
    this.words = words;
    this.wort = 0; // the line being drawn
    this.stelle = 0; // characters of it typed so far
    this.getippt = 0;
    this.gesamt = words.reduce((sum, w) => sum + w.length, 0) + Math.max(0, words.length - 1);
    this.fehler = 0; // positions with at least one wrong key
    this.missesHere = 0;
    this.keyStats = {};
    this.done = words.length === 0;
  }

  /** Characters to type for the current line: the word, and a space unless it is the last one. */
  get laenge() {
    return this.words[this.wort].length + (this.wort < this.words.length - 1 ? 1 : 0);
  }

  get expected() {
    if (this.done) return null;
    return this.words[this.wort][this.stelle] ?? ' ';
  }

  /** How far the trail has grown along the current line, 0 … 1. */
  get anteil() {
    return this.done ? 0 : this.stelle / this.laenge;
  }

  get fortschritt() {
    return this.gesamt ? this.getippt / this.gesamt : 1;
  }

  get quote() {
    return this.gesamt ? this.gesamt / (this.gesamt + this.fehler) : 1;
  }

  /**
   * @returns {{type: 'leer'} | {type: 'falsch', expected: string, misses: number}
   *         | {type: 'strich'}                 the trail grew
   *         | {type: 'stern', done: boolean}}  the next star is reached
   */
  press(ch) {
    const expected = this.expected;
    if (expected == null) return { type: 'leer' };
    const stat = (this.keyStats[expected] ??= { r: 0, f: 0 });
    if (ch !== expected) {
      if (this.missesHere === 0) {
        this.fehler++;
        stat.f++;
      }
      this.missesHere++;
      return { type: 'falsch', expected, misses: this.missesHere };
    }
    if (this.missesHere === 0) stat.r++;
    this.missesHere = 0;
    this.getippt++;
    this.stelle++;
    if (this.stelle < this.laenge) return { type: 'strich' };
    this.wort++;
    this.stelle = 0;
    this.done = this.wort >= this.words.length;
    return { type: 'stern', done: this.done };
  }
}
