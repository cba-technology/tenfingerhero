// Story moments: a figure speaks, the child reads and moves on with Enter, Space or a click.

import { h } from './dom.js';
import { tika, wirrling } from './figures.js';

/** The speakers of a dialog: Tika, and the world's boss if there is one. */
export function cast(boss, friendly = false) {
  const speakers = { tika: { name: 'Tika', svg: tika() } };
  if (boss) speakers.boss = { name: boss.name, svg: wirrling(boss, friendly) };
  return speakers;
}

/** Puts the hero's name into story lines ("Bist du bereit{name}?"). */
export function personalize(lines, name) {
  return lines.map((l) => ({ ...l, text: l.text.replace('{name}', name ? `, ${name}` : '') }));
}

/**
 * @param {HTMLElement} root  where the dialog is shown
 * @param {{wer: string, text: string}[]} lines
 * @param {Record<string, {name: string, svg: string}>} cast  figure for every `wer`
 * @returns {Promise<void>} resolves when the last line has been read
 */
export function showDialog(root, lines, cast) {
  if (!lines.length) return Promise.resolve();
  return new Promise((resolve) => {
    let i = 0;
    const figure = h('div', { class: 'dialog__figure' });
    const who = h('div', { class: 'dialog__who' });
    const text = h('p', { class: 'dialog__text' });
    const button = h('button', { class: 'btn', type: 'button', onclick: next });
    const dots = h('div', { class: 'dialog__dots' });
    const overlay = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'dialog__box' }, figure, h('div', { class: 'dialog__body' }, who, text, h('div', { class: 'dialog__foot' }, dots, button))));

    function show() {
      const line = lines[i];
      const speaker = cast[line.wer] || cast.tika;
      figure.innerHTML = speaker.svg;
      who.textContent = speaker.name;
      text.textContent = line.text;
      button.textContent = i === lines.length - 1 ? 'Los geht’s!' : 'Weiter';
      dots.replaceChildren(...lines.map((_, n) => h('i', { class: n === i ? 'on' : '' })));
    }

    function next() {
      button.blur(); // otherwise Space or Enter would also "click" the focused button
      i++;
      if (i < lines.length) return show();
      window.removeEventListener('keydown', onKey, true);
      overlay.remove();
      resolve();
    }

    function onKey(e) {
      if (!overlay.isConnected) return window.removeEventListener('keydown', onKey, true);
      // While the story is on screen, key presses must not reach the typing exercise behind it.
      e.stopImmediatePropagation();
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) next();
      }
    }

    window.addEventListener('keydown', onKey, true);
    root.append(overlay);
    show();
  });
}
