// One run through a mission's lines. Pure logic, no DOM – the screen feeds it key presses.
//
// A wrong key does not move on: the child has to find the right key before continuing.
// Every position counts as an error at most once, however often it is missed.

export class Session {
  /** @param {string[]} lines */
  constructor(lines) {
    this.lines = lines;
    this.line = 0;
    this.pos = 0;
    this.done = false;
    this.positionsDone = 0;
    this.errorPositions = 0;
    this.missesHere = 0;
    this.wordClean = true;
    this.cleanWords = 0;
    this.flawedWords = 0;
    this.startedAt = null;
    this.endedAt = null;
    /** Per character: how often it was hit first try (`r`) and how often missed (`f`). */
    this.keyStats = {};
  }

  get expected() {
    return this.done ? null : this.lines[this.line][this.pos];
  }

  get totalChars() {
    return this.lines.reduce((sum, l) => sum + l.length, 0);
  }

  get totalWords() {
    return this.lines.reduce((sum, l) => sum + l.split(' ').length, 0);
  }

  /** Share of positions typed correctly at the first try, 0…1. */
  get accuracy() {
    return this.positionsDone ? 1 - this.errorPositions / this.positionsDone : 1;
  }

  /** Correct characters per minute (Anschläge pro Minute). */
  get cpm() {
    if (this.startedAt == null || this.endedAt == null) return 0;
    const minutes = (this.endedAt - this.startedAt) / 60000;
    return minutes > 0 ? Math.round(this.positionsDone / minutes) : 0;
  }

  /**
   * @param {string} ch  the character the key press produced
   * @param {number} now  timestamp in milliseconds
   */
  type(ch, now) {
    if (this.done) return { ok: false, ignored: true };
    if (this.startedAt == null) this.startedAt = now;
    const expected = this.expected;
    const stat = (this.keyStats[expected] ??= { r: 0, f: 0 });

    if (ch !== expected) {
      if (this.missesHere === 0) {
        this.errorPositions++;
        stat.f++;
      }
      this.missesHere++;
      this.wordClean = false;
      return { ok: false, expected, misses: this.missesHere };
    }

    if (this.missesHere === 0) stat.r++;
    this.missesHere = 0;
    this.positionsDone++;
    this.pos++;
    this.endedAt = now;

    const lineDone = this.pos >= this.lines[this.line].length;
    let word = null;
    if (expected === ' ' || lineDone) {
      word = this.wordClean ? 'clean' : 'flawed';
      if (this.wordClean) this.cleanWords++;
      else this.flawedWords++;
      this.wordClean = true;
    }
    if (lineDone) {
      this.line++;
      this.pos = 0;
      if (this.line >= this.lines.length) this.done = true;
    }
    return { ok: true, expected, word, lineDone, done: this.done };
  }

  /** Ends the run early (a boss can be beaten before the last word). */
  finish() {
    this.done = true;
  }
}

/** Stars depend on accuracy only – speed comes by itself and must never tempt a child to rush. */
export function starsFor(accuracy) {
  if (accuracy >= 0.97) return 3;
  if (accuracy >= 0.92) return 2;
  if (accuracy >= 0.85) return 1;
  return 0;
}
