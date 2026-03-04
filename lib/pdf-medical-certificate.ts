import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"
import { getFormLayout, getBlockLabel, renderCustomBlock } from "@/lib/form-layout-settings"

export interface MedCertPDFData {
  clinicName: string
  clinicAddress: string
  clinicPhone: string
  clinicLicenseNo?: string
  logoBase64?: string | null
  certificateNumber: string
  issueDate: string
  patientName: string
  patientIdCard?: string
  patientDob?: string
  patientAge?: number
  patientGender?: string
  patientPhone?: string
  doctorName: string
  doctorLicenseNo: string
  chiefComplaint?: string
  diagnosis?: string
  doctorOpinion?: string
  canWork: boolean
  restDays?: number
  restStartDate?: string
  restEndDate?: string
  otherAdvice?: string
  purpose?: string
}

function formatThaiDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" })
  } catch {
    return dateStr
  }
}

export function generateMedCertPDF(data: MedCertPDFData) {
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

  const layout = getFormLayout("medical_certificate")
  const enabled = layout.filter(b => b.enabled)

  const row = (label: string, value: string) => {
    pdf.setFont("Sarabun", "bold")
    pdf.text(label, margin, y)
    pdf.setFont("Sarabun", "normal")
    pdf.text(value, margin + 35, y)
    y += 5
  }

  const blockRenderers: Record<string, () => void> = {
    header: () => {
      if (data.logoBase64) {
        try {
          pdf.addImage(data.logoBase64, "AUTO", pageWidth / 2 - 8, y, 16, 16)
          y += 18
        } catch { /* ignore */ }
      }
      pdf.setFontSize(14)
      pdf.setFont("Sarabun", "bold")
      pdf.text(data.clinicName, pageWidth / 2, y, { align: "center" })
      y += 5
      pdf.setFontSize(8)
      pdf.setFont("Sarabun", "normal")
      if (data.clinicAddress) { pdf.text(data.clinicAddress, pageWidth / 2, y, { align: "center" }); y += 4 }
      const infoLine = [
        data.clinicLicenseNo ? `เลขที่ใบอนุญาต: ${data.clinicLicenseNo}` : "",
        data.clinicPhone ? `โทร: ${data.clinicPhone}` : "",
      ].filter(Boolean).join("  ")
      if (infoLine) { pdf.text(infoLine, pageWidth / 2, y, { align: "center" }); y += 4 }
      y += 4
    },
    title: () => {
      pdf.setFontSize(18)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("medical_certificate", "title"), pageWidth / 2, y, { align: "center" })
      y += 5
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "normal")
      pdf.text("Medical Certificate", pageWidth / 2, y, { align: "center" })
      y += 6
    },
    certificate_no: () => {
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.text(`เลขที่เอกสาร: ${data.certificateNumber}`, margin, y)
      pdf.text(`วันที่ออก: ${formatThaiDate(data.issueDate)}`, pageWidth - margin, y, { align: "right" })
      y += 6
      pdf.setDrawColor(180)
      pdf.setLineWidth(0.5)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 7
    },
    patient_info: () => {
      pdf.setFontSize(11)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("medical_certificate", "patient_info"), margin, y)
      y += 6
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      row("ชื่อ-สกุล:", data.patientName)
      if (data.patientIdCard) row("บัตรประชาชน:", data.patientIdCard)
      const patientLine2 = [
        data.patientDob ? `วันเกิด: ${formatThaiDate(data.patientDob)}` : "",
        data.patientAge ? `อายุ: ${data.patientAge} ปี` : "",
        data.patientGender === "male" ? "เพศ: ชาย" : data.patientGender === "female" ? "เพศ: หญิง" : "",
        data.patientPhone ? `โทร: ${data.patientPhone}` : "",
      ].filter(Boolean).join("   ")
      if (patientLine2) { pdf.text(patientLine2, margin, y); y += 5 }
      y += 3
      pdf.setFontSize(11)
      pdf.setFont("Sarabun", "bold")
      pdf.text("แพทย์ผู้ตรวจ", margin, y)
      y += 6
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      row("ชื่อแพทย์:", data.doctorName)
      row("เลข ว.:", data.doctorLicenseNo)
      y += 3
    },
    examination: () => {
      pdf.setFontSize(11)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("medical_certificate", "examination"), margin, y)
      y += 6
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      if (data.chiefComplaint) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("อาการสำคัญ:", margin, y)
        pdf.setFont("Sarabun", "normal")
        const lines = pdf.splitTextToSize(data.chiefComplaint, contentWidth - 35)
        pdf.text(lines, margin + 35, y)
        y += lines.length * 4.5 + 1
      }
      if (data.diagnosis) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("ผลตรวจ/วินิจฉัย:", margin, y)
        pdf.setFont("Sarabun", "normal")
        const lines = pdf.splitTextToSize(data.diagnosis, contentWidth - 35)
        pdf.text(lines, margin + 35, y)
        y += lines.length * 4.5 + 1
      }
      y += 4
    },
    doctor_opinion: () => {
      if (data.doctorOpinion) {
        pdf.setFontSize(9)
        pdf.setFont("Sarabun", "bold")
        pdf.text(getBlockLabel("medical_certificate", "doctor_opinion") + ":", margin, y)
        pdf.setFont("Sarabun", "normal")
        const lines = pdf.splitTextToSize(data.doctorOpinion, contentWidth - 35)
        pdf.text(lines, margin + 35, y)
        y += lines.length * 4.5 + 1
      }
    },
    rest_period: () => {
      pdf.setFontSize(11)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("medical_certificate", "rest_period"), margin, y)
      y += 6
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "normal")
      if (data.canWork) {
        pdf.text("☑ สามารถทำงาน/เรียนได้ตามปกติ", margin + 3, y)
        y += 5
        pdf.text("☐ ควรหยุดพัก", margin + 3, y)
      } else {
        pdf.text("☐ สามารถทำงาน/เรียนได้ตามปกติ", margin + 3, y)
        y += 5
        const restText = [
          `☑ ควรหยุดพัก ${data.restDays || "___"} วัน`,
          data.restStartDate ? `ตั้งแต่ ${formatThaiDate(data.restStartDate)}` : "",
          data.restEndDate ? `ถึง ${formatThaiDate(data.restEndDate)}` : "",
        ].filter(Boolean).join(" ")
        pdf.text(restText, margin + 3, y)
      }
      y += 5
      if (data.otherAdvice) {
        pdf.text(`☑ อื่นๆ: ${data.otherAdvice}`, margin + 3, y)
        y += 5
      }
      y += 4
    },
    purpose: () => {
      if (data.purpose) {
        pdf.setFontSize(9)
        pdf.setFont("Sarabun", "bold")
        pdf.text(getBlockLabel("medical_certificate", "purpose") + ":", margin, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.purpose, margin + 30, y)
        y += 6
      }
    },
    doctor_signature: () => {
      y = Math.max(y + 15, 220)
      const sigX = pageWidth - margin - 70
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.setDrawColor(150)
      pdf.line(sigX, y, sigX + 60, y)
      y += 4
      pdf.text(`(${data.doctorName})`, sigX + 30, y, { align: "center" })
      y += 4
      pdf.text(`ว.${data.doctorLicenseNo}`, sigX + 30, y, { align: "center" })
      y += 4
      pdf.text(getBlockLabel("medical_certificate", "doctor_signature"), sigX + 30, y, { align: "center" })
      y += 8
      pdf.setDrawColor(200)
      pdf.setLineDashPattern([2, 2], 0)
      pdf.rect(sigX + 5, y, 50, 20)
      pdf.setFontSize(7)
      pdf.setTextColor(180)
      pdf.text("ตราประทับ", sigX + 30, y + 12, { align: "center" })
      pdf.setTextColor(0)
      pdf.setLineDashPattern([], 0)
    },
    footer: () => {
      const footerY = pdf.internal.pageSize.getHeight() - 8
      pdf.setFontSize(7)
      pdf.setTextColor(150)
      pdf.text(
        `${data.certificateNumber} | ${data.clinicName} | พิมพ์เมื่อ ${new Date().toLocaleDateString("th-TH")}`,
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

  pdf.save(`${data.certificateNumber}.pdf`)
}
