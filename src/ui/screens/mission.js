// The heart of the game: one mission, from "fingers on F and J" to the star rating.

import { h, stars } from '../dom.js';
import { tika, wirrling } from '../figures.js';
import { createKeyboard, createHands } from '../keyboard.js';
import { showDialog, cast, personalize } from '../dialog.js';
import { sfx } from '../sound.js';
import { FINALE, HELP, allMissions, findMission, knownKeys, nextMission } from '../../content/de/curriculum.js';
import { LAYOUT_PROBE, hintFor, howTo } from '../../content/de/layout.js';
import { generate } from '../../engine/generator.js';
import { Session, starsFor } from '../../engine/session.js';
import { isUnlocked, learnedKeys, recordResult, starsOf, weakestKeys } from '../../engine/progress.js';

const isShiftToken = (k) => k === 'SHIFT_R' || k === 'SHIFT_L';

/** Free practice on the keys the child misses most often. */
function trainingMission(state) {
  const done = allMissions().filter((x) => starsOf(state, x.id) > 0);
  if (!done.length && !state.allOpen) return null;
  const last = done.at(-1) || allMissions()[0];
  const known = learnedKeys(state);
  return {
    id: null,
    titel: 'Tikas Trainingsplatz',
    art: 'woerter',
    hilfe: Math.max(2, last.hilfe),
    text: 'Hier üben wir die Tasten, die dir noch schwerfallen. Ganz in Ruhe!',
    neu: [],
    fokus: weakestKeys(state, known),
    world: last.world,
    worldIndex: last.worldIndex,
    known,
  };
}

