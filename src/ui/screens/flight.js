// The in-between world: a flight through the night. Sparks come towards Tika, each with a
// character – typing it catches the spark. The logic lives in src/engine/flight.js; this file
// draws the world (a simple perspective on a 2D canvas) and handles the keys.

import { h } from '../dom.js';
import { tika } from '../figures.js';
import { createKeyboard } from '../keyboard.js';
import { showDialog, cast, personalize } from '../dialog.js';
import { sfx } from '../sound.js';
import { gatePanel, keyboardCheck, onward, resultPanel, worstKey } from '../panels.js';
import { FLIGHT_INTRO, HELP, knownKeys } from '../../content/de/curriculum.js';
import { hintFor, howTo, keyInfo } from '../../content/de/layout.js';
import { FLIGHT, Flight, flightStars, planFlight } from '../../engine/flight.js';
import { recordResult } from '../../engine/progress.js';

const ROAD = 1.3; // half width of the path, in the same units as a spark's `x` (-1 … 1)
const CAMERA = 7; // smaller: stronger perspective

// Fixed "random" numbers for the sky, so it looks the same on every frame.
const STARS = Array.from({ length: 70 }, (_, i) => ({
  a: (i * 0.6180339887) % 1,
  y: (i * 0.7548776662) % 1,
  r: 0.6 + ((i * 0.3819660113) % 1) * 1.3,
}));

