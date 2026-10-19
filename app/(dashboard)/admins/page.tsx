"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { Checkbox } from "@/components/ui/checkbox"
import { navSections } from "@/lib/nav-sections"
import { adminApi, doctorApi, lineAccountApi, whatsappAccountApi, tiktokShopApi, instagramAccountApi, telegramAccountApi, type Admin, type Doctor, type ChannelAssignment, type LineAccount, type WhatsAppAccount, type TikTokShopAccount, type FacebookPage, type TelegramAccount, type InstagramAccount } from "@/lib/api"

type AdminRole = "admin" | "super_admin" | "manager" | "doctor"

const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Admin",
  super_admin: "Super Admin",
  manager: "Manager",
  doctor: "แพทย์",
}

// "ข้อความ" (inbox) is always available to a signed-in admin, and "จัดการระบบ"
// is reserved for the primary owner, so neither is offered for selection.
const ALWAYS_ON_URLS = ["/inbox"]
// Verticals this clinic doesn't use are not offered when granting menu access.
const HIDDEN_SECTIONS = ["จัดการระบบ", "สปา / นวด", "แพทย์แผนไทย", "โชว์รูม / ศูนย์ซ่อม", "API Integration"]
const GRANTABLE_SECTIONS = navSections.filter((s) => !HIDDEN_SECTIONS.includes(s.label))
const ALL_GRANTABLE_URLS = GRANTABLE_SECTIONS.flatMap((s) => s.items.map((i) => i.url))
// Default for a new admin, matching the previous behaviour (inbox + broadcast).
const DEFAULT_MENUS = ["/inbox", "/broadcast"]
// A doctor starts with the pages they work in; they only ever see their own data there.
const DOCTOR_MENUS = ["/inbox", "/appointments", "/opd-visits", "/patients"]

