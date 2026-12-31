import type { Status, Tool } from "@/app/state"
import { useLanguage } from "@/components/language-provider"
import { Button } from "@/components/ui/button"
import type { WorldPoint } from "@/drawing/viewport"

export function StatusLine({
  status,
  position,
  tool,
  eigenmode,
  isCalculating,
  onCancelCalculation,
}: {
  status: Status
  /** Of the pointer, null if it is outside of the drawing area. */
  position: WorldPoint | null
  tool: Tool
  /** The one that is shown, if there is one. */
  eigenmode: { readonly index: number; readonly frequency: number } | null
  isCalculating: boolean
  onCancelCalculation: () => void
}) {
  const { texts, formatNumber, formatSignificant } = useLanguage()
  const format = (value: number | undefined) =>
    value === undefined ? "-" : formatNumber(value)
  return (
    <div className="flex h-7 items-center gap-4 border-t px-2.5 text-xs whitespace-nowrap">
      <span role="status" className="w-56 truncate">
        {isCalculating ? texts.calculating : texts.status(status)}
      </span>
      <span className="w-28 truncate tabular-nums">
        X: {format(position?.x)}
      </span>
      <span className="w-28 truncate tabular-nums">
        Z: {format(position?.z)}
      </span>
      <span className="truncate">{texts.tool(tool)}</span>
      {eigenmode && (
        <span className="truncate tabular-nums">
          {texts.eigenmode(
            eigenmode.index,
            formatSignificant(eigenmode.frequency)
          )}
        </span>
      )}
      {isCalculating && (
        <Button
          variant="outline"
          size="xs"
          className="ml-auto"
          onClick={onCancelCalculation}
        >
          {texts.cancelCalculation}
        </Button>
      )}
    </div>
  )
}
