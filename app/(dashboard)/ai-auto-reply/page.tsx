"use client"

import * as React from "react"
import { Sparkles, Loader2, Send, Bot, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { toast } from "sonner"
import {
  aiSettingsApi,
  lineAccountApi,
  facebookPageApi,
  whatsappAccountApi,
  wahaApi,
  telegramAccountApi,
  knowledgeApi,
  type AISettingsItem,
  type LineAccount,
  type FacebookPage,
  type WhatsAppAccount,
  type WAHAAccount,
  type TelegramAccount,
  type KnowledgeItem,
} from "@/lib/api"

interface ChannelConfig {
  channelType: string
  channelId: string
  channelName: string
  platform: string
  enabled: boolean
  systemPrompt: string
  model: string
  isSaving: boolean
  knowledgeCount: number
}

export default function AIAutoReplyPage() {
  const [channels, setChannels] = React.useState<ChannelConfig[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [testChannelType, setTestChannelType] = React.useState("")
  const [testChannelId, setTestChannelId] = React.useState("")
  const [testMessage, setTestMessage] = React.useState("")
  const [testReply, setTestReply] = React.useState("")
  const [isTesting, setIsTesting] = React.useState(false)

  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    const [lineRes, fbRes, waRes, wahaRes, tgRes, aiRes, knowledgeRes] = await Promise.all([
      lineAccountApi.list(),
      facebookPageApi.list(),
      whatsappAccountApi.list(),
      wahaApi.list(),
      telegramAccountApi.list(),
      aiSettingsApi.list(),
      knowledgeApi.list(),
    ])

    const lineAccounts: LineAccount[] = lineRes.data || []
    const facebookPages: FacebookPage[] = fbRes.data || []
    const whatsappAccounts: WhatsAppAccount[] = waRes.data || []
    const wahaAccounts: WAHAAccount[] = wahaRes.data || []
    const telegramAccounts: TelegramAccount[] = tgRes.data || []
    const aiSettings: AISettingsItem[] = aiRes.data || []
    const knowledgeItems: KnowledgeItem[] = knowledgeRes.data || []

    const channelConfigs: ChannelConfig[] = []

    for (const acc of lineAccounts) {
      const setting = aiSettings.find(
        (s) => s.channelType === "line" && s.channelId === acc.id
      )
      const kCount = knowledgeItems.filter(
        (k) => k.isActive && (k.channelId === "" || (k.channelType === "line" && k.channelId === acc.id))
      ).length
      channelConfigs.push({
        channelType: "line",
        channelId: acc.id,
        channelName: acc.name,
        platform: "LINE",
        enabled: setting?.enabled || false,
        systemPrompt: setting?.systemPrompt || "",
        model: setting?.model || "gpt-4o-mini",
        isSaving: false,
        knowledgeCount: kCount,
      })
    }

    for (const page of facebookPages) {
      const setting = aiSettings.find(
        (s) => s.channelType === "facebook" && s.channelId === page.id
      )
      const kCount = knowledgeItems.filter(
        (k) => k.isActive && (k.channelId === "" || (k.channelType === "facebook" && k.channelId === page.id))
      ).length
      channelConfigs.push({
        channelType: "facebook",
        channelId: page.id,
        channelName: page.name,
        platform: "Facebook",
        enabled: setting?.enabled || false,
        systemPrompt: setting?.systemPrompt || "",
        model: setting?.model || "gpt-4o-mini",
        isSaving: false,
        knowledgeCount: kCount,
      })
    }

    for (const acc of whatsappAccounts) {
      const setting = aiSettings.find(
        (s) => s.channelType === "whatsapp" && s.channelId === acc.id
      )
      const kCount = knowledgeItems.filter(
        (k) => k.isActive && (k.channelId === "" || (k.channelType === "whatsapp" && k.channelId === acc.id))
      ).length
      channelConfigs.push({
        channelType: "whatsapp",
        channelId: acc.id,
        channelName: acc.name,
        platform: "WhatsApp",
        enabled: setting?.enabled || false,
        systemPrompt: setting?.systemPrompt || "",
        model: setting?.model || "gpt-4o-mini",
        isSaving: false,
        knowledgeCount: kCount,
      })
    }

    for (const acc of wahaAccounts) {
      const setting = aiSettings.find(
        (s) => s.channelType === "whatsapp" && s.channelId === acc.id
      )
      const kCount = knowledgeItems.filter(
        (k) => k.isActive && (k.channelId === "" || (k.channelType === "whatsapp" && k.channelId === acc.id))
      ).length
      channelConfigs.push({
        channelType: "whatsapp",
        channelId: acc.id,
        channelName: acc.name,
        platform: "WhatsApp",
        enabled: setting?.enabled || false,
        systemPrompt: setting?.systemPrompt || "",
        model: setting?.model || "gpt-4o-mini",
        isSaving: false,
        knowledgeCount: kCount,
      })
    }

    for (const acc of telegramAccounts) {
      const setting = aiSettings.find(
        (s) => s.channelType === "telegram" && s.channelId === acc.id
      )
      const kCount = knowledgeItems.filter(
        (k) => k.isActive && (k.channelId === "" || (k.channelType === "telegram" && k.channelId === acc.id))
      ).length
      channelConfigs.push({
        channelType: "telegram",
        channelId: acc.id,
        channelName: acc.name,
        platform: "Telegram",
        enabled: setting?.enabled || false,
        systemPrompt: setting?.systemPrompt || "",
        model: setting?.model || "gpt-4o-mini",
        isSaving: false,
        knowledgeCount: kCount,
      })
    }

    setChannels(channelConfigs)
    if (channelConfigs.length > 0) {
      setTestChannelType(channelConfigs[0].channelType)
      setTestChannelId(channelConfigs[0].channelId)
    }
    setIsLoading(false)
  }, [])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateChannel = (index: number, updates: Partial<ChannelConfig>) => {
    setChannels((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], ...updates }
      return next
    })
  }

  const handleSave = async (index: number) => {
    const ch = channels[index]
    updateChannel(index, { isSaving: true })

    const response = await aiSettingsApi.upsert(ch.channelType, ch.channelId, {
      enabled: ch.enabled,
      systemPrompt: ch.systemPrompt,
      model: ch.model,
    })

    if (response.error) {
      toast.error("บันทึกไม่สำเร็จ: " + response.error)
    } else {
      toast.success(`บันทึกการตั้งค่า AI สำหรับ ${ch.channelName} สำเร็จ`)
    }

    updateChannel(index, { isSaving: false })
  }

  const handleTest = async () => {
    if (!testMessage.trim()) {
      toast.error("กรุณาพิมพ์ข้อความทดสอบ")
      return
    }

    setIsTesting(true)
    setTestReply("")

    const response = await aiSettingsApi.test({
      channelType: testChannelType,
      channelId: testChannelId,
      message: testMessage,
    })

    if (response.error) {
      toast.error("ทดสอบไม่สำเร็จ: " + response.error)
    } else if (response.data) {
      if (response.data.reply) {
        setTestReply(response.data.reply)
      } else {
        setTestReply(response.data.message || "AI ไม่สามารถตอบได้")
      }
    }

    setIsTesting(false)
  }

  return (
    <div className="flex flex-col h-full">
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>AI ตอบอัตโนมัติ</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-purple-500" />
            AI ตอบอัตโนมัติ
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            ตั้งค่า AI ให้ตอบลูกค้าอัตโนมัติจากข้อมูลความรู้บอท เมื่อ keyword ไม่ตรง AI จะช่วยตอบแทน
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : channels.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">ยังไม่มีช่องทางที่เชื่อมต่อ</p>
            <p className="text-sm mt-1">เพิ่ม LINE OA, Facebook Page, WhatsApp หรือ Telegram ก่อนเพื่อตั้งค่า AI</p>
          </div>
        ) : (
          <>
            {/* Channel Settings */}
            <div className="grid gap-4">
              {channels.map((ch, index) => (
                <Card key={`${ch.channelType}-${ch.channelId}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className={
                            ch.platform === "LINE"
                              ? "bg-green-500/10 text-green-700 border-green-200"
                              : ch.platform === "Facebook"
                              ? "bg-blue-500/10 text-blue-700 border-blue-200"
                              : ch.platform === "WhatsApp"
                              ? "bg-emerald-500/10 text-emerald-700 border-emerald-200"
                              : "bg-sky-500/10 text-sky-700 border-sky-200"
                          }
                        >
                          {ch.platform}
                        </Badge>
                        <div>
                          <CardTitle className="text-base">{ch.channelName}</CardTitle>
                          <CardDescription>
                            ความรู้ที่ AI จะใช้: {ch.knowledgeCount} รายการ
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={ch.enabled}
                          onCheckedChange={(checked) => updateChannel(index, { enabled: checked })}
                          id={`ai-enabled-${index}`}
                        />
                        <Label htmlFor={`ai-enabled-${index}`} className="text-sm">
                          {ch.enabled ? "เปิด AI" : "ปิด AI"}
                        </Label>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* System Prompt */}
                    <div className="space-y-2">
                      <Label>System Prompt (คำสั่งให้ AI)</Label>
                      <Textarea
                        placeholder="เช่น: คุณเป็นพนักงานขายของร้าน ABC ขายเสื้อผ้าแฟชั่น ตอบลูกค้าอย่างสุภาพ ให้ข้อมูลราคาและโปรโมชั่น"
                        value={ch.systemPrompt}
                        onChange={(e) => updateChannel(index, { systemPrompt: e.target.value })}
                        rows={3}
                      />
                      <p className="text-xs text-muted-foreground">
                        อธิบายสินค้า/บริการของช่องทางนี้ให้ AI เข้าใจ เพื่อตอบลูกค้าได้ถูกต้อง
                      </p>
                    </div>

                    {/* Model */}
                    <div className="space-y-2">
                      <Label>โมเดล AI</Label>
                      <Select
                        value={ch.model}
                        onValueChange={(val) => updateChannel(index, { model: val })}
                      >
                        <SelectTrigger className="w-[200px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="gpt-4o-mini">GPT-4o Mini (เร็ว, ประหยัด)</SelectItem>
                          <SelectItem value="gpt-4o">GPT-4o (แม่นยำกว่า)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Save Button */}
                    <Button onClick={() => handleSave(index)} disabled={ch.isSaving}>
                      {ch.isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                      บันทึก
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Test Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  ทดสอบ AI ตอบคำถาม
                </CardTitle>
                <CardDescription>
                  ทดสอบว่า AI จะตอบอะไรเมื่อลูกค้าถามคำถาม
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>เลือกช่องทาง</Label>
                  <Select
                    value={testChannelType && testChannelId ? `${testChannelType}:${testChannelId}` : ""}
                    onValueChange={(val) => {
                      const [type, id] = val.split(":")
                      setTestChannelType(type)
                      setTestChannelId(id)
                    }}
                  >
                    <SelectTrigger className="w-full max-w-sm">
                      <SelectValue placeholder="เลือกช่องทาง" />
                    </SelectTrigger>
                    <SelectContent>
                      {channels.map((ch) => (
                        <SelectItem
                          key={`${ch.channelType}:${ch.channelId}`}
                          value={`${ch.channelType}:${ch.channelId}`}
                        >
                          {ch.platform}: {ch.channelName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="พิมพ์คำถามทดสอบ เช่น 'ราคาเท่าไหร่'"
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleTest()
                    }}
                  />
                  <Button onClick={handleTest} disabled={isTesting || !testMessage.trim()}>
                    {isTesting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                {testReply && (
                  <div className="bg-muted rounded-lg p-4">
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> AI ตอบ:
                    </p>
                    <p className="text-sm whitespace-pre-wrap">{testReply}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
