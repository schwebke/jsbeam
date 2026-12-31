# JSBeam

Structural analysis of plane frames and trusses in the browser: draw a structure,
apply supports and loads, and calculate displacements, internal forces and
eigenmodes.

**Use it at [jsbeam.schwebke.de](https://jsbeam.schwebke.de/).** There is nothing to install.

JSBeam is the web port of [JBeam](https://github.com/schwebke/jbeam), a Java
desktop application. It is a close port, with only some bug fixes and changes that
suit a web application. Further improvements come later.

The web application does what JBeam 4.1 does, apart from
[a few parts](docs/adr/0001-parity-with-jbeam-except-known-defects.md) that are not ported.
There is a manual in [English](https://jsbeam.schwebke.de/manual/en/index.html) and
[German](https://jsbeam.schwebke.de/manual/de/index.html), and a
[command line interface](docs/cli.md).

To host it yourself, unpack an archive from the
[releases](https://github.com/schwebke/jsbeam/releases) into a folder of any web server.
To start it from source, see [below](#development).

Draw a structure with the "Node" and "Element" menus, or
upload one of the [test models](tests/reference/models) with "File - upload". It
reads and writes JBeam's JSON files, also compressed as `.json.gz`. It is made for
desktop browsers and a mouse.

"Results - calculate static" and "modal analysis" calculate the model. The "show ..."
items of the same menu choose what is drawn, "show information" in the toolbar gives
the numbers of the object you click, and "results as ..." shows them as text or HTML in a new
tab, where they can be downloaded. Objects
without a label are called `node-1` or `beam-1` there: "Preferences - show names" shows
these names in the drawing. HTML results come with a drawing that has them.

"Save" keeps a model in this browser only. Use "download" to get a file.

## Documentation

- [Glossary](GLOSSARY.md): the terms used in the application and the code
- [Parity with JBeam](docs/adr/0001-parity-with-jbeam-except-known-defects.md):
  what stays the same, and where JSBeam differs on purpose
- [Command line interface](docs/cli.md): usage and output formats
- [Web application](docs/app.md): code structure, drawing, mouse,
  keyboard, results, how models are kept, and languages
- [Manual](docs/manual.md): how the user manual is written and built
- [Releasing](docs/releasing.md): commit messages, versions and archives
- [Changelog](CHANGELOG.md)
- [Calculation core](docs/core.md): code structure, file format and tests
- [Reference results](tests/reference/README.md): test models with JBeam's
  results, which the calculation is checked against

## Development

JSBeam is written in TypeScript with React, Vite and shadcn/ui. It is developed
with Node 24.

```bash
npm install
npm run dev      # start the development server
npm run build    # check types and build
npm test         # run the tests
npm run lint
npm run package  # build the archives of a release
```

Commit messages follow [Conventional Commits](docs/releasing.md#commit-messages).

Add shadcn/ui components with `npx shadcn@latest add <name>`. They are placed in
`src/components/ui`.

## License

Copyright (C) Kai Gerd Schwebke

JSBeam is free software under the GNU General Public License, version 3 or (at
your option) any later version. See [LICENSE](LICENSE). It comes without any
warranty.
