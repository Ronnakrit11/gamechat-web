"use client"

import * as React from "react"
import { Building2, Loader2, Save } from "lucide-react"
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
import { companyInfoApi } from "@/lib/api"

export default function SettingsPage() {
  const [companyInfo, setCompanyInfo] = React.useState({
    companyName: "",
    address: "",
    taxId: "",
    phone: "",
    email: "",
    logoUrl: "",
  })
  const [isLoadingCompany, setIsLoadingCompany] = React.useState(true)
  const [isSavingCompany, setIsSavingCompany] = React.useState(false)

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

      <div className="flex flex-1 flex-col gap-6 p-6">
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
