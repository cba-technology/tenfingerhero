// The constellations of the third in-between world, one per world (keyed by `world.landschaft`).
//
// A figure is a list of stars in a 100 × 100 box (x to the right, y downwards), connected in
// this order. `zu: true` closes the figure by connecting the last star with the first.
// The child types one word per line, so a figure should have about 8 to 13 lines.

export const STERNBILDER = {
  bucht: {
    name: 'Der Leuchtturm',
    zu: true,
    punkte: [[34, 95], [42, 42], [24, 42], [24, 24], [50, 4], [76, 24], [76, 42], [58, 42], [66, 95]],
  },
  tal: {
    name: 'Das Haus',
    zu: true,
    punkte: [[15, 95], [15, 50], [50, 12], [85, 50], [85, 95], [60, 95], [60, 68], [42, 68], [42, 95]],
  },
  wiesen: {
    name: 'Die Blume',
    zu: false,
    punkte: [[50, 98], [50, 60], [32, 66], [24, 48], [38, 38], [34, 18], [50, 28], [66, 18], [62, 38], [76, 48], [68, 66], [50, 60]],
  },
  wind: {
    name: 'Der Drachen',
    zu: false,
    punkte: [[50, 4], [80, 34], [50, 70], [20, 34], [50, 4], [50, 70], [38, 80], [60, 88], [42, 98]],
  },
  hoehle: {
    name: 'Der Kristall',
    zu: false,
    punkte: [[10, 40], [30, 12], [70, 12], [90, 40], [50, 96], [10, 40], [38, 40], [50, 12], [62, 40], [90, 40]],
  },
  wald: {
    name: 'Die Tanne',
    zu: true,
    punkte: [[50, 4], [72, 34], [58, 34], [82, 66], [58, 66], [58, 96], [42, 96], [42, 66], [18, 66], [42, 34], [28, 34]],
  },
  inseln: {
    name: 'Das Segelboot',
    zu: false,
    punkte: [[8, 70], [92, 70], [76, 94], [24, 94], [8, 70], [48, 70], [48, 8], [84, 60], [48, 60]],
  },
  klippen: {
    name: 'Die Möwe',
    zu: true,
    punkte: [[4, 46], [24, 24], [44, 42], [50, 58], [56, 42], [76, 24], [96, 46], [72, 44], [50, 78], [28, 44]],
  },
  berge: {
    name: 'Die Krone',
    zu: true,
    punkte: [[15, 88], [8, 30], [30, 56], [40, 22], [50, 52], [60, 22], [70, 56], [92, 30], [85, 88]],
  },
  schloss: {
    name: 'Das Schloss',
    zu: true,
    punkte: [[10, 95], [10, 40], [25, 40], [25, 58], [40, 58], [40, 26], [50, 6], [60, 26], [60, 58], [75, 58], [75, 40], [90, 40], [90, 95]],
  },
};

/** Number of lines of a figure – that many words are typed. */
export const lineCount = (figure) => figure.punkte.length - (figure.zu ? 0 : 1);

/** The figure as a small SVG picture (for the collection on the map). */
export function figureSvg(figure) {
  const points = figure.punkte.map(([x, y]) => `${x},${y}`).join(' ');
  const shape = figure.zu ? `<polygon points="${points}"/>` : `<polyline points="${points}"/>`;
  const dots = figure.punkte.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('');
  return `<svg class="sternbild" viewBox="-6 -6 112 112" aria-hidden="true">${shape}${dots}</svg>`;
}
