# Chesster

Chesster ist ein deutschsprachiger Schachtrainer für **BanditOle** und Chess.com Rapid mit zehn Minuten Bedenkzeit. Das persönliche Ziel ist der Weg von etwa 500 auf 1500 Elo. Die App verbindet Eröffnungstraining mit Mittelspielaufgaben und Endspielen.

## Online spielen

[Chesster auf GitHub Pages öffnen](https://flobra9-works.github.io/Chesster/). Der Lernfortschritt wird im jeweiligen Browser gespeichert.

Unter **Schachprinzipien** findest du eine Routine für jeden Zug, eine Anleitung zum Variantenrechnen, Figurenwerte und ein Brettbeispiel, an dem du zwei Schlagreihenfolgen vergleichen kannst. [Schachprinzipien öffnen](https://flobra9-works.github.io/Chesster/#schachprinzipien)

## Lokal ausprobieren

Voraussetzung ist Node.js 22 oder neuer mit npm.

```sh
npm ci
npm run dev
```

Öffne [http://localhost:5173](http://localhost:5173). Unter **Lernen** führt dich „Nächster Zug“ durch die Variante. Du kannst einen Zug auch selbst auf dem Brett spielen. Tippe dazu erst die Figur und dann das Zielfeld. Mit der Tastatur wechselst du per Pfeiltasten das Feld und wählst es mit Enter. In **Üben** spielst du deine Farbe aus dem Gedächtnis. Chesster übernimmt die Gegenzüge und dreht das Brett für Aufgaben mit Schwarz.

**Wiederholen** startet eine Runde mit fälligen und neuen Stellungen. In den Trainingsbereichen gilt die Runde für die jeweilige Partiephase. Im Lernfortschritt und im Repertoire kannst du eine gemischte Runde starten. Unter **Lernfortschritt** siehst du abgeschlossene Lektionen, deine Trefferquote beim ersten Versuch und die nächsten Termine. Der Fortschritt wird im lokalen Browserspeicher des jeweiligen App-Hosts gespeichert.

## Eröffnungsauswahl

Das Repertoire enthält fünf Empfehlungen pro Farbe. Für Weiß sind es London-System, Schottische Partie, Läuferspiel, Italienische Partie und Damengambit. Für Schwarz sind es Pirc, Caro-Kann, Offene Spiele mit …e5, Sizilianisch und das Angenommene Damengambit. Die Skandinavische Verteidigung und das Abgelehnte Damengambit bleiben als zusätzliche Varianten verfügbar. Bestehende Lernkarten behalten ihre IDs.

Die statische Auswertung verwendet **6.718 gewertete Lichess-Partien** mit zehn Minuten ohne Zuschlag und einem Lichess-Rating von 400 bis 1.199 auf beiden Seiten. Die Stichprobe enthält die ersten 16 MiB der komprimierten Archive von Juni, August, September, Oktober und November 2026. Nur vollständige Partien innerhalb der Ausschnitte wurden gezählt. Lichess verwendet eine eigene Ratingskala. Auch der Zeitpunkt der Archivstichprobe beeinflusst die Auswahl der Partien. [Lichess Open Database](https://database.lichess.org/)

Für jede untersuchte Eröffnung zählt das Skript die Ergebnisse ab dem angegebenen Zugpräfix. Die Gewinnquote ist der Anteil der Siege für die geübte Farbe. Für die Rangliste braucht eine Zugfolge mindestens 50 Partien. Die untere 95-%-Wilson-Grenze der Gewinnquote gewichtet bei der Rangfolge die Unsicherheit kleiner Stichproben. Bei Schwarz sind vier Antworten auf 1. e4 und eine Antwort auf 1. d4 vorgesehen. Die Werte beschreiben die Stichprobe und erlauben keine Aussage darüber, wie sehr eine Eröffnung dein Rating verändert.

Die Daten lassen sich mit Python 3, `curl` und `zstd` reproduzieren:

```sh
sample_dir="$(mktemp -d)"
for month in 2026-06 2026-08 2026-09 2026-10 2026-11; do
  curl -fL --range 0-16777215 --max-filesize 16777216 \
    "https://database.lichess.org/standard/lichess_db_standard_rated_$month.pgn.zst" \
    -o "$sample_dir/$month.pgn.zst"
done
python3 scripts/opening-stats.py "$sample_dir"/*.pgn.zst > "$sample_dir/opening-stats.json"
cmp "$sample_dir/opening-stats.json" src/training/opening-stats.json
```

## Mittelspiel und Endspiel

- **Mittelspiel** übt sechs Stellungen mit Springergabel, Fesselung, Grundreihenmatt, Damendoppelangriff, ungedeckter Figur und Schachabwehr. Bei mehrzügigen Aufgaben spielt Chesster eine vorgegebene Antwort und lässt dich die Lösung fortsetzen.
- **Endspiel** übt fünf Stellungen zu Opposition, Freibauernrennen, Umwandlung sowie Matt mit Dame und Turm. Die Umwandlungsfigur wird auf dem Brett gewählt. In Mattaufgaben akzeptiert Chesster jeden legalen Zug, der tatsächlich mattsetzt.

## Wie die Wiederholungen funktionieren

- Jede Stellung, in der du am Zug bist, bildet eine Lernkarte. Dein erster Versuch entscheidet über die Wiederholung. Eine legale Abweichung von der geübten Variante oder ein angeforderter Tipp zählt als misslungener Abruf. Ungültige Brettaktionen ändern den Lernstand nicht.
- Ein misslungener Abruf setzt das Intervall zurück. Die Stellung wird nach zehn Minuten erneut fällig. Du kannst sie in der laufenden Übung direkt korrigieren.
- Nach erfolgreichen fälligen Abrufen wächst der Abstand auf 1, 3, 7, 14, 30 und höchstens 60 Tage. Ein vorgezogener korrekter Versuch verlängert das Intervall nicht. Fällige bekannte Stellungen erscheinen in der Runde vor neuen.

Aktiver Abruf und verteiltes Lernen sind durch allgemeine Lernforschung gestützt. Die hier gewählten Intervalle sind eine Heuristik. Für diese App und das konkrete Elo-Ziel wurde im Rahmen dieser Version keine Wirksamkeit gemessen.

- Roediger & Karpicke (2006), *Test-Enhanced Learning*. [DOI](https://doi.org/10.1111/j.1467-9280.2006.01693.x)
- Cepeda et al. (2006), *Distributed Practice in Verbal Recall Tasks*. [DOI](https://doi.org/10.1037/0033-2909.132.3.354)
- Karpicke & Roediger (2008), *The Critical Importance of Retrieval for Learning*. [DOI](https://doi.org/10.1126/science.1152408)

## Architektur

- `src/training/lessons.js` erzeugt mit `chess.js` legale Stellungen, Erklärungen und stabile Karten-IDs aus den Eröffnungsvarianten und FEN-basierten Aufgaben. Bei neuen Varianten eigene IDs vergeben und bestehende Karten-IDs bei Änderungen berücksichtigen.
- `src/training/progress.js` enthält den Zeitplan und das versionierte Speicherformat. `useProgress.js` bindet das Format an `localStorage`.
- `src/analysis/games.js` akzeptiert Einträge aus einem Chess.com-Monatsarchiv und normalisiert 10-Minuten-Rapid-Partien von BanditOle zu PGN, Spielerfarbe sowie FEN vor und nach jedem Zug und UCI-Zügen. Ein späterer Importadapter kann die Archivdaten laden, über die Match-URL deduplizieren und fehlerhafte PGNs separat behandeln. Das Engine-Interface nimmt FEN, Suchtiefe und ein optionales Abbruchsignal entgegen. Ein späterer Stockfish-Web-Worker kann darüber Hauptvariante und Bewertung aus Sicht der Seite am Zug liefern.
- Der Trainer läuft lokal. Live-Partienimport und Stockfish-Anbindung sind vorbereitet und noch nicht integriert.

## Tests und Produktionsbuild

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright baut die Anwendung und testet den Produktionsstand auf Port 4173. Ein bereits installiertes Chromium lässt sich mit `CHESSTER_CHROMIUM=/pfad/zu/chromium npm run test:e2e` verwenden. Zum manuellen Testen des Builds starte nach `npm run build` den Preview-Server mit `npm run preview`.

## GitHub Pages

`npm run build:pages` erstellt den Produktionsbuild für den Pfad `/Chesster/`. GitHub Pages veröffentlicht den Inhalt des Branches `gh-pages` aus dem Stammverzeichnis. Für eine neue Veröffentlichung wird der Inhalt von `dist/` mit einer leeren Datei `.nojekyll` ins Stammverzeichnis dieses Branches übernommen.

## Grafiken und Schriften

- Chessnut-Figuren von Alexis Luengas, Apache 2.0. Aus den SVGs des Lichess-Figurensatzes wurden die PNG-Dateien gerendert. [Originalprojekt](https://github.com/LexLuengas/chessnut-pieces) · [Lizenz](public/pieces/LICENSE.txt)
- DM Sans und Fraunces werden lokal ausgeliefert. [DM Sans SIL Open Font License](public/fonts/OFL-DM-Sans.txt) · [Fraunces SIL Open Font License](public/fonts/OFL-Fraunces.txt)
