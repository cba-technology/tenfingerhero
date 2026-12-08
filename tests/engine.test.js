import { test, assert, equal } from './harness.js';
import { WORLDS, allMissions, knownKeys, focusKeys, HELP } from '../src/content/de/curriculum.js';
import { keyInfo, howTo, hintFor, HOME_KEYS } from '../src/content/de/layout.js';
import { WORDS, NOUNS, SENTENCES } from '../src/content/de/words.js';
import { STERNBILDER, lineCount } from '../src/content/de/sternbilder.js';
import { generate, canType, wrap, seeded } from '../src/engine/generator.js';
import { Session, starsFor } from '../src/engine/session.js';
import {
  FLIGHT, Flight, StarPath, TRAIL, Trail, flightChars, flightStars, planFlight, planStars, planTrail, sideOf, trailText,
} from '../src/engine/flight.js';
import {
  emptyState, load, save, isUnlocked, currentMission, recordResult, learnedKeys, weakestKeys, missionsToday,
} from '../src/engine/progress.js';

const typeAll = (session, text, t0 = 0) => [...text].map((ch, i) => session.type(ch, t0 + i * 100));

// --- layout -------------------------------------------------------------------------------------

test('Jede Grundstellungs-Taste gehört dem richtigen Finger', () => {
  for (const [finger, ch] of Object.entries(HOME_KEYS)) equal(keyInfo(ch).finger, finger, ch);
});

test('Z und Y liegen wie auf einer deutschen Tastatur', () => {
  equal(keyInfo('z').key.code, 'KeyY');
  equal(keyInfo('y').key.code, 'KeyZ');
});

test('Großbuchstaben brauchen die Umschalttaste der anderen Hand', () => {
  equal(howTo('A'), { codes: ['KeyA', 'ShiftRight'], fingers: ['L5', 'R5'] });
  equal(howTo('K'), { codes: ['KeyK', 'ShiftLeft'], fingers: ['R3', 'L5'] });
  equal(howTo('?'), { codes: ['Minus', 'ShiftLeft'], fingers: ['R5', 'L5'] });
  equal(howTo(' ').fingers, ['L1', 'R1']);
});

test('Für jedes Zeichen im Lehrplan gibt es einen Finger-Hinweis', () => {
  for (const mission of allMissions()) {
    for (const key of mission.neu.filter((k) => k.length === 1)) {
      assert(keyInfo(key), `Taste fehlt im Layout: ${key}`);
      assert(hintFor(key).length > 10, `kein Hinweis für ${key}`);
    }
  }
});

// --- curriculum ---------------------------------------------------------------------------------

test('Lehrplan: eindeutige Missionen, jede Welt endet mit einem Endgegner', () => {
  const ids = allMissions().map((x) => x.id);
  equal(new Set(ids).size, ids.length);
  for (const world of WORLDS) {
    assert(world.missions.at(-1).boss, `${world.id} endet nicht mit einem Endgegner`);
    equal(world.missions.filter((x) => x.boss).length, 1);
    for (const mission of world.missions) assert(HELP[mission.hilfe], `${mission.id}: unbekannte Hilfestufe`);
  }
});

test('Lehrplan: flache Lernkurve – nach neuen Tasten folgen drei Stationen ohne Neues', () => {
  for (const world of WORLDS) {
    const arten = world.missions.map((x) => (x.neu.length ? 'neu' : x.art === 'flug' ? 'flug' : 'üben'));
    equal(arten, ['neu', 'üben', 'flug', 'üben', 'neu', 'üben', 'flug', 'üben', 'flug', 'üben', 'üben'], world.id);
    equal([2, 6, 8].map((i) => world.missions[i].spiel), ['funken', 'laternen', 'sterne'], world.id);
    assert(world.landschaft, `${world.id}: keine Landschaft`);
    assert(world.missions.at(-2).probe, `${world.id}: vor dem Endgegner fehlt die Generalprobe`);
    for (const mission of world.missions) assert(mission.neu.length <= 2, `${mission.id}: zu viele neue Tasten`);
  }
});

