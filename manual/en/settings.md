# Settings

## Sectional Values

Newly inserted elements get default values for their sectional values (*EA*, *EI* and
*GAs*) and their mass. To change these defaults, use {menu:sectional-values}. Existing
elements stay as they are.

## Visible Grid and Snap Grid

The drawing shows a grid of points for orientation. The distance between two points can
be set with {menu:snap-and-grid} in the field *Visible grid*. This grid has no influence
on the insertion of new objects.

The field *Snap grid* sets the distance between the points of the invisible snap grid.
New nodes can only be placed on these points, and objects are moved by multiples of this
distance. The status line shows the position on the snap grid.

To switch off one of the grids, enter 0 in its field.

When you select an object, you may click a few pixels beside it. The field *Check radius*
sets this tolerance.

## Size and Scale

Use {menu:view} to change the size of the displayed symbols and the scale of the result
curves.

*Base size* is the basic measure in pixels for the display of nodes, supports, loads and
so on. It changes the size of all symbols.

The scales of the result curves are set automatically, so that the largest value fits the
size of the structure. To set them yourself, enter a value in one of these fields:

- *displacement scale*
- *moment scale*
- *normal force scale*
- *shear force scale*

This switches off *automatic result scales* for all four of them. Use your own scales to
compare the curves of different load cases or models. Switch *automatic result scales* on
again to return to automatic scaling.

## Zoom

{icon:zoom-in} or {menu:zoom-in} and {icon:zoom-out} or {menu:zoom-out} change the zoom of
the drawing.

{icon:show-all} or {menu:show-all} fits the entire structure into the drawing area.

{icon:zoom-window} or {menu:zoom-window} zooms into a rectangle. Click on two of its
corners, or drag from one to the other.

{icon:pan} or {menu:pan} moves the drawing without changing the zoom. Click on two points,
or drag.

You can also turn the mouse wheel to zoom in and out around the mouse pointer, and drag with
the middle or right mouse button to move the drawing. This works in every mode.

## Names

Results and messages call objects without a label `node-1` or `beam-3`, by their position in
the model. {menu:show-names} displays these names in the drawing.

## Language and Theme

The *Preferences* menu also has the language of JSBeam and its theme, light or dark. "As in
system" follows the setting of your computer.
