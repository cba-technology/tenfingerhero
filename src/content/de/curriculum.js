// The learning path: eight worlds, each roughly one week of play (10–15 minutes a day).
//
// Mission fields
//   neu    keys introduced here. 'SHIFT_R' / 'SHIFT_L' unlock capital letters typed with the
//          left / right hand (Shift is held by the little finger of the other hand).
//   art    'tasten' (drill for new keys) | 'silben' | 'woerter' | 'saetze'
//   hilfe  how much the on-screen keyboard helps – see HELP below and docs/KONZEPT.md
//   boss   true for the world's end fight

/** The four help levels. The keyboard fades out step by step as the child gets safer. */
export const HELP = {
  1: { name: 'Leuchtspur', text: 'Tika leuchtet dir jede Taste vor.' },
  2: { name: 'Landkarte', text: 'Du siehst die Tastatur. Tika leuchtet nur, wenn du Hilfe brauchst.' },
  3: { name: 'Nebel', text: 'Die Buchstaben auf den Tasten sind im Nebel verschwunden. Deine Finger kennen den Weg!' },
  4: { name: 'Tarnkappe', text: 'Die Tastatur ist unsichtbar. Schau nur auf die Wörter!' },
};

const T = (text) => ({ wer: 'tika', text });
const B = (text) => ({ wer: 'boss', text });
const m = (id, titel, art, hilfe, text, neu = []) => ({ id, titel, art, hilfe, text, neu });
const boss = (id, titel, art, hilfe, text) => ({ id, titel, art, hilfe, text, neu: [], boss: true });

