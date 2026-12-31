# Reference Results

Test models and the results JBeam calculates for them. JSBeam's calculation is
compared with these files, so the tests do not need Java and the expected numbers
cannot change unnoticed.

- `models/`: model files, which can be opened in JBeam
- `results/`: JBeam's results as `<model>.static.json` and `<model>.modal.json`,
  in the format described in JBeam's
  [json-results.md](https://github.com/schwebke/jbeam/blob/master/doc/architecture/json-results.md),
  and for some models as text and HTML (`html-classic` in JSBeam's CLI):
  `<model>.labeled.*` with labeled items only, `<model>.all.*` with all items

## Origin

The results were created with JBeam commit
`c089c1df98a152a383f0d9a9e4cf80e1105853f3` (Java 25, Linux x64). In a JBeam
checkout of that commit, run `mvn clean package`, then here:

```bash
./generate.sh path/to/jbeam
```

Do not edit the results by hand. After adding or changing a model, run the script
again and check that only the results you expect have changed. When using another
JBeam commit, update it above.

## Models

| Model | Covers |
| --- | --- |
| `truss` | Trusses with nodal forces |
| `ebbeam-distributed-loads`, `ebsbeam-distributed-loads` | Each component of the Distributed Load on its own and all together, on Elements in different directions |
| `ebbeam-hinges`, `ebsbeam-hinges` | Each internal hinge on its own and some combinations, with distributed and nodal loads |
| `constraints` | Every combination of constraints, with loads on constrained directions, a non-ASCII label, and optional fields left out |
| `mixed-frame`, `mixed-frame-loaded` | All Element types in one structure, without and with Distributed Loads |
| `coinciding-frequencies` | Two identical cantilevers, so every frequency occurs twice |
| `steel-frame` | Magnitudes as they occur in N, m and kg |
| `example-frame`, `example-tutorial1` | JBeam's own examples |

In the `ebsbeam` models GAs is low enough for shear to make a clear difference.

## What to know when comparing

- **Loads on constrained directions** are not part of JBeam's support reactions,
  but of JSBeam's. In static results, subtract the nodal load from JBeam's reaction
  before comparing.
- **Eigenmodes without mass**: rotations have no mass, so only as many eigenmodes
  are meaningful as there are global degrees of freedom with mass. They come
  first. The others are rounding errors, with a frequency that is `null` or very
  high. JSBeam leaves them out.
- **Coinciding frequencies**: the eigenmodes belonging to them are not unique, so
  only the frequencies can be compared.
- The sign of an eigenmode is arbitrary.
- **Solver tolerance**: JSBeam's eigenvalue solver is more accurate than JBeam's
  on purpose (see
  [ADR 0001](../../docs/adr/0001-parity-with-jbeam-except-known-defects.md)).
  Compare modal results with the solver set to JBeam's stop conditions. With its
  own, frequencies can differ from these files by about 1e-6.

## Models without modal results

- Models with Distributed Loads, as these leak into the Stress Resultants of
  JBeam's eigenmodes (see
  [ADR 0001](../../docs/adr/0001-parity-with-jbeam-except-known-defects.md)).
- `constraints`, which has no mass.
- `steel-frame`, as JBeam's higher eigenmodes are wrong for it. The eigenvalue
  solver stops at an absolute tolerance of 1e-8, which is too coarse for the small
  eigenvalues of stiff structures. JBeam finds frequencies of 155.4, 193.2, 220.6
  and 259.5 Hz where 154.8, 155.7 and 220.0 Hz are correct.

  JSBeam's own solver settings have to give the correct frequencies, calculated
  with SciPy from the element matrices: 10.0564912354, 34.9458588173,
  154.787127359, 155.69371547, 219.987590556 and 361.221083996 Hz.
