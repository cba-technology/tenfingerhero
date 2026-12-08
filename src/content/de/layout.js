// German QWERTZ keyboard (ISO): which key sits where, and which finger types it.
// `code` is the physical key (KeyboardEvent.code), `char` what it types.

/** Finger ids: L5 = left little finger … L2 = left index, L1/R1 = thumbs. */
export const FINGERS = {
  L5: { hand: 'L', dativ: 'dem linken kleinen Finger' },
  L4: { hand: 'L', dativ: 'dem linken Ringfinger' },
  L3: { hand: 'L', dativ: 'dem linken Mittelfinger' },
  L2: { hand: 'L', dativ: 'dem linken Zeigefinger' },
  L1: { hand: 'L', dativ: 'dem Daumen' },
  R1: { hand: 'R', dativ: 'dem Daumen' },
  R2: { hand: 'R', dativ: 'dem rechten Zeigefinger' },
  R3: { hand: 'R', dativ: 'dem rechten Mittelfinger' },
  R4: { hand: 'R', dativ: 'dem rechten Ringfinger' },
  R5: { hand: 'R', dativ: 'dem rechten kleinen Finger' },
};

/** The key each finger rests on (Grundstellung). */
export const HOME_KEYS = { L5: 'a', L4: 's', L3: 'd', L2: 'f', R2: 'j', R3: 'k', R4: 'l', R5: 'ö' };

const K = (code, char, shift, finger, w = 1, label) => ({ code, char, shift, finger, w, label });
const L = (code, char, finger) => K(code, char, char.toUpperCase(), finger);

export const ROWS = [
  [
    K('Backquote', '^', '°', 'L5'), K('Digit1', '1', '!', 'L5'), K('Digit2', '2', '"', 'L4'),
    K('Digit3', '3', '§', 'L3'), K('Digit4', '4', '$', 'L2'), K('Digit5', '5', '%', 'L2'),
    K('Digit6', '6', '&', 'R2'), K('Digit7', '7', '/', 'R2'), K('Digit8', '8', '(', 'R3'),
    K('Digit9', '9', ')', 'R4'), K('Digit0', '0', '=', 'R5'), K('Minus', 'ß', '?', 'R5'),
    K('Equal', '´', '`', 'R5'), K('Backspace', '', '', 'R5', 2, '⌫'),
  ],
  [
    K('Tab', '', '', 'L5', 1.5, '⇥'),
    L('KeyQ', 'q', 'L5'), L('KeyW', 'w', 'L4'), L('KeyE', 'e', 'L3'), L('KeyR', 'r', 'L2'),
    L('KeyT', 't', 'L2'), L('KeyY', 'z', 'R2'), L('KeyU', 'u', 'R2'), L('KeyI', 'i', 'R3'),
    L('KeyO', 'o', 'R4'), L('KeyP', 'p', 'R5'), L('BracketLeft', 'ü', 'R5'),
    K('BracketRight', '+', '*', 'R5'), K('Enter', '', '', 'R5', 1.5, '↵'),
  ],
  [
    K('CapsLock', '', '', 'L5', 1.75, '⇪'),
    L('KeyA', 'a', 'L5'), L('KeyS', 's', 'L4'), L('KeyD', 'd', 'L3'), L('KeyF', 'f', 'L2'),
    L('KeyG', 'g', 'L2'), L('KeyH', 'h', 'R2'), L('KeyJ', 'j', 'R2'), L('KeyK', 'k', 'R3'),
    L('KeyL', 'l', 'R4'), L('Semicolon', 'ö', 'R5'), L('Quote', 'ä', 'R5'),
    K('Backslash', '#', "'", 'R5'), K('Enter2', '', '', 'R5', 1.25, ''),
  ],
  [
    K('ShiftLeft', '', '', 'L5', 1.25, '⇧'), K('IntlBackslash', '<', '>', 'L5'),
    L('KeyZ', 'y', 'L5'), L('KeyX', 'x', 'L4'), L('KeyC', 'c', 'L3'), L('KeyV', 'v', 'L2'),
    L('KeyB', 'b', 'L2'), L('KeyN', 'n', 'R2'), L('KeyM', 'm', 'R2'),
    K('Comma', ',', ';', 'R3'), K('Period', '.', ':', 'R4'), K('Slash', '-', '_', 'R5'),
    K('ShiftRight', '', '', 'R5', 2.75, '⇧'),
  ],
  [K('_gapL', '', '', null, 4.25), K('Space', ' ', '', 'T', 6.25, ''), K('_gapR', '', '', null, 4.5)],
];

const BY_CHAR = new Map();
for (const row of ROWS) {
  for (const key of row) {
    if (key.char) BY_CHAR.set(key.char, { key, shifted: false });
    if (key.shift && key.shift !== key.char) BY_CHAR.set(key.shift, { key, shifted: true });
  }
}

/** Where a character lives: its key, whether Shift is needed, and the hand that types it. */
export function keyInfo(ch) {
  const hit = BY_CHAR.get(ch);
  if (!hit) return null;
  const finger = hit.key.finger;
  return { key: hit.key, shifted: hit.shifted, finger, hand: finger === 'T' ? null : FINGERS[finger].hand };
}

/** Everything needed to show how a character is typed: the keys to press and the fingers to use. */
export function howTo(ch) {
  const info = keyInfo(ch);
  if (!info) return { codes: [], fingers: [] };
  if (info.finger === 'T') return { codes: [info.key.code], fingers: ['L1', 'R1'] };
  if (!info.shifted) return { codes: [info.key.code], fingers: [info.finger] };
  // Shift is always held by the little finger of the *other* hand.
  return info.hand === 'L'
    ? { codes: [info.key.code, 'ShiftRight'], fingers: [info.finger, 'R5'] }
    : { codes: [info.key.code, 'ShiftLeft'], fingers: [info.finger, 'L5'] };
}

/** Kid-friendly sentence explaining which finger types a character. */
export function hintFor(ch) {
  const info = keyInfo(ch);
  if (!info) return '';
  if (ch === ' ') return 'Die lange Leertaste tippst du mit dem Daumen.';
  const finger = FINGERS[info.finger].dativ;
  if (!info.shifted) return `„${ch}“ tippst du mit ${finger}.`;
  const shiftFinger = info.hand === 'L' ? FINGERS.R5.dativ : FINGERS.L5.dativ;
  const side = info.hand === 'L' ? 'rechte' : 'linke';
  return `Für „${ch}“ hältst du mit ${shiftFinger} die ${side} Umschalttaste ⇧ und tippst dann mit ${finger}.`;
}

/**
 * Physical keys that must produce these characters on a German layout.
 * Used to notice a keyboard that is set to another language.
 */
export const LAYOUT_PROBE = { KeyY: 'z', KeyZ: 'y', Semicolon: 'ö', Quote: 'ä', BracketLeft: 'ü' };