export const INTRO = [
  T('Psst! Hallo! Ich bin Tika, das Glühwürmchen.'),
  T('Willkommen in Tastonien, dem Land der Tasten. Auf jeder Taste wohnt hier ein Buchstabe.'),
  T('Aber Graf Wirrwarr hat einen Buchstabensturm losgelassen! Alle Lichter sind aus, und niemand findet mehr seine Taste.'),
  T('Nur zehn Helden können Tastonien retten: deine zehn Finger!'),
  T('Jeder Finger bekommt seine eigenen Tasten. Ich leuchte dir den Weg – so lange, bis deine Finger ihn ganz allein finden.'),
  T('Bist du bereit{name}? Dann los ins Grundreihen-Tal!'),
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
    name: 'Das Grundreihen-Tal',
    farbe: '#7be083',
    intro: [
      T('Das ist das Grundreihen-Tal. Hier sind deine Finger zu Hause.'),
      T('Auf F und J stehen zwei kleine Leuchttürme. Du kannst sie fühlen: Auf diesen Tasten ist ein kleiner Hügel!'),
      T('Von hier starten deine Finger zu jedem Abenteuer – und hierher kommen sie immer wieder zurück.'),
    ],
    boss: {
      name: 'Fussel',
      form: 'fluff',
      farbe: '#b3a4e6',
      intro: [
        B('Hatschi! Ich bin Fussel! Ich puste Nebel auf alle Tasten! Jetzt findest du keinen einzigen Buchstaben mehr!'),
        T('Keine Angst! Tippe die Wörter, dann verliert der Wirrwarr-Zauber seine Kraft. Wörter ganz ohne Fehler wirken doppelt!'),
      ],
      outro: [
        B('Oh! Der Zauber ist weg … Danke, dass du mich befreit hast!'),
        B('Zum Dank schenke ich dir meinen Tarnumhang: Lege ein leichtes Tuch über deine Hände. Dann siehst du die Tasten nicht mehr, und deine Finger lernen den Weg noch schneller.'),
        T('Frag einen Erwachsenen nach einem Geschirrtuch. Das ist ab jetzt dein Tarnumhang!'),
      ],
    },
    missions: [
      m('w1m1', 'Zwei Leuchttürme', 'tasten', 1, 'Lege deine Zeigefinger auf F und J. Die Daumen ruhen auf der langen Leertaste.', ['f', 'j']),
      m('w1m2', 'Die Nachbarn', 'tasten', 1, 'Jetzt kommen die Mittelfinger dazu: D links und K rechts.', ['d', 'k']),
      m('w1m3', 'Vier Freunde', 'silben', 2, 'Jetzt leuchte ich nicht mehr vor. Schau auf die Landkarte, wenn du unsicher bist!'),
      m('w1m4', 'Die Ringfinger', 'tasten', 1, 'Die Ringfinger wachen auf: S links und L rechts.', ['s', 'l']),
      m('w1m5', 'Die Kleinsten', 'tasten', 1, 'Die kleinen Finger sind klein, aber wichtig: A links und Ö rechts.', ['a', 'ö']),
      m('w1m6', 'Erste Wörter', 'woerter', 2, 'Aus Buchstaben werden Wörter! Lass dir Zeit – richtig ist wichtiger als schnell.'),
      m('w1m7', 'Nebel im Tal', 'woerter', 3, 'Huch, Nebel! Die Buchstaben auf den Tasten sind weg. Aber deine Finger wissen, wo sie wohnen.'),
      boss('w1boss', 'Fussel, der Staub-Wirrling', 'woerter', 3, 'Wörter ohne Fehler sind Volltreffer und wirken doppelt!'),
    ],
  },
  {
    id: 'w2',
    name: 'Die Glühwiesen',
    farbe: '#ffe066',
    intro: [
      T('Auf den Glühwiesen wohnen E und I – und gleich daneben R und U.'),
      T('Deine Finger machen einen kleinen Sprung nach oben und hüpfen sofort wieder zurück nach Hause.'),
      T('Hast du deinen Tarnumhang dabei? Lege das Tuch über deine Hände, wenn du dich traust!'),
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
      m('w2m1', 'Sprung nach oben', 'tasten', 1, 'Die Mittelfinger springen nach oben: E links und I rechts. Danach gleich wieder zurück!', ['e', 'i']),
      m('w2m2', 'Wiesenwörter', 'woerter', 2, 'Mit E und I kannst du schon viele echte Wörter schreiben.'),
      m('w2m3', 'Die Zeigefinger klettern', 'tasten', 1, 'Jetzt klettern die Zeigefinger: R links und U rechts.', ['r', 'u']),
      m('w2m4', 'Noch mehr Wörter', 'woerter', 2, 'Schau auf die Wörter, nicht auf deine Hände!'),
      m('w2m5', 'Nebelwiese', 'woerter', 3, 'Der Nebel ist zurück. Vertraue deinen Fingern!'),
      m('w2m6', 'Die Tarnkappe', 'woerter', 4, 'Jetzt wird es spannend: Die Tastatur ist ganz weg! Wenn du nicht weiterweißt, zeige ich sie dir kurz.'),
      boss('w2boss', 'Glibber, der Schleim-Wirrling', 'woerter', 3, 'Volltreffer lassen Glibber schrumpfen!'),
    ],
  },
  {
    id: 'w3',
    name: 'Die Windhöhen',
    farbe: '#5fd6e8',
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
      m('w3m1', 'Schritt zur Mitte', 'tasten', 1, 'G und H liegen in der Mitte. Die Zeigefinger machen einen Schritt zur Seite.', ['g', 'h']),
      m('w3m2', 'Wörter im Wind', 'woerter', 3, 'Die Tasten sind im Nebel – das schaffst du inzwischen locker.'),
      m('w3m3', 'Hoch hinaus', 'tasten', 1, 'T und Z liegen schräg oben. Wieder sind die Zeigefinger dran!', ['t', 'z']),
      m('w3m4', 'Wortwirbel', 'woerter', 3, 'Denk daran: Nach jedem Sprung kehren die Finger nach Hause zurück.'),
      m('w3m5', 'Unsichtbare Wege', 'woerter', 4, 'Tarnkappe auf! Schau nur auf die Wörter.'),
      m('w3m6', 'Sturmtraining', 'woerter', 4, 'Noch eine Runde unter der Tarnkappe. Gleich bist du bereit für Pustefix!'),
      boss('w3boss', 'Pustefix, der Wind-Wirrling', 'woerter', 4, 'Bleib ruhig – Volltreffer zählen doppelt!'),
    ],
  },
  {
    id: 'w4',
    name: 'Die Murmelhöhlen',
    farbe: '#ffa64d',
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
      m('w4m1', 'Hinab in die Höhle', 'tasten', 1, 'B und N liegen unten in der Mitte. Die Zeigefinger strecken sich nach unten.', ['b', 'n']),
      m('w4m2', 'Höhlenwörter', 'woerter', 3, 'Mit N kannst du jetzt richtig viele Wörter schreiben!'),
      m('w4m3', 'Murmeln sammeln', 'tasten', 1, 'V und M liegen direkt unter F und J.', ['v', 'm']),
      m('w4m4', 'Murmelwörter', 'woerter', 3, 'Schön gleichmäßig tippen – wie rollende Murmeln.'),
      m('w4m5', 'C und das Komma', 'tasten', 1, 'Die Mittelfinger tauchen ab: C links und das Komma rechts.', ['c', ',']),
      m('w4m6', 'Echo in der Höhle', 'woerter', 4, 'Tarnkappe auf! Mit C gibt es endlich Wörter wie „ich“ und „auch“.'),
      m('w4m7', 'Im Dunkeln', 'woerter', 4, 'Letzte Übung, bevor Grummel aufwacht.'),
      boss('w4boss', 'Grummel, der Höhlen-Wirrling', 'woerter', 4, 'Volltreffer bringen Licht in die Höhle!'),
    ],
  },
  {
    id: 'w5',
    name: 'Der Wolkenwald',
    farbe: '#6fa0ff',
    intro: [
      T('Im Wolkenwald wachsen die Bäume bis in den Himmel. Hier oben wohnen W und O, Q und P.'),
      T('Jetzt dürfen die Ringfinger und die kleinen Finger klettern. Die sind noch nicht so stark – hab Geduld mit ihnen.'),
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
        T('Der Wolkenwald leuchtet. Jetzt geht es zu den Umlaut-Klippen!'),
      ],
    },
    missions: [
      m('w5m1', 'Kletterpartie', 'tasten', 1, 'Die Ringfinger klettern nach oben: W links und O rechts.', ['w', 'o']),
      m('w5m2', 'Waldwörter', 'woerter', 3, 'So, wo, wie, was – mit W und O geht richtig viel.'),
      m('w5m3', 'Ganz außen', 'tasten', 1, 'Die kleinen Finger strecken sich: Q links und P rechts.', ['q', 'p']),
      m('w5m4', 'Wipfelwörter', 'woerter', 4, 'Tarnkappe auf und los!'),
      m('w5m5', 'X und der Punkt', 'tasten', 1, 'Die Ringfinger tauchen ab: X links und der Punkt rechts.', ['x', '.']),
      m('w5m6', 'Punktlandung', 'woerter', 4, 'Am Ende steht jetzt ein Punkt. Punktlandung!'),
      m('w5m7', 'Über den Wolken', 'woerter', 4, 'Noch eine Runde, dann wartet Flatterich.'),
      boss('w5boss', 'Flatterich, der Wirbel-Wirrling', 'woerter', 4, 'Ruhig bleiben und sauber tippen!'),
    ],
  },
  {
    id: 'w6',
    name: 'Die Umlaut-Klippen',
    farbe: '#f58bd8',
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
      m('w6m1', 'Pünktchen-Buchstaben', 'tasten', 1, 'Ü liegt rechts neben P, Ä rechts neben Ö. Beide tippt der rechte kleine Finger.', ['ü', 'ä']),
      m('w6m2', 'Klippenwörter', 'woerter', 3, 'Für, über, später – jetzt klappen auch diese Wörter.'),
      m('w6m3', 'Das scharfe S', 'tasten', 1, 'Das ß wohnt ganz oben in der Zahlenreihe. Der rechte kleine Finger streckt sich weit nach oben.', ['ß']),
      m('w6m4', 'Große Sprünge', 'woerter', 4, 'Groß, heiß, süß – Tarnkappe auf!'),
      m('w6m5', 'Am Abgrund', 'woerter', 4, 'Noch eine Runde, dann kommt Kleckser.'),
      boss('w6boss', 'Kleckser, der Tinten-Wirrling', 'woerter', 4, 'Jedes saubere Wort wischt einen Klecks weg!'),
    ],
  },
  {
    id: 'w7',
    name: 'Die Riesenberge',
    farbe: '#b48cff',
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
      m('w7m1', 'Groß mit links', 'tasten', 1, 'Halte mit dem rechten kleinen Finger die rechte Umschalttaste ⇧ und tippe den Buchstaben mit der linken Hand.', ['SHIFT_R']),
      m('w7m2', 'Groß mit rechts', 'tasten', 1, 'Jetzt andersherum: Der linke kleine Finger hält die linke Umschalttaste ⇧.', ['SHIFT_L']),
      m('w7m3', 'Namenwörter', 'woerter', 3, 'Namenwörter schreibt man groß: Haus, Hund, Sonne.'),
      m('w7m4', 'Y und der Strich', 'tasten', 1, 'Die letzten zwei: Y unten links und der Bindestrich unten rechts. Beide gehören den kleinen Fingern.', ['y', '-']),
      m('w7m5', 'Erste Sätze', 'saetze', 3, 'Jetzt kannst du ganze Sätze schreiben!'),
      m('w7m6', 'Sätze im Dunkeln', 'saetze', 4, 'Tarnkappe auf! Satz für Satz.'),
      boss('w7boss', 'Brummbart, der Riese', 'saetze', 4, 'Achte auf Groß und Klein!'),
    ],
  },
  {
    id: 'w8',
    name: 'Schloss Wirrwarr',
    farbe: '#ff7a90',
    intro: [
      T('Da ist es: das Schloss von Graf Wirrwarr. Alle anderen Tasten leuchten schon wieder!'),
      T('Es fehlen nur noch zwei Zeichen: das Fragezeichen und das Ausrufezeichen. Dann bist du bereit.'),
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
      m('w8m1', 'Fragen und Rufen', 'tasten', 1, 'Das Fragezeichen liegt auf der ß-Taste, das Ausrufezeichen auf der 1. Für beide brauchst du die Umschalttaste ⇧.', ['?', '!']),
      m('w8m2', 'Schlosstor', 'saetze', 4, 'Jetzt kommen Sätze mit allen Zeichen.'),
      m('w8m3', 'Die lange Treppe', 'saetze', 4, 'Stufe für Stufe, Satz für Satz.'),
      m('w8m4', 'Die letzte Probe', 'saetze', 4, 'Hinter dieser Tür wartet Graf Wirrwarr. Bist du bereit?'),
      boss('w8boss', 'Graf Wirrwarr', 'saetze', 4, 'Zeig ihm, was deine zehn Finger können!'),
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

/** Keys this mission should lean on: its own new keys, else everything new in its world so far. */
export function focusKeys(mission) {
  if (mission.neu.length) return mission.neu;
  const focus = [];
  for (const other of mission.world.missions) {
    focus.push(...other.neu);
    if (other === mission) break;
  }
  return focus;
}
