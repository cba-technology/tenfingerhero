// The learning path: ten worlds. Every world brings two small steps ("Etappen"), each with the
// same calm rhythm, and ends with a constellation, a rehearsal and a boss:
//
//   1  Kennenlernen   two new keys, Tika lights the way            art 'tasten'
//   2  Üben           the new keys together with the old ones      art 'silben' | 'woerter' | 'saetze'
//   3  Zwischenwelt   first pair: Funkenflug (catch sparks in flight),     art 'flug'
//                     second pair: Laternenweg (light up a dark path)      spiel 'funken' | 'laternen' | 'sterne'
//   4  Festigen       once more, now without labels on the keys
//
// After both steps: Sternbild (third in-between world: connect the stars, all keys of the world).
//
// So every pair of new keys is followed by three stations without anything new – the pacing of
// proven school courses, see docs/KONZEPT.md.
//
// Mission fields
//   neu    keys introduced here. 'SHIFT_R' / 'SHIFT_L' unlock capital letters typed with the
//          left / right hand (Shift is held by the little finger of the other hand).
//   art    see above
//   spiel  for art 'flug': which in-between world
//
// World fields: landschaft names the scenery of its in-between worlds (src/ui/scenes.js).
//   hilfe  how much the on-screen keyboard helps – see HELP below and docs/KONZEPT.md
//   probe  true for the rehearsal before the boss (practises everything new in the world)
//   boss   true for the world's end fight

/** The four help levels. The keyboard fades out step by step as the child gets safer. */
export const HELP = {
  1: { name: 'Leuchtspur', text: 'Tika leuchtet dir jede Taste vor.' },
  2: { name: 'Landkarte', text: 'Du siehst die Tastatur. Tika leuchtet nur, wenn du Hilfe brauchst.' },
  3: { name: 'Nebel', text: 'Die Buchstaben auf den Tasten sind im Nebel verschwunden. Deine Finger kennen den Weg!' },
  4: { name: 'Tarnkappe', text: 'Die Tastatur ist unsichtbar. Schau nur auf den Bildschirm!' },
};

const T = (text) => ({ wer: 'tika', text });
const B = (text) => ({ wer: 'boss', text });
const m = (id, titel, art, hilfe, text, neu = []) => ({ id, titel, art, hilfe, text, neu });
const neu = (id, titel, text, keys) => m(id, titel, 'tasten', 1, text, keys);
const flug = (id, titel, hilfe, text) => ({ ...m(id, titel, 'flug', hilfe, text), spiel: 'funken' });
const weg = (id, titel, hilfe, text) => ({ ...m(id, titel, 'flug', hilfe, text), spiel: 'laternen' });
const sterne = (id, titel, hilfe, text) => ({ ...m(id, titel, 'flug', hilfe, text), spiel: 'sterne' });
const probe = (id, titel, art, hilfe, text) => ({ ...m(id, titel, art, hilfe, text), probe: true });
const boss = (id, titel, art, hilfe, text) => ({ ...m(id, titel, art, hilfe, text), boss: true });

export const INTRO = [
  T('Psst! Hallo! Ich bin Tika, das Glühwürmchen.'),
  T('Willkommen in Tastonien, dem Land der Tasten. Auf jeder Taste wohnt hier ein Buchstabe.'),
  T('Aber Graf Wirrwarr hat einen Buchstabensturm losgelassen! Alle Lichter sind aus, und niemand findet mehr seine Taste.'),
  T('Nur zehn Helden können Tastonien retten: deine zehn Finger!'),
  T('Jeder Finger bekommt seine eigenen Tasten. Ich leuchte dir den Weg – so lange, bis deine Finger ihn ganz allein finden.'),
  T('Wir gehen in kleinen Schritten. Bist du bereit{name}? Dann los zur Leuchtturm-Bucht!'),
];

/** Shown once, before the first flight. */
export const FLIGHT_INTRO = [
  T('Zeit für einen Funkenflug! Der Buchstabensturm hat überall kleine Lichtfunken verstreut.'),
  T('Die Funken fliegen auf uns zu. Kommt einer näher, leuchtet sein Buchstabe auf. Tippe ihn – dann fange ich den Funken ein!'),
  T('Am schönsten glitzert ein Funke, wenn du ihn genau im Ring vor mir fängst. Fliegt mal einer vorbei, ist das nicht schlimm.'),
  T('Manchmal steht ein Wegweiser am Weg. Dann suchst du aus, wohin wir fliegen!'),
];

