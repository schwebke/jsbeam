# Calculation core

`src/core` holds the model, the calculation, the file format and the output of
results. It runs in the browser and in Node, so it uses neither the DOM nor Node's
modules. `tsconfig.core.json` checks this. Imports are relative and have the
extension `.ts`, as Node runs the source directly.

| File | Content |
| --- | --- |
| `model.ts` | The model: nodes and elements with their inputs |
| `analysis.ts` | Static and modal analysis of a model |
| `element.ts` | Matrices and stress resultants of a single element |
| `deflection.ts` | Deflections along an element |
| `extremes.ts` | Largest and smallest values along an element |
| `mechanism.ts` | Finds out if the structure can move freely |
| `math/` | Matrices, linear equations, eigenvalues |
| `file-format.ts` | Reads and writes model files |
| `messages.ts` | Errors and warnings |
| `rules.ts` | Which values are allowed, shared by files and dialogs |
| `names.ts` | How nodes and elements are named in results |
| `output/` | Results as text, HTML and JSON. `html-classic.ts` writes JBeam's HTML |

```ts
const { model, warnings } = readModel(text)
const { nodes, elements } = calculateStatic(model)
const { eigenmodes } = calculateModal(model)
```

- **Models are never changed.** Every edit produces a new model. Results are
  separate objects and list nodes and elements in the order of the model.
- **Formulas follow JBeam's Java code**, including the names of variables, so that
  both can be compared side by side. Change them only for a reason that belongs in
  [ADR 0001](adr/0001-parity-with-jbeam-except-known-defects.md).
- **Errors and warnings are data**, a `code` with its details, so that they can be
  shown in different languages. `formatMessage` returns the English text, the web
  application has the [German ones](app.md#languages).
  `calculateStatic` and `calculateModal` throw an `AnalysisError`, `readModel` a
  `FileFormatError`.

## Kinematic systems

A structure that can move without deforming has a singular stiffness matrix.
Rounding errors hide this, and large differences in stiffness look similar.
`mechanism.ts` therefore only looks at the geometry: which deformations does a
displacement cause, given supports and hinges?

Usually, several nodes move together, and many different supports would help, or
closing a hinge. Naming one of them would mislead. The error therefore only names
nodes that can move on their own, as no element resists it, such as the rotation
of a node that only trusses connect to. The application selects them. If there
are none, the error only says that the structure is kinematic.

## File format

JSON 1.0, shared with JBeam, which has the
[schema](https://github.com/schwebke/jbeam/blob/master/src/main/resources/jbeam-model-schema.json).
Some fields are named differently than in the [glossary](../GLOSSARY.md). Only
`file-format.ts` knows about that:

| File | Model |
| --- | --- |
| `beams` | `elements` |
| `material` | `sectionalValues` |
| `GA` | `GAs` |
| `internalHinges` with `ni`, `vi`, ... | `hinges` with `Ni`, `Vi`, ... |

Files can use any IDs. When writing, nodes and elements are numbered by position
(`node-1`, `beam-1`), as in JBeam.

## Tests

`npm test` runs the tests in `tests/`.

- `core/reference.test.ts` compares the results with JBeam's, see
  [Reference results](../tests/reference/README.md). Values have to agree to a
  relative 1e-9.
- `core/analysis.test.ts` covers the cases where JSBeam differs from JBeam on
  purpose.
- `core/results-along-elements.test.ts` covers deflections and extreme values. JBeam's
  JSON results do not have them, so they are checked for consistency and against
  textbook formulas.
- The others cover the file format, the output, the CLI and the
  [web application](app.md#tests).
