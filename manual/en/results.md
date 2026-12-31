# Results

## Calculating

Use {menu:calculate-static} to calculate the model. This is necessary after every change of
the model in order to display results.

If a calculation takes long, you can cancel it with the button in the status line or with
Escape.

You get an error message if the system is kinematic, which means that it can move without
deforming. If certain nodes or elements are the reason, the message names them, and they are
selected in the drawing.

## Displaying Curves

Use the *show ...* items of the *Results* menu to display the displacements, moments, normal
forces and shear forces. Distributed loads are hidden in the meantime.

The curves are scaled automatically. If needed, customize their size as described in
[Size and Scale](settings.md#size-and-scale).

## Results of Single Objects

Choose {icon:info} or {menu:info}, and click on a node or an element to get its numerical
results. The info mode stays active, so you can go on with the next object.

For beams, this includes the largest and smallest deflection, moment and shear force, with
their distance from the start of the beam. To get numerical results at other points, insert
additional nodes there, even if they are not needed for the model.

## Exporting Results

Use {menu:write-text} or {menu:write-html} to get all numerical results. They open in a new
tab, where you can download them.

The HTML page starts with a drawing of the model, which also has the curves that are displayed
at the moment.

If there are objects with a label, only those are included. If no object has a label, all of them
are included, with the names described in [Names](settings.md#names).

Results can also be calculated on the command line, without a browser. This is described in the
[documentation for developers](https://github.com/schwebke/jsbeam/blob/main/docs/cli.md).
