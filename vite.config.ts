import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

import { manual } from "./manual/build/plugin.ts"

// https://vite.dev/config/
export default defineConfig({
  // Works in any folder of a website
  base: "./",
  plugins: [react(), tailwindcss(), manual()],
  build: {
    // The licenses of the libraries have to come with the built application
    license: { fileName: "licenses.txt" },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
})
