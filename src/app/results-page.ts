/** Results as they are written to a file. */
export interface ResultsFile {
  readonly format: "text" | "html"
  readonly name: string
  readonly content: string
}

/**
 * A page that shows the file, with a button to download it. The page contains the
 * file, so the button works even after the application has been closed.
 */
export function resultsPage(
  { format, name, content }: ResultsFile,
  language: string,
  downloadLabel: string
): string {
  const type = format === "html" ? "text/html" : "text/plain"
  const bar = `<style>
#download { position: sticky; top: 0; padding: 8px; background: white; }
@media print { #download { display: none; } }
</style>
<div id="download"><button type="button">${escapeHtml(downloadLabel)}</button></div>
<script>
document.querySelector("#download button").onclick = () => {
  const link = document.createElement("a")
  const url = URL.createObjectURL(new Blob([${scriptString(content)}], { type: "${type}" }))
  link.href = url
  link.download = ${scriptString(name)}
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
</script>`

  if (format === "html") {
    return content.replace("<body>", (body) => `${body}\n${bar}`)
  }
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(name)}</title>
</head>
<body>
${bar}
<pre>
${escapeHtml(content)}</pre>
</body>
</html>
`
}

/** False if the browser has blocked the new tab. */
export function openPage(html: string): boolean {
  // The URL is not revoked, so that the page can be reloaded
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }))
  if (window.open(url, "_blank") !== null) {
    return true
  }
  URL.revokeObjectURL(url)
  return false
}

/** A string literal that cannot end the script it is part of. */
function scriptString(text: string): string {
  return JSON.stringify(text).replaceAll("<", "\\u003c")
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}
