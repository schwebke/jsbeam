# JSBeam

Structural analysis of plane frames and trusses in the browser: draw a structure,
apply supports and loads, and calculate displacements, internal forces and
eigenmodes.

JSBeam is the web port of [JBeam](https://github.com/schwebke/jbeam), a Java
desktop application. It aims to behave like the original first and to improve on
it afterwards.

**Status:** early development. The port has been planned, but there is nothing to
use yet.

## Documentation

- [Glossary](GLOSSARY.md): the terms used in the application and the code
- [Parity with JBeam](docs/adr/0001-parity-with-jbeam-except-known-defects.md):
  what stays the same, and where JSBeam differs on purpose
- [Reference results](tests/reference/README.md): test models with JBeam's
  results, which the calculation is checked against

## Development

JSBeam is written in TypeScript with React, Vite and shadcn/ui. It is developed
with Node 24.

```bash
npm install
npm run dev      # start the development server
npm run build    # check types and build
npm run lint
```

Add shadcn/ui components with `npx shadcn@latest add <name>`. They are placed in
`src/components/ui`.

## License

Copyright (C) Kai Gerd Schwebke

JSBeam is free software under the GNU General Public License, version 3 or (at
your option) any later version. See [LICENSE](LICENSE). It comes without any
warranty.
