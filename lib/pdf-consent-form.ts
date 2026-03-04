import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"
import { getFormLayout, getBlockLabel, renderCustomBlock } from "@/lib/form-layout-settings"

export interface ConsentPDFData {
  clinicName: string
  clinicPhone?: string
  logoBase64?: string | null
  patientName: string
  consentDate: string
  procedureName: string
  procedureObjective?: string
  risks?: string
  alternatives?: string
  afterCare?: string
  isConsented: boolean
  declineReason?: string
  doctorName: string
  doctorLicenseNo: string
  witnessName?: string
}

function formatThaiDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" })
  } catch {
    return dateStr
  }
}

export function generateConsentPDF(data: ConsentPDFData) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })

  pdf.addFileToVFS("Sarabun-Regular.ttf", SARABUN_REGULAR)
  pdf.addFont("Sarabun-Regular.ttf", "Sarabun", "normal")
  pdf.addFileToVFS("Sarabun-Bold.ttf", SARABUN_BOLD)
  pdf.addFont("Sarabun-Bold.ttf", "Sarabun", "bold")

  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 18
  const contentWidth = pageWidth - margin * 2
  let y = margin

  pdf.setFont("Sarabun")

  const layout = getFormLayout("consent_form")
  const enabled = layout.filter(b => b.enabled)

  const section = (label: string, content: string | undefined) => {
    if (!content) return
    pdf.setFont("Sarabun", "bold")
    pdf.text(`• ${label}:`, margin + 3, y)
    y += 4.5
    pdf.setFont("Sarabun", "normal")
    const lines = pdf.splitTextToSize(content, contentWidth - 6)
    pdf.text(lines, margin + 6, y)
    y += lines.length * 4.5 + 2
  }

  const blockRenderers: Record<string, () => void> = {
    header: () => {
      if (data.logoBase64) {
        try {
          pdf.addImage(data.logoBase64, "AUTO", pageWidth / 2 - 8, y, 16, 16)
          y += 18
        } catch { /* ignore */ }
      }
      pdf.setFontSize(12)
      pdf.setFont("Sarabun", "bold")
      pdf.text(data.clinicName, pageWidth / 2, y, { align: "center" })
      y += 8
    },
    title: () => {
      pdf.setFontSize(16)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("consent_form", "title"), pageWidth / 2, y, { align: "center" })
      y += 5
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.text("Procedure / Treatment Consent", pageWidth / 2, y, { align: "center" })
      y += 8
      pdf.setDrawColor(180)
      pdf.setLineWidth(0.5)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 7
    },
    patient_date: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text("ผู้รับบริการ: ", margin, y)
      pdf.setFont("Sarabun", "normal")
      pdf.text(data.patientName, margin + 25, y)
      pdf.text(`วันที่: ${formatThaiDate(data.consentDate)}`, pageWidth - margin, y, { align: "right" })
      y += 7
    },
    procedure: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("consent_form", "procedure") + ": ", margin, y)
      pdf.setFont("Sarabun", "normal")
      const procLines = pdf.splitTextToSize(data.procedureName, contentWidth - 35)
      pdf.text(procLines, margin + 35, y)
      y += procLines.length * 5 + 4
    },
    objective: () => {
      pdf.setFontSize(9)
      section(getBlockLabel("consent_form", "objective"), data.procedureObjective)
    },
    risks: () => {
      pdf.setFontSize(9)
      section(getBlockLabel("consent_form", "risks"), data.risks)
    },
    alternatives: () => {
      pdf.setFontSize(9)
      section(getBlockLabel("consent_form", "alternatives"), data.alternatives)
    },
    aftercare: () => {
      pdf.setFontSize(9)
      section(getBlockLabel("consent_form", "aftercare"), data.afterCare)
      y += 4
    },
    consent_decision: () => {
      pdf.setDrawColor(220)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 6
      pdf.setFontSize(11)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("consent_form", "consent_decision") + ":", margin, y)
      y += 6
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "normal")
      if (data.isConsented) {
        pdf.text("☑ ยินยอมทำหัตถการ/รับการรักษา", margin + 5, y)
        y += 5
        pdf.text("☐ ไม่ยินยอม", margin + 5, y)
      } else {
        pdf.text("☐ ยินยอมทำหัตถการ/รับการรักษา", margin + 5, y)
        y += 5
        pdf.text("☑ ไม่ยินยอม", margin + 5, y)
        if (data.declineReason) {
          pdf.text(` (เหตุผล: ${data.declineReason})`, margin + 30, y)
        }
      }
      y += 10
    },
    signatures: () => {
      y = Math.max(y, 200)
      pdf.setDrawColor(200)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 10
      const colW = contentWidth / 3
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      const col1X = margin + colW * 0
      pdf.setDrawColor(150)
      pdf.line(col1X, y + 10, col1X + colW - 10, y + 10)
      pdf.text("ลายเซ็นผู้รับบริการ", col1X + (colW - 10) / 2, y + 14, { align: "center" })
      pdf.text(data.patientName, col1X + (colW - 10) / 2, y + 18, { align: "center" })
      const col2X = margin + colW * 1
      pdf.line(col2X, y + 10, col2X + colW - 10, y + 10)
      pdf.text("ลายเซ็นแพทย์", col2X + (colW - 10) / 2, y + 14, { align: "center" })
      pdf.text(`${data.doctorName} ว.${data.doctorLicenseNo}`, col2X + (colW - 10) / 2, y + 18, { align: "center" })
      const col3X = margin + colW * 2
      pdf.line(col3X, y + 10, col3X + colW - 10, y + 10)
      pdf.text("พยาน", col3X + (colW - 10) / 2, y + 14, { align: "center" })
      if (data.witnessName) {
        pdf.text(data.witnessName, col3X + (colW - 10) / 2, y + 18, { align: "center" })
      }
    },
    footer: () => {
      const footerY = pdf.internal.pageSize.getHeight() - 8
      pdf.setFontSize(7)
      pdf.setTextColor(150)
      pdf.text(
        `${data.clinicName} | พิมพ์เมื่อ ${new Date().toLocaleDateString("th-TH")}`,
        pageWidth / 2, footerY, { align: "center" }
      )
    },
  }

  for (const block of enabled) {
    const renderer = blockRenderers[block.id]
    if (renderer) {
      renderer()
    } else if (block.type === "custom_text" || block.type === "custom_image") {
      y = renderCustomBlock(pdf, block, y, margin, pageWidth)
    }
  }

  const dateStr = new Date().toISOString().split("T")[0]
  pdf.save(`consent-${dateStr}.pdf`)
}