/** Shown once, before the first lantern path. */
export const LANTERN_INTRO = [
  T('Oh, hier ist es stockdunkel! Der Sturm hat alle Laternen am Weg ausgepustet.'),
  T('Auf jeder Laterne steht ein Buchstabe. Tippe ihn, dann geht die Laterne an und der Weg wird hell. Unten siehst du, was gerade dran ist.'),
  T('Ich fliege nur so weit, wie es hell ist. Du musst dich nicht beeilen – im Dunkeln warte ich einfach auf dich.'),
  T('Tippst du schön gleichmäßig, gleiten wir ohne anzuhalten. Das fühlt sich an wie Schweben!'),
];

/** Shown once, before the first constellation. */
export const STAR_INTRO = [
  T('Schau mal nach oben! Der Sturm hat sogar die Sternbilder durcheinandergewirbelt.'),
  T('Ich fliege von Stern zu Stern und ziehe eine Lichtspur. Mit jedem Buchstaben, den du tippst, wird sie länger.'),
  T('Nach jedem Wort kommt die Leertaste. Dann bin ich beim nächsten Stern angekommen.'),
  T('Hier läuft nichts weg – lass dir Zeit. Am Ende siehst du, welches Bild am Himmel versteckt war!'),
];

export const FINALE = [
  B('Ich gebe auf! Wie machst du das nur? Du schaust ja gar nicht auf die Tasten!'),
  B('Ich tippe immer nur mit zwei Fingern und finde nie den richtigen Buchstaben. Vor lauter Ärger habe ich den Buchstabensturm losgelassen …'),
  T('Dann zeigen wir dir, wie es geht! Mit zehn Fingern macht es viel mehr Spaß.'),
  B('Wirklich? Das würdet ihr tun? Dann räume ich sofort ganz Tastonien wieder auf!'),
  T('Du hast es geschafft{name}! Alle Tasten leuchten wieder. Deine zehn Finger sind echte Helden!'),
];

