import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"
import { getFormLayout, getBlockLabel, renderCustomBlock } from "@/lib/form-layout-settings"

export interface PrescriptionPDFData {
  // Clinic
  clinicName: string
  clinicAddress: string
  clinicPhone: string
  clinicLicenseNo?: string
  logoBase64?: string | null
  // Prescription
  prescriptionId: string
  prescriptionDate: string
  prescriptionNotes?: string
  // Patient
  patientName: string
  patientHN?: string
  patientAge?: number
  patientWeight?: number
  patientAllergies?: string
  // Diagnosis
  diagnosis?: string
  // Doctor
  doctorName: string
  doctorLicenseNumber: string
  // Items
  items: {
    medicationName: string
    genericName?: string
    strength?: string
    form?: string
    dosage: string
    frequency: string
    duration: string
    quantity: number
    unit?: string
    warnings?: string
  }[]
}

function formatThaiDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" })
  } catch {
    return dateStr
  }
}

export function generatePrescriptionPDF(data: PrescriptionPDFData) {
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

  const layout = getFormLayout("prescription")
  const enabled = layout.filter(b => b.enabled)
  const rxNumber = `RX-${data.prescriptionId.substring(0, 8).toUpperCase()}`

  const blockRenderers: Record<string, () => void> = {
    header: () => {
      let logoWidth = 0
      const logoSize = 16
      if (data.logoBase64) {
        try {
          pdf.addImage(data.logoBase64, "AUTO", margin, y, logoSize, logoSize)
          logoWidth = logoSize + 3
        } catch { /* ignore */ }
      }
      const textX = margin + logoWidth
      pdf.setFontSize(13)
      pdf.setFont("Sarabun", "bold")
      pdf.text(data.clinicName, textX, y + 6)
      pdf.setFontSize(8)
      pdf.setFont("Sarabun", "normal")
      if (data.clinicAddress) pdf.text(data.clinicAddress, textX, y + 11)
      const infoLine = [
        data.clinicLicenseNo ? `เลขที่ใบอนุญาต: ${data.clinicLicenseNo}` : "",
        data.clinicPhone ? `โทร: ${data.clinicPhone}` : "",
      ].filter(Boolean).join("  ")
      if (infoLine) pdf.text(infoLine, textX, y + 15)
      y = Math.max(y + logoSize, y + 18) + 4
      pdf.setDrawColor(180)
      pdf.setLineWidth(0.5)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 6
    },
    title: () => {
      pdf.setFontSize(16)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("prescription", "title"), pageWidth - margin, y - 24, { align: "right" })
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.text(`เลขที่: ${rxNumber}`, pageWidth - margin, y - 18, { align: "right" })
      pdf.text(`วันที่: ${formatThaiDate(data.prescriptionDate)}`, pageWidth - margin, y - 14, { align: "right" })
    },
    patient_info: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("prescription", "patient_info"), margin, y)
      y += 5
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      const patientLine1 = [
        `ผู้ป่วย: ${data.patientName}`,
        data.patientHN ? `HN: ${data.patientHN}` : "",
        data.patientAge ? `อายุ: ${data.patientAge} ปี` : "",
        data.patientWeight ? `น้ำหนัก: ${data.patientWeight} kg` : "",
      ].filter(Boolean).join("   ")
      pdf.text(patientLine1, margin, y)
      y += 4.5
    },
    allergies: () => {
      pdf.setFontSize(9)
      const hasAllergy = data.patientAllergies && data.patientAllergies.trim() !== "" && data.patientAllergies !== "-"
      if (hasAllergy) {
        pdf.setFont("Sarabun", "bold")
        pdf.setTextColor(200, 0, 0)
        pdf.text(`⚠ แพ้ยา: ${data.patientAllergies}`, margin, y)
        pdf.setTextColor(0, 0, 0)
        pdf.setFont("Sarabun", "normal")
      } else {
        pdf.setFont("Sarabun", "normal")
        pdf.text("แพ้ยา: ☐ ไม่มี", margin, y)
      }
      y += 4.5
    },
    diagnosis: () => {
      if (data.diagnosis) {
        pdf.setFontSize(9)
        pdf.setFont("Sarabun", "normal")
        pdf.text(`การวินิจฉัย (Dx): ${data.diagnosis}`, margin, y)
        y += 4.5
      }
      y += 3
      pdf.setDrawColor(200)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 6
    },
    medication_list: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("prescription", "medication_list"), margin, y)
      y += 6
      data.items.forEach((item, idx) => {
        if (y > 250) { pdf.addPage(); y = margin }
        pdf.setFontSize(9)
        pdf.setFont("Sarabun", "bold")
        const drugName = item.genericName ? `${item.genericName} (${item.medicationName})` : item.medicationName
        const strengthStr = item.strength ? `  ${item.strength}` : ""
        const formStr = item.form ? `  ${item.form}` : ""
        pdf.text(`${idx + 1}) ${drugName}${strengthStr}${formStr}`, margin, y)
        y += 4.5
        pdf.setFont("Sarabun", "normal")
        pdf.text(`   Sig: ${item.dosage} ${item.frequency} ${item.duration}`, margin, y)
        y += 4.5
        const qtyUnit = item.unit || "เม็ด"
        let qtyLine = `   จำนวนจ่าย: ${item.quantity} ${qtyUnit}`
        if (item.warnings) qtyLine += `   คำเตือน: ${item.warnings}`
        pdf.text(qtyLine, margin, y)
        y += 6
      })
      y += 4
    },
    notes: () => {
      if (data.prescriptionNotes) {
        pdf.setDrawColor(200)
        pdf.line(margin, y, pageWidth - margin, y)
        y += 5
        pdf.setFontSize(9)
        pdf.setFont("Sarabun", "bold")
        pdf.text(getBlockLabel("prescription", "notes") + ":", margin, y)
        y += 4.5
        pdf.setFont("Sarabun", "normal")
        const noteLines = pdf.splitTextToSize(data.prescriptionNotes, contentWidth)
        pdf.text(noteLines, margin, y)
        y += noteLines.length * 4 + 4
      }
    },
    doctor_signature: () => {
      y = Math.max(y + 10, 220)
      pdf.setDrawColor(200)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 8
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      const sigX = pageWidth - margin - 70
      pdf.text(`แพทย์: ${data.doctorName}`, sigX, y)
      y += 4.5
      pdf.text(`ว.${data.doctorLicenseNumber}`, sigX, y)
      y += 8
      pdf.setDrawColor(150)
      pdf.line(sigX, y, sigX + 60, y)
      y += 4
      pdf.setFontSize(8)
      pdf.text(getBlockLabel("prescription", "doctor_signature"), sigX + 30, y, { align: "center" })
    },
    footer: () => {
      const footerY = pdf.internal.pageSize.getHeight() - 8
      pdf.setFontSize(7)
      pdf.setTextColor(150)
      pdf.text(
        `${rxNumber} | ${data.clinicName} | พิมพ์เมื่อ ${new Date().toLocaleDateString("th-TH")}`,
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

  pdf.save(`${rxNumber}.pdf`)
}
