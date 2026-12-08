// Developer helpers, loaded only with ?dev=… in the address. Nothing here is saved.
//
//   ?dev=1                  empty save that is never written to the browser
//   ?dev=1&bis=w3m2         … with every mission before w3m2 already solved
//   ?dev=1&auto=40          on a mission: start it and type 40 characters correctly
//   ?dev=1&auto=alle        … type the whole mission
//   ?dev=1&auto=12&fehler=3 … with 3 wrong keys in between
//   ?dev=1&auto=12&falsch=2 … then press a wrong key twice and stop (shows Tika's rescue hint)
//
// On a flight (Funkenflug, Laternenweg) `auto` counts caught sparks or lit lanterns, and the
// flight is moved on by hand.
//   ?dev=1&auto=alle&halt=wegweiser   … stop in front of the first signpost
//
// Example: http://localhost:8000/?dev=1&bis=w2m4&auto=20#/mission/w2m4

import { allMissions } from './content/de/curriculum.js';
import { howTo } from './content/de/layout.js';
import { emptyState } from './engine/progress.js';

const press = (key, code) => window.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true }));
const release = (code) => window.dispatchEvent(new KeyboardEvent('keyup', { key: '', code, bubbles: true }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function setup(params, ctx) {
  ctx.state = emptyState();
  ctx.state.sound = false;
  ctx.save = () => {};

  const until = params.get('bis');
  if (until) {
    ctx.state.name = 'Mika';
    ctx.state.seen.intro = true;
    for (const mission of allMissions()) {
      if (mission.id === until) break;
      ctx.state.missions[mission.id] = { stars: 2 + (mission.index % 2), acc: 0.95, cpm: 60, plays: 1 };
      ctx.state.seen[mission.world.id] = true;
      ctx.state.seen[mission.id] = true;
    }
    const target = allMissions().find((x) => x.id === until);
    if (target) ctx.state.seen[target.world.id] = true;
    ctx.state.seen.flug = true;
    ctx.state.seen.laternen = true;
    ctx.state.seen.sterne = true;
  }

  const auto = params.get('auto');
  if (auto) {
    autoType(ctx, auto === 'alle' ? Infinity : Number(auto), Number(params.get('fehler') || 0), Number(params.get('falsch') || 0), params.get('halt') === 'wegweiser');
  }
}

async function autoType(ctx, count, mistakes, wrongAtEnd, stopAtSignpost) {
  await wait(200);
  // Click through any story dialog, then hold F and J to open the gate.
  for (let i = 0; i < 20 && ctx.debug?.phase === 'story'; i++) {
    press('Enter', 'Enter');
    await wait(50);
  }
  press('f', 'KeyF');
  press('j', 'KeyJ');
  release('KeyF');
  release('KeyJ');
  await wait(50);
  if (ctx.debug?.flight) return autoFly(ctx, count, mistakes, wrongAtEnd, stopAtSignpost);

  for (let typed = 0; typed < count; typed++) {
    const session = ctx.debug?.session;
    if (!session || session.done || ctx.debug.phase !== 'play') break;
    const ch = session.expected;
    if (mistakes > 0 && typed % 4 === 3) {
      mistakes--;
      const wrong = ch === 'x' ? 'q' : 'x';
      press(wrong, howTo(wrong).codes[0]);
      await wait(20);
      if (ctx.debug?.session?.expected === ch && mistakes % 2 === 0) {
        press(wrong, howTo(wrong).codes[0]);
        await wait(20);
      }
    }
    press(ch, howTo(ch).codes[0] || '');
    await wait(20);
  }
  for (let i = 0; i < wrongAtEnd && ctx.debug?.phase === 'play'; i++) {
    const wrong = ctx.debug.session.expected === 'x' ? 'q' : 'x';
    press(wrong, howTo(wrong).codes[0]);
    await wait(20);
  }
}

/** Flies a Funkenflug: moves time on in small steps and types what comes into reach. */
async function autoFly(ctx, count, mistakes, wrongAtEnd, stopAtSignpost) {
  const wrongFor = (ch) => (ch === 'x' ? 'q' : 'x');
  const key = (ch) => press(ch, howTo(ch).codes[0] || '');
  let caught = 0;
  for (let guard = 0; guard < 20000 && ctx.debug?.phase === 'play'; guard++) {
    const flight = ctx.debug.flight;
    const item = flight.inReichweite;
    // every other spark is caught late, inside the ring
    const ready = item && (item.kind === 'gabel' || caught % 2 === 0 || flight.distance(item) <= 5);
    if (!ready) {
      if (caught >= count && item && flight.distance(item) <= 16) break; // stop with a spark in view
      ctx.debug.tick(0.05);
      if (guard % 40 === 0) await wait(0);
      continue;
    }
    if (caught >= count) break;
    if (item.kind === 'gabel') {
      if (stopAtSignpost) {
        while (flight.distance(item) > 14) ctx.debug.tick(0.05);
        break;
      }
      key(caught % 4 < 2 ? item.links : item.rechts);
      continue;
    }
    if (mistakes > 0 && caught % 3 === 2) {
      mistakes--;
      key(wrongFor(item.ch));
    }
    key(item.ch);
    caught++;
  }
  for (let i = 0; i < wrongAtEnd && ctx.debug?.phase === 'play'; i++) {
    const item = ctx.debug.flight.inReichweite;
    if (item?.kind === 'funke') key(wrongFor(item.ch));
  }
  ctx.debug?.tick(0);
}
