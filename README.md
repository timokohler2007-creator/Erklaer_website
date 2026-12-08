# Wurfspiel – Erklärseite

Webseite zur Vertiefungsarbeit «Kann ich ein Wurfspiel mit automatischer Punktezählung realisieren?» von Timo Kohler (ELT23, GBC Chur, 2026).

Die Seite zeigt das Erklärvideo mit Kapiteln, erklärt Aufstellen, Bedienung, Spielmodi, Display-Layouts, Einstellungen und die Smartphone-Seite und enthält einen Simulator, der die echte Spiellogik im Browser nachbaut.

## Auf GitHub Pages veröffentlichen

1. Auf github.com ein neues, öffentliches Repository anlegen, zum Beispiel `wurfspiel`.
2. «Add file» → «Upload files» und den **Inhalt** dieses Ordners hochladen (index.html, handy.html, die Ordner img, js, video und die Datei .nojekyll). index.html muss direkt im Hauptordner liegen.
3. Im Repository «Settings» → «Pages» öffnen. Bei «Source» «Deploy from a branch» wählen, Branch `main` und Ordner `/ (root)`, dann «Save».
4. Nach ein bis zwei Minuten ist die Seite unter `https://BENUTZERNAME.github.io/wurfspiel/` erreichbar. Diesen Link als QR-Code in die Doku setzen.

Hinweis: Die Datei `.nojekyll` beginnt mit einem Punkt und ist im Explorer bzw. Finder eventuell ausgeblendet. Sie ist nicht zwingend nötig, verhindert aber, dass GitHub die Dateien umwandelt.

## Das Erklärvideo

Das fertige Erklärvideo liegt als `video/erklaervideo.mp4` bereit (2:13 Minuten, Hochformat 720 × 1280, H.264/AAC, rund 23 MB). Es ist für das Web umgewandelt: Farben von HDR auf normales SDR umgerechnet, Ton auf eine gleichmässige Lautstärke gebracht und ohne Standortdaten aus dem iPhone. Damit lässt es sich auch im Browser hochladen (GitHub erlaubt dort Dateien bis 25 MB).

Die Kapitel stehen in `js/site.js` ganz oben bei `KAPITEL`:

| Zeit | Kapitel |
|---|---|
| 0:00 | Begrüssung |
| 0:09 | Strom und Einschalten |
| 0:28 | Tastfeld an der Seite |
| 0:47 | Fernbedienung |
| 1:03 | Smartphone |
| 1:42 | Ausschalten |
| 1:55 | Abschluss |

Das Vorschaubild `img/video-poster.jpg` ist ein Bild aus dem Video (Hochformat).

## Dateien

| Datei | Inhalt |
|---|---|
| index.html | die Seite mit allen Texten und dem Aussehen |
| js/site.js | Video-Kapitel, Bildergalerie, Simulator (Brett, Display, Bedienbox, Fernbedienung, Smartphone) |
| js/engine.js | Nachbau der Firmware von Main-ESP und Display (nicht anpassen) |
| js/geraete.js | Zeichnungen von Bedienbox und Fernbedienung |
| handy.html | die Smartphone-Seite des Spiels, für den Simulator angebunden |
| img/display | Bilder des Displays, aus dem Simulator erzeugt |
| img/spiel-foto.jpg | Foto des fertigen Spiels |
| img/video-poster.jpg | Vorschaubild des Videos |
| video/erklaervideo.mp4 | das Erklärvideo |

Der Simulator und die Seite sind mit Hilfe von KI (Claude) entstanden.
