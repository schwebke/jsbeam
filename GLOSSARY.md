# JBeam

The language of plane frame and truss analysis as used by JBeam and its web port JSBeam. Both applications share this domain.

## Structure

**Node**:
A point in the X/Z plane where **Elements** connect, and where supports and nodal forces act.

**Element**:
A straight member joining two **Nodes**: a **Truss**, an **EB Beam** or an **EBS Beam**.
_Avoid_: Beam as the general term, since a **Truss** is not a beam

**Truss**:
An **Element** that carries normal force only.

**EB Beam**:
An **Element** that carries bending and normal force, without shear deformation (Euler-Bernoulli).

**EBS Beam**:
An **Element** like the **EB Beam**, but with shear deformation.
_Avoid_: Timoshenko beam

**Sectional Values**:
The stiffnesses of an **Element**: EA (axial), EI (bending) and **GAs** (shear), as far as its type has them.
_Avoid_: Material

**GAs**:
The shear stiffness of an **EBS Beam**.
_Avoid_: GA

**Distributed Load**:
A load along an **EB Beam** or **EBS Beam**, varying linearly from start to end: `vi`, `vk` across the axis and `ni`, `nk` along it. Always lower case.
_Avoid_: `Vi`, `Vk`, `Ni`, `Nk`, which are **Stress Resultants**

## Results

**Stress Resultant**:
An internal force of an **Element**: normal force N, shear force V or moment M. The end values `Ni`, `Vi`, `Mi`, `Nk`, `Vk`, `Mk` start with an upper case letter.
_Avoid_: `vi`, `vk`, `ni`, `nk`, which are **Distributed Loads**

**Eigenmode**:
A free vibration shape of the structure together with its frequency, found by modal analysis.
_Avoid_: Mode

## Interaction

**Tool**:
What a click in the drawing area currently does, such as select, move or add an **Element**.
_Avoid_: Mode

## Keeping models

**Current Work**:
The model being edited, including changes not yet saved to a **Stored Model**.
_Avoid_: Working copy, draft

**Stored Model**:
A model kept under a name, which changes only when the user saves.
_Avoid_: File, which is what upload and download deal with
