// Word material for the exercises. The generator only picks entries the child can already type.
//
// WORDS holds no nouns on purpose: before the Shift key is learned everything is lower case,
// and a child of eight should never see a noun spelled "haus".

const list = (s) => s.trim().split(/\s+/);

export const WORDS = list(`
da das dass als all falls ja lass las fad öd lala jaja
es je sie die sei seid eile alle edel fies lila lies lese fiel lief leid dies diese dieses jede jedes leise ideal
der er du dir rufe laufe leer klar auf aus sauer leider jeder euer eure rief faul frei fair raus darf drauf darauf daraus lauf kaufe rede reise fahre fuhr
geh gehe gerade hell her hier ihr ihre sah sehr sieh hilf helfe half gar sag sage lag liege fliege frage jage ruhig eilig hurra heraus herauf daher ehe eher aha her huhu glaube
ist hat hatte gut alt kalt laut jetzt zu zur zieht zeigt zart tief treu teuer fast fest erst erste heute hart satt seit statt steht sieht geht ruft rate reite reitet redet lustig artig fertig
kurz zuerst zuletzt zieh stets stark steil still zittert trage tritt trifft sitzt sitze heizt glitzert kitzelt kratzt saust tut gleitet leitet rettet sagte fragte half kaufte reiste hallt haltet fliegt liegt
und nun nie nein neu nah nass nett nur an in ein eine einer eins bin bist sind bei bis bald bitte braun bunt blau bleib bleibt beide breit lieb gelb gib gibt hab habe haben heben eben neben ab aber
bringt brennt innen unten hinten hin hinter unter dann denn den denen dein deine sein seine kein keine klein kleine fein kann kennt anders eng genau gern gerne gesund ganz glatt hundert tausend zehn neun drei
nahe nennt rennt rund bisher bereit besser beste bitter blank daneben ebenfalls selber sieben elf leben lesen reden laufen rufen sagen fragen geben gehen sehen stehen liegen legen tragen trinken denken danken
finden singen tanzen sitzen essen bauen raten reiten helfen regnet lernen lernt lange langsam
mit mir mein meine mehr mal man im am um vier viel viele immer nimm nimmt kam kamen mutig muss musst malen malt merkt mag magst meist miteinander zusammen einmal niemals damit darum brav
ich dich mich sich auch nach nicht nichts acht sechs sechzehn schnell schlau schief scharf schade schmal schlimm schmeckt schreibt schreit schau schaut lacht macht mache machen sucht suchen braucht
richtig endlich leicht gleich reich frech frisch sicher herzlich freundlich ehrlich manchmal einfach euch durch dicht dick dunkel schicken backen lecker vielleicht leuchtet
so wo oder ob oben ohne oft vor von vom voll schon noch doch dort rot froh toll hoch komm kommt kommen konnte soll sollen will wollen wir was wer wie wieder wann warum war waren warm weil weit weiter
wenig wenn weich wild wohin woher wohl wohnt wunderbar zwei zwanzig etwas sowieso also los holt hofft lobt folgt kocht rollt wartet winkt weint wischt wirft schwer schwarz schwimmt zwischen sofort
morgen vorne vorbei hervor wovon worauf jawohl hallo
prima plus platt per pur paar putzt packt passt pfeift piept plaudert spielt spielen springt spricht spitz super knapp schnappt klappt tippt tippen quer quakt quiekt bequem quietscht
extra exakt fix mixt boxt hext
für über fünf früh grün kühl müde dünn natürlich glücklich zurück darüber dafür übrig hübsch müssen können möchte hört schön böse später spät wäre hätte fährt läuft schläft fällt hält ähnlich
nämlich während ungefähr täglich zählt erzählt zwölf plötzlich hüpft
groß heiß weiß süß draußen außen außer fleißig heißt beißt reißt gießt grüßt schließt größer
typisch hey okay
`);

