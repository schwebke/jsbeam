import type { Status, Tool } from "@/app/state"
import { useLanguage } from "@/components/language-provider"
import type { WorldPoint } from "@/drawing/viewport"

export function StatusLine({
  status,
  position,
  tool,
}: {
  status: Status
  /** Of the pointer, null if it is outside of the drawing area. */
  position: WorldPoint | null
  tool: Tool
}) {
  const { texts, formatNumber } = useLanguage()
  const format = (value: number | undefined) =>
    value === undefined ? "-" : formatNumber(value)
  return (
    <div className="flex h-7 items-center gap-4 border-t px-2.5 text-xs whitespace-nowrap">
      <span role="status" className="w-56 truncate">
        {texts.status(status)}
      </span>
      <span className="w-28 truncate tabular-nums">
        X: {format(position?.x)}
      </span>
      <span className="w-28 truncate tabular-nums">
        Z: {format(position?.z)}
      </span>
      <span className="truncate">{texts.tool(tool)}</span>
    </div>
  )
}
