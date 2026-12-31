import { escapeHtml } from "../core/output/escape-html.ts"
import type { DrawingContext } from "./pen.ts"

/** Average width of a character, relative to the size of the font. */
const CHARACTER_WIDTH = 0.6
const FONT_SIZE = 14.4

/** Space around the drawing in pixels, for the width of lines. */
const PADDING = 4

interface Extent {
  readonly min: number
  readonly max: number
}

const EMPTY: Extent = { min: Infinity, max: -Infinity }

/** Takes what the pen draws on a canvas, and turns it into SVG. */
export class SvgContext implements DrawingContext {
  fillStyle: DrawingContext["fillStyle"] = "#000000"
  strokeStyle: DrawingContext["strokeStyle"] = "#000000"
  lineWidth = 1
  lineCap: DrawingContext["lineCap"] = "butt"
  lineJoin: DrawingContext["lineJoin"] = "miter"
  font = ""
  private readonly shapes: string[] = []
  private path = ""
  private dash: readonly number[] = []
  private extentX = EMPTY
  private extentY = EMPTY

  beginPath(): void {
    this.path = ""
  }

  moveTo(x: number, y: number): void {
    this.path += `M${this.point(x, y)}`
  }

  lineTo(x: number, y: number): void {
    // Like on a canvas, the first line only sets the starting point
    this.path += `${this.path === "" ? "M" : "L"}${this.point(x, y)}`
  }

  closePath(): void {
    this.path += "Z"
  }

  /** Clockwise. In two parts, as SVG cannot draw a full circle at once. */
  arc(x: number, y: number, r: number, start: number, end: number): void {
    const at = (angle: number) =>
      this.point(x + r * Math.cos(angle), y + r * Math.sin(angle))
    const radius = round(r)
    this.path += `M${at(start)}`
    for (const angle of [(start + end) / 2, end]) {
      this.path += `A${radius} ${radius} 0 0 1 ${at(angle)}`
    }
  }

  setLineDash(segments: readonly number[]): void {
    this.dash = segments
  }

  stroke(): void {
    const dash =
      this.dash.length > 0 ? ` stroke-dasharray="${this.dash.join(" ")}"` : ""
    this.shapes.push(
      `<path d="${this.path}" fill="none" stroke="${String(this.strokeStyle)}" stroke-width="${this.lineWidth}"${dash}/>`
    )
  }

  fill(): void {
    this.shapes.push(
      `<path d="${this.path}" fill="${String(this.fillStyle)}"/>`
    )
  }

  fillText(text: string, x: number, y: number): void {
    const start = this.point(x, y)
    this.point(x + text.length * CHARACTER_WIDTH * FONT_SIZE, y - FONT_SIZE)
    const [textX, textY] = start.split(" ")
    this.shapes.push(
      `<text x="${textX}" y="${textY}" fill="${String(this.fillStyle)}">${escapeHtml(text)}</text>`
    )
  }

  /**
   * The SVG element, as large as what has been drawn. It ends `limit` pixels from
   * the origin in every direction, so that huge diagrams do not make the rest tiny.
   */
  toSvg(attributes: string, limit: number): string {
    const [x, width] = viewRange(this.extentX, limit)
    const [y, height] = viewRange(this.extentY, limit)
    return [
      `<svg ${attributes} width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">`,
      `<g style='font: ${this.font}' stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}">`,
      ...this.shapes,
      "</g>",
      "</svg>",
    ].join("\n")
  }

  private point(x: number, y: number): string {
    this.extentX = extend(this.extentX, x)
    this.extentY = extend(this.extentY, y)
    return `${round(x)} ${round(y)}`
  }
}

function extend({ min, max }: Extent, value: number): Extent {
  return { min: Math.min(min, value), max: Math.max(max, value) }
}

function viewRange(
  { min, max }: Extent,
  limit: number
): readonly [start: number, length: number] {
  const start = Math.floor(Math.max(min - PADDING, -limit))
  const end = Math.ceil(Math.min(max + PADDING, limit))
  return end > start ? [start, end - start] : [0, 1]
}

function round(value: number): number {
  return Number(value.toFixed(2))
}
