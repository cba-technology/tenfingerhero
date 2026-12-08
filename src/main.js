import { load, save } from './engine/progress.js';
import { setSound } from './ui/sound.js';
import { titleScreen } from './ui/screens/title.js';
import { mapScreen } from './ui/screens/map.js';
import { missionScreen } from './ui/screens/mission.js';
import { parentsScreen } from './ui/screens/parents.js';

const routes = { '': titleScreen, karte: mapScreen, mission: missionScreen, eltern: parentsScreen };
const app = document.getElementById('app');

/** Shared by all screens: the saved game and a few helpers. */
const ctx = {
  state: load(),
  save: () => save(ctx.state),
  go: (hash) => { window.location.hash = hash; },
  applySound: () => setSound(ctx.state.sound),
  debug: null,
};

let leave = null;

function render() {
  leave?.();
  leave = null;
  app.replaceChildren();
  const [route, arg] = window.location.hash.replace(/^#\/?/, '').split('/');
  const screen = routes[route] || titleScreen;
  // The information text in index.html belongs to the title screen only.
  document.body.dataset.screen = screen === titleScreen ? 'start' : route;
  leave = screen(app, ctx, arg) || null;
  window.scrollTo(0, 0);
}

// Developer helpers (see src/dev.js) are only loaded when the address contains ?dev=…
const params = new URLSearchParams(window.location.search);
if (params.has('dev')) (await import('./dev.js')).setup(params, ctx);

ctx.applySound();
window.addEventListener('hashchange', render);
render();
