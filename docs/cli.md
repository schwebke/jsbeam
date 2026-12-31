# Command line interface

Calculates a model file without the web application. Needs Node 24 and a checkout
of this repository. There is nothing to install or build.

```bash
node cli/jsbeam.ts model.json                                # text on the console
node cli/jsbeam.ts --show-all model.json                     # include items without a label
node cli/jsbeam.ts -f html -o results.html model.json
node cli/jsbeam.ts -f json -a modal model.json > modes.json  # all eigenmodes
```

`node cli/jsbeam.ts --help` lists all options. They are the same as those of
JBeam's CLI, plus the format `html-classic`. Model files can be compressed (`.json.gz`).

If something is wrong with the arguments or the model, the CLI writes a message to
standard error and ends with exit code 1.

## Text and HTML

Text is the same as JBeam's output in English, with three decimals.

HTML is the page that the web application exports, in English and in light colours.
Its drawing shows the loads, or the displacement for modal analysis.
`-f html-classic` writes JBeam's HTML instead. The tests use it for the comparison
with JBeam.

Only nodes and elements with a label are included, unless `--show-all` is given. If
nothing has a label, HTML includes everything, too. Modal analysis shows the first
eigenmode only.

## JSON

Full precision, all nodes and elements, all eigenmodes and the element matrices.
The format is described in JBeam's
[json-results.md](https://github.com/schwebke/jbeam/blob/master/doc/architecture/json-results.md).
JSBeam's results differ in two points:

- Support reactions include loads applied in a constrained direction.
- `eigenmodes` only has the meaningful ones, as many as there are global degrees of
  freedom with mass. `dofCount` still counts all degrees of freedom.

[ADR 0001](adr/0001-parity-with-jbeam-except-known-defects.md) has the reasons.