export const NOUNS = list(`
Haus Maus Hund Katze Ball Baum Blume Buch Schule Freund Freundin Mama Papa Oma Opa Kind Kinder Auto Bus Zug Rad Fahrrad Roller
Apfel Birne Banane Brot Butter Milch Wasser Saft Kuchen Eis Pizza Nudeln Sonne Mond Stern Wolke Regen Schnee Wind Himmel Wald Wiese See Meer Berg Insel Garten
Tier Pferd Kuh Schaf Ente Vogel Fisch Frosch Igel Fuchs Hase Tiger Zebra Affe Elefant Drache Ritter Hexe Zauberer Pirat Schatz Burg Schloss
Tasche Stift Heft Tafel Tisch Stuhl Bett Lampe Fenster Tastatur Finger Hand Daumen Nase Ohr Auge Spiel Lied Musik Farbe Bild Zahl Wort Satz Name
Tag Nacht Abend Woche Jahr Sommer Winter Ferien Geburtstag Geschenk Abenteuer Held Heldin Rakete Roboter Computer Taxi Quark Qualle Quatsch
Dose Dach Gabel Glas Gras Rose Reise Erde Feder Feuer Fee Welle Wurm Wal Tor Turm Tee Chor Clown Vase Vater Bruder Schwester Qual Xaver Ast Esel Sack Seil Decke
Jacke Kiste Kerze Licht Luft Loch Hut Hose Nest Nuss Mut Mund Pilz Puppe Zahn Zelt Ziege Ufo Uhr Ofen Obst Idee
Fuß Spaß Straße Käse Bär Löwe Mädchen Glück Tür Schlüssel Brücke Gemüse Übung Öl Ärmel Träne Höhle Mütze Flöte Kröte König
Baby Pony Teddy Hobby Party Handy Yak Pyramide Zylinder System
`);

/** Real words with a hyphen, for practising the hyphen key. */
export const HYPHENS = list(`
U-Boot U-Bahn S-Bahn T-Shirt E-Mail O-Saft X-Beine O-Beine Ping-Pong Hula-Hoop
schwarz-weiß rot-weiß blau-gelb süß-sauer
`);

export const SENTENCES = [
  'Der Hund spielt im Garten.',
  'Ich mag meine Schule.',
  'Die Sonne scheint hell.',
  'Wir fahren heute mit dem Rad.',
  'Oma backt einen leckeren Kuchen.',
  'Der kleine Igel schläft im Laub.',
  'Meine Finger kennen jeden Weg.',
  'Tika leuchtet in der Nacht.',
  'Im Wald wohnt ein schlauer Fuchs.',
  'Ich übe jeden Tag ein bisschen.',
  'Der Drache hat Angst vor Mäusen.',
  'Mama, Papa und ich essen Pizza.',
  'Heute regnet es, aber morgen scheint die Sonne.',
  'Am Abend lese ich ein spannendes Buch.',
  'Die Katze jagt den bunten Ball.',
  'Zehn Finger sind ein starkes Team.',
  'Graf Wirrwarr mag keine Ordnung.',
  'Wer übt, wird jeden Tag besser.',
  'Der Zug fährt pünktlich ab.',
  'Im Sommer schwimmen wir im See.',
  'Mein Freund kann gut Fußball spielen.',
  'Die Hexe mixt einen Zaubertrank.',
  'Das Pony frisst gern Äpfel.',
  'Ein Yak lebt hoch oben im Gebirge.',
  'Der Pirat sucht einen Schatz.',
  'Die Qualle schwimmt quer durch das Meer.',
  'Fehler sind nicht schlimm.',
  'Langsam und richtig ist besser als schnell und falsch.',
  'Schau auf den Bildschirm, nicht auf die Hände.',
  'Der Roboter tanzt durch das Zimmer.',
  'Der Mond und die Sterne leuchten.',
  'Opa erzählt eine lustige Geschichte.',
  'In den Ferien fahren wir ans Meer.',
  'Mein Teddy sitzt auf dem Bett.',
  'Die U-Bahn fährt unter der Stadt.',
  'Im Sommer trage ich ein T-Shirt.',
  'Im Zelt ist es warm und gemütlich.',
  'Der Clown jongliert mit sechs Bällen.',
  'Xaver spielt Lieder auf der Flöte.',
  'Kannst du schon blind tippen?',
  'Das war ein toller Tag!',
  'Wo ist mein blauer Stift?',
  'Hurra, wir haben es geschafft!',
  'Welche Farbe hat dein Fahrrad?',
  'Vorsicht, der Boden ist glatt!',
  'Tastonien leuchtet wieder!',
  'Wer hat den Schatz versteckt?',
  'Auf die Plätze, fertig, los!',
  'Magst du lieber Hunde oder Katzen?',
];
