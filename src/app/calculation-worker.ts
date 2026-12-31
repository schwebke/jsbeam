import { calculate, type Calculation } from "./calculation.ts"

self.onmessage = ({ data }: MessageEvent<Calculation>) => {
  self.postMessage(calculate(data))
}
