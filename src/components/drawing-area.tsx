import * as React from "react"

import { useLanguage } from "@/components/language-provider"
import { useTheme } from "@/components/theme-provider"
import { drawScene, type Scene } from "@/drawing/draw-scene"
import { DARK_PALETTE, LIGHT_PALETTE } from "@/drawing/palette"
import { DRAWING_FONT } from "@/drawing/pen"
import type { ScreenPoint, Size } from "@/drawing/viewport"

const LEFT_BUTTON = 0

/** Up to this movement in pixels, pressing a button is a click, not a drag. */
const CLICK_TOLERANCE = 4

/** Pixels or lines a browser reports for one step of the mouse wheel. */
const WHEEL_STEP_PIXELS = 100
const WHEEL_STEP_LINES = 3

/** Duration in milliseconds, the same as in JBeam. */
const ANIMATION_CYCLE = 2000

type SceneToDraw = Omit<Scene, "palette" | "formatNumber">

interface Press {
  readonly button: number
  readonly start: ScreenPoint
  last: ScreenPoint
  isDrag: boolean
}

export function DrawingArea({
  scene,
  cursor,
  isAnimated,
  onResize,
  onPointer,
  onClick,
  onEditClick,
  onCancel,
  onDrag,
  onToolDragStart,
  onToolDrag,
  onToolDragEnd,
  onWheel,
}: {
  scene: SceneToDraw
  cursor: "default" | "crosshair" | "pointer"
  /** Lets the displacement swing. */
  isAnimated: boolean
  onResize: (size: Size) => void
  /** Null when the pointer has left the drawing area. */
  onPointer: (point: ScreenPoint | null) => void
  onClick: (point: ScreenPoint) => void
  /** Click with the right or middle button. */
  onEditClick: (point: ScreenPoint) => void
  /** The browser has interrupted a click or drag. */
  onCancel: () => void
  /** Drag with the right or middle button. */
  onDrag: (dx: number, dy: number) => void
  /** Drag with the left button. The point is where the button was pressed. */
  onToolDragStart: (point: ScreenPoint) => void
  onToolDrag: (dx: number, dy: number) => void
  onToolDragEnd: (point: ScreenPoint) => void
  onWheel: (point: ScreenPoint, steps: number) => void
}) {
  const { texts, formatNumber } = useLanguage()
  const { resolvedTheme } = useTheme()
  const fontLoaded = useDrawingFont()
  const container = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const press = React.useRef<Press | null>(null)

  // Before painting, so that the first model is already placed correctly
  React.useLayoutEffect(() => {
    const element = container.current!
    const report = () =>
      onResize({ width: element.clientWidth, height: element.clientHeight })
    report()
    const observer = new ResizeObserver(report)
    observer.observe(element)
    return () => observer.disconnect()
  }, [onResize])

  React.useLayoutEffect(() => {
    const { width, height } = scene.size
    const pixelRatio = window.devicePixelRatio
    const element = canvas.current!
    const pixelWidth = Math.round(width * pixelRatio)
    const pixelHeight = Math.round(height * pixelRatio)
    // Setting the size clears the canvas, even if it stays the same
    if (element.width !== pixelWidth || element.height !== pixelHeight) {
      element.width = pixelWidth
      element.height = pixelHeight
    }
    const palette = resolvedTheme === "dark" ? DARK_PALETTE : LIGHT_PALETTE
    const draw = (amplitude: number) =>
      drawScene(
        element.getContext("2d")!,
        { ...withAmplitude(scene, amplitude), palette, formatNumber },
        pixelRatio
      )
    if (!isAnimated) {
      draw(1)
      return
    }
    let request = 0
    const drawFrame = () => {
      // The phase follows the clock, so it goes on when the scene changes
      const phase = (performance.now() / ANIMATION_CYCLE) * 2 * Math.PI
      draw(Math.sin(phase))
      request = requestAnimationFrame(drawFrame)
    }
    drawFrame()
    return () => cancelAnimationFrame(request)
  }, [scene, isAnimated, resolvedTheme, formatNumber, fontLoaded])

  // React's own wheel listeners are passive and cannot prevent scrolling
  React.useEffect(() => {
    const element = canvas.current!
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      const steps = wheelSteps(event)
      if (steps !== 0) {
        onWheel({ x: event.offsetX, y: event.offsetY }, steps)
      }
    }
    element.addEventListener("wheel", handleWheel, { passive: false })
    return () => element.removeEventListener("wheel", handleWheel)
  }, [onWheel])

  const handlePointerDown = (event: React.PointerEvent) => {
    const point = pointOf(event)
    press.current = {
      button: event.button,
      start: point,
      last: point,
      isDrag: false,
    }
    // Keep dragging outside of the drawing area
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: React.PointerEvent) => {
    const point = pointOf(event)
    onPointer(point)
    const current = press.current
    if (current === null) {
      return
    }
    const isLeft = current.button === LEFT_BUTTON
    if (
      !current.isDrag &&
      (Math.abs(point.x - current.start.x) > CLICK_TOLERANCE ||
        Math.abs(point.y - current.start.y) > CLICK_TOLERANCE)
    ) {
      current.isDrag = true
      if (isLeft) {
        onToolDragStart(current.start)
      }
    }
    if (current.isDrag) {
      const move = isLeft ? onToolDrag : onDrag
      move(point.x - current.last.x, point.y - current.last.y)
      current.last = point
    }
  }

  const handlePointerUp = (event: React.PointerEvent) => {
    const current = press.current
    press.current = null
    if (current === null) {
      return
    }
    if (current.button === LEFT_BUTTON) {
      const finish = current.isDrag ? onToolDragEnd : onClick
      finish(pointOf(event))
    } else if (!current.isDrag) {
      onEditClick(pointOf(event))
    }
  }

  return (
    <div ref={container} className="relative min-h-0 flex-1 overflow-hidden">
      <canvas
        ref={canvas}
        role="img"
        aria-label={texts.drawing}
        className="absolute inset-0 size-full"
        style={{ cursor }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          press.current = null
          onCancel()
        }}
        onPointerLeave={() => {
          press.current = null
          onPointer(null)
        }}
        // Otherwise the middle button starts the browser's automatic scrolling
        onMouseDown={(event) => {
          if (event.button !== LEFT_BUTTON) {
            event.preventDefault()
          }
        }}
        onContextMenu={(event) => event.preventDefault()}
      />
    </div>
  )
}