test('Lehrplan: am Ende sind alle Buchstaben und Satzzeichen gelernt', () => {
  const known = knownKeys(allMissions().at(-1).id);
  for (const ch of 'abcdefghijklmnopqrstuvwxyzäöüß,.-?!') assert(known.has(ch), `fehlt: ${ch}`);
  assert(known.has('SHIFT_L') && known.has('SHIFT_R'));
});

test('Lehrplan: keine Taste wird zweimal eingeführt', () => {
  const seen = new Set();
  for (const mission of allMissions()) {
    for (const key of mission.neu) {
      assert(!seen.has(key), `${key} doppelt in ${mission.id}`);
      seen.add(key);
    }
  }
});

test('Die Tastatur wird schrittweise ausgeblendet', () => {
  const first = (level) => allMissions().findIndex((x) => x.hilfe === level);
  assert(first(1) < first(2) && first(2) < first(3) && first(3) < first(4), 'Hilfestufen in falscher Reihenfolge');
  for (const mission of allMissions()) {
    if (mission.neu.length) equal(mission.hilfe, 1, `${mission.id}: neue Tasten brauchen die Leuchtspur`);
  }
  // Freshly learned keys are first practised with the labelled keyboard, then without labels.
  for (const world of WORLDS) {
    const [, ueben, , festigen] = world.missions;
    equal(ueben.hilfe, 2, ueben.id);
    assert(festigen.hilfe >= 3, festigen.id);
    assert(world.missions.at(-1).hilfe >= 3, `${world.id}: Endgegner ohne Beschriftung`);
  }
  equal(allMissions().find((x) => x.hilfe === 4).id, 'w2m9', 'erste Tarnkappe am Ende der zweiten Welt');
});

// --- words --------------------------------------------------------------------------------------

test('Wortlisten: Kleinwörter klein, Namenwörter groß, keine fremden Zeichen', () => {
  for (const w of WORDS) assert(/^[a-zäöüß]+$/.test(w), `Kleinwort: ${w}`);
  for (const w of NOUNS) assert(/^[A-ZÄÖÜ][a-zäöüß]+$/.test(w), `Namenwort: ${w}`);
  const all = knownKeys(allMissions().at(-1).id);
  for (const s of SENTENCES) assert(canType(s, all), `Satz nicht tippbar: ${s}`);
});

test('canType beachtet, welche Umschalttaste schon gelernt ist', () => {
  const known = new Set([' ', 'a', 'k', 'SHIFT_R']);
  assert(canType('Aa', known)); // A is typed by the left hand, Shift by the right
  assert(!canType('Ka', known));
  assert(!canType('ab', known));
});

// --- generator ----------------------------------------------------------------------------------

test('Jede Mission liefert nur Zeichen, die das Kind schon kennt', () => {
  for (const mission of allMissions().filter((x) => x.art !== 'flug')) {
    const known = knownKeys(mission.id);
    for (let seed = 1; seed <= 25; seed++) {
      const lines = generate(mission, known, seeded(seed));
      assert(lines.length >= 3, `${mission.id}: zu wenige Zeilen`);
      for (const line of lines) {
        assert(line.length > 0 && line.length <= 34, `${mission.id}: Zeilenlänge ${line.length}: "${line}"`);
        assert(line === line.trim() && !line.includes('  '), `${mission.id}: Leerzeichen: "${line}"`);
        assert(canType(line, known), `${mission.id}: nicht tippbar: "${line}"`);
      }
    }
  }
});

test('Missionen mit neuen Tasten üben genau diese Tasten', () => {
  for (const mission of allMissions().filter((x) => x.neu.length)) {
    const text = generate(mission, knownKeys(mission.id), seeded(7)).join(' ');
    for (const key of mission.neu) {
      if (key === 'SHIFT_R' || key === 'SHIFT_L') assert(/[A-ZÄÖÜ]/.test(text), `${mission.id}: keine Großbuchstaben`);
      else assert(text.split(key).length > 5, `${mission.id}: "${key}" kommt zu selten vor: ${text}`);
    }
  }
});

