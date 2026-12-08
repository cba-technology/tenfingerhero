import { h, stars } from '../dom.js';
import { tika, wirrling } from '../figures.js';
import { WORLDS } from '../../content/de/curriculum.js';
import { STERNBILDER, figureSvg } from '../../content/de/sternbilder.js';
import { currentMission, isUnlocked, missionsToday, starsOf, totalStars } from '../../engine/progress.js';

const DAILY_GOAL = 3;
const GAMES = { funken: ['✦', 'Funkenflug'], laternen: ['☼', 'Laternenweg'], sterne: ['★', 'Sternbild'] };
const BREAK_AFTER = 6;

export function mapScreen(root, ctx, worldId) {
  const { state } = ctx;
  const next = currentMission(state);
  const worldIndex = Math.max(0, WORLDS.findIndex((w) => w.id === (worldId || next.world.id)));
  const world = WORLDS[worldIndex];
  const worldOpen = isUnlocked(state, world.missions[0].id);
  const bossBeaten = starsOf(state, world.missions.at(-1).id) > 0;
  const played = missionsToday(state);

  // --- the path through the world -------------------------------------------------------------
  const n = world.missions.length;
  const points = world.missions.map((_, i) => ({
    x: 7 + (i * 86) / (n - 1),
    y: 50 + 24 * Math.sin(i * 1.2 + 0.5),
  }));
  const trail = `<svg class="path__trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="${points.map((p) => `${p.x},${p.y}`).join(' ')}" /></svg>`;

  const nodes = world.missions.map((mission, i) => {
    const open = isUnlocked(state, mission.id);
    const earned = starsOf(state, mission.id);
    const isNext = mission === next;
    const cls = ['node'];
    if (mission.boss) cls.push('node--boss');
    if (mission.art === 'flug') cls.push('node--flug');
    if (!open) cls.push('node--locked');
    if (earned) cls.push('node--done');
    if (isNext) cls.push('node--next');
    const face = mission.boss
      ? h('span', { class: 'node__face', html: wirrling(world.boss, earned > 0) })
      : h('span', { class: 'node__num' }, !open ? '🔒' : mission.art === 'flug' ? GAMES[mission.spiel][0] : String(i + 1));
    return h('div', { class: 'path__stop', style: `left:${points[i].x}%;top:${points[i].y}%` },
      isNext ? h('span', { class: 'path__tika', html: tika() }) : null,
      h('button', {
        class: cls.join(' '), type: 'button', disabled: !open, title: mission.titel,
        'aria-label': `${mission.titel}${open ? '' : ' (noch gesperrt)'}`,
        onclick: () => ctx.go(`#/mission/${mission.id}`),
      }, face),
      open && !mission.boss || earned ? stars(earned, 'stars--small') : null,
    );
  });

  // --- world switcher ---------------------------------------------------------------------------
  const arrow = (dir, target) =>
    h('a', {
      class: `btn btn--round${target ? '' : ' btn--off'}`,
      href: target ? `#/karte/${target.id}` : null,
      'aria-label': dir < 0 ? 'Vorherige Welt' : 'Nächste Welt',
    }, dir < 0 ? '◀' : '▶');

  // --- cards below the path -----------------------------------------------------------------------
  const lamps = h('div', { class: 'lamps', role: 'img', 'aria-label': `Heute ${Math.min(played, DAILY_GOAL)} von ${DAILY_GOAL} Missionen` });
  for (let i = 0; i < DAILY_GOAL; i++) lamps.append(h('i', { class: i < played ? 'on' : '' }));

  const goalText = played >= BREAK_AFTER
    ? 'Deine Finger-Helden haben heute richtig viel geschafft. Zeit für eine Pause – morgen geht es weiter!'
    : played >= DAILY_GOAL
      ? 'Tagesziel geschafft! Jeden Tag ein bisschen ist besser als einmal ganz viel.'
      : `Tagesziel: ${DAILY_GOAL} Missionen. Heute geschafft: ${played}.`;

  const anyDone = totalStars(state) > 0;
  const nextCard = next.world === world || !worldOpen
    ? h('section', { class: 'card card--next' },
        h('div', { class: 'card__label' }, next.art === 'flug' ? `Als Nächstes: ${GAMES[next.spiel][1]}` : next.neu.length ? 'Nächste Mission: neue Tasten' : 'Nächste Mission'),
        h('div', { class: 'card__title' }, next.titel),
        h('a', { class: 'btn btn--big', href: `#/mission/${next.id}` }, 'Los!'))
    : h('section', { class: 'card card--next' },
        h('div', { class: 'card__label' }, bossBeaten ? 'Diese Welt leuchtet wieder!' : 'Hier warst du schon'),
        h('div', { class: 'card__title' }, 'Hol dir noch mehr Sterne.'),
        h('a', { class: 'btn', href: `#/karte/${next.world.id}` }, 'Zur nächsten Mission'));

  // --- the collection of constellations ------------------------------------------------------------
  const collection = h('section', { class: 'sammlung' },
    h('div', { class: 'card__label' }, 'Deine Sternbilder'),
    h('div', { class: 'sammlung__row' }, WORLDS.map((w) => {
      const figure = STERNBILDER[w.landschaft];
      const station = w.missions.find((x) => x.spiel === 'sterne');
      const found = figure && station && starsOf(state, station.id) > 0;
      return h('div', { class: `sammlung__item${found ? ' sammlung__item--da' : ''}` },
        h('div', { class: 'sammlung__bild', html: found ? figureSvg(figure) : '?' }),
        h('small', null, found ? figure.name : 'noch versteckt'));
    })));

  root.append(
    h('main', { class: 'map', style: `--world:${world.farbe}` },
      h('header', { class: 'bar' },
        h('a', { class: 'btn btn--ghost', href: '#/' }, 'Start'),
        h('div', { class: 'bar__title' },
          h('small', null, state.name ? `${state.name} und die zehn Finger-Helden` : 'Die zehn Finger-Helden'),
          h('strong', null, 'Tastonien')),
        h('div', { class: 'bar__stars' }, stars(1, 'stars--one'), String(totalStars(state))),
        h('a', { class: 'btn btn--ghost', href: '#/eltern' }, 'Eltern')),
      h('div', { class: 'worldnav' },
        arrow(-1, WORLDS[worldIndex - 1]),
        h('div', { class: 'worldnav__name' },
          h('small', null, `Welt ${worldIndex + 1} von ${WORLDS.length}`),
          h('h1', null, world.name)),
        arrow(1, WORLDS[worldIndex + 1])),
      h('section', { class: `path${worldOpen ? '' : ' path--locked'}` },
        h('div', { class: 'path__inner', html: trail }, nodes),
        worldOpen ? null : h('p', { class: 'path__lock' }, `🔒 Besiege erst ${WORLDS[worldIndex - 1].boss.name}, dann öffnet sich diese Welt.`)),
      h('div', { class: 'cards' },
        nextCard,
        h('section', { class: 'card' },
          h('div', { class: 'card__label' }, 'Heute'),
          lamps,
          h('p', { class: 'card__text' }, goalText)),
        h('section', { class: 'card' },
          h('div', { class: 'card__label' }, 'Tikas Trainingsplatz'),
          h('p', { class: 'card__text' }, anyDone
            ? 'Übe genau die Tasten, die dir noch schwerfallen.'
            : 'Schaffe deine erste Mission, dann öffnet der Trainingsplatz.'),
          h('a', { class: `btn${anyDone ? '' : ' btn--off'}`, href: anyDone ? '#/mission/training' : null }, 'Üben'))),
      collection,
    ),
  );
}
