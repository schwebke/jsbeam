# Ergebnisse

## Berechnen

Mit {menu:calculate-static} berechnen Sie das Modell. Dies ist nach jeder Änderung des Modells
nötig, um Ergebnisse anzuzeigen.

Dauert eine Berechnung lange, so können Sie sie mit dem Knopf in der Statuszeile oder mit Esc
abbrechen.

Ist das System kinematisch, kann es sich also bewegen, ohne sich zu verformen, so erhalten Sie eine
Fehlermeldung. Liegt es an bestimmten Knoten oder Elementen, so nennt die Meldung sie, und sie
werden in der Zeichnung selektiert.

## Verläufe anzeigen

Mit den Einträgen *... anzeigen* des Menüs *Ergebnis* zeigen Sie Verschiebungen, Momente, Normalkräfte
und Querkräfte an. Streckenlasten werden währenddessen ausgeblendet.

Die Verläufe werden automatisch skaliert. Bei Bedarf passen Sie ihre Größe an, wie unter
[Größe und Skalierung](settings.md#größe-und-skalierung) beschrieben.

## Ergebnisse einzelner Objekte

Wählen Sie {icon:info} oder {menu:info}, und klicken Sie auf einen Knoten oder ein Element, um
seine Ergebnisse als Zahlen zu erhalten. Der Modus „Informationen“ bleibt aktiv, sodass Sie gleich
mit dem nächsten Objekt weitermachen können.

Bei Balken gehören dazu die größte und kleinste Durchbiegung, das größte und kleinste Moment und
die größte und kleinste Querkraft, jeweils mit dem Abstand vom Anfang des Balkens. Um Zahlenwerte
an anderen Stellen zu erhalten, fügen Sie dort zusätzliche Knoten ein, auch wenn sie für das Modell
nicht erforderlich sind.

## Ergebnisse exportieren

Mit {menu:write-text} oder {menu:write-html} erhalten Sie alle Ergebnisse als Zahlen. Es öffnet
sich ein neuer Tab, wo Sie sie herunterladen können.

Die HTML-Seite beginnt mit einer Zeichnung des Modells, die auch die gerade angezeigten Verläufe
enthält.

Gibt es Objekte mit Bezeichner, so sind nur diese enthalten. Hat kein Objekt einen Bezeichner, so
sind alle enthalten, mit den unter [Namen](settings.md#namen) beschriebenen Namen.

Ergebnisse können auch ohne Browser auf der Kommandozeile berechnet werden. Dies ist in der
[Dokumentation für Entwickler](https://github.com/schwebke/jsbeam/blob/main/docs/cli.md)
beschrieben (auf Englisch).
