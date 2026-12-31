# Nodes

Use {icon:node-free}, {icon:node-r} or the items of the *Node* menu to insert nodes. In the
menu, you can already choose the support conditions:

| Name | Support condition |
| --- | --- |
| *r* | rotation constrained |
| *x* | horizontal displacement constrained |
| *z* | vertical displacement constrained |

The symbols of the nodes:

{figure:nodes}

You can also change the support conditions later, in the dialog for the properties. It also has
the coordinates (*X*, *Z*), the nodal loads (*Force X*, *Force Z*, *Moment*) and the label.
The Z axis points down.

The label is the name of the node in the drawing and in the results. If there are objects with a
label, only those appear in [exported results](results.md#exporting-results).

> **Caution:** The rotation of nodes that are only connected to truss elements must be
> constrained, because otherwise the system is kinematic.