// Facebook Page API
const facebookPageApi = {
  list: () => fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"}/api/channels/facebook`, {
    headers: {
      Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("token") : ""}`,
    },
  }).then(res => res.json()).then(data => ({ data: data as FacebookPage[] })).catch(() => ({ data: [] as FacebookPage[] })),
}

import { ScrollArea } from "@/components/ui/scroll-area"

export default function AdminsPage() {
  const [admins, setAdmins] = React.useState<Admin[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingAdmin, setEditingAdmin] = React.useState<Admin | null>(null)
  const [deletingAdmin, setDeletingAdmin] = React.useState<Admin | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  // Channel data
  const [lineAccounts, setLineAccounts] = React.useState<LineAccount[]>([])
  const [wasenderAccounts, setWasenderAccounts] = React.useState<WhatsAppAccount[]>([])
  const [tiktokshopAccounts, setTiktokshopAccounts] = React.useState<TikTokShopAccount[]>([])
  const [facebookPages, setFacebookPages] = React.useState<FacebookPage[]>([])
  const [telegramAccounts, setTelegramAccounts] = React.useState<TelegramAccount[]>([])
  const [instagramAccounts, setInstagramAccounts] = React.useState<InstagramAccount[]>([])
  const [selectedChannels, setSelectedChannels] = React.useState<ChannelAssignment[]>([])

  const [formData, setFormData] = React.useState({
    email: "",
    password: "",
    name: "",
    role: "admin" as AdminRole,
  })
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [doctorId, setDoctorId] = React.useState("")
  const [selectedMenus, setSelectedMenus] = React.useState<string[]>(DEFAULT_MENUS)

  const fetchAdmins = async () => {
    setIsLoading(true)
    const response = await adminApi.list()
    if (response.data) {
      setAdmins(response.data)
    } else if (response.error) {
      toast.error("Failed to load admins: " + response.error)
    }
    setIsLoading(false)
  }

  const fetchChannels = async () => {
    const [lineRes, wasenderRes, tiktokshopRes, facebookRes, telegramRes, instagramRes] = await Promise.all([
      lineAccountApi.list(),
      whatsappAccountApi.list(),
      tiktokShopApi.list(),
      facebookPageApi.list(),
      telegramAccountApi.list(),
      instagramAccountApi.list(),
    ])
    if (lineRes.data) setLineAccounts(lineRes.data)
    if (wasenderRes.data) setWasenderAccounts(wasenderRes.data)
    if (tiktokshopRes.data) setTiktokshopAccounts(tiktokshopRes.data)
    if (facebookRes.data) setFacebookPages(facebookRes.data)
    if (telegramRes.data) setTelegramAccounts(telegramRes.data)
    if (instagramRes.data) setInstagramAccounts(instagramRes.data)
  }

  React.useEffect(() => {
    fetchAdmins()
    fetchChannels()
    doctorApi.list().then((res) => { if (res.data) setDoctors(res.data) })
  }, [])

  const filteredAdmins = React.useMemo(() => {
    return admins.filter(
      (admin) =>
        admin.name.toLowerCase().includes(search.toLowerCase()) ||
        admin.email.toLowerCase().includes(search.toLowerCase())
    )
  }, [admins, search])

  const openCreateDialog = () => {
    setEditingAdmin(null)
    setFormData({ email: "", password: "", name: "", role: "admin" })
    setSelectedMenus(DEFAULT_MENUS)
    setDoctorId("")
    setSelectedChannels([])
    setIsDialogOpen(true)
  }

  const openEditDialog = async (admin: Admin) => {
    setEditingAdmin(admin)
    setFormData({
      email: admin.email,
      password: "",
      name: admin.name,
      role: admin.role as AdminRole,
    })
    // Admins never configured keep the legacy menu (inbox + broadcast)
    setSelectedMenus(admin.allowedMenus ?? DEFAULT_MENUS)
    setDoctorId(admin.doctorId ?? "")
    // Load existing channel assignments
    const assignmentsRes = await adminApi.getChannelAssignments(admin.id)
    if (assignmentsRes.data) {
      setSelectedChannels(assignmentsRes.data)
    } else {
      setSelectedChannels([])
    }
    setIsDialogOpen(true)
  }

  const toggleChannel = (channelType: "line" | "wasender" | "tiktokshop" | "facebook" | "telegram" | "whatsapp" | "instagram", channelId: string) => {
    const exists = selectedChannels.some(
      (c) => c.channelType === channelType && c.channelId === channelId
    )
    if (exists) {
      setSelectedChannels(
        selectedChannels.filter(
          (c) => !(c.channelType === channelType && c.channelId === channelId)
        )
      )
    } else {
      setSelectedChannels([...selectedChannels, { channelType, channelId }])
    }
  }

  const isChannelSelected = (channelType: "line" | "wasender" | "tiktokshop" | "facebook" | "telegram" | "whatsapp" | "instagram", channelId: string) => {
    return selectedChannels.some(
      (c) => c.channelType === channelType && c.channelId === channelId
    )
  }

  const isMenuSelected = (url: string) =>
    ALWAYS_ON_URLS.includes(url) || selectedMenus.includes(url)

  const toggleMenu = (url: string) => {
    setSelectedMenus((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    )
  }

  const toggleSection = (urls: string[], checked: boolean) => {
    setSelectedMenus((prev) => {
      const rest = prev.filter((u) => !urls.includes(u))
      return checked ? [...rest, ...urls] : rest
    })
  }

  const openDeleteDialog = (admin: Admin) => {
    setDeletingAdmin(admin)
    setIsDeleteDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.email || !formData.name) {
      toast.error("Please fill in all required fields")
      return
    }

    if (formData.role === "doctor" && !doctorId) {
      toast.error("กรุณาเลือกแพทย์ที่ผูกกับบัญชีนี้")
      return
    }

    if (!editingAdmin && !formData.password) {
      toast.error("Password is required for new admin")
      return
    }

    setIsSaving(true)

    if (editingAdmin) {
      const response = await adminApi.update(editingAdmin.id, {
        email: formData.email,
        name: formData.name,
        role: formData.role,
        status: editingAdmin.status,
        allowedMenus: selectedMenus,
        doctorId: formData.role === "doctor" ? doctorId : undefined,
      })
      if (response.error) {
        toast.error("Failed to update admin: " + response.error)
      } else {
        // Update password if provided
        if (formData.password) {
          await adminApi.updatePassword(editingAdmin.id, formData.password)
        }
        // Update channel assignments
        await adminApi.setChannelAssignments(editingAdmin.id, selectedChannels)
        toast.success("Admin updated successfully")
        fetchAdmins()
        setIsDialogOpen(false)
      }
    } else {
      const response = await adminApi.create({
        ...formData,
        allowedMenus: selectedMenus,
        doctorId: formData.role === "doctor" ? doctorId : undefined,
      })
      if (response.error) {
        toast.error("Failed to create admin: " + response.error)
      } else if (response.data) {
        // Set channel assignments for new admin
        await adminApi.setChannelAssignments(response.data.id, selectedChannels)
        toast.success("Admin created successfully")
        fetchAdmins()
        setIsDialogOpen(false)
      }
    }

    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingAdmin) return

    setIsSaving(true)
    const response = await adminApi.delete(deletingAdmin.id)
    if (response.error) {
      toast.error("Failed to delete admin: " + response.error)
    } else {
      toast.success("Admin deleted successfully")
      fetchAdmins()
      setIsDeleteDialogOpen(false)
    }
    setIsSaving(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Admin Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Admins</h1>
            <p className="text-muted-foreground">Manage admin accounts for your team</p>
          </div>
          <Button onClick={openCreateDialog}>
            <UserPlus className="h-4 w-4 mr-2" />
            Add Admin
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search admins..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredAdmins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No admins found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAdmins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-medium">{admin.name}</TableCell>
                    <TableCell>{admin.email}</TableCell>
                    <TableCell>
                      <Badge variant={admin.role === "super_admin" ? "default" : admin.role === "manager" || admin.role === "doctor" ? "outline" : "secondary"}>
                        {ROLE_LABELS[admin.role as AdminRole] ?? "Admin"}
                      </Badge>
                      {admin.role === "doctor" && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          {doctors.find((d) => d.id === admin.doctorId)?.name ?? "ยังไม่ได้ผูกแพทย์"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={admin.status === "active" ? "default" : "outline"}>
                        {admin.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(admin.createdAt).toLocaleDateString("th-TH")}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(admin)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openDeleteDialog(admin)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>{editingAdmin ? "Edit Admin" : "Add New Admin"}</DialogTitle>
            <DialogDescription>
              {editingAdmin
                ? "Update the admin account details."
                : "Create a new admin account. They can login to manage conversations."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="space-y-4 pb-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="off"
                  placeholder="Enter email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">
                  Password {editingAdmin ? "(leave blank to keep current)" : "*"}
                </Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={editingAdmin ? "Enter new password" : "Enter password"}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value: AdminRole) => {
                    setFormData({ ...formData, role: value })
                    // New doctor accounts start with the pages doctors work in
                    if (!editingAdmin && value === "doctor") setSelectedMenus(DOCTOR_MENUS)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="doctor">แพทย์</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.role === "doctor" && (
                <div className="space-y-2">
                  <Label>แพทย์ที่ผูกกับบัญชีนี้ *</Label>
                  <Select value={doctorId || "none"} onValueChange={(v) => setDoctorId(v === "none" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="เลือกแพทย์จากรายชื่อแพทย์" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">เลือกแพทย์</SelectItem>
                      {doctors.map((d) => {
                        const linkedTo = admins.find((a) => a.doctorId === d.id && a.id !== editingAdmin?.id)
                        return (
                          <SelectItem key={d.id} value={d.id} disabled={!!linkedTo}>
                            {d.name}{linkedTo ? ` (ผูกกับ ${linkedTo.name} แล้ว)` : ""}
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    หลัง login จะเห็นเฉพาะนัดหมาย, OPD และคนไข้ของแพทย์คนนี้เท่านั้น
                  </p>
                </div>
              )}

              {/* Channel Assignments */}
              <div className="space-y-3">
                <Label>Assigned Channels</Label>
                <p className="text-xs text-muted-foreground">
                  Select which channels this admin can access in Inbox
                </p>
                
                {lineAccounts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">LINE Channels</p>
                    {lineAccounts.map((account) => (
                      <div key={account.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`line-${account.id}`}
                          checked={isChannelSelected("line", account.id)}
                          onCheckedChange={() => toggleChannel("line", account.id)}
                        />
                        <label
                          htmlFor={`line-${account.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {account.name}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {wasenderAccounts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">WhatsApp Channels</p>
                    {wasenderAccounts.map((account) => (
                      <div key={account.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`wasender-${account.id}`}
                          checked={isChannelSelected("wasender", account.id)}
                          onCheckedChange={() => toggleChannel("wasender", account.id)}
                        />
                        <label
                          htmlFor={`wasender-${account.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {account.name}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {tiktokshopAccounts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">TikTok Shop Channels</p>
                    {tiktokshopAccounts.map((account) => (
                      <div key={account.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`tiktokshop-${account.id}`}
                          checked={isChannelSelected("tiktokshop", account.id)}
                          onCheckedChange={() => toggleChannel("tiktokshop", account.id)}
                        />
                        <label
                          htmlFor={`tiktokshop-${account.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {account.name}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {facebookPages.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Facebook Pages</p>
                    {facebookPages.map((page) => (
                      <div key={page.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`facebook-${page.id}`}
                          checked={isChannelSelected("facebook", page.id)}
                          onCheckedChange={() => toggleChannel("facebook", page.id)}
                        />
                        <label
                          htmlFor={`facebook-${page.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {page.name || page.pageName}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {instagramAccounts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Instagram Accounts</p>
                    {instagramAccounts.map((account) => (
                      <div key={account.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`instagram-${account.id}`}
                          checked={isChannelSelected("instagram", account.id)}
                          onCheckedChange={() => toggleChannel("instagram", account.id)}
                        />
                        <label
                          htmlFor={`instagram-${account.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {account.name || account.username}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {telegramAccounts.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Telegram Accounts</p>
                    {telegramAccounts.map((account) => (
                      <div key={account.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`telegram-${account.id}`}
                          checked={isChannelSelected("telegram", account.id)}
                          onCheckedChange={() => toggleChannel("telegram", account.id)}
                        />
                        <label
                          htmlFor={`telegram-${account.id}`}
                          className="text-sm cursor-pointer"
                        >
                          {account.name || account.firstName}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {lineAccounts.length === 0 && wasenderAccounts.length === 0 && tiktokshopAccounts.length === 0 && facebookPages.length === 0 && telegramAccounts.length === 0 && instagramAccounts.length === 0 && (
                  <p className="text-sm text-muted-foreground">No channels available</p>
                )}
              </div>

              {/* Menu Permissions */}
              <div className="space-y-3">
                <Label>สิทธิ์การเห็นเมนู (Menu Access)</Label>
                <p className="text-xs text-muted-foreground">
                  เลือกเมนูและ section ที่ {formData.role ? ROLE_LABELS[formData.role] : "ผู้ใช้"} จะเห็นและใช้งานได้หลัง login
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelectedMenus(ALL_GRANTABLE_URLS)}>
                    เลือกทั้งหมด
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelectedMenus(ALWAYS_ON_URLS)}>
                    ล้างทั้งหมด
                  </Button>
                </div>
                <div className="space-y-4 rounded-md border p-3">
                  {GRANTABLE_SECTIONS.map((section) => {
                    const urls = section.items.map((i) => i.url)
                    const selectedCount = urls.filter(isMenuSelected).length
                    const allSelected = selectedCount === urls.length
                    return (
                      <div key={section.label} className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`section-${section.label}`}
                            checked={allSelected ? true : selectedCount > 0 ? "indeterminate" : false}
                            onCheckedChange={(checked) => toggleSection(urls, checked === true)}
                          />
                          <label htmlFor={`section-${section.label}`} className="text-sm font-medium cursor-pointer">
                            {section.label}
                          </label>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 pl-6">
                          {section.items.map((item) => (
                            <div key={item.url} className="flex items-center space-x-2">
                              <Checkbox
                                id={`menu-${item.url}`}
                                checked={isMenuSelected(item.url)}
                                disabled={ALWAYS_ON_URLS.includes(item.url)}
                                onCheckedChange={() => toggleMenu(item.url)}
                              />
                              <label htmlFor={`menu-${item.url}`} className="text-sm cursor-pointer">
                                {item.title}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 pt-2 border-t">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? "Saving..." : editingAdmin ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Admin</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deletingAdmin?.name}&quot;? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
              {isSaving ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
