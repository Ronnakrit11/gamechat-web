const STORAGE_KEY = "sidebar_sections"

export const TOGGLEABLE_SECTIONS: { key: string; label: string; description: string }[] = [
  { key: "คลินิก", label: "คลินิก", description: "แดชบอร์ด, นัดหมาย, OPD วันนี้, ทะเบียนคนไข้" },
  { key: "ตั้งค่าคลินิก", label: "ตั้งค่าคลินิก", description: "แพทย์, บริการ/หัตถการ, คอร์ส/Bundle, คลังยา, ห้องตรวจ, สาขา, ฟอร์ม" },
  { key: "แพทย์แผนไทย", label: "แพทย์แผนไทย", description: "เวชระเบียนแผนไทย, การรักษา, สูตรยาสมุนไพร, แพ็กเกจ, นัดหมาย, แบบประเมิน" },
  { key: "สปา / นวด", label: "สปา / นวด", description: "จองคิว, เทอราปิสต์, บริการสปา, ห้องนวด" },
  { key: "โชว์รูม / ศูนย์ซ่อม", label: "โชว์รูม / ศูนย์ซ่อม", description: "รถในสต็อก, จองรถ, งานซ่อม, อะไหล่" },
  { key: "คลังสินค้า", label: "คลังสินค้า", description: "สินค้า/วัตถุดิบ, รับเข้า/จ่ายออก, ตรวจนับสต็อก" },
  { key: "การเงิน", label: "การเงิน", description: "ภาพรวมการเงิน, รับเงิน, สรุปยอดรายวัน, บัญชีธนาคาร" },
  { key: "ธุรกิจ", label: "ธุรกิจ", description: "แพ็คเกจ, สินค้า, เอกสาร" },
  { key: "CRM ลูกค้า", label: "CRM ลูกค้า", description: "ลูกค้า CRM, Loyalty แต้มสะสม" },
  { key: "คอร์ส & ค่ามือ", label: "คอร์ส & ค่ามือ", description: "ซื้อ/ใช้คอร์ส, สรุปค่ามือหมอ" },
]

export function getSidebarSections(): Record<string, boolean> {
  if (typeof window === "undefined") return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

export function isSectionEnabled(sectionLabel: string): boolean {
  const settings = getSidebarSections()
  // Default: all sections are enabled if not explicitly set
  if (settings[sectionLabel] === undefined) return true
  return settings[sectionLabel]
}

export function setSidebarSections(sections: Record<string, boolean>) {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sections))
  // Dispatch storage event so sidebar re-renders
  window.dispatchEvent(new Event("sidebar-sections-changed"))
}