export const WORLDS = [
  {
    id: 'w1',
    name: 'Die Leuchtturm-Bucht',
    farbe: '#5fe0c0',
    landschaft: 'bucht',
    intro: [
      T('Das ist die Leuchtturm-Bucht. Hier beginnt jedes Abenteuer.'),
      T('Auf F und J stehen zwei kleine Leuchttürme. Du kannst sie fühlen: Auf diesen Tasten ist ein kleiner Hügel!'),
      T('Wir fangen ganz in Ruhe an: erst zwei Tasten, später zwei dazu. Und zwischendurch fliegen wir zusammen durch die Nacht!'),
    ],
    boss: {
      name: 'Fussel',
      form: 'fluff',
      farbe: '#b3a4e6',
      intro: [
        B('Hatschi! Ich bin Fussel! Ich puste Nebel auf alle Tasten! Jetzt findest du keinen einzigen Buchstaben mehr!'),
        T('Keine Angst! Tippe ganz ruhig, dann verliert der Wirrwarr-Zauber seine Kraft. Jede Gruppe ohne Fehler wirkt doppelt!'),
      ],
      outro: [
        B('Oh! Der Zauber ist weg … Danke, dass du mich befreit hast!'),
        B('Zum Dank schenke ich dir meinen Tarnumhang: Lege ein leichtes Tuch über deine Hände. Dann siehst du die Tasten nicht mehr, und deine Finger lernen den Weg noch schneller.'),
        T('Frag einen Erwachsenen nach einem Geschirrtuch. Das ist ab jetzt dein Tarnumhang!'),
      ],
    },
    missions: [
      neu('w1m1', 'Zwei Leuchttürme', 'Lege deine Zeigefinger auf F und J. Die Daumen ruhen auf der langen Leertaste.', ['f', 'j']),
      m('w1m2', 'Hin und her', 'silben', 2, 'Nur F und J, bunt gemischt. Jetzt leuchte ich nicht mehr vor – schau auf die Landkarte, wenn du unsicher bist!'),
      flug('w1m3', 'Funkenflug über der Bucht', 1, 'Tippe den Buchstaben, der auf dem Funken steht. F fängt die linke Hand, J die rechte!'),
      m('w1m4', 'Nebel in der Bucht', 'silben', 3, 'Huch, Nebel! Die Buchstaben auf den Tasten sind weg. Aber F und J kannst du fühlen: Da sind die kleinen Hügel.'),
      neu('w1m5', 'Die Nachbarn', 'Jetzt kommen die Mittelfinger dazu: D links und K rechts.', ['d', 'k']),
      m('w1m6', 'Vier Freunde', 'silben', 2, 'F, J, D und K spielen zusammen. Lass dir Zeit – richtig ist wichtiger als schnell.'),
      weg('w1m7', 'Laternenweg am Hafen', 2, 'Der Steg ist dunkel! Tippe den Buchstaben auf der nächsten Laterne, dann geht sie an. Lass dir Zeit – ich warte auf dich.'),
      m('w1m8', 'Vier im Nebel', 'silben', 3, 'Wieder Nebel. Deine vier Finger wissen schon, wo sie wohnen.'),
      sterne('w1stern', 'Sternbild über der Bucht', 2, 'Verbinde die Sterne! Mit jedem Buchstaben wächst meine Lichtspur. Was wird das wohl für ein Bild?'),
      probe('w1m9', 'Die Generalprobe', 'silben', 3, 'Noch eine ruhige Runde, dann wartet Fussel.'),
      boss('w1boss', 'Fussel, der Staub-Wirrling', 'woerter', 3, 'Gruppen ohne Fehler sind Volltreffer und wirken doppelt!'),
    ],
  },
  {
    id: 'w2',
    name: 'Das Grundreihen-Tal',
    farbe: '#7be083',
    landschaft: 'tal',
    intro: [
      T('Hinter der Bucht liegt das Grundreihen-Tal. Hier sind deine Finger zu Hause.'),
      T('Jetzt ziehen auch die Ringfinger und die kleinen Finger ein. Dann wohnen acht Finger nebeneinander auf der Grundreihe.'),
      T('Hast du deinen Tarnumhang dabei? Lege das Tuch über deine Hände, wenn du dich traust!'),
    ],
    boss: {
      name: 'Knoti',
      form: 'knot',
      farbe: '#ff9d7a',
      intro: [
        B('Hihi! Ich bin Knoti! Ich mache Knoten in alle Finger. Acht Finger auf einmal – das schafft doch keiner!'),
        T('Doch, du schaffst das! Jeder Finger bleibt bei seiner Taste. Dann hat Knoti keine Chance.'),
      ],
      outro: [
        B('Oh, alle Knoten sind auf! Und der Zauber ist auch weg. Danke!'),
        T('Deine Finger sind jetzt im Tal zu Hause. Von hier aus springen sie los – auf zu den Glühwiesen!'),
      ],
    },
    missions: [
      neu('w2m1', 'Die Ringfinger', 'Die Ringfinger wachen auf: S links und L rechts.', ['s', 'l']),
      m('w2m2', 'Sechs Freunde', 'silben', 2, 'Die Ringfinger sind noch nicht so stark. Hab Geduld mit ihnen!'),
      flug('w2m3', 'Funkenflug durchs Tal', 2, 'Die Funken fliegen dort, wo auch ihre Tasten liegen: weit links, in der Mitte oder weit rechts.'),
      m('w2m4', 'Nebel im Tal', 'silben', 3, 'Die Tasten sind im Nebel. Finde zuerst die Hügel auf F und J – von dort kennt jeder Finger seinen Platz.'),
      neu('w2m5', 'Die Kleinsten', 'Die kleinen Finger sind klein, aber wichtig: A links und Ö rechts.', ['a', 'ö']),
      m('w2m6', 'Erste Wörter', 'woerter', 2, 'Aus Buchstaben werden Wörter! Lass dir Zeit – richtig ist wichtiger als schnell.'),
      weg('w2m7', 'Laternenweg durchs Tal', 2, 'Auf den Laternen stehen jetzt Wörter. Die Laterne mit ␣ in der Mitte ist die Leertaste.'),
      m('w2m8', 'Wörter im Nebel', 'woerter', 3, 'Die ganze Grundreihe im Nebel. Nach jedem Wort ruhen die Finger wieder zu Hause.'),
      sterne('w2stern', 'Sternbild über dem Tal', 2, 'Alle acht Finger der Grundreihe malen mit. Erkennst du schon, was es wird?'),
      probe('w2m9', 'Die Tarnkappe', 'woerter', 4, 'Jetzt wird es spannend: Die Tastatur ist ganz weg! Wenn du nicht weiterweißt, zeige ich sie dir kurz.'),
      boss('w2boss', 'Knoti, der Knoten-Wirrling', 'woerter', 3, 'Finger für Finger – Volltreffer lösen die Knoten!'),
    ],
  },
  {
    id: 'w3',
    name: 'Die Glühwiesen',
    farbe: '#ffe066',
    landschaft: 'wiesen',
    intro: [
      T('Auf den Glühwiesen wohnen E und I – und gleich daneben R und U.'),
      T('Deine Finger machen einen kleinen Sprung nach oben und hüpfen sofort wieder zurück nach Hause.'),
    ],
    boss: {
      name: 'Glibber',
      form: 'drop',
      farbe: '#8fe07a',
      intro: [
        B('Blubb! Ich bin Glibber. An meinem Schleim bleiben alle Buchstaben kleben!'),
        T('Bleib ruhig und tippe sauber. Jeder Volltreffer macht ihn kleiner!'),
      ],
      outro: [
        B('Blubb … der Wirrwarr-Zauber ist fort! Ich fühle mich ganz leicht.'),
        T('Die Glühwiesen leuchten wieder. Weiter geht es hinauf zu den Windhöhen!'),
      ],
    },
    missions: [
      neu('w3m1', 'Sprung nach oben', 'Die Mittelfinger springen nach oben: E links und I rechts. Danach gleich wieder zurück!', ['e', 'i']),
      m('w3m2', 'Wiesenwörter', 'woerter', 2, 'Mit E und I kannst du schon viele echte Wörter schreiben.'),
      flug('w3m3', 'Funkenflug über die Wiesen', 2, 'Fängst du einen Funken genau im Ring, glitzert er besonders hell!'),
      m('w3m4', 'Nebelwiese', 'woerter', 3, 'Der Nebel ist zurück. Vertraue deinen Fingern!'),
      neu('w3m5', 'Die Zeigefinger klettern', 'Jetzt klettern die Zeigefinger: R links und U rechts.', ['r', 'u']),
      m('w3m6', 'Noch mehr Wörter', 'woerter', 2, 'Schau auf die Wörter, nicht auf deine Hände!'),
      weg('w3m7', 'Laternenweg im Abendrot', 2, 'Tippe schön gleichmäßig – dann gleite ich, ohne anzuhalten.'),
      m('w3m8', 'Wiesennebel', 'woerter', 3, 'Nach jedem Sprung kehren die Finger nach Hause zurück.'),
      sterne('w3stern', 'Sternbild über den Wiesen', 2, 'Ein neues Bild am Himmel! Tippe ganz in Ruhe, Stern für Stern.'),
      probe('w3m9', 'Unter der Tarnkappe', 'woerter', 4, 'Tarnkappe auf! Schau nur auf die Wörter. Ich helfe dir, wenn du nicht weiterweißt.'),
      boss('w3boss', 'Glibber, der Schleim-Wirrling', 'woerter', 3, 'Volltreffer lassen Glibber schrumpfen!'),
    ],
  },
  {
    id: 'w4',
    name: 'Die Windhöhen',
    farbe: '#5fd6e8',
    landschaft: 'wind',
    intro: [
      T('Hier oben pfeift der Wind! Auf den Windhöhen wohnen G und H, T und Z.'),
      T('Die Zeigefinger sind die fleißigsten Helden: Sie kümmern sich um ganz viele Tasten.'),
      T('Ab jetzt leuchte ich nur noch die neuen Tasten vor. Die alten kennst du ja schon!'),
    ],
    boss: {
      name: 'Pustefix',
      form: 'cloud',
      farbe: '#9fdcf0',
      intro: [
        B('Huiii! Ich bin Pustefix! Ich puste dir die ganze Tastatur weg!'),
        T('Die Tastatur ist unsichtbar – aber deine Finger brauchen sie gar nicht mehr. Los!'),
      ],
      outro: [
        B('Puh, mir ist die Puste ausgegangen. Und der Zauber ist auch weg! Danke!'),
        T('Stark! Als Nächstes steigen wir hinab in die Murmelhöhlen.'),
      ],
    },
    missions: [
      neu('w4m1', 'Schritt zur Mitte', 'G und H liegen in der Mitte. Die Zeigefinger machen einen Schritt zur Seite.', ['g', 'h']),
      m('w4m2', 'Wörter im Wind', 'woerter', 2, 'Mit G und H kommen viele neue Wörter dazu.'),
      flug('w4m3', 'Funkenflug im Wind', 3, 'Beim Fliegen sind die Tasten jetzt im Nebel. Der Funke zeigt dir ja den Buchstaben!'),
      m('w4m4', 'Windnebel', 'woerter', 3, 'Die Tasten sind im Nebel – das schaffst du inzwischen locker.'),
      neu('w4m5', 'Hoch hinaus', 'T und Z liegen schräg oben. Wieder sind die Zeigefinger dran!', ['t', 'z']),
      m('w4m6', 'Wortwirbel', 'woerter', 2, 'Denk daran: Nach jedem Sprung kehren die Finger nach Hause zurück.'),
      weg('w4m7', 'Laternenweg im Sturm', 3, 'Der Wind hat alle Laternen ausgepustet. Zünde sie in Ruhe wieder an!'),
      m('w4m8', 'Unsichtbare Wege', 'woerter', 3, 'Noch einmal im Nebel. Deine Zeigefinger kennen jetzt sechs Tasten!'),
      sterne('w4stern', 'Sternbild im Wind', 3, 'Der Wind hat die Sterne verweht. Verbinde sie wieder – die Tasten sind im Nebel.'),
      probe('w4m9', 'Sturmtraining', 'woerter', 4, 'Tarnkappe auf! Gleich bist du bereit für Pustefix.'),
      boss('w4boss', 'Pustefix, der Wind-Wirrling', 'woerter', 4, 'Bleib ruhig – Volltreffer zählen doppelt!'),
    ],
  },
  {
    id: 'w5',
    name: 'Die Murmelhöhlen',
    farbe: '#ffa64d',
    landschaft: 'hoehle',
    intro: [
      T('Willkommen in den Murmelhöhlen! Hier unten wohnt die untere Reihe.'),
      T('Jetzt strecken sich deine Finger nach unten. Das fühlt sich am Anfang komisch an – das ist ganz normal.'),
    ],
    boss: {
      name: 'Grummel',
      form: 'rock',
      farbe: '#c9a27a',
      intro: [
        B('Grrr! Ich bin Grummel. In meiner Höhle ist es stockdunkel!'),
        T('Im Dunkeln sind deine Finger am besten. Zeig es ihm!'),
      ],
      outro: [
        B('Oh, es wird hell! So schön habe ich meine Höhle noch nie gesehen.'),
        T('Die Höhlen leuchten! Auf geht es in den Wolkenwald.'),
      ],
    },
    missions: [
      neu('w5m1', 'Hinab in die Höhle', 'B und N liegen unten in der Mitte. Die Zeigefinger strecken sich nach unten.', ['b', 'n']),
      m('w5m2', 'Höhlenwörter', 'woerter', 2, 'Mit N kannst du jetzt richtig viele Wörter schreiben!'),
      flug('w5m3', 'Funkenflug durch die Höhle', 3, 'In der Höhle funkelt es! Fang die Funken, bevor sie im Dunkeln verschwinden.'),
      m('w5m4', 'Im Dunkeln', 'woerter', 4, 'Tarnkappe auf! Nach jedem Griff nach unten kehren die Finger nach Hause zurück.'),
      neu('w5m5', 'C und das Komma', 'Die Mittelfinger tauchen ab: C links und das Komma rechts.', ['c', ',']),
      m('w5m6', 'Echo in der Höhle', 'woerter', 2, 'Mit C gibt es endlich Wörter wie „ich“ und „auch“.'),
      weg('w5m7', 'Laternenweg zum Höhlensee', 3, 'Auch das Komma hat eine Laterne. Der rechte Mittelfinger zündet sie an!'),
      m('w5m8', 'Murmelwörter', 'woerter', 4, 'Schön gleichmäßig tippen – wie rollende Murmeln.'),
      sterne('w5stern', 'Sternbild in der Höhlendecke', 3, 'Sogar in der Höhle funkelt ein Bild. Tippe die Wörter, dann leuchtet es auf!'),
      probe('w5m9', 'Vor Grummels Tür', 'woerter', 4, 'Letzte Übung, bevor Grummel aufwacht.'),
      boss('w5boss', 'Grummel, der Höhlen-Wirrling', 'woerter', 4, 'Volltreffer bringen Licht in die Höhle!'),
    ],
  },
  {
    id: 'w6',
    name: 'Der Wolkenwald',
    farbe: '#6fa0ff',
    landschaft: 'wald',
    intro: [
      T('Im Wolkenwald wachsen die Bäume bis in den Himmel.'),
      T('Unten bei den Wurzeln wohnen V und M. Oben in den Wipfeln wohnen W und O.'),
    ],
    boss: {
      name: 'Flatterich',
      form: 'bat',
      farbe: '#8f9bff',
      intro: [
        B('Flatter, flatter! Ich bin Flatterich und wirble alle Buchstaben durcheinander!'),
        T('Lass dich nicht verwirren. Buchstabe für Buchstabe!'),
      ],
      outro: [
        B('Hui, mir ist ganz schwindelig. Aber der Zauber ist weg – danke!'),
        T('Der Wolkenwald leuchtet. Jetzt fliegen wir hinaus zu den Fernen Inseln!'),
      ],
    },
    missions: [
      neu('w6m1', 'Bei den Wurzeln', 'V und M liegen unten, gleich neben B und N. Wieder strecken sich die Zeigefinger.', ['v', 'm']),
      m('w6m2', 'Wurzelwörter', 'woerter', 2, 'Mit M und V kommen viele neue Wörter dazu.'),
      flug('w6m3', 'Funkenflug im Unterholz', 3, 'Zwischen den Bäumen ist es eng. Schau genau, welcher Funke zuerst kommt!'),
      m('w6m4', 'Wald ohne Wegweiser', 'woerter', 4, 'Tarnkappe auf! Deine Zeigefinger kennen jetzt alle ihre Tasten.'),
      neu('w6m5', 'Kletterpartie', 'Die Ringfinger klettern nach oben: W links und O rechts.', ['w', 'o']),
      m('w6m6', 'Waldwörter', 'woerter', 2, 'So, wo, wie, was – mit W und O geht richtig viel.'),
      weg('w6m7', 'Laternenweg über die Wipfel', 3, 'Unten steht das ganze Wort. Lies es erst in Ruhe, dann tippe los.'),
      m('w6m8', 'Wipfelwörter', 'woerter', 4, 'Tarnkappe auf und los!'),
      sterne('w6stern', 'Sternbild über dem Wald', 3, 'Zwischen den Wipfeln blinken Sterne. Was versteckt sich dort?'),
      probe('w6m9', 'Über den Wolken', 'woerter', 4, 'Noch eine Runde, dann wartet Flatterich.'),
      boss('w6boss', 'Flatterich, der Wirbel-Wirrling', 'woerter', 4, 'Ruhig bleiben und sauber tippen!'),
    ],
  },
  {
    id: 'w7',
    name: 'Die Fernen Inseln',
    farbe: '#ff9d7a',
    landschaft: 'inseln',
    intro: [
      T('Ganz weit draußen liegen die Fernen Inseln. Hier wohnen die Tasten am Rand: Q und P.'),
      T('Jetzt dürfen die kleinen Finger klettern. Die sind noch nicht so stark – hab Geduld mit ihnen.'),
      T('Und du lernst den Punkt. Damit kannst du einen Satz beenden.'),
    ],
    boss: {
      name: 'Kringel',
      form: 'squid',
      farbe: '#ff8fb0',
      intro: [
        B('Blubber! Ich bin Kringel, der Krake. Mit meinen acht Armen bringe ich alles durcheinander!'),
        T('Acht Arme? Du hast zehn Finger! Und jeder kennt seinen Weg.'),
      ],
      outro: [
        B('Oh, meine Arme sind ja ganz entwirrt! Der Zauber ist weg. Danke!'),
        T('Die Inseln leuchten wieder. Jetzt geht es zu den Umlaut-Klippen!'),
      ],
    },
    missions: [
      neu('w7m1', 'Ganz außen', 'Die kleinen Finger strecken sich nach oben: Q links und P rechts.', ['q', 'p']),
      m('w7m2', 'Inselwörter', 'woerter', 2, 'Das Q ist selten. Das P brauchst du dafür umso öfter!'),
      flug('w7m3', 'Funkenflug übers Meer', 3, 'Q und P fliegen ganz außen. Die kleinen Finger sind dran!'),
      m('w7m4', 'Wellenwörter', 'woerter', 4, 'Tarnkappe auf! Ruhig tippen, wie Wellen am Strand.'),
      neu('w7m5', 'X und der Punkt', 'Die Ringfinger tauchen ab: X links und der Punkt rechts.', ['x', '.']),
      m('w7m6', 'Punktlandung', 'woerter', 2, 'Am Ende steht jetzt ein Punkt. Punktlandung!'),
      weg('w7m7', 'Laternenweg von Insel zu Insel', 3, 'Auch der Punkt hat eine Laterne. Der rechte Ringfinger zündet sie an!'),
      m('w7m8', 'Strandwörter', 'woerter', 4, 'Tarnkappe auf! Jetzt kennst du fast alle kleinen Buchstaben.'),
      sterne('w7stern', 'Sternbild über dem Meer', 3, 'Seefahrer finden mit den Sternen ihren Weg. Welches Bild zeigt ihn heute?'),
      probe('w7m9', 'Die Flaschenpost', 'woerter', 4, 'Noch eine Runde, dann taucht Kringel auf.'),
      boss('w7boss', 'Kringel, der Kraken-Wirrling', 'woerter', 4, 'Zehn Finger gegen acht Arme!'),
    ],
  },
  {
    id: 'w8',
    name: 'Die Umlaut-Klippen',
    farbe: '#f58bd8',
    landschaft: 'klippen',
    intro: [
      T('Auf den Umlaut-Klippen wohnen die Buchstaben mit den Pünktchen: Ä und Ü. Und ganz oben das ß.'),
      T('Hier ist der rechte kleine Finger der große Held. Das Ö kennt er ja schon!'),
    ],
    boss: {
      name: 'Kleckser',
      form: 'blot',
      farbe: '#d68be0',
      intro: [
        B('Platsch! Ich bin Kleckser. Ich kleckse auf alle Pünktchen!'),
        T('Pass gut auf die Pünktchen auf: ä, ö und ü!'),
      ],
      outro: [
        B('Oh, alle Kleckse sind weg. Und ich bin wieder ich!'),
        T('Geschafft! Jetzt wird es groß: Auf zu den Riesenbergen!'),
      ],
    },
    missions: [
      neu('w8m1', 'Pünktchen-Buchstaben', 'Ü liegt rechts neben P, Ä rechts neben Ö. Beide tippt der rechte kleine Finger.', ['ü', 'ä']),
      m('w8m2', 'Klippenwörter', 'woerter', 2, 'Für, über, später – jetzt klappen auch diese Wörter.'),
      flug('w8m3', 'Funkenflug an den Klippen', 3, 'Ä und Ü fliegen weit rechts außen. Der rechte kleine Finger fängt sie!'),
      m('w8m4', 'Pünktchen im Dunkeln', 'woerter', 4, 'Tarnkappe auf! Achte gut auf die Pünktchen.'),
      neu('w8m5', 'Das scharfe S', 'Das ß wohnt ganz oben in der Zahlenreihe. Der rechte kleine Finger streckt sich weit nach oben.', ['ß']),
      m('w8m6', 'Große Sprünge', 'woerter', 2, 'Groß, heiß, süß – der weite Sprung zum ß braucht etwas Übung.'),
      weg('w8m7', 'Laternenweg zum Gipfel', 3, 'Das ß liegt weit oben rechts. Strecken, anzünden und gleich wieder nach Hause!'),
      m('w8m8', 'Gipfelwörter', 'woerter', 4, 'Tarnkappe auf! Nur ein einziger kleiner Buchstabe fehlt dir jetzt noch.'),
      sterne('w8stern', 'Sternbild über den Klippen', 3, 'Achte auf die Pünktchen bei ä, ö und ü – dann stimmt jede Linie.'),
      probe('w8m9', 'Am Abgrund', 'woerter', 4, 'Noch eine Runde, dann kommt Kleckser.'),
      boss('w8boss', 'Kleckser, der Tinten-Wirrling', 'woerter', 4, 'Jedes saubere Wort wischt einen Klecks weg!'),
    ],
  },
  {
    id: 'w9',
    name: 'Die Riesenberge',
    farbe: '#b48cff',
    landschaft: 'berge',
    intro: [
      T('In den Riesenbergen ist alles groß – auch die Buchstaben!'),
      T('Für große Buchstaben brauchst du die Umschalttaste ⇧. Es gibt zwei davon: links und rechts.'),
      T('Der Trick: Tippt die linke Hand den Buchstaben, hält der rechte kleine Finger die Umschalttaste. Und umgekehrt!'),
    ],
    boss: {
      name: 'Brummbart',
      form: 'giant',
      farbe: '#a58cd9',
      intro: [
        B('BRUMM! Ich bin Brummbart, der Riese. Bei mir ist alles durcheinander: groß und klein!'),
        T('Jetzt kommen ganze Sätze. Achte auf die großen Buchstaben!'),
      ],
      outro: [
        B('Brumm … jetzt weiß ich wieder, was groß und was klein gehört. Danke, kleiner Held!'),
        T('Nur noch ein Weg liegt vor uns: zum Schloss von Graf Wirrwarr!'),
      ],
    },
    missions: [
      neu('w9m1', 'Groß mit links', 'Halte mit dem rechten kleinen Finger die rechte Umschalttaste ⇧ und tippe den Buchstaben mit der linken Hand.', ['SHIFT_R']),
      m('w9m2', 'Große Anfänge', 'woerter', 2, 'Diese Wörter fangen mit einem großen Buchstaben der linken Hand an.'),
      flug('w9m3', 'Funkenflug der Riesen', 3, 'Riesenfunken! Erst die rechte Umschalttaste halten, dann den Buchstaben tippen.'),
      m('w9m4', 'Riesenwörter', 'woerter', 4, 'Tarnkappe auf! Erst ⇧ halten, dann tippen, dann beide Finger nach Hause.'),
      neu('w9m5', 'Groß mit rechts', 'Jetzt andersherum: Der linke kleine Finger hält die linke Umschalttaste ⇧.', ['SHIFT_L']),
      m('w9m6', 'Namenwörter', 'woerter', 2, 'Namenwörter schreibt man groß: Haus, Hund, Sonne.'),
      weg('w9m7', 'Laternenweg der Riesen', 3, 'Riesenlaternen! Bei einem großen Buchstaben hält die andere Hand ⇧.'),
      m('w9m8', 'Erste Sätze', 'saetze', 3, 'Jetzt kannst du ganze Sätze schreiben! Am Anfang groß, am Ende ein Punkt.'),
      sterne('w9stern', 'Sternbild der Riesen', 3, 'Ein riesiges Bild! Denk an die Umschalttaste bei den großen Buchstaben.'),
      probe('w9m9', 'Sätze im Dunkeln', 'saetze', 4, 'Tarnkappe auf! Satz für Satz.'),
      boss('w9boss', 'Brummbart, der Riese', 'saetze', 4, 'Achte auf Groß und Klein!'),
    ],
  },
  {
    id: 'w10',
    name: 'Schloss Wirrwarr',
    farbe: '#ff7a90',
    landschaft: 'schloss',
    intro: [
      T('Da ist es: das Schloss von Graf Wirrwarr. Fast alle Tasten leuchten schon wieder!'),
      T('Es fehlen nur noch vier Zeichen: Y und der Bindestrich, das Fragezeichen und das Ausrufezeichen. Dann bist du bereit.'),
    ],
    boss: {
      name: 'Graf Wirrwarr',
      form: 'count',
      farbe: '#c08cff',
      intro: [
        B('Ha! Du hast es bis zu mir geschafft? Meinen Buchstabensturm besiegt niemand!'),
        T('Du kennst jetzt alle Tasten. Deine zehn Finger schaffen das – ich glaube an dich!'),
      ],
      outro: [],
    },
    missions: [
      neu('w10m1', 'Y und der Strich', 'Die letzten zwei Tasten: Y unten links und der Bindestrich unten rechts. Beide gehören den kleinen Fingern.', ['y', '-']),
      m('w10m2', 'Am Schlosstor', 'saetze', 2, 'Sätze mit Y und Bindestrich. Lies jeden Satz erst in Ruhe!'),
      flug('w10m3', 'Funkenflug um die Türme', 3, 'Y und der Strich fliegen ganz außen. Die kleinen Finger fangen sie!'),
      m('w10m4', 'Die lange Treppe', 'saetze', 4, 'Stufe für Stufe, Satz für Satz.'),
      neu('w10m5', 'Fragen und Rufen', 'Das Fragezeichen liegt auf der ß-Taste, das Ausrufezeichen auf der 1. Für beide brauchst du die Umschalttaste ⇧.', ['?', '!']),
      m('w10m6', 'Wer da?', 'saetze', 2, 'Jetzt kommen Fragen und Ausrufe dazu.'),
      weg('w10m7', 'Der letzte Laternenweg', 3, 'Ein letztes Mal Licht ins Dunkel bringen – mit Fragezeichen und Ausrufezeichen!'),
      m('w10m8', 'Der Thronsaal', 'saetze', 4, 'Sätze mit allen Zeichen. Du kannst das!'),
      sterne('w10stern', 'Das letzte Sternbild', 3, 'Ein letztes Bild fehlt noch am Himmel. Du kennst jetzt jede Taste!'),
      probe('w10m9', 'Die letzte Probe', 'saetze', 4, 'Hinter dieser Tür wartet Graf Wirrwarr. Bist du bereit?'),
      boss('w10boss', 'Graf Wirrwarr', 'saetze', 4, 'Zeig ihm, was deine zehn Finger können!'),
    ],
  },
];

