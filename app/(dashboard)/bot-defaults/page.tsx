"use client"

import * as React from "react"
import { SlidersHorizontal, Loader2, Bot, MessageCircle, Sparkles, History } from "lucide-react"
import { Button } from "@/components/ui/button"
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { toast } from "sonner"
import {
  botDefaultsApi,
  lineAccountApi,
  facebookPageApi,
  whatsappAccountApi,
  wahaApi,
  telegramAccountApi,
  type BotDefaultItem,
  type LineAccount,
  type FacebookPage,
  type WhatsAppAccount,
  type WAHAAccount,
  type TelegramAccount,
} from "@/lib/api"

interface ChannelDefaultConfig {
  channelType: string
  channelId: string
  channelName: string
  platform: string
  botEnabled: boolean
  aiEnabled: boolean
  isSaving: boolean
  isApplying: boolean
}

const platformBadgeClass: Record<string, string> = {
  LINE: "bg-green-500/10 text-green-700 border-green-200",
  Facebook: "bg-blue-500/10 text-blue-700 border-blue-200",
  WhatsApp: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  Telegram: "bg-sky-500/10 text-sky-700 border-sky-200",
}

export default function BotDefaultsPage() {
  const [channels, setChannels] = React.useState<ChannelDefaultConfig[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    const [lineRes, fbRes, waRes, wahaRes, tgRes, defaultsRes] = await Promise.all([
      lineAccountApi.list(),
      facebookPageApi.list(),
      whatsappAccountApi.list(),
      wahaApi.list(),
      telegramAccountApi.list(),
      botDefaultsApi.list(),
    ])

    const lineAccounts: LineAccount[] = lineRes.data || []
    const facebookPages: FacebookPage[] = fbRes.data || []
    const whatsappAccounts: WhatsAppAccount[] = waRes.data || []
    const wahaAccounts: WAHAAccount[] = wahaRes.data || []
    const telegramAccounts: TelegramAccount[] = tgRes.data || []
    const defaults: BotDefaultItem[] = defaultsRes.data || []

    const findDefault = (channelType: string, channelId: string) =>
      defaults.find((d) => d.channelType === channelType && d.channelId === channelId)

    const configs: ChannelDefaultConfig[] = []

    for (const acc of lineAccounts) {
      const d = findDefault("line", acc.id)
      configs.push({
        channelType: "line",
        channelId: acc.id,
        channelName: acc.name,
        platform: "LINE",
        botEnabled: d?.botEnabled || false,
        aiEnabled: d?.aiEnabled || false,
        isSaving: false,
        isApplying: false,
      })
    }

    for (const page of facebookPages) {
      const d = findDefault("facebook", page.id)
      configs.push({
        channelType: "facebook",
        channelId: page.id,
        channelName: page.name,
        platform: "Facebook",
        botEnabled: d?.botEnabled || false,
        aiEnabled: d?.aiEnabled || false,
        isSaving: false,
        isApplying: false,
      })
    }

    for (const acc of whatsappAccounts) {
      const d = findDefault("whatsapp", acc.id)
      configs.push({
        channelType: "whatsapp",
        channelId: acc.id,
        channelName: acc.name,
        platform: "WhatsApp",
        botEnabled: d?.botEnabled || false,
        aiEnabled: d?.aiEnabled || false,
        isSaving: false,
        isApplying: false,
      })
    }

    for (const acc of wahaAccounts) {
      const d = findDefault("whatsapp", acc.id)
      configs.push({
        channelType: "whatsapp",
        channelId: acc.id,
        channelName: acc.name,
        platform: "WhatsApp",
        botEnabled: d?.botEnabled || false,
        aiEnabled: d?.aiEnabled || false,
        isSaving: false,
        isApplying: false,
      })
    }

    for (const acc of telegramAccounts) {
      const d = findDefault("telegram", acc.id)
      configs.push({
        channelType: "telegram",
        channelId: acc.id,
        channelName: acc.name,
        platform: "Telegram",
        botEnabled: d?.botEnabled || false,
        aiEnabled: d?.aiEnabled || false,
        isSaving: false,
        isApplying: false,
      })
    }

    setChannels(configs)
    setIsLoading(false)
  }, [])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  const updateChannel = (index: number, updates: Partial<ChannelDefaultConfig>) => {
    setChannels((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], ...updates }
      return next
    })
  }

  const handleSave = async (index: number) => {
    const ch = channels[index]
    updateChannel(index, { isSaving: true })

    const response = await botDefaultsApi.upsert(ch.channelType, ch.channelId, {
      botEnabled: ch.botEnabled,
      aiEnabled: ch.aiEnabled,
    })

    if (response.error) {
      toast.error("บันทึกไม่สำเร็จ: " + response.error)
    } else {
      toast.success(`บันทึกค่าเริ่มต้นสำหรับ ${ch.channelName} สำเร็จ`)
    }

    updateChannel(index, { isSaving: false })
  }

  const handleApplyToExisting = async (index: number) => {
    const ch = channels[index]
    updateChannel(index, { isApplying: true })

    // Save first so "apply" always reflects the toggles currently shown on screen,
    // not whatever was last saved.
    const saveResponse = await botDefaultsApi.upsert(ch.channelType, ch.channelId, {
      botEnabled: ch.botEnabled,
      aiEnabled: ch.aiEnabled,
    })
    if (saveResponse.error) {
      toast.error("บันทึกไม่สำเร็จ: " + saveResponse.error)
      updateChannel(index, { isApplying: false })
      return
    }

    const applyResponse = await botDefaultsApi.applyToExisting(ch.channelType, ch.channelId)
    if (applyResponse.error) {
      toast.error("ใช้ค่ากับแชทเดิมไม่สำเร็จ: " + applyResponse.error)
    } else {
      const count = applyResponse.data?.updatedCount ?? 0
      toast.success(`ใช้ค่านี้กับแชทเดิม ${count} แชทของ ${ch.channelName} แล้ว`)
    }

    updateChannel(index, { isApplying: false })
  }

  return (
    <div className="flex flex-col h-full">
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>ตั้งค่าเริ่มต้นบอท/AI</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <SlidersHorizontal className="h-6 w-6 text-purple-500" />
            ตั้งค่าเริ่มต้นบอท/AI
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            กำหนดว่าเมื่อลูกค้าใหม่ทักเข้ามาในแต่ละบัญชี/เพจ ให้เปิดบอทความรู้และ/หรือ AI ตอบกลับให้อัตโนมัติทันทีหรือไม่
            ถ้าติ๊กไว้ บทสนทนาใหม่ของบัญชีนั้นจะเปิดใช้งานตามค่านี้ทันที โดยไม่ต้องมาเปิดเองทีละแชทในหน้าข้อความ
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
            <p className="text-sm mt-1">เพิ่ม LINE OA, Facebook Page, WhatsApp หรือ Telegram ก่อนเพื่อตั้งค่าเริ่มต้น</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {channels.map((ch, index) => (
              <Card key={`${ch.channelType}-${ch.channelId}`}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={platformBadgeClass[ch.platform]}>
                      {ch.platform}
                    </Badge>
                    <div>
                      <CardTitle className="text-base">{ch.channelName}</CardTitle>
                      <CardDescription>ค่าเริ่มต้นสำหรับบทสนทนาใหม่ของบัญชีนี้</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <Label htmlFor={`bot-default-${index}`} className="text-sm font-medium">
                          บอทความรู้ (keyword)
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          ตอบด้วยข้อมูลจากหน้า &quot;ความรู้บอท&quot; อัตโนมัติ
                        </p>
                      </div>
                    </div>
                    <Switch
                      id={`bot-default-${index}`}
                      checked={ch.botEnabled}
                      onCheckedChange={(checked) => updateChannel(index, { botEnabled: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <Label htmlFor={`ai-default-${index}`} className="text-sm font-medium">
                          AI ตอบอัตโนมัติ
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          ใช้ AI จากหน้า &quot;ความรู้ AI&quot; ตอบเมื่อบอทความรู้ไม่เจอ keyword ตรง
                        </p>
                      </div>
                    </div>
                    <Switch
                      id={`ai-default-${index}`}
                      checked={ch.aiEnabled}
                      onCheckedChange={(checked) => updateChannel(index, { aiEnabled: checked })}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => handleSave(index)} disabled={ch.isSaving || ch.isApplying}>
                      {ch.isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                      บันทึก
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleApplyToExisting(index)}
                      disabled={ch.isSaving || ch.isApplying}
                    >
                      {ch.isApplying ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <History className="h-4 w-4 mr-2" />
                      )}
                      ใช้ค่านี้กับแชทเดิมที่มีอยู่แล้วด้วย
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    ปุ่ม &quot;บันทึก&quot; มีผลกับแชทใหม่ที่ยังไม่เคยเกิดขึ้นเท่านั้น ถ้าอยากให้แชทเดิมของบัญชีนี้ใช้ค่านี้ด้วย ให้กดปุ่มขวา
                    (จะบันทึกให้อัตโนมัติก่อนแล้วค่อยใช้กับแชทเดิม)
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