test('Vor den Großbuchstaben kommen keine Namenwörter vor', () => {
  const lower = new Set(NOUNS.map((w) => w.toLowerCase()));
  const real = new Set(WORDS);
  for (const mission of allMissions().filter((x) => x.worldIndex < 8 && x.art === 'woerter')) {
    const text = generate(mission, knownKeys(mission.id), seeded(3)).join(' ');
    for (const word of text.split(/[ ,.]+/)) assert(!lower.has(word) || real.has(word), `${mission.id}: ${word}`);
  }
});

test('focusKeys: geübt wird das zuletzt gelernte Tastenpaar, vor dem Endgegner die ganze Welt', () => {
  const focus = (id) => focusKeys(allMissions().find((x) => x.id === id));
  equal(focus('w1m2'), ['f', 'j']);
  equal(focus('w1m7'), ['d', 'k']);
  equal(focus('w1m9'), ['f', 'j', 'd', 'k']);
  equal(focus('w1stern'), ['f', 'j', 'd', 'k']);
  equal(focus('w1boss'), ['f', 'j', 'd', 'k']);
  equal(focus('w3m1'), ['e', 'i']);
});

test('wrap bricht Sätze an Wortgrenzen um', () => {
  equal(wrap('Heute regnet es, aber morgen scheint die Sonne.', 32), ['Heute regnet es, aber morgen', 'scheint die Sonne.']);
});

// --- flight (Funkenflug) ------------------------------------------------------------------------

const spark = (at, ch) => ({ kind: 'funke', at, ch, x: sideOf(ch), status: 'offen' });

test('Funkenflug: Funken fliegen dort, wo ihre Taste liegt', () => {
  assert(sideOf('a') < sideOf('f') && sideOf('f') < 0, 'linke Hand links');
  assert(sideOf('j') > 0 && sideOf('ö') > sideOf('j'), 'rechte Hand rechts');
  for (const ch of 'qwertasdfgyxcvb') assert(sideOf(ch) < 0, ch);
  for (const ch of 'zuiopühjklöänm,.-ß') assert(sideOf(ch) > 0, ch);
});

test('Funkenflug: jeder Flug verlangt nur bekannte Zeichen und beginnt mit den neuen Tasten', () => {
  const flights = allMissions().filter((x) => x.spiel === 'funken');
  equal(flights.length, 10);
  for (const mission of flights) {
    const known = knownKeys(mission.id);
    for (let seed = 1; seed <= 10; seed++) {
      const items = planFlight(mission, known, seeded(seed));
      const sparks = items.filter((x) => x.kind === 'funke');
      equal(sparks.length, 24, mission.id);
      for (let i = 1; i < items.length; i++) assert(items[i].at - items[i - 1].at >= FLIGHT.gap * 0.9, `${mission.id}: zu dicht`);
      const chars = items.flatMap((x) => (x.kind === 'funke' ? [x.ch] : [x.links, x.rechts]));
      for (const ch of chars) assert(canType(ch, known), `${mission.id}: "${ch}" ist noch nicht gelernt`);
      for (const fork of items.filter((x) => x.kind === 'gabel')) {
        assert(sideOf(fork.links) < 0 && sideOf(fork.rechts) > 0, `${mission.id}: Wegweiser ${fork.links}/${fork.rechts}`);
      }
      const { focus } = flightChars(mission, known);
      assert(focus.includes(sparks[0].ch), `${mission.id}: beginnt nicht mit einer neuen Taste`);
      assert(sparks.filter((x) => focus.includes(x.ch)).length >= 10, `${mission.id}: neue Tasten zu selten`);
    }
  }
  equal(flightChars(allMissions().find((x) => x.id === 'w1m3'), knownKeys('w1m3')), { focus: ['f', 'j'], rest: [] });
  assert(flightChars(allMissions().find((x) => x.id === 'w9m3'), knownKeys('w9m3')).focus.includes('F'), 'Großbuchstaben der linken Hand');
});

