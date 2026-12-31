# Modelle aufbewahren

## Aktuelles Modell

JSBeam bewahrt das Modell, an dem Sie arbeiten, in Ihrem Browser auf. Es ist also noch da, wenn Sie
die Seite neu laden oder den Browser schließen. Es wird ersetzt, wenn Sie ein anderes beginnen oder
öffnen. Hat es nicht gespeicherte Änderungen, so fragt JSBeam vorher nach.

Der Name des Modells steht oben rechts, zusammen mit einem Hinweis, wenn es nicht gespeicherte
Änderungen gibt.

## Gespeicherte Modelle

{icon:save} oder {menu:save} speichert das Modell unter einem Namen in Ihrem Browser. Wurde es schon
einmal gespeichert, so wird es aktualisiert. {menu:save-as} speichert es unter einem anderen Namen.

{icon:open}, {menu:open} oder ein Klick auf den Namen des Modells zeigt alle gespeicherten Modelle.
Dort können Sie sie öffnen, umbenennen und löschen.

![Die Liste der gespeicherten Modelle](images/stored-models.png)

> **Achtung:** Gespeicherte Modelle gibt es nur in diesem Browser auf diesem Computer. Sie gehen
> verloren, wenn Sie die Daten des Browsers für diese Website löschen. Laden Sie die Modelle
> herunter, die Sie behalten möchten.

*Alle herunterladen* liefert Ihnen alle gespeicherten Modelle in einer einzigen ZIP-Datei.

## Dateien

{icon:download-json} oder {menu:download-json} schreibt das Modell in eine Datei, zum Beispiel als
Sicherung oder zum Weitergeben. {menu:download-json-gz} macht die Datei kleiner.

{icon:upload} oder {menu:upload} öffnet eine Modelldatei. In Ihrem Browser gespeichert wird sie erst,
wenn Sie das Modell speichern.

Dateien enthalten das Modell ohne seine Ergebnisse und ohne die im Kapitel
[Einstellungen](settings.md) beschriebenen Einstellungen.

## Dateien aus JBeam

JSBeam und JBeam 4.1 können ihre JSON-Dateien (`.json` und `.json.gz`) gegenseitig lesen.

Die älteren `.jbm`-Dateien kann JSBeam nicht lesen. Öffnen Sie sie in JBeam 4.1 und speichern Sie sie
als JSON-Datei.
