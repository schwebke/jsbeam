/**
 * Three decimals, as in JBeam's results. Java rounds halves to the even digit,
 * `toFixed` away from zero, for example 11.0625 to 11.062 and 11.063.
 */
export function formatNumber(value: number): string {
  const sign = value < 0 || Object.is(value, -0) ? "-" : ""
  const size = Math.abs(value)
  if (size >= 1e21) {
    // toFixed would use the exponential notation
    return `${sign}${BigInt(size)}.000`
  }

  const text = size.toFixed(3)
  // Exact halves have a finite binary representation with 4 decimals
  const scaled = size * 16
  const isHalf = Number.isInteger(scaled) && scaled % 2 === 1
  if (isHalf && Number(text.at(-1)) % 2 === 1) {
    return sign + text.slice(0, -1) + (Number(text.at(-1)) - 1)
  }
  return sign + text
}
