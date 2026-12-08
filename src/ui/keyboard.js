// The on-screen keyboard and the two hands that show which finger is next.

import { ROWS } from '../content/de/layout.js';
import { h } from './dom.js';

/**
 * Modes (set by the mission's help level):
 *   'full'    labelled keys
 *   'blank'   keys without labels – only the finger colours and the F/J bumps remain
 *   'hidden'  no keyboard at all
 */
export function createKeyboard() {
  const el = h('div', { class: 'kb', 'data-mode': 'full', 'aria-hidden': 'true' });
  const byCode = new Map();
  const keys = [];

  for (const row of ROWS) {
    const rowEl = h('div', { class: 'kb__row' });
    for (const key of row) {
      const label = key.label ?? (/^[a-zäöü]$/.test(key.char) ? key.char.toUpperCase() : key.char);
      const cls = ['key'];
      if (!key.finger) cls.push('key--gap');
      if (key.label !== undefined) cls.push('key--special');
      if (key.code === 'KeyF' || key.code === 'KeyJ') cls.push('key--bump');
      const keyEl = h('div', { class: cls.join(' '), style: `--w:${key.w}`, 'data-finger': key.finger }, h('span', null, label));
      byCode.set(key.code, keyEl);
      keys.push({ key, el: keyEl });
      rowEl.append(keyEl);
    }
    el.append(rowEl);
  }

  const cover = h('div', { class: 'kb__cover' }, 'Die Tastatur trägt ihre Tarnkappe. Schau nur auf die Wörter!');
  const wrap = h('div', { class: 'kbwrap' }, el, cover);

  return {
    el: wrap,
    /** Colours the keys the child already knows; the rest stays dark. */
    setKnown(known) {
      for (const { key, el: keyEl } of keys) {
        const isKnown =
          known.has(key.char) && key.char !== '' ||
          (key.code === 'ShiftRight' && known.has('SHIFT_R')) ||
          (key.code === 'ShiftLeft' && known.has('SHIFT_L')) ||
          (key.shift && key.shift !== key.char.toUpperCase() && known.has(key.shift));
        keyEl.classList.toggle('key--known', Boolean(isKnown));
      }
    },
    setMode(mode) {
      el.dataset.mode = mode;
      wrap.dataset.mode = mode;
    },
    /** Lights up the keys to press next (empty list: nothing is lit). */
    light(codes) {
      for (const { el: keyEl } of keys) keyEl.classList.remove('key--lit');
      for (const code of codes) byCode.get(code)?.classList.add('key--lit');
    },
    /** Short flash on the key that was physically pressed. */
    press(code, ok) {
      const keyEl = byCode.get(code);
      if (!keyEl) return;
      const cls = ok ? 'key--hit' : 'key--miss';
      keyEl.classList.remove('key--hit', 'key--miss');
      void keyEl.offsetWidth; // restart the animation
      keyEl.classList.add(cls);
    },
  };
}

// Finger shapes of the left hand as [x, y, width, height]; the right hand is the mirror image.
const LEFT_HAND = { L5: [6, 40, 20, 52], L4: [31, 22, 21, 70], L3: [57, 12, 22, 80], L2: [84, 24, 22, 68] };

export function createHands() {
  const finger = (id, x, y, w, hgt) =>
    `<rect class="finger" data-finger="${id}" x="${x}" y="${y}" width="${w}" height="${hgt}" rx="${w / 2}"/>`;
  const hand = (side) => {
    const mirror = side === 'R';
    const parts = Object.entries(LEFT_HAND).map(([id, [x, y, w, hgt]]) =>
      finger(mirror ? id.replace('L', 'R') : id, mirror ? 160 - x - w : x, y, w, hgt));
    const thumbX = mirror ? 14 : 124;
    const thumb = `<rect class="finger" data-finger="${mirror ? 'R1' : 'L1'}" x="${thumbX}" y="62" width="22" height="48" rx="11" transform="rotate(${mirror ? -38 : 38} ${thumbX + 11} 104)"/>`;
    const palmX = mirror ? 50 : 4;
    return `<svg class="hand" viewBox="0 0 160 130" aria-hidden="true">
      <rect class="palm" x="${palmX}" y="78" width="106" height="50" rx="22"/>${thumb}${parts.join('')}</svg>`;
  };
  const el = h('div', { class: 'hands', html: hand('L') + hand('R') });

  return {
    el,
    /** Highlights the fingers to use (empty list: none). */
    light(fingers) {
      el.querySelectorAll('.finger').forEach((f) => f.classList.toggle('finger--lit', fingers.includes(f.dataset.finger)));
    },
    setVisible(on) {
      el.classList.toggle('hands--off', !on);
    },
  };
}
