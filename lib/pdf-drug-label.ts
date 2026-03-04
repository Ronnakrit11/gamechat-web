import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"
import { getFormLayout } from "@/lib/form-layout-settings"

export interface DrugLabelData {
  clinicName: string
  clinicPhone: string
  patientName: string
  patientHN?: string
  dispensedDate: string
  dispensedBy?: string
  items: {
    medicationName: string
    genericName?: string
    strength?: string
    quantity: number
    unit?: string
    dosage: string
    frequency: string
    duration: string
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

// Each label is ~100mm x 70mm, fits 2 columns x 4 rows = 8 labels per A4
const LABEL_W = 90
const LABEL_H = 62
const COLS = 2
const ROWS = 4
const PAGE_MARGIN_X = 15
const PAGE_MARGIN_Y = 12
const GAP_X = 10
const GAP_Y = 5

export function generateDrugLabelsPDF(data: DrugLabelData) {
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
    const pageIdx = Math.floor(labelIdx / (COLS * ROWS))

    if (labelIdx > 0 && col === 0 && row === 0) {
      pdf.addPage()
    }

    if (pageIdx > 0 && labelIdx === pageIdx * COLS * ROWS) {
      // already added page above
    }

    const x = PAGE_MARGIN_X + col * (LABEL_W + GAP_X)
    const y = PAGE_MARGIN_Y + row * (LABEL_H + GAP_Y)

    drawLabel(pdf, x, y, item, data)
    labelIdx++
  })

  const dateStr = new Date().toISOString().split("T")[0]
  pdf.save(`drug-labels-${dateStr}.pdf`)
}

function drawLabel(
  pdf: jsPDF,
  x: number,
  y: number,
  item: DrugLabelData["items"][0],
  data: DrugLabelData
) {
  const pad = 3
  const innerW = LABEL_W - pad * 2
  const layout = getFormLayout("drug_label")
  const enabledIds = new Set(layout.filter(b => b.enabled).map(b => b.id))

  // Border
  pdf.setDrawColor(180)
  pdf.setLineWidth(0.3)
  pdf.rect(x, y, LABEL_W, LABEL_H)

  let cy = y + pad + 1

  const blockRenderers: Record<string, () => void> = {
    clinic_info: () => {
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
    },
    patient_info: () => {
      pdf.setFontSize(7.5)
      pdf.setFont("Sarabun", "normal")
      pdf.text(`ผู้ป่วย: ${data.patientName}`, x + pad, cy)
      pdf.text(`วันที่: ${formatThaiDate(data.dispensedDate)}`, x + LABEL_W - pad, cy, { align: "right" })
      cy += 4
    },
    drug_info: () => {
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "bold")
      const drugNameThai = item.genericName || item.medicationName
      const drugLines = pdf.splitTextToSize(drugNameThai, innerW)
      pdf.text(drugLines, x + pad, cy)
      cy += drugLines.length * 3.5
    },
    quantity: () => {
      if (item.genericName && item.medicationName !== item.genericName) {
        pdf.setFontSize(7)
        pdf.setFont("Sarabun", "normal")
        const tradeLine = [
          item.medicationName,
          item.strength || "",
          `จำนวน: ${item.quantity} ${item.unit || "เม็ด"}`,
        ].filter(Boolean).join("  ")
        pdf.text(tradeLine, x + pad, cy)
        cy += 3.5
      } else {
        pdf.setFontSize(7)
        pdf.setFont("Sarabun", "normal")
        const infoLine = [item.strength || "", `จำนวน: ${item.quantity} ${item.unit || "เม็ด"}`].filter(Boolean).join("  ")
        pdf.text(infoLine, x + pad, cy)
        cy += 3.5
      }
      cy += 1
    },
    sig_dosage: () => {
      pdf.setFontSize(8)
      pdf.setFont("Sarabun", "bold")
      const usageLine = `${item.dosage} ${item.frequency}`
      const usageLines = pdf.splitTextToSize(usageLine, innerW)
      pdf.text(usageLines, x + pad, cy)
      cy += usageLines.length * 3.5
      pdf.setFont("Sarabun", "normal")
      pdf.setFontSize(7)
      if (item.duration) {
        pdf.text(`ระยะเวลา: ${item.duration}`, x + pad, cy)
        cy += 3.5
      }
    },
    warnings: () => {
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
    },
    dispenser: () => {
      if (data.dispensedBy) {
        pdf.setFont("Sarabun", "normal")
        pdf.setFontSize(6.5)
        pdf.text(`ผู้จ่าย: ${data.dispensedBy}`, x + pad, y + LABEL_H - pad)
      }
    },
  }

  for (const block of layout.filter(b => b.enabled)) {
    const renderer = blockRenderers[block.id]
    if (renderer) {
      renderer()
    } else if (block.type === "custom_text") {
      const txt = block.content?.trim() || ""
      if (txt) {
        const sz = block.fontSize === "small" ? 6.5 : block.fontSize === "large" ? 9 : 7.5
        pdf.setFontSize(sz)
        pdf.setFont("Sarabun", block.fontStyle === "bold" ? "bold" : "normal")
        const cLines: string[] = pdf.splitTextToSize(txt, innerW)
        pdf.text(cLines, x + pad, cy)
        cy += cLines.length * (sz * 0.45) + 2
      } else {
        pdf.setFontSize(6.5)
        pdf.setFont("Sarabun", "normal")
        pdf.setTextColor(180, 180, 180)
        pdf.text(`[${block.label}]`, x + pad, cy)
        pdf.setTextColor(0, 0, 0)
        cy += 3
      }
    } else if (block.type === "custom_image") {
      if (block.content) {
        try {
          const iw = Math.min(block.imageWidth || 30, innerW)
          const ih = iw * 0.6
          pdf.addImage(block.content, "AUTO", x + pad, cy, iw, ih)
          cy += ih + 2
        } catch { /* ignore */ }
      }
    }
  }
}
