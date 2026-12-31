# Web application

The application uses the [calculation core](core.md) for models, files and results.
The help menu opens the [manual](manual.md), which is built together with it.

| Folder | Content |
| --- | --- |
| `src/app/` | The application's state and logic, without React |
| `src/drawing/` | Draws a model on a canvas, or as SVG for exported results |
| `src/i18n/` | Texts in English and German |
| `src/components/` | React components, those from shadcn/ui in `ui/` |

## State

`app/state.ts` holds the state, apart from the pointer's position, and changes it
only in `reduce`. It does not know React or the browser, so tests can run through
clicks and commands. Model, view, active tool and messages are separate parts of
the state.

| File in `src/app/` | Content |
| --- | --- |
| `state.ts` | The state, and what every action does to it |
| `commands.ts` | All commands, when they are available, and the keyboard shortcuts |
| `menus.ts` | The arrangement of the menus, also used by the manual |
| `selection.ts` | Which objects a click or window hits |
| `edit.ts` | Adds, deletes and moves nodes and elements |
| `properties.ts` | The properties of nodes and elements that dialogs change |
| `settings.ts` | View settings and the sectional values of new elements |
| `form.ts`, `number-input.ts` | Checks what is entered in dialogs |
| `calculation.ts`, `calculation-worker.ts` | Runs a calculation, in a web worker |
| `info.ts` | The results of a single object |
| `export-results.ts` | Results as text and HTML |
| `results-page.ts` | The page that shows them in a new tab, with a download button |
| `storage.ts` | Models in the browser's local storage |
| `read-model-file.ts`, `write-files.ts` | Upload and download |

Functions that edit return a new model, or the same one if nothing has changed.
Undo keeps the earlier models, and a model has unsaved changes if it is not the
one saved last. Both rely on this.

Statuses, errors and warnings are data. They are put into words when they are
shown, so they follow the chosen language.

## Drawing

- **Drawing routines follow JBeam's Java code**, with the same numbers, so that
  both can be compared side by side. `Pen` has the drawing functions of JBeam's
  `View`.
- There are two units: coordinates of the model, and **base units** for symbols such
  as supports and arrows. A base unit is 4.8 pixels, whatever the zoom.
- Interface, symbols and text are 20 % larger than the defaults of shadcn/ui and
  JBeam: see `font-size` in `index.css`, `baseSize` in `app/settings.ts` and
  `DRAWING_FONT` in `pen.ts`. Users who want another size use the browser's zoom.
- Exported HTML has an SVG drawing of the whole model with the diagrams that are
  shown. `scene-svg.ts` draws it with the same code as the drawing area.
  The CLI writes the same page through `exportResults`.
- If a calculation fails because of certain nodes or elements, they are selected.
- Results and messages call objects without a label `node-1` or `beam-3`, by their
  position in the model. "Preferences - show names" writes these names next to them.
- The z axis points down, as on the screen.
- `Pen` aligns lines to whole pixels of the screen, which keeps them sharp.
- `palette.ts` has the colours: JBeam's in light mode, adjusted ones in dark mode.

There is no automated comparison of images. After changing the drawing, look at
the [test models](../tests/reference/models), which contain every support, load and
hinge, in light and dark mode.

## Results

- **A calculation runs in a web worker**, one for each, so that it can be stopped at
  any time. `calculation` in the state says what to calculate, and
  `use-calculation.ts` starts and stops the worker accordingly.
- **Results belong to a model.** `calculated` in the state has them for the current
  model and for those that undo and redo return to. After an edit, there are none
  until the next calculation. They are not kept in local storage.
- **Automatic scales** are not stored, but follow from the results that are shown, see
  `automaticScales` in `drawing/results.ts`. The largest displacement is drawn as
  10 % of the structure's width or height, whichever is larger, and the largest value
  of each stress resultant as 15 %. Entering a scale in the "view" dialog switches
  this off for all of them.
- The animation only changes the scale of the displacement. It runs in
  `drawing-area.tsx`, without changing the state.
- Distributed loads are hidden while results are visible.
- Exported HTML has the style of the application, light or dark as in the system. The
  colours in `core/output/html.ts` are copies of those in `index.css`.
- Exported results open in a new tab. If the browser blocks it, they are downloaded
  right away.
- Eigenmodes are counted from 0, as in JBeam.

## Mouse

| Action | Effect |
| --- | --- |
| Wheel | Zoom around the pointer, up zooms in |
| Drag with the middle or right button | Pan |
| Click with the middle or right button | Cancel the active tool, and edit the object there |

What the left button does depends on the active tool:

| Tool | Click | Drag |
| --- | --- | --- |
| Select | Select or deselect | Select window |
| Node | Add a node on the snap grid, if the place is free | |
| Info | Show the results of the object | |
| Truss, EB beam, EBS beam | First node, then second node | From node to node |
| Move, select window, pan, zoom window | First point, then second point | From the first to the second point |

## Keyboard

| Key | Effect |
| --- | --- |
| Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z | Undo, redo |
| Ctrl+S | Save |
| Delete | Delete the selected objects |
| Escape | Cancel the calculation, or else the active tool, or else clear the selection |

They do nothing while a dialog or menu is open.

## Dialogs

`form-dialog.tsx` shows any list of fields and reports only those that the user has
changed. This is how several objects are edited at once without copying everything
from the first one.

Numbers can be typed with a comma or a point as decimal separator, without thousands
separators.

## Keeping models

Everything is in the browser's local storage, models in the
[file format](core.md#file-format):

| Key | Content |
| --- | --- |
| `current-work` | The Current Work, written after every edit |
| `current-view` | Its zoom and view settings |
| `stored-model:<name>` | A Stored Model |

Before writing the Current Work, `CurrentWorkStorage` checks that it is still what this
tab has read or written last. Otherwise, another tab has changed it, and the user is
asked which version to keep.

Undo is not kept, so it starts afresh after a reload.

## Languages

`i18n/texts.ts` defines all texts, `en.ts` and `de.ts` provide them. A missing text is
a type error. Labels come from JBeam's language files. The core's messages are
in `core/messages.ts` in English and in `i18n/messages-de.ts` in German.

At the first visit, the browser's language is used, or English if it is neither
English nor German. Language and theme are chosen in the "Preferences" menu and
kept in local storage. Numbers follow the language, with three decimals. The info
dialog shows four significant digits instead. Exported results have thousands
separators, the text and JSON output of the CLI does not.

## Tests

`tests/web` covers state, editing, dialogs' input, view calculations, results, files,
storage and languages. It has its own
`tsconfig.web-tests.json`, as it needs the types of the browser.
