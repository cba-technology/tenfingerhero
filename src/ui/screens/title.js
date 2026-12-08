import { h } from '../dom.js';
import { tika } from '../figures.js';
import { showDialog, cast, personalize } from '../dialog.js';
import { INTRO } from '../../content/de/curriculum.js';
import { totalStars } from '../../engine/progress.js';

export function titleScreen(root, ctx) {
  const { state } = ctx;
  const started = Boolean(state.seen.intro);

  const nameInput = h('input', {
    class: 'input', id: 'heroname', type: 'text', maxlength: '16', autocomplete: 'off', spellcheck: 'false',
    placeholder: 'Dein Heldenname',
  });

  async function begin(event) {
    event.preventDefault();
    if (!started) {
      state.name = nameInput.value.trim();
      await showDialog(root, personalize(INTRO, state.name), cast());
      state.seen.intro = true;
      ctx.save();
    }
    ctx.go('#/karte');
  }

  const form = started
    ? h('form', { class: 'title__form', onsubmit: begin },
        h('p', { class: 'title__hello' },
          state.name ? `Schön, dass du wieder da bist, ${state.name}!` : 'Schön, dass du wieder da bist!',
          h('br'), `Du hast schon ${totalStars(state)} Sterne gesammelt.`),
        h('button', { class: 'btn btn--big', type: 'submit' }, 'Weiterspielen'))
    : h('form', { class: 'title__form', onsubmit: begin },
        h('label', { class: 'title__label', for: 'heroname' }, 'Wie heißt du, Heldin oder Held?'),
        nameInput,
        h('button', { class: 'btn btn--big', type: 'submit' }, 'Abenteuer starten'));

  root.append(
    h('main', { class: 'title' },
      h('div', { class: 'title__tika', html: tika() }),
      h('h1', { class: 'title__name' }, 'Zehn-Finger-Helden'),
      h('p', { class: 'title__sub' }, 'Das Abenteuer in Tastonien'),
      form,
      h('p', { class: 'title__note' }, 'Du brauchst eine echte Tastatur mit deutschen Tasten (QWERTZ).'),
      h('a', { class: 'link', href: '#/eltern' }, 'Für Eltern und Lehrkräfte'),
    ),
  );
}
