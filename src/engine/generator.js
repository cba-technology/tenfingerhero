// Builds the lines a child types in a mission – only from keys that are already known.

import { WORDS, NOUNS, HYPHENS, SENTENCES } from '../content/de/words.js';
import { keyInfo, HOME_KEYS } from '../content/de/layout.js';
import { focusKeys } from '../content/de/curriculum.js';

const VOWELS = 'aeiouäöü';
const isLetter = (ch) => /^[a-zäöüß]$/.test(ch);
const isShiftToken = (k) => k === 'SHIFT_R' || k === 'SHIFT_L';

/** Can `text` be typed with the keys in `known`? */
export function canType(text, known) {
  for (const ch of text) {
    if (ch === ' ' || known.has(ch)) continue;
    const lower = ch.toLowerCase();
    if (lower !== ch && known.has(lower)) {
      const info = keyInfo(lower);
      if (info && known.has(info.hand === 'L' ? 'SHIFT_R' : 'SHIFT_L')) continue;
    }
    return false;
  }
  return true;
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Returns a function that keeps handing out items, favouring `isFocus` ones and avoiding repeats. */
function chooser(items, isFocus, rng) {
  const pool = [];
  for (const item of new Set(items)) {
    pool.push(item);
    if (isFocus(item)) pool.push(item, item, item);
  }
  let last = null;
  return () => {
    let item = pick(pool, rng);
    for (let i = 0; i < 6 && item === last; i++) item = pick(pool, rng);
    last = item;
    return item;
  };
}

/** A made-up syllable from known letters that contains at least one focus letter. */
function syllable(letters, focus, rng) {
  const vowels = letters.filter((c) => VOWELS.includes(c));
  const consonants = letters.filter((c) => !VOWELS.includes(c));
  const len = 2 + Math.floor(rng() * 3);
  const startWithVowel = rng() < 0.4;
  let out = '';
  for (let i = 0; i < len; i++) {
    const wantVowel = (i % 2 === 0) === startWithVowel;
    const source = wantVowel ? (vowels.length ? vowels : consonants) : consonants.length ? consonants : vowels;
    out += pick(source, rng);
  }
  if (focus.length && ![...out].some((c) => focus.includes(c))) {
    const at = Math.floor(rng() * out.length);
    out = out.slice(0, at) + pick(focus, rng) + out.slice(at + 1);
  }
  return out;
}

/** Fills `count` lines with groups from `next()`, each line at most `maxLen` characters. */
function packLines(next, count, maxLen) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    let line = '';
    for (let guard = 0; guard < 40; guard++) {
      const group = next();
      if (!line) line = group;
      else if (line.length + 1 + group.length <= maxLen) line += ' ' + group;
      else break;
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Breaks a sentence into lines of at most `maxLen` characters at word boundaries.
 * The lines come out roughly equally long, so no single word is left alone on the last line.
 */
export function wrap(text, maxLen) {
  const greedy = (limit) => {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      if (line && line.length + 1 + word.length > limit) {
        lines.push(line);
        line = word;
      } else {
        line = line ? line + ' ' + word : word;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  const plain = greedy(maxLen);
  const balanced = greedy(Math.min(maxLen, Math.ceil(text.length / plain.length) + 4));
  return balanced.length === plain.length ? balanced : plain;
}

/**
 * Words the child can type, favouring those with `focus` keys.
 * With few real words available (first world), made-up syllables are mixed in for variety.
 */
function wordSource(known, focus, rng, { maxWordLen = 12, onlyFocus = false } = {}) {
  const letters = [...known].filter(isLetter);
  const focusLetters = focus.filter(isLetter);
  const capitals = [...known].some(isShiftToken);
  const wantCapitals = focus.some(isShiftToken);
  const isFocus = (w) =>
    wantCapitals ? w[0] !== w[0].toLowerCase() : [...w].some((c) => focusLetters.includes(c));
  const candidates = [...WORDS, ...(capitals ? NOUNS : []), ...(known.has('-') ? HYPHENS : [])]
    .filter((w) => w.length <= maxWordLen && canType(w, known))
    .filter((w) => !(onlyFocus || wantCapitals) || isFocus(w));
  const word = candidates.length ? chooser(candidates, isFocus, rng) : null;
  const realShare = Math.min(1, candidates.length / 16);
  return {
    count: candidates.length,
    word,
    next: () => (word && rng() < realShare ? word() : syllable(letters, focusLetters, rng)),
  };
}

/** Sprinkles freshly learned punctuation into word lines so it gets practised too. */
function punctuate(lines, focus, rng) {
  return lines.map((line) => {
    let words = line.split(' ');
    if (focus.includes(',')) {
      words = words.map((w, i) => (i < words.length - 1 && rng() < 0.45 ? w + ',' : w));
    }
    if (focus.includes('.')) words[words.length - 1] += '.';
    return words.join(' ');
  });
}

function drillLines(mission, known, rng) {
  const neu = mission.neu;
  const letters = [...known].filter(isLetter);
  const words = wordSource(known, neu, rng, { maxWordLen: 8 });

  // Capital letters: "Ff Dd", then nouns that start with a capital of that hand.
  if (neu.some(isShiftToken)) {
    const hand = neu.includes('SHIFT_R') ? 'L' : 'R';
    const mine = letters.filter((c) => /^[a-z]$/.test(c) && keyInfo(c).hand === hand);
    const home = Object.values(HOME_KEYS).filter((c) => mine.includes(c));
    const pair = (c) => c.toUpperCase() + c;
    const nouns = NOUNS.filter((w) => w.length <= 8 && canType(w, known));
    const startsWithMine = (w) => keyInfo(w[0].toLowerCase())?.hand === hand;
    const nextNoun = nouns.length ? chooser(nouns, startsWithMine, rng) : () => pair(pick(mine, rng));
    return [
      home.map(pair).join(' '),
      packLines(() => pair(pick(mine, rng)), 1, 20)[0],
      ...packLines(nextNoun, 2, 22),
    ];
  }

  // Shifted symbols such as ? and !
  const symbols = neu.filter((c) => keyInfo(c) && keyInfo(c).shifted);
  if (symbols.length) {
    let i = 0;
    const withSymbol = () => words.next() + symbols[i++ % symbols.length];
    const sentences = SENTENCES.filter((s) => canType(s, known) && symbols.some((c) => s.includes(c)));
    const sentenceLines = shuffle(sentences, rng).slice(0, 2).flatMap((s) => wrap(s, 30));
    return [...packLines(withSymbol, 3, 20), ...sentenceLines];
  }

  // Ordinary keys: first alone, then together with the finger's home key, then in words.
  const anchored = neu.map((c) => {
    const home = HOME_KEYS[keyInfo(c).finger];
    return home === c ? c + c + c : home + c + home;
  });
  const flips = neu.flatMap((c) => {
    const home = HOME_KEYS[keyInfo(c).finger];
    return home === c ? [c + c] : [home + c, c + home];
  });
  const homeOnly = neu.every((c) => HOME_KEYS[keyInfo(c).finger] === c);
  const second = homeOnly
    ? [neu.join(''), [...neu].reverse().join(''), neu.join('') + neu[0], [...neu].reverse().join('') + neu.at(-1)]
    : flips;
  const fill = (groups) => {
    const out = [];
    while (out.join(' ').length + groups[out.length % groups.length].length < 23) out.push(groups[out.length % groups.length]);
    return out.join(' ');
  };
  const lines = [fill(anchored), fill(second)];

  // Lines 3 and 4: every group contains one of the new keys, taking turns.
  const sources = neu.map((c) => {
    if (c === '-') {
      const compounds = HYPHENS.filter((w) => canType(w, known));
      return compounds.length >= 3 ? chooser(compounds, () => false, rng) : null;
    }
    if (!isLetter(c)) return null;
    const withKey = wordSource(known, [c], rng, { maxWordLen: 8, onlyFocus: true });
    return withKey.count >= 3 ? withKey.word : () => syllable(letters, [c], rng);
  }).filter(Boolean);
  let turn = 0;
  const next = sources.length ? () => sources[turn++ % sources.length]() : words.next;
  return [...lines, ...punctuate(packLines(next, 2, 22), neu, rng)];
}

function sentenceLines(known, focus, count, rng) {
  const usable = SENTENCES.filter((s) => canType(s, known));
  if (usable.length < 3) return null;
  const preferred = shuffle(usable.filter((s) => focus.some((c) => c.length === 1 && s.includes(c))), rng);
  const others = shuffle(usable.filter((s) => !preferred.includes(s)), rng);
  return [...preferred, ...others].slice(0, count).flatMap((s) => wrap(s, 32));
}

/**
 * The lines for one run of a mission.
 * @param {object} mission  entry from the curriculum (or a training mission with `fokus`)
 * @param {Set<string>} known  keys the child may be asked to type
 * @param {() => number} rng
 * @returns {string[]}
 */
export function generate(mission, known, rng = Math.random) {
  const focus = mission.fokus || focusKeys(mission);
  const late = (mission.worldIndex ?? 0) >= 3;

  if (mission.art === 'tasten') return drillLines(mission, known, rng);

  if (mission.art === 'silben') {
    const letters = [...known].filter(isLetter);
    return packLines(() => syllable(letters, focus.filter(isLetter), rng), 4, 20);
  }

  if (mission.art === 'saetze') {
    const lines = sentenceLines(known, focus, mission.boss ? 6 : 4, rng);
    if (lines) return lines;
  }

  const words = wordSource(known, focus, rng);
  const lineCount = mission.boss ? 5 : late ? 6 : 5;
  const lines = packLines(words.next, lineCount, mission.boss ? 22 : late ? 28 : 24);
  return punctuate(lines, mission.boss ? [] : focus, rng);
}

/** Small seeded random generator, so tests can repeat a run exactly. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
