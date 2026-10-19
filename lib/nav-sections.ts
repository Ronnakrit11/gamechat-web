import type { LucideIcon } from "lucide-react"
import {
  Inbox,
  Radio,
  BookOpen,
  BrainCircuit,
  Sparkles,
  SlidersHorizontal,
  GitBranch,
  HandMetal,
  CalendarDays,
  Users,
  BarChart3,
  Bell,
  Activity,
  Building2,
  Stethoscope,
  DoorOpen,
  Briefcase,
  Pill,
  FileText,
  ClipboardEdit,
  Leaf,
  HandHeart,
  FlaskRound,
  Package,
  UserCircle,
  Sparkle,
  CreditCard,
  Star,
  Store,
  ShoppingBag,
  Receipt,
  Wallet,
  Landmark,
  Car,
  Wrench,
  Plug,
  Code2,
  FlaskConical,
  ScanLine,
} from "lucide-react"

export interface NavItem {
  title: string
  url: string
  icon: LucideIcon
  ownerOnly?: boolean
}

export interface NavSection {
  label: string
  items: NavItem[]
}

// Single source of truth for sidebar sections/items. Used by the sidebar to
// render the menu and by /admins to let an owner pick what each admin can see.
export const navSections: NavSection[] = [
  {
    label: "ข้อความ",
    items: [
      { title: "ข้อความ", url: "/inbox", icon: Inbox },
      { title: "บรอดเเคส", url: "/broadcast", icon: Radio },
    ],
  },
  {
    label: "AI & บอท",
    items: [
      { title: "ความรู้บอท", url: "/knowledge", icon: BookOpen },
      { title: "ความรู้ AI", url: "/ai-knowledge", icon: BrainCircuit },
      { title: "AI ตอบอัตโนมัติ", url: "/ai-auto-reply", icon: Sparkles },
      { title: "ตั้งค่าเริ่มต้นบอท/AI", url: "/bot-defaults", icon: SlidersHorizontal },
    ],
  },
  {
    label: "การตลาด",
    items: [
      { title: "Remarketing", url: "/flow-management", icon: GitBranch },
      { title: "Greeting Message", url: "/greeting-message", icon: HandMetal },
      { title: "การจอง", url: "/bookings", icon: CalendarDays },
    ],
  },
  {
    label: "จัดการระบบ",
    items: [
      { title: "เเอดมิน", url: "/admins", icon: Users },
      { title: "กราฟการทำงาน", url: "/admin-stats", icon: BarChart3, ownerOnly: true },
      { title: "เทเลแกรมแจ้งเตือน", url: "/telegram-notify", icon: Bell, ownerOnly: true },
    ],
  },
  {
    label: "คลินิก",
    items: [
      { title: "แดชบอร์ดคลินิก", url: "/clinic", icon: Activity, ownerOnly: true },
      { title: "นัดหมาย", url: "/appointments", icon: CalendarDays, ownerOnly: true },
      { title: "OPD วันนี้", url: "/opd-visits", icon: FileText, ownerOnly: true },
      { title: "ทะเบียนคนไข้", url: "/patients", icon: Users, ownerOnly: true },
    ],
  },
  {
    label: "คอร์ส & ค่ามือ",
    items: [
      { title: "ซื้อ/ใช้คอร์ส", url: "/course-purchases", icon: Receipt, ownerOnly: true },
      { title: "สรุปค่ามือหมอ", url: "/doctor-fees", icon: Wallet, ownerOnly: true },
    ],
  },
  {
    label: "ERP",
    items: [
      { title: "ERP Dashboard", url: "/erp-dashboard", icon: Activity, ownerOnly: true },
      { title: "ชำระเงิน", url: "/erp-payments", icon: CreditCard, ownerOnly: true },
      { title: "สรุปยอดรายวัน", url: "/erp-settlement", icon: Wallet, ownerOnly: true },
      { title: "รายรับ-รายจ่าย", url: "/erp-finance", icon: Receipt, ownerOnly: true },
      { title: "บัญชีธนาคาร", url: "/erp-bank-accounts", icon: Landmark, ownerOnly: true },
      { title: "หมวดหมู่การเงิน", url: "/erp-categories", icon: BookOpen, ownerOnly: true },
    ],
  },
  {
    label: "ตั้งค่าคลินิก",
    items: [
      { title: "แพทย์", url: "/doctors", icon: Stethoscope, ownerOnly: true },
      { title: "บริการ/หัตถการ", url: "/clinic-services", icon: Briefcase, ownerOnly: true },
      { title: "คอร์ส/Bundle", url: "/course-bundles", icon: Briefcase, ownerOnly: true },
      { title: "คลังยา", url: "/medications", icon: Pill, ownerOnly: true },
      { title: "ห้องตรวจ", url: "/examination-rooms", icon: DoorOpen, ownerOnly: true },
      { title: "สาขาคลินิก", url: "/clinics", icon: Building2, ownerOnly: true },
      { title: "ตั้งค่าฟอร์ม", url: "/form-settings", icon: ClipboardEdit, ownerOnly: true },
    ],
  },
  {
    label: "แพทย์แผนไทย",
    items: [
      { title: "เวชระเบียนแพทย์แผนไทย", url: "/ttm-records", icon: Leaf, ownerOnly: true },
      { title: "การรักษา", url: "/ttm-treatments", icon: HandHeart, ownerOnly: true },
      { title: "สูตรยาสมุนไพร", url: "/ttm-formulas", icon: FlaskRound, ownerOnly: true },
      { title: "แพ็กเกจการรักษา", url: "/ttm-packages", icon: Package, ownerOnly: true },
      { title: "นัดหมาย", url: "/ttm-appointments", icon: CalendarDays, ownerOnly: true },
      { title: "แบบประเมิน", url: "/ttm-assessments", icon: Activity, ownerOnly: true },
    ],
  },
  {
    label: "สปา / นวด",
    items: [
      { title: "สาขาสปา", url: "/spa-branches", icon: Building2, ownerOnly: true },
      { title: "แดชบอร์ดสปา", url: "/spa-dashboard", icon: Activity, ownerOnly: true },
      { title: "จองคิวสปา", url: "/spa-bookings", icon: CalendarDays, ownerOnly: true },
      { title: "เทอราปิสต์", url: "/therapists", icon: UserCircle, ownerOnly: true },
      { title: "บริการสปา", url: "/spa-services", icon: Sparkle, ownerOnly: true },
      { title: "ห้องนวด", url: "/spa-rooms", icon: DoorOpen, ownerOnly: true },
      { title: "ใบเสร็จ", url: "/spa-billing", icon: CreditCard, ownerOnly: true },
      { title: "สมาชิก / แพ็คเกจ", url: "/spa-memberships", icon: CreditCard, ownerOnly: true },
      { title: "รีวิว", url: "/spa-reviews", icon: Star, ownerOnly: true },
    ],
  },
  {
    label: "ธุรกิจ",
    items: [
      { title: "เเพคเกจ", url: "/packages", icon: Store, ownerOnly: true },
      { title: "สินค้า", url: "/products", icon: ShoppingBag, ownerOnly: true },
      { title: "เอกสาร", url: "/documents", icon: FileText, ownerOnly: true },
    ],
  },
  {
    label: "คลังสินค้า",
    items: [
      { title: "คลัง Dashboard", url: "/inv-dashboard", icon: BarChart3, ownerOnly: true },
      { title: "สินค้า/วัตถุดิบ", url: "/inv-items", icon: ShoppingBag, ownerOnly: true },
      { title: "รับเข้า/จ่ายออก", url: "/inv-movements", icon: Activity, ownerOnly: true },
      { title: "ตรวจนับสต็อก", url: "/inv-stock-count", icon: BookOpen, ownerOnly: true },
    ],
  },
  {
    label: "CRM ลูกค้า",
    items: [
      { title: "ลูกค้า CRM", url: "/crm-customers", icon: Users, ownerOnly: true },
      { title: "Loyalty แต้มสะสม", url: "/crm-loyalty", icon: Star, ownerOnly: true },
    ],
  },
  {
    label: "โชว์รูม / ศูนย์ซ่อม",
    items: [
      { title: "Dashboard รถ", url: "/car-dashboard", icon: Activity, ownerOnly: true },
      { title: "โชว์รูม", url: "/showrooms", icon: Building2, ownerOnly: true },
      { title: "รถในสต็อก", url: "/cars", icon: Car, ownerOnly: true },
      { title: "อะไหล่/อุปกรณ์", url: "/car-parts", icon: Package, ownerOnly: true },
      { title: "ลูกค้ารถ", url: "/car-customers", icon: Users, ownerOnly: true },
      { title: "จองรถ", url: "/car-bookings", icon: CalendarDays, ownerOnly: true },
      { title: "งานซ่อม/อู่สี", url: "/service-jobs", icon: Wrench, ownerOnly: true },
    ],
  },
  {
    label: "API Integration",
    items: [
      { title: "ตั้งค่า API Keys", url: "/integration-settings", icon: Plug, ownerOnly: true },
      { title: "API Docs", url: "/api-docs", icon: Code2, ownerOnly: true },
      { title: "ผล Lab (LIS)", url: "/integration-lis", icon: FlaskConical, ownerOnly: true },
      { title: "ผล Radiology (PACS)", url: "/integration-pacs", icon: ScanLine, ownerOnly: true },
    ],
  },
]
