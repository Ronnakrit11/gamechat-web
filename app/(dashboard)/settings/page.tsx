"use client"

import * as React from "react"
import { Building2, Loader2, Save, Upload, X, ImageIcon, LayoutDashboard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { companyInfoApi, inboxApi } from "@/lib/api"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { TOGGLEABLE_SECTIONS, getSidebarSections, setSidebarSections, isSectionEnabled } from "@/lib/sidebar-settings"

export default function SettingsPage() {
  const [companyInfo, setCompanyInfo] = React.useState({
    companyName: "",
    address: "",
    taxId: "",
    phone: "",
    email: "",
    logoUrl: "",
  })
  const [sectionToggles, setSectionToggles] = React.useState<Record<string, boolean>>(() => {
    const saved = getSidebarSections()
    const initial: Record<string, boolean> = {}
    TOGGLEABLE_SECTIONS.forEach(s => { initial[s.key] = saved[s.key] !== undefined ? saved[s.key] : true })
    return initial
  })

  const handleToggleSection = (key: string, enabled: boolean) => {
    const updated = { ...sectionToggles, [key]: enabled }
    setSectionToggles(updated)
    setSidebarSections(updated)
    toast.success(enabled ? `เปิดเมนู "${key}" แล้ว` : `ปิดเมนู "${key}" แล้ว`)
  }

  const [isLoadingCompany, setIsLoadingCompany] = React.useState(true)
  const [isSavingCompany, setIsSavingCompany] = React.useState(false)
  const [isUploadingLogo, setIsUploadingLogo] = React.useState(false)
  const logoInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    const fetchCompanyInfo = async () => {
      setIsLoadingCompany(true)
      const res = await companyInfoApi.get()
      if (res.data) {
        setCompanyInfo({
          companyName: res.data.companyName || "",
          address: res.data.address || "",
          taxId: res.data.taxId || "",
          phone: res.data.phone || "",
          email: res.data.email || "",
          logoUrl: res.data.logoUrl || "",
        })
      }
      setIsLoadingCompany(false)
    }
    fetchCompanyInfo()
  }, [])

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("กรุณาเลือกไฟล์รูปภาพเท่านั้น")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("ไฟล์ต้องมีขนาดไม่เกิน 5MB")
      return
    }
    setIsUploadingLogo(true)
    const res = await inboxApi.uploadImage(file)
    if (res.data?.url) {
      setCompanyInfo({ ...companyInfo, logoUrl: res.data.url })
      toast.success("อัพโหลดโลโก้สำเร็จ — อย่าลืมกดบันทึก")
    } else {
      toast.error("อัพโหลดโลโก้ไม่สำเร็จ")
    }
    setIsUploadingLogo(false)
    if (logoInputRef.current) logoInputRef.current.value = ""
  }

  const handleRemoveLogo = () => {
    setCompanyInfo({ ...companyInfo, logoUrl: "" })
    toast.info("ลบโลโก้แล้ว — อย่าลืมกดบันทึก")
  }

  const handleSaveCompanyInfo = async () => {
    setIsSavingCompany(true)
    const res = await companyInfoApi.save(companyInfo)
    if (res.error) {
      toast.error("บันทึกข้อมูลบริษัทไม่สำเร็จ: " + res.error)
    } else {
      toast.success("บันทึกข้อมูลบริษัทสำเร็จ")
    }
    setIsSavingCompany(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/inbox">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>Settings</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6 overflow-y-auto">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account and application settings</p>
        </div>

        <div className="grid gap-6">
          {/* Company Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                ข้อมูลบริษัท
              </CardTitle>
              <CardDescription>ข้อมูลบริษัทสำหรับแสดงในเอกสาร (ใบเสนอราคา, ใบเรียกเก็บเงิน, ใบเสร็จ)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingCompany ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <>
                  {/* Logo Upload */}
                  <div className="grid gap-2">
                    <Label>โลโก้บริษัท</Label>
                    <div className="flex items-center gap-4">
                      {companyInfo.logoUrl ? (
                        <div className="relative group">
                          <div className="h-20 w-20 rounded-lg border overflow-hidden bg-muted">
                            <img
                              src={companyInfo.logoUrl}
                              alt="Company Logo"
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleRemoveLogo}
                            className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-20 w-20 rounded-lg border-2 border-dashed flex items-center justify-center bg-muted/50">
                          <ImageIcon className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="space-y-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={isUploadingLogo}
                        >
                          {isUploadingLogo ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : (
                            <Upload className="h-4 w-4 mr-2" />
                          )}
                          {companyInfo.logoUrl ? "เปลี่ยนโลโก้" : "อัพโหลดโลโก้"}
                        </Button>
                        <p className="text-xs text-muted-foreground">PNG, JPG ขนาดไม่เกิน 5MB</p>
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleLogoUpload}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="companyName">ชื่อบริษัท</Label>
                    <Input
                      id="companyName"
                      placeholder="บริษัท ตัวอย่าง จำกัด"
                      value={companyInfo.companyName}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, companyName: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="companyAddress">ที่อยู่</Label>
                    <Textarea
                      id="companyAddress"
                      placeholder="ที่อยู่บริษัท"
                      value={companyInfo.address}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, address: e.target.value })}
                      rows={2}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="taxId">เลขประจำตัวผู้เสียภาษี</Label>
                      <Input
                        id="taxId"
                        placeholder="0-0000-00000-00-0"
                        value={companyInfo.taxId}
                        onChange={(e) => setCompanyInfo({ ...companyInfo, taxId: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="companyPhone">เบอร์โทร</Label>
                      <Input
                        id="companyPhone"
                        placeholder="02-xxx-xxxx"
                        value={companyInfo.phone}
                        onChange={(e) => setCompanyInfo({ ...companyInfo, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="companyEmail">อีเมลบริษัท</Label>
                    <Input
                      id="companyEmail"
                      placeholder="info@company.com"
                      value={companyInfo.email}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                    />
                  </div>
                  <Button onClick={handleSaveCompanyInfo} disabled={isSavingCompany}>
                    {isSavingCompany ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    บันทึกข้อมูลบริษัท
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Sidebar Sections Toggle Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LayoutDashboard className="h-5 w-5" />
                เมนูที่แสดง
              </CardTitle>
              <CardDescription>เปิด-ปิดเมนูแต่ละส่วนบน Sidebar ตามธุรกิจที่ใช้งาน</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {TOGGLEABLE_SECTIONS.map((section) => (
                <div key={section.key} className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">{section.label}</Label>
                    <p className="text-xs text-muted-foreground">{section.description}</p>
                  </div>
                  <Switch
                    checked={sectionToggles[section.key] ?? true}
                    onCheckedChange={(checked) => handleToggleSection(section.key, checked)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" placeholder="Your name" defaultValue="Admin User" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="your@email.com" defaultValue="admin@example.com" />
              </div>
              <Button>Save Changes</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Configure how you receive notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive email for new messages</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Browser Notifications</Label>
                  <p className="text-sm text-muted-foreground">Show desktop notifications</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Sound Alerts</Label>
                  <p className="text-sm text-muted-foreground">Play sound for new messages</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>API Settings</CardTitle>
              <CardDescription>Manage your API configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="api-url">API URL</Label>
                <Input id="api-url" placeholder="https://api.example.com" defaultValue="http://localhost:3001" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="webhook-url">Webhook Base URL</Label>
                <Input id="webhook-url" placeholder="https://your-domain.com/webhook" />
              </div>
              <Button>Update API Settings</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