test('Funkenflug: fangen, daneben tippen, vorbeifliegen', () => {
  const f = new Flight([spark(30, 'f'), spark(43, 'j'), spark(56, 'f')]);
  equal(f.press('f').type, 'leer', 'zu weit weg: nichts passiert');
  f.advance(1); // 0.8 × 6 = 4.8 units
  equal(f.inReichweite.ch, 'f');
  equal(f.press('x'), { type: 'falsch', item: f.items[0], misses: 1 });
  equal(f.press('x').misses, 2);
  equal(f.fehler, 1, 'ein Funke zählt höchstens einmal als Fehler');
  equal(f.press('f').glanz, false);
  equal(f.press('j').type, 'leer', 'der nächste Funke ist noch zu weit weg');

  while (f.distance(f.items[1]) > FLIGHT.ring) f.advance(0.1);
  equal(f.press('j').glanz, true, 'im Ring gefangen');

  const tempo = f.tempo;
  let passed = [];
  while (!f.done) passed = passed.concat(f.advance(0.1));
  equal(passed.map((e) => e.item.ch), ['f']);
  assert(f.tempo < tempo, 'nach einem verpassten Funken wird der Flug langsamer');
  equal([f.gefangen, f.glanz, f.vorbei, f.fehler], [2, 1, 1, 1]);
  equal(f.quote, 0.5);
  equal(f.keyStats, { f: { r: 1, f: 2 }, j: { r: 1, f: 0 } });
});

test('Funkenflug: am Wegweiser sind beide Wege richtig, und der Flug wird nie schneller als erlaubt', () => {
  const f = new Flight([{ kind: 'gabel', at: 10, links: 'f', rechts: 'j', status: 'offen' }, ...Array.from({ length: 40 }, (_, i) => spark(23 + i * 13, 'f'))]);
  equal(f.press('k').type, 'falsch');
  equal(f.fehler, 0, 'am Wegweiser gibt es keine Fehlerpunkte');
  equal(f.press('j'), { type: 'abgebogen', item: f.items[0], richtung: 1 });
  while (!f.done) {
    f.advance(0.05);
    if (f.inReichweite) f.press('f');
  }
  equal(f.gefangen, 40);
  equal(f.quote, 1);
  assert(f.tempo > FLIGHT.tempoStart && f.tempo <= FLIGHT.tempoMax, `Tempo ${f.tempo}`);
});

test('Funkenflug: es gibt immer mindestens einen Stern', () => {
  equal([1, 0.92, 0.85, 0.8, 0.5, 0].map(flightStars), [3, 3, 2, 2, 1, 1]);
});

test('Laternenweg: nur bekannte Zeichen, mit Leertasten und den neuen Tasten', () => {
  const paths = allMissions().filter((x) => x.spiel === 'laternen');
  equal(paths.length, 10);
  for (const mission of paths) {
    const known = knownKeys(mission.id);
    for (let seed = 1; seed <= 10; seed++) {
      const text = trailText(mission, known, seeded(seed));
      assert(text.length >= 30 && text.length <= 60, `${mission.id}: Länge ${text.length}: "${text}"`);
      assert(canType(text, known), `${mission.id}: nicht tippbar: "${text}"`);
      assert(text.includes(' ') && text === text.trim() && !text.includes('  '), `${mission.id}: Leerzeichen: "${text}"`);
      const items = planTrail(mission, known, seeded(seed));
      equal(items.map((x) => x.ch).join(''), text);
      equal(items[1].at - items[0].at, TRAIL.gap);
    }
  }
  assert(/[?!]/.test(trailText(allMissions().find((x) => x.id === 'w10m7'), knownKeys('w10m7'), seeded(1))), 'Frage- und Ausrufezeichen');
  assert(/[A-ZÄÖÜ]/.test(trailText(allMissions().find((x) => x.id === 'w9m7'), knownKeys('w9m7'), seeded(1))), 'Großbuchstaben');
});

