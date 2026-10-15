"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Inbox,
  MessageSquare,
  Settings,
  Plus,
  ChevronDown,
  Users,
  Store,
  Facebook,
  Instagram,
  Send,
  Radio,
  BarChart3,
  Clock,
  Bell,
  BookOpen,
  Sparkles,
  GitBranch,
  HandMetal,
  BrainCircuit,
  SlidersHorizontal,
  ShoppingBag,
  FileText,
  CalendarDays,
  Stethoscope,
  Pill,
  Briefcase,
  Building2,
  Activity,
  UserCircle,
  Sparkle,
  DoorOpen,
  CreditCard,
  Star,
  Landmark,
  Wallet,
  Receipt,
  Car,
  Wrench,
  Package,
  ClipboardEdit,
  Plug,
  FlaskConical,
  ScanLine,
  Code2,
  ShieldCheck,
  Leaf,
  HandHeart,
  Flower2,
  FlaskRound,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
import { ClinicSelector } from "@/components/clinic-selector"
import { SpaBranchSelector } from "@/components/spa-branch-selector"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Badge } from "@/components/ui/badge"
import { useInboxStore } from "@/store/inbox.store"
import { isSectionEnabled, TOGGLEABLE_SECTIONS } from "@/lib/sidebar-settings"

function parseJwt(token: string) {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

function getUserFromToken() {
  if (typeof window === 'undefined') return null
  const token = localStorage.getItem('token')
  if (!token) return null
  const payload = parseJwt(token)
  if (!payload) return null
  return {
    name: payload.email?.split('@')[0] || 'User',
    email: payload.email || '',
    avatar: '',
    type: payload.type || 'user', // 'user' for main user, 'admin' for sub-admin
    role: payload.role || '',
    is_primary_owner: payload.is_primary_owner || false,
    allowed_channels: payload.allowed_channels || [],
    package_id: payload.package_id || '',
    package_expires_at: payload.package_expires_at || null,
    max_line_accounts: payload.max_line_accounts || 0,
    max_whatsapp_accounts: payload.max_whatsapp_accounts || 0,
    max_facebook_pages: payload.max_facebook_pages || 0,
    max_telegram_accounts: payload.max_telegram_accounts || 0,
    max_instagram_accounts: payload.max_instagram_accounts || 0,
    // Set by a platform owner when assigning a package (see /platform-packages).
    // Empty array = no platform-level restriction, full menu as before.
    platform_modules: (payload.platform_modules || []) as string[],
    platform_package_expires_at: payload.platform_package_expires_at || null,
  }
}

const navSections = [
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
      { title: "สาขาคลินิก", url: "/clinics", icon: Building2, ownerOnly: true },
      { title: "ทะเบียนคนไข้", url: "/patients", icon: Users, ownerOnly: true },
      { title: "นัดหมาย", url: "/appointments", icon: CalendarDays, ownerOnly: true },
      { title: "แพทย์", url: "/doctors", icon: Stethoscope, ownerOnly: true },
      { title: "ห้องตรวจ", url: "/examination-rooms", icon: DoorOpen, ownerOnly: true },
      { title: "บริการ/หัตถการ", url: "/clinic-services", icon: Briefcase, ownerOnly: true },
      { title: "คลังยา", url: "/medications", icon: Pill, ownerOnly: true },
      { title: "OPD วันนี้", url: "/opd-visits", icon: FileText, ownerOnly: true },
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
    label: "ERP",
    items: [
      { title: "ERP Dashboard", url: "/erp-dashboard", icon: Activity, ownerOnly: true },
      { title: "รายรับ-รายจ่าย", url: "/erp-finance", icon: Receipt, ownerOnly: true },
      { title: "ชำระเงิน", url: "/erp-payments", icon: CreditCard, ownerOnly: true },
      { title: "สรุปยอดรายวัน", url: "/erp-settlement", icon: Wallet, ownerOnly: true },
      { title: "บัญชีธนาคาร", url: "/erp-bank-accounts", icon: Landmark, ownerOnly: true },
      { title: "หมวดหมู่การเงิน", url: "/erp-categories", icon: BookOpen, ownerOnly: true },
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
    label: "คอร์ส & ค่ามือ",
    items: [
      { title: "คอร์ส/Bundle", url: "/course-bundles", icon: Briefcase, ownerOnly: true },
      { title: "ซื้อ/ใช้คอร์ส", url: "/course-purchases", icon: Receipt, ownerOnly: true },
      { title: "สรุปค่ามือหมอ", url: "/doctor-fees", icon: Wallet, ownerOnly: true },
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

const channels = [
  {
    title: "ไลน์",
    url: "/channels/line",
    icon: MessageSquare,
    id: "line",
  },
  {
    title: "วอทส์เเอป",
    url: "/channels/whatsapp",
    icon: MessageSquare,
    id: "whatsapp",
  },
  {
    title: "ติ๊กต๊อก ช็อป",
    url: "/channels/tiktokshop",
    icon: Store,
    id: "tiktokshop",
  },
  {
    title: "เฟซบุ๊ก เมสเซนเจอร์",
    url: "/channels/facebook",
    icon: Facebook,
    id: "facebook",
  },
  {
    title: "อินสตาแกรม",
    url: "/channels/instagram",
    icon: Instagram,
    id: "instagram",
  },
  {
    title: "เทเลแกรม",
    url: "/channels/telegram",
    icon: Send,
    id: "telegram",
  },
]

const settings = [
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
]

export function DashboardSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const [user, setUser] = React.useState({ 
    name: "User", 
    email: "", 
    avatar: "", 
    type: "user", 
    role: "", 
    is_primary_owner: false,
    allowed_channels: [] as string[], 
    package_id: "", 
    package_expires_at: null as number | null,
    max_line_accounts: 0,
    max_whatsapp_accounts: 0,
    max_facebook_pages: 0,
    max_telegram_accounts: 0,
    max_instagram_accounts: 0,
    platform_modules: [] as string[],
    platform_package_expires_at: null as number | null,
  })
  const conversations = useInboxStore((state) => state.conversations)
  const [sidebarVer, setSidebarVer] = React.useState(0)

  React.useEffect(() => {
    const handler = () => setSidebarVer((v) => v + 1)
    window.addEventListener("sidebar-sections-changed", handler)
    return () => window.removeEventListener("sidebar-sections-changed", handler)
  }, [])
  
  const totalUnreadCount = React.useMemo(() => {
    return conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0)
  }, [conversations])

  // Check if user is main user (not sub-admin)
  const isMainUser = user.type !== "admin"
  // Check if user is a platform owner (manages packages/accounts across all tenants)
  const isPlatformOwner = user.role === "platform_owner"
  // Check if user is owner
  const isOwner = user.role === "owner" || user.role === ""
  // Check if user is the primary owner (registered themselves, not created from /owner)
  const isPrimaryOwner = isOwner && user.is_primary_owner
  // Check if user is manager (sub-admin with manager role)
  const isManager = user.type === "admin" && user.role === "manager"
  // Check if package is expired (for non-owner users)
  const isPackageExpired = React.useMemo(() => {
    if (isOwner) return false
    if (!user.package_expires_at) return false
    const expiresAt = new Date(user.package_expires_at * 1000)
    return expiresAt < new Date()
  }, [user.package_expires_at, isOwner])
  // A platform owner may have assigned this account a package that restricts
  // which menu items are usable. Empty list = no restriction (default/legacy behavior).
  // "/bot-defaults" is exempt: it's a settings screen for channels the tenant
  // already has, not a paid module, and existing packages predate this page so
  // none of them list it — gating it would hide it for everyone until every
  // package gets manually re-saved.
  const moduleAllowed = React.useCallback(
    (url: string) =>
      url === "/bot-defaults" || user.platform_modules.length === 0 || user.platform_modules.includes(url),
    [user.platform_modules]
  )
  // Package expiry to show in the sidebar profile: platform-assigned package for
  // owners (see /platform-accounts), falling back to the account's own package
  // expiry (e.g. sub-admins assigned a package by their owner).
  const packageExpiresAtLabel = React.useMemo(() => {
    const timestamp = isOwner
      ? user.platform_package_expires_at
      : user.package_expires_at
    if (!timestamp) return null
    const date = new Date(timestamp * 1000)
    return date.toLocaleDateString("th-TH", { year: "numeric", month: "2-digit", day: "2-digit" })
  }, [isOwner, user.platform_package_expires_at, user.package_expires_at])

  React.useEffect(() => {
    const userData = getUserFromToken()
    if (userData) {
      setUser(userData)
    }
  }, [])

  if (isPlatformOwner) {
    return (
      <Sidebar variant="inset" {...props}>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" className="h-16" asChild>
                <Link href="/platform-accounts">
                  <img
                    src="/logochathub-cropped.png"
                    alt="Chat Hub"
                    className="size-12 shrink-0 rounded-lg bg-white p-1 object-contain"
                  />
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">Chat Hub</span>
                    <span className="truncate text-xs text-muted-foreground">Platform Owner</span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Platform</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/platform-accounts"}>
                    <Link href="/platform-accounts">
                      <ShieldCheck />
                      <span>Owner / User</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/platform-packages"}>
                    <Link href="/platform-packages">
                      <Package />
                      <span>แพคเกจ</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <NavUser user={user} />
        </SidebarFooter>
      </Sidebar>
    )
  }

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="h-16" asChild>
              <Link href="/inbox">
                <img
                  src="/logochathub-cropped.png"
                  alt="Chat Hub"
                  className="size-12 shrink-0 rounded-lg bg-white p-1 object-contain"
                />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Chat Hub</span>
                  <span className="truncate text-xs text-muted-foreground">Multi-Account Manager</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <ClinicSelector />
        <SpaBranchSelector />
        {packageExpiresAtLabel && (
          <div className="mx-2 mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>หมดอายุ {packageExpiresAtLabel}</span>
          </div>
        )}
        {navSections.map((section) => {
          // Check if this toggleable section is disabled by the owner
          const isToggleable = TOGGLEABLE_SECTIONS.some(s => s.key === section.label)
          if (isToggleable && !isSectionEnabled(section.label)) return null

          const filteredItems = section.items.filter((item) => {
            if (!moduleAllowed(item.url)) return false
            if (item.title === "ข้อความ" && isPackageExpired) return false
            if (item.title === "ข้อความ") return true
            if (item.title === "บรอดเเคส" && isMainUser && !isPackageExpired) return true
            if ((item as any).ownerOnly && !isOwner) return false
            // Hide จัดการระบบ section for non-primary owners
            if (section.label === "จัดการระบบ" && !isPrimaryOwner) return false
            if (isMainUser && isOwner) return true
            return false
          })
          if (filteredItems.length === 0) return null
          return (
            <Collapsible key={section.label} defaultOpen className="group/collapsible">
              <SidebarGroup>
                <SidebarGroupLabel asChild>
                  <CollapsibleTrigger className="flex w-full items-center">
                    {section.label}
                    <ChevronDown className="ml-auto h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                  </CollapsibleTrigger>
                </SidebarGroupLabel>
                <CollapsibleContent>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {filteredItems.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton asChild isActive={pathname === item.url || pathname.startsWith(item.url + "/")}>
                            <Link href={item.url}>
                              <item.icon />
                              <span>{item.title}</span>
                              {item.title === "ข้อความ" && totalUnreadCount > 0 && (
                                <Badge variant="destructive" className="ml-auto h-5 min-w-5 px-1">
                                  {totalUnreadCount}
                                </Badge>
                              )}
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          )
        })}

        {/* Performance menu for manager role */}
        {isManager && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/performance" || pathname.startsWith("/performance/")}>
                    <Link href="/performance">
                      <BarChart3 />
                      <span>Performance</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {isMainUser && (
          <Collapsible defaultOpen className="group/collapsible">
            <SidebarGroup>
              <SidebarGroupLabel asChild>
                <CollapsibleTrigger className="flex w-full items-center">
                  ช่องทาง
                  <ChevronDown className="ml-auto h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                </CollapsibleTrigger>
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {channels
                      .filter((item) => {
                        if (!moduleAllowed(item.url)) return false
                        // Owner sees all channels
                        if (isOwner) return true
                        // Non-owner users see channels based on package limits
                        if (item.id === "line" && user.max_line_accounts > 0) return true
                        if (item.id === "whatsapp" && user.max_whatsapp_accounts > 0) return true
                        if (item.id === "facebook" && user.max_facebook_pages > 0) return true
                        if (item.id === "telegram" && user.max_telegram_accounts > 0) return true
                        if (item.id === "instagram" && user.max_instagram_accounts > 0) return true
                        // Fallback to allowed_channels for backwards compatibility
                        return user.allowed_channels.includes(item.id)
                      })
                      .map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild isActive={pathname === item.url}>
                          <Link href={item.url}>
                            <item.icon />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )}

        {isMainUser && (
          <SidebarGroup className="mt-auto">
            <SidebarGroupContent>
              <SidebarMenu>
                {settings.filter((item) => moduleAllowed(item.url)).map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={pathname === item.url}>
                      <Link href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="pb-4">
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