// ---------------------------------------------------------------------------------------------

const FLAT = [];
WORLDS.forEach((world, worldIndex) => {
  world.missions.forEach((mission, index) => {
    mission.world = world;
    mission.worldIndex = worldIndex;
    mission.index = index;
    FLAT.push(mission);
  });
});

export const allMissions = () => FLAT;
export const findMission = (id) => FLAT.find((x) => x.id === id) || null;

export function nextMission(id) {
  const i = FLAT.findIndex((x) => x.id === id);
  return i >= 0 && i < FLAT.length - 1 ? FLAT[i + 1] : null;
}

export function previousMission(id) {
  const i = FLAT.findIndex((x) => x.id === id);
  return i > 0 ? FLAT[i - 1] : null;
}

/** Everything the child can type once this mission's new keys are included. */
export function knownKeys(id) {
  const known = new Set([' ']);
  for (const mission of FLAT) {
    mission.neu.forEach((k) => known.add(k));
    if (mission.id === id) break;
  }
  return known;
}

/**
 * Keys this mission should lean on: its own new keys, else the pair learned last in its world.
 * The constellation, the rehearsal and the boss lean on everything new in the world.
 */
export function focusKeys(mission) {
  if (mission.neu.length) return mission.neu;
  const missions = mission.world.missions;
  const sofar = missions.slice(0, missions.indexOf(mission) + 1).filter((x) => x.neu.length);
  if (mission.boss || mission.probe || mission.spiel === 'sterne') return sofar.flatMap((x) => x.neu);
  return sofar.at(-1)?.neu ?? [];
}
