# Editing

## Selecting

To edit objects, e.g. to delete or move them, select them first. Use {icon:select} or
{menu:select} to change to the select mode. Selected objects are displayed in blue, and
selected nodes also have a ring around them.

Click on an object to add it to the selection. Click on a selected object to remove it from
the selection.

{icon:select-window} or {menu:select-window} selects every object in a rectangle, and
deselects those that have been selected before. Click on two corners of the rectangle, or
drag from one to the other. In the select mode, you can simply drag.

Press Escape to clear the selection.

## Changing Properties

{icon:properties} or {menu:properties} opens a dialog with the properties of the selected
objects. The meaning of the properties is explained in the chapters on
[nodes](nodes.md) and [elements](elements.md).

If several objects of one kind are selected, the properties you change are applied to all of
them, and the others stay as they are. Labels, coordinates and hinges are only applied to the
first object, which the dialog names. If the selection contains several kinds of objects,
there is one dialog after the other.

As a shortcut, right-click an object to edit it. This cancels the current mode and any
selection you have made before.

## Moving

To move the selected objects, use {icon:move} or {menu:move}. Click on two points that define
the displacement, or drag from one to the other. Elements that are connected to a moved node
stay connected.

## Deleting

{icon:delete}, {menu:delete} or the Delete key deletes the selected objects.

> **Caution:** Deleting a node also deletes every element that starts or ends there.

## Undoing

{icon:undo} or {menu:undo} takes back the last change of the model, and {icon:redo} or
{menu:redo} restores it. You can go back as far as you like, until you start or open another
model or reload the page. If a model has been calculated, its results come back, too.

## Keyboard Shortcuts

| Key | Effect |
| --- | --- |
| Ctrl+Z | Undo |
| Ctrl+Y or Ctrl+Shift+Z | Redo |
| Ctrl+S | Save |
| Delete | Delete the selected objects |
| Escape | Cancel the calculation, or else the current mode, or else clear the selection |

On a Mac, use the Command key instead of Ctrl.
