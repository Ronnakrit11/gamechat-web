export type FormType = "prescription" | "drug_label" | "appointment_slip" | "medical_certificate" | "referral" | "consent_form"

export type CustomBlockType = "default" | "custom_text" | "custom_image"

export interface FormBlock {
  id: string
  label: string
  enabled: boolean
  order: number
  type?: CustomBlockType
  content?: string
  fontSize?: "small" | "medium" | "large"
  fontStyle?: "normal" | "bold"
  align?: "left" | "center" | "right"
  imageWidth?: number
}

export interface FormLayout {
  formType: FormType
  blocks: FormBlock[]
}

export const FORM_TYPE_LABELS: Record<FormType, string> = {
  prescription: "ใบสั่งยา",
  drug_label: "ฉลากยา",
  appointment_slip: "ใบนัดหมาย",
  medical_certificate: "ใบรับรองแพทย์",
  referral: "ใบส่งต่อ",
  consent_form: "Consent Form",
}

// Default blocks per form type
const DEFAULT_BLOCKS: Record<FormType, FormBlock[]> = {
  prescription: [
    { id: "header", label: "Header (คลินิก/โลโก้)", enabled: true, order: 0 },
    { id: "title", label: "ชื่อเอกสาร (ใบสั่งยา)", enabled: true, order: 1 },
    { id: "patient_info", label: "ข้อมูลผู้ป่วย", enabled: true, order: 2 },
    { id: "allergies", label: "แพ้ยา", enabled: true, order: 3 },
    { id: "diagnosis", label: "การวินิจฉัย (Dx)", enabled: true, order: 4 },
    { id: "medication_list", label: "รายการยา", enabled: true, order: 5 },
    { id: "notes", label: "หมายเหตุแพทย์", enabled: true, order: 6 },
    { id: "doctor_signature", label: "ลายเซ็นแพทย์", enabled: true, order: 7 },
    { id: "footer", label: "Footer", enabled: true, order: 8 },
  ],
  drug_label: [
    { id: "clinic_info", label: "ข้อมูลคลินิก", enabled: true, order: 0 },
    { id: "patient_info", label: "ข้อมูลผู้ป่วย/HN", enabled: true, order: 1 },
    { id: "drug_info", label: "ชื่อยา/ความแรง", enabled: true, order: 2 },
    { id: "sig_dosage", label: "วิธีใช้/ขนาด/ระยะเวลา", enabled: true, order: 3 },
    { id: "quantity", label: "จำนวนจ่าย", enabled: true, order: 4 },
    { id: "warnings", label: "คำเตือน", enabled: true, order: 5 },
    { id: "dispenser", label: "วันที่จ่าย/ผู้จ่ายยา", enabled: true, order: 6 },
  ],
  appointment_slip: [
    { id: "header", label: "Header (คลินิก/โลโก้)", enabled: true, order: 0 },
    { id: "title", label: "ชื่อเอกสาร (ใบนัดหมาย)", enabled: true, order: 1 },
    { id: "patient_info", label: "ข้อมูลผู้ป่วย", enabled: true, order: 2 },
    { id: "appointment_details", label: "วันเวลานัด", enabled: true, order: 3 },
    { id: "doctor_service", label: "แพทย์/บริการ", enabled: true, order: 4 },
    { id: "notes", label: "หมายเหตุ", enabled: true, order: 5 },
    { id: "footer", label: "Footer", enabled: true, order: 6 },
  ],
  medical_certificate: [
    { id: "header", label: "Header (คลินิก/โลโก้)", enabled: true, order: 0 },
    { id: "title", label: "ชื่อเอกสาร (ใบรับรองแพทย์)", enabled: true, order: 1 },
    { id: "certificate_no", label: "เลขที่ใบรับรอง/วันที่", enabled: true, order: 2 },
    { id: "patient_info", label: "ข้อมูลผู้ป่วย", enabled: true, order: 3 },
    { id: "examination", label: "ผลการตรวจ/อาการ", enabled: true, order: 4 },
    { id: "doctor_opinion", label: "ความเห็นแพทย์", enabled: true, order: 5 },
    { id: "rest_period", label: "การหยุดพัก", enabled: true, order: 6 },
    { id: "purpose", label: "วัตถุประสงค์", enabled: true, order: 7 },
    { id: "doctor_signature", label: "ลายเซ็นแพทย์", enabled: true, order: 8 },
    { id: "footer", label: "Footer", enabled: true, order: 9 },
  ],
  referral: [
    { id: "header", label: "Header (คลินิก/โลโก้)", enabled: true, order: 0 },
    { id: "title", label: "ชื่อเอกสาร (ใบส่งต่อ)", enabled: true, order: 1 },
    { id: "referral_no", label: "เลขที่ส่งต่อ/วันที่", enabled: true, order: 2 },
    { id: "refer_to", label: "สถานพยาบาลปลายทาง", enabled: true, order: 3 },
    { id: "patient_info", label: "ข้อมูลผู้ป่วย", enabled: true, order: 4 },
    { id: "cc_hpi", label: "อาการสำคัญ/ประวัติ", enabled: true, order: 5 },
    { id: "chronic_allergy", label: "โรคประจำตัว/แพ้ยา", enabled: true, order: 6 },
    { id: "findings", label: "ผลตรวจสำคัญ", enabled: true, order: 7 },
    { id: "treatment_given", label: "การรักษาที่ได้ทำ", enabled: true, order: 8 },
    { id: "referral_reason", label: "เหตุผลส่งต่อ", enabled: true, order: 9 },
    { id: "attachments", label: "เอกสารแนบ", enabled: true, order: 10 },
    { id: "doctor_signature", label: "ลายเซ็นแพทย์", enabled: true, order: 11 },
    { id: "footer", label: "Footer", enabled: true, order: 12 },
  ],
  consent_form: [
    { id: "header", label: "Header (คลินิก/โลโก้)", enabled: true, order: 0 },
    { id: "title", label: "ชื่อเอกสาร (Consent)", enabled: true, order: 1 },
    { id: "patient_date", label: "ผู้รับบริการ/วันที่", enabled: true, order: 2 },
    { id: "procedure", label: "หัตถการ/การรักษา", enabled: true, order: 3 },
    { id: "objective", label: "วัตถุประสงค์/ขั้นตอน", enabled: true, order: 4 },
    { id: "risks", label: "ความเสี่ยง/ภาวะแทรกซ้อน", enabled: true, order: 5 },
    { id: "alternatives", label: "ทางเลือกอื่น", enabled: true, order: 6 },
    { id: "aftercare", label: "การดูแลหลังทำ", enabled: true, order: 7 },
    { id: "consent_decision", label: "ผลยินยอม/ไม่ยินยอม", enabled: true, order: 8 },
    { id: "signatures", label: "ลายเซ็น (ผู้ป่วย/แพทย์/พยาน)", enabled: true, order: 9 },
    { id: "footer", label: "Footer", enabled: true, order: 10 },
  ],
}