test('Laternenweg: Tika fliegt nur so weit, wie es hell ist, und wartet ohne Strafe', () => {
  const lamp = (i, ch) => ({ kind: 'laterne', at: 12 + i * TRAIL.gap, ch, x: sideOf(ch), status: 'dunkel' });
  const t = new Trail([lamp(0, 'f'), lamp(1, 'j'), lamp(2, ' '), lamp(3, 'f')]);
  equal(t.press('f'), { type: 'hell', item: t.items[0], gleit: true, weiter: false });
  for (let i = 0; i < 200; i++) t.advance(0.1); // nobody types: Tika stops in front of the dark lantern
  equal(t.pos, t.items[1].at - TRAIL.stop);
  assert(t.wartet && !t.done);
  equal(t.press('x').type, 'falsch');
  equal(t.press('x').misses, 2);
  equal(t.press('j'), { type: 'hell', item: t.items[1], gleit: false, weiter: true });
  equal(t.press(' ').gleit, true);
  t.press('f');
  assert(!t.done, 'erst am Ziel ist der Weg zu Ende');
  for (let i = 0; i < 400 && !t.done; i++) t.advance(0.1);
  assert(t.done);
  equal([t.hell, t.gleit, t.fehler], [4, 3, 1]);
  equal(t.quote, 0.8);
  equal(t.keyStats, { f: { r: 2, f: 0 }, j: { r: 1, f: 1 }, ' ': { r: 1, f: 0 } });
  assert(t.tempo >= TRAIL.tempoMin && t.tempo <= TRAIL.tempoMax);
});