export function missionScreen(root, ctx, id) {
  const { state } = ctx;
  const training = id === 'training';
  const mission = training ? trainingMission(state) : findMission(id);
  if (!mission || (!training && !isUnlocked(state, mission.id))) {
    ctx.go('#/karte');
    return undefined;
  }
  const world = mission.world;
  const known = training ? mission.known : knownKeys(mission.id);
  const help = mission.hilfe;
  const firstWin = !training && starsOf(state, mission.id) === 0;

  let phase = 'story'; // story -> gate -> play -> result
  let session = null;
  let rescue = false; // Tika shows the key although the help level would hide it
  let hp = 0;
  let hpMax = 0;
  let resultAction = null;
  let resultReadyAt = 0;
  const held = new Set();

  // --- screen -------------------------------------------------------------------------------------
  const meter = h('div', { class: 'meter__fill' });
  const bubble = h('p', { class: 'bubble' }, mission.text);
  const lane = h('div', { class: 'lane' });
  const warning = h('div', { class: 'warning', hidden: true });
  const kb = createKeyboard();
  const hands = createHands();
  const helpBadge = h('div', { class: `helpbadge helpbadge--${help}`, title: HELP[help].text },
    h('strong', null, HELP[help].name), h('span', null, HELP[help].text));
  const aid = h('section', { class: 'aid' }, helpBadge, kb.el, hands.el);

  const soundButton = h('button', {
    class: 'btn btn--ghost', type: 'button',
    onclick: () => { state.sound = !state.sound; ctx.save(); ctx.applySound(); renderSound(); soundButton.blur(); },
  });
  const renderSound = () => { soundButton.textContent = state.sound ? 'Ton an' : 'Ton aus'; };
  renderSound();

  let foe = null;
  let foeFigure = null;
  let hpFill = null;
  if (mission.boss) {
    foeFigure = h('div', { class: 'foe__figure', html: wirrling(world.boss) });
    hpFill = h('div', { class: 'hp__fill' });
    foe = h('div', { class: 'foe' }, foeFigure,
      h('div', { class: 'foe__name' }, world.boss.name),
      h('div', { class: 'hp', role: 'img', 'aria-label': 'Zauberkraft des Wirrlings' }, hpFill));
  }

  const stage = h('section', { class: 'stage' },
    h('div', { class: 'stage__top' },
      h('div', { class: 'guide' }, h('div', { class: 'guide__tika', html: tika() }), bubble),
      foe),
    lane, warning);

  const view = h('main', { class: `mission${mission.boss ? ' mission--boss' : ''}`, style: `--world:${world.farbe}` },
    h('header', { class: 'bar' },
      h('a', { class: 'btn btn--ghost', href: `#/karte/${world.id}` }, '← Karte'),
      h('div', { class: 'bar__title' },
        h('small', null, training ? 'Freies Üben' : `Welt ${mission.worldIndex + 1} · ${mission.boss ? 'Endgegner' : `Mission ${mission.index + 1}`}`),
        h('strong', null, mission.titel)),
      h('div', { class: 'meter', role: 'img', 'aria-label': 'Fortschritt' }, meter),
      soundButton),
    stage, aid);
  root.append(view);

  kb.setKnown(known);

  // --- help: when does Tika light up the next key? ------------------------------------------------
  const isNewKey = (ch) =>
    mission.neu.includes(ch) || (ch !== ch.toLowerCase() && mission.neu.some(isShiftToken));

  /** Level 1 lights every key in the first two worlds, later only the keys that are new. */
  const lightsAhead = (ch) => help === 1 && (mission.worldIndex < 2 || isNewKey(ch));
  const missesBeforeRescue = help >= 3 ? 2 : 1;

  function updateAids() {
    const ch = session?.expected;
    const show = phase === 'play' && ch != null && (lightsAhead(ch) || rescue);
    const mode = help <= 2 ? 'full' : help === 3 || rescue ? 'blank' : 'hidden';
    kb.setMode(phase === 'gate' && help === 4 ? 'blank' : mode);
    hands.setVisible(help === 1 || show || phase === 'gate');
    if (phase === 'gate') {
      kb.light(['KeyF', 'KeyJ']);
      hands.light(['L2', 'R2']);
    } else if (show) {
      const how = howTo(ch);
      kb.light(how.codes);
      hands.light(how.fingers);
    } else {
      kb.light([]);
      hands.light([]);
    }
  }

  // --- the line being typed -------------------------------------------------------------------------
  let cells = [];

  function renderLine() {
    const text = session.lines[session.line];
    cells = [...text].map((ch) => h('span', { class: ch === ' ' ? 'ch ch--space' : 'ch' }, ch === ' ' ? '␣' : ch));
    const upcoming = session.lines[session.line + 1];
    lane.replaceChildren(
      h('div', { class: 'line' }, cells),
      h('div', { class: 'line line--next' }, upcoming ?? ''));
    markCursor();
  }

  function markCursor() {
    cells.forEach((cell, i) => {
      cell.classList.toggle('ch--done', i < session.pos);
      cell.classList.toggle('ch--cur', i === session.pos);
    });
    meter.style.width = `${Math.round((session.positionsDone / session.totalChars) * 100)}%`;
  }

  // --- phases -----------------------------------------------------------------------------------------
  async function runStory() {
    if (!training && mission.index === 0 && !state.seen[world.id]) {
      await showDialog(root, personalize(world.intro, state.name), cast());
      state.seen[world.id] = true;
      ctx.save();
    }
    if (mission.boss && !state.seen[mission.id]) {
      await showDialog(root, personalize(world.boss.intro, state.name), cast(world.boss));
      state.seen[mission.id] = true;
      ctx.save();
    }
    if (view.isConnected) openGate();
  }

  function openGate() {
    phase = 'gate';
    rescue = false;
    held.clear();
    session = new Session(generate(mission, known));
    hpMax = hp = Math.ceil(session.totalWords * 1.5);
    if (hpFill) hpFill.style.width = '100%';
    if (foeFigure) foeFigure.innerHTML = wirrling(world.boss);
    meter.style.width = '0%';
    bubble.textContent = mission.text;
    aid.hidden = false;
    stage.classList.remove('stage--result');
    const cloak = mission.worldIndex >= 1
      ? h('p', { class: 'gate__cloak' }, 'Tarnumhang bereit? Lege das Tuch über deine Hände.')
      : null;
    lane.replaceChildren(
      h('div', { class: 'gate' },
        h('p', { class: 'gate__text' }, 'Finger auf die Grundstellung! Halte ', h('kbd', null, 'F'), ' und ', h('kbd', null, 'J'), ' gleichzeitig gedrückt.'),
        cloak,
        h('button', { class: 'link', type: 'button', onclick: beginPlay }, 'oder hier klicken')));
    updateAids();
  }

  function beginPlay() {
    if (phase !== 'gate') return;
    phase = 'play';
    renderLine();
    updateAids();
  }

  function hitBoss(word) {
    hp = Math.max(0, hp - (word === 'clean' ? 2 : 1));
    hpFill.style.width = `${(hp / hpMax) * 100}%`;
    foeFigure.classList.remove('foe__figure--hit');
    void foeFigure.offsetWidth;
    foeFigure.classList.add('foe__figure--hit');
    if (word === 'clean') {
      const pop = h('span', { class: 'foe__pop' }, 'Volltreffer!');
      foe.append(pop);
      setTimeout(() => pop.remove(), 900);
    }
  }

  async function finish() {
    phase = 'result';
    session.finish();
    const acc = session.accuracy;
    const cpm = session.cpm;
    const won = mission.boss ? hp <= 0 : true;
    let earned = starsFor(acc);
    if (mission.boss) earned = won ? Math.max(1, earned) : 0;

    recordResult(state, mission.id, { stars: earned, acc, cpm }, session.keyStats);
    ctx.save();
    kb.light([]);
    hands.light([]);

    if (earned > 0) sfx.win();
    else sfx.retry();

    if (mission.boss && won) {
      foeFigure.innerHTML = wirrling(world.boss, true);
      if (firstWin) {
        const last = !nextMission(mission.id);
        const lines = last ? FINALE : world.boss.outro;
        await showDialog(root, personalize(lines, state.name), cast(world.boss, true));
        if (!view.isConnected) return;
      }
    }
    showResult(earned, acc, cpm, won);
  }

  function showResult(earned, acc, cpm, won) {
    const next = training ? null : nextMission(mission.id);
    const percent = Math.floor(acc * 100);

    let headline;
    let message;
    if (mission.boss && !won) {
      headline = `${world.boss.name} ist entwischt!`;
      message = 'Fast! Tippe langsamer und ganz genau – Wörter ohne Fehler wirken doppelt. Gleich noch einmal?';
    } else if (earned === 3) {
      headline = 'Fantastisch!';
      message = 'Fast kein einziger Fehler. Deine Finger kennen den Weg!';
    } else if (earned === 2) {
      headline = 'Super gemacht!';
      message = 'Das war richtig gut. Mit noch etwas mehr Ruhe holst du den dritten Stern.';
    } else if (earned === 1) {
      headline = 'Geschafft!';
      message = 'Weiter geht es! Tipp: Lieber langsam und richtig als schnell und falsch.';
    } else {
      headline = 'Das üben wir noch einmal';
      message = 'Kein Problem – so lernen Helden. Tippe ganz langsam und schau genau hin. Du schaffst das!';
    }

    const worst = Object.entries(session.keyStats)
      .filter(([ch, s]) => s.f > 0 && ch !== ' ')
      .sort((a, b) => b[1].f - a[1].f)[0];
    const tip = worst ? h('p', { class: 'result__tip' }, `Merke dir: ${hintFor(worst[0])}`) : null;

    const again = () => openGate();
    const onward = () => ctx.go(next && next.world === world ? `#/mission/${next.id}` : next ? `#/karte/${next.world.id}` : '#/karte');
    const primary = earned > 0 && !training
      ? { label: next ? (next.world === world ? 'Nächste Mission' : 'Zur nächsten Welt') : 'Zur Karte', run: onward }
      : { label: 'Nochmal', run: again };
    resultAction = primary.run;
    resultReadyAt = performance.now() + 700;

    bubble.textContent = message;
    aid.hidden = true;
    stage.classList.add('stage--result');
    lane.replaceChildren(
      h('div', { class: 'result' },
        h('h2', { class: 'result__headline' }, headline),
        stars(earned, 'stars--big'),
        h('div', { class: 'result__stats' },
          h('div', { class: 'stat' }, h('b', null, `${percent} %`), h('span', null, 'richtig getippt')),
          h('div', { class: 'stat' }, h('b', null, String(cpm)), h('span', null, 'Anschläge pro Minute'))),
        tip,
        h('div', { class: 'result__buttons' },
          h('button', { class: 'btn btn--big', type: 'button', onclick: primary.run }, primary.label),
          earned > 0 && !training ? h('button', { class: 'btn btn--ghost', type: 'button', onclick: again }, 'Nochmal') : null,
          h('a', { class: 'btn btn--ghost', href: `#/karte/${world.id}` }, 'Zur Karte')),
        h('p', { class: 'result__enter' }, 'Weiter mit der Eingabetaste ↵')));
  }

  // --- keyboard input -------------------------------------------------------------------------------
  let wrongLayout = false;

  function checkKeyboard(e) {
    const expected = LAYOUT_PROBE[e.code];
    if (expected && e.key.toLowerCase() !== expected) wrongLayout = true;
    const capsOn = Boolean(e.getModifierState?.('CapsLock'));
    warning.textContent = wrongLayout
      ? 'Deine Tastatur ist nicht auf Deutsch eingestellt. Bitte hole einen Erwachsenen zu Hilfe.'
      : capsOn
        ? 'Die Feststelltaste ⇪ ist an. Drücke sie einmal, damit die Buchstaben wieder klein sind.'
        : '';
    warning.hidden = !(wrongLayout || capsOn);
  }

  function onKeyDown(e) {
    if (phase === 'story') return;

    if (phase === 'result') {
      if (e.key === 'Enter' && !e.repeat && performance.now() > resultReadyAt && resultAction) {
        e.preventDefault();
        resultAction();
      }
      return;
    }

    if (phase === 'gate') {
      held.add(e.code);
      if (held.has('KeyF') && held.has('KeyJ')) {
        e.preventDefault();
        beginPlay();
      }
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    e.preventDefault(); // Space must not scroll, ' and / must not open the browser's quick search
    if (e.repeat) return;
    checkKeyboard(e);

    const result = session.type(e.key, performance.now());
    kb.press(e.code, result.ok);

    if (!result.ok) {
      sfx.miss();
      lane.classList.remove('lane--shake');
      void lane.offsetWidth;
      lane.classList.add('lane--shake');
      cells[session.pos]?.classList.add('ch--miss');
      if (result.misses >= missesBeforeRescue || lightsAhead(result.expected)) {
        rescue = true;
        bubble.textContent = hintFor(result.expected);
      }
      updateAids();
      return;
    }

    if (rescue) bubble.textContent = 'Genau so!';
    rescue = false;
    if (result.word) sfx.word();
    else sfx.ok();
    if (result.word && mission.boss) hitBoss(result.word);

    if (result.done || (mission.boss && hp <= 0)) {
      meter.style.width = '100%';
      finish();
      return;
    }
    if (result.lineDone) renderLine();
    else markCursor();
    updateAids();
  }

  const onKeyUp = (e) => held.delete(e.code);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  ctx.debug = { get session() { return session; }, get phase() { return phase; } };
  runStory();

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    ctx.debug = null;
  };
}
