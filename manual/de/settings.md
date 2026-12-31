# Einstellungen

## Querschnittswerte

Neu eingefügte Elemente erhalten Vorgabewerte für ihre Querschnittswerte (*EA*, *EI* und *GAs*) und
ihre Massenbelegung. Diese Vorgabewerte ändern Sie mit {menu:sectional-values}. Vorhandene Elemente
bleiben, wie sie sind.

## Anzeigenraster und Fangraster

Die Zeichnung ist zur Orientierung mit einem Punktraster hinterlegt. Den Abstand zwischen zwei
Punkten stellen Sie mit {menu:snap-and-grid} im Feld *Anzeigenraster* ein. Dieses Raster hat keinen
Einfluss auf das Einfügen neuer Objekte.

Das Feld *Fangraster* bestimmt den Abstand der Punkte des unsichtbaren Fangrasters. Neue Knoten
können nur auf diese Punkte gesetzt werden, und Objekte werden um Vielfache dieses Abstands
verschoben. Die Statuszeile zeigt die Position auf dem Fangraster.

Um eines der Raster abzuschalten, geben Sie in sein Feld 0 ein.

Beim Selektieren dürfen Sie ein Objekt um einige Pixel verfehlen. Das Feld *Selektionsradius*
bestimmt diese Toleranz.

## Größe und Skalierung

Mit {menu:view} ändern Sie die Größe der angezeigten Symbole und die Skalierung der
Ergebnisverläufe.

Die *Basisgröße* ist das Grundmaß in Pixeln für die Darstellung von Knoten, Auflagern, Lasten usw.
Sie ändert die Größe aller Symbole.

Die Skalierung der Ergebnisverläufe wird automatisch so eingestellt, dass der größte Wert zur Größe
des Tragwerks passt. Um sie selbst festzulegen, geben Sie einen Wert in eines dieser Felder ein:

- *Skalierung Verschiebungsfigur*
- *Skalierung Momentenverlauf*
- *Skalierung Normalkraftverlauf*
- *Skalierung Querkraftverlauf*

Dadurch wird *Ergebnisse automatisch skalieren* für alle vier ausgeschaltet. Mit einer eigenen
Skalierung können Sie die Verläufe verschiedener Lastfälle oder Modelle vergleichen. Schalten Sie
*Ergebnisse automatisch skalieren* wieder ein, um zur automatischen Skalierung zurückzukehren.

## Zoom

{icon:zoom-in} oder {menu:zoom-in} vergrößert die Zeichnung, {icon:zoom-out} oder {menu:zoom-out}
verkleinert sie.

{icon:show-all} oder {menu:show-all} passt das gesamte Tragwerk in den Zeichenbereich ein.

{icon:zoom-window} oder {menu:zoom-window} vergrößert einen rechteckigen Ausschnitt. Klicken Sie auf
zwei seiner Ecken, oder ziehen Sie die Maus von einer zur anderen.

{icon:pan} oder {menu:pan} verschiebt die Zeichnung, ohne ihre Größe zu ändern. Klicken Sie auf zwei
Punkte, oder ziehen Sie die Maus.

Sie können auch das Mausrad drehen, um die Zeichnung um den Mauszeiger herum zu vergrößern und zu
verkleinern, und sie mit der mittleren oder rechten Maustaste verschieben. Das geht in jedem Modus.

## Namen

Ergebnisse und Meldungen nennen Objekte ohne Bezeichner `node-1` oder `beam-3`, nach ihrer Position im
Modell. {menu:show-names} blendet diese Namen in der Zeichnung ein.

## Sprache und Farbschema

Im Menü *Optionen* stellen Sie auch die Sprache von JSBeam und das Farbschema ein, hell oder dunkel.
„Wie im System“ folgt der Einstellung Ihres Computers.
