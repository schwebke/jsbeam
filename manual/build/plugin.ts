import { relative } from "node:path"

import type { Plugin } from "vite"

import {
  MANUAL_FOLDER,
  manualLanguages,
  pageAt,
  PAGES,
  renderPage,
} from "./pages.ts"

/**
 * Adds the manual to the application, at `manual/<language>/<page>.html`. The pages
 * exist only as Markdown, so this makes them when they are asked for.
 */
export function manual(): Plugin {
  let root = ""
  const render = (path: string) => {
    const found = pageAt(path)
    return found && renderPage(found.language, found.page)
  }
  const pathOf = (id: string) => relative(root, id).replaceAll("\\", "/")

  return {
    name: "manual",
    config: () => ({
      build: {
        rollupOptions: {
          input: [
            "index.html",
            ...manualLanguages().flatMap((language) =>
              PAGES.map((page) => `manual/${language}/${page}.html`)
            ),
          ],
        },
      },
    }),
    configResolved(config) {
      root = config.root
    },
    resolveId: {
      order: "pre",
      handler(id) {
        const path = id.startsWith(root) ? pathOf(id) : id
        return pageAt(path) ? `${root}/${path}` : null
      },
    },
    load(id) {
      return id.startsWith(root) ? render(pathOf(id)) : null
    },
    configureServer(server) {
      server.watcher.on("change", (file) => {
        if (file.startsWith(MANUAL_FOLDER) && file.endsWith(".md")) {
          server.ws.send({ type: "full-reload" })
        }
      })
      server.middlewares.use(async (request, response, next) => {
        const url = (request.url ?? "").split("?")[0]
        try {
          const html = render(url.slice(1))
          if (html === null) {
            next()
            return
          }
          response.setHeader("Content-Type", "text/html")
          response.end(await server.transformIndexHtml(url, html))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
