# Zehn-Finger-Helden

*A free, open-source touch-typing adventure for children aged 8 and up (German, QWERTZ keyboard).
Runs in the browser, no account, no build step.*

**Das Abenteuer in Tastonien** – ein freies Lernspiel, mit dem Kinder ab 8 Jahren das
Zehn-Finger-Schreiben lernen.

Graf Wirrwarr hat in Tastonien alle Buchstaben durcheinandergewirbelt. Zusammen mit dem
Glühwürmchen Tika bringen die zehn Finger des Kindes Taste für Taste wieder zum Leuchten:
zehn Welten, 110 Stationen, zehn Zwischengegner – gedacht für acht bis neun Wochen mit 10 bis
15 Minuten am Tag.

- Deutsche Tastatur (QWERTZ), Sprache Deutsch
- Flache Lernkurve: höchstens zwei neue Tasten auf einmal, danach drei Stationen nur zum Üben
- Drei Zwischenwelten in jeder Welt, jeweils mit eigener Landschaft: Im Funkenflug fängt Tika
  Funken, auf dem Laternenweg leuchtet das Kind einen dunklen Weg aus, und am Ende entsteht ein
  Sternbild zum Sammeln – alles mit den Tasten, die gerade gelernt wurden
- Sterne gibt es für Genauigkeit, nie für Tempo
- Die Bildschirmtastatur wird in vier Stufen ausgeblendet, bis das Kind blind tippt
- Kein Konto, keine Werbung, keine Datenübertragung – der Spielstand bleibt im Browser
- Kein Build-Schritt, keine Abhängigkeiten

Das ausführliche Konzept steht in [docs/KONZEPT.md](docs/KONZEPT.md).

## Spielen

**Direkt im Browser:** <https://cba-technology.github.io/tenfingerhero/>

Das Spiel ist eine statische Webseite. Lokal starten:

```sh
python -m http.server 8000
```

Dann im Browser <http://localhost:8000> öffnen. (Ein Doppelklick auf `index.html` genügt nicht,
weil Browser JavaScript-Module nur über einen Webserver laden.)

Gebraucht werden ein aktueller Browser (Chrome, Edge, Firefox, Safari) und eine echte Tastatur.

## Aufbau

```
index.html             Startseite, mit Beschreibungstext für Suchmaschinen
vorschau.png           Vorschaubild für geteilte Links
sitemap.xml            für Suchmaschinen
css/style.css          Gestaltung
src/content/de/        Inhalte: Tastaturlayout, Lehrplan mit Geschichte, Wortlisten
src/engine/            Spiellogik ohne Oberfläche: Übungen erzeugen, Tippen auswerten, Funkenflug, Spielstand
src/ui/                Bildschirme, Bildschirmtastatur, Figuren, Landschaften, Töne
tests/                 Tests, laufen im Browser
tools/run_tests.py     startet die Tests in einem Headless-Browser
```

## Mitmachen

Am einfachsten sind Beiträge zu den Inhalten:

- **Wörter und Sätze** in `src/content/de/words.js`. Bitte kindgerecht und in korrekter
  Rechtschreibung. In `WORDS` stehen keine Namenwörter, weil diese Liste schon vor den
  Großbuchstaben benutzt wird.
- **Missionen und Geschichte** in `src/content/de/curriculum.js`.

Tests ausführen (braucht Python 3 und Chrome, Edge oder Chromium):

```sh
python tools/run_tests.py
```

Oder bei laufendem Server <http://localhost:8000/tests/> öffnen. Die Tests prüfen unter anderem,
dass jede Mission nur Zeichen verlangt, die das Kind schon gelernt hat.

Zum Ausprobieren einzelner Stellen gibt es Entwickler-Parameter, die nichts speichern – siehe
`src/dev.js`. Beispiel: `http://localhost:8000/?dev=1&bis=w3m3#/mission/w3m3` öffnet einen Funkenflug, mit `w3m7` einen
Laternenweg, mit `w3stern` ein Sternbild.

## Lizenz

[MIT](LICENSE)
