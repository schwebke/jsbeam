# Manual

The user manual is part of the application's website, at `manual/en/index.html` and
`manual/de/index.html`. It is based on JBeam's manual and written in Markdown.

| Folder | Content |
| --- | --- |
| `manual/en/` | The English chapters, and their screenshots in `images/` |
| `manual/de/` | The same in German, with the same file names |
| `manual/models/` | The model of the first chapter, and a sketch of it |
| `manual/build/` | Turns the chapters into pages: a Vite plugin, drawings and styles |

The help menu opens the manual in the language chosen in the application. Each page links to its
counterpart in the other language, so all chapters have to exist in both. Change them together.

## Writing

`npm run dev` serves the manual, too, and reloads its pages when a chapter changes. In addition to
Markdown, there is:

| Syntax | Result |
| --- | --- |
| `{icon:save}` | A button of the toolbar |
| `{menu:save}` | Menu and name of a menu item, such as "File › save" |
| `{figure:nodes}` | A drawing from `figures.ts`, in a paragraph of its own |

The names are those of the commands in `src/app/commands.ts`. Icons and menu names come from the
application, so they stay up to date. Unknown names, broken links and missing images make the build
fail.

Call everything else, such as fields, dialogs and modes, exactly what the application calls it, too:
"EB Balken", not "EB-Balken". These names are not checked by the build.

A new chapter also needs an entry in `CHAPTERS` in `pages.ts`, which has their order. The contents
page is made from the headings.

## Pictures

**Drawings** are calculated and drawn from models during the build, with the application's own code.
They follow the theme.

**Screenshots** exist in light and dark, as `app.png` and `app-dark.png`. The chapters refer only to
the first one, and the page shows the one that fits its theme. After changing its appearance, take them again
with [agent-browser](https://github.com/vercel-labs/agent-browser), while `npm run dev` is running:

```bash
manual/screenshots.sh en
manual/screenshots.sh de
```
