import {
  createLucideIcon,
  DownloadIcon,
  FilePlusIcon,
  FolderOpenIcon,
  HandIcon,
  InfoIcon,
  MaximizeIcon,
  MousePointerIcon,
  MoveIcon,
  Redo2Icon,
  SaveIcon,
  ScanSearchIcon,
  SlidersHorizontalIcon,
  SquareDashedMousePointerIcon,
  Trash2Icon,
  Undo2Icon,
  UploadIcon,
  ZoomInIcon,
  ZoomOutIcon,
  type LucideIcon,
} from "lucide-react"

import type { ToolbarCommand } from "../i18n/texts.ts"

// JBeam's icons for nodes and elements, in the style of Lucide

const FreeNodeIcon = createLucideIcon("free-node", [
  ["circle", { cx: "12", cy: "12", r: "3", fill: "currentColor", key: "1" }],
])

const RotationNodeIcon = createLucideIcon("rotation-node", [
  [
    "rect",
    {
      x: "8",
      y: "8",
      width: "8",
      height: "8",
      fill: "currentColor",
      key: "1",
    },
  ],
])

const TrussIcon = createLucideIcon("truss", [
  ["circle", { cx: "5", cy: "12", r: "3", key: "1" }],
  ["circle", { cx: "19", cy: "12", r: "3", key: "2" }],
  ["path", { d: "M8 12h8", key: "3" }],
])

const EBBeamIcon = createLucideIcon("ebbeam", [
  ["path", { d: "M2 10h20", key: "1" }],
  ["path", { d: "M3 15h3", key: "2" }],
  ["path", { d: "M10.5 15h3", key: "3" }],
  ["path", { d: "M18 15h3", key: "4" }],
])

const EBSBeamIcon = createLucideIcon("ebsbeam", [
  ["path", { d: "M2 10h20", key: "1" }],
  ["path", { d: "M3 15h3", key: "2" }],
  ["path", { d: "M18 15h3", key: "3" }],
  ["path", { d: "M10 19V5L8 7", key: "4" }],
  ["path", { d: "M14 5v14l2-2", key: "5" }],
])

export const COMMAND_ICONS: Readonly<Record<ToolbarCommand, LucideIcon>> = {
  new: FilePlusIcon,
  open: FolderOpenIcon,
  upload: UploadIcon,
  save: SaveIcon,
  "download-json": DownloadIcon,
  undo: Undo2Icon,
  redo: Redo2Icon,
  select: MousePointerIcon,
  "select-window": SquareDashedMousePointerIcon,
  properties: SlidersHorizontalIcon,
  move: MoveIcon,
  delete: Trash2Icon,
  info: InfoIcon,
  "zoom-in": ZoomInIcon,
  "zoom-out": ZoomOutIcon,
  pan: HandIcon,
  "zoom-window": ScanSearchIcon,
  "show-all": MaximizeIcon,
  "node-free": FreeNodeIcon,
  "node-r": RotationNodeIcon,
  truss: TrussIcon,
  ebbeam: EBBeamIcon,
  ebsbeam: EBSBeamIcon,
}