function withAmplitude(scene: SceneToDraw, amplitude: number): SceneToDraw {
  const { results } = scene
  if (results === null || amplitude === 1) {
    return scene
  }
  const { scales } = results
  const displacementScale = scales.displacementScale * amplitude
  return {
    ...scene,
    results: { ...results, scales: { ...scales, displacementScale } },
  }
}

function pointOf(event: React.PointerEvent): ScreenPoint {
  return { x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY }
}

/** Positive when the wheel is turned up. */
function wheelSteps(event: WheelEvent): number {
  switch (event.deltaMode) {
    case WheelEvent.DOM_DELTA_PIXEL:
      return -event.deltaY / WHEEL_STEP_PIXELS
    case WheelEvent.DOM_DELTA_LINE:
      return -event.deltaY / WHEEL_STEP_LINES
    default:
      return -event.deltaY
  }
}

/** The canvas does not redraw itself once the font has been loaded. */
function useDrawingFont(): boolean {
  const [loaded, setLoaded] = React.useState(() =>
    document.fonts.check(DRAWING_FONT)
  )
  React.useEffect(() => {
    // Without the font, the drawing keeps the browser's default one
    document.fonts.load(DRAWING_FONT).then(
      () => setLoaded(true),
      () => {}
    )
  }, [])
  return loaded
}