const STORAGE_PREFIX = "form_layout_"

export function getDefaultBlocks(formType: FormType): FormBlock[] {
  return DEFAULT_BLOCKS[formType].map(b => ({ ...b }))
}

export function getFormLayout(formType: FormType): FormBlock[] {
  if (typeof window === "undefined") return getDefaultBlocks(formType)
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + formType)
    if (!raw) return getDefaultBlocks(formType)
    const saved: FormBlock[] = JSON.parse(raw)
    // Merge with defaults: add any new blocks that were added after save
    const defaults = getDefaultBlocks(formType)
    const savedIds = new Set(saved.map(b => b.id))
    const merged = [...saved]
    for (const d of defaults) {
      if (!savedIds.has(d.id)) {
        merged.push({ ...d, order: merged.length })
      }
    }
    return merged.sort((a, b) => a.order - b.order)
  } catch {
    return getDefaultBlocks(formType)
  }
}

export function saveFormLayout(formType: FormType, blocks: FormBlock[]) {
  if (typeof window === "undefined") return
  const ordered = blocks.map((b, i) => ({ ...b, order: i }))
  localStorage.setItem(STORAGE_PREFIX + formType, JSON.stringify(ordered))
}

export function resetFormLayout(formType: FormType) {
  if (typeof window === "undefined") return
  localStorage.removeItem(STORAGE_PREFIX + formType)
}