export function flightScreen(root, ctx, mission) {
  const { state } = ctx;
  const world = mission.world;
  const known = knownKeys(mission.id);
  const help = mission.hilfe;

  let phase = 'story'; // story -> gate -> play -> result
  let flight = new Flight(planFlight(mission, known));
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
  let heading = 0; // total turning so far, moves the sky sideways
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
  const panel = h('div', { class: 'sky__panel' });
  const sky = h('section', { class: 'sky' }, canvas, tikaEl, say, count, panel);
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
        h('small', null, `Welt ${mission.worldIndex + 1} · Funkenflug`),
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
    const item = phase === 'play' ? flight.inReichweite : null;
    if (item !== shownFor && item?.kind === 'gabel') {
      say.textContent = `Ein Wegweiser! Tippe „${item.links}“ für links oder „${item.rechts}“ für rechts.`;
    }
    shownFor = item;
    const spark = item && item.kind === 'funke' ? item : null;
    const show = spark && (help === 1 || rescue === spark);
    kb.setMode(help <= 2 ? 'full' : 'blank');
    kb.light(phase === 'gate' ? ['KeyF', 'KeyJ'] : show ? howTo(spark.ch).codes : []);
  }

  function updateHud() {
    count.textContent = `✦ ${flight.gefangen}`;
    count.setAttribute('aria-label', `${flight.gefangen} Funken gefangen`);
    meter.style.width = `${Math.round(flight.fortschritt * 100)}%`;
    tikaEl.style.setProperty('--light', String(Math.min(1, flight.gefangen / Math.max(1, flight.funken))));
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
  const wrap01 = (v) => ((v % 1) + 1) % 1;

  function drawSky(t) {
    const hz = horizon();
    const sky1 = g.createLinearGradient(0, 0, 0, hz);
    sky1.addColorStop(0, '#0f0b2e');
    sky1.addColorStop(1, '#2b2168');
    g.fillStyle = sky1;
    g.fillRect(0, 0, W, hz + 1);

    for (const [i, s] of STARS.entries()) {
      const x = wrap01(s.a - heading * 0.06) * W;
      g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.7 + i);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x, s.y * hz * 0.92, s.r, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;

    // Light of the world on the horizon – that is where the flight is heading.
    const gx = W / 2 + bend * W * 0.12;
    const light = g.createRadialGradient(gx, hz, 0, gx, hz, W * 0.5);
    light.addColorStop(0, world.farbe + 'aa');
    light.addColorStop(1, world.farbe + '00');
    g.fillStyle = light;
    g.fillRect(0, 0, W, hz + 1);

    // Two rows of hills that drift sideways when the path turns.
    for (const [k, color] of [[0.35, '#231a5c'], [0.7, '#1a1347']]) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, hz + 1);
      for (let x = 0; x <= W; x += 12) {
        const u = x / W + heading * (0.1 + k * 0.12) + k * 3;
        const hill = Math.sin(u * 6.3) * 0.5 + Math.sin(u * 14.9 + 1) * 0.3 + Math.sin(u * 31 + 2) * 0.12;
        g.lineTo(x, hz - (0.08 + 0.07 * (1 - k)) * H - hill * H * 0.045);
      }
      g.lineTo(W, hz + 1);
      g.fill();
    }
  }

  function drawGround() {
    const hz = horizon();
    const ground = g.createLinearGradient(0, hz, 0, H);
    ground.addColorStop(0, '#120e33');
    ground.addColorStop(1, '#1d1650');
    g.fillStyle = ground;
    g.fillRect(0, hz, W, H - hz);

    // The path: bands fixed to the ground, so they rush towards the camera.
    const band = 4;
    const first = Math.floor(flight.pos / band);
    for (let k = first + Math.ceil(FLIGHT.view / band) + 2; k >= first - 1; k--) {
      const zA = Math.max(k * band - flight.pos, -CAMERA * 0.6);
      const zB = (k + 1) * band - flight.pos;
      if (zB <= zA) continue;
      g.fillStyle = k % 2 ? '#3a2f86' : '#33297a';
      g.beginPath();
      g.moveTo(sx(-ROAD, zA), sy(zA));
      g.lineTo(sx(ROAD, zA), sy(zA));
      g.lineTo(sx(ROAD, zB), sy(zB));
      g.lineTo(sx(-ROAD, zB), sy(zB));
      g.fill();
    }

    // Little lanterns along both edges.
    const step = 6.5;
    const start = Math.floor(flight.pos / step);
    for (let k = start + Math.ceil(FLIGHT.view / step); k >= start; k--) {
      const z = k * step - flight.pos;
      if (z < -2) continue;
      for (const side of [-1, 1]) {
        const x = sx(side * (ROAD + 0.22), z);
        const top = sy(z, 0.34);
        const r = Math.max(1.2, 0.03 * H * scale(z));
        g.strokeStyle = '#0c0926';
        g.lineWidth = Math.max(1, r * 0.5);
        g.beginPath();
        g.moveTo(x, sy(z));
        g.lineTo(x, top);
        g.stroke();
        g.fillStyle = world.farbe;
        g.shadowColor = world.farbe;
        g.shadowBlur = r * 3;
        g.beginPath();
        g.arc(x, top, r, 0, 7);
        g.fill();
        g.shadowBlur = 0;
      }
    }
  }

  function drawRing(t) {
    const target = flight.inReichweite;
    const inside = phase === 'play' && target && target.kind === 'funke' && flight.distance(target) <= FLIGHT.ring;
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

  /** The spark to catch next is a big badge that is easy to read; all others are small lights. */
  const sparkRadius = (item, z, target) =>
    item === target ? H * (0.085 + 0.075 * scale(z)) : Math.max(2.5, 0.115 * H * scale(z));

  function drawSpark(item, t, target) {
    const z = flight.distance(item);
    const near = z <= FLIGHT.reach;
    const x = sx(item.x, z);
    const y = sy(z, 1) + Math.sin(t * 3 + item.at) * 4 * scale(z);
    const r = sparkRadius(item, z, target);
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
    if (item === target) {
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.setLineDash([6, 6]);
      g.lineDashOffset = -t * 30;
      g.beginPath();
      g.arc(x, y, r * 1.35, 0, 7);
      g.stroke();
      g.setLineDash([]);
    }
    if (r < 9) return;
    if (/[,.]/.test(item.ch)) drawLabel(item.ch, x, y - r * 0.45, r * 2);
    else drawLabel(item.ch, x, y, r * (/[-!?]/.test(item.ch) ? 1.5 : 1.25));
    if (item.ch !== item.ch.toLowerCase()) {
      // a capital: remind the child of the Shift key
      g.fillStyle = color;
      g.beginPath();
      g.arc(x + r * 0.95, y - r * 0.95, r * 0.42, 0, 7);
      g.fill();
      drawLabel('⇧', x + r * 0.95, y - r * 0.95, r * 0.6);
    }
  }

  function drawSignpost(item) {
    const z = flight.distance(item);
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
    g.clearRect(0, 0, W, H);
    drawSky(t);
    drawGround();
    const target = phase === 'play' ? flight.inReichweite : null;
    // far things first, so that near ones cover them
    for (let i = flight.items.length - 1; i >= 0; i--) {
      const item = flight.items[i];
      const z = flight.distance(item);
      if (z > FLIGHT.view || z < -CAMERA * 0.5) continue;
      if (item.kind === 'gabel') drawSignpost(item);
      else if (item.status === 'offen' && item !== target) drawSpark(item, t, target);
    }
    drawRing(t);
    if (target?.kind === 'funke') drawSpark(target, t, target);
    drawEffects(dt);

    const size = Math.min(H * 0.34, W * 0.16);
    const lean = Math.max(-14, Math.min(14, ((target?.x ?? 0) - tikaX) * 30));
    tikaEl.style.width = `${size}px`;
    tikaEl.style.transform = `translate(${sx(tikaX, 0) - size / 2}px, ${sy(0, 1) - size * 0.55}px) rotate(${lean}deg)`;
  }

  // --- the flight --------------------------------------------------------------------------------
  function step(dt) {
    for (const event of flight.advance(dt)) {
      if (event.item.kind !== 'funke') continue;
      if (rescue === event.item) rescue = null;
      say.textContent = 'Der ist vorbeigeflogen. Macht nichts – wir fliegen ein bisschen langsamer.';
    }

    const target = flight.inReichweite;
    const goal = target && target.kind === 'funke' ? target.x : 0;
    tikaX += (goal - tikaX) * Math.min(1, dt * 4);

    const wander = Math.sin(flight.pos * 0.035) * 0.5;
    const wanted = calm ? 0 : flight.pos < turn.until ? turn.dir * 2.2 : wander;
    bend += (wanted - bend) * Math.min(1, dt * 1.4);
    heading += bend * dt * 0.5;

    if (target !== shownFor) updateAids();
    updateHud();
    if (flight.done) finish();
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
    if (!state.seen.flug) {
      await showDialog(root, personalize(FLIGHT_INTRO, state.name), cast());
      state.seen.flug = true;
      ctx.save();
    }
    if (view.isConnected) openGate();
  }

  function openGate() {
    phase = 'gate';
    flight = new Flight(planFlight(mission, known));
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
    updateAids();
  }

  function finish() {
    phase = 'result';
    const quote = flight.quote;
    const earned = flightStars(quote);
    recordResult(state, mission.id, { stars: earned, acc: quote, cpm: 0 }, flight.keyStats);
    ctx.save();
    kb.light([]);
    sfx.win();

    const [headline, message] = earned === 3
      ? ['Funkelnd!', 'Fast alle Funken gefangen. So hell habe ich noch nie geleuchtet!']
      : earned === 2
        ? ['Schön geflogen!', 'Das waren viele Funken. Bleib ganz ruhig, dann fängst du noch mehr.']
        : ['Gelandet!', 'Ein paar Funken sind entwischt. Das macht nichts – beim nächsten Flug kennen deine Finger den Weg schon besser.'];
    const worst = worstKey(flight.keyStats);
    const primary = onward(ctx, mission);
    resultAction = primary.run;
    resultReadyAt = performance.now() + 700;

    say.textContent = message;
    aid.hidden = true;
    sky.classList.add('sky--result');
    panel.hidden = false;
    panel.replaceChildren(resultPanel({
      headline,
      earned,
      stats: [[`${flight.gefangen} von ${flight.funken}`, 'Funken gefangen'], [String(flight.glanz), 'davon genau im Ring']],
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
    e.preventDefault();
    if (e.repeat) return;
    checkKeyboard(e);

    const result = flight.press(e.key);
    if (result.type === 'leer') return;
    kb.press(e.code, result.type !== 'falsch');

    if (result.type === 'falsch') {
      sfx.miss();
      sky.classList.remove('lane--shake');
      void sky.offsetWidth;
      sky.classList.add('lane--shake');
      if (result.item.kind === 'gabel') {
        say.textContent = `Am Wegweiser: Tippe „${result.item.links}“ für links oder „${result.item.rechts}“ für rechts.`;
      } else {
        rescue = result.item;
        say.textContent = hintFor(result.item.ch);
      }
      updateAids();
      return;
    }

    if (result.type === 'abgebogen') {
      sfx.word();
      turn = { dir: result.richtung, until: flight.pos + 30 };
      say.textContent = result.richtung < 0 ? 'Nach links! Gute Wahl.' : 'Nach rechts! Gute Wahl.';
      updateAids();
      return;
    }

    // a spark was caught
    const item = result.item;
    const z = flight.distance(item);
    const color = fingerColor(item.ch);
    catches.push({ x: sx(item.x, z), y: sy(z, 1), r: sparkRadius(item, z, item), color, life: 1 });
    if (rescue === item) {
      rescue = null;
      say.textContent = 'Genau so!';
    }
    if (result.glanz) {
      sfx.word();
      burst(sx(tikaX, 0), sy(0, 1), glow, 16);
      pop('Im Ring!');
    } else {
      sfx.ok();
      burst(sx(item.x, z), sy(z, 1), color, 6);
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
    get flight() { return flight; },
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
