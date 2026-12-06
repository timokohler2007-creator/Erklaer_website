# Wurfspiel – Erklärseite

Webseite zur Vertiefungsarbeit «Kann ich ein Wurfspiel mit automatischer Punktezählung realisieren?» von Timo Kohler (ELT23, GBC Chur, 2026).

Die Seite zeigt das Erklärvideo mit Kapiteln, erklärt Aufstellen, Bedienung, Spielmodi, Display-Layouts, Einstellungen und die Smartphone-Seite und enthält einen Simulator, der die echte Spiellogik im Browser nachbaut.

## Auf GitHub Pages veröffentlichen

1. Auf github.com ein neues, öffentliches Repository anlegen, zum Beispiel `wurfspiel`.
2. «Add file» → «Upload files» und den **Inhalt** dieses Ordners hochladen (index.html, handy.html, die Ordner img, js, video und die Datei .nojekyll). index.html muss direkt im Hauptordner liegen.
3. Im Repository «Settings» → «Pages» öffnen. Bei «Source» «Deploy from a branch» wählen, Branch `main` und Ordner `/ (root)`, dann «Save».
4. Nach ein bis zwei Minuten ist die Seite unter `https://BENUTZERNAME.github.io/wurfspiel/` erreichbar. Diesen Link als QR-Code in die Doku setzen.

Hinweis: Die Datei `.nojekyll` beginnt mit einem Punkt und ist im Explorer bzw. Finder eventuell ausgeblendet. Sie ist nicht zwingend nötig, verhindert aber, dass GitHub die Dateien umwandelt.

## Das fertige Video einsetzen

1. Das fertige Video als MP4 (H.264) speichern und `erklaervideo.mp4` nennen.
2. Im Repository die Datei `video/erklaervideo.mp4` ersetzen (gleicher Name, gleicher Ordner). GitHub erlaubt beim Hochladen im Browser Dateien bis 25 MB; ein 3-minütiges Video in 1080p mit mittlerer Qualität passt meistens. Sonst das Video etwas kleiner exportieren (zum Beispiel 720p).
3. In `js/site.js` ganz oben anpassen:
   - `VIDEO_IST_TEST = false` (dann verschwindet das Schild «Testvideo»)
   - bei `KAPITEL` die Startzeiten so eintragen, wie sie im fertigen Video sind
   - bei Bedarf `ABWURFDISTANZ`, zum Beispiel `"3 Meter"`
4. Optional: Ein neues Vorschaubild als `img/video-poster.jpg` hochladen (16:9).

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
| video/erklaervideo.mp4 | das Erklärvideo (zurzeit ein Testvideo) |

Der Simulator und die Seite sind mit Hilfe von KI (Claude) entstanden.
