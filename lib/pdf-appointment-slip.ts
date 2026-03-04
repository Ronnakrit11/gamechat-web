import jsPDF from "jspdf"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"
import { getFormLayout, getBlockLabel, renderCustomBlock } from "@/lib/form-layout-settings"

export interface AppointmentSlipData {
  clinicName: string
  clinicAddress?: string
  clinicPhone?: string
  logoBase64?: string | null
  patientName: string
  patientHN?: string
  patientPhone?: string
  appointmentDate: string
  startTime: string
  endTime?: string
  doctorName?: string
  serviceName?: string
  room?: string
  reason?: "followup" | "procedure" | "medication" | "lab" | "other" | string
  reasonDetail?: string
  notes?: string
}

function formatThaiDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric", weekday: "long" })
  } catch {
    return dateStr
  }
}

function formatTime(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
  } catch {
    return dateStr
  }
}

const REASON_LABELS: Record<string, string> = {
  followup: "ติดตามอาการ",
  procedure: "ทำหัตถการ",
  medication: "รับยา",
  lab: "ตรวจแลบ",
  other: "อื่นๆ",
}

export function generateAppointmentSlipPDF(data: AppointmentSlipData) {
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" })

  pdf.addFileToVFS("Sarabun-Regular.ttf", SARABUN_REGULAR)
  pdf.addFont("Sarabun-Regular.ttf", "Sarabun", "normal")
  pdf.addFileToVFS("Sarabun-Bold.ttf", SARABUN_BOLD)
  pdf.addFont("Sarabun-Bold.ttf", "Sarabun", "bold")

  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 12
  let y = margin

  pdf.setFont("Sarabun")

  const layout = getFormLayout("appointment_slip")
  const enabled = layout.filter(b => b.enabled)
  const leftCol = margin
  const rightCol = pageWidth / 2 + 5

  const blockRenderers: Record<string, () => void> = {
    header: () => {
      let logoWidth = 0
      const logoSize = 14
      if (data.logoBase64) {
        try {
          pdf.addImage(data.logoBase64, "AUTO", margin, y, logoSize, logoSize)
          logoWidth = logoSize + 3
        } catch { /* ignore */ }
      }
      const textX = margin + logoWidth
      pdf.setFontSize(12)
      pdf.setFont("Sarabun", "bold")
      pdf.text(data.clinicName, textX, y + 5)
      pdf.setFontSize(8)
      pdf.setFont("Sarabun", "normal")
      if (data.clinicAddress) pdf.text(data.clinicAddress, textX, y + 9)
      if (data.clinicPhone) pdf.text(`โทร: ${data.clinicPhone}`, textX, y + 13)
      y = Math.max(y + logoSize, y + 16) + 2
    },
    title: () => {
      pdf.setFontSize(16)
      pdf.setFont("Sarabun", "bold")
      pdf.text(getBlockLabel("appointment_slip", "title"), pageWidth / 2, y, { align: "center" })
      y += 8
      pdf.setDrawColor(180)
      pdf.setLineWidth(0.5)
      pdf.line(margin, y, pageWidth - margin, y)
      y += 7
    },
    patient_info: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "bold")
      pdf.text("ผู้รับบริการ:", leftCol, y)
      pdf.setFont("Sarabun", "normal")
      pdf.text(data.patientName, leftCol + 25, y)
      if (data.patientHN) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("HN:", rightCol, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.patientHN, rightCol + 10, y)
      }
      y += 5.5
      if (data.patientPhone) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("โทร:", leftCol, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.patientPhone, leftCol + 12, y)
        y += 5.5
      }
      y += 3
    },
    appointment_details: () => {
      pdf.setFontSize(13)
      pdf.setFont("Sarabun", "bold")
      pdf.text(`วันนัด: ${formatThaiDate(data.appointmentDate)}`, leftCol, y)
      y += 6
      pdf.setFontSize(12)
      const timeStr = data.endTime
        ? `เวลา: ${formatTime(data.startTime)} - ${formatTime(data.endTime)}`
        : `เวลา: ${formatTime(data.startTime)}`
      pdf.text(timeStr, leftCol, y)
      y += 6
      if (data.reason) {
        pdf.setFontSize(10)
        pdf.setFont("Sarabun", "bold")
        pdf.text("เหตุผลนัด:", leftCol, y)
        pdf.setFont("Sarabun", "normal")
        const reasonText = REASON_LABELS[data.reason] || data.reason
        pdf.text(reasonText + (data.reasonDetail ? ` - ${data.reasonDetail}` : ""), leftCol + 22, y)
        y += 5.5
      }
    },
    doctor_service: () => {
      pdf.setFontSize(10)
      pdf.setFont("Sarabun", "normal")
      if (data.doctorName) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("แพทย์/แผนก:", leftCol, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.doctorName, leftCol + 27, y)
        y += 5
      }
      if (data.serviceName) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("บริการ:", leftCol, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.serviceName, leftCol + 16, y)
        y += 5
      }
      if (data.room) {
        pdf.setFont("Sarabun", "bold")
        pdf.text("ห้อง:", leftCol, y)
        pdf.setFont("Sarabun", "normal")
        pdf.text(data.room, leftCol + 12, y)
        y += 5
      }
      y += 3
    },
    notes: () => {
      if (data.notes) {
        y += 2
        pdf.setDrawColor(200)
        pdf.line(margin, y, pageWidth - margin, y)
        y += 5
        pdf.setFont("Sarabun", "bold")
        pdf.text(getBlockLabel("appointment_slip", "notes") + ":", leftCol, y)
        y += 4.5
        pdf.setFont("Sarabun", "normal")
        const noteLines = pdf.splitTextToSize(data.notes, pageWidth - margin * 2)
        pdf.text(noteLines, leftCol, y)
      }
    },
    footer: () => {
      const footerY = pdf.internal.pageSize.getHeight() - 6
      pdf.setFontSize(7)
      pdf.setTextColor(150)
      pdf.text(
        `${data.clinicName} | กรุณานำใบนัดนี้มาด้วยทุกครั้ง`,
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
  pdf.save(`appointment-slip-${dateStr}.pdf`)
}
