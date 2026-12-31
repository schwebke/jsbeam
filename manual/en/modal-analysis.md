# Modal Analysis

## Overview

In addition to the static analysis of displacements and stress resultants, JSBeam also supports a
modal analysis of the system. You get its eigenfrequencies and eigenmodes as a result.

The modal analysis uses the lumped mass method. It is not an exact calculation, but an
approximation that converges to the exact solution with *h*-refinement.

For practical use, this means that you have to subdivide longer beams into several elements. You
should perform at least two calculations with different refinements and compare the results to get
an idea of the accuracy.

## Example

The first eigenmode of a frame, calculated with two refinements:

{figure:modal-coarse} {figure:modal-fine}

The eigenfrequencies of both calculations do not differ very much (2.24 and 2.26 Hz). Higher
eigenmodes need more refinement.

## Input and Calculation

The model is entered in the same way as for a static analysis. Loads have no influence on the
results. The mass per length of the elements can be set in the same dialogs as the sectional
values.

To calculate, use {menu:calculate-modal}.

## Displaying Eigenmodes

Displacements and stress resultants of the eigenmodes are displayed in the same way as for a static
analysis. Their absolute size has no meaning, only their shape.

Use {menu:next-mode} and {menu:previous-mode} to switch between the eigenmodes. The number and the
frequency of the current one are displayed in the status line. The first one has the number 0.

{menu:animate-mode} shows the displacements in motion:

{figure:modal-animation}
