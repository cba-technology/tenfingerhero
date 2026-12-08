// The in-between worlds: a flight through the night, drawn with a simple perspective on a canvas.
//
//   Funkenflug   sparks come towards Tika, each with a character – typing it catches the spark
//   Laternenweg  the path is dark; typing the character on a lantern lights it, and Tika flies
//                on as far as the path is lit
//
// The rules live in src/engine/flight.js, the landscapes in src/ui/scenes.js. This file draws
// the path and everything on it, and handles the keys.

import { h } from '../dom.js';
import { tika } from '../figures.js';
import { createKeyboard } from '../keyboard.js';
import { showDialog, cast, personalize } from '../dialog.js';
import { sfx } from '../sound.js';
import { gatePanel, keyboardCheck, onward, resultPanel, worstKey } from '../panels.js';
import { sceneFor } from '../scenes.js';
import { FLIGHT_INTRO, HELP, LANTERN_INTRO, knownKeys } from '../../content/de/curriculum.js';
import { hintFor, howTo, keyInfo } from '../../content/de/layout.js';
import { FLIGHT, Flight, Trail, flightStars, planFlight, planTrail } from '../../engine/flight.js';
import { recordResult } from '../../engine/progress.js';

const ROAD = 1.3; // half width of the path, in the same units as an item's `x` (-1 … 1)
const CAMERA = 7; // smaller: stronger perspective
const VIEW = FLIGHT.view;