test('Sternbilder: jede Welt hat eine Figur mit passend vielen Linien', () => {
  for (const world of WORLDS) {
    const figure = STERNBILDER[world.landschaft];
    assert(figure && figure.name, `${world.id}: kein Sternbild`);
    assert(lineCount(figure) >= 8 && lineCount(figure) <= 13, `${figure.name}: ${lineCount(figure)} Linien`);
    for (const [x, y] of figure.punkte) assert(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${figure.name}: Punkt außerhalb`);
    const mission = world.missions.find((x) => x.spiel === 'sterne');
    const known = knownKeys(mission.id);
    for (let seed = 1; seed <= 10; seed++) {
      const words = planStars(mission, known, seeded(seed), lineCount(figure));
      equal(words.length, lineCount(figure), mission.id);
      for (const word of words) {
        assert(word.length >= 1 && word.length <= 8 && !word.includes(' '), `${mission.id}: "${word}"`);
        assert(canType(word, known), `${mission.id}: nicht tippbar: "${word}"`);
      }
    }
  }
});

test('Sternbilder: jedes Zeichen verlängert die Lichtspur, die Leertaste erreicht den nächsten Stern', () => {
  const p = new StarPath(['fj', 'd']);
  equal([p.expected, p.anteil, p.gesamt], ['f', 0, 4]);
  equal(p.press('x'), { type: 'falsch', expected: 'f', misses: 1 });
  equal(p.press('y').misses, 2);
  equal(p.press('f').type, 'strich');
  equal(p.press('j').type, 'strich');
  equal(p.expected, ' ');
  equal(p.press(' '), { type: 'stern', done: false });
  equal([p.wort, p.stelle, p.expected], [1, 0, 'd']);
  equal(p.press('d'), { type: 'stern', done: true }, 'nach dem letzten Wort kommt keine Leertaste mehr');
  equal(p.press('d').type, 'leer');
  equal([p.fehler, p.quote, p.fortschritt], [1, 0.8, 1]);
  equal(p.keyStats, { f: { r: 0, f: 1 }, j: { r: 1, f: 0 }, ' ': { r: 1, f: 0 }, d: { r: 1, f: 0 } });
});

// --- session ------------------------------------------------------------------------------------

test('Sitzung: fehlerfreier Durchlauf', () => {
  const s = new Session(['fj jf', 'ff']);
  const results = typeAll(s, 'fj jfff');
  assert(results.every((r) => r.ok));
  assert(s.done);
  equal(s.accuracy, 1);
  equal([s.cleanWords, s.flawedWords], [3, 0]);
  equal(results[2].word, 'clean'); // the space ends the first word
  equal(results[4].lineDone, true);
});

test('Sitzung: ein Fehler hält an und zählt pro Stelle nur einmal', () => {
  const s = new Session(['fj jf']);
  equal(s.type('x', 0).ok, false);
  equal(s.type('y', 10).misses, 2);
  equal(s.pos, 0);
  typeAll(s, 'fj jf', 100);
  equal(s.errorPositions, 1);
  equal(s.accuracy, 0.8);
  equal([s.cleanWords, s.flawedWords], [1, 1]);
  equal(s.keyStats.f, { r: 1, f: 1 });
});

test('Sitzung: Tempo in Anschlägen pro Minute', () => {
  const s = new Session(['abcdef']);
  [...'abcdef'].forEach((ch, i) => s.type(ch, i * 1000)); // 6 characters in 5 seconds
  equal(s.cpm, 72);
});

test('Sterne hängen nur von der Genauigkeit ab', () => {
  equal([1, 0.97, 0.95, 0.9, 0.85, 0.84].map(starsFor), [3, 3, 2, 1, 1, 0]);
});

// --- progress -----------------------------------------------------------------------------------

const fakeStorage = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
};

test('Spielstand: speichern und laden', () => {
  const storage = fakeStorage();
  const state = emptyState();
  state.name = 'Mika';
  recordResult(state, 'w1m1', { stars: 2, acc: 0.93, cpm: 40 }, { f: { r: 5, f: 1 } }, '2026-01-05');
  save(state, storage);
  equal(load(storage), state);
  storage.setItem('tenfingerhero.v1', '{kaputt');
  equal(load(storage), emptyState());
});

test('Spielstand: Missionen schalten sich der Reihe nach frei', () => {
  const state = emptyState();
  assert(isUnlocked(state, 'w1m1'));
  assert(!isUnlocked(state, 'w1m2'));
  equal(currentMission(state).id, 'w1m1');
  recordResult(state, 'w1m1', { stars: 0, acc: 0.5, cpm: 10 }, {}, '2026-01-05');
  assert(!isUnlocked(state, 'w1m2'), 'ohne Stern bleibt die nächste Mission zu');
  recordResult(state, 'w1m1', { stars: 1, acc: 0.86, cpm: 20 }, {}, '2026-01-05');
  assert(isUnlocked(state, 'w1m2'));
  equal(currentMission(state).id, 'w1m2');
});

test('Spielstand: das beste Ergebnis bleibt, das Tagesziel zählt mit', () => {
  const state = emptyState();
  recordResult(state, 'w1m1', { stars: 3, acc: 0.98, cpm: 50 }, {}, '2026-01-05');
  recordResult(state, 'w1m1', { stars: 1, acc: 0.86, cpm: 70 }, {}, '2026-01-05');
  equal(state.missions.w1m1, { stars: 3, acc: 0.98, cpm: 70, plays: 2 });
  equal(missionsToday(state, '2026-01-05'), 2);
  equal(missionsToday(state, '2026-01-06'), 0);
});

test('Trainingsplatz: die schwächsten Tasten zuerst', () => {
  const state = emptyState();
  recordResult(state, 'w1m1', { stars: 1, acc: 0.9, cpm: 30 }, { f: { r: 40, f: 1 }, j: { r: 10, f: 12 } }, '2026-01-05');
  const known = learnedKeys(state);
  equal([...known].sort(), [' ', 'f', 'j']);
  equal(weakestKeys(state, known, 1), ['j']);
});
