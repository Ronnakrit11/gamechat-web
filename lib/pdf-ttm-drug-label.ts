import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"

export interface TTMHerbLabelData {
  clinicName: string
  clinicPhone: string
  patientName: string
  dispensedDate: string
  items: {
    herbName: string
    thaiName?: string
    amount: number
    adjustedAmount?: number
    unit?: string
    usageInstruction?: string
    warnings?: string
  }[]
}

function formatThaiDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" })
  } catch {
    return dateStr
  }
}

// Each label is ~90mm x 62mm, fits 2 columns x 4 rows = 8 labels per A4
const LABEL_W = 90
const LABEL_H = 62
const COLS = 2
const ROWS = 4
const PAGE_MARGIN_X = 15
const PAGE_MARGIN_Y = 12
const GAP_X = 10
const GAP_Y = 5

export function generateTTMHerbLabelsPDF(data: TTMHerbLabelData) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })

  pdf.addFileToVFS("Sarabun-Regular.ttf", SARABUN_REGULAR)
  pdf.addFont("Sarabun-Regular.ttf", "Sarabun", "normal")
  pdf.addFileToVFS("Sarabun-Bold.ttf", SARABUN_BOLD)
  pdf.addFont("Sarabun-Bold.ttf", "Sarabun", "bold")

  pdf.setFont("Sarabun")

  let labelIdx = 0

  data.items.forEach((item) => {
    const col = labelIdx % COLS
    const row = Math.floor(labelIdx / COLS) % ROWS

    if (labelIdx > 0 && col === 0 && row === 0) {
      pdf.addPage()
    }

    const x = PAGE_MARGIN_X + col * (LABEL_W + GAP_X)
    const y = PAGE_MARGIN_Y + row * (LABEL_H + GAP_Y)

    drawHerbLabel(pdf, x, y, item, data)
    labelIdx++
  })

  const dateStr = new Date().toISOString().split("T")[0]
  pdf.save(`ttm-herb-labels-${dateStr}.pdf`)
}

function drawHerbLabel(
  pdf: jsPDF,
  x: number,
  y: number,
  item: TTMHerbLabelData["items"][0],
  data: TTMHerbLabelData
) {
  const pad = 3
  const innerW = LABEL_W - pad * 2

  // Border
  pdf.setDrawColor(180)
  pdf.setLineWidth(0.3)
  pdf.rect(x, y, LABEL_W, LABEL_H)

  let cy = y + pad + 1

  // Clinic info
  pdf.setFontSize(8)
  pdf.setFont("Sarabun", "bold")
  pdf.text(data.clinicName, x + pad, cy)
  if (data.clinicPhone) {
    pdf.setFont("Sarabun", "normal")
    pdf.text(`โทร: ${data.clinicPhone}`, x + LABEL_W - pad, cy, { align: "right" })
  }
  cy += 3.5
  pdf.setDrawColor(200)
  pdf.line(x + pad, cy, x + LABEL_W - pad, cy)
  cy += 3

  // Patient info
  pdf.setFontSize(7.5)
  pdf.setFont("Sarabun", "normal")
  pdf.text(`ผู้ป่วย: ${data.patientName}`, x + pad, cy)
  pdf.text(`วันที่: ${formatThaiDate(data.dispensedDate)}`, x + LABEL_W - pad, cy, { align: "right" })
  cy += 4

  // Herb name
  pdf.setFontSize(9)
  pdf.setFont("Sarabun", "bold")
  const herbName = item.thaiName || item.herbName
  const herbLines = pdf.splitTextToSize(herbName, innerW)
  pdf.text(herbLines, x + pad, cy)
  cy += herbLines.length * 3.5

  // Amount
  pdf.setFontSize(7)
  pdf.setFont("Sarabun", "normal")
  const amt = item.adjustedAmount || item.amount
  const infoLine = `จำนวน: ${amt} ${item.unit || "กรัม"}`
  pdf.text(infoLine, x + pad, cy)
  cy += 3.5
  cy += 1

  // Usage instruction
  if (item.usageInstruction) {
    pdf.setFontSize(8)
    pdf.setFont("Sarabun", "bold")
    const usageLines = pdf.splitTextToSize(item.usageInstruction, innerW)
    pdf.text(usageLines, x + pad, cy)
    cy += usageLines.length * 3.5
  }

  // Warnings
  if (item.warnings) {
    cy += 1
    pdf.setFontSize(7)
    pdf.setFont("Sarabun", "bold")
    pdf.setTextColor(180, 0, 0)
    const warnLines = pdf.splitTextToSize(`⚠ ${item.warnings}`, innerW)
    pdf.text(warnLines, x + pad, cy)
    pdf.setTextColor(0, 0, 0)
    cy += warnLines.length * 3
  }
}