export function flightScreen(root, ctx, mission) {
  const { state } = ctx;
  const world = mission.world;
  const known = knownKeys(mission.id);
  const help = mission.hilfe;
  const lanterns = mission.spiel === 'laternen';
  const scene = sceneFor(world);
  const newGame = () => (lanterns ? new Trail(planTrail(mission, known)) : new Flight(planFlight(mission, known)));

  let phase = 'story'; // story -> gate -> play -> result
  let game = newGame();
  let rescue = null; // the item for which Tika shows the key although the help level would not
  let shownFor; // the item the keyboard help was last drawn for
  let resultAction = null;
  let resultReadyAt = 0;
  let raf = 0;
  let lastFrame = 0;
  const held = new Set();

  // What the camera sees
  let bend = 0; // how strongly the path curves right now
  let turn = { dir: 0, until: 0 }; // after a signpost
  let heading = 0; // total turning so far, moves the horizon sideways
  let tikaX = 0;
  let particles = [];
  let catches = []; // sparks on their way into Tika's lantern

  // --- screen -------------------------------------------------------------------------------------
  const meter = h('div', { class: 'meter__fill' });
  const canvas = h('canvas', { class: 'sky__canvas', 'aria-hidden': 'true' });
  const g = canvas.getContext('2d');
  const tikaEl = h('div', { class: 'sky__tika', html: tika() });
  const say = h('p', { class: 'sky__say' }, mission.text);
  const count = h('div', { class: 'sky__count', role: 'img' });
  const word = h('div', { class: 'sky__word', hidden: true, 'aria-hidden': 'true' });
  const panel = h('div', { class: 'sky__panel' });
  const sky = h('section', { class: 'sky' }, canvas, tikaEl, say, count, word, panel);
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
        h('small', null, `Welt ${mission.worldIndex + 1} · ${lanterns ? 'Laternenweg' : 'Funkenflug'}`),
        h('strong', null, mission.titel)),
      h('div', { class: 'meter', role: 'img', 'aria-label': 'Fortschritt' }, meter),
      soundButton),
    sky, warning, aid);
  root.append(view);

  kb.setKnown(known);
  const checkKeyboard = keyboardCheck(warning);

  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; // no curves, no sparkle showers
  const css = getComputedStyle(document.documentElement);
  const fingerColor = (ch) => css.getPropertyValue(`--f-${keyInfo(ch)?.finger}`).trim() || '#ffd95a';
  const glow = css.getPropertyValue('--glow').trim() || '#ffd95a';

  // --- help: the on-screen keyboard -------------------------------------------------------------
  function updateAids() {
    const item = phase === 'play' ? game.inReichweite : null;
    if (item !== shownFor && item?.kind === 'gabel') {
      say.textContent = `Ein Wegweiser! Tippe „${item.links}“ für links oder „${item.rechts}“ für rechts.`;
    }
    shownFor = item;
    const one = item && item.kind !== 'gabel' ? item : null;
    const show = one && (help === 1 || rescue === one);
    kb.setMode(help <= 2 ? 'full' : 'blank');
    kb.light(phase === 'gate' ? ['KeyF', 'KeyJ'] : show ? howTo(one.ch).codes : []);
  }

  /** Lantern path: the word that is being lit, so the child can read it as a whole. */
  let wordShown = '';
  function updateWord() {
    const items = game.items;
    const at = game.hell;
    word.hidden = phase !== 'play' || at >= items.length;
    if (word.hidden) return;
    let a = at;
    while (a > 0 && items[a - 1].ch !== ' ') a--;
    let b = at;
    while (b < items.length && items[b].ch !== ' ') b++;
    const key = `${a}:${at}`;
    if (key === wordShown) return;
    wordShown = key;
    word.replaceChildren(...items.slice(a, Math.min(items.length, b + 1)).map((item, i) =>
      h('span', { class: `ch${a + i < at ? ' ch--done' : a + i === at ? ' ch--cur' : ''}` }, item.ch === ' ' ? '␣' : item.ch)));
  }

  function updateHud() {
    if (lanterns) updateWord();
    const n = lanterns ? game.hell : game.gefangen;
    const all = lanterns ? game.items.length : game.funken;
    count.textContent = `${lanterns ? '☼' : '✦'} ${n}`;
    count.setAttribute('aria-label', lanterns ? `${n} Laternen leuchten` : `${n} Funken gefangen`);
    meter.style.width = `${Math.round(game.fortschritt * 100)}%`;
    tikaEl.style.setProperty('--light', String(Math.min(1, n / Math.max(1, all))));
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

  const horizon = () => H * 0.36;
  const scale = (z) => CAMERA / (CAMERA + Math.max(z, -CAMERA * 0.7));
  const sx = (x, z) => W / 2 + (x + bend * z * z * 0.0011 - tikaX * 0.25) * scale(z) * W * 0.29;
  const sy = (z, lift = 0) => horizon() + (H - horizon()) * (0.96 - lift * 0.42) * scale(z);

  function drawRoad(env) {
    // The path: bands fixed to the ground, so they rush towards the camera.
    const size = 4;
    const first = Math.floor(game.pos / size);
    const lit = lanterns ? game.licht : Infinity;
    for (let k = first + Math.ceil(VIEW / size) + 2; k >= first - 1; k--) {
      const zA = Math.max(k * size - game.pos, -CAMERA * 0.6);
      const zB = (k + 1) * size - game.pos;
      if (zB <= zA) continue;
      g.fillStyle = scene.road[k % 2 ? 0 : 1];
      g.beginPath();
      g.moveTo(sx(-ROAD, zA), sy(zA));
      g.lineTo(sx(ROAD, zA), sy(zA));
      g.lineTo(sx(ROAD, zB), sy(zB));
      g.lineTo(sx(-ROAD, zB), sy(zB));
      g.fill();
      if (k * size >= lit) {
        g.fillStyle = '#07051acc'; // not lit yet
        g.fill();
      }
    }

    // The things of the landscape along both edges.
    const start = Math.floor(game.pos / scene.step);
    for (let k = start + Math.ceil(VIEW / scene.step); k >= start; k--) {
      const z = k * scene.step - game.pos;
      if (z < -2) continue;
      for (const side of [-1, 1]) {
        scene.prop(env, sx(side * (ROAD + scene.offset), z), sy(z), H * scale(z), side, k * 2 + (side > 0 ? 1 : 0));
      }
    }
  }

  function drawRing(t) {
    const target = game.inReichweite;
    const inside = phase === 'play' && target && target.kind === 'funke' && game.distance(target) <= FLIGHT.ring;
    const x = sx(tikaX, FLIGHT.ring);
    const y = sy(FLIGHT.ring, 1);
    const r = 0.3 * H * scale(FLIGHT.ring) * (inside ? 1.06 + 0.04 * Math.sin(t * 14) : 1);
    g.strokeStyle = inside ? '#fff6c2' : glow;
    g.globalAlpha = inside ? 1 : 0.55;
    g.lineWidth = inside ? 5 : 3;
    g.shadowColor = glow;
    g.shadowBlur = inside ? 22 : 10;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.92, 0, 0, 7);
    g.stroke();
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }

  function drawLabel(text, x, y, size, color = '#2b1d4f') {
    g.font = `800 ${Math.round(size)}px ui-rounded, "Segoe UI", system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y + size * 0.06);
  }

  /** A character on a spark or lantern of radius r. */
  function drawChar(ch, x, y, r, mark, ink) {
    if (ch === ' ') drawLabel('␣', x, y - r * 0.15, r * 1.5, ink);
    else if (/[,.]/.test(ch)) drawLabel(ch, x, y - r * 0.45, r * 2, ink);
    else drawLabel(ch, x, y, r * (/[-!?]/.test(ch) ? 1.5 : 1.25), ink);
    if (ch !== ch.toLowerCase()) {
      // a capital: remind the child of the Shift key
      g.fillStyle = mark;
      g.beginPath();
      g.arc(x + r * 0.95, y - r * 0.95, r * 0.42, 0, 7);
      g.fill();
      drawLabel('⇧', x + r * 0.95, y - r * 0.95, r * 0.6);
    }
  }

  /** The item to type next is a big badge that is easy to read; all others are small lights. */
  const itemRadius = (item, z, target) =>
    item === target ? H * (0.085 + 0.075 * scale(z)) : Math.max(2.5, 0.115 * H * scale(z));

  function dashedRing(x, y, r, t) {
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.lineDashOffset = -t * 30;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
    g.setLineDash([]);
  }

  function drawSpark(item, t, target) {
    const z = game.distance(item);
    const near = z <= FLIGHT.reach;
    const x = sx(item.x, z);
    const y = sy(z, 1) + Math.sin(t * 3 + item.at) * 4 * scale(z);
    const r = itemRadius(item, z, target);
    const color = fingerColor(item.ch);

    // shadow on the path, so the eye can tell how far away the spark is
    g.fillStyle = '#0006';
    g.beginPath();
    g.ellipse(sx(item.x, z), sy(z), 0.09 * H * scale(z), 0.025 * H * scale(z), 0, 0, 7);
    g.fill();

    const halo = g.createRadialGradient(x, y, r * 0.2, x, y, r * 2.3);
    halo.addColorStop(0, color + (near ? 'cc' : '88'));
    halo.addColorStop(1, color + '00');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(x, y, r * 2.3, 0, 7);
    g.fill();

    g.fillStyle = near ? '#fffbe6' : color;
    g.globalAlpha = near ? 1 : 0.8;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.globalAlpha = 1;

    if (!near) return;
    g.strokeStyle = color;
    g.lineWidth = Math.max(2, r * 0.16);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
    if (item === target) dashedRing(x, y, r * 1.35, t);
    if (r >= 9) drawChar(item.ch, x, y, r, color);
  }

  function drawLantern(item, index, t, target) {
    const z = game.distance(item);
    const s = scale(z);
    const x = sx(item.x * 0.9, z);
    const foot = sy(z);
    const y = sy(z, 1.05);
    const r = itemRadius(item, z, target);
    const color = fingerColor(item.ch);
    const lit = item.status === 'hell';

    // the post it hangs on
    g.strokeStyle = '#0c0926';
    g.lineWidth = Math.max(1.5, 0.014 * H * s);
    g.beginPath();
    g.moveTo(x, foot);
    g.lineTo(x, y);
    g.stroke();

    if (lit) {
      // A lit lantern fades as it passes the camera, so it never covers the next one.
      g.globalAlpha = Math.max(0, Math.min(1, (z + 0.5) / 5));
      // light on the path and around the lantern
      g.fillStyle = color + '40';
      g.beginPath();
      g.ellipse(x, foot, 0.34 * H * s, 0.07 * H * s, 0, 0, 7);
      g.fill();
      const halo = g.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
      halo.addColorStop(0, color + 'dd');
      halo.addColorStop(1, color + '00');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(x, y, r * 2.6, 0, 7);
      g.fill();
      g.fillStyle = '#fffbe6';
      g.beginPath();
      g.arc(x, y, r * 0.8, 0, 7);
      g.fill();
      g.globalAlpha = 1;
      return;
    }

    const next = item === target;
    g.fillStyle = next ? '#fffbe6' : '#2a2552';
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = Math.max(1.5, r * 0.16);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
    if (next) dashedRing(x, y, r * 1.35, t);
    // The next few lanterns already show their character, so the child can read ahead.
    if (r >= 7 && index < game.hell + 5) drawChar(item.ch, x, y, r, color, next ? '#2b1d4f' : '#e9e4ff');
  }

  function drawSignpost(item) {
    const z = game.distance(item);
    const near = z <= FLIGHT.reach;
    const s = scale(z);
    const x = sx(0, z);
    const top = sy(z, 1.35);
    g.strokeStyle = '#8a6a4a';
    g.lineWidth = Math.max(2, 0.03 * H * s);
    g.beginPath();
    g.moveTo(x, sy(z));
    g.lineTo(x, top);
    g.stroke();

    const bh = near ? H * (0.1 + 0.07 * s) : 0.15 * H * s; // readable from the moment it comes into reach
    const bw = bh * 1.9;
    for (const [dir, ch] of [[-1, item.links], [1, item.rechts]]) {
      const chosen = item.richtung === dir;
      const cx = x + dir * (bw * 0.62);
      const cy = top + bh * 0.5;
      g.fillStyle = chosen ? glow : item.richtung ? '#6d5a48' : '#f3dfb8';
      g.beginPath();
      g.moveTo(cx - (bw / 2) * dir, cy - bh / 2);
      g.lineTo(cx + (bw / 2 - bh * 0.4) * dir, cy - bh / 2);
      g.lineTo(cx + (bw / 2) * dir, cy);
      g.lineTo(cx + (bw / 2 - bh * 0.4) * dir, cy + bh / 2);
      g.lineTo(cx - (bw / 2) * dir, cy + bh / 2);
      g.fill();
      if (near) drawLabel(ch, cx - dir * bh * 0.12, cy, bh * 0.78);
    }
  }

  function drawEffects(dt) {
    const tx = sx(tikaX, 0);
    const ty = sy(0, 1);
    catches = catches.filter((c) => (c.life -= dt * 3.2) > 0);
    for (const c of catches) {
      const k = 1 - c.life; // 0 … 1 on the way to Tika
      g.fillStyle = c.color;
      g.globalAlpha = 0.85;
      g.shadowColor = c.color;
      g.shadowBlur = 14;
      g.beginPath();
      g.arc(c.x + (tx - c.x) * k, c.y + (ty - c.y) * k, Math.max(2, c.r * 0.55 * (1 - k * 0.8)), 0, 7);
      g.fill();
      g.shadowBlur = 0;
      g.globalAlpha = 1;
    }
    particles = particles.filter((p) => (p.life -= dt * 1.6) > 0);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      g.globalAlpha = Math.min(1, p.life * 1.5);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function draw(t, dt) {
    if (!W) resize();
    const env = { g, W, H, hz: horizon(), t, heading, pos: game.pos, farbe: world.farbe, calm };
    g.clearRect(0, 0, W, H);
    scene.backdrop(env);
    drawRoad(env);

    const target = phase === 'play' ? game.inReichweite : null;
    // far things first, so that near ones cover them
    for (let i = game.items.length - 1; i >= 0; i--) {
      const item = game.items[i];
      const z = game.distance(item);
      if (z > VIEW || z < -CAMERA * 0.5 || item === target) continue;
      if (item.kind === 'gabel') drawSignpost(item);
      else if (item.kind === 'laterne') drawLantern(item, i, t, target);
      else if (item.status === 'offen') drawSpark(item, t, target);
    }
    if (!lanterns) drawRing(t);
    if (target?.kind === 'funke') drawSpark(target, t, target);
    else if (target?.kind === 'laterne') drawLantern(target, game.hell, t, target);
    else if (target) drawSignpost(target);
    drawEffects(dt);
    scene.overlay?.(env);

    const size = Math.min(H * 0.34, W * 0.16);
    const lean = Math.max(-14, Math.min(14, ((target?.x ?? 0) - tikaX) * 30));
    tikaEl.style.width = `${size}px`;
    tikaEl.style.transform = `translate(${sx(tikaX, 0) - size / 2}px, ${sy(0, 1) - size * 0.55}px) rotate(${lean}deg)`;
  }

  // --- the flight --------------------------------------------------------------------------------
  function step(dt) {
    if (lanterns) {
      const waited = game.wartet;
      game.advance(dt);
      if (game.wartet && !waited && !rescue) say.textContent = 'Hier ist es noch dunkel. Tippe den Buchstaben auf der nächsten Laterne – ich warte auf dich.';
    } else {
      for (const event of game.advance(dt)) {
        if (event.item.kind !== 'funke') continue;
        if (rescue === event.item) rescue = null;
        say.textContent = 'Der ist vorbeigeflogen. Macht nichts – wir fliegen ein bisschen langsamer.';
      }
    }

    const target = game.inReichweite;
    // Tika flies towards a spark, but beside a lantern, so that she does not cover its character.
    const goal = !target || target.kind === 'gabel' ? 0 : lanterns ? target.x * 0.9 - Math.sign(target.x || 1) * 0.42 : target.x;
    tikaX += (goal - tikaX) * Math.min(1, dt * 4);

    const wander = Math.sin(game.pos * 0.035) * 0.5;
    const wanted = calm ? 0 : game.pos < turn.until ? turn.dir * 2.2 : wander;
    bend += (wanted - bend) * Math.min(1, dt * 1.4);
    heading += bend * dt * 0.5;

    if (target !== shownFor) updateAids();
    updateHud();
    if (game.done) finish();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (phase === 'play') step(dt);
    if (view.isConnected) draw(now / 1000, dt);
  }

  function burst(x, y, color, n) {
    if (calm) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 160;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 1.5 + Math.random() * 2.5, life: 1, color });
    }
  }

  function pop(text) {
    const el = h('span', { class: 'sky__pop', style: `left:${sx(tikaX, 0)}px;top:${sy(0, 1) - H * 0.24}px` }, text);
    sky.append(el);
    setTimeout(() => el.remove(), 900);
  }

  // --- phases -------------------------------------------------------------------------------------
  async function runStory() {
    const key = lanterns ? 'laternen' : 'flug';
    if (!state.seen[key]) {
      await showDialog(root, personalize(lanterns ? LANTERN_INTRO : FLIGHT_INTRO, state.name), cast());
      state.seen[key] = true;
      ctx.save();
    }
    if (view.isConnected) openGate();
  }

  function openGate() {
    phase = 'gate';
    game = newGame();
    rescue = null;
    bend = heading = tikaX = 0;
    turn = { dir: 0, until: 0 };
    particles = [];
    catches = [];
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
    lastFrame = performance.now();
    wordShown = '';
    updateAids();
    updateHud();
  }

  function finish() {
    phase = 'result';
    const quote = game.quote;
    const earned = flightStars(quote);
    recordResult(state, mission.id, { stars: earned, acc: quote, cpm: 0 }, game.keyStats);
    ctx.save();
    kb.light([]);
    sfx.win();

    const texts = lanterns
      ? [
          ['Angekommen!', 'Der Weg ist hell. Tippe beim nächsten Mal noch ruhiger – dann geht jede Laterne beim ersten Versuch an.'],
          ['Der Weg leuchtet!', 'Fast jede Laterne ging beim ersten Versuch an. Stark!'],
          ['Alles leuchtet!', 'Der ganze Weg ist hell – und fast ohne einen einzigen Fehler!'],
        ]
      : [
          ['Gelandet!', 'Ein paar Funken sind entwischt. Das macht nichts – beim nächsten Flug kennen deine Finger den Weg schon besser.'],
          ['Schön geflogen!', 'Das waren viele Funken. Bleib ganz ruhig, dann fängst du noch mehr.'],
          ['Funkelnd!', 'Fast alle Funken gefangen. So hell habe ich noch nie geleuchtet!'],
        ];
    const [headline, message] = texts[earned - 1];
    const stats = lanterns
      ? [[String(game.hell), 'Laternen angezündet'], [String(game.gleit), 'davon im Gleitflug']]
      : [[`${game.gefangen} von ${game.funken}`, 'Funken gefangen'], [String(game.glanz), 'davon genau im Ring']];
    const worst = worstKey(game.keyStats);
    const primary = onward(ctx, mission);
    resultAction = primary.run;
    resultReadyAt = performance.now() + 700;

    say.textContent = message;
    word.hidden = true;
    aid.hidden = true;
    sky.classList.add('sky--result');
    panel.hidden = false;
    panel.replaceChildren(resultPanel({
      headline,
      earned,
      stats,
      tip: worst ? `Merke dir: ${hintFor(worst)}` : null,
      primary,
      again: openGate,
      worldId: world.id,
    }));
    resize();
  }

  // --- keyboard input -------------------------------------------------------------------------------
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
    e.preventDefault(); // Space must not scroll the page
    if (e.repeat) return;
    checkKeyboard(e);

    const result = game.press(e.key);
    if (result.type === 'leer') return;
    kb.press(e.code, result.type !== 'falsch');
    const item = result.item;

    if (result.type === 'falsch') {
      sfx.miss();
      sky.classList.remove('lane--shake');
      void sky.offsetWidth;
      sky.classList.add('lane--shake');
      if (item.kind === 'gabel') {
        say.textContent = `Am Wegweiser: Tippe „${item.links}“ für links oder „${item.rechts}“ für rechts.`;
      } else {
        rescue = item;
        say.textContent = hintFor(item.ch);
      }
      updateAids();
      return;
    }

    if (result.type === 'abgebogen') {
      sfx.word();
      turn = { dir: result.richtung, until: game.pos + 30 };
      say.textContent = result.richtung < 0 ? 'Nach links! Gute Wahl.' : 'Nach rechts! Gute Wahl.';
      updateAids();
      return;
    }

    // a spark was caught or a lantern lit
    const z = game.distance(item);
    const color = fingerColor(item.ch);
    if (rescue === item) {
      rescue = null;
      say.textContent = 'Genau so!';
    } else if (result.weiter) {
      say.textContent = 'Es wird hell – weiter geht’s!';
    }

    if (result.type === 'hell') {
      const wordDone = item.ch === ' ' || game.hell === game.items.length;
      if (wordDone) sfx.word();
      else sfx.ok();
      burst(sx(item.x * 0.9, z), sy(z, 1.05), color, wordDone ? 12 : 6);
    } else {
      catches.push({ x: sx(item.x, z), y: sy(z, 1), r: itemRadius(item, z, item), color, life: 1 });
      if (result.glanz) {
        sfx.word();
        burst(sx(tikaX, 0), sy(0, 1), glow, 16);
        pop('Im Ring!');
      } else {
        sfx.ok();
        burst(sx(item.x, z), sy(z, 1), color, 6);
      }
    }
    updateAids();
    updateHud();
  }

  const onKeyUp = (e) => held.delete(e.code);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', resize);
  ctx.debug = {
    get phase() { return phase; },
    get flight() { return game; },
    /** Moves the flight on by hand (tests and screenshots, see src/dev.js). */
    tick(dt) {
      if (phase === 'play') step(dt);
      if (view.isConnected) draw(performance.now() / 1000, dt);
    },
  };
  raf = requestAnimationFrame(frame);
  runStory();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', resize);
    ctx.debug = null;
  };
}
