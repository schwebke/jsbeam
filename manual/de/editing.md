# Bearbeiten

## Selektieren

Um Objekte zu bearbeiten, z. B. zu löschen oder zu verschieben, selektieren Sie sie zuerst. Mit
{icon:select} oder {menu:select} wechseln Sie in den Modus „Selektieren“. Selektierte Objekte
erscheinen blau, und selektierte Knoten haben zusätzlich einen Ring.

Klicken Sie auf ein Objekt, um es der Auswahl hinzuzufügen. Klicken Sie auf ein selektiertes
Objekt, um es aus der Auswahl zu entfernen.

{icon:select-window} oder {menu:select-window} selektiert alle Objekte in einem rechteckigen
Bereich und deselektiert diejenigen, die vorher selektiert waren. Klicken Sie auf zwei Ecken des
Rechtecks, oder ziehen Sie die Maus von einer zur anderen. Im Modus „Selektieren“ genügt es, die
Maus zu ziehen.

Mit Esc heben Sie die Auswahl auf.

## Eigenschaften ändern

{icon:properties} oder {menu:properties} öffnet einen Dialog mit den Eigenschaften der
selektierten Objekte. Die Bedeutung der Eigenschaften ist in den Kapiteln über
[Knoten](nodes.md) und [Elemente](elements.md) erklärt.

Sind mehrere Objekte einer Art selektiert, so gelten die geänderten Eigenschaften für alle, und
die übrigen bleiben, wie sie sind. Bezeichner, Koordinaten und Gelenke gelten nur für das erste
Objekt, das der Dialog nennt. Enthält die Auswahl Objekte verschiedener Art, so erscheint für jede
Art nacheinander ein Dialog.

Schneller geht es mit einem Rechtsklick auf ein Objekt. Er bricht den aktuellen Modus ab und
hebt eine vorherige Auswahl auf.

## Verschieben

Mit {icon:move} oder {menu:move} verschieben Sie die selektierten Objekte. Klicken Sie auf zwei
Punkte, die die Verschiebung festlegen, oder ziehen Sie die Maus vom einen zum anderen. Elemente
bleiben mit einem verschobenen Knoten verbunden.

## Löschen

{icon:delete}, {menu:delete} oder die Taste Entf löscht die selektierten Objekte.

> **Achtung:** Mit einem Knoten werden auch alle Elemente gelöscht, die dort beginnen oder enden.

## Rückgängig machen

{icon:undo} oder {menu:undo} nimmt die letzte Änderung des Modells zurück, und {icon:redo} oder
{menu:redo} stellt sie wieder her. Sie können beliebig weit zurückgehen, bis Sie ein anderes Modell
beginnen oder öffnen oder die Seite neu laden. Wurde ein Modell berechnet, so sind auch seine
Ergebnisse wieder da.

## Tastenkürzel

| Taste | Wirkung |
| --- | --- |
| Strg+Z | Rückgängig |
| Strg+Y oder Strg+Umschalt+Z | Wiederholen |
| Strg+S | Speichern |
| Entf | Selektierte Objekte löschen |
| Esc | Berechnung abbrechen, sonst den aktuellen Modus abbrechen, sonst die Auswahl aufheben |

Auf einem Mac verwenden Sie die Befehlstaste (Cmd) statt Strg.
