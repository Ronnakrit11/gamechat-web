const thbFmt = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 })
const numFmt = new Intl.NumberFormat("th-TH")
const compactFmt = new Intl.NumberFormat("th-TH", { notation: "compact", maximumFractionDigits: 1 })

export const thb = (n: number) => thbFmt.format(n || 0)
export const num = (n: number) => numFmt.format(n || 0)
export const compact = (n: number) => compactFmt.format(n || 0)

export function dateShort(d: string | null | undefined) {
  if (!d) return "-"
  try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" }) } catch { return d }
}

export function dateTime(d: string | null | undefined) {
  if (!d) return "-"
  try { return new Date(d).toLocaleString("th-TH", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) } catch { return d }
}

export function initials(first?: string, last?: string) {
  return ((first || "").trim().charAt(0) + (last || "").trim().charAt(0)).toUpperCase() || "?"
}
