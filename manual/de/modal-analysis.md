# Modale Analyse

## Überblick

Neben der statischen Berechnung von Verschiebungen und Schnittgrößen ist mit JSBeam auch eine
modale Analyse des Systems möglich. Als Ergebnis erhalten Sie seine Eigenfrequenzen und Eigenformen.

Die modale Analyse verwendet die Methode der konzentrierten Massen. Sie ist nicht exakt, sondern
eine Näherung, die durch *h*-Adaption gegen die exakte Lösung konvergiert.

Für den praktischen Einsatz bedeutet dies, dass Sie längere Balken in mehrere Elemente unterteilen
müssen. Rechnen Sie mit mindestens zwei unterschiedlich feinen Unterteilungen und vergleichen Sie
die Ergebnisse, um die Genauigkeit abzuschätzen.

## Beispiel

Die erste Eigenform eines Rahmens, berechnet mit zwei Unterteilungen:

{figure:modal-coarse} {figure:modal-fine}

Die Eigenfrequenzen der beiden Berechnungen stimmen schon recht gut überein (2,24 und 2,26 Hz).
Höhere Eigenformen brauchen feinere Unterteilungen.

## Eingabe und Berechnung

Das Modell wird wie bei der statischen Berechnung eingegeben. Lasten haben keinen Einfluss auf die
Ergebnisse. Die Massenbelegung der Elemente, also ihre Masse pro Länge, stellen Sie in denselben
Dialogen ein wie die Querschnittswerte.

Zur Berechnung wählen Sie {menu:calculate-modal}.

## Eigenformen anzeigen

Verschiebungen und Schnittgrößen der Eigenformen werden wie bei der statischen Berechnung angezeigt.
Ihre absolute Größe hat keine Bedeutung, nur ihre Form.

Mit {menu:next-mode} und {menu:previous-mode} wechseln Sie zwischen den Eigenformen. Nummer und
Frequenz der aktuellen Eigenform werden in der Statuszeile angezeigt. Die erste hat die Nummer 0.

{menu:animate-mode} zeigt die Verschiebungen in Bewegung:

{figure:modal-animation}
