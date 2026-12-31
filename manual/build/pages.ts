// Turns the manual's Markdown into pages.
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { Marked, type Tokens } from "marked"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import { exportResults } from "../../src/app/export-results.ts"
import { MENUS } from "../../src/app/menus.ts"
import { DEFAULT_VIEW_SETTINGS } from "../../src/app/settings.ts"
import { COMMAND_ICONS } from "../../src/components/icons.ts"
import { escapeHtml } from "../../src/core/output/escape-html.ts"
import { DARK_COLORS, LIGHT_COLORS } from "../../src/drawing/scene-svg.ts"
import {
  createNumberFormatter,
  isLanguage,
  LANGUAGE_NAMES,
  TEXTS,
  type Language,
} from "../../src/i18n/language.ts"
import type { ToolbarCommand } from "../../src/i18n/texts.ts"
import { calculate, EXAMPLE, figure, isFigure } from "./figures.ts"

/** The Markdown files in reading order. The first one has no chapter number. */
export const CHAPTERS = [
  "introduction",
  "example",
  "settings",
  "editing",
  "nodes",
  "elements",
  "results",
  "modal-analysis",
  "keeping-models",
] as const

type Chapter = (typeof CHAPTERS)[number]

/** The contents, the chapters, and the results of the example. */
export const PAGES = ["index", ...CHAPTERS, "example-results"] as const

export type Page = (typeof PAGES)[number]

const MANUAL_TEXTS: Readonly<
  Record<
    Language,
    {
      readonly title: string
      readonly contents: string
      readonly chapter: string
      readonly previous: string
      readonly next: string
    }
  >
> = {
  en: {
    title: "JSBeam Manual",
    contents: "Contents",
    chapter: "Chapter",
    previous: "Previous",
    next: "Next",
  },
  de: {
    title: "JSBeam-Handbuch",
    contents: "Inhalt",
    chapter: "Kapitel",
    previous: "Zurück",
    next: "Weiter",
  },
}

export const MANUAL_FOLDER = fileURLToPath(new URL("..", import.meta.url))

/** The languages the manual has been written in. */
export function manualLanguages(): readonly Language[] {
  return (Object.keys(TEXTS) as Language[]).filter((language) =>
    existsSync(`${MANUAL_FOLDER}${language}`)
  )
}

export function isPage(name: string): name is Page {
  return (PAGES as readonly string[]).includes(name)
}

function isChapter(name: string): name is Chapter {
  return (CHAPTERS as readonly string[]).includes(name)
}

/** Fails if the Markdown refers to anything that does not exist. */
export function renderPage(language: Language, page: Page): string {
  switch (page) {
    case "index":
      return layout(language, page, contents(language))
    case "example-results":
      return exampleResults(language)
    default:
      return layout(language, page, renderChapter(language, page))
  }
}

function layout(language: Language, page: Page, content: string): string {
  const texts = MANUAL_TEXTS[language]
  const title = isChapter(page)
    ? `${titleOf(language, page)} - ${texts.title}`
    : texts.title
  const languages = manualLanguages()
    .filter((other) => other !== language)
    .map(
      (other) =>
        `<a href="../${other}/${page}.html" lang="${other}" hreflang="${other}">${LANGUAGE_NAMES[other]}</a>`
    )
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<title>${escapeHtml(title)}</title>
<script>${THEME_SCRIPT}</script>
<link rel="stylesheet" href="/manual/build/manual.css">
<style>
.drawing { ${LIGHT_COLORS} }
.dark .drawing { ${DARK_COLORS} }
</style>
</head>
<body>
<header>
<a class="home" href="index.html"><img src="/icon.svg" alt="">${texts.title}</a>
${languages.join("\n")}
</header>
<main>
${content}
</main>
${isChapter(page) ? navigation(language, page) : ""}
</body>
</html>
`
}

/**
 * Uses the theme chosen in the application, also if it is changed there while the
 * page is open. Paper is always light.
 */
const THEME_SCRIPT = `
{
  const system = matchMedia("(prefers-color-scheme: dark)")
  const apply = (isPrinting) => {
    const theme = localStorage.getItem("theme")
    const isDark = theme === "dark" || (theme !== "light" && system.matches)
    document.documentElement.classList.toggle("dark", isDark && !isPrinting)
  }
  apply(false)
  system.addEventListener("change", () => apply(false))
  addEventListener("storage", () => apply(false))
  addEventListener("beforeprint", () => apply(true))
  addEventListener("afterprint", () => apply(false))
  addEventListener("DOMContentLoaded", () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll("svg").forEach((svg) => svg.pauseAnimations())
    }
  })
}
`

function navigation(language: Language, chapter: Chapter): string {
  const texts = MANUAL_TEXTS[language]
  const index = CHAPTERS.indexOf(chapter)
  const link = (label: string, target: Chapter | undefined, rel: string) =>
    target === undefined
      ? "<span></span>"
      : `<a href="${target}.html" rel="${rel}"><small>${label}</small>${escapeHtml(titleOf(language, target))}</a>`
  return `<nav>
