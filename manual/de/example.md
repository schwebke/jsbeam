# Ein einfaches Beispiel

Gegeben ist das folgende System. Gesucht ist das Einspannmoment am Knoten A.

{figure:task}

## Knoten

Um ein neues Modell zu beginnen, öffnen Sie JSBeam oder wählen Sie {menu:new} oder {icon:new}
in der Werkzeugleiste.

Fügen Sie nun den Knoten A ein. Da es sich um eine Volleinspannung handelt, wählen Sie
{menu:node-rxz}. Fahren Sie mit der Maus zur Position X = -5, Z = 0, die in der Statuszeile
angezeigt wird, und klicken Sie, um den Knoten zu setzen.

Fügen Sie den Knoten B genauso an der Position X = 5, Z = 0 ein. Da es sich um ein
einwertiges, vertikales Auflager handelt, wählen Sie diesmal vorher {menu:node-z}.

Alternativ können Sie mit {icon:node-free} einen freien Knoten einfügen und seine
Auflagerbindungen in dem Dialog festlegen, der sich bei einem Rechtsklick auf den Knoten
öffnet. Die Eigenschaften aller Knoten und Elemente können so bearbeitet werden. Knoten, die
nicht auf dem Fangraster liegen (z. B. X = 10,125), fügen Sie an beliebiger Stelle ein und
ändern dann ihre Koordinaten in diesem Dialog.

Wenn etwas schiefgeht, machen Sie es mit {icon:undo} oder {menu:undo} rückgängig. Um ein
Objekt zu löschen, selektieren Sie es zuerst: Wechseln Sie mit {icon:select} oder
{menu:select} in den Modus „Selektieren“ und klicken Sie das Objekt an. Der aktuelle Modus wird
in der Statuszeile angezeigt. Alle selektierten Objekte erscheinen blau. Mit {icon:delete}
oder {menu:delete} werden sie gelöscht.

## Element

Da nun alle Knoten vorhanden sind, können Sie den Balken einfügen. Wählen Sie {icon:ebsbeam}
oder {menu:ebsbeam}. Klicken Sie erst auf den Anfangs- und dann auf den Endknoten, oder ziehen
Sie die Maus vom einen zum anderen. Der Knoten unter dem Mauszeiger wird hervorgehoben. Sobald
der Anfangsknoten gefunden ist, folgt eine Linie der Maus. Wenn sich dort, wo Sie klicken, kein
Knoten befindet, erscheint in der Statuszeile eine Fehlermeldung. Um das Einfügen von Elementen
zu beenden, klicken Sie mit der rechten Maustaste oder drücken Sie Esc.

Neben dem EBS Balken, einem Balken mit Berücksichtigung der Schubverzerrung, stehen folgende
Elemente zur Verfügung:

- {icon:ebbeam} EB Balken: klassischer Euler-Bernoulli-Balken ohne Berücksichtigung der
  Schubverzerrung
- {icon:truss} Stab: Fachwerkstab, der nur Normalkräfte aufnimmt

Der EBS Balken ist der allgemeinste Fall und sollte in der Regel verwendet werden.

> **Achtung:** Schließen an einen Knoten nur Stäbe an, so müssen Sie seine Verdrehung
> festhalten. Ansonsten ist das System kinematisch.

Nun sollte die Zeichnung so aussehen:

{figure:example-structure}

## Belastung und Bezeichner

Um die Streckenlast einzugeben, bearbeiten Sie die Eigenschaften des Balkens. Selektieren Sie
ihn und wählen Sie {icon:properties} oder {menu:properties}. Schneller geht es mit einem
Rechtsklick auf den Balken.

Geben Sie im Dialog „EBS Balken bearbeiten“ in das Feld *vk* den Wert 5 ein. Tragen Sie außerdem
in das Feld *Bezeichner* einen Namen ein, z. B. „Element 1“.

Geben Sie den beiden Knoten auf die gleiche Weise die Bezeichner „A“ und „B“. Bezeichner sind
nicht notwendig, aber mit ihnen findet man ein Objekt leichter in den Ergebnissen wieder.

Nun sollte die Zeichnung so aussehen:

{figure:example-load}

## Ergebnisse

Das Modell ist damit vollständig. Berechnen Sie die Ergebnisse mit {menu:calculate-static}. Die
Zeichnung zeigt dann die Verschiebungsfigur:

{figure:example-displacement}

Mit {menu:show-displacement} blenden Sie sie aus, und mit {menu:show-moment} den Momentenverlauf
ein:

{figure:example-moment}

Den Querkraftverlauf erhalten Sie entsprechend mit {menu:show-shear-force}:

{figure:example-shear-force}

Die Zahlenwerte erhalten Sie mit {menu:write-html}. Die Ergebnisse öffnen sich in einem neuen
Tab, wo Sie sie herunterladen oder drucken können. Es gibt drei Abschnitte: die
Auflagerkräfte, die Knotenverschiebungen und die Schnittgrößen. Für dieses Beispiel sehen sie
[so aus](example-results.html).

Das gesuchte Einspannmoment beträgt 29,167 kNm. Es ist als Auflagerkraft *M* am Knoten A
abzulesen, und mit negativem Vorzeichen als Biegemoment *Mi* am Anfang von Element 1.

Zahlenwerte erhalten Sie auch im Modus „Informationen“. Wählen Sie {icon:info} oder {menu:info}, und
klicken Sie auf den Knoten oder das Element, für das Sie sich interessieren.

![Ergebnisse des Balkens im Dialog des Modus „Informationen“](images/info.png)

Speichern Sie das Modell zum Schluss mit {icon:save} oder {menu:save}. Modelle werden in Ihrem
Browser gespeichert. Wie Sie eine Datei erhalten, steht im Kapitel
[Modelle aufbewahren](keeping-models.md).
