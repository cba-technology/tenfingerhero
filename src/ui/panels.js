// Pieces shared by the typing missions and the flights: the start gate, the result, the keyboard check.

import { h, stars } from './dom.js';
import { nextMission } from '../content/de/curriculum.js';
import { LAYOUT_PROBE } from '../content/de/layout.js';

/** "Fingers on F and J" – every mission and every flight starts from the home position. */
export function gatePanel({ cloak, onClick }) {
  return h('div', { class: 'gate' },
    h('p', { class: 'gate__text' }, 'Finger auf die Grundstellung! Halte ', h('kbd', null, 'F'), ' und ', h('kbd', null, 'J'), ' gleichzeitig gedrückt.'),
    cloak ? h('p', { class: 'gate__cloak' }, 'Tarnumhang bereit? Lege das Tuch über deine Hände.') : null,
    h('button', { class: 'link', type: 'button', onclick: onClick }, 'oder hier klicken'));
}

/** Where the big button leads after a mission that earned a star. */
export function onward(ctx, mission) {
  const next = nextMission(mission.id);
  if (!next) return { label: 'Zur Karte', run: () => ctx.go('#/karte') };
  if (next.world !== mission.world) return { label: 'Zur nächsten Welt', run: () => ctx.go(`#/karte/${next.world.id}`) };
  const label = next.art !== 'flug' ? 'Nächste Mission' : { laternen: 'Zum Laternenweg', sterne: 'Zum Sternbild' }[next.spiel] || 'Zum Funkenflug';
  return { label, run: () => ctx.go(`#/mission/${next.id}`) };
}

/**
 * @param {object} o
 * @param {string} o.headline
 * @param {number} o.earned  stars
 * @param {[string, string][]} o.stats  [value, label]
 * @param {string} [o.tip]
 * @param {{label: string, run: () => void}} o.primary  the big button (also triggered by Enter)
 * @param {(() => void)|null} o.again  shown as a second button when the primary one leads on
 * @param {string} o.worldId
 */
export function resultPanel({ headline, earned, stats, tip, primary, again, worldId }) {
  return h('div', { class: 'result' },
    h('h2', { class: 'result__headline' }, headline),
    stars(earned, 'stars--big'),
    h('div', { class: 'result__stats' },
      stats.map(([value, label]) => h('div', { class: 'stat' }, h('b', null, value), h('span', null, label)))),
    tip ? h('p', { class: 'result__tip' }, tip) : null,
    h('div', { class: 'result__buttons' },
      h('button', { class: 'btn btn--big', type: 'button', onclick: primary.run }, primary.label),
      again ? h('button', { class: 'btn btn--ghost', type: 'button', onclick: again }, 'Nochmal') : null,
      h('a', { class: 'btn btn--ghost', href: `#/karte/${worldId}` }, 'Zur Karte')),
    h('p', { class: 'result__enter' }, 'Weiter mit der Eingabetaste ↵'));
}

/** The character with the most mistakes in a run, or null. `keyStats`: char -> { r, f }. */
export function worstKey(keyStats) {
  const worst = Object.entries(keyStats)
    .filter(([ch, s]) => s.f > 0 && ch !== ' ')
    .sort((a, b) => b[1].f - a[1].f)[0];
  return worst ? worst[0] : null;
}

/** Warns about Caps Lock and about a keyboard that is not set to German. Call it with every key event. */
export function keyboardCheck(warning) {
  let wrongLayout = false;
  return (e) => {
    const expected = LAYOUT_PROBE[e.code];
    if (expected && e.key.toLowerCase() !== expected) wrongLayout = true;
    const capsOn = Boolean(e.getModifierState?.('CapsLock'));
    warning.textContent = wrongLayout
      ? 'Deine Tastatur ist nicht auf Deutsch eingestellt. Bitte hole einen Erwachsenen zu Hilfe.'
      : capsOn
        ? 'Die Feststelltaste ⇪ ist an. Drücke sie einmal, damit die Buchstaben wieder klein sind.'
        : '';
    warning.hidden = !(wrongLayout || capsOn);
  };
}
