# Elements

## Truss

{icon:truss} The truss element is a simple bar with hinges at both ends. Loads can only be
applied at the nodes. Besides the label and the mass, only the elongation stiffness *EA* can be
set.

The rotation (*r*) of nodes that are only connected to truss elements must be constrained.

## EB Beam

{icon:ebbeam} The EB beam is an Euler-Bernoulli beam with bending. Shear deformation is not taken
into account. In addition to nodal loads, linearly distributed loads along the beam (*ni*, *nk*)
and across it (*vi*, *vk*) are supported. *i* is the start of the beam and *k* its end.

You can insert arbitrary hinges at both ends of the beam. Use the *... hinge* checkboxes in the
dialog for the properties. Be careful with several hinges, as they can lead to a kinematic system.

## EBS Beam

{icon:ebsbeam} The EBS beam is a Timoshenko beam with shear deformation, which depends on the
shear stiffness *GAs*. Apart from this, it corresponds to the EB beam.
