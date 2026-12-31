# Elemente

## Stab

{icon:truss} Der Stab ist ein einfacher Fachwerkstab mit Gelenken an beiden Enden. Er kann nur in
den Knoten belastet werden. Neben dem Bezeichner und der Massenbelegung kann nur die
Dehnsteifigkeit *EA* eingestellt werden.

Bei Knoten, an die nur Stäbe anschließen, muss die Verdrehung (*r*) festgehalten werden.

## EB Balken

{icon:ebbeam} Der EB Balken ist ein Euler-Bernoulli-Balken, also ein Biegebalken ohne
Berücksichtigung der Schubverzerrung. Neben Knotenlasten sind auch linear verteilte Längslasten
(*ni*, *nk*) und Querlasten (*vi*, *vk*) möglich. *i* ist der Anfang des Balkens und *k* sein
Ende.

An beiden Enden des Balkens können Sie beliebige Gelenke einfügen. Dazu dienen die Kästchen
*... Gelenk* im Dialog für die Eigenschaften. Seien Sie vorsichtig mit mehreren Gelenken, denn sie
können zu einem kinematischen System führen.

## EBS Balken

{icon:ebsbeam} Der EBS Balken ist ein Timoshenko-Balken, also ein Biegebalken mit Berücksichtigung
der Schubverzerrung. Diese hängt von der Schubsteifigkeit *GAs* ab. Ansonsten entspricht er dem
EB Balken.