export function isBlockEnabled(formType: FormType, blockId: string): boolean {
  const blocks = getFormLayout(formType)
  const block = blocks.find(b => b.id === blockId)
  return block ? block.enabled : true
}

export function getBlockLabel(formType: FormType, blockId: string): string {
  const blocks = getFormLayout(formType)
  const block = blocks.find(b => b.id === blockId)
  if (!block) {
    const def = getDefaultBlocks(formType).find(b => b.id === blockId)
    return def?.label || blockId
  }
  return block.label
}

export function getEnabledBlockIds(formType: FormType): string[] {
  return getFormLayout(formType).filter(b => b.enabled).map(b => b.id)
}

export function createCustomTextBlock(label: string): FormBlock {
  return {
    id: `custom_text_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    label,
    enabled: true,
    order: 999,
    type: "custom_text",
    content: "",
    fontSize: "medium",
    fontStyle: "normal",
    align: "left",
  }
}

export function createCustomImageBlock(label: string): FormBlock {
  return {
    id: `custom_image_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    label,
    enabled: true,
    order: 999,
    type: "custom_image",
    content: "",
    imageWidth: 60,
    align: "left",
  }
}

const FONT_SIZE_MAP = { small: 8, medium: 10, large: 14 } as const

export function renderCustomBlock(
  pdf: import("jspdf").jsPDF,
  block: FormBlock,
  y: number,
  margin: number,
  pageWidth: number
): number {
  if (block.type === "custom_text") {
    const text = block.content?.trim() || ""
    if (text) {
      const size = FONT_SIZE_MAP[block.fontSize || "medium"]
      pdf.setFontSize(size)
      pdf.setFont("Sarabun", block.fontStyle === "bold" ? "bold" : "normal")
      const contentWidth = pageWidth - margin * 2
      const lines: string[] = pdf.splitTextToSize(text, contentWidth)
      const align = block.align || "left"
      let textX = margin
      if (align === "center") textX = pageWidth / 2
      else if (align === "right") textX = pageWidth - margin
      const opts: { align?: "left" | "center" | "right" } = {}
      if (align !== "left") opts.align = align
      pdf.text(lines, textX, y, opts)
      y += lines.length * (size * 0.45) + 3
    } else {
      // Render label as placeholder when content is empty
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.setTextColor(180, 180, 180)
      pdf.text(`[${block.label}]`, margin, y)
      pdf.setTextColor(0, 0, 0)
      y += 6
    }
  } else if (block.type === "custom_image") {
    if (block.content) {
      try {
        const imgW = block.imageWidth || 60
        const imgH = imgW * 0.6
        let imgX = margin
        if (block.align === "center") imgX = (pageWidth - imgW) / 2
        else if (block.align === "right") imgX = pageWidth - margin - imgW
        pdf.addImage(block.content, "AUTO", imgX, y, imgW, imgH)
        y += imgH + 3
      } catch { /* ignore bad image */ }
    } else {
      // Render label as placeholder when no image uploaded
      pdf.setFontSize(9)
      pdf.setFont("Sarabun", "normal")
      pdf.setTextColor(180, 180, 180)
      pdf.text(`[${block.label} - ยังไม่ได้อัปโหลดรูป]`, margin, y)
      pdf.setTextColor(0, 0, 0)
      y += 6
    }
  }
  return y
}