${link(texts.previous, CHAPTERS[index - 1], "prev")}
<a href="index.html">${texts.contents}</a>
${link(texts.next, CHAPTERS[index + 1], "next")}
</nav>`
}

function contents(language: Language): string {
  const texts = MANUAL_TEXTS[language]
  const items = CHAPTERS.map((chapter) => {
    const sections = headings(language, chapter)
      .filter(({ depth }) => depth === 2)
      .map(
        ({ id, text }) =>
          `<li><a href="${chapter}.html#${id}">${escapeHtml(text)}</a></li>`
      )
    return `<li>
${chapterNumber(language, chapter)}
<a href="${chapter}.html">${escapeHtml(titleOf(language, chapter))}</a>
${sections.length > 0 ? `<ul>${sections.join("")}</ul>` : ""}
</li>`
  })
  return `<h1>${texts.contents}</h1>
<ul class="contents">
${items.join("\n")}
</ul>`
}

function chapterNumber(language: Language, chapter: Chapter): string {
  const number = CHAPTERS.indexOf(chapter)
  return number === 0
    ? ""
    : `<p class="chapter">${MANUAL_TEXTS[language].chapter} ${number}</p>`
}

function readChapter(language: Language, chapter: Chapter): string {
  return readFileSync(`${MANUAL_FOLDER}${language}/${chapter}.md`, "utf8")
}

interface Heading {
  readonly depth: number
  readonly text: string
  readonly id: string
}

function headings(language: Language, chapter: Chapter): readonly Heading[] {
  return new Marked()
    .lexer(readChapter(language, chapter))
    .filter((token): token is Tokens.Heading => token.type === "heading")
    .map(({ depth, text }) => ({ depth, text, id: slug(text) }))
}

function titleOf(language: Language, chapter: Chapter): string {
  const title = headings(language, chapter).find(({ depth }) => depth === 1)
  if (!title) {
    throw new Error(`${language}/${chapter}.md has no title`)
  }
  return title.text
}

/** Like GitHub, so that links work there, too. */
function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/g, "-")
}

/**
 * Markdown with two additions: `{icon:save}` is a button of the toolbar and
 * `{menu:save}` the way to a menu item. `{figure:nodes}` in a paragraph of its own
 * is a drawing.
 */
function renderChapter(language: Language, chapter: Chapter): string {
  const fail = (problem: string): never => {
    throw new Error(`${language}/${chapter}.md: ${problem}`)
  }
  const marked = new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        const content = this.parser.parseInline(tokens)
        return `<h${depth} id="${slug(text)}">${content}</h${depth}>\n`
      },
      link({ href, tokens }) {
        const content = this.parser.parseInline(tokens)
        return `<a href="${linkTarget(language, href) ?? fail(`broken link ${href}`)}">${content}</a>`
      },
      // Screenshots exist in both themes, and the style sheet shows one of them
      image({ href, text }) {
        return [href, href.replace(/\.png$/, "-dark.png")]
          .map((name, i) => {
            const file = `${MANUAL_FOLDER}${language}/${name}`
            if (!existsSync(file)) {
              fail(`missing image ${name}`)
            }
            // A PNG file has its width here. Screenshots have two pixels for one.
            const width = readFileSync(file).readUInt32BE(16) / 2
            return `<img class="screenshot ${i === 0 ? "for-light" : "for-dark"}" src="${name}" width="${width}" loading="lazy" alt="${escapeHtml(text)}">`
          })
          .join("")
      },
    },
    extensions: [
      {
        name: "reference",
        level: "inline",
        start: (source) => source.indexOf("{"),
        tokenizer(source) {
          const match = /^\{(\w+):([\w-]+)\}/.exec(source)
          return match
            ? {
                type: "reference",
                raw: match[0],
                kind: match[1],
                name: match[2],
              }
            : undefined
        },
        renderer: ({ raw, kind, name }) =>
          renderReference(language, String(kind), String(name)) ??
          fail(`unknown ${raw}`),
      },
    ],
  })
  const html = marked.parse(readChapter(language, chapter), { async: false })
  return (
    chapterNumber(language, chapter) +
    // Drawings are no part of a text
    html.replace(
      /<p>(\s*<svg class="drawing"[^]*?<\/svg>\s*)<\/p>/g,
      (_, svg) => `<figure>${String(svg)}</figure>`
    )
  )
}

function renderReference(
  language: Language,
  kind: string,
  name: string
): string | null {
  const { menus, menuItems, toolbar } = TEXTS[language]
  switch (kind) {
    case "icon": {
      if (!Object.hasOwn(COMMAND_ICONS, name)) {
        return null
      }
      const command = name as ToolbarCommand
      const icon = renderToStaticMarkup(createElement(COMMAND_ICONS[command]))
      const label = toolbar[command]
      return `<span class="icon" role="img" aria-label="${label}" title="${label}">${icon}</span>`
    }
    case "menu": {
      for (const [menu, groups] of MENUS) {
        const command = groups.flat().find((item) => item === name)
        if (command) {
          return `<b class="menu">${menus[menu]} › ${menuItems[command]}</b>`
        }
      }
      return null
    }
    case "figure":
      return isFigure(name) ? figure(name, language) : null
    default:
      return null
  }
}

/** Null if a page or its section does not exist. */
function linkTarget(language: Language, href: string): string | null {
  if (href.startsWith("https://")) {
    return href
  }
  const [, name, id] = /^([\w-]+)\.(?:md|html)(?:#(.+))?$/.exec(href) ?? []
  if (name === undefined || !isPage(name)) {
    return null
  }
  if (id === undefined) {
    return `${name}.html`
  }
  return isChapter(name) && headings(language, name).some((h) => h.id === id)
    ? `${name}.html#${id}`
    : null
}

/** What the application writes for the model of the first chapter. */
function exampleResults(language: Language): string {
  return exportResults(
    "html",
    EXAMPLE,
    calculate({ analysis: "static", model: EXAMPLE }),
    {
      localization: {
        language,
        texts: TEXTS[language].output,
        formatNumber: createNumberFormatter(language),
      },
      subtitle: undefined,
      showAll: false,
      page: {
        theme: "system",
        results: null,
        showNames: false,
        baseSize: DEFAULT_VIEW_SETTINGS.baseSize,
        label: TEXTS[language].drawing,
      },
    }
  )
}

/** The page at a path such as `manual/en/nodes.html`, null if there is none. */
export function pageAt(
  path: string
): { readonly language: Language; readonly page: Page } | null {
  const [, language, name = "index"] =
    /^manual\/(\w+)\/(?:([\w-]+)\.html)?$/.exec(path) ?? []
  return isLanguage(language) &&
    manualLanguages().includes(language) &&
    isPage(name)
    ? { language, page: name }
    : null
}
