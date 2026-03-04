import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"
import { getFormLayout, getBlockLabel, renderCustomBlock } from "@/lib/form-layout-settings"

export interface ReferralPDFData {
  clinicName: string
  clinicAddress?: string
  clinicPhone?: string
  logoBase64?: string | null
  referralNumber: string
  referralDate: string
  referToHospital: string
  patientName: string
  patientAge?: number
  patientGender?: string
  patientAddress?: string
  patientPhone?: string
  insuranceInfo?: string
  chiefComplaint?: string
  presentIllness?: string
  chronicDiseases?: string
  allergies?: string
  keyFindings?: string
  treatmentGiven?: string
  referralReason?: string
  attachments?: string
  doctorName: string
  doctorLicenseNo: string
}

function formatThaiDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" })
  } catch {
    return dateStr
  }
}

export function generateReferralPDF(data: ReferralPDFData) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })

  pdf.addFileToVFS("Sarabun-Regular.ttf", SARABUN_REGULAR)
  pdf.addFont("Sarabun-Regular.ttf", "Sarabun", "normal")
  pdf.addFileToVFS("Sarabun-Bold.ttf", SARABUN_BOLD)
  pdf.addFont("Sarabun-Bold.ttf", "Sarabun", "bold")

  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 15
  const contentWidth = pageWidth - margin * 2
  let y = margin

  pdf.setFont("Sarabun")

  const layout = getFormLayout("referral")
  const enabled = layout.filter(b => b.enabled)

  const field = (label: string, value: string | undefined, inline = false) => {
    if (!value) return
    pdf.setFont("Sarabun", "bold")
    pdf.text(`${label}: `, margin, y)
    pdf.setFont("Sarabun", "normal")
    const labelW = pdf.getTextWidth(`${label}: `)
    const lines = pdf.splitTextToSize(value, contentWidth - labelW)
    pdf.text(lines, margin + labelW, y)
    y += lines.length * 4.5 + (inline ? 0 : 1)
  }

  const blockRenderers: Record<string, () => void> = {
    header: () => {
      if (data.logoBase64) {
        try { pdf.addImage(data.logoBase64, "AUTO", margin, y, 14, 14) } catch { /* ignore */ }
      }
      const textX = data.logoBase64 ? margin + 17 : margin
      pdf.setFontSize(12)
      pdf.setFont("Sarabun", "bold")
      pdf.text(data.clinicName, textX, y + 5)
      pdf.setFontSize(8)
      pdf.setFont("Sarabun", "normal")
      if (data.clinicPhone) pdf.text(`โทร: ${data.clinicPhone}`, textX, y + 10)
      y = Math.max(y + 16, y + 14) + 2
    },
    title: () => {
      pdf.setFontSize(16)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("referral", "title"), pageWidth / 2, y, { align: "center" })
      y += 7
    },
    referral_no: () => {
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.text(`เลขที่: ${data.referralNumber}`, margin, y)
      pdf.text(`วันที่: ${formatThaiDate(data.referralDate)}`, pageWidth - margin, y, { align: "right" })
      y += 5
    },
    refer_to: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(`ถึง: ${data.referToHospital || "____________________"}`, margin, y)
      y += 6
      pdf.setDrawColor(180)
      pdf.setLineWidth(0.5)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 6
    },
    patient_info: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("referral", "patient_info"), margin, y)
      y += 5
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      field("ชื่อ-สกุล", data.patientName)
      const demographics = [
        data.patientAge ? `อายุ: ${data.patientAge} ปี` : "",
        data.patientGender === "male" ? "เพศ: ชาย" : data.patientGender === "female" ? "เพศ: หญิง" : "",
      ].filter(Boolean).join("   ")
      if (demographics) { pdf.text(demographics, margin, y); y += 5 }
      field("ที่อยู่/โทร", [data.patientAddress, data.patientPhone].filter(Boolean).join("  โทร: "))
      field("สิทธิการรักษา", data.insuranceInfo)
      y += 3
    },
    cc_hpi: () => {
      pdf.setDrawColor(220)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 5
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("referral", "cc_hpi"), margin, y)
      y += 5
      pdf.setFontSize(9)
      field("อาการสำคัญ (CC)", data.chiefComplaint)
      field("ประวัติปัจจุบัน (HPI)", data.presentIllness)
    },
    chronic_allergy: () => {
      pdf.setFontSize(9)
      field("โรคประจำตัว/แพ้ยา", [data.chronicDiseases, data.allergies].filter(Boolean).join(" / แพ้ยา: "))
    },
    findings: () => {
      pdf.setFontSize(9)
      field(getBlockLabel("referral", "findings"), data.keyFindings)
    },
    treatment_given: () => {
      pdf.setFontSize(9)
      field(getBlockLabel("referral", "treatment_given"), data.treatmentGiven)
      y += 3
    },
    referral_reason: () => {
      pdf.setDrawColor(220)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 5
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("referral", "referral_reason"), margin, y)
      y += 5
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      const reasons = ["วินิจฉัยเพิ่มเติม", "รักษาต่อ", "ฉุกเฉิน", "อื่นๆ"]
      const selectedReason = data.referralReason || ""
      reasons.forEach((r) => {
        const checked = selectedReason.toLowerCase().includes(r.toLowerCase()) || selectedReason.toLowerCase().includes(r.split("/")[0].toLowerCase())
        pdf.text(`${checked ? "☑" : "☐"} ${r}`, margin + 3, y)
        y += 4.5
      })
      y += 3
    },
    attachments: () => {
      if (data.attachments) {
        pdf.setFontSize(9)
        pdf.setFont("Sarabun", "bold")
        pdf.text(getBlockLabel("referral", "attachments") + ":", margin, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.attachments, margin + 22, y)
        y += 6
      }
    },
    doctor_signature: () => {
      y = Math.max(y + 10, 220)
      pdf.setDrawColor(200)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 8
      const sigX = pageWidth - margin - 70
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.text(`แพทย์ผู้ส่งต่อ: ${data.doctorName}`, sigX, y)
      y += 4.5
      pdf.text(`ว.${data.doctorLicenseNo}`, sigX, y)
      y += 8
      pdf.setDrawColor(150)
      pdf.line(sigX, y, sigX + 60, y)
      y += 4
      pdf.setFontSize(8)
      pdf.text(getBlockLabel("referral", "doctor_signature"), sigX + 30, y, { align: "center" })
    },
    footer: () => {
      const footerY = pdf.internal.pageSize.getHeight() - 8
      pdf.setFontSize(7)
      pdf.setTextColor(150)
      pdf.text(
        `${data.referralNumber} | ${data.clinicName} | พิมพ์เมื่อ ${new Date().toLocaleDateString("th-TH")}`,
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

  pdf.save(`${data.referralNumber}.pdf`)
}
