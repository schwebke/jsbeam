// Ported from the drawing functions of JBeam's View.
import type { Palette } from "./palette.ts"
import type { Viewport } from "./viewport.ts"

const NORMAL_LINE = 1
const THICK_LINE = 3

export const DRAWING_FONT = '14.4px "Inter Variable", sans-serif'

/** What the pen needs of a canvas. */
export type DrawingContext = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "lineCap"
  | "lineJoin"
  | "font"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "closePath"
  | "arc"
  | "setLineDash"
  | "stroke"
  | "fill"
  | "fillText"
>

/**
 * Draws from a current position. It takes world coordinates, or base units (`b`
 * in the names), whose size on the screen does not depend on the zoom.
 */
export class Pen {
  readonly palette: Palette
  color: string
  private readonly context: DrawingContext
  private readonly viewport: Viewport
  private readonly baseSize: number
  private readonly pixelRatio: number
  private x = 0
  private y = 0

  constructor(
    context: DrawingContext,
    viewport: Viewport,
    baseSize: number,
    palette: Palette,
    pixelRatio: number
  ) {
    this.context = context
    this.viewport = viewport
    this.baseSize = baseSize
    this.palette = palette
    this.color = palette.standard
    this.pixelRatio = pixelRatio
    context.lineCap = "round"
    context.lineJoin = "round"
    context.font = DRAWING_FONT
  }

  move(wx: number, wz: number): void {
    this.x = this.screenX(wx)
    this.y = this.screenY(wz)
  }

  drawThickLine(wx: number, wz: number): void {
    this.lineTo(this.screenX(wx), this.screenY(wz), THICK_LINE)
  }

  drawDashedLineRel(wx: number, wz: number): void {
    this.context.setLineDash([10, 10])
    this.lineTo(
      this.x + wx * this.viewport.scale,
      this.y + wz * this.viewport.scale,
      NORMAL_LINE
    )
    this.context.setLineDash([])
  }

  fillPolygon(ax: readonly number[], az: readonly number[]): void {
    this.path(ax, az)
    this.context.closePath()
    this.context.fillStyle = this.color
    this.context.fill()
  }

  /** Not aligned to pixels, unlike other lines, as that would make steps. */
  drawPolygon(ax: readonly number[], az: readonly number[]): void {
    this.path(ax, az)
    this.context.closePath()
    this.stroke(NORMAL_LINE)
  }

  /** Lines from point to point, not aligned to pixels either. */
  drawCurve(ax: readonly number[], az: readonly number[]): void {
    this.path(ax, az)
    this.stroke(NORMAL_LINE)
  }

  moveBRel(dbx: number, dby: number): void {
    this.x += dbx * this.baseSize
    this.y += dby * this.baseSize
  }

  drawBLineRel(dbx: number, dby: number): void {
    this.lineTo(
      this.x + dbx * this.baseSize,
      this.y + dby * this.baseSize,
      NORMAL_LINE
    )
  }

  drawBCircle(bR: number): void {
    this.arc(bR, 0, 2 * Math.PI)
  }

  /** The upper half of a circle. */
  drawBHalfCircle(bR: number): void {
    this.arc(bR, Math.PI, 2 * Math.PI)
  }

  /** The points are relative to the current position. */
  drawBPolygonRel(ax: readonly number[], ay: readonly number[]): void {
    const { context } = this
    context.beginPath()
    ax.forEach((bx, n) =>
      context.lineTo(
        this.align(this.x + bx * this.baseSize, NORMAL_LINE),
        this.align(this.y + ay[n] * this.baseSize, NORMAL_LINE)
      )
    )
    context.closePath()
    this.stroke(NORMAL_LINE)
  }

  drawString(text: string): void {
    this.context.fillStyle = this.color
    this.context.fillText(text, this.x, this.y)
  }

  /** Base units to world. */
  baseScale(b: number): number {
    return (b * this.baseSize) / this.viewport.scale
  }

  private path(ax: readonly number[], az: readonly number[]): void {
    this.context.beginPath()
    ax.forEach((wx, n) =>
      this.context.lineTo(this.screenX(wx), this.screenY(az[n]))
    )
  }

  private screenX(wx: number): number {
    return wx * this.viewport.scale + this.viewport.originX
  }

  private screenY(wz: number): number {
    return wz * this.viewport.scale + this.viewport.originY
  }

  private lineTo(x: number, y: number, width: number): void {
    const { context } = this
    context.beginPath()
    context.moveTo(this.align(this.x, width), this.align(this.y, width))
    context.lineTo(this.align(x, width), this.align(y, width))
    this.stroke(width)
    this.x = x
    this.y = y
  }

  private arc(bR: number, startAngle: number, endAngle: number): void {
    const r = bR * this.baseSize
    this.context.beginPath()
    this.context.arc(
      this.align(this.x, NORMAL_LINE),
      this.align(this.y, NORMAL_LINE),
      r,
      startAngle,
      endAngle
    )
    this.stroke(NORMAL_LINE)
  }

  private stroke(width: number): void {
    this.context.lineWidth = width
    this.context.strokeStyle = this.color
    this.context.stroke()
  }

  /**
   * Moves a coordinate to where a line of this width covers whole pixels of the
   * screen, so that it looks sharp. Java calls this stroke normalization.
   */
  private align(value: number, width: number): number {
    const pixel = value * this.pixelRatio
    const isOdd = Math.round(width * this.pixelRatio) % 2 === 1
    return (
      (isOdd ? Math.floor(pixel) + 0.5 : Math.round(pixel)) / this.pixelRatio
    )
  }
}
