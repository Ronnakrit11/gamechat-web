"use client"

import * as React from "react"
import { Bell, Save, TestTube, Loader2, Info } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"

interface TelegramSettings {
  id?: string
  botToken: string
  chatId: string
  isEnabled: boolean
}

const telegramNotifyApi = {
  getSettings: async (): Promise<TelegramSettings> => {
    const res = await fetch(`${API_URL}/api/telegram-notify/settings`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch settings")
    return res.json()
  },
  saveSettings: async (data: TelegramSettings): Promise<TelegramSettings> => {
    const res = await fetch(`${API_URL}/api/telegram-notify/settings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || "Failed to save settings")
    }
    return res.json()
  },
  testConnection: async (botToken: string, chatId: string): Promise<void> => {
    const res = await fetch(`${API_URL}/api/telegram-notify/test`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ botToken, chatId }),
    })
    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || "Failed to test connection")
    }
  },
}

export default function TelegramNotifyPage() {
  const [settings, setSettings] = React.useState<TelegramSettings>({
    botToken: "",
    chatId: "",
    isEnabled: true,
  })
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [isTesting, setIsTesting] = React.useState(false)

  React.useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await telegramNotifyApi.getSettings()
        setSettings(data)
      } catch (error) {
        // Settings not found, use defaults
      }
      setIsLoading(false)
    }
    fetchSettings()
  }, [])

  const handleSave = async () => {
    if (!settings.botToken || !settings.chatId) {
      toast.error("กรุณากรอก Bot Token และ Chat ID")
      return
    }

    setIsSaving(true)
    try {
      await telegramNotifyApi.saveSettings(settings)
      toast.success("บันทึกการตั้งค่าสำเร็จ")
    } catch (error: any) {
      toast.error(error.message || "ไม่สามารถบันทึกการตั้งค่าได้")
    }
    setIsSaving(false)
  }

  const handleTest = async () => {
    if (!settings.botToken || !settings.chatId) {
      toast.error("กรุณากรอก Bot Token และ Chat ID ก่อนทดสอบ")
      return
    }

    setIsTesting(true)
    try {
      await telegramNotifyApi.testConnection(settings.botToken, settings.chatId)
      toast.success("ส่งข้อความทดสอบสำเร็จ! ตรวจสอบกลุ่ม Telegram ของคุณ")
    } catch (error: any) {
      toast.error(error.message || "ไม่สามารถส่งข้อความทดสอบได้")
    }
    setIsTesting(false)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>เทเลแกรมแจ้งเตือน</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6 max-w-2xl overflow-y-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6" />
            ตั้งค่าเทเลแกรมแจ้งเตือน
          </h1>
          <p className="text-muted-foreground">
            ตั้งค่า Telegram Bot สำหรับส่ง OTP เมื่อ Admin เข้าสู่ระบบ
          </p>
        </div>

        {/* Info Alert */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>วิธีการตั้งค่า</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>1. สร้าง Telegram Bot ผ่าน @BotFather และคัดลอก Bot Token</p>
            <p>2. เพิ่ม Bot เข้ากลุ่ม Telegram ที่ต้องการรับ OTP</p>
            <p>3. ส่งข้อความในกลุ่ม แล้วเปิด <code className="bg-muted px-1 rounded">https://api.telegram.org/bot[TOKEN]/getUpdates</code> เพื่อดู Chat ID</p>
            <p>4. Chat ID ของกลุ่มจะขึ้นต้นด้วย <code className="bg-muted px-1 rounded">-</code> (เช่น -1001234567890)</p>
          </AlertDescription>
        </Alert>

        {/* Settings Card */}
        <Card>
          <CardHeader>
            <CardTitle>การตั้งค่า Bot</CardTitle>
            <CardDescription>
              กรอกข้อมูล Telegram Bot สำหรับส่ง OTP
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="botToken">Bot Token</Label>
              <Input
                id="botToken"
                type="password"
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                value={settings.botToken}
                onChange={(e) => setSettings({ ...settings, botToken: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Token ที่ได้จาก @BotFather
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="chatId">Chat ID (Room ID)</Label>
              <Input
                id="chatId"
                placeholder="-1001234567890"
                value={settings.chatId}
                onChange={(e) => setSettings({ ...settings, chatId: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                ID ของกลุ่ม Telegram ที่จะรับ OTP
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="isEnabled">เปิดใช้งาน OTP</Label>
                <p className="text-xs text-muted-foreground">
                  เมื่อเปิด Admin จะต้องใส่ OTP ทุกครั้งที่เข้าสู่ระบบ
                </p>
              </div>
              <Switch
                id="isEnabled"
                checked={settings.isEnabled}
                onCheckedChange={(checked) => setSettings({ ...settings, isEnabled: checked })}
              />
            </div>

            <Separator />

            <div className="flex gap-3">
              <Button onClick={handleTest} variant="outline" disabled={isTesting}>
                {isTesting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <TestTube className="h-4 w-4 mr-2" />
                )}
                ทดสอบการเชื่อมต่อ
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                บันทึก
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
