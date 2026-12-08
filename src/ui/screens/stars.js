// Third in-between world: a constellation. Tika flies from star to star and draws a trail of
// light; every typed character lets it grow. One word per line of the figure, no clock at all.
// The rules live in src/engine/flight.js (StarPath), the figures in src/content/de/sternbilder.js.

import { h } from '../dom.js';
import { tika } from '../figures.js';
import { createKeyboard } from '../keyboard.js';
import { showDialog, cast, personalize } from '../dialog.js';
import { sfx } from '../sound.js';
import { gatePanel, keyboardCheck, onward, resultPanel, worstKey } from '../panels.js';
import { sceneFor } from '../scenes.js';
import { HELP, STAR_INTRO, knownKeys } from '../../content/de/curriculum.js';
import { hintFor, howTo } from '../../content/de/layout.js';
import { STERNBILDER, lineCount } from '../../content/de/sternbilder.js';
import { StarPath, flightStars, planStars } from '../../engine/flight.js';
import { recordResult } from '../../engine/progress.js';

export function starScreen(root, ctx, mission) {
  const { state } = ctx;
  const world = mission.world;
  const known = knownKeys(mission.id);
  const help = mission.hilfe;
  const scene = sceneFor(world);
  const figure = STERNBILDER[world.landschaft] || Object.values(STERNBILDER)[0];
  const stars = figure.punkte;
  const lines = lineCount(figure);
  const newPath = () => new StarPath(planStars(mission, known, Math.random, lines));

  let phase = 'story'; // story -> gate -> play -> reveal -> result
  let path = newPath();
  let rescue = false; // Tika shows the key although the help level would not
  let grown = 0; // how much of the current line is drawn (follows path.anteil smoothly)
  let particles = [];
  let resultAction = null;
  let resultReadyAt = 0;
  let raf = 0;
  let lastFrame = 0;
  let revealTimer = 0;
  const held = new Set();

  // --- screen -------------------------------------------------------------------------------------
  const meter = h('div', { class: 'meter__fill' });
  const canvas = h('canvas', { class: 'sky__canvas', 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  const tikaEl = h('div', { class: 'sky__tika', html: tika() });
  const say = h('p', { class: 'sky__say' }, mission.text);
  const count = h('div', { class: 'sky__count', role: 'img' });
  const word = h('div', { class: 'sky__word', hidden: true, 'aria-hidden': 'true' });
  const panel = h('div', { class: 'sky__panel' });
  const sky = h('section', { class: 'sky sky--stars' }, canvas, tikaEl, say, count, word, panel);
  const warning = h('div', { class: 'warning', hidden: true });
  const kb = createKeyboard();
  const helpBadge = h('div', { class: `helpbadge helpbadge--${help}`, title: HELP[help].text },
    h('strong', null, HELP[help].name), h('span', null, HELP[help].text));
  const aid = h('section', { class: 'aid' }, helpBadge, kb.el);

  const soundButton = h('button', {
    class: 'btn btn--ghost', type: 'button',
    onclick: () => { state.sound = !state.sound; ctx.save(); ctx.applySound(); renderSound(); soundButton.blur(); },
  });
  const renderSound = () => { soundButton.textContent = state.sound ? 'Ton an' : 'Ton aus'; };
  renderSound();

  const view = h('main', { class: 'mission flight', style: `--world:${world.farbe}` },
    h('header', { class: 'bar' },
      h('a', { class: 'btn btn--ghost', href: `#/karte/${world.id}` }, '← Karte'),
      h('div', { class: 'bar__title' },
        h('small', null, `Welt ${mission.worldIndex + 1} · Sternbild`),
        h('strong', null, mission.titel)),
      h('div', { class: 'meter', role: 'img', 'aria-label': 'Fortschritt' }, meter),
      soundButton),
    sky, warning, aid);
  root.append(view);

  kb.setKnown(known);
  const checkKeyboard = keyboardCheck(warning);
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const glow = getComputedStyle(document.documentElement).getPropertyValue('--glow').trim() || '#ffd95a';

  // --- help -------------------------------------------------------------------------------------
  function updateAids() {
    const ch = phase === 'play' ? path.expected : null;
    const show = ch != null && (help === 1 || rescue);
    kb.setMode(help <= 2 ? 'full' : 'blank');
    kb.light(phase === 'gate' ? ['KeyF', 'KeyJ'] : show ? howTo(ch).codes : []);
  }

  function updateHud() {
    const reached = Math.min(path.wort, lines);
    count.textContent = `★ ${reached}`;
    count.setAttribute('aria-label', `${reached} von ${lines} Linien gezogen`);
    meter.style.width = `${Math.round(path.fortschritt * 100)}%`;
    tikaEl.style.setProperty('--light', String(path.fortschritt));

    word.hidden = phase !== 'play' || path.done;
    if (word.hidden) return;
    const text = path.words[path.wort] + (path.wort < path.words.length - 1 ? ' ' : '');
    word.replaceChildren(...[...text].map((ch, i) =>
      h('span', { class: `ch${i < path.stelle ? ' ch--done' : i === path.stelle ? ' ch--cur' : ''}` }, ch === ' ' ? '␣' : ch)));
  }

  // --- the picture ------------------------------------------------------------------------------
  let W = 0;
  let H = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(200, rect.width);
    H = Math.max(120, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Screen position of star `i` (the figure sits in the right half of the sky). */
  function at(i) {
    const size = Math.min(W * 0.42, H * 0.68);
    const [x, y] = stars[((i % stars.length) + stars.length) % stars.length];
    return [W * 0.66 + (x / 100 - 0.5) * size, H * 0.15 + (y / 100) * size];
  }

  /** Where Tika is: on the line from star `wort` towards the next one. */
  function tip() {
    const [ax, ay] = at(Math.min(path.wort, lines));
    if (path.done) return [ax, ay];
    const [bx, by] = at(path.wort + 1);
    return [ax + (bx - ax) * grown, ay + (by - ay) * grown];
  }

  function trail(points, width, alpha) {
    g.strokeStyle = '#fff6c2';
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.globalAlpha = alpha;
    g.shadowColor = glow;
    g.shadowBlur = 14;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }

  function draw(t, dt) {
    if (!W) resize();
    g.clearRect(0, 0, W, H);
    scene.backdrop({ g, W, H, hz: H * 0.86, t, heading: 0, pos: 0, farbe: world.farbe, calm });

    const reached = Math.min(path.wort, lines); // lines completely drawn
    const finished = phase === 'reveal' || phase === 'result';
    grown += (path.anteil - grown) * Math.min(1, dt * 12);

    if (finished && figure.zu) {
      // the whole picture lights up
      g.fillStyle = world.farbe + '33';
      g.beginPath();
      stars.forEach((_, i) => (i ? g.lineTo(...at(i)) : g.moveTo(...at(i))));
      g.fill();
    }

    // the line Tika is drawing right now: a faint guide to the next star, then the trail so far
    if (!path.done && phase !== 'gate') {
      g.strokeStyle = '#ffffff55';
      g.lineWidth = 1.5;
      g.setLineDash([3, 7]);
      g.beginPath();
      g.moveTo(...at(reached));
      g.lineTo(...at(reached + 1));
      g.stroke();
      g.setLineDash([]);
    }
    const done = [];
    for (let i = 0; i <= reached; i++) done.push(at(i));
    if (!path.done && grown > 0.001) done.push(tip());
    if (done.length > 1) trail(done, finished ? 4 : 3, 1);

    // the stars
    stars.forEach((_, i) => {
      const [x, y] = at(i);
      const visited = i <= reached || (figure.zu && path.done);
      const next = !path.done && phase === 'play' && i === (reached + 1) % stars.length;
      const twinkle = calm ? 0 : Math.sin(t * 2.2 + i * 1.7) * 0.6;
      g.fillStyle = visited ? '#fff6c2' : '#ffffffaa';
      g.shadowColor = visited ? glow : '#fff';
      g.shadowBlur = visited ? 16 : 6;
      g.beginPath();
      g.arc(x, y, (visited ? 5.5 : 3.6) + twinkle, 0, 7);
      g.fill();
      g.shadowBlur = 0;
      if (next) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.globalAlpha = 0.9;
        g.beginPath();
        g.arc(x, y, 11 + (calm ? 0 : Math.sin(t * 5) * 2.5), 0, 7);
        g.stroke();
        g.globalAlpha = 1;
      }
    });

    particles = particles.filter((p) => (p.life -= dt * 1.5) > 0);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      g.globalAlpha = Math.min(1, p.life * 1.5);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;

    if (finished) {
      g.font = `800 ${Math.round(Math.max(16, H * 0.075))}px ui-rounded, "Segoe UI", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = glow;
      g.fillText(figure.name, W * 0.66, H * 0.93);
    }

    const size = Math.min(H * 0.24, W * 0.1);
    const [x, y] = tip();
    tikaEl.style.width = `${size}px`;
    tikaEl.style.transform = `translate(${x - size * 0.5}px, ${Math.max(2, y - size * 0.95)}px)`;
  }

  function burst(x, y, color, n) {
    if (calm) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 30 + Math.random() * 110;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.2 + Math.random() * 2.2, life: 1, color });
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (view.isConnected) draw(now / 1000, dt);
  }

  // --- phases -------------------------------------------------------------------------------------
  async function runStory() {
    if (!state.seen.sterne) {
      await showDialog(root, personalize(STAR_INTRO, state.name), cast());
      state.seen.sterne = true;
      ctx.save();
    }
    if (view.isConnected) openGate();
  }

  function openGate() {
    phase = 'gate';
    path = newPath();
    rescue = false;
    grown = 0;
    particles = [];
    held.clear();
    say.textContent = mission.text;
    aid.hidden = false;
    sky.classList.remove('sky--result');
    panel.hidden = false;
    panel.replaceChildren(gatePanel({ cloak: mission.worldIndex >= 1, onClick: beginPlay }));
    resize();
    updateAids();
    updateHud();
  }

  function beginPlay() {
    if (phase !== 'gate') return;
    phase = 'play';
    panel.hidden = true;
    panel.replaceChildren();
    updateAids();
    updateHud();
  }

  /** The picture is complete: let it shine for a moment before the result appears. */
  function reveal() {
    phase = 'reveal';
    kb.light([]);
    say.textContent = `Da ist es: ${figure.name}! So ein schönes Sternbild.`;
    sfx.win();
    stars.forEach((_, i) => burst(...at(i), i % 2 ? glow : world.farbe, 8));
    updateHud();
    revealTimer = setTimeout(finish, 1600);
  }

  function finish() {
    if (phase !== 'reveal' || !view.isConnected) return;
    phase = 'result';
    const quote = path.quote;
    const earned = flightStars(quote);
    recordResult(state, mission.id, { stars: earned, acc: quote, cpm: 0 }, path.keyStats);
    ctx.save();

    const worst = worstKey(path.keyStats);
    const primary = onward(ctx, mission);
    resultAction = primary.run;
    resultReadyAt = performance.now() + 700;

    aid.hidden = true;
    sky.classList.add('sky--result');
    panel.hidden = false;
    panel.replaceChildren(resultPanel({
      headline: `${figure.name}!`,
      earned,
      stats: [[String(lines), 'Linien gezogen'], [`${Math.floor(quote * 100)} %`, 'richtig getippt']],
      tip: worst ? `Das Sternbild kommt in deine Sammlung. Merke dir: ${hintFor(worst)}` : 'Das Sternbild kommt in deine Sammlung auf der Karte.',
      primary,
      again: openGate,
      worldId: world.id,
    }));
    resize();
  }

  // --- keyboard input -------------------------------------------------------------------------------
  function onKeyDown(e) {
    if (phase === 'story' || phase === 'reveal') return;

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
    e.preventDefault(); // Space must not scroll the page
    if (e.repeat) return;
    checkKeyboard(e);

    const result = path.press(e.key);
    if (result.type === 'leer') return;
    kb.press(e.code, result.type !== 'falsch');

    if (result.type === 'falsch') {
      sfx.miss();
      sky.classList.remove('lane--shake');
      void sky.offsetWidth;
      sky.classList.add('lane--shake');
      if (result.misses >= (help >= 3 ? 2 : 1) || help === 1) {
        rescue = true;
        say.textContent = hintFor(result.expected);
      }
      updateAids();
      return;
    }

    if (rescue) say.textContent = 'Genau so!';
    rescue = false;
    if (result.type === 'stern') {
      grown = 0;
      sfx.word();
      burst(...at(path.wort), glow, 12);
      if (result.done) {
        updateAids();
        reveal();
        return;
      }
    } else {
      sfx.ok();
    }
    updateAids();
    updateHud();
  }

  const onKeyUp = (e) => held.delete(e.code);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', resize);
  // `session` so that the developer helpers can type here like in a normal mission (src/dev.js)
  ctx.debug = { get phase() { return phase; }, get session() { return path; } };
  raf = requestAnimationFrame(frame);
  runStory();

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(revealTimer);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', resize);
    ctx.debug = null;
  };
}
