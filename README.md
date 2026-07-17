# Kleinanzeigen-Verkaufsmanager

Eine einfache lokale Web-App zur Verwaltung von Kleinanzeigen-Verkäufen. Die App funktioniert offline, braucht keine Anmeldung und speichert alle Daten im LocalStorage des Browsers.

## Starten

1. Öffne den Ordner `kleinanzeigen-verkaufsmanager`.
2. Öffne die Datei `index.html` per Doppelklick im Browser.
3. Lege deinen ersten Artikel über `Artikel anlegen` an.

## Veröffentlichung auf Vercel

Dieses Projekt ist eine statische Website. Vercel kann den Ordner direkt veröffentlichen.

- Framework Preset: `Other`
- Build Command: leer lassen
- Output Directory: leer lassen
- Install Command: leer lassen

## Benutzen

- Artikel können angelegt, bearbeitet, dupliziert und gelöscht werden.
- Das Dashboard zeigt aktive Anzeigen, erwarteten Erlös, Verkäufe und Durchschnittspreise.
- Bei Status `Verkauft` erscheinen zusätzliche Felder für Verkaufspreis, Versandkosten, Kosten und Verkaufsdatum.
- Nachrichtenvorlagen können per Button in die Zwischenablage kopiert werden.
- Über `JSON exportieren`, `CSV exportieren` oder `Sicherungskopie` kannst du deine Daten sichern.
- Über `Datei importieren` kannst du eine zuvor exportierte JSON- oder CSV-Datei wieder einlesen.

## Wichtiger Hinweis

Die Daten liegen nur in dem Browser, in dem du die App benutzt. Erstelle regelmäßig eine Sicherungskopie, wenn dir die Daten wichtig sind.
