import { h } from '../dom.js';
import { HELP } from '../../content/de/curriculum.js';
import { reset } from '../../engine/progress.js';

export function parentsScreen(root, ctx) {
  const { state } = ctx;

  const toggle = (label, key, after) => {
    const box = h('input', { type: 'checkbox', checked: state[key] });
    box.addEventListener('change', () => {
      state[key] = box.checked;
      ctx.save();
      after?.();
    });
    return h('label', { class: 'check' }, box, label);
  };

  const resetButton = h('button', {
    class: 'btn btn--danger', type: 'button',
    onclick: () => {
      if (!window.confirm('Wirklich den ganzen Spielstand löschen? Alle Sterne gehen verloren.')) return;
      reset();
      window.location.hash = '#/';
      window.location.reload();
    },
  }, 'Spielstand löschen');

  root.append(
    h('main', { class: 'parents' },
      h('header', { class: 'bar' },
        h('a', { class: 'btn btn--ghost', href: '#/karte' }, '← Zurück'),
        h('div', { class: 'bar__title' }, h('small', null, 'Zehn-Finger-Helden'), h('strong', null, 'Für Eltern und Lehrkräfte'))),

      h('section', { class: 'prose' },
        h('h2', null, 'Worum geht es?'),
        h('p', null, 'Ihr Kind lernt das Zehn-Finger-Schreiben auf einer deutschen Tastatur (QWERTZ). In zehn Welten kommen Schritt für Schritt neue Tasten dazu – von der Grundreihe bis zu Großbuchstaben und Satzzeichen. Am Ende jeder Welt wartet ein Zwischengegner.'),

        h('h2', null, 'Kleine Schritte'),
        h('p', null, 'Es kommen nie mehr als zwei neue Tasten auf einmal dazu. Danach folgen drei Stationen ohne Neues: üben, eine Zwischenwelt und noch einmal üben. Erst dann kommt das nächste Tastenpaar. So arbeiten auch bewährte Lehrgänge für die Grundschule. Am Anfang tippt Ihr Kind deshalb noch keine Wörter, sondern Buchstabengruppen – echte Wörter beginnen in der zweiten Welt.'),

        h('h2', null, 'Die Zwischenwelten'),
        h('p', null, 'Zwischen den Übungen fliegt das Glühwürmchen Tika durch die Nacht. Im Funkenflug kommen Lichtfunken auf sie zu; auf jedem steht ein Buchstabe, und wer ihn tippt, fängt den Funken. Auf dem Laternenweg liegt der Weg im Dunkeln: Jeder getippte Buchstabe zündet eine Laterne an, und Tika fliegt nur so weit, wie es hell ist – hier bestimmt Ihr Kind das Tempo ganz allein. Funken und Laternen stehen dort, wo ihre Taste auf der Tastatur liegt, und tragen die Farbe des passenden Fingers. Am Ende jeder Welt verbindet Ihr Kind Sterne zu einem Sternbild, Wort für Wort und ganz ohne Uhr; die fertigen Bilder sammeln sich auf der Karte. Keine der drei Zwischenwelten kann verloren werden.'),

        h('h2', null, 'Wie oft und wie lange?'),
        h('p', null, 'Am besten 10 bis 15 Minuten am Tag, an vier bis fünf Tagen pro Woche. Kurze, regelmäßige Einheiten wirken deutlich besser als eine lange. Das Spiel schlägt deshalb ein Tagesziel von drei Missionen vor und rät nach sechs Missionen zu einer Pause. So dauert der ganze Weg acht bis neun Wochen. Jüngere Kinder brauchen oft länger – das ist völlig in Ordnung.'),

        h('h2', null, 'Genauigkeit vor Tempo'),
        h('p', null, 'Sterne gibt es nur für richtiges Tippen, nie für Geschwindigkeit. Das Tempo wird angezeigt, aber nicht bewertet – es kommt mit der Zeit von allein. Loben Sie sauberes, ruhiges Tippen.'),

        h('h2', null, 'Wann verschwindet die Tastatur?'),
        h('p', null, 'Die Bildschirmtastatur ist am Anfang ausdrücklich erwünscht: Sie hält den Blick auf dem Bildschirm statt auf den Händen. Sie wird in vier Stufen abgebaut, damit Ihr Kind nicht von ihr abhängig wird:'),
        h('ol', null, Object.values(HELP).map((x) => h('li', null, h('strong', null, x.name), ' – ', x.text))),
        h('p', null, 'Neue Tasten beginnen immer mit der Leuchtspur und werden danach mit der Landkarte geübt. Erst in der vierten Station verschwinden die Beschriftungen (Nebel). Die ganze Tastatur verschwindet zum ersten Mal am Ende der zweiten Welt (Tarnkappe) und später immer öfter. Verhaspelt sich Ihr Kind, zeigt Tika die richtige Taste kurz an – niemand bleibt stecken.'),

        h('h2', null, 'Der Tarnumhang: nicht auf die Hände schauen'),
        h('p', null, 'Die echte Tastatur kann das Spiel nicht verdecken. Nach dem ersten Zwischengegner bekommt Ihr Kind deshalb den „Tarnumhang“ geschenkt: ein leichtes Geschirrtuch, das über beide Hände gelegt wird. Die Zeigefinger finden F und J über die kleinen fühlbaren Markierungen. Bitte helfen Sie beim ersten Mal und machen Sie keinen Zwang daraus – das Tuch darf anfangs auch wieder weg.'),

        h('h2', null, 'Sitzhaltung'),
        h('p', null, 'Aufrecht sitzen, Füße auf dem Boden, Unterarme locker auf dem Tisch, Handgelenke gerade. Der Bildschirm steht etwa eine Armlänge entfernt.'),

        h('h2', null, 'Datenschutz'),
        h('p', null, 'Das Spiel braucht kein Konto und überträgt keine Daten. Name und Spielstand werden ausschließlich in diesem Browser auf diesem Gerät gespeichert.'),

        h('h2', null, 'Einstellungen'),
        toggle('Töne abspielen', 'sound', ctx.applySound),
        toggle('Alle Missionen freischalten (zum Ausprobieren oder für den Unterricht)', 'allOpen'),
        h('p', null, resetButton)),
    ),
  );
}
