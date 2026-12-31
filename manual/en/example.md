# A Simple Example

Given the following system, we look for the clamping moment at node A.

{figure:task}

## Nodes

To start a new model, open JSBeam or use {menu:new} or the toolbar button {icon:new}.

Now insert node A. This node needs to be fully constrained, so use {menu:node-rxz}. Move the
mouse to the position X = -5, Z = 0, which is displayed in the status line, and click
to place the node.

Insert node B in the same way at the position X = 5, Z = 0, but choose {menu:node-z}
this time to select the appropriate support condition.

You can also insert an unconstrained node with {icon:node-free} and edit its support
conditions in the dialog that opens when you right-click the node. The properties of
every node and element can be edited in this way. To insert nodes that are not located
on the current snap grid (e.g. X = 10.125), insert them somewhere and then change their
coordinates in this dialog.

If something goes wrong, take it back with {icon:undo} or {menu:undo}. To delete an
object, select it first: use {icon:select} or {menu:select} to switch to the select
mode, and click on the object. The current mode is displayed in the status line. All
selected objects are displayed in blue. Delete them with {icon:delete} or
{menu:delete}.

## Element

Now that all nodes are there, you can insert the beam. Use {icon:ebsbeam} or
{menu:ebsbeam}. Click on the start node and then on the end node, or drag from one to
the other. While you point at a node, it is highlighted. Once the start node is found,
a line follows the mouse. If there is no node where you click, the status line shows an
error. To stop inserting elements, right-click somewhere or press Escape.

In addition to the EBS beam, a beam with shear deformation, the following elements are
available:

- {icon:ebbeam} EB beam: classic Euler-Bernoulli beam without shear deformation
- {icon:truss} truss: truss element without bending

The EBS beam is the most flexible one and should be preferred.

> **Caution:** If you connect only truss elements to a node, you need to constrain its
> rotation to avoid a kinematic system.

Now the drawing should look like this:

{figure:example-structure}

## Load and Labels

To apply the load, edit the properties of the beam. Select the beam and use
{icon:properties} or {menu:properties}. As a shortcut, right-click the beam.

Enter 5 in the field *vk* of the dialog "Edit EBS Beam". Also enter a name in the field
*Label*, e.g. "Element 1".

Assign the labels "A" and "B" to the two nodes in the same way. Labels are not required,
but they make it easier to find an object in the results.

Now the drawing should look like this:

{figure:example-load}

## Results

The model is complete. Calculate the results with {menu:calculate-static}. The drawing
then shows the displacements:

{figure:example-displacement}

Use {menu:show-displacement} to hide them, and {menu:show-moment} to show the bending
moments:

{figure:example-moment}

The same for the shear forces, with {menu:show-shear-force}:

{figure:example-shear-force}

To get the numbers, use {menu:write-html}. The results open in a new tab, where you can
download or print them. There are three sections: the support reactions, the nodal
displacements and the stress resultants. For this example, they look
[like this](example-results.html).

The clamping moment we are looking for is 29.167 kNm. It is reported as the support reaction
*M* of node A, and with a negative sign as the bending moment *Mi* at the start of Element 1.

Another way to get numbers is the info mode. Choose {icon:info} or {menu:info}, and click
on the node or element you are interested in.

![Results of the beam in the info dialog](images/info.png)

Finally, keep the model with {icon:save} or {menu:save}. Models are saved in your
browser. How to get a file is described in [Keeping Models](keeping-models.md).
